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

    // AI Analysis using OpenRouter
    let aiAnalysis = 'Demo analysis - add your OpenRouter API key for real AI analysis';
    let credibilityScore = 'UNCLEAR';
    let credibilityPercentage = 50;

    if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== 'your_openrouter_api_key_here') {
      try {
        // For demo, we'll use a sample image URL if it's an Instagram/TikTok post
        const sampleImageUrl = (platform === 'INSTAGRAM' || platform === 'TIKTOK') 
          ? `https://via.placeholder.com/400x400/${getColorForPlatform(platform)}/ffffff?text=Sample+${platform}+Image`
          : null;
        
        const analysisResult = await analyzeWithAI({
          ...scrapedContent,
          platform: platform
        }, sampleImageUrl);
        
        aiAnalysis = analysisResult.reasoning;
        if (analysisResult.imageAnalysis) {
          aiAnalysis += `\n\nImage Analysis: ${analysisResult.imageAnalysis}`;
        }
        credibilityScore = analysisResult.score;
        credibilityPercentage = analysisResult.percentage;
        
        // Add summary and debunking to the post data
        if (analysisResult.summary) {
          aiAnalysis += `\n\nSummary: ${analysisResult.summary}`;
        }
        if (analysisResult.debunking && analysisResult.debunking.trim()) {
          aiAnalysis += `\n\nDebunking: ${analysisResult.debunking}`;
        }
      } catch (error) {
        console.error('AI analysis failed:', error);
      }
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
      debunking: score === 'FALSE' ? 'Specific debunking information not available.' : '',
      imageAnalysis: imageUrl ? 'Image analysis included in reasoning above.' : null
    };
  }
}

// Recent posts endpoint - starts empty, gets populated as users analyze content
app.get('/api/posts/recent', (req, res) => {
  // Return empty array initially - posts will be added as users analyze content
  res.json({
    success: true,
    data: []
  });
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
      'GET /api/posts/recent - Get recently analyzed posts'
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
