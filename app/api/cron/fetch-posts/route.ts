import { NextRequest, NextResponse } from "next/server"
import { DataService } from "@/lib/data-service"

const dataService = new DataService()

export async function GET(request: NextRequest) {
  // 验证 cron 密钥（可选，用于安全）
  const authHeader = request.headers.get('authorization')
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.log('Starting scheduled fetch for all users...')
    
    const users = ['rimo', 'xiaomouz']
    const results = []

    for (const username of users) {
      try {
        console.log(`Fetching data for ${username}...`)
        const userData = await dataService.fetchAndStoreUserData(username)
        results.push({
          username,
          success: true,
          postsCount: userData.posts.length,
          retweetsCount: userData.retweets.length,
          repliesCount: userData.replies.length,
        })
        console.log(`Successfully fetched data for ${username}`)
      } catch (error) {
        console.error(`Error fetching data for ${username}:`, error)
        results.push({
          username,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results,
    })
  } catch (error) {
    console.error('Cron job error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}

// 也支持 POST 请求（用于手动触发）
export async function POST(request: NextRequest) {
  return GET(request)
}