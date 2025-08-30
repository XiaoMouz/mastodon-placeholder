interface TwitterPost {
  id: string
  text: string
  created_at: string
  public_metrics: {
    like_count: number
    retweet_count: number
    reply_count: number
  }
  attachments?: {
    media_keys: string[]
  }
  referenced_tweets?: Array<{
    type: 'retweeted' | 'replied_to' | 'quoted'
    id: string
  }>
  in_reply_to_user_id?: string
}

interface TwitterUser {
  id: string
  username: string
  name: string
  description?: string
  profile_image_url?: string
  public_metrics: {
    followers_count: number
    following_count: number
  }
}

interface TwitterApiResponse {
  data: TwitterPost[]
  includes?: {
    users?: TwitterUser[]
    media?: Array<{
      media_key: string
      url: string
    }>
  }
  meta: {
    result_count: number
    next_token?: string
  }
}

export class TwitterService {
  private bearerToken: string

  constructor(bearerToken: string) {
    this.bearerToken = bearerToken
  }

  async getUserByUsername(username: string): Promise<TwitterUser | null> {
    try {
      const response = await fetch(
        `https://api.x.com/2/users/by/username/${username.toLowerCase()}?user.fields=description,profile_image_url,public_metrics`,
        {
          headers: {
            Authorization: `Bearer ${this.bearerToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      if (!response.ok) {
        if (response.status === 429) {
          console.warn(`Twitter API rate limit exceeded for user: ${username}`)
          throw new Error('RATE_LIMIT_EXCEEDED')
        }
        console.error(
          `Twitter API error: ${response.status} ${response.statusText}`
        )
        return null
      }

      const data = await response.json()
      return data.data || null
    } catch (error) {
      if (error instanceof Error && error.message === 'RATE_LIMIT_EXCEEDED') {
        throw error
      }
      console.error('Error fetching Twitter user:', error)
      return null
    }
  }

  async getUserTweets(
    userId: string,
    maxResults: number = 10
  ): Promise<TwitterPost[]> {
    try {
      const response = await fetch(
        `https://api.x.com/2/users/${userId}/tweets?max_results=${maxResults}&tweet.fields=created_at,public_metrics,attachments,referenced_tweets,in_reply_to_user_id&expansions=attachments.media_keys,referenced_tweets.id.author_id&media.fields=url`,
        {
          headers: {
            Authorization: `Bearer ${this.bearerToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      if (!response.ok) {
        if (response.status === 429) {
          console.warn(`Twitter API rate limit exceeded for tweets: ${userId}`)
          throw new Error('RATE_LIMIT_EXCEEDED')
        }
        console.error(
          `Twitter API error: ${response.status} ${response.statusText}`
        )
        return []
      }

      const data: TwitterApiResponse = await response.json()
      return data.data || []
    } catch (error) {
      if (error instanceof Error && error.message === 'RATE_LIMIT_EXCEEDED') {
        throw error
      }
      console.error('Error fetching Twitter tweets:', error)
      return []
    }
  }

  transformTweetToPost(
    tweet: TwitterPost,
    username: string
  ): {
    id: string
    userId: string
    content: string
    type: 'post' | 'retweet' | 'reply'
    originalAuthor?: string
    replyTo?: string
    likes: number
    retweets: number
    replies: number
    images?: string
    tweetId: string
    createdAt: Date
  } {
    let type: 'post' | 'retweet' | 'reply' = 'post'
    let originalAuthor: string | undefined
    let replyTo: string | undefined

    if (tweet.referenced_tweets) {
      const retweet = tweet.referenced_tweets.find(
        (rt) => rt.type === 'retweeted'
      )
      const reply = tweet.referenced_tweets.find(
        (rt) => rt.type === 'replied_to'
      )

      if (retweet) {
        type = 'retweet'
        originalAuthor = '@unknown' // 需要从 includes 中获取
      } else if (reply) {
        type = 'reply'
        replyTo = tweet.in_reply_to_user_id
          ? `@${tweet.in_reply_to_user_id}`
          : '@unknown'
      }
    }

    return {
      id: tweet.id,
      userId: username,
      content: tweet.text,
      type,
      originalAuthor,
      replyTo,
      likes: tweet.public_metrics.like_count,
      retweets: tweet.public_metrics.retweet_count,
      replies: tweet.public_metrics.reply_count,
      images: tweet.attachments?.media_keys
        ? JSON.stringify(tweet.attachments.media_keys)
        : undefined,
      tweetId: tweet.id,
      createdAt: new Date(tweet.created_at),
    }
  }
}
