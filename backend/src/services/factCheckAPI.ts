import axios from 'axios';
import { logger } from '../utils/logger';

export interface FactCheckResult {
  source: string;
  claim: string;
  rating: string;
  url: string;
  publishedDate?: string;
  author?: string;
  summary?: string;
}

export interface FactCheckResponse {
  results: FactCheckResult[];
  totalResults: number;
  searchQuery: string;
}

export class FactCheckAPI {
  private googleApiKey: string;
  private googleFactCheckUrl = 'https://factchecktools.googleapis.com/v1alpha1/claims:search';

  constructor() {
    this.googleApiKey = process.env.GOOGLE_FACT_CHECK_API_KEY || '';
    if (!this.googleApiKey) {
      logger.warn('Google Fact Check API key not provided. Fact-checking will be limited.');
    }
  }

  async searchFactChecks(query: string, limit: number = 10): Promise<FactCheckResponse> {
    const results: FactCheckResult[] = [];
    
    try {
      // Search Google Fact Check API
      if (this.googleApiKey) {
        const googleResults = await this.searchGoogleFactCheck(query, limit);
        results.push(...googleResults);
      }

      // Search other fact-checking sources
      const otherResults = await this.searchOtherSources(query, limit - results.length);
      results.push(...otherResults);

      return {
        results: results.slice(0, limit),
        totalResults: results.length,
        searchQuery: query
      };

    } catch (error) {
      logger.error('Fact check search failed:', error);
      return {
        results: [],
        totalResults: 0,
        searchQuery: query
      };
    }
  }

  private async searchGoogleFactCheck(query: string, limit: number): Promise<FactCheckResult[]> {
    try {
      const response = await axios.get(this.googleFactCheckUrl, {
        params: {
          key: this.googleApiKey,
          query: query,
          languageCode: 'en',
          pageSize: Math.min(limit, 10)
        },
        timeout: 10000
      });

      const claims = response.data.claims || [];
      
      return claims.map((claim: any) => {
        const review = claim.claimReview?.[0] || {};
        
        return {
          source: 'Google Fact Check',
          claim: claim.text || query,
          rating: review.textualRating || 'Unknown',
          url: review.url || '',
          publishedDate: review.reviewDate,
          author: review.publisher?.name || 'Unknown',
          summary: claim.claimant || ''
        };
      });

    } catch (error) {
      logger.error('Google Fact Check API error:', error);
      return [];
    }
  }

  private async searchOtherSources(query: string, limit: number): Promise<FactCheckResult[]> {
    const results: FactCheckResult[] = [];
    
    // Search Snopes (web scraping approach)
    try {
      const snopesResults = await this.searchSnopes(query);
      results.push(...snopesResults.slice(0, Math.min(3, limit)));
    } catch (error) {
      logger.error('Snopes search failed:', error);
    }

    // Search PolitiFact (web scraping approach)
    try {
      const politifactResults = await this.searchPolitiFact(query);
      results.push(...politifactResults.slice(0, Math.min(2, limit - results.length)));
    } catch (error) {
      logger.error('PolitiFact search failed:', error);
    }

    return results;
  }

  private async searchSnopes(query: string): Promise<FactCheckResult[]> {
    try {
      // This is a simplified approach - in production, you'd want more sophisticated scraping
      const searchUrl = `https://www.snopes.com/search/${encodeURIComponent(query)}`;
      
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': 'TruthSwipe/1.0 (Fact-checking service)'
        },
        timeout: 10000
      });

      // Basic parsing - would need more sophisticated HTML parsing in production
      const results: FactCheckResult[] = [];
      
      // This is a placeholder - actual implementation would parse Snopes HTML
      // For now, return empty array to avoid scraping issues
      return results;

    } catch (error) {
      logger.error('Snopes search error:', error);
      return [];
    }
  }

  private async searchPolitiFact(query: string): Promise<FactCheckResult[]> {
    try {
      // Similar to Snopes, this would require proper HTML parsing
      // For now, return empty array
      return [];

    } catch (error) {
      logger.error('PolitiFact search error:', error);
      return [];
    }
  }

  async getFactCheckSummary(query: string): Promise<string> {
    try {
      const factChecks = await this.searchFactChecks(query, 5);
      
      if (factChecks.results.length === 0) {
        return 'No fact-check results found for this content.';
      }

      const ratings = factChecks.results.map(r => r.rating.toLowerCase());
      const falseCount = ratings.filter(r => 
        r.includes('false') || r.includes('pants on fire') || r.includes('incorrect')
      ).length;
      
      const trueCount = ratings.filter(r => 
        r.includes('true') || r.includes('correct') || r.includes('accurate')
      ).length;

      if (falseCount > trueCount) {
        return `⚠️ Multiple fact-checkers have flagged similar claims as false or misleading. Found ${falseCount} negative ratings.`;
      } else if (trueCount > falseCount) {
        return `✅ Fact-checkers have generally supported similar claims. Found ${trueCount} positive ratings.`;
      } else {
        return `🤔 Mixed results from fact-checkers. Claims like this need more context and verification.`;
      }

    } catch (error) {
      logger.error('Fact check summary generation failed:', error);
      return 'Unable to generate fact-check summary at this time.';
    }
  }

  async extractKeywords(text: string): Promise<string[]> {
    // Simple keyword extraction - in production, you might use NLP libraries
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)
      .filter(word => !this.isStopWord(word));

    // Get unique words and sort by frequency
    const wordCount = words.reduce((acc, word) => {
      acc[word] = (acc[word] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(wordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word]) => word);
  }

  private isStopWord(word: string): boolean {
    const stopWords = [
      'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
      'by', 'from', 'up', 'about', 'into', 'through', 'during', 'before',
      'after', 'above', 'below', 'between', 'among', 'this', 'that', 'these',
      'those', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have',
      'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should'
    ];
    
    return stopWords.includes(word);
  }
}

// Singleton instance
export const factCheckAPI = new FactCheckAPI();

