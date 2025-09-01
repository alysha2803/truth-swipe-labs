import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());

// Simple health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    message: 'TruthSwipe API is running! 🚀',
    version: '1.0.0'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'TruthSwipe API is running! 🚀',
    version: '1.0.0',
    endpoints: [
      'GET /api/health - Health check',
      'POST /api/posts/analyze - Analyze URL (demo)',
      'GET /api/posts/recent - Get recent posts (demo)'
    ]
  });
});

// AI-powered analyze endpoint
app.post('/api/posts/analyze', async (req, res) => {
  const { url } = req.body;
  
  if (!url) {
    return res.status(400).json({
      success: false,
      error: 'URL is required'
    });
  }

  try {
    // Extract basic info from URL
    const platform = detectPlatform(url);
    
    // Scrape real content from the URL
    const scrapedContent = await scrapeRealContent(url, platform);

    // AI Analysis - Try OpenRouter first, fallback to Ollama
    let aiAnalysis = 'AI analysis in progress...';
    let credibilityScore = 'UNCLEAR';
    let credibilityPercentage = 50;

    try {
      // For demo, we'll use a sample image URL if it's an Instagram/TikTok post
      const sampleImageUrl = (platform === 'INSTAGRAM' || platform === 'TIKTOK') 
        ? `https://via.placeholder.com/400x400/${getColorForPlatform(platform)}/ffffff?text=Sample+${platform}+Image`
        : null;
      
      let analysisResult;
      
      // Try OpenRouter first if API key is available
      if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== 'your_openrouter_api_key_here') {
        try {
          console.log('🔄 Trying OpenRouter Gemini first...');
          analysisResult = await analyzeWithAI({
            ...scrapedContent,
            platform: platform
          }, sampleImageUrl);
          console.log('✅ OpenRouter Gemini analysis successful!');
        } catch (openrouterError) {
          console.log('❌ OpenRouter failed, falling back to Ollama:', openrouterError.message);
          analysisResult = await analyzeWithOllama({
            ...scrapedContent,
            platform: platform
          }, sampleImageUrl);
          console.log('✅ Ollama fallback successful!');
        }
      } else {
        console.log('🏠 Using Ollama (no OpenRouter key)...');
        analysisResult = await analyzeWithOllama({
          ...scrapedContent,
          platform: platform
        }, sampleImageUrl);
      }
        
        aiAnalysis = analysisResult.reasoning;
        if (analysisResult.imageAnalysis) {
          aiAnalysis += `\n\nImage Analysis: ${analysisResult.imageAnalysis}`;
        }
        credibilityScore = analysisResult.score;
        credibilityPercentage = analysisResult.percentage;
        
        // Add TLDR, summary and debunking to the post data
        if (analysisResult.tldr) {
          aiAnalysis += `\n\nTLDR: ${analysisResult.tldr}`;
        }
        if (analysisResult.summary) {
          aiAnalysis += `\n\nSummary: ${analysisResult.summary}`;
        }
        if (analysisResult.debunking && analysisResult.debunking.trim()) {
          aiAnalysis += `\n\nDebunking: ${analysisResult.debunking}`;
        }
    } catch (error) {
      console.error('Ollama AI analysis failed:', error);
      aiAnalysis = 'AI analysis temporarily unavailable. Please ensure Ollama is running with llama3.1 model.';
    }

    const analyzedPost = {
      id: 'post_' + Date.now(),
      url: url,
      platform: platform,
      title: scrapedContent.title,
      author: scrapedContent.author,
      thumbnail: scrapedContent.thumbnail || `https://via.placeholder.com/300x200/${getColorForPlatform(platform)}/ffffff?text=${platform}`,
      credibilityScore: credibilityScore,
      credibilityPercentage: credibilityPercentage,
      aiAnalysis: aiAnalysis,
      viewCount: Math.floor(Math.random() * 1000),
      checkCount: Math.floor(Math.random() * 50),
      communityNotes: [],
      _count: { communityNotes: 0 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    res.json({
      success: true,
      data: analyzedPost,
      cached: false,
      analysis: {
        credibility: {
          score: credibilityScore,
          percentage: credibilityPercentage,
          reasoning: aiAnalysis
        },
        factCheck: {
          summary: 'Fact-check analysis would appear here with real API integration',
          resultsCount: 0
        }
      }
    });

  } catch (error) {
    console.error('Analysis failed:', error);
    res.status(500).json({
      success: false,
      error: 'Analysis failed. Please try again.'
    });
  }
});

// Real content scraping function
async function scrapeRealContent(url, platform) {
  try {
    console.log(`Scraping real content from ${platform}: ${url}`);
    
    // Use different scraping strategies based on platform
    switch (platform) {
      case 'REDDIT':
        return await scrapeReddit(url);
      case 'YOUTUBE':
        return await scrapeYouTube(url);
      case 'TIKTOK':
        return await scrapeTikTok(url);
      case 'INSTAGRAM':
        return await scrapeInstagram(url);
      case 'TWITTER':
        return await scrapeTwitter(url);
      default:
        return await scrapeGeneric(url);
    }
  } catch (error) {
    console.error(`Scraping failed for ${url}:`, error);
    return {
      title: `Unable to fetch content from ${platform}`,
      author: 'Unknown',
      content: 'Content could not be extracted. This may be due to privacy settings or platform restrictions.',
      thumbnail: null
    };
  }
}

async function scrapeReddit(url) {
  try {
    // Reddit JSON API approach
    const jsonUrl = url.endsWith('/') ? url + '.json' : url + '.json';
    
    const response = await fetch(jsonUrl, {
      headers: {
        'User-Agent': 'TruthSwipe/1.0 (Fact-checking bot)'
      }
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const data = await response.json();
    const postData = data[0]?.data?.children?.[0]?.data;
    
    if (!postData) throw new Error('No post data found');

    return {
      title: postData.title || 'Reddit Post',
      author: postData.author || 'Unknown',
      content: postData.selftext || postData.title || 'No content available',
      thumbnail: postData.thumbnail !== 'self' && postData.thumbnail !== 'default' ? postData.thumbnail : null
    };
  } catch (error) {
    throw new Error(`Reddit scraping failed: ${error.message}`);
  }
}

async function scrapeYouTube(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const html = await response.text();
    
    // Extract title from meta tags
    const titleMatch = html.match(/<meta property="og:title" content="([^"]*)"/) || 
                      html.match(/<title>([^<]*)<\/title>/);
    const title = titleMatch ? titleMatch[1].replace(' - YouTube', '') : 'YouTube Video';
    
    // Extract channel name
    const channelMatch = html.match(/<meta name="author" content="([^"]*)"/) ||
                        html.match(/"ownerChannelName":"([^"]*)"/) ||
                        html.match(/"author":"([^"]*)"/) ||
                        html.match(/<link itemprop="name" content="([^"]*)">/);
    const author = channelMatch ? channelMatch[1] : 'Unknown Channel';
    
    // Extract description
    const descMatch = html.match(/<meta property="og:description" content="([^"]*)"/) ||
                     html.match(/<meta name="description" content="([^"]*)">/);
    const content = descMatch ? descMatch[1] : title;
    
    // Extract thumbnail
    const thumbMatch = html.match(/<meta property="og:image" content="([^"]*)">/);
    const thumbnail = thumbMatch ? thumbMatch[1] : null;

    return {
      title: title,
      author: author,
      content: content,
      thumbnail: thumbnail
    };
  } catch (error) {
    throw new Error(`YouTube scraping failed: ${error.message}`);
  }
}

