import { useState } from "react";
import { ExternalLink, MessageCircle, ThumbsUp, ThumbsDown, Sparkles, ChevronDown, Languages, Loader2 } from "lucide-react";
import { CredibilityMeter, CredibilityScore } from "./CredibilityMeter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { apiService } from "@/services/api";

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

  const languages = [
    { code: "Spanish", name: "Español" },
    { code: "French", name: "Français" },
    { code: "German", name: "Deutsch" },
    { code: "Chinese", name: "中文" },
    { code: "Japanese", name: "日本語" },
    { code: "Korean", name: "한국어" },
    { code: "Indonesian", name: "Bahasa Indonesia" },
    { code: "Malay", name: "Bahasa Melayu" },
    { code: "Thai", name: "ไทย" },
    { code: "Vietnamese", name: "Tiếng Việt" },
    { code: "Bangla", name: "বাংলা" },
    { code: "Hindi", name: "हिन्दी" }
  ];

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
  const [translatedAnalysis, setTranslatedAnalysis] = useState<string | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationStatus, setTranslationStatus] = useState<string>('');

  const translateAnalysis = async (targetLanguage: string) => {
    if (!aiAnalysis) return;
    
    setIsTranslating(true);
    setTranslationStatus(`Translating to ${targetLanguage}...`);
    
    try {
      // Extract different sections from aiAnalysis
      const sections = aiAnalysis.split('\n\n');
      const textsToTranslate: string[] = [];
      
      sections.forEach(section => {
        if (section.startsWith('TLDR:')) {
          textsToTranslate.push(section.replace('TLDR: ', ''));
        } else if (section.startsWith('Summary:')) {
          textsToTranslate.push(section.replace('Summary: ', ''));
        } else if (section.startsWith('Debunking:')) {
          textsToTranslate.push(section.replace('Debunking: ', ''));
        } else if (!section.startsWith('Image Analysis:')) {
          textsToTranslate.push(section);
        }
      });

      // Use the API service for translation
      const data = await apiService.translateTexts(
        textsToTranslate,
        'English',
        targetLanguage,
        'PAX',
        'truthswipe-mcp',
        'This is a fact-checking analysis of social media content. Please maintain the tone and meaning while making it natural in the target language.'
      );

      if (data.success) {
        
        // Reconstruct the analysis with translated sections
        let translatedText = '';
        let textIndex = 0;
        
        sections.forEach((section, index) => {
          if (section.startsWith('TLDR:')) {
            const translated = data.translations[textIndex]?.translatedText || section.replace('TLDR: ', '');
            translatedText += `TLDR: ${translated}`;
            textIndex++;
          } else if (section.startsWith('Summary:')) {
            const translated = data.translations[textIndex]?.translatedText || section.replace('Summary: ', '');
            translatedText += `Summary: ${translated}`;
            textIndex++;
          } else if (section.startsWith('Debunking:')) {
            const translated = data.translations[textIndex]?.translatedText || section.replace('Debunking: ', '');
            translatedText += `Debunking: ${translated}`;
            textIndex++;
          } else if (section.startsWith('Image Analysis:')) {
            translatedText += section; // Keep image analysis in English
          } else {
            const translated = data.translations[textIndex]?.translatedText || section;
            translatedText += translated;
            textIndex++;
          }
          
          if (index < sections.length - 1) {
            translatedText += '\n\n';
          }
        });
        
        setTranslatedAnalysis(translatedText);
        setCurrentLanguage(targetLanguage);
        setTranslationStatus(`✅ Translated to ${targetLanguage}`);
        
        // Clear success message after 2 seconds
        setTimeout(() => setTranslationStatus(''), 2000);
      } else {
        throw new Error('Translation request failed');
      }
    } catch (error) {
      console.error('Translation failed:', error);
      setTranslationStatus('❌ Translation failed. Please try again.');
      setTimeout(() => setTranslationStatus(''), 3000);
    } finally {
      setIsTranslating(false);
    }
  };

  const revertToEnglish = () => {
    setTranslatedAnalysis(null);
    setCurrentLanguage(null);
    setTranslationStatus('');
  };

  const displayAnalysis = translatedAnalysis || aiAnalysis;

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
              {translationStatus && (
                <div className="ml-auto">
                  <Badge 
                    variant={translationStatus.includes('✅') ? 'default' : translationStatus.includes('❌') ? 'destructive' : 'secondary'}
                    className="text-xs animate-pulse"
                  >
                    {translationStatus}
                  </Badge>
                </div>
              )}
            </div>
            <div className="text-sm text-muted-foreground space-y-2">
              <div className={`transition-all duration-500 ${isTranslating ? 'opacity-50 scale-95' : 'opacity-100 scale-100'}`}>
              {displayAnalysis?.split('\n\n').map((section, index) => {
                if (section.startsWith('TLDR:')) {
                  return (
                    <div key={index} className="mb-4">
                      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 p-[2px]">
                        <div className="bg-background rounded-xl p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-6 h-6 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                              <span className="text-white text-xs font-bold">⚡</span>
                            </div>
                            <span className="font-bold text-sm bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                              TLDR
                            </span>
                          </div>
                          <div className="text-center">
                            <p className="text-lg font-bold leading-tight">
                              {section.replace('TLDR: ', '')}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                } else if (section.startsWith('Summary:')) {
                  return (
                    <div key={index}>
                      <Accordion type="single" collapsible className="w-full">
                        <AccordionItem value="summary" className="border-l-2 border-primary/30 pl-3 border-b-0">
                          <AccordionTrigger className="py-2 hover:no-underline">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-primary text-xs">SUMMARY</p>
                              <Badge variant="outline" className="text-xs">Click to expand</Badge>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pb-3">
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {section.replace('Summary: ', '')}
                            </p>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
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
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between p-4 pt-2 border-t border-border/50 gap-2">
        {/* Translation Button */}
        {aiAnalysis && (
          <div>
            {currentLanguage ? (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={revertToEnglish}
                disabled={isTranslating}
                className="flex items-center gap-2"
              >
                {isTranslating ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Languages className="w-3 h-3" />
                )}
                Revert to English
              </Button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled={isTranslating}
                    className="flex items-center gap-2"
                  >
                    {isTranslating ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Languages className="w-3 h-3" />
                    )}
                    Translate to...
                    <ChevronDown className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  {languages.map((lang) => (
                    <DropdownMenuItem
                      key={lang.code}
                      onClick={() => translateAnalysis(lang.code)}
                      className="cursor-pointer"
                    >
                      {lang.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        )}
        
        {/* View Original Post Button */}
        <a href={url} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <ExternalLink className="w-3 h-3" />
            View Original Post
          </Button>
        </a>
      </div>
    </Card>
  );
};