'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Loader2, Copy, Download, RefreshCw, Check, ChevronDown, ChevronUp } from 'lucide-react'

const AGENT_ID = '698bf6f67555c8747a892fda'

// Editorial theme colors
const THEME_VARS = {
  '--background': '0 0% 98%',
  '--foreground': '0 0% 8%',
  '--card': '0 0% 100%',
  '--card-foreground': '0 0% 8%',
  '--popover': '0 0% 100%',
  '--popover-foreground': '0 0% 8%',
  '--primary': '0 0% 8%',
  '--primary-foreground': '0 0% 98%',
  '--secondary': '0 0% 94%',
  '--secondary-foreground': '0 0% 12%',
  '--accent': '0 80% 45%',
  '--accent-foreground': '0 0% 98%',
  '--destructive': '0 80% 45%',
  '--destructive-foreground': '0 0% 98%',
  '--muted': '0 0% 92%',
  '--muted-foreground': '0 0% 40%',
  '--border': '0 0% 85%',
  '--input': '0 0% 80%',
  '--ring': '0 0% 8%',
  '--radius': '0rem',
} as React.CSSProperties

interface LinkedInPostResponse {
  post_text: string
  character_count: number
  tone_used: string
  audience: string
  hashtags: string[]
  image_description: string
}

interface GeneratedPost {
  text: string
  characterCount: number
  tone: string
  audience: string
  hashtags: string[]
  imageUrl: string
  imageName: string
  imageDescription: string
}

const TONE_OPTIONS = ['Professional', 'Casual', 'Inspirational', 'Educational', 'Thought Leadership']
const AUDIENCE_OPTIONS = ['Recruiters', 'Entrepreneurs', 'Tech Professionals', 'General']

const SAMPLE_POSTS: GeneratedPost[] = [
  {
    text: `Maximizing productivity while working remotely is all about optimizing your environment and habits.

Here are key tips for tech professionals:
- Set clear work hours and boundaries to separate work from home life.
- Invest in an ergonomic workspace to prevent fatigue.
- Use productivity tools to track progress and collaborate efficiently.
- Schedule breaks to recharge and avoid burnout.
- Communicate proactively with your team.

Which tip has made the biggest difference in your remote work routine? Share below.`,
    characterCount: 486,
    tone: 'Educational',
    audience: 'Tech Professionals',
    hashtags: ['RemoteWork', 'Productivity', 'TechLife', 'WorkFromHome'],
    imageUrl: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=1200&h=627&fit=crop',
    imageName: 'Remote Work Setup',
    imageDescription: 'A modern home office setup with dual monitors, a comfortable ergonomic chair, natural lighting from a window, a notepad with a pen, a coffee mug, and digital devices visible, suggesting productivity in a remote work environment for tech professionals.'
  },
  {
    text: `Leadership isn't about having all the answers—it's about asking the right questions.

The best leaders I've worked with share these qualities:
✓ They listen more than they speak
✓ They empower their teams to make decisions
✓ They admit when they don't know something
✓ They celebrate failures as learning opportunities

What's one quality you value most in a leader?`,
    characterCount: 378,
    tone: 'Inspirational',
    audience: 'Entrepreneurs',
    hashtags: ['Leadership', 'Management', 'TeamBuilding', 'CareerGrowth'],
    imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&h=627&fit=crop',
    imageName: 'Team Collaboration',
    imageDescription: 'A diverse team collaborating around a conference table with laptops and notepads, engaged in discussion with natural lighting.'
  },
  {
    text: `The future of AI is not about replacing humans—it's about augmenting our capabilities.

In 2025, we're seeing:
→ AI assistants that enhance creativity
→ Automation that frees us for strategic work
→ Tools that democratize expertise
→ Systems that learn from our feedback

The question isn't "Will AI take my job?" but "How can I leverage AI to do my job better?"

What AI tool has transformed your workflow?`,
    characterCount: 445,
    tone: 'Thought Leadership',
    audience: 'Tech Professionals',
    hashtags: ['AI', 'ArtificialIntelligence', 'Innovation', 'FutureOfWork'],
    imageUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&h=627&fit=crop',
    imageName: 'AI Technology',
    imageDescription: 'Abstract visualization of AI and technology with neural network patterns, digital elements, and futuristic aesthetic in blue and purple tones.'
  }
]

function formatPostText(text: string) {
  if (!text) return null

  return (
    <div className="space-y-3">
      {text.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-2" />

        if (line.startsWith('-') || line.startsWith('•') || line.startsWith('✓') || line.startsWith('→')) {
          return (
            <div key={i} className="flex gap-2 ml-4">
              <span className="text-foreground/70 flex-shrink-0">{line.charAt(0)}</span>
              <p className="text-foreground leading-relaxed">{line.slice(1).trim()}</p>
            </div>
          )
        }

        return (
          <p key={i} className="text-foreground leading-relaxed">
            {line}
          </p>
        )
      })}
    </div>
  )
}

