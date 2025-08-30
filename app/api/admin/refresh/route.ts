import { NextRequest, NextResponse } from "next/server"
import { DataService } from "@/lib/data-service"

const dataService = new DataService()

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json()
    
    if (!username || !['rimo', 'xiaomouz'].includes(username)) {
      return NextResponse.json(
        { error: 'Invalid username. Must be "rimo" or "xiaomouz"' },
        { status: 400 }
      )
    }

    console.log(`Manual refresh requested for ${username}`)
    const userData = await dataService.fetchAndStoreUserData(username)

    return NextResponse.json({
      success: true,
      username,
      timestamp: new Date().toISOString(),
      data: {
        postsCount: userData.posts.length,
        retweetsCount: userData.retweets.length,
        repliesCount: userData.replies.length,
      },
    })
  } catch (error) {
    console.error('Manual refresh error:', error)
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