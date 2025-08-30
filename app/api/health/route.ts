import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { users } from "@/lib/schema"
import { kv } from "@vercel/kv"

export async function GET() {
  const checks = {
    database: false,
    kv: false,
    twitter: false,
    timestamp: new Date().toISOString(),
  }

  try {
    // 检查数据库连接
    await db.select().from(users).limit(1)
    checks.database = true
  } catch (error) {
    console.error('Database check failed:', error)
  }

  try {
    // 检查 KV 连接
    await kv.set('health_check', Date.now(), { ex: 60 })
    await kv.get('health_check')
    checks.kv = true
  } catch (error) {
    console.error('KV check failed:', error)
  }

  try {
    // 检查 Twitter API 配置
    if (process.env.TWITTER_BEARER_TOKEN) {
      checks.twitter = true
    }
  } catch (error) {
    console.error('Twitter check failed:', error)
  }

  const allHealthy = checks.database && checks.kv && checks.twitter
  const status = allHealthy ? 200 : 503

  return NextResponse.json(checks, { status })
}