export default function Home() {
  const [useSampleData, setUseSampleData] = useState(false)
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('Professional')
  const [audience, setAudience] = useState('Tech Professionals')
  const [keyPoints, setKeyPoints] = useState('')
  const [showKeyPoints, setShowKeyPoints] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [generatedPost, setGeneratedPost] = useState<GeneratedPost | null>(null)
  const [copied, setCopied] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic for your post')
      return
    }

    setIsLoading(true)
    setError('')
    setActiveAgentId(AGENT_ID)
    setImageError(false)

    try {
      let message = `Generate a LinkedIn post about: ${topic}\nTone: ${tone}\nAudience: ${audience}`
      if (keyPoints.trim()) {
        message += `\nKey points to include: ${keyPoints}`
      }

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success && result.response) {
        // Parse the response - it comes as JSON string in raw_text or result field
        let postData: LinkedInPostResponse | null = null

        // Try to parse from result.result.response first
        const responseText = result.response?.result?.response || result.response?.message || ''

        try {
          postData = JSON.parse(responseText)
        } catch {
          // If that fails, try the raw response
          setError('Failed to parse agent response. Please try again.')
          setIsLoading(false)
          setActiveAgentId(null)
          return
        }

        if (postData) {
          // Extract image from module_outputs
          const files = Array.isArray(result.module_outputs?.artifact_files)
            ? result.module_outputs.artifact_files
            : []
          const imageFile = files.find((f: any) => f?.format_type === 'image')

          setGeneratedPost({
            text: postData.post_text || '',
            characterCount: postData.character_count || 0,
            tone: postData.tone_used || tone,
            audience: postData.audience || audience,
            hashtags: Array.isArray(postData.hashtags) ? postData.hashtags : [],
            imageUrl: imageFile?.file_url || '',
            imageName: imageFile?.name || 'Generated Image',
            imageDescription: postData.image_description || ''
          })
        }
      } else {
        setError('Failed to generate post. Please try again.')
      }
    } catch (err) {
      setError('An error occurred while generating the post.')
      console.error(err)
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleCopy = async () => {
    if (!generatedPost) return

    let textToCopy = generatedPost.text
    if (generatedPost.hashtags.length > 0) {
      textToCopy += '\n\n' + generatedPost.hashtags.map(tag => `#${tag}`).join(' ')
    }

    const success = await copyToClipboard(textToCopy)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleDownloadImage = () => {
    if (!generatedPost?.imageUrl) return

    const link = document.createElement('a')
    link.href = generatedPost.imageUrl
    link.download = generatedPost.imageName || 'linkedin-post-image.png'
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleSampleDataToggle = (checked: boolean) => {
    setUseSampleData(checked)
    if (checked) {
      setTopic('Remote work productivity tips for tech professionals')
      setTone('Educational')
      setAudience('Tech Professionals')
      setKeyPoints('ergonomic workspace, work-life boundaries, productivity tools')
      setGeneratedPost(SAMPLE_POSTS[0])
    } else {
      setTopic('')
      setKeyPoints('')
      setGeneratedPost(null)
    }
  }

  const displayedPosts = useSampleData ? SAMPLE_POSTS : (generatedPost ? [generatedPost] : [])

  const getCharacterCountColor = (count: number) => {
    if (count < 1300) return 'bg-green-500/20 text-green-700 border-green-500/30'
    if (count <= 2000) return 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30'
    return 'bg-red-500/20 text-red-700 border-red-500/30'
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold tracking-tight">LinkedIn Post Generator</h1>
              <p className="text-sm text-muted-foreground mt-1 font-sans">Create engaging posts with AI-generated visuals</p>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-sm font-medium">Sample Data</Label>
              <Switch
                id="sample-toggle"
                checked={useSampleData}
                onCheckedChange={handleSampleDataToggle}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Input Section */}
          <div className="space-y-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-xl font-serif">Post Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Topic Input */}
                <div className="space-y-2">
                  <Label htmlFor="topic" className="text-sm font-medium">What's your post about?</Label>
                  <Textarea
                    id="topic"
                    placeholder="e.g., AI in modern business, leadership tips, remote work strategies..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    rows={4}
                    className="resize-none bg-background border-input font-sans leading-relaxed"
                  />
                  <p className="text-xs text-muted-foreground">Minimum 20 characters recommended</p>
                </div>

                <Separator className="bg-border" />

                {/* Tone Selector */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Tone</Label>
                  <div className="flex flex-wrap gap-2">
                    {TONE_OPTIONS.map((toneOption) => (
                      <button
                        key={toneOption}
                        onClick={() => setTone(toneOption)}
                        className={`px-4 py-2 text-sm font-medium transition-all border ${
                          tone === toneOption
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-secondary text-secondary-foreground border-border hover:bg-muted'
                        }`}
                      >
                        {toneOption}
                      </button>
                    ))}
                  </div>
                </div>

                <Separator className="bg-border" />

                {/* Audience Selector */}
                <div className="space-y-2">
                  <Label htmlFor="audience" className="text-sm font-medium">Target Audience</Label>
                  <Select value={audience} onValueChange={setAudience}>
                    <SelectTrigger id="audience" className="bg-background border-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {AUDIENCE_OPTIONS.map((aud) => (
                        <SelectItem key={aud} value={aud}>{aud}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator className="bg-border" />

                {/* Optional Key Points */}
                <div className="space-y-2">
                  <button
                    onClick={() => setShowKeyPoints(!showKeyPoints)}
                    className="flex items-center gap-2 text-sm font-medium hover:text-foreground/80 transition-colors"
                  >
                    {showKeyPoints ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    Key Points (Optional)
                  </button>
                  {showKeyPoints && (
                    <Textarea
                      placeholder="Add specific points to include (optional)"
                      value={keyPoints}
                      onChange={(e) => setKeyPoints(e.target.value)}
                      rows={3}
                      className="resize-none bg-background border-input font-sans"
                    />
                  )}
                </div>

                <Separator className="bg-border" />

                {/* Generate Button */}
                <Button
                  onClick={handleGenerate}
                  disabled={isLoading || !topic.trim()}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium"
                  size="lg"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    'Generate Post'
                  )}
                </Button>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
              </CardContent>
            </Card>

            {/* Agent Status */}
            <Card className="border-border">
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Powered By</p>
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${activeAgentId === AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted'}`} />
                    <span className="text-sm font-medium">LinkedIn Post Generator Agent</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Generates engaging content with AI-powered visuals</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Output Section */}
          <div className="space-y-6">
            {displayedPosts.length === 0 ? (
              <Card className="border-border border-dashed">
                <CardContent className="py-16 text-center">
                  <div className="max-w-sm mx-auto space-y-4">
                    <div className="h-16 w-16 mx-auto bg-muted flex items-center justify-center">
                      <svg className="h-8 w-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-serif text-lg font-semibold mb-1">No Post Generated Yet</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        Enter your topic and preferences on the left to generate a professional LinkedIn post with an accompanying image.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              displayedPosts.map((post, index) => (
                <div key={index} className="space-y-4">
                  {/* Post Preview Card */}
                  <Card className="border-border">
                    <CardHeader className="border-b border-border bg-card">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-base font-semibold font-sans">Generated Post</CardTitle>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <Badge variant="outline" className="border-border font-normal">
                              {post.tone}
                            </Badge>
                            <Badge variant="outline" className="border-border font-normal">
                              {post.audience}
                            </Badge>
                            <Badge className={`${getCharacterCountColor(post.characterCount)} border font-mono text-xs`}>
                              {post.characterCount} chars
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                      {/* Post Text */}
                      <div className="bg-muted/30 p-4 border border-border font-sans text-sm">
                        {formatPostText(post.text)}
                      </div>

                      {/* Hashtags */}
                      {post.hashtags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {post.hashtags.map((tag, i) => (
                            <Badge key={i} variant="secondary" className="font-normal text-xs bg-secondary/70">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <Separator className="bg-border" />

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={handleCopy}
                          variant="outline"
                          size="sm"
                          className="border-border"
                        >
                          {copied ? (
                            <>
                              <Check className="h-4 w-4 mr-2" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4 mr-2" />
                              Copy Text
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={handleGenerate}
                          variant="outline"
                          size="sm"
                          disabled={isLoading}
                          className="border-border"
                        >
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Regenerate
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Image Card */}
                  {post.imageUrl && !imageError ? (
                    <Card className="border-border">
                      <CardHeader className="border-b border-border">
                        <CardTitle className="text-base font-semibold font-sans">Generated Image</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="border border-border overflow-hidden bg-muted/10">
                          <img
                            src={post.imageUrl}
                            alt={post.imageName || 'Generated LinkedIn post image'}
                            className="w-full h-auto object-contain"
                            style={{ maxHeight: '500px' }}
                            onError={() => setImageError(true)}
                          />
                        </div>

                        {post.imageDescription && (
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {post.imageDescription}
                          </p>
                        )}

                        <Button
                          onClick={handleDownloadImage}
                          variant="outline"
                          size="sm"
                          className="w-full border-border"
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download Image
                        </Button>
                      </CardContent>
                    </Card>
                  ) : post.imageUrl ? (
                    <Card className="border-border border-dashed">
                      <CardContent className="py-8 text-center">
                        <p className="text-sm text-muted-foreground">Image failed to load</p>
                      </CardContent>
                    </Card>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