async function scrapeTikTok(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1'
      }
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const html = await response.text();
    
    // Try to extract JSON data from script tags (TikTok embeds data this way)
    const jsonMatch = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application\/json">([^<]+)<\/script>/) ||
                     html.match(/<script id="SIGI_STATE" type="application\/json">([^<]+)<\/script>/) ||
                     html.match(/"ItemModule":\{[^}]+\}/) ||
                     html.match(/"videoData":\{[^}]+\}/);
    
    let title = 'TikTok Video';
    let content = '';
    let author = 'Unknown';
    let thumbnail = null;
    
    if (jsonMatch) {
      try {
        const jsonStr = jsonMatch[1] || jsonMatch[0];
        // Try to parse and extract video info
        if (jsonStr.includes('"desc"') || jsonStr.includes('"title"')) {
          const descMatch = jsonStr.match(/"desc":"([^"]*)"/) || jsonStr.match(/"title":"([^"]*)"/) || jsonStr.match(/"text":"([^"]*)"/) ;
          if (descMatch) {
            content = descMatch[1].replace(/\\u[\dA-F]{4}/gi, '').replace(/\\n/g, ' ').trim();
            title = content.length > 50 ? content.substring(0, 50) + '...' : content;
          }
          
          const authorMatch = jsonStr.match(/"uniqueId":"([^"]*)"/) || jsonStr.match(/"nickname":"([^"]*)"/) || jsonStr.match(/"author":"([^"]*)"/) ;
          if (authorMatch) {
            author = authorMatch[1];
          }
          
          const thumbMatch = jsonStr.match(/"cover":"([^"]*)"/) || jsonStr.match(/"dynamicCover":"([^"]*)"/) || jsonStr.match(/"originCover":"([^"]*)"/) ;
          if (thumbMatch) {
            thumbnail = thumbMatch[1].replace(/\\u002F/g, '/');
          }
        }
      } catch (e) {
        console.log('Failed to parse TikTok JSON, falling back to meta tags');
      }
    }
    
    // Fallback to meta tags if JSON parsing failed
    if (!content || content === title) {
      const titleMatch = html.match(/<meta property="og:title" content="([^"]*)"/) ||
                        html.match(/<title>([^<]*)<\/title>/);
      if (titleMatch && !titleMatch[1].includes('TikTok - Make Your Day')) {
        title = titleMatch[1];
      }
      
      const descMatch = html.match(/<meta property="og:description" content="([^"]*)"/) ||
                       html.match(/<meta name="description" content="([^"]*)">/);
      if (descMatch && !descMatch[1].includes('TikTok - Make Your Day')) {
        content = descMatch[1];
      }
      
      // Extract username from URL
      const userMatch = url.match(/@([^/]+)/);
      if (userMatch) {
        author = userMatch[1];
      }
      
      const thumbMatch = html.match(/<meta property="og:image" content="([^"]*)">/);
      if (thumbMatch) {
        thumbnail = thumbMatch[1];
      }
    }

    // Always extract username from URL as fallback/override
    const urlUserMatch = url.match(/@([^/]+)/);
    if (urlUserMatch) {
      author = urlUserMatch[1]; // Always use URL username as it's most reliable
      console.log(`✅ Extracted username from URL: @${author}`);
    } else {
      console.log(`❌ Could not extract username from URL: ${url}`);
    }

    // If we still don't have good content, create a descriptive title from URL
    if (!content || content.includes('Make Your Day') || content.length < 10) {
      const videoMatch = url.match(/video\/(\d+)/);
      if (urlUserMatch && videoMatch) {
        title = `TikTok video by @${urlUserMatch[1]}`;
        content = `Video content from TikTok user @${urlUserMatch[1]} (Video ID: ${videoMatch[1]})`;
      }
    }

    return {
      title: title.length > 100 ? title.substring(0, 100) + '...' : title,
      author: author,
      content: content || title,
      thumbnail: thumbnail
    };
  } catch (error) {
    throw new Error(`TikTok scraping failed: ${error.message}`);
  }
}

