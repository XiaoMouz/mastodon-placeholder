import { NextResponse } from 'next/server'
import { DataService } from '@/lib/data-service'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const dataService = new DataService()

export async function GET() {
  try {
    const userData = await dataService.getUserData('rimoovo')
    const user = await dataService.getUser('rimoovo')

    // 转换数据格式以匹配前端期望的格式
    const formatPost = (post: any) => ({
      id: post.id,
      type: post.type,
      content: post.content,
      timestamp: formatDistanceToNow(new Date(post.createdAt), {
        addSuffix: true,
        locale: zhCN,
      }),
      likes: post.likes,
      retweets: post.retweets,
      replies: post.replies,
      images: post.images ? JSON.parse(post.images) : undefined,
      originalAuthor: post.originalAuthor,
      replyTo: post.replyTo,
    })

    const data = {
      user: user ? {
        username: user.username,
        displayName: user.displayName,
        bio: user.bio,
        avatar: user.avatar,
        followers: user.followers,
        following: user.following,
      } : null,
      posts: userData.posts.map(formatPost),
      retweets: userData.retweets.map(formatPost),
      replies: userData.replies.map(formatPost),
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error in rimo API:', error)

    // 返回模拟数据作为后备
    const fallbackData = {
      posts: [
      ],
      retweets: [
      ],
      replies: [
      ],
    }

    return NextResponse.json(fallbackData)
  }
}
