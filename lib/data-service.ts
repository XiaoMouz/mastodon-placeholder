import { db } from './db'
import {
  posts,
  users,
  type Post,
  type User,
  type NewPost,
  type NewUser,
} from './schema'
import { eq, desc, and } from 'drizzle-orm'
import { TwitterService } from './twitter'
import { Redis } from '@upstash/redis'

const redis = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
})

export class DataService {
  private twitterService: TwitterService

  constructor() {
    this.twitterService = new TwitterService(process.env.TWITTER_BEARER_TOKEN!)
  }

  async getUser(username: string): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1)
    return result[0] || null
  }

  async createOrUpdateUser(userData: NewUser): Promise<User> {
    const existing = await this.getUser(userData.username)

    if (existing) {
      const [updated] = await db
        .update(users)
        .set({ ...userData, updatedAt: new Date() })
        .where(eq(users.id, existing.id))
        .returning()
      return updated
    } else {
      const [created] = await db.insert(users).values(userData).returning()
      return created
    }
  }

  async getUserPosts(
    username: string,
    type?: 'post' | 'retweet' | 'reply'
  ): Promise<Post[]> {
    const conditions = [eq(posts.userId, username)]
    if (type) {
      conditions.push(eq(posts.type, type))
    }

    return await db
      .select()
      .from(posts)
      .where(and(...conditions))
      .orderBy(desc(posts.createdAt))
      .limit(50)
  }

  async createPost(postData: NewPost): Promise<Post> {
    // 检查是否已存在相同的推文
    const existing = await db
      .select()
      .from(posts)
      .where(eq(posts.tweetId, postData.tweetId))
      .limit(1)

    if (existing.length > 0) {
      // 更新现有推文的数据
      const [updated] = await db
        .update(posts)
        .set({
          likes: postData.likes,
          retweets: postData.retweets,
          replies: postData.replies,
          updatedAt: new Date(),
        })
        .where(eq(posts.tweetId, postData.tweetId))
        .returning()
      return updated
    } else {
      // 创建新推文
      const [created] = await db.insert(posts).values(postData).returning()
      return created
    }
  }

  async getLastFetchTime(username: string): Promise<Date | null> {
    try {
      const lastFetch = await redis.get(`last_fetch:${username}`)
      return lastFetch ? new Date(lastFetch as string) : null
    } catch (error) {
      console.error('Redis connection error in getLastFetchTime:', error)
      return null // Return null to trigger fresh fetch
    }
  }

  async setLastFetchTime(username: string): Promise<void> {
    try {
      await redis.set(`last_fetch:${username}`, new Date().toISOString())
    } catch (error) {
      console.error('Redis connection error in setLastFetchTime:', error)
      // Continue execution - this is just for caching optimization
    }
  }

  async shouldFetch(username: string): Promise<boolean> {
    const lastFetch = await this.getLastFetchTime(username)
    if (!lastFetch) return true

    const now = new Date()
    const diffMinutes = (now.getTime() - lastFetch.getTime()) / (1000 * 60)
    return diffMinutes >= 15
  }

  async fetchAndStoreUserData(username: string): Promise<{
    posts: Post[]
    retweets: Post[]
    replies: Post[]
  }> {
    try {
      // 获取 Twitter 用户信息
      const twitterUser = await this.twitterService.getUserByUsername(username)
      if (!twitterUser) {
        throw new Error(`Twitter user @${username} not found`)
      }

      // 创建或更新用户信息
      await this.createOrUpdateUser({
        id: username,
        username,
        displayName: twitterUser.name,
        bio: twitterUser.description || '',
        avatar: twitterUser.profile_image_url || '',
        followers: twitterUser.public_metrics.followers_count,
        following: twitterUser.public_metrics.following_count,
        twitterUserId: twitterUser.id,
        lastFetchAt: new Date(),
      })

      // 获取推文
      const tweets = await this.twitterService.getUserTweets(twitterUser.id, 50)

      // 转换并存储推文
      for (const tweet of tweets) {
        const postData = this.twitterService.transformTweetToPost(tweet, username)
        await this.createPost(postData)
      }

      // 更新最后抓取时间
      await this.setLastFetchTime(username)

      // 返回分类后的数据
      const allPosts = await this.getUserPosts(username, 'post')
      const allRetweets = await this.getUserPosts(username, 'retweet')
      const allReplies = await this.getUserPosts(username, 'reply')

      return {
        posts: allPosts,
        retweets: allRetweets,
        replies: allReplies,
      }
    } catch (error) {
      if (error instanceof Error && error.message === 'RATE_LIMIT_EXCEEDED') {
        console.warn(`Rate limit exceeded for ${username}, using cached data`)
        // 重新设置最后抓取时间为15分钟后再试
        try {
          const retryTime = new Date(Date.now() + 15 * 60 * 1000)
          await redis.set(`last_fetch:${username}`, retryTime.toISOString())
        } catch (redisError) {
          console.error('Redis error setting retry time:', redisError)
        }
        // 抛出特殊错误以便上层处理
        throw new Error('RATE_LIMIT_FALLBACK')
      }
      throw error
    }
  }

  async getUserData(username: string): Promise<{
    posts: Post[]
    retweets: Post[]
    replies: Post[]
  }> {
    const shouldFetch = await this.shouldFetch(username)

    if (shouldFetch) {
      try {
        return await this.fetchAndStoreUserData(username)
      } catch (error) {
        if (error instanceof Error && error.message === 'RATE_LIMIT_FALLBACK') {
          console.info(`Using database fallback for ${username} due to rate limiting`)
          // 直接返回数据库数据，不报错
        } else {
          console.error(`Error fetching fresh data for ${username}:`, error)
        }
        // 继续执行，返回数据库中的数据
      }
    }

    // 从数据库返回现有数据
    const posts = await this.getUserPosts(username, 'post')
    const retweets = await this.getUserPosts(username, 'retweet')
    const replies = await this.getUserPosts(username, 'reply')

    return { posts, retweets, replies }
  }
}