async function scrapeInstagram(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const html = await response.text();
    
    const titleMatch = html.match(/<meta property="og:title" content="([^"]*)"/) ||
                      html.match(/<title>([^<]*)<\/title>/);
    const title = titleMatch ? titleMatch[1] : 'Instagram Post';
    
    const descMatch = html.match(/<meta property="og:description" content="([^"]*)"/) ||
                     html.match(/<meta name="description" content="([^"]*)">/);
    const content = descMatch ? descMatch[1] : title;
    
    // Extract username
    const userMatch = url.match(/instagram\.com\/([^/]+)/) ||
                     title.match(/^([^•]+)/) ||
                     content.match(/@(\w+)/);
    const author = userMatch ? userMatch[1].trim() : 'Unknown';
    
    const thumbMatch = html.match(/<meta property="og:image" content="([^"]*)">/);
    const thumbnail = thumbMatch ? thumbMatch[1] : null;

    return {
      title: title.length > 100 ? title.substring(0, 100) + '...' : title,
      author: author,
      content: content,
      thumbnail: thumbnail
    };
  } catch (error) {
    throw new Error(`Instagram scraping failed: ${error.message}`);
  }
}

async function scrapeTwitter(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const html = await response.text();
    
    const titleMatch = html.match(/<meta property="og:title" content="([^"]*)"/) ||
                      html.match(/<title>([^<]*)<\/title>/);
    const title = titleMatch ? titleMatch[1] : 'Twitter/X Post';
    
    const descMatch = html.match(/<meta property="og:description" content="([^"]*)"/) ||
                     html.match(/<meta name="description" content="([^"]*)">/);
    const content = descMatch ? descMatch[1] : title;
    
    // Extract username
    const userMatch = url.match(/twitter\.com\/([^/]+)/) ||
                     url.match(/x\.com\/([^/]+)/) ||
                     title.match(/^([^:]+):/);
    const author = userMatch ? userMatch[1] : 'Unknown';
    
    const thumbMatch = html.match(/<meta property="og:image" content="([^"]*)">/);
    const thumbnail = thumbMatch ? thumbMatch[1] : null;

    return {
      title: title.length > 100 ? title.substring(0, 100) + '...' : title,
      author: author,
      content: content,
      thumbnail: thumbnail
    };
  } catch (error) {
    throw new Error(`Twitter scraping failed: ${error.message}`);
  }
}

async function scrapeGeneric(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const html = await response.text();
    
    const titleMatch = html.match(/<meta property="og:title" content="([^"]*)"/) ||
                      html.match(/<title>([^<]*)<\/title>/);
    const title = titleMatch ? titleMatch[1] : 'Social Media Post';
    
    const descMatch = html.match(/<meta property="og:description" content="([^"]*)"/) ||
                     html.match(/<meta name="description" content="([^"]*)">/);
    const content = descMatch ? descMatch[1] : title;
    
    const thumbMatch = html.match(/<meta property="og:image" content="([^"]*)">/);
    const thumbnail = thumbMatch ? thumbMatch[1] : null;

    return {
      title: title,
      author: 'Unknown',
      content: content,
      thumbnail: thumbnail
    };
  } catch (error) {
    throw new Error(`Generic scraping failed: ${error.message}`);
  }
}

// Translation helper functions
function getLanguageCode(language: string): string {
  const languageCodes: { [key: string]: string } = {
    'Spanish': 'es',
    'French': 'fr', 
    'German': 'de',
    'Chinese': 'zh',
    'Japanese': 'ja',
    'Korean': 'ko',
    'Indonesian': 'id',
    'Malay': 'ms',
    'Thai': 'th',
    'Vietnamese': 'vi',
    'Bangla': 'bn',
    'Hindi': 'hi'
  };
  return languageCodes[language] || 'en';
}

