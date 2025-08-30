'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ExternalLink,
  Heart,
  MessageCircle,
  Repeat2,
  Share,
  MapPin,
  Calendar,
  AlertTriangle,
  Loader2,
  Github,
  Globe,
  Twitter,
  Palette,
  Linkedin,
  Circle,
  Image,
  Quote,
  Link,
  Plane,
  Moon,
  Sun,
} from 'lucide-react'

// 用户配置数据
const userConfigs = {
  xiaomouz: {
    id: 'xiaomouz',
    username: '@XiaoMouz',
    displayName: 'XiaoMouz',
    avatar: '/xiaomouz.jpg',
    banner: '/xiaomouz-background.jpg',
    bio: '没什么，只是一个普通的开发者',
    location: '中国, 四川, 成都',
    joinDate: '2017年3月',
    links: [
      { name: 'Blog', url: 'https://mou.best', icon: Globe },
      { name: 'GitHub', url: 'https://github.com/xiaomouz', icon: Github },
      { name: 'Twitter', url: 'https://twitter.com/xiaomouz', icon: Twitter },
    ],
    apiEndpoint: '/api/social/xiaomouz',
  },
  rimo: {
    id: 'rimo',
    username: '@RimoOvO',
    displayName: 'RimoOvO',
    avatar: '/rimo.png',
    banner: '/rimo-background.jpg',
    bio: '一只猫',
    location: '中国, 四川, 成都',
    joinDate: '2021年2月',
    links: [
      { name: 'Twitter', url: 'https://twitter.com/rimoovo', icon: Twitter },
      { name: 'Telegram', url: 'https://t.me/@RimoOvO', icon: Plane },
    ],
    apiEndpoint: '/api/social/rimo',
  },
}

interface Post {
  id: string
  type: 'post' | 'retweet' | 'reply'
  content: string
  timestamp: string
  likes: number
  retweets: number
  replies: number
  images?: string[]
  originalAuthor?: string
  replyTo?: string
}

interface User {
  username: string
  displayName: string
  bio?: string
  avatar?: string
  followers: number
  following: number
}

interface UserData {
  user: User | null
  posts: Post[]
  retweets: Post[]
  replies: Post[]
}

// Utility functions for post processing
const extractTcoLinks = (
  text: string
): { cleanText: string; hasTcoLinks: boolean } => {
  const tcoRegex = /https:\/\/t\.co\/\w+/g
  const hasTcoLinks = tcoRegex.test(text)
  const cleanText = text.replace(tcoRegex, '').trim().replace(/\s+/g, ' ')
  return { cleanText, hasTcoLinks }
}

const isValidImageUrl = (url: string): boolean => {
  try {
    new URL(url)
    return url.match(/\.(jpg|jpeg|png|gif|webp)$/i) !== null
  } catch {
    return false
  }
}

const extractMentionFromReply = (
  content: string
): { cleanContent: string; replyToUser: string | null } => {
  const mentionRegex = /^@(\w+)\s+/
  const match = content.match(mentionRegex)
  if (match) {
    return {
      cleanContent: content.replace(mentionRegex, '').trim(),
      replyToUser: match[1],
    }
  }
  return { cleanContent: content, replyToUser: null }
}

const extractUsernameFromRT = (
  content: string
): { cleanContent: string; rtUser: string | null } => {
  const rtRegex = /^RT @(\w+):\s*/
  const match = content.match(rtRegex)
  if (match) {
    return {
      cleanContent: content.replace(rtRegex, '').trim(),
      rtUser: match[1],
    }
  }
  return { cleanContent: content, rtUser: null }
}

