import { useState, useEffect } from "react";
import { Search, Sparkles, TrendingUp, Shield, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PostCard } from "@/components/PostCard";
import { HorizontalPostCard } from "@/components/HorizontalPostCard";
import { useToast } from "@/hooks/use-toast";
import { apiService, Post, CommunityNote, mapPlatformToDisplay, mapCredibilityScore } from "@/services/api";

// Interface for component state
interface PostCardData {
  id: string;
  platform: "tiktok" | "instagram" | "reddit" | "twitter" | "youtube";
  title: string;
  author: string;
  thumbnail?: string;
  credibilityScore: "credible" | "unclear" | "false";
  credibilityPercentage: number;
  communityNotesCount: number;
  topNote?: string;
  url: string;
  aiAnalysis?: string;
}

const Index = () => {
  const [linkInput, setLinkInput] = useState("");
  const [recentPosts, setRecentPosts] = useState<PostCardData[]>([]);
  const [currentResult, setCurrentResult] = useState<PostCardData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [slangInput, setSlangInput] = useState("");
  const [slangResult, setSlangResult] = useState<{term: string, definition: string, example: string} | null>(null);
  const [isSearchingSlang, setIsSearchingSlang] = useState(false);
  const { toast } = useToast();

  // Load recent posts on component mount
  useEffect(() => {
    loadRecentPosts();
  }, []);

  // Trending posts data (placeholder)
  const trendingPosts: PostCardData[] = [
    {
      id: "trending-1",
      platform: "tiktok",
      title: "Breaking: New AI Technology Claims to Predict Future",
      author: "@techguru2024",
      thumbnail: "/placeholder.svg",
      credibilityScore: "false",
      credibilityPercentage: 15,
      communityNotesCount: 47,
      topNote: "This video contains misleading claims about AI capabilities",
      url: "https://tiktok.com/@techguru2024/video/123456789",
      aiAnalysis: "TLDR: 🚨 Misleading claims about AI predicting future events with 99% accuracy\n\nSummary: This TikTok video makes several unsubstantiated claims about a new AI system that can allegedly predict future events with near-perfect accuracy. The creator presents no scientific evidence, peer-reviewed studies, or credible sources to support these extraordinary claims.\n\nDebunking: Current AI technology, while advanced, cannot predict future events with the claimed accuracy. The video appears to be promoting a cryptocurrency or investment scheme. No legitimate AI research institution has announced such capabilities."
    },
    {
      id: "trending-2", 
      platform: "instagram",
      title: "Miracle Weight Loss Tea - Lose 20lbs in 7 Days!",
      author: "@wellness_queen",
      thumbnail: "/placeholder.svg",
      credibilityScore: "false",
      credibilityPercentage: 8,
      communityNotesCount: 89,
      topNote: "No scientific evidence supports these weight loss claims",
      url: "https://instagram.com/p/wellness_queen_post",
      aiAnalysis: "TLDR: 🚫 Dangerous weight loss claims with no scientific backing\n\nSummary: This Instagram post promotes a 'miracle tea' claiming users can lose 20 pounds in just 7 days. The post includes before/after photos and testimonials, but provides no ingredient list, scientific studies, or medical supervision recommendations.\n\nDebunking: Losing 20 pounds in 7 days is medically dangerous and unrealistic through any tea or supplement. Such rapid weight loss can cause dehydration, muscle loss, and metabolic damage. The FDA has not approved any tea for such dramatic weight loss claims."
    },
    {
      id: "trending-3",
      platform: "twitter", 
      title: "BREAKING: Scientists discover cure for aging in lab mice",
      author: "@sciencenews_fake",
      thumbnail: "/placeholder.svg",
      credibilityScore: "unclear",
      credibilityPercentage: 45,
      communityNotesCount: 23,
      topNote: "Study results are preliminary and have not been peer-reviewed",
      url: "https://twitter.com/sciencenews_fake/status/123456789",
      aiAnalysis: "TLDR: ⚠️ Preliminary research results being misrepresented as breakthrough\n\nSummary: This tweet claims scientists have discovered a 'cure for aging' based on a study with lab mice. While the research may be legitimate, the headline significantly overstates the findings and their implications for human aging.\n\nDebunking: The study likely shows some positive effects on cellular aging markers in mice, but this is far from a 'cure for aging.' Mouse studies often don't translate to humans, and aging is a complex process that cannot be simply 'cured' by a single intervention."
    }
  ];

  // Slang dictionary (placeholder - in real app would call Urban Dictionary API)
  const slangDictionary: Record<string, {definition: string, example: string}> = {
    "sybau": {
      definition: "Shut Your Bitch Ass Up - used to tell someone to stop talking or being annoying",
      example: "When he kept bragging about his car, I just wanted to tell him SYBAU"
    },
    "lmao": {
      definition: "Laughing My Ass Off - expressing that something is very funny",
      example: "Did you see that meme? LMAO I can't stop laughing"
    },
    "periodt": {
      definition: "Period with emphasis - used to end a statement with finality and emphasis",
      example: "I'm the best player on this team, periodt"
    },
    "cap": {
      definition: "Lie or false statement - calling out something as untrue",
      example: "You said you have a million followers? That's cap"
    },
    "no cap": {
      definition: "No lie, telling the truth - emphasizing honesty",
      example: "I actually met a celebrity yesterday, no cap"
    },
    "bet": {
      definition: "Agreement, okay, or expressing confidence",
      example: "Want to meet at 7? Bet, see you there"
    },
    "fr": {
      definition: "For real - expressing agreement or emphasis",
      example: "That movie was amazing, fr"
    },
    "bussin": {
      definition: "Really good, excellent, amazing (usually about food)",
      example: "This pizza is bussin!"
    },
    "slay": {
      definition: "To do something exceptionally well or look amazing",
      example: "You absolutely slayed that presentation"
    },
    "vibe check": {
      definition: "Assessing someone's mood, energy, or attitude",
      example: "Before we start the meeting, let me do a quick vibe check"
    }
  };

  const handleSlangSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slangInput.trim()) return;

    setIsSearchingSlang(true);
    
    // Simulate API delay
    setTimeout(() => {
      const term = slangInput.toLowerCase().trim();
      const result = slangDictionary[term];
      
      if (result) {
        setSlangResult({
          term: slangInput.toUpperCase(),
          definition: result.definition,
          example: result.example
        });
        toast({
          title: "Slang found! 🎯",
          description: `Found definition for "${slangInput.toUpperCase()}"`,
        });
      } else {
        setSlangResult(null);
        toast({
          title: "Slang not found 😅",
          description: `No definition found for "${slangInput}". Try popular terms like LMAO, CAP, BUSSIN`,
          variant: "destructive"
        });
      }
      setIsSearchingSlang(false);
    }, 1000);
  };

  const loadRecentPosts = async () => {
    try {
      const response = await apiService.getRecentPosts(6);
      const posts = response.data.map(transformPostToCardData);
      setRecentPosts(posts);
    } catch (error) {
      console.error('Failed to load recent posts:', error);
      // Start with empty array - no sample posts
      setRecentPosts([]);
    }
  };

  const transformPostToCardData = (post: Post): PostCardData => {
    const platformMap: Record<Post['platform'], PostCardData['platform']> = {
      'TIKTOK': 'tiktok',
      'INSTAGRAM': 'instagram', 
      'REDDIT': 'reddit',
      'TWITTER': 'twitter',
      'YOUTUBE': 'youtube',
      'FACEBOOK': 'youtube' // Map Facebook to YouTube for now
    };

    const credibilityMap: Record<Post['credibilityScore'], PostCardData['credibilityScore']> = {
      'CREDIBLE': 'credible',
      'UNCLEAR': 'unclear',
      'FALSE': 'false'
    };

    return {
      id: post.id,
      platform: platformMap[post.platform],
      title: post.title,
      author: post.author,
      thumbnail: post.thumbnail,
      credibilityScore: credibilityMap[post.credibilityScore],
      credibilityPercentage: post.credibilityPercentage,
      communityNotesCount: post._count?.communityNotes || 0,
      topNote: post.communityNotes?.[0]?.content,
      url: post.url,
      aiAnalysis: (post as any).aiAnalysis
    };
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkInput.trim() || isAnalyzing) return;
    
    setIsAnalyzing(true);
    
    toast({
      title: "Analyzing content...",
      description: "We're checking this link for credibility. This might take a moment! 🔍",
    });
    
    try {
      const response = await apiService.analyzePost(linkInput.trim());
      
      toast({
        title: response.cached ? "Analysis retrieved! ⚡" : "Analysis complete! ✅",
        description: response.cached 
          ? "Found existing analysis for this content."
          : "Fresh analysis completed. Check out the results below!",
      });

      // Set as current result and add to recent posts
      const newPostCard = transformPostToCardData(response.data);
      setCurrentResult(newPostCard);
      setRecentPosts(prev => [newPostCard, ...prev.slice(0, 5)]);
      
      // Clear input
      setLinkInput("");
      
      // Auto-scroll to results section after a short delay
    setTimeout(() => {
        const resultsSection = document.getElementById('results-section');
        if (resultsSection) {
          resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 500);
      
    } catch (error) {
      console.error('Analysis failed:', error);
      toast({
        title: "Analysis failed ❌",
        description: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Community notes functionality removed - focusing on AI analysis

  return (
    <div className="min-h-screen relative">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden z-10 min-h-screen flex items-center">
        {/* Subtle background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl animate-float-gentle"></div>
          <div className="absolute bottom-1/3 right-1/4 w-48 h-48 bg-purple-500/5 rounded-full blur-2xl animate-pulse-gentle"></div>
        </div>

        {/* Content */}
        <div className="relative z-10 container mx-auto px-6 py-20 text-center w-full">
          <div className="max-w-4xl mx-auto animate-fade-in-up">
            {/* Logo/Brand */}
            <div className="flex items-center justify-center gap-6 mb-12">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl flex items-center justify-center shadow-2xl transform hover:scale-105 transition-all duration-300">
                <Shield className="w-12 h-12 text-white" />
              </div>
              <div className="text-center">
                <h1 className="title-decorative animate-title-glow text-6xl md:text-8xl mb-2">
                  FaxOverCap
                </h1>
                <div className="w-32 h-1 bg-gradient-to-r from-blue-600 to-blue-400 rounded-full mx-auto opacity-60"></div>
              </div>
            </div>

            {/* Tagline */}
            <p className="text-2xl md:text-3xl font-medium text-gray-600 mb-6">
              Facts over fiction
            </p>
            <p className="text-lg md:text-xl text-gray-500 mb-12 max-w-2xl mx-auto leading-relaxed">
              Get instant AI-powered credibility checks for any social media post. 
              Simple, fast, and reliable.
            </p>

            {/* Link Input */}
            <form onSubmit={handleLinkSubmit} className="max-w-2xl mx-auto mb-16">
              <div className="flex gap-4 p-2 bg-white/90 backdrop-blur-xl rounded-3xl border border-gray-200 shadow-lg">
                <Input
                  type="url"
                  placeholder="Paste any social media link here..."
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  className="flex-1 input-apple border-0 bg-transparent text-gray-900 placeholder:text-gray-500 focus-visible:ring-0"
                  disabled={isAnalyzing}
                />
                <Button 
                  type="submit" 
                  disabled={!linkInput.trim() || isAnalyzing}
                  className="btn-primary"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Search className="w-5 h-5 mr-2" />
                      Check Facts
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Stats */}
            <div className="grid md:grid-cols-3 gap-8 max-w-3xl mx-auto mb-16">
              <div className="card-apple p-8 text-center group">
                <div className="text-4xl font-bold text-gray-900 group-hover:scale-105 transition-transform duration-200">1.2M+</div>
                <div className="text-gray-500 font-medium mt-2">Links Checked</div>
              </div>
              <div className="card-apple p-8 text-center group">
                <div className="text-4xl font-bold text-gray-900 group-hover:scale-105 transition-transform duration-200">95%</div>
                <div className="text-gray-500 font-medium mt-2">Accuracy Rate</div>
              </div>
              <div className="card-apple p-8 text-center group">
                <div className="text-4xl font-bold text-gray-900 group-hover:scale-105 transition-transform duration-200">24/7</div>
                <div className="text-gray-500 font-medium mt-2">AI Monitoring</div>
              </div>
            </div>

            {/* Supported Platforms */}
              <div className="text-center">
              <p className="text-lg text-gray-500 font-medium mb-8">Supports all major platforms</p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                {/* TikTok */}
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center hover:bg-gray-200 transition-all duration-200 group">
                  <svg className="w-6 h-6 text-gray-700" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                  </svg>
                </div>

                {/* Instagram */}
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center hover:bg-gray-200 transition-all duration-200 group">
                  <svg className="w-6 h-6 text-gray-700" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </div>

                {/* Facebook */}
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center hover:bg-gray-200 transition-all duration-200 group">
                  <svg className="w-6 h-6 text-gray-700" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </div>

                {/* Twitter/X */}
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center hover:bg-gray-200 transition-all duration-200 group">
                  <svg className="w-5 h-5 text-gray-700" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </div>

                {/* Reddit */}
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center hover:bg-gray-200 transition-all duration-200 group">
                  <svg className="w-6 h-6 text-gray-700" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
                  </svg>
                </div>

                {/* YouTube */}
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center hover:bg-gray-200 transition-all duration-200 group">
                  <svg className="w-6 h-6 text-gray-700" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Tabs Section */}
      <section className="relative z-10 py-20">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Explore More
            </h2>
            <p className="text-xl text-gray-500 max-w-2xl mx-auto">
              Discover trending misinformation and decode Gen Z slang
            </p>
          </div>

          <Tabs defaultValue="fact-check" className="max-w-5xl mx-auto">
            <TabsList className="grid w-full grid-cols-3 mb-12 bg-gray-100 rounded-2xl p-1">
              <TabsTrigger value="fact-check" className="tab-trigger flex items-center gap-2">
                <Search className="w-4 h-4" />
                Fact Check
              </TabsTrigger>
              <TabsTrigger value="trending" className="tab-trigger flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Trending News
              </TabsTrigger>
              <TabsTrigger value="slang" className="tab-trigger flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Gen Z Slang
              </TabsTrigger>
            </TabsList>

            {/* Fact Check Tab */}
            <TabsContent value="fact-check" className="space-y-8">
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <Search className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-900 mb-4">Ready to Check Facts?</h3>
                <p className="text-gray-500 mb-8 text-lg">Scroll up to paste any social media link and get instant AI analysis!</p>
                <Button 
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="btn-primary"
                >
                  Go to Fact Checker ↑
                </Button>
              </div>
            </TabsContent>

            {/* Trending News Tab */}
            <TabsContent value="trending" className="space-y-8">
              <div className="text-center mb-12">
                <h3 className="text-3xl font-bold text-gray-900 mb-4">Trending Misinformation</h3>
                <p className="text-gray-500 text-lg">See what viral content people are fact-checking right now</p>
              </div>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {trendingPosts.map((post) => (
                  <PostCard 
                    key={post.id}
                    id={post.id}
                    platform={post.platform}
                    title={post.title}
                    author={post.author}
                    thumbnail={post.thumbnail || "/placeholder.svg"}
                    credibilityScore={post.credibilityScore}
                    credibilityPercentage={post.credibilityPercentage}
                    communityNotesCount={post.communityNotesCount}
                    topNote={post.topNote}
                    url={post.url}
                    aiAnalysis={post.aiAnalysis}
                  />
                ))}
              </div>
            </TabsContent>

            {/* Gen Z Slang Tab */}
            <TabsContent value="slang" className="space-y-8">
              <div className="text-center mb-12">
                <h3 className="text-3xl font-bold text-gray-900 mb-4">Gen Z Slang Dictionary</h3>
                <p className="text-gray-500 text-lg">Decode the latest social media slang and expressions</p>
              </div>

              {/* Slang Search */}
              <div className="max-w-2xl mx-auto mb-12">
                <form onSubmit={handleSlangSearch} className="flex gap-4 p-2 bg-white/90 backdrop-blur-xl rounded-3xl border border-gray-200 shadow-lg">
                  <Input
                    type="text"
                    placeholder="Enter slang term (e.g., SYBAU, LMAO, CAP)..."
                    value={slangInput}
                    onChange={(e) => setSlangInput(e.target.value)}
                    className="flex-1 input-apple border-0 bg-transparent text-gray-900 placeholder:text-gray-500 focus-visible:ring-0"
                    disabled={isSearchingSlang}
                  />
                  <Button 
                    type="submit" 
                    disabled={!slangInput.trim() || isSearchingSlang}
                    className="btn-primary"
                  >
                    {isSearchingSlang ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Searching...
                      </>
                    ) : (
                      <>
                        <Search className="w-5 h-5 mr-2" />
                        Look Up
                      </>
                    )}
                  </Button>
                </form>
              </div>

              {/* Slang Result */}
              {slangResult && (
                <Card className="card-apple max-w-3xl mx-auto p-8 animate-scale-in">
                  <div className="text-center mb-8">
                    <div className="text-4xl font-bold text-gray-900 mb-4">
                      {slangResult.term}
                    </div>
                    <div className="w-16 h-1 bg-blue-600 rounded-full mx-auto"></div>
                  </div>
                  
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3 text-lg">Definition</h4>
                      <p className="text-gray-600 leading-relaxed">{slangResult.definition}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3 text-lg">Example</h4>
                      <p className="text-gray-600 italic leading-relaxed">"{slangResult.example}"</p>
                    </div>
                  </div>
                </Card>
              )}

              {/* Popular Slang Terms */}
              <div className="max-w-4xl mx-auto">
                <h4 className="text-2xl font-bold text-gray-900 mb-8 text-center">Popular Terms</h4>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {Object.keys(slangDictionary).map((term) => (
                    <Button
                      key={term}
                      onClick={() => {
                        setSlangInput(term);
                        handleSlangSearch({ preventDefault: () => {} } as React.FormEvent);
                      }}
                      className="btn-secondary"
                    >
                      {term.toUpperCase()}
                    </Button>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 relative z-10">
        {/* Why This Website Matters */}
        <section className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-6 font-['Poppins']">
              Why <span className="brand-text">FaxOverCap</span> Matters
            </h2>
            <div className="max-w-4xl mx-auto">
              <p className="text-lg text-muted-foreground mb-8 font-['Inter']">
                In an age of viral misinformation, we're your first line of defense against fake news and misleading content.
              </p>
              
              {/* Stats with Visual Elements */}
              <div className="grid md:grid-cols-3 gap-8 mb-8">
                <Card className="p-6 text-center glass-card animate-fade-in bg-gradient-to-br from-red-50 to-red-100 border-red-200">
                  <div className="text-3xl font-bold text-red-600 mb-2">73%</div>
                  <div className="text-sm text-red-700 font-medium">of people share news without reading it</div>
                  <div className="w-full bg-red-200 rounded-full h-2 mt-3">
                    <div className="bg-red-500 h-2 rounded-full" style={{ width: '73%' }}></div>
                  </div>
                </Card>

                <Card className="p-6 text-center glass-card animate-fade-in bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200" style={{ animationDelay: "0.1s" }}>
                  <div className="text-3xl font-bold text-yellow-600 mb-2">6x</div>
                  <div className="text-sm text-yellow-700 font-medium">faster fake news spreads than truth</div>
                  <div className="w-full bg-yellow-200 rounded-full h-2 mt-3">
                    <div className="bg-yellow-500 h-2 rounded-full" style={{ width: '100%' }}></div>
                  </div>
                </Card>

                <Card className="p-6 text-center glass-card animate-fade-in bg-gradient-to-br from-green-50 to-green-100 border-green-200" style={{ animationDelay: "0.2s" }}>
                  <div className="text-3xl font-bold text-green-600 mb-2">95%</div>
                  <div className="text-sm text-green-700 font-medium">accuracy with AI fact-checking</div>
                  <div className="w-full bg-green-200 rounded-full h-2 mt-3">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '95%' }}></div>
                  </div>
                </Card>
              </div>

              <p className="text-base text-muted-foreground font-['Inter']">
                🛡️ <strong>FaxOverCap</strong> uses advanced AI to analyze content credibility in seconds, helping you make informed decisions about what you share and believe.
              </p>
            </div>
          </div>
        </section>

        {/* Results Section */}
        {currentResult && (
          <section id="results-section" className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Analysis Results ✨
              </h2>
              <p className="text-lg text-muted-foreground mb-6">
                Here's what we found about your submitted content
              </p>
            </div>
            
            <div className="w-full max-w-6xl mx-auto">
              <HorizontalPostCard {...currentResult} />
            </div>
          </section>
        )}

        {/* How FaxOverCap Works */}
        <section className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 font-['Poppins']">
              How <span className="brand-text">FaxOverCap</span> Works
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto font-['Inter']">
              Our advanced AI analyzes content against trusted sources and credibility signals
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card className="p-8 text-center glass-card animate-fade-in bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 hover:shadow-lg transition-all duration-300">
              <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Search className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-3 font-['Poppins']">1. Paste Link</h3>
              <p className="text-sm text-muted-foreground font-['Inter']">
                Drop any social media link and we'll fetch the content instantly with advanced scraping
              </p>
              <div className="mt-4 flex justify-center">
                <div className="w-12 h-1 bg-blue-500 rounded-full"></div>
              </div>
            </Card>

            <Card className="p-8 text-center glass-card animate-fade-in bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 hover:shadow-lg transition-all duration-300" style={{ animationDelay: "0.1s" }}>
              <div className="w-16 h-16 bg-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-3 font-['Poppins']">2. AI Analysis</h3>
              <p className="text-sm text-muted-foreground font-['Inter']">
                Our AI checks against fact-check databases, analyzes language patterns, and assesses credibility
              </p>
              <div className="mt-4 flex justify-center">
                <div className="w-12 h-1 bg-purple-500 rounded-full"></div>
              </div>
            </Card>

            <Card className="p-8 text-center glass-card animate-fade-in bg-gradient-to-br from-green-50 to-green-100 border-green-200 hover:shadow-lg transition-all duration-300" style={{ animationDelay: "0.2s" }}>
              <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-3 font-['Poppins']">3. Get Results</h3>
              <p className="text-sm text-muted-foreground font-['Inter']">
                Receive detailed analysis with TLDR, summary, debunking info, and translate to 12 languages
              </p>
              <div className="mt-4 flex justify-center">
                <div className="w-12 h-1 bg-green-500 rounded-full"></div>
              </div>
            </Card>
          </div>
        </section>

        {/* Recent Posts */}
        <section className="mb-16">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-4 font-['Poppins']">
              Recently Checked Posts 🔥
            </h2>
            <p className="text-muted-foreground font-['Inter']">
              See what the community is fact-checking right now
            </p>
          </div>

          {recentPosts.length > 0 ? (
          <div className="flex gap-6 justify-center flex-wrap">
              {recentPosts.map((post) => (
                <div key={post.id} className="cursor-pointer">
                <PostCard {...post} />
              </div>
            ))}
          </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No posts analyzed yet</h3>
              <p className="text-muted-foreground mb-4">
                Be the first to fact-check some content! Paste a link above to get started.
              </p>
            </div>
          )}
        </section>

        {/* Community Notes section removed - focusing on AI analysis */}
      </main>
    </div>
  );
};

export default Index;