function simulateFullSentenceTranslation(text: string, targetLang: string): string {
  // Advanced full-sentence translation simulation
  // This creates more natural translations by handling complete sentences and context
  
  const fullSentenceTranslations: { [key: string]: { [key: string]: string } } = {
    'Spanish': {
      // Complete sentence patterns
      'This content shows fake medical advice from a user who claims to be a professional doctor': 'Este contenido muestra consejos médicos falsos de un usuario que afirma ser un doctor profesional',
      'The analysis shows this appears to be misleading information without credible evidence': 'El análisis muestra que esto parece ser información engañosa sin evidencia creíble',
      'This post appears to contain unverified health claims that could be dangerous': 'Esta publicación parece contener afirmaciones de salud no verificadas que podrían ser peligrosas',
      'The user claims to have medical expertise but provides no credentials or sources': 'El usuario afirma tener experiencia médica pero no proporciona credenciales ni fuentes',
      'This video contains misleading information about health treatments': 'Este video contiene información engañosa sobre tratamientos de salud',
      'The content seems credible and is backed by reliable sources': 'El contenido parece creíble y está respaldado por fuentes confiables',
      'This appears to be accurate information from a verified medical professional': 'Esto parece ser información precisa de un profesional médico verificado',
      'The post shows legitimate health advice with proper citations': 'La publicación muestra consejos de salud legítimos con citas apropiadas',
      // Common analysis phrases
      'appears to be fake': 'parece ser falso',
      'seems credible': 'parece creíble',
      'lacks evidence': 'carece de evidencia',
      'well-sourced': 'bien documentado',
      'potentially misleading': 'potencialmente engañoso',
      'requires verification': 'requiere verificación',
      'medical misinformation': 'desinformación médica',
      'health advice': 'consejo de salud',
      'without proper credentials': 'sin credenciales apropiadas'
    },
    'French': {
      'This content shows fake medical advice from a user who claims to be a professional doctor': 'Ce contenu montre de faux conseils médicaux d\'un utilisateur qui prétend être un docteur professionnel',
      'The analysis shows this appears to be misleading information without credible evidence': 'L\'analyse montre que ceci semble être une information trompeuse sans preuve crédible',
      'This post appears to contain unverified health claims that could be dangerous': 'Cette publication semble contenir des affirmations de santé non vérifiées qui pourraient être dangereuses',
      'The user claims to have medical expertise but provides no credentials or sources': 'L\'utilisateur prétend avoir une expertise médicale mais ne fournit aucune référence ni source',
      'appears to be fake': 'semble être faux',
      'seems credible': 'semble crédible',
      'lacks evidence': 'manque de preuves',
      'medical misinformation': 'désinformation médicale',
      'health advice': 'conseil de santé'
    },
    'German': {
      'This content shows fake medical advice from a user who claims to be a professional doctor': 'Dieser Inhalt zeigt falsche medizinische Ratschläge von einem Benutzer, der behauptet, ein professioneller Arzt zu sein',
      'The analysis shows this appears to be misleading information without credible evidence': 'Die Analyse zeigt, dass dies irreführende Informationen ohne glaubwürdige Beweise zu sein scheinen',
      'appears to be fake': 'scheint falsch zu sein',
      'seems credible': 'scheint glaubwürdig',
      'medical misinformation': 'medizinische Fehlinformation',
      'health advice': 'Gesundheitsrat'
    },
    'Chinese': {
      'This content shows fake medical advice from a user who claims to be a professional doctor': '这个内容显示来自声称是专业医生的用户的虚假医疗建议',
      'The analysis shows this appears to be misleading information without credible evidence': '分析显示这似乎是没有可信证据的误导性信息',
      'appears to be fake': '似乎是假的',
      'seems credible': '似乎可信',
      'medical misinformation': '医疗错误信息',
      'health advice': '健康建议'
    },
    'Japanese': {
      'This content shows fake medical advice from a user who claims to be a professional doctor': 'このコンテンツは、プロの医師であると主張するユーザーからの偽の医療アドバイスを示しています',
      'The analysis shows this appears to be misleading information without credible evidence': '分析によると、これは信頼できる証拠のない誤解を招く情報のようです',
      'appears to be fake': '偽物のようです',
      'seems credible': '信頼できるようです',
      'medical misinformation': '医療の誤情報',
      'health advice': '健康アドバイス'
    },
    'Korean': {
      'This content shows fake medical advice from a user who claims to be a professional doctor': '이 콘텐츠는 전문 의사라고 주장하는 사용자의 가짜 의료 조언을 보여줍니다',
      'The analysis shows this appears to be misleading information without credible evidence': '분석에 따르면 이것은 신뢰할 만한 증거 없는 오해의 소지가 있는 정보로 보입니다',
      'appears to be fake': '가짜인 것 같습니다',
      'seems credible': '신뢰할 만한 것 같습니다',
      'medical misinformation': '의료 잘못된 정보',
      'health advice': '건강 조언'
    },
    'Bangla': {
      'This content shows fake medical advice from a user who claims to be a professional doctor': 'এই বিষয়বস্তু একজন ব্যবহারকারীর কাছ থেকে নকল চিকিৎসা পরামর্শ দেখায় যিনি একজন পেশাদার ডাক্তার বলে দাবি করেন',
      'The analysis shows this appears to be misleading information without credible evidence': 'বিশ্লেষণ দেখায় যে এটি বিশ্বাসযোগ্য প্রমাণ ছাড়াই বিভ্রান্তিকর তথ্য বলে মনে হচ্ছে',
      'appears to be fake': 'নকল বলে মনে হচ্ছে',
      'seems credible': 'বিশ্বাসযোগ্য মনে হচ্ছে',
      'medical misinformation': 'চিকিৎসা ভুল তথ্য',
      'health advice': 'স্বাস্থ্য পরামর্শ'
    },
    'Hindi': {
      'This content shows fake medical advice from a user who claims to be a professional doctor': 'यह सामग्री एक उपयोगकर्ता से नकली चिकित्सा सलाह दिखाती है जो एक पेशेवर डॉक्टर होने का दावा करता है',
      'The analysis shows this appears to be misleading information without credible evidence': 'विश्लेषण से पता चलता है कि यह विश्वसनीय साक्ष्य के बिना भ्रामक जानकारी प्रतीत होती है',
      'appears to be fake': 'नकली लगता है',
      'seems credible': 'विश्वसनीय लगता है',
      'medical misinformation': 'चिकित्सा गलत जानकारी',
      'health advice': 'स्वास्थ्य सलाह'
    }
  };

  const sentenceTranslations = fullSentenceTranslations[targetLang] || {};
  let translated = text;
  
  // First, try to match complete sentences or long phrases
  Object.entries(sentenceTranslations).forEach(([en, target]) => {
    const regex = new RegExp(en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    translated = translated.replace(regex, target);
  });
  
  // If no full sentence matches, break into smaller chunks and translate
  if (translated === text) {
    // Split into sentences and translate each
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const translatedSentences = sentences.map(sentence => {
      let sentenceTranslated = sentence.trim();
      
      // Try partial matches first
      Object.entries(sentenceTranslations).forEach(([en, target]) => {
        if (en.length < sentence.length && sentence.toLowerCase().includes(en.toLowerCase())) {
          const regex = new RegExp(en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          sentenceTranslated = sentenceTranslated.replace(regex, target);
        }
      });
      
      // If still no match, use word-by-word as fallback
      if (sentenceTranslated === sentence.trim()) {
        sentenceTranslated = translateWithWordReplacement(sentenceTranslated, targetLang);
      }
      
      return sentenceTranslated;
    });
    
    translated = translatedSentences.join('. ') + (text.endsWith('.') ? '.' : '');
  }
  
  // Add language flag
  const flags: { [key: string]: string } = {
    'Spanish': '🇪🇸',
    'French': '🇫🇷',
    'German': '🇩🇪',
    'Chinese': '🇨🇳',
    'Japanese': '🇯🇵',
    'Korean': '🇰🇷',
    'Indonesian': '🇮🇩',
    'Malay': '🇲🇾',
    'Thai': '🇹🇭',
    'Vietnamese': '🇻🇳',
    'Bangla': '🇧🇩',
    'Hindi': '🇮🇳'
  };
  
  return `${flags[targetLang] || '🌍'} ${translated}`;
}

function translateWithWordReplacement(text: string, targetLang: string): string {
  // Comprehensive word replacement as fallback
  const translations: { [key: string]: { [key: string]: string } } = {
    'Spanish': {
      'the': 'el', 'and': 'y', 'is': 'es', 'are': 'son', 'this': 'esto', 'that': 'eso',
      'content': 'contenido', 'post': 'publicación', 'video': 'video', 'user': 'usuario',
      'shows': 'muestra', 'claims': 'afirma', 'appears': 'parece', 'seems': 'parece',
      'analysis': 'análisis', 'credible': 'creíble', 'reliable': 'confiable', 'fake': 'falso',
      'true': 'verdadero', 'false': 'falso', 'misleading': 'engañoso', 'accurate': 'preciso'
    },
    'French': {
      'the': 'le', 'and': 'et', 'is': 'est', 'are': 'sont', 'this': 'ceci', 'that': 'cela',
      'content': 'contenu', 'post': 'publication', 'video': 'vidéo', 'user': 'utilisateur',
      'analysis': 'analyse', 'credible': 'crédible', 'fake': 'faux', 'true': 'vrai'
    },
    'German': {
      'the': 'der', 'and': 'und', 'is': 'ist', 'are': 'sind', 'this': 'dies', 'that': 'das',
      'content': 'Inhalt', 'analysis': 'Analyse', 'credible': 'glaubwürdig', 'fake': 'falsch'
    },
    'Chinese': {
      'content': '内容', 'analysis': '分析', 'credible': '可信', 'fake': '假的', 'true': '真的'
    },
    'Bangla': {
      'content': 'বিষয়বস্তু', 'analysis': 'বিশ্লেষণ', 'credible': 'বিশ্বাসযোগ্য', 'fake': 'নকল', 'true': 'সত্য'
    },
    'Hindi': {
      'content': 'सामग्री', 'analysis': 'विश्लेषण', 'credible': 'विश्वसनीय', 'fake': 'नकली', 'true': 'सच'
    }
  };

  const langTranslations = translations[targetLang] || {};
  let translated = text;
  
  Object.entries(langTranslations).forEach(([en, target]) => {
    const regex = new RegExp(`\\b${en}\\b`, 'gi');
    translated = translated.replace(regex, target);
  });
  
  return translated;
}

// Helper functions
function detectPlatform(url) {
  const hostname = new URL(url).hostname.toLowerCase();
  if (hostname.includes('tiktok.com')) return 'TIKTOK';
  if (hostname.includes('instagram.com')) return 'INSTAGRAM';
  if (hostname.includes('reddit.com')) return 'REDDIT';
  if (hostname.includes('twitter.com') || hostname.includes('x.com')) return 'TWITTER';
  if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'YOUTUBE';
  if (hostname.includes('facebook.com')) return 'FACEBOOK';
  return 'UNKNOWN';
}

function getColorForPlatform(platform) {
  const colors = {
    'TIKTOK': '000000',
    'INSTAGRAM': 'E4405F',
    'REDDIT': 'FF4500',
    'TWITTER': '1DA1F2',
    'YOUTUBE': 'FF0000',
    'FACEBOOK': '1877F2',
    'UNKNOWN': '6B7280'
  };
  return colors[platform] || colors.UNKNOWN;
}

async function analyzeWithAI(content, imageUrl = null) {
  const messages = [
    {
      role: 'system',
      content: `You are an expert fact-checker analyzing social media content for credibility. 

Analyze the content and respond with a JSON object containing:
- score: "CREDIBLE" (70-100%), "UNCLEAR" (30-69%), or "FALSE" (0-29%)
- percentage: number between 0-100
- reasoning: detailed explanation of your analysis (4-5 sentences minimum explaining your assessment)
- summary: comprehensive summary of the post content (4-6 sentences describing what the post shows/claims, its context, main points, and any notable details - be thorough even for entertainment content)
- tldr: ultra-short Gen Z friendly summary (max 10 words, use emojis, be direct and catchy - examples: "💯 Legit health tip from real doctor", "🚨 Fake news alert - total BS", "🤷‍♀️ Could be true, needs more proof")
- debunking: if score is FALSE or contains misinformation, provide detailed debunking with specific facts and corrections (empty string if credible)
- imageAnalysis: if image provided, describe what you see and its credibility implications

IMPORTANT: Always provide detailed, informative responses. Users want thorough analysis, not brief summaries. Even entertainment content should get a full description of what it contains.

Consider: source credibility, factual claims, emotional language, evidence quality, potential misinformation patterns, visual content authenticity, and context.`
    }
  ];

  // Build user message - simpler format for better compatibility
  let userContent = `Analyze this social media post for credibility and provide detailed analysis:

Platform: ${content.platform || 'Unknown'}
Author/Creator: ${content.author}
Title/Caption: ${content.title}
Content Description: ${content.content}

Context: This is a ${content.platform || 'social media'} post that needs thorough fact-checking analysis.

Please respond with a comprehensive JSON object containing:
- score: "CREDIBLE", "UNCLEAR", or "FALSE" 
- percentage: number between 0-100
- reasoning: detailed explanation of your credibility assessment (4-5 sentences minimum)
- summary: comprehensive description of what this post contains, its main points, context, and notable details (4-6 sentences - be thorough)
- tldr: ultra-short Gen Z friendly summary (max 10 words, use emojis, be direct and catchy - examples: "💯 Legit health tip from real doctor", "🚨 Fake news alert - total BS", "🤷‍♀️ Could be true, needs more proof")
- debunking: if FALSE or misleading, provide detailed corrections with specific facts (empty string if credible)

IMPORTANT: Provide detailed, informative analysis. Users want comprehensive summaries and thorough reasoning, not brief responses.

${imageUrl ? 'Note: Image analysis would be included in a full implementation.' : ''}`;

  messages.push({
    role: 'user',
    content: userContent
  });

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost:3001',
      'X-Title': 'TruthSwipe'
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash-image-preview:free',
      messages: messages,
      temperature: 0.3,
      max_tokens: 800
    })
  });

  if (!response.ok) {
    throw new Error(`OpenRouter API error: ${response.status}`);
  }

  const data = await response.json();
  const aiResponse = data.choices[0]?.message?.content;
  
  try {
    // Try to extract JSON from the response
    let jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    } else {
      throw new Error('No JSON found in response');
    }
  } catch (e) {
    // Fallback if JSON parsing fails - extract key info from text
    let score = 'UNCLEAR';
    let percentage = 50;
    
    if (aiResponse.toLowerCase().includes('credible') && !aiResponse.toLowerCase().includes('not credible')) {
      score = 'CREDIBLE';
      percentage = 75;
    } else if (aiResponse.toLowerCase().includes('false') || aiResponse.toLowerCase().includes('misleading')) {
      score = 'FALSE';
      percentage = 25;
    }
    
    return {
      score: score,
      percentage: percentage,
      reasoning: aiResponse || 'Analysis completed but format was unexpected.',
      summary: 'Content summary not available.',
      tldr: score === 'CREDIBLE' ? '💯 Looks legit' : score === 'FALSE' ? '🚨 Fake news alert' : '🤷‍♀️ Unclear - be careful',
      debunking: score === 'FALSE' ? 'Specific debunking information not available.' : '',
      imageAnalysis: imageUrl ? 'Image analysis included in reasoning above.' : null
    };
  }
}

