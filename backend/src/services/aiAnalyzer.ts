import OpenAI from 'openai';
import { logger } from '../utils/logger';
import { ScrapedContent } from './socialScraper';

export interface CredibilityAnalysis {
  score: 'CREDIBLE' | 'UNCLEAR' | 'FALSE';
  percentage: number;
  reasoning: string;
  flags: string[];
  sources: string[];
  confidence: number;
}

export class AIAnalyzer {
  private openai: OpenAI;

  constructor() {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is required');
    }
    
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async analyzeCredibility(content: ScrapedContent): Promise<CredibilityAnalysis> {
    try {
      logger.info(`Analyzing credibility for ${content.platform} post by ${content.author}`);

      const prompt = this.buildAnalysisPrompt(content);
      
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt()
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000,
        response_format: { type: 'json_object' }
      });

      const result = response.choices[0]?.message?.content;
      if (!result) {
        throw new Error('No response from OpenAI');
      }

      const analysis = JSON.parse(result) as CredibilityAnalysis;
      
      // Validate and sanitize the response
      return this.validateAnalysis(analysis);

    } catch (error) {
      logger.error('AI analysis failed:', error);
      
      // Return a fallback analysis
      return {
        score: 'UNCLEAR',
        percentage: 50,
        reasoning: 'Unable to complete automated analysis. Manual review recommended.',
        flags: ['analysis_failed'],
        sources: [],
        confidence: 0.1
      };
    }
  }

  private getSystemPrompt(): string {
    return `You are an expert fact-checker and misinformation analyst. Your job is to analyze social media content for credibility and potential misinformation.

ANALYSIS CRITERIA:
1. **Content Quality**: Check for sensational language, emotional manipulation, clickbait
2. **Source Credibility**: Evaluate the author's reputation and expertise
3. **Factual Claims**: Identify verifiable claims vs opinions
4. **Red Flags**: Look for conspiracy theories, medical misinformation, political manipulation
5. **Context**: Consider platform norms and viral content patterns

SCORING SYSTEM:
- CREDIBLE (70-100%): Well-sourced, factual, from credible sources
- UNCLEAR (30-69%): Mixed signals, needs more context, partially verifiable
- FALSE (0-29%): Clearly false, misleading, or harmful misinformation

RESPONSE FORMAT (JSON):
{
  "score": "CREDIBLE|UNCLEAR|FALSE",
  "percentage": 0-100,
  "reasoning": "Clear explanation of your analysis",
  "flags": ["array", "of", "specific", "concerns"],
  "sources": ["suggested", "fact-check", "sources"],
  "confidence": 0.0-1.0
}

Be thorough but concise. Focus on factual analysis, not opinion suppression.`;
  }

  private buildAnalysisPrompt(content: ScrapedContent): string {
    return `Analyze this ${content.platform} post for credibility:

**Author**: ${content.author}
**Title**: ${content.title}
**Content**: ${content.content || 'No text content available'}
**Platform**: ${content.platform}
**Metadata**: ${JSON.stringify(content.metadata, null, 2)}

Please provide a comprehensive credibility analysis focusing on:
1. Factual accuracy of any claims made
2. Potential for misinformation or manipulation
3. Source credibility and expertise
4. Language patterns that suggest bias or sensationalism
5. Context within the platform's typical content

Consider the platform's nature (${content.platform}) and typical content patterns when making your assessment.`;
  }

  private validateAnalysis(analysis: any): CredibilityAnalysis {
    // Ensure required fields exist and are valid
    const validScores = ['CREDIBLE', 'UNCLEAR', 'FALSE'];
    
    return {
      score: validScores.includes(analysis.score) ? analysis.score : 'UNCLEAR',
      percentage: Math.max(0, Math.min(100, Number(analysis.percentage) || 50)),
      reasoning: String(analysis.reasoning || 'Analysis incomplete'),
      flags: Array.isArray(analysis.flags) ? analysis.flags : [],
      sources: Array.isArray(analysis.sources) ? analysis.sources : [],
      confidence: Math.max(0, Math.min(1, Number(analysis.confidence) || 0.5))
    };
  }

  async generateSummary(content: ScrapedContent, analysis: CredibilityAnalysis): Promise<string> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'Generate a concise, youth-friendly summary of the credibility analysis. Use emojis and casual language that appeals to social media users. Keep it under 100 words.'
          },
          {
            role: 'user',
            content: `Summarize this analysis for a ${content.platform} post:
            
Score: ${analysis.score} (${analysis.percentage}%)
Reasoning: ${analysis.reasoning}
Flags: ${analysis.flags.join(', ')}

Make it engaging and easy to understand for young social media users.`
          }
        ],
        temperature: 0.7,
        max_tokens: 150
      });

      return response.choices[0]?.message?.content || 
             `This ${content.platform} post scored ${analysis.percentage}% credibility. ${analysis.reasoning}`;

    } catch (error) {
      logger.error('Summary generation failed:', error);
      return `This ${content.platform} post scored ${analysis.percentage}% credibility. Check the details for more info! 🔍`;
    }
  }

  async detectLanguagePatterns(text: string): Promise<string[]> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'Identify concerning language patterns in social media content. Return a JSON array of pattern names.'
          },
          {
            role: 'user',
            content: `Analyze this text for concerning patterns: "${text}"`
          }
        ],
        temperature: 0.2,
        max_tokens: 200,
        response_format: { type: 'json_object' }
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{"patterns": []}');
      return Array.isArray(result.patterns) ? result.patterns : [];

    } catch (error) {
      logger.error('Language pattern detection failed:', error);
      return [];
    }
  }
}

// Singleton instance
export const aiAnalyzer = new AIAnalyzer();

