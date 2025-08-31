import { useState } from "react";
import { Search, Sparkles, TrendingUp, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { PostCard } from "@/components/PostCard";
import { CommunityNotes } from "@/components/CommunityNotes";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@/assets/hero-bg.jpg";
import sampleTikTok from "@/assets/sample-tiktok.jpg";
import sampleInstagram from "@/assets/sample-instagram.jpg";

// Sample data
const samplePosts = [
  {
    id: "1",
    platform: "tiktok" as const,
    title: "This simple trick can cure any cold in 24 hours! Doctors hate this one secret that...",
    author: "healthguru2024",
    thumbnail: sampleTikTok,
    credibilityScore: "false" as const,
    credibilityPercentage: 15,
    communityNotesCount: 7,
    topNote: "No scientific evidence supports claims of 24-hour cold cures. The common cold typically lasts 7-10 days regardless of treatment.",
    url: "https://tiktok.com/example"
  },
  {
    id: "2", 
    platform: "instagram" as const,
    title: "BREAKING: Local hero saves entire family from house fire using this unexpected method",
    author: "newsfeed_daily",
    thumbnail: sampleInstagram,
    credibilityScore: "credible" as const,
    credibilityPercentage: 92,
    communityNotesCount: 3,
    topNote: "Confirmed by local fire department and multiple news outlets. Hero used garden hose to create safe exit path.",
    url: "https://instagram.com/example"
  }
];

const sampleNotes = [
  {
    id: "1",
    author: "Dr_FactCheck",
    content: "Multiple peer-reviewed studies show that there's no way to cure a cold in 24 hours. The immune system needs time to fight off the virus naturally.",
    source: "https://pubmed.ncbi.nlm.nih.gov/example",
    helpful: 24,
    notHelpful: 3,
    timestamp: "2 hours ago"
  },
  {
    id: "2",
    author: "MedStudent2024",
    content: "While some remedies can help with symptoms, claiming a 24-hour cure is misleading and potentially harmful if people delay proper medical care.",
    helpful: 18,
    notHelpful: 1,
    timestamp: "4 hours ago"
  }
];

const Index = () => {
  const [linkInput, setLinkInput] = useState("");
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const { toast } = useToast();

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkInput.trim()) return;
    
    toast({
      title: "Analyzing content...",
      description: "We're checking this link for credibility. This might take a moment! 🔍",
    });
    
    // Here you would normally send to your API
    setTimeout(() => {
      toast({
        title: "Analysis complete! ✅",
        description: "Check out the results below.",
      });
    }, 2000);
  };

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
                <Button type="submit" className="bg-white text-primary hover:bg-white/90 px-6">
                  <Search className="w-4 h-4 mr-2" />
                  Check It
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

        {/* Sample Posts */}
        <section className="mb-16">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              Recently Checked Posts 🔥
            </h2>
            <p className="text-muted-foreground">
              See what the community is fact-checking right now
            </p>
          </div>

          <div className="flex gap-6 justify-center flex-wrap">
            {samplePosts.map((post) => (
              <div key={post.id} onClick={() => setSelectedPost(post.id)} className="cursor-pointer">
                <PostCard {...post} />
              </div>
            ))}
          </div>
        </section>

        {/* Community Notes Detail */}
        {selectedPost && (
          <section className="max-w-2xl mx-auto animate-fade-in">
            <div className="mb-4">
              <Button 
                variant="ghost" 
                onClick={() => setSelectedPost(null)}
                className="mb-4"
              >
                ← Back to posts
              </Button>
              <h2 className="text-xl font-bold">
                Community Notes for: {samplePosts.find(p => p.id === selectedPost)?.title.slice(0, 50)}...
              </h2>
            </div>
            <CommunityNotes 
              notes={sampleNotes}
              onAddNote={(content, source) => {
                toast({
                  title: "Note added! 🎉",
                  description: "Thanks for helping the community stay informed!",
                });
              }}
            />
          </section>
        )}
      </main>
    </div>
  );
};

export default Index;