// Ollama-based AI analysis function
async function analyzeWithOllama(content, imageUrl = null) {
  console.log('Starting Ollama AI analysis...');
  
  const prompt = `You are a professional fact-checker and misinformation analyst. Your task is to analyze social media content for credibility and provide comprehensive analysis.

Please analyze this ${content.platform || 'social media'} post for credibility:

Platform: ${content.platform || 'Unknown'}
Author/Creator: ${content.author}
Title/Caption: ${content.title}
Content Description: ${content.content}

Context: This is a ${content.platform || 'social media'} post that needs thorough fact-checking analysis.

Please respond with a JSON object only, containing:
- score: "CREDIBLE", "UNCLEAR", or "FALSE" 
- percentage: number between 0-100
- reasoning: detailed explanation of your credibility assessment (4-5 sentences minimum)
- summary: comprehensive description of what this post contains, its main points, context, and notable details (4-6 sentences - be thorough)
- tldr: ultra-short Gen Z friendly summary (max 10 words, use emojis, be direct and catchy - examples: "💯 Legit health tip from real doctor", "🚨 Fake news alert - total BS", "🤷‍♀️ Could be true, needs more proof")
- debunking: if FALSE or misleading, provide detailed corrections with specific facts (empty string if credible)

IMPORTANT: Respond ONLY with valid JSON. No additional text or explanations outside the JSON.`;

  const response = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama3.1',
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.3,
        top_p: 0.9,
        max_tokens: 1000
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Ollama API error: ${response.status}`);
  }

  const data = await response.json();
  const aiResponse = data.response;
  
  try {
    // Try to extract JSON from the response
    let jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    } else {
      throw new Error('No JSON found in response');
    }
  } catch (e) {
    // Fallback if JSON parsing fails - extract key info from text
    let score = 'UNCLEAR';
    let percentage = 50;
    
    if (aiResponse.toLowerCase().includes('credible') && !aiResponse.toLowerCase().includes('not credible')) {
      score = 'CREDIBLE';
      percentage = 75;
    } else if (aiResponse.toLowerCase().includes('false') || aiResponse.toLowerCase().includes('misleading')) {
      score = 'FALSE';
      percentage = 25;
    }
    
    return {
      score: score,
      percentage: percentage,
      reasoning: aiResponse || 'Analysis completed but format was unexpected.',
      summary: 'Content summary not available.',
      tldr: score === 'CREDIBLE' ? '💯 Looks legit' : score === 'FALSE' ? '🚨 Fake news alert' : '🤷‍♀️ Unclear - be careful',
      debunking: score === 'FALSE' ? 'Specific debunking information not available.' : '',
      imageAnalysis: imageUrl ? 'Image analysis included in reasoning above.' : null
    };
  }
}

// Ollama-based translation function
async function translateWithOllama(text, targetLang) {
  const prompt = `You are a professional translator specializing in social media content and fact-checking analysis. 

Translate the following text to ${targetLang}:

"${text}"

Requirements:
1. Maintain the original meaning and tone
2. Use natural, native-like expressions  
3. Preserve technical terms related to fact-checking and credibility
4. Keep emojis and formatting intact
5. Make it sound natural for ${targetLang} speakers
6. Preserve the context of social media fact-checking
7. ALWAYS translate ALL text content, including short phrases, slang, and informal expressions
8. For TLDR content: translate informal expressions like "legit", "fake news alert", "looks good", etc. into natural ${targetLang} equivalents
9. Do not leave any English words untranslated unless they are proper nouns or technical terms that don't have equivalents

Respond ONLY with the translated text, no explanations or additional text.`;

  const response = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama3.1',
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.2,
        top_p: 0.9,
        max_tokens: 500
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Ollama translation error: ${response.status}`);
  }

  const data = await response.json();
  return data.response.trim();
}