const UserProfileSkeleton = ({ currentUser }: { currentUser: any }) => (
  <Card className="h-full w-full bg-background/70 dark:bg-background/75 backdrop-blur-sm border-border/50 sticky top-36">
    <CardContent className="p-6">
      <div className="text-center mb-6">
        <Avatar className="w-24 h-24 mx-auto mb-4 ring-4 ring-background">
          <AvatarImage src={currentUser.avatar || '/placeholder.svg'} />
        </Avatar>
        <h1 className="text-xl font-bold mb-1">{currentUser.displayName}</h1>
        <p className="text-muted-foreground mb-3">{currentUser.username}</p>
        <div className="space-y-2 mb-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4 mx-auto" />
        </div>
      </div>

      <div className="space-y-3 mb-6">
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <MapPin className="w-4 h-4" />
          <span>{currentUser.location}</span>
        </div>
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <Calendar className="w-4 h-4" />
          <span>加入于 {currentUser.joinDate}</span>
        </div>
      </div>

      <div className="flex justify-center space-x-6 mb-6">
        <div className="text-center">
          <Skeleton className="h-6 w-12 mx-auto mb-1" />
          <div className="text-sm text-muted-foreground">关注</div>
        </div>
        <div className="text-center">
          <Skeleton className="h-6 w-12 mx-auto mb-1" />
          <div className="text-sm text-muted-foreground">粉丝</div>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-sm mb-3">相关链接</h3>
        {currentUser.links.map((link: any, index: number) => {
          const IconComponent = link.icon
          return (
            <a
              key={index}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-foreground transition-colors p-2 rounded-md hover:bg-muted/50"
            >
              <IconComponent className="w-4 h-4" />
              <span>{link.name}</span>
              <ExternalLink className="w-3 h-3 ml-auto" />
            </a>
          )
        })}
      </div>
    </CardContent>
  </Card>
)

