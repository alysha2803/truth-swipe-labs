import { ExternalLink, MessageCircle, ThumbsUp, ThumbsDown, Sparkles } from "lucide-react";
import { CredibilityMeter, CredibilityScore } from "./CredibilityMeter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PostCardProps {
  id: string;
  platform: "tiktok" | "instagram" | "reddit" | "twitter" | "youtube";
  title: string;
  author: string;
  thumbnail: string;
  credibilityScore: CredibilityScore;
  credibilityPercentage: number;
  communityNotesCount: number;
  topNote?: string;
  url: string;
  aiAnalysis?: string;
}

const platformConfig = {
  tiktok: { name: "TikTok", color: "from-pink-500 to-cyan-500", emoji: "🎵" },
  instagram: { name: "Instagram", color: "from-purple-500 to-pink-500", emoji: "📸" },
  reddit: { name: "Reddit", color: "from-orange-500 to-red-500", emoji: "🔥" },
  twitter: { name: "X", color: "from-blue-400 to-blue-600", emoji: "🐦" },
  youtube: { name: "YouTube", color: "from-red-500 to-red-600", emoji: "📺" },
};

export const PostCard = ({
  platform,
  title,
  author,
  thumbnail,
  credibilityScore,
  credibilityPercentage,
  communityNotesCount,
  topNote,
  url,
  aiAnalysis
}: PostCardProps) => {
  const platformInfo = platformConfig[platform];

  return (
    <Card className="post-card p-0 max-w-md w-full swipe-card animate-fade-in">
      {/* Platform Header */}
      <div className="flex items-center justify-between p-4 pb-2">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full ${platformInfo.color} flex items-center justify-center text-white text-sm font-bold`}>
            {platformInfo.emoji}
          </div>
          <div>
            <p className="font-medium text-sm">{platformInfo.name}</p>
            <p className="text-xs text-muted-foreground">@{author}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="w-4 h-4" />
          </a>
        </Button>
      </div>

      {/* Content Preview */}
      <div className="px-4 pb-3">
        <div className="relative rounded-xl overflow-hidden mb-3">
          {thumbnail && thumbnail !== 'null' ? (
            <img 
              src={thumbnail} 
              alt="Post preview"
              className="w-full h-48 object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                target.nextElementSibling?.classList.remove('hidden');
              }}
            />
          ) : null}
          <div className={`w-full h-48 bg-gradient-to-br ${platformInfo.color} flex items-center justify-center ${thumbnail && thumbnail !== 'null' ? 'hidden' : ''}`}>
            <div className="text-center text-white">
              <div className="text-4xl mb-2">{platformInfo.emoji}</div>
              <div className="text-sm font-medium">{platformInfo.name} Post</div>
            </div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        </div>
        <h3 className="font-medium text-sm leading-tight line-clamp-2 mb-3">
          {title}
        </h3>
      </div>

      {/* Credibility Score */}
      <div className="px-4 pb-3">
        <CredibilityMeter 
          score={credibilityScore}
          percentage={credibilityPercentage}
          className="mb-3"
        />
      </div>

      {/* AI Analysis Summary */}
      {aiAnalysis && (
        <div className="px-4 pb-3">
          <div className="glass-card p-3 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">AI Analysis</span>
            </div>
            <div className="text-sm text-muted-foreground space-y-2">
              {aiAnalysis.split('\n\n').map((section, index) => {
                if (section.startsWith('Summary:')) {
                  return (
                    <div key={index} className="border-l-2 border-primary/30 pl-3">
                      <p className="font-medium text-primary text-xs mb-1">SUMMARY</p>
                      <p className="text-xs leading-relaxed">{section.replace('Summary: ', '')}</p>
                    </div>
                  );
                } else if (section.startsWith('Debunking:')) {
                  return (
                    <div key={index} className="border-l-2 border-red-300 pl-3">
                      <p className="font-medium text-red-600 text-xs mb-1">FACT CHECK</p>
                      <p className="text-xs leading-relaxed text-red-700">{section.replace('Debunking: ', '')}</p>
                    </div>
                  );
                } else if (index === 0) {
                  return (
                    <div key={index}>
                      <p className="text-xs leading-relaxed">{section}</p>
                    </div>
                  );
                }
                return null;
              }).filter(Boolean)}
            </div>
          </div>
        </div>
      )}

      {/* Actions simplified */}
      <div className="flex items-center justify-center p-4 pt-2 border-t border-border/50">
        <a href={url} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" size="sm">
            View Original Post
          </Button>
        </a>
      </div>
    </Card>
  );
};