// Recent posts endpoint - starts empty, gets populated as users analyze content
app.get('/api/posts/recent', (req, res) => {
  // Return empty array initially - posts will be added as users analyze content
  res.json({
    success: true,
    data: []
  });
});

// Translation endpoint using MCP
app.post('/api/translate', async (req, res) => {
  try {
    const { texts, srcLang, targetLang, persona, service, additionalContext } = req.body;
    
    if (!texts || !srcLang || !targetLang) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: texts, srcLang, targetLang'
      });
    }

    // Use MCP translation service for context-aware translations
    let translations;
    
    try {
      // Try to use the MCP translation service
      const mcpResponse = await fetch('http://localhost:3001/mcp/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          texts,
          srcLang,
          targetLang,
          persona: persona || 'PAX',
          service: service || 'truthswipe-mcp',
          additionalContext: additionalContext || 'This is a fact-checking analysis of social media content. Please maintain the tone and meaning while making it natural in the target language.'
        }),
      });

      if (mcpResponse.ok) {
        const mcpData = await mcpResponse.json();
        translations = mcpData.translations || texts.map((text: string, index: number) => ({
          originalText: text,
          translatedText: text, // Fallback to original if MCP fails
          confidence: 0.5,
          index: index
        }));
      } else {
        throw new Error('MCP service unavailable');
      }
    } catch (mcpError) {
      console.log('MCP translation not available, using context-aware translation service');
      
            // Try OpenRouter first, fallback to Ollama for translation
      try {
        let translatedTexts;
        
        // Try OpenRouter first if API key is available
        if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== 'your_openrouter_api_key_here') {
          try {
            console.log('🔄 Trying OpenRouter Gemini translation first...');
            
            const translationPromises = texts.map(async (text) => {
              const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                  'Content-Type': 'application/json',
                  'HTTP-Referer': 'http://localhost:3001',
                  'X-Title': 'TruthSwipe Translation'
                },
                body: JSON.stringify({
                  model: process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash-image-preview:free',
                  messages: [
                    {
                      role: 'system',
                      content: `You are a professional translator specializing in social media content and fact-checking analysis. Translate the given text to ${targetLang} while:
                      
1. Maintaining the original meaning and tone
2. Using natural, native-like expressions  
3. Preserving technical terms related to fact-checking and credibility
4. Keeping emojis and formatting intact
5. Making it sound natural for ${targetLang} speakers
6. Preserving the context of social media fact-checking
7. ALWAYS translate ALL text content, including short phrases, slang, and informal expressions
8. For TLDR content: translate informal expressions like "legit", "fake news alert", "looks good", etc. into natural ${targetLang} equivalents
9. Do not leave any English words untranslated unless they are proper nouns or technical terms that don't have equivalents

Respond ONLY with the translated text, no explanations or additional text.`
                    },
                    {
                      role: 'user',
                      content: `Translate this fact-checking analysis text to ${targetLang}:\n\n${text}`
                    }
                  ],
                  temperature: 0.3,
                  max_tokens: 1000
                })
              });

              if (response.ok) {
                const data = await response.json();
                const translatedText = data.choices?.[0]?.message?.content?.trim();
                if (translatedText) {
                  return translatedText;
                }
              }
              
              throw new Error('OpenRouter translation failed');
            });

            translatedTexts = await Promise.all(translationPromises);
            console.log('✅ OpenRouter Gemini translation successful!');
            
          } catch (openrouterError) {
            console.log('❌ OpenRouter translation failed, falling back to Ollama:', openrouterError.message);
            
            const translationPromises = texts.map(async (text) => {
              try {
                const translatedText = await translateWithOllama(text, targetLang);
                return translatedText;
              } catch (ollamaError) {
                console.log('Ollama translation failed for text, using fallback:', ollamaError.message);
                return simulateFullSentenceTranslation(text, targetLang);
              }
            });

            translatedTexts = await Promise.all(translationPromises);
            console.log('✅ Ollama translation fallback successful!');
          }
        } else {
          console.log('🏠 Using Ollama translation (no OpenRouter key)...');
          
          const translationPromises = texts.map(async (text) => {
            try {
              const translatedText = await translateWithOllama(text, targetLang);
              return translatedText;
            } catch (ollamaError) {
              console.log('Ollama translation failed for text, using fallback:', ollamaError.message);
              return simulateFullSentenceTranslation(text, targetLang);
            }
          });

          translatedTexts = await Promise.all(translationPromises);
        }
        
        translations = translatedTexts.map((translatedText: string, index: number) => ({
          originalText: texts[index],
          translatedText: translatedText,
          confidence: 0.95,
          index: index
        }));

      } catch (fullTranslationError) {
        console.log('AI translation failed, using word replacement fallback');
        
        // Final fallback: use word replacement helper
        translations = texts.map((text: string, index: number) => ({
          originalText: text,
          translatedText: translateWithWordReplacement(text, targetLang),
          confidence: 0.7,
          index: index
        }));
      }
    }

    res.json({
      success: true,
      translations: translations,
      sourceLanguage: srcLang,
      targetLanguage: targetLang,
      service: service || 'truthswipe-mcp'
    });

  } catch (error) {
    console.error('Translation failed:', error);
    res.status(500).json({
      success: false,
      error: 'Translation service temporarily unavailable'
    });
  }
});

// Community notes removed - focusing on AI analysis only

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: `The endpoint ${req.method} ${req.originalUrl} does not exist`,
    availableEndpoints: [
      'GET /api/health',
      'POST /api/posts/analyze - Analyze URL with AI summary & debunking',
      'GET /api/posts/recent - Get recently analyzed posts',
      'POST /api/translate - Translate text content to different languages'
    ]
  });
});

// Start server
app.listen(port, () => {
  console.log(`🚀 TruthSwipe Demo API server running on port ${port}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 CORS origin: ${process.env.CORS_ORIGIN || 'http://localhost:5173'}`);
  console.log(`💡 This is a demo version - add your OpenAI API key to .env for full functionality`);
});

export default app;