export default function UserPage() {
  const params = useParams()
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [activeTab, setActiveTab] = useState('posts')
  const [userData, setUserData] = useState<Record<string, UserData>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  const urlUsername = params.username as string
  const normalizedUsername =
    urlUsername?.startsWith('@') || urlUsername?.startsWith('%40')
      ? urlUsername.replace(/^(@|%40)/, '')
      : urlUsername
  const activeUser =
    normalizedUsername && normalizedUsername in userConfigs
      ? (normalizedUsername as keyof typeof userConfigs)
      : null

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!activeUser) {
      console.log('No active user found, redirecting to @xiaomouz')
      router.replace('/@xiaomouz')
      return
    }
  }, [activeUser, router])

  const currentUser = activeUser ? userConfigs[activeUser] : null

  const fetchUserData = async (userId: string) => {
    if (userData[userId] || loading[userId]) return

    setLoading((prev) => ({ ...prev, [userId]: true }))
    setErrors((prev) => ({ ...prev, [userId]: '' }))

    try {
      const response = await fetch(
        userConfigs[userId as keyof typeof userConfigs].apiEndpoint
      )

      if (!response.ok) {
        throw new Error(`API 请求失败: ${response.status}`)
      }

      const data = await response.json()
      setUserData((prev) => ({ ...prev, [userId]: data }))
    } catch (error) {
      console.error(`Failed to fetch data for ${userId}:`, error)
      setErrors((prev) => ({
        ...prev,
        [userId]: '无法获取数据，请稍后重试或前往 Twitter 查看最新动态',
      }))
    } finally {
      setLoading((prev) => ({ ...prev, [userId]: false }))
    }
  }

  useEffect(() => {
    if (activeUser) {
      fetchUserData(activeUser)
    }
  }, [activeUser])

  const handleUserSwitch = (userId: 'xiaomouz' | 'rimo') => {
    if (userId === activeUser) return

    setIsTransitioning(true)
    setTimeout(() => {
      router.push(`/@${userId}`)
      setTimeout(() => {
        setIsTransitioning(false)
      }, 300)
    }, 300)
  }

  const handleTabChange = (newTab: string) => {
    if (newTab === activeTab) return
    setActiveTab(newTab)
  }

  const PostCard = ({ post }: { post: Post }) => {
    if (!currentUser) return null

    // Process the post content based on type
    let displayContent = post.content
    let displayReplyToUser: string | null = null
    let displayRTUser: string | null = null

    if (post.type === 'reply') {
      const { cleanContent, replyToUser } = extractMentionFromReply(
        post.content
      )
      displayContent = cleanContent
      displayReplyToUser =
        replyToUser || (post.replyTo ? post.replyTo.replace('@', '') : null)
    }

    if (post.type === 'retweet') {
      const { cleanContent, rtUser } = extractUsernameFromRT(post.content)
      displayContent = cleanContent
      displayRTUser =
        rtUser ||
        (post.originalAuthor ? post.originalAuthor.replace('@', '') : null)
    }

    // Extract t.co links and check for media
    const { cleanText, hasTcoLinks } = extractTcoLinks(displayContent)
    displayContent = cleanText

    // Check for media in images
    const hasValidImages =
      post.images &&
      (() => {
        try {
          const imageArray = post.images || []
          return (
            Array.isArray(imageArray) &&
            imageArray.some((url: string) => isValidImageUrl(url))
          )
        } catch {
          return false
        }
      })()

    const hasInvalidImages = post.images && !hasValidImages

    // Show media indicator if there are t.co links or invalid images
    const showMediaIndicator = hasTcoLinks || hasInvalidImages || hasValidImages

    const handleCardClick = () => {
      window.open(`https://twitter.com/i/web/status/${post.id}`, '_blank')
    }

    const handleUserClick = (username: string, e: React.MouseEvent) => {
      e.stopPropagation()
      window.open(`https://x.com/${username}`, '_blank')
    }

    return (
      <Card
        className="mb-4 transition-all duration-200 hover:shadow-md cursor-pointer hover:bg-muted/20 dark:hover:bg-muted/10 bg-background/90 dark:bg-background/90"
        onClick={handleCardClick}
      >
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={currentUser.avatar || '/placeholder.svg'} />
              <AvatarFallback>{currentUser.displayName[0]}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-2">
                <span className="font-semibold text-sm">
                  {currentUser.displayName}
                </span>
                <span className="text-muted-foreground text-sm">
                  {currentUser.username}
                </span>
                <span className="text-muted-foreground text-sm">·</span>
                <span className="text-muted-foreground text-sm">
                  {post.timestamp}
                </span>
              </div>

              {post.type === 'retweet' && displayRTUser && (
                <div className="flex items-center space-x-1 mb-2 text-muted-foreground text-sm">
                  <Repeat2 className="w-4 h-4" />
                  <span>转发了</span>
                  <button
                    className="text-blue-500 hover:underline cursor-pointer"
                    onClick={(e) => handleUserClick(displayRTUser, e)}
                  >
                    @{displayRTUser}
                  </button>
                </div>
              )}

              {post.type === 'reply' && displayReplyToUser && (
                <div className="flex items-center space-x-1 mb-2 text-muted-foreground text-sm">
                  <MessageCircle className="w-4 h-4" />
                  <span>回复</span>
                  <button
                    className="text-blue-500 hover:underline cursor-pointer"
                    onClick={(e) => handleUserClick(displayReplyToUser, e)}
                  >
                    @{displayReplyToUser}
                  </button>
                </div>
              )}

              <p className="text-sm mb-3 leading-relaxed">{displayContent}</p>

              {showMediaIndicator && (
                <div className="mb-3 p-2 bg-muted/50 rounded-md flex items-center space-x-2">
                  {hasValidImages ? (
                    <>
                      <Image className="w-4 h-4 text-blue-500" />
                      <span className="text-sm text-muted-foreground">
                        该推文包含媒体内容
                      </span>
                    </>
                  ) : hasTcoLinks ? (
                    <>
                      <Quote className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-muted-foreground">
                        该推文有媒体或是引用推文
                      </span>
                    </>
                  ) : (
                    <>
                      <Link className="w-4 h-4 text-orange-500" />
                      <span className="text-sm text-muted-foreground">
                        该推文有媒体
                      </span>
                    </>
                  )}
                  <span className="text-xs text-blue-500">点击跳转</span>
                </div>
              )}

              {hasValidImages && (
                <div className="mb-3 rounded-lg overflow-hidden">
                  <img
                    src={(() => {
                      try {
                        const imageArray = post.images || []
                        return Array.isArray(imageArray)
                          ? imageArray[0]
                          : '/placeholder.svg'
                      } catch {
                        return '/placeholder.svg'
                      }
                    })()}
                    alt="Post image"
                    className="w-full h-48 object-cover"
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-muted-foreground max-w-md">
                <button
                  className="flex items-center space-x-1 hover:text-blue-500 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span className="text-sm">{post.replies}</span>
                </button>
                <button
                  className="flex items-center space-x-1 hover:text-green-500 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Repeat2 className="w-4 h-4" />
                  <span className="text-sm">{post.retweets}</span>
                </button>
                <button
                  className="flex items-center space-x-1 hover:text-red-500 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Heart className="w-4 h-4" />
                  <span className="text-sm">{post.likes}</span>
                </button>
                <button
                  className="hover:text-blue-500 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Share className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!activeUser || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    )
  }

  const currentUserData = userData[activeUser]
  const isLoading = loading[activeUser]
  const error = errors[activeUser]

  const getTabContent = (tabType: Exclude<keyof UserData, 'user'>) => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span className="text-muted-foreground">加载中...</span>
        </div>
      )
    }

    if (error) {
      return (
        <Alert className="mx-2">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open(
                  `https://twitter.com/${currentUser.username.slice(1)}`,
                  '_blank'
                )
              }
              className="ml-4"
            >
              前往 Twitter
              <ExternalLink className="w-3 h-3 ml-1" />
            </Button>
          </AlertDescription>
        </Alert>
      )
    }

    if (
      !currentUserData ||
      !currentUserData[tabType] ||
      currentUserData[tabType].length === 0
    ) {
      return (
        <div className="text-center text-muted-foreground py-8">
          <p>
            暂无
            {tabType === 'posts'
              ? '帖子'
              : tabType === 'retweets'
              ? '转发'
              : '回复'}
          </p>
        </div>
      )
    }

    const handleReadMore = () => {
      window.open(
        `https://twitter.com/${currentUser.username.slice(1)}`,
        '_blank'
      )
    }

    return (
      <div className="relative">
        <div className="space-y-0">
          {currentUserData[tabType].map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
        <div className="sticky bottom-0 left-0 right-0 bg-gradient-to-t from-background/50 via-background/40 to-transparent pt-4 pb-8">
          <div className="flex justify-center">
            <Button
              onClick={handleReadMore}
              variant="outline"
              size="sm"
              className="cursor-pointer bg-background/90 backdrop-blur-sm border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              <span className="mr-2">阅读更多</span>
              <div className="flex flex-col space-y-0.5">
                <div className="w-1 h-1 bg-current rounded-full"></div>
                <div className="w-1 h-1 bg-current rounded-full"></div>
                <div className="w-1 h-1 bg-current rounded-full"></div>
              </div>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden w-full">
      <div className="absolute top-0 left-0 right-0 z-50 bg-yellow-500/90 backdrop-blur-sm text-yellow-900 px-4 py-2 text-center text-sm font-medium">
        当前 Mastodon 维护中，可能是永久的，如需取回数据请联系{' '}
        <a href="mailto:i@mou.best">i@mou.best</a>
      </div>

      {/* 背景图片 */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-700 ease-in-out"
        style={{
          backgroundImage: `url(${currentUser.banner})`,
          filter: isTransitioning ? 'blur(8px)' : 'blur(0px)',
        }}
      />

      {/* 渐变遮罩层 */}
      <div
        className={`absolute inset-0 transition-all duration-700 ease-in-out ${
          isTransitioning
            ? 'bg-gradient-to-r from-background/85 via-background/90 to-background/85 dark:from-background/75 dark:via-background/80 dark:to-background/75'
            : 'bg-gradient-to-r from-background/50 via-background/70 to-background/50 dark:from-background/40 dark:via-background/60 dark:to-background/40'
        }`}
      />

      {/* 用户切换按钮 */}
      <div className="absolute top-16 left-1/2 transform -translate-x-1/2 z-40">
        <div className="flex items-center space-x-2 bg-background/90 dark:bg-background/80 backdrop-blur-sm rounded-full p-1 border">
          <Button
            variant={activeUser === 'xiaomouz' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => handleUserSwitch('xiaomouz')}
            className="rounded-full transition-all duration-200 cursor-pointer"
          >
            @xiaomouz
          </Button>
          <Button
            variant={activeUser === 'rimo' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => handleUserSwitch('rimo')}
            className="rounded-full transition-all duration-200 cursor-pointer"
          >
            @rimo
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          {mounted && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-full h-8 w-8 transition-all duration-200 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      </div>

      {/* 主要内容区域 */}
      <div
        className={`relative z-10 min-h-screen transition-all duration-500 ${
          isTransitioning ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <div className="container mx-auto px-4 pt-32 pb-8 flex justify-center items-center">
          <div className="grid w-full grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-autos">
            {/* 左侧用户信息 */}
            <div className="lg:col-span-1">
              {isLoading || !currentUserData?.user ? (
                <UserProfileSkeleton currentUser={currentUser} />
              ) : (
                <Card className="h-full w-full bg-background/70 dark:bg-background/75 backdrop-blur-sm border-border/50 sticky top-36">
                  <CardContent className="p-6">
                    <div className="text-center mb-6">
                      <Avatar className="w-24 h-24 mx-auto mb-4 ring-4 ring-background">
                        <AvatarImage
                          src={currentUser.avatar || '/placeholder.svg'}
                        />
                      </Avatar>
                      <h1 className="text-xl font-bold mb-1">
                        {currentUserData.user.displayName ||
                          currentUser.displayName}
                      </h1>
                      <p className="text-muted-foreground mb-3">
                        @
                        {currentUserData.user.username ||
                          currentUser.username.replace('@', '')}
                      </p>
                      <p className="text-sm leading-relaxed whitespace-pre-line">
                        {currentUserData.user.bio || currentUser.bio}
                      </p>
                    </div>

                    <div className="space-y-3 mb-6">
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4" />
                        <span>{currentUser.location}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Calendar className="w-4 h-4" />
                        <span>加入于 {currentUser.joinDate}</span>
                      </div>
                    </div>

                    <div className="flex justify-center space-x-6 mb-6">
                      <div className="text-center">
                        <div className="font-bold">
                          {currentUserData.user.following.toLocaleString()}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          关注
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="font-bold">
                          {currentUserData.user.followers.toLocaleString()}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          粉丝
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-semibold text-sm mb-3">链接</h3>
                      {currentUser.links.map((link: any, index: number) => {
                        const IconComponent = link.icon
                        return (
                          <a
                            key={index}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-foreground transition-colors p-2 rounded-md hover:bg-muted/50"
                          >
                            <IconComponent className="w-4 h-4" />
                            <span>{link.name}</span>
                            <ExternalLink className="w-3 h-3 ml-auto" />
                          </a>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="lg:col-span-2">
              <Card className="bg-background/75 dark:bg-background/85 backdrop-blur-sm border-border/50 h-[calc(100vh-10rem)]">
                <CardHeader className="flex-shrink-0 pb-4">
                  <CardTitle className="text-lg">社交动态</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col overflow-hidden p-6 pt-0">
                  <Tabs
                    value={activeTab}
                    onValueChange={handleTabChange}
                    className="w-full flex flex-col h-full"
                  >
                    <TabsList className="grid w-full grid-cols-3 mb-4 flex-shrink-0">
                      <TabsTrigger
                        value="posts"
                        className="text-sm transition-all duration-200 cursor-pointer"
                      >
                        最新帖子
                        <Badge variant="secondary" className="ml-2 text-xs">
                          {currentUserData?.posts?.length || 0}
                        </Badge>
                      </TabsTrigger>
                      <TabsTrigger
                        value="retweets"
                        className="text-sm transition-all duration-200 cursor-pointer"
                      >
                        转发
                        <Badge variant="secondary" className="ml-2 text-xs">
                          {currentUserData?.retweets?.length || 0}
                        </Badge>
                      </TabsTrigger>
                      <TabsTrigger
                        value="replies"
                        className="text-sm transition-all duration-200 cursor-pointer"
                      >
                        回复
                        <Badge variant="secondary" className="ml-2 text-xs">
                          {currentUserData?.replies?.length || 0}
                        </Badge>
                      </TabsTrigger>
                    </TabsList>

                    <div className="flex-1 overflow-hidden">
                      <TabsContent
                        value="posts"
                        className="h-full m-0 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-right-2 data-[state=inactive]:animate-out data-[state=inactive]:fade-out-0 data-[state=inactive]:slide-out-to-left-2 transition-all duration-300"
                        data-tab="posts"
                      >
                        <div className="h-full overflow-y-auto pr-2 space-y-0 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent rounded-xl">
                          {getTabContent('posts')}
                        </div>
                      </TabsContent>

                      <TabsContent
                        value="retweets"
                        className="h-full m-0 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-right-2 data-[state=inactive]:animate-out data-[state=inactive]:fade-out-0 data-[state=inactive]:slide-out-to-left-2 transition-all duration-300"
                        data-tab="retweets"
                      >
                        <div className="h-full overflow-y-auto pr-2 space-y-0 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
                          {getTabContent('retweets')}
                        </div>
                      </TabsContent>

                      <TabsContent
                        value="replies"
                        className="h-full m-0 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-right-2 data-[state=inactive]:animate-out data-[state=inactive]:fade-out-0 data-[state=inactive]:slide-out-to-left-2 transition-all duration-300"
                        data-tab="replies"
                      >
                        <div className="h-full overflow-y-auto pr-2 space-y-0 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
                          {getTabContent('replies')}
                        </div>
                      </TabsContent>
                    </div>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
