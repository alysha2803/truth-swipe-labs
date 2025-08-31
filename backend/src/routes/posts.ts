import express from 'express';
import { PrismaClient } from '@prisma/client';
import { socialScraper } from '../services/socialScraper';
import { aiAnalyzer } from '../services/aiAnalyzer';
import { factCheckAPI } from '../services/factCheckAPI';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { heavyOperationLimit } from '../middleware/rateLimiter';
import { logger } from '../utils/logger';
import Joi from 'joi';

const router = express.Router();
const prisma = new PrismaClient();

// Validation schemas
const analyzeUrlSchema = Joi.object({
  url: Joi.string().uri().required(),
  forceRefresh: Joi.boolean().default(false)
});

const getPostSchema = Joi.object({
  id: Joi.string().required()
});

// POST /api/posts/analyze - Analyze a social media URL
router.post('/analyze', heavyOperationLimit, asyncHandler(async (req, res) => {
  const { error, value } = analyzeUrlSchema.validate(req.body);
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const { url, forceRefresh } = value;

  try {
    // Check if we already have this post analyzed (unless force refresh)
    if (!forceRefresh) {
      const existingPost = await prisma.post.findUnique({
        where: { url },
        include: {
          communityNotes: {
            orderBy: { helpfulVotes: 'desc' },
            take: 3
          }
        }
      });

      if (existingPost && existingPost.credibilityScore) {
        logger.info(`Returning cached analysis for: ${url}`);
        return res.json({
          success: true,
          data: existingPost,
          cached: true
        });
      }
    }

    logger.info(`Starting analysis for: ${url}`);

    // Step 1: Scrape content from social media
    const scrapedContent = await socialScraper.scrapeUrl(url);
    logger.info(`Scraped content from ${scrapedContent.platform}: ${scrapedContent.title}`);

    // Step 2: AI credibility analysis
    const credibilityAnalysis = await aiAnalyzer.analyzeCredibility(scrapedContent);
    logger.info(`AI analysis complete: ${credibilityAnalysis.score} (${credibilityAnalysis.percentage}%)`);

    // Step 3: Fact-check search
    const keywords = await factCheckAPI.extractKeywords(scrapedContent.title + ' ' + (scrapedContent.content || ''));
    const factCheckResults = await factCheckAPI.searchFactChecks(keywords.slice(0, 5).join(' '), 5);
    const factCheckSummary = await factCheckAPI.getFactCheckSummary(keywords.slice(0, 3).join(' '));

    // Step 4: Save to database
    const postData = {
      url,
      platform: scrapedContent.platform,
      title: scrapedContent.title,
      author: scrapedContent.author,
      authorUrl: scrapedContent.authorUrl,
      thumbnail: scrapedContent.thumbnail,
      content: scrapedContent.content,
      metadata: scrapedContent.metadata,
      credibilityScore: credibilityAnalysis.score,
      credibilityPercentage: credibilityAnalysis.percentage,
      aiAnalysis: credibilityAnalysis.reasoning,
      factCheckSources: {
        results: factCheckResults.results,
        summary: factCheckSummary,
        keywords: keywords
      },
      publishedAt: scrapedContent.publishedAt,
      checkCount: 1
    };

    const post = await prisma.post.upsert({
      where: { url },
      update: {
        ...postData,
        checkCount: { increment: 1 },
        updatedAt: new Date()
      },
      create: postData,
      include: {
        communityNotes: {
          orderBy: { helpfulVotes: 'desc' },
          take: 3
        }
      }
    });

    logger.info(`Analysis saved for post: ${post.id}`);

    res.json({
      success: true,
      data: post,
      cached: false,
      analysis: {
        credibility: credibilityAnalysis,
        factCheck: {
          summary: factCheckSummary,
          resultsCount: factCheckResults.totalResults
        }
      }
    });

  } catch (error) {
    logger.error('Post analysis failed:', error);
    throw createError('Failed to analyze the provided URL. Please check the URL and try again.', 500);
  }
}));

// GET /api/posts/:id - Get a specific post
router.get('/:id', asyncHandler(async (req, res) => {
  const { error, value } = getPostSchema.validate(req.params);
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const { id } = value;

  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      communityNotes: {
        include: {
          votes: true
        },
        orderBy: { helpfulVotes: 'desc' }
      }
    }
  });

  if (!post) {
    throw createError('Post not found', 404);
  }

  // Increment view count
  await prisma.post.update({
    where: { id },
    data: { viewCount: { increment: 1 } }
  });

  res.json({
    success: true,
    data: post
  });
}));

// GET /api/posts/trending - Get trending posts
router.get('/trending', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const offset = parseInt(req.query.offset as string) || 0;

  // Get posts ordered by engagement (views + checks + community notes)
  const posts = await prisma.post.findMany({
    take: limit,
    skip: offset,
    orderBy: [
      { checkCount: 'desc' },
      { viewCount: 'desc' },
      { createdAt: 'desc' }
    ],
    include: {
      communityNotes: {
        orderBy: { helpfulVotes: 'desc' },
        take: 1
      },
      _count: {
        select: { communityNotes: true }
      }
    },
    where: {
      credibilityScore: { not: null }
    }
  });

  const totalCount = await prisma.post.count({
    where: {
      credibilityScore: { not: null }
    }
  });

  res.json({
    success: true,
    data: posts,
    pagination: {
      total: totalCount,
      limit,
      offset,
      hasMore: offset + limit < totalCount
    }
  });
}));

// GET /api/posts/recent - Get recently analyzed posts
router.get('/recent', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 20);

  const posts = await prisma.post.findMany({
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      communityNotes: {
        orderBy: { helpfulVotes: 'desc' },
        take: 1
      },
      _count: {
        select: { communityNotes: true }
      }
    },
    where: {
      credibilityScore: { not: null }
    }
  });

  res.json({
    success: true,
    data: posts
  });
}));

// GET /api/posts/stats - Get platform statistics
router.get('/stats', asyncHandler(async (req, res) => {
  const stats = await prisma.post.groupBy({
    by: ['platform', 'credibilityScore'],
    _count: {
      id: true
    },
    where: {
      credibilityScore: { not: null }
    }
  });

  const platformStats = stats.reduce((acc, stat) => {
    if (!acc[stat.platform]) {
      acc[stat.platform] = { total: 0, credible: 0, unclear: 0, false: 0 };
    }
    acc[stat.platform].total += stat._count.id;
    if (stat.credibilityScore) {
      acc[stat.platform][stat.credibilityScore.toLowerCase() as 'credible' | 'unclear' | 'false'] += stat._count.id;
    }
    return acc;
  }, {} as Record<string, any>);

  const totalPosts = await prisma.post.count();
  const totalChecks = await prisma.post.aggregate({
    _sum: { checkCount: true }
  });

  res.json({
    success: true,
    data: {
      totalPosts,
      totalChecks: totalChecks._sum.checkCount || 0,
      platformBreakdown: platformStats,
      lastUpdated: new Date().toISOString()
    }
  });
}));

export default router;

