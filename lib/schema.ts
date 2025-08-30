import { pgTable, text, timestamp, integer, boolean, index } from 'drizzle-orm/pg-core'

export const posts = pgTable('posts', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  content: text('content').notNull(),
  type: text('type').notNull(), // 'post', 'retweet', 'reply'
  originalAuthor: text('original_author'),
  replyTo: text('reply_to'),
  likes: integer('likes').default(0),
  retweets: integer('retweets').default(0),
  replies: integer('replies').default(0),
  images: text('images'), // JSON string array
  tweetId: text('tweet_id').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('user_id_idx').on(table.userId),
  tweetIdIdx: index('tweet_id_idx').on(table.tweetId),
  createdAtIdx: index('created_at_idx').on(table.createdAt),
}))

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  displayName: text('display_name').notNull(),
  bio: text('bio'),
  avatar: text('avatar'),
  followers: integer('followers').default(0),
  following: integer('following').default(0),
  twitterUserId: text('twitter_user_id').unique(),
  lastFetchAt: timestamp('last_fetch_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  usernameIdx: index('username_idx').on(table.username),
  twitterUserIdIdx: index('twitter_user_id_idx').on(table.twitterUserId),
}))

export type Post = typeof posts.$inferSelect
export type User = typeof users.$inferSelect
export type NewPost = typeof posts.$inferInsert
export type NewUser = typeof users.$inferInsert