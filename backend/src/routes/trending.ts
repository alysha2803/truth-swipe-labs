import express from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/trending - Get trending posts with credibility breakdown
router.get('/', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const timeframe = req.query.timeframe as string || '7d'; // 1d, 7d, 30d
  const platform = req.query.platform as string;

  // Calculate date filter
  let dateFilter = {};
  const now = new Date();
  
  switch (timeframe) {
    case '1d':
      dateFilter = { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) };
      break;
    case '7d':
      dateFilter = { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
      break;
    case '30d':
      dateFilter = { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
      break;
  }

  // Build where clause
  const whereClause: any = {
    credibilityScore: { not: null },
    ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter }),
    ...(platform && { platform: platform.toUpperCase() })
  };

  // Get trending posts based on engagement score
  const posts = await prisma.post.findMany({
    where: whereClause,
    include: {
      communityNotes: {
        where: { isHidden: false },
        orderBy: { helpfulVotes: 'desc' },
        take: 3,
        select: {
          id: true,
          content: true,
          authorName: true,
          helpfulVotes: true,
          notHelpfulVotes: true,
          createdAt: true
        }
      },
      _count: {
        select: { communityNotes: true }
      }
    },
    orderBy: [
      // Custom trending score: combines recency, engagement, and controversy
      { checkCount: 'desc' },
      { viewCount: 'desc' },
      { createdAt: 'desc' }
    ],
    take: limit
  });

  // Calculate trending scores and add metadata
  const postsWithScores = posts.map(post => {
    const engagementScore = (post.checkCount * 2) + post.viewCount + (post._count.communityNotes * 5);
    const recencyScore = getRecencyScore(post.createdAt);
    const controversyScore = getControversyScore(post.credibilityScore!, post._count.communityNotes);
    
    const trendingScore = (engagementScore * 0.5) + (recencyScore * 0.3) + (controversyScore * 0.2);

    return {
      ...post,
      trendingScore: Math.round(trendingScore),
      engagementScore,
      topCommunityNote: post.communityNotes[0] || null,
      communityNotesCount: post._count.communityNotes
    };
  });

  // Sort by trending score
  postsWithScores.sort((a, b) => b.trendingScore - a.trendingScore);

  res.json({
    success: true,
    data: postsWithScores,
    metadata: {
      timeframe,
      platform: platform || 'all',
      totalResults: postsWithScores.length
    }
  });
}));

