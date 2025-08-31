import { ExternalLink, MessageCircle, ThumbsUp, ThumbsDown } from "lucide-react";
import { CredibilityMeter, CredibilityScore } from "./CredibilityMeter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PostCardProps {
  id: string;
  platform: "tiktok" | "instagram" | "reddit" | "twitter";
  title: string;
  author: string;
  thumbnail: string;
  credibilityScore: CredibilityScore;
  credibilityPercentage: number;
  communityNotesCount: number;
  topNote?: string;
  url: string;
}

const platformConfig = {
  tiktok: { name: "TikTok", color: "bg-black", emoji: "🎵" },
  instagram: { name: "Instagram", color: "bg-gradient-to-r from-purple-500 to-pink-500", emoji: "📸" },
  reddit: { name: "Reddit", color: "bg-orange-500", emoji: "🔥" },
  twitter: { name: "X", color: "bg-black", emoji: "🐦" },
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
  url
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
          <img 
            src={thumbnail} 
            alt="Post preview"
            className="w-full h-48 object-cover"
          />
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

      {/* Community Notes Preview */}
      {topNote && (
        <div className="px-4 pb-3">
          <div className="glass-card p-3 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <MessageCircle className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">Community Note</span>
              <Badge variant="secondary" className="text-xs">
                +{communityNotesCount}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {topNote}
            </p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between p-4 pt-2 border-t border-border/50">
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-credible transition-colors">
            <ThumbsUp className="w-4 h-4" />
            <span>Helpful</span>
          </button>
          <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-false transition-colors">
            <ThumbsDown className="w-4 h-4" />
            <span>Not Helpful</span>
          </button>
        </div>
        <Button variant="outline" size="sm">
          View Details
        </Button>
      </div>
    </Card>
  );
};