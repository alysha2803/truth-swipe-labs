import { useState, useEffect } from "react";
import { Search, Sparkles, TrendingUp, Shield, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { PostCard } from "@/components/PostCard";
import { HorizontalPostCard } from "@/components/HorizontalPostCard";
import { useToast } from "@/hooks/use-toast";
import { apiService, Post, CommunityNote, mapPlatformToDisplay, mapCredibilityScore } from "@/services/api";
import heroImage from "@/assets/hero-bg.jpg";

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
  const { toast } = useToast();

  // Load recent posts on component mount
  useEffect(() => {
    loadRecentPosts();
  }, []);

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
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <img 
            src={heroImage} 
            alt="TruthSwipe Hero Background"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 brand-gradient opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/20 to-background" />
        </div>

        {/* Content */}
        <div className="relative z-10 container mx-auto px-4 py-20 text-center">
          <div className="max-w-4xl mx-auto animate-fade-in">
            {/* Logo/Brand */}
            <div className="flex items-center justify-center gap-3 mb-6">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-4xl md:text-6xl font-bold text-white">
                Truth<span className="brand-text">Swipe</span>
              </h1>
            </div>

            {/* Tagline */}
            <p className="text-xl md:text-2xl text-white/90 mb-4">
              Swipe to check truth 🚀
            </p>
            <p className="text-lg text-white/80 mb-8 max-w-2xl mx-auto">
              Paste any TikTok, Instagram, Reddit, or Twitter link to get instant credibility checks 
              powered by AI and community notes. Cut through the noise! ✨
            </p>

            {/* Link Input */}
            <form onSubmit={handleLinkSubmit} className="max-w-2xl mx-auto mb-8">
              <div className="flex gap-2 p-2 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
                <Input
                  type="url"
                  placeholder="Paste a link to check the truth..."
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  className="flex-1 border-0 bg-transparent text-white placeholder:text-white/60 focus-visible:ring-0"
                />
                <Button 
                  type="submit" 
                  disabled={isAnalyzing}
                  className="bg-white text-primary hover:bg-white/90 px-6"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4 mr-2" />
                      Check It
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Stats */}
            <div className="flex items-center justify-center gap-8 text-white/80">
              <div className="text-center">
                <div className="text-2xl font-bold">1.2M+</div>
                <div className="text-sm">Links Checked</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">95%</div>
                <div className="text-sm">Accuracy Rate</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">24/7</div>
                <div className="text-sm">AI Monitoring</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        {/* Features */}
        <section className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How <span className="brand-text">TruthSwipe</span> Works
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Our AI analyzes content against trusted sources while the community adds context
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <Card className="p-6 text-center glass-card animate-fade-in">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Search className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">1. Paste Link</h3>
              <p className="text-sm text-muted-foreground">
                Drop any social media link and we'll fetch the content instantly
              </p>
            </Card>

            <Card className="p-6 text-center glass-card animate-fade-in" style={{ animationDelay: "0.1s" }}>
              <div className="w-12 h-12 bg-secondary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="font-semibold mb-2">2. AI Analysis</h3>
              <p className="text-sm text-muted-foreground">
                Our AI checks against fact-check databases and credibility signals
              </p>
            </Card>

            <Card className="p-6 text-center glass-card animate-fade-in" style={{ animationDelay: "0.2s" }}>
              <div className="w-12 h-12 bg-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-semibold mb-2">3. Community Notes</h3>
              <p className="text-sm text-muted-foreground">
                Real people add context and sources to help you understand better
              </p>
            </Card>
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

        {/* Recent Posts */}
        <section className="mb-16">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              Recently Checked Posts 🔥
            </h2>
            <p className="text-muted-foreground">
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