// GET /api/trending/stats - Get trending statistics
router.get('/stats', asyncHandler(async (req, res) => {
  const timeframe = req.query.timeframe as string || '7d';

  // Calculate date filter
  let dateFilter = {};
  const now = new Date();
  
  switch (timeframe) {
    case '1d':
      dateFilter = { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) };
      break;
    case '7d':
      dateFilter = { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
      break;
    case '30d':
      dateFilter = { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
      break;
  }

  const whereClause = {
    credibilityScore: { not: null },
    ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
  };

  // Get credibility breakdown
  const credibilityStats = await prisma.post.groupBy({
    by: ['credibilityScore'],
    where: whereClause,
    _count: { id: true },
    _avg: { credibilityPercentage: true }
  });

  // Get platform breakdown
  const platformStats = await prisma.post.groupBy({
    by: ['platform'],
    where: whereClause,
    _count: { id: true },
    _sum: { checkCount: true, viewCount: true }
  });

  // Get most active platforms by engagement
  const platformEngagement = platformStats.map(stat => ({
    platform: stat.platform,
    posts: stat._count.id,
    totalChecks: stat._sum.checkCount || 0,
    totalViews: stat._sum.viewCount || 0,
    avgEngagement: ((stat._sum.checkCount || 0) + (stat._sum.viewCount || 0)) / stat._count.id
  })).sort((a, b) => b.avgEngagement - a.avgEngagement);

  // Calculate overall credibility score
  const totalPosts = credibilityStats.reduce((sum, stat) => sum + stat._count.id, 0);
  const credibilityBreakdown = credibilityStats.reduce((acc, stat) => {
    const percentage = totalPosts > 0 ? (stat._count.id / totalPosts) * 100 : 0;
    acc[stat.credibilityScore!.toLowerCase()] = {
      count: stat._count.id,
      percentage: Math.round(percentage),
      avgScore: Math.round(stat._avg.credibilityPercentage || 0)
    };
    return acc;
  }, {} as Record<string, any>);

  // Get top controversial posts (high engagement, low credibility)
  const controversialPosts = await prisma.post.findMany({
    where: {
      ...whereClause,
      credibilityScore: 'FALSE',
      checkCount: { gte: 5 }
    },
    select: {
      id: true,
      title: true,
      platform: true,
      author: true,
      credibilityPercentage: true,
      checkCount: true,
      viewCount: true
    },
    orderBy: { checkCount: 'desc' },
    take: 5
  });

  res.json({
    success: true,
    data: {
      timeframe,
      totalPosts,
      credibilityBreakdown,
      platformEngagement,
      controversialPosts,
      lastUpdated: new Date().toISOString()
    }
  });
}));

// GET /api/trending/viral - Get viral posts (high engagement regardless of credibility)
router.get('/viral', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 20);
  const minEngagement = parseInt(req.query.minEngagement as string) || 50;

  const viralPosts = await prisma.post.findMany({
    where: {
      credibilityScore: { not: null },
      OR: [
        { checkCount: { gte: minEngagement } },
        { viewCount: { gte: minEngagement * 10 } }
      ]
    },
    include: {
      communityNotes: {
        where: { isHidden: false },
        orderBy: { helpfulVotes: 'desc' },
        take: 1
      },
      _count: {
        select: { communityNotes: true }
      }
    },
    orderBy: [
      { checkCount: 'desc' },
      { viewCount: 'desc' }
    ],
    take: limit
  });

  const viralWithMetrics = viralPosts.map(post => ({
    ...post,
    viralScore: (post.checkCount * 2) + (post.viewCount / 10) + (post._count.communityNotes * 5),
    engagementRate: post.viewCount > 0 ? (post.checkCount / post.viewCount) * 100 : 0
  }));

  res.json({
    success: true,
    data: viralWithMetrics,
    metadata: {
      minEngagement,
      totalResults: viralWithMetrics.length
    }
  });
}));

// GET /api/trending/categories - Get posts by credibility categories
router.get('/categories/:category', asyncHandler(async (req, res) => {
  const category = req.params.category.toUpperCase();
  const limit = Math.min(parseInt(req.query.limit as string) || 15, 30);

  if (!['CREDIBLE', 'UNCLEAR', 'FALSE'].includes(category)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid category. Must be one of: credible, unclear, false'
    });
  }

  const posts = await prisma.post.findMany({
    where: {
      credibilityScore: category as any
    },
    include: {
      communityNotes: {
        where: { isHidden: false },
        orderBy: { helpfulVotes: 'desc' },
        take: 2
      },
      _count: {
        select: { communityNotes: true }
      }
    },
    orderBy: [
      { checkCount: 'desc' },
      { createdAt: 'desc' }
    ],
    take: limit
  });

  res.json({
    success: true,
    data: posts,
    metadata: {
      category: category.toLowerCase(),
      totalResults: posts.length
    }
  });
}));

// Helper functions
function getRecencyScore(createdAt: Date): number {
  const hoursAgo = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);
  
  if (hoursAgo < 1) return 100;
  if (hoursAgo < 6) return 80;
  if (hoursAgo < 24) return 60;
  if (hoursAgo < 72) return 40;
  if (hoursAgo < 168) return 20; // 1 week
  return 10;
}

function getControversyScore(credibilityScore: string, communityNotesCount: number): number {
  let baseScore = 0;
  
  // False content with high engagement is more controversial
  if (credibilityScore === 'FALSE') baseScore = 50;
  else if (credibilityScore === 'UNCLEAR') baseScore = 30;
  else baseScore = 10;
  
  // More community notes = more controversy
  const notesMultiplier = Math.min(communityNotesCount * 10, 50);
  
  return baseScore + notesMultiplier;
}

export default router;

