import { useState } from "react";
import { ExternalLink, Sparkles, Languages, Loader2, ChevronDown } from "lucide-react";
import { CredibilityMeter, CredibilityScore } from "./CredibilityMeter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { apiService } from "@/services/api";

interface HorizontalPostCardProps {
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
  tiktok: { 
    emoji: "🎵", 
    name: "TikTok", 
    color: "from-black to-red-500",
    gradient: "from-gray-900 via-gray-800 to-black"
  },
  instagram: { 
    emoji: "📸", 
    name: "Instagram", 
    color: "from-purple-500 to-pink-500",
    gradient: "from-purple-600 via-pink-500 to-orange-400"
  },
  reddit: { 
    emoji: "🔥", 
    name: "Reddit", 
    color: "from-orange-500 to-red-600",
    gradient: "from-orange-600 via-red-500 to-red-600"
  },
  twitter: { 
    emoji: "🐦", 
    name: "Twitter", 
    color: "from-blue-400 to-blue-600",
    gradient: "from-blue-500 via-blue-400 to-cyan-400"
  },
  youtube: { 
    emoji: "📺", 
    name: "YouTube", 
    color: "from-red-500 to-red-700",
    gradient: "from-red-600 via-red-500 to-red-700"
  },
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

export const HorizontalPostCard = ({
  platform,
  title,
  author,
  thumbnail,
  credibilityScore,
  credibilityPercentage,
  url,
  aiAnalysis
}: HorizontalPostCardProps) => {
  const config = platformConfig[platform];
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
    <Card className="glass-card overflow-hidden hover:shadow-xl transition-all duration-300 w-full">
      <div className="flex flex-col lg:flex-row">
        {/* Left side - Image and basic info */}
        <div className="lg:w-1/3 relative">
          {thumbnail && thumbnail !== 'null' ? (
            <img 
              src={thumbnail} 
              alt={title}
              className="w-full h-64 lg:h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const fallback = target.nextElementSibling as HTMLElement;
                if (fallback) fallback.style.display = 'flex';
              }}
            />
          ) : null}
          <div 
            className={`w-full h-64 lg:h-full bg-gradient-to-br ${config.gradient} flex items-center justify-center text-white text-6xl ${thumbnail && thumbnail !== 'null' ? 'hidden' : 'flex'}`}
          >
            {config.emoji}
          </div>
          
          {/* Platform badge */}
          <div className="absolute top-4 left-4">
            <Badge className={`bg-gradient-to-r ${config.color} text-white border-0`}>
              {config.emoji} {config.name}
            </Badge>
          </div>
          
          {/* Credibility badge */}
          <div className="absolute top-4 right-4">
            <CredibilityMeter 
              score={credibilityScore} 
              percentage={credibilityPercentage} 
            />
          </div>
        </div>

        {/* Right side - Content and analysis */}
        <div className="lg:w-2/3 p-6 flex flex-col">
          {/* Header */}
          <div className="mb-4">
            <h3 className="font-semibold text-lg mb-2 line-clamp-2">{title}</h3>
            <p className="text-sm text-muted-foreground">
              {config.emoji} {config.name} @{author}
            </p>
          </div>

          {/* AI Analysis */}
          {aiAnalysis && (
            <div className="flex-1">
              <div className="glass-card p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <span className="text-base font-medium">AI Analysis</span>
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
                <div className="text-sm text-muted-foreground space-y-3">
                  <div className={`transition-all duration-500 ${isTranslating ? 'opacity-50 scale-95' : 'opacity-100 scale-100'}`}>
                  {displayAnalysis?.split('\n\n').map((section, index) => {
                    if (section.startsWith('TLDR:')) {
                      return (
                        <div key={index} className="mb-4">
                          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 p-[2px]">
                            <div className="bg-background rounded-xl p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-7 h-7 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                                  <span className="text-white text-sm font-bold">⚡</span>
                                </div>
                                <span className="font-bold text-base bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                                  TLDR
                                </span>
                              </div>
                              <div className="text-center">
                                <p className="text-xl font-bold leading-tight">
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
                                  <p className="font-medium text-primary text-sm">SUMMARY</p>
                                  <Badge variant="outline" className="text-xs">Click to expand</Badge>
                                </div>
                              </AccordionTrigger>
                              <AccordionContent className="pb-3">
                                <p className="text-sm leading-relaxed text-muted-foreground">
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
                          <p className="font-medium text-red-600 text-sm mb-1">FACT CHECK</p>
                          <p className="text-sm leading-relaxed text-red-700">{section.replace('Debunking: ', '')}</p>
                        </div>
                      );
                    } else if (index === 0) {
                      return (
                        <div key={index}>
                          <p className="text-sm leading-relaxed">{section}</p>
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
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-border/50 gap-3">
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
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Languages className="w-4 h-4" />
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
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Languages className="w-4 h-4" />
                        )}
                        Translate to...
                        <ChevronDown className="w-4 h-4" />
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
                <ExternalLink className="w-4 h-4" />
                View Original Post
              </Button>
            </a>
          </div>
        </div>
      </div>
    </Card>
  );
};
