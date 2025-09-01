import axios from 'axios';
import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer';
import { logger } from '../utils/logger';

export interface ScrapedContent {
  platform: 'TIKTOK' | 'INSTAGRAM' | 'REDDIT' | 'TWITTER' | 'YOUTUBE' | 'FACEBOOK';
  title: string;
  author: string;
  authorUrl?: string;
  thumbnail?: string;
  content?: string;
  publishedAt?: Date;
  metadata?: Record<string, any>;
}

export class SocialScraper {
  private browser: puppeteer.Browser | null = null;

  async initBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: process.env.PUPPETEER_HEADLESS !== 'false',
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ]
      });
    }
    return this.browser;
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async scrapeUrl(url: string): Promise<ScrapedContent> {
    const platform = this.detectPlatform(url);
    
    logger.info(`Scraping ${platform} content from: ${url}`);

    switch (platform) {
      case 'TIKTOK':
        return this.scrapeTikTok(url);
      case 'INSTAGRAM':
        return this.scrapeInstagram(url);
      case 'REDDIT':
        return this.scrapeReddit(url);
      case 'TWITTER':
        return this.scrapeTwitter(url);
      case 'YOUTUBE':
        return this.scrapeYouTube(url);
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }
  }

  private detectPlatform(url: string): ScrapedContent['platform'] {
    const hostname = new URL(url).hostname.toLowerCase();
    
    if (hostname.includes('tiktok.com')) return 'TIKTOK';
    if (hostname.includes('instagram.com')) return 'INSTAGRAM';
    if (hostname.includes('reddit.com')) return 'REDDIT';
    if (hostname.includes('twitter.com') || hostname.includes('x.com')) return 'TWITTER';
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'YOUTUBE';
    if (hostname.includes('facebook.com')) return 'FACEBOOK';
    
    throw new Error(`Unsupported platform: ${hostname}`);
  }

  private async scrapeTikTok(url: string): Promise<ScrapedContent> {
    try {
      // Try API approach first (if available)
      const apiResult = await this.tryTikTokAPI(url);
      if (apiResult) return apiResult;

      // Fallback to web scraping
      const browser = await this.initBrowser();
      const page = await browser.newPage();
      
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

      // Wait for content to load
      await page.waitForSelector('[data-e2e="browse-video-desc"]', { timeout: 10000 }).catch(() => {});

      const content = await page.evaluate(() => {
        const getTextContent = (selector: string) => {
          const element = document.querySelector(selector);
          return element?.textContent?.trim() || '';
        };

        const getImageSrc = (selector: string) => {
          const element = document.querySelector(selector) as HTMLImageElement;
          return element?.src || '';
        };

        return {
          title: getTextContent('[data-e2e="browse-video-desc"]') || 
                 getTextContent('[data-e2e="video-desc"]') ||
                 getTextContent('h1') ||
                 'TikTok Video',
          author: getTextContent('[data-e2e="browse-username"]') ||
                  getTextContent('[data-e2e="video-author-uniqueid"]') ||
                  'Unknown',
          thumbnail: getImageSrc('img[alt*="video"]') ||
                     getImageSrc('[data-e2e="browse-video"] img') ||
                     '',
          content: getTextContent('[data-e2e="browse-video-desc"]') ||
                   getTextContent('[data-e2e="video-desc"]') ||
                   ''
        };
      });

      await page.close();

      return {
        platform: 'TIKTOK',
        title: content.title || 'TikTok Video',
        author: content.author || 'Unknown',
        thumbnail: content.thumbnail,
        content: content.content,
        metadata: { originalUrl: url }
      };

    } catch (error) {
      logger.error('TikTok scraping failed:', error);
      return this.getFallbackContent('TIKTOK', url);
    }
  }

  private async tryTikTokAPI(url: string): Promise<ScrapedContent | null> {
    // This would use TikTok's official API if available
    // For now, return null to fallback to scraping
    return null;
  }

  private async scrapeInstagram(url: string): Promise<ScrapedContent> {
    try {
      // Instagram requires more sophisticated handling due to login requirements
      // We'll use a basic approach that works for public posts
      
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });

      const $ = cheerio.load(response.data);
      
      // Extract from meta tags
      const title = $('meta[property="og:title"]').attr('content') ||
                   $('meta[name="description"]').attr('content') ||
                   'Instagram Post';
      
      const author = $('meta[property="og:title"]').attr('content')?.split(' • ')[0] || 'Unknown';
      const thumbnail = $('meta[property="og:image"]').attr('content');
      const description = $('meta[property="og:description"]').attr('content');

      return {
        platform: 'INSTAGRAM',
        title: title.length > 100 ? title.substring(0, 100) + '...' : title,
        author: author,
        thumbnail: thumbnail,
        content: description,
        metadata: { originalUrl: url }
      };

    } catch (error) {
      logger.error('Instagram scraping failed:', error);
      return this.getFallbackContent('INSTAGRAM', url);
    }
  }

  private async scrapeReddit(url: string): Promise<ScrapedContent> {
    try {
      // Reddit JSON API approach
      const jsonUrl = url.endsWith('/') ? url + '.json' : url + '.json';
      
      const response = await axios.get(jsonUrl, {
        headers: {
          'User-Agent': 'TruthSwipe/1.0 (Fact-checking bot)'
        }
      });

      const postData = response.data[0]?.data?.children?.[0]?.data;
      
      if (!postData) {
        throw new Error('No post data found');
      }

      return {
        platform: 'REDDIT',
        title: postData.title || 'Reddit Post',
        author: postData.author || 'Unknown',
        authorUrl: `https://reddit.com/u/${postData.author}`,
        thumbnail: postData.thumbnail !== 'self' ? postData.thumbnail : undefined,
        content: postData.selftext || postData.title,
        publishedAt: new Date(postData.created_utc * 1000),
        metadata: {
          originalUrl: url,
          subreddit: postData.subreddit,
          score: postData.score,
          numComments: postData.num_comments
        }
      };

    } catch (error) {
      logger.error('Reddit scraping failed:', error);
      return this.getFallbackContent('REDDIT', url);
    }
  }

  private async scrapeTwitter(url: string): Promise<ScrapedContent> {
    try {
      // Twitter/X requires special handling due to API changes
      const browser = await this.initBrowser();
      const page = await browser.newPage();
      
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

      // Wait for tweet content
      await page.waitForSelector('[data-testid="tweetText"]', { timeout: 10000 }).catch(() => {});

      const content = await page.evaluate(() => {
        const getTextContent = (selector: string) => {
          const element = document.querySelector(selector);
          return element?.textContent?.trim() || '';
        };

        const getImageSrc = (selector: string) => {
          const element = document.querySelector(selector) as HTMLImageElement;
          return element?.src || '';
        };

        return {
          title: getTextContent('[data-testid="tweetText"]') || 'Twitter/X Post',
          author: getTextContent('[data-testid="User-Name"]') ||
                  getTextContent('[data-testid="UserName"]') ||
                  'Unknown',
          thumbnail: getImageSrc('[data-testid="tweetPhoto"] img') ||
                     getImageSrc('[data-testid="videoPlayer"] img') ||
                     '',
          content: getTextContent('[data-testid="tweetText"]') || ''
        };
      });

      await page.close();

      return {
        platform: 'TWITTER',
        title: content.title || 'Twitter/X Post',
        author: content.author || 'Unknown',
        thumbnail: content.thumbnail,
        content: content.content,
        metadata: { originalUrl: url }
      };

    } catch (error) {
      logger.error('Twitter scraping failed:', error);
      return this.getFallbackContent('TWITTER', url);
    }
  }

  private async scrapeYouTube(url: string): Promise<ScrapedContent> {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });

      const $ = cheerio.load(response.data);
      
      const title = $('meta[property="og:title"]').attr('content') || 'YouTube Video';
      const author = $('meta[name="author"]').attr('content') || 
                    $('link[itemprop="name"]').attr('content') || 'Unknown';
      const thumbnail = $('meta[property="og:image"]').attr('content');
      const description = $('meta[property="og:description"]').attr('content');

      return {
        platform: 'YOUTUBE',
        title: title,
        author: author,
        thumbnail: thumbnail,
        content: description,
        metadata: { originalUrl: url }
      };

    } catch (error) {
      logger.error('YouTube scraping failed:', error);
      return this.getFallbackContent('YOUTUBE', url);
    }
  }

  private getFallbackContent(platform: ScrapedContent['platform'], url: string): ScrapedContent {
    const platformNames = {
      TIKTOK: 'TikTok',
      INSTAGRAM: 'Instagram',
      REDDIT: 'Reddit',
      TWITTER: 'Twitter/X',
      YOUTUBE: 'YouTube',
      FACEBOOK: 'Facebook'
    };

    return {
      platform,
      title: `${platformNames[platform]} Post`,
      author: 'Unknown',
      content: 'Content could not be extracted automatically. Please check the original post.',
      metadata: { 
        originalUrl: url,
        scrapingFailed: true,
        error: 'Content extraction failed'
      }
    };
  }
}

// Singleton instance
export const socialScraper = new SocialScraper();

// Cleanup on process exit
process.on('exit', async () => {
  await socialScraper.closeBrowser();
});

process.on('SIGINT', async () => {
  await socialScraper.closeBrowser();
});

process.on('SIGTERM', async () => {
  await socialScraper.closeBrowser();
});

