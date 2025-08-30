import { db } from '../lib/db'
import { users } from '../lib/schema'

async function initializeDatabase() {
  try {
    console.log('Initializing database with default users...')
    
    // 创建默认用户
    const defaultUsers = [
      {
        id: 'rimo',
        username: 'rimo',
        displayName: 'Rimo',
        bio: '一只猫',
        avatar: '/rimo.png',
        followers: 2156,
        following: 432,
      },
      {
        id: 'xiaomouz',
        username: 'xiaomouz',
        displayName: 'Xiaomouz',
        bio: '没什么，只是一个普通的开发者',
        avatar: '/xiaomouz.jpg',
        followers: 1234,
        following: 567,
      },
    ]

    for (const user of defaultUsers) {
      try {
        await db.insert(users).values(user).onConflictDoNothing()
        console.log(`✅ User ${user.username} initialized`)
      } catch (error) {
        console.log(`ℹ️  User ${user.username} already exists`)
      }
    }

    console.log('✅ Database initialization completed')
  } catch (error) {
    console.error('❌ Database initialization failed:', error)
    process.exit(1)
  }
}

if (require.main === module) {
  initializeDatabase()
}