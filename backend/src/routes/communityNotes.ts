import express from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import Joi from 'joi';

const router = express.Router();
const prisma = new PrismaClient();

// Validation schemas
const createNoteSchema = Joi.object({
  postId: Joi.string().required(),
  content: Joi.string().min(10).max(500).required(),
  source: Joi.string().uri().optional(),
  authorName: Joi.string().min(2).max(50).required()
});

const voteSchema = Joi.object({
  noteId: Joi.string().required(),
  voteType: Joi.string().valid('HELPFUL', 'NOT_HELPFUL').required()
});

// POST /api/community-notes - Create a new community note
router.post('/', asyncHandler(async (req, res) => {
  const { error, value } = createNoteSchema.validate(req.body);
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const { postId, content, source, authorName } = value;
  const voterIp = req.ip || 'unknown';

  // Check if post exists
  const post = await prisma.post.findUnique({
    where: { id: postId }
  });

  if (!post) {
    throw createError('Post not found', 404);
  }

  // Check for duplicate content (basic spam prevention)
  const existingNote = await prisma.communityNote.findFirst({
    where: {
      postId,
      content: {
        contains: content.substring(0, 50) // Check first 50 characters
      }
    }
  });

  if (existingNote) {
    throw createError('A similar note already exists for this post', 409);
  }

  // Create the community note
  const note = await prisma.communityNote.create({
    data: {
      postId,
      content,
      source,
      authorName,
      authorId: null, // For now, we don't have user authentication
    },
    include: {
      votes: true
    }
  });

  logger.info(`Community note created: ${note.id} for post: ${postId}`);

  res.status(201).json({
    success: true,
    data: note,
    message: 'Community note added successfully! 🎉'
  });
}));

// POST /api/community-notes/vote - Vote on a community note
router.post('/vote', asyncHandler(async (req, res) => {
  const { error, value } = voteSchema.validate(req.body);
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const { noteId, voteType } = value;
  const voterIp = req.ip || 'unknown';

  // Check if note exists
  const note = await prisma.communityNote.findUnique({
    where: { id: noteId }
  });

  if (!note) {
    throw createError('Community note not found', 404);
  }

  // Check if user has already voted
  const existingVote = await prisma.noteVote.findUnique({
    where: {
      noteId_voterIp: {
        noteId,
        voterIp
      }
    }
  });

  if (existingVote) {
    // Update existing vote if different
    if (existingVote.voteType !== voteType) {
      await prisma.noteVote.update({
        where: { id: existingVote.id },
        data: { voteType }
      });

      // Update vote counts
      await updateVoteCounts(noteId);

      logger.info(`Vote updated for note: ${noteId} by IP: ${voterIp}`);
      
      return res.json({
        success: true,
        message: 'Vote updated successfully!'
      });
    } else {
      throw createError('You have already voted this way on this note', 409);
    }
  }

  // Create new vote
  await prisma.noteVote.create({
    data: {
      noteId,
      voterIp,
      voteType
    }
  });

  // Update vote counts
  await updateVoteCounts(noteId);

  logger.info(`New vote cast for note: ${noteId} by IP: ${voterIp} - ${voteType}`);

  res.json({
    success: true,
    message: 'Vote recorded successfully!'
  });
}));

// GET /api/community-notes/:postId - Get community notes for a post
router.get('/:postId', asyncHandler(async (req, res) => {
  const postId = req.params.postId;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const offset = parseInt(req.query.offset as string) || 0;

  if (!postId) {
    throw createError('Post ID is required', 400);
  }

  const notes = await prisma.communityNote.findMany({
    where: {
      postId,
      isHidden: false
    },
    include: {
      votes: true,
      _count: {
        select: { votes: true }
      }
    },
    orderBy: [
      { helpfulVotes: 'desc' },
      { createdAt: 'desc' }
    ],
    take: limit,
    skip: offset
  });

  const totalCount = await prisma.communityNote.count({
    where: {
      postId,
      isHidden: false
    }
  });

  // Add helpful score calculation
  const notesWithScores = notes.map(note => ({
    ...note,
    helpfulScore: calculateHelpfulScore(note.helpfulVotes, note.notHelpfulVotes),
    totalVotes: note.helpfulVotes + note.notHelpfulVotes
  }));

  res.json({
    success: true,
    data: notesWithScores,
    pagination: {
      total: totalCount,
      limit,
      offset,
      hasMore: offset + limit < totalCount
    }
  });
}));

// GET /api/community-notes/note/:id - Get a specific community note
router.get('/note/:id', asyncHandler(async (req, res) => {
  const noteId = req.params.id;

  const note = await prisma.communityNote.findUnique({
    where: { id: noteId },
    include: {
      votes: true,
      post: {
        select: {
          id: true,
          title: true,
          platform: true,
          author: true
        }
      }
    }
  });

  if (!note) {
    throw createError('Community note not found', 404);
  }

  if (note.isHidden) {
    throw createError('This note is not available', 403);
  }

  res.json({
    success: true,
    data: {
      ...note,
      helpfulScore: calculateHelpfulScore(note.helpfulVotes, note.notHelpfulVotes),
      totalVotes: note.helpfulVotes + note.notHelpfulVotes
    }
  });
}));

// GET /api/community-notes/top - Get top community notes across all posts
router.get('/top', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 20);
  const timeframe = req.query.timeframe as string || '7d'; // 1d, 7d, 30d, all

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
    default:
      dateFilter = {};
  }

  const notes = await prisma.communityNote.findMany({
    where: {
      isHidden: false,
      ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
    },
    include: {
      post: {
        select: {
          id: true,
          title: true,
          platform: true,
          author: true,
          thumbnail: true
        }
      },
      votes: true
    },
    orderBy: [
      { helpfulVotes: 'desc' },
      { createdAt: 'desc' }
    ],
    take: limit
  });

  const notesWithScores = notes.map(note => ({
    ...note,
    helpfulScore: calculateHelpfulScore(note.helpfulVotes, note.notHelpfulVotes),
    totalVotes: note.helpfulVotes + note.notHelpfulVotes
  }));

  res.json({
    success: true,
    data: notesWithScores,
    timeframe
  });
}));

// Helper function to update vote counts
async function updateVoteCounts(noteId: string) {
  const voteCounts = await prisma.noteVote.groupBy({
    by: ['voteType'],
    where: { noteId },
    _count: { voteType: true }
  });

  const helpfulVotes = voteCounts.find(v => v.voteType === 'HELPFUL')?._count.voteType || 0;
  const notHelpfulVotes = voteCounts.find(v => v.voteType === 'NOT_HELPFUL')?._count.voteType || 0;

  await prisma.communityNote.update({
    where: { id: noteId },
    data: {
      helpfulVotes,
      notHelpfulVotes
    }
  });
}

// Helper function to calculate helpful score
function calculateHelpfulScore(helpful: number, notHelpful: number): number {
  const total = helpful + notHelpful;
  if (total === 0) return 0;
  
  // Wilson score confidence interval for better ranking
  const p = helpful / total;
  const n = total;
  const z = 1.96; // 95% confidence
  
  const score = (p + z * z / (2 * n) - z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n)) / (1 + z * z / n);
  return Math.max(0, score);
}

export default router;

