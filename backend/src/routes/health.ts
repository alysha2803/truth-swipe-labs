import express from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorHandler';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/health - Health check endpoint
router.get('/', asyncHandler(async (req, res) => {
  const startTime = Date.now();
  
  // Check database connection
  let dbStatus = 'healthy';
  let dbLatency = 0;
  
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatency = Date.now() - dbStart;
  } catch (error) {
    dbStatus = 'unhealthy';
  }

  // Check external services
  const services = {
    database: {
      status: dbStatus,
      latency: `${dbLatency}ms`
    },
    openai: {
      status: process.env.OPENAI_API_KEY ? 'configured' : 'not_configured'
    },
    googleFactCheck: {
      status: process.env.GOOGLE_FACT_CHECK_API_KEY ? 'configured' : 'not_configured'
    }
  };

  const responseTime = Date.now() - startTime;
  const isHealthy = dbStatus === 'healthy';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    responseTime: `${responseTime}ms`,
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    services,
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB'
    }
  });
}));

// GET /api/health/detailed - Detailed health check with database stats
router.get('/detailed', asyncHandler(async (req, res) => {
  const startTime = Date.now();
  
  // Database health check
  let dbStats = {};
  let dbStatus = 'healthy';
  
  try {
    const [postCount, noteCount] = await Promise.all([
      prisma.post.count(),
      prisma.communityNote.count()
    ]);
    
    dbStats = {
      totalPosts: postCount,
      totalCommunityNotes: noteCount,
      connection: 'active'
    };
  } catch (error) {
    dbStatus = 'unhealthy';
    dbStats = { error: 'Database connection failed' };
  }

  // System metrics
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  
  const responseTime = Date.now() - startTime;
  const isHealthy = dbStatus === 'healthy';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    responseTime: `${responseTime}ms`,
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    database: {
      status: dbStatus,
      stats: dbStats
    },
    system: {
      memory: {
        rss: Math.round(memUsage.rss / 1024 / 1024) + ' MB',
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + ' MB',
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + ' MB',
        external: Math.round(memUsage.external / 1024 / 1024) + ' MB'
      },
      cpu: {
        user: cpuUsage.user,
        system: cpuUsage.system
      },
      node: process.version,
      platform: process.platform,
      arch: process.arch
    },
    services: {
      openai: {
        configured: !!process.env.OPENAI_API_KEY,
        status: process.env.OPENAI_API_KEY ? 'ready' : 'not_configured'
      },
      googleFactCheck: {
        configured: !!process.env.GOOGLE_FACT_CHECK_API_KEY,
        status: process.env.GOOGLE_FACT_CHECK_API_KEY ? 'ready' : 'not_configured'
      },
      redis: {
        configured: !!process.env.REDIS_URL,
        status: process.env.REDIS_URL ? 'configured' : 'not_configured'
      }
    }
  });
}));

// GET /api/health/ready - Readiness probe for Kubernetes/Docker
router.get('/ready', asyncHandler(async (req, res) => {
  try {
    // Quick database check
    await prisma.$queryRaw`SELECT 1`;
    
    res.status(200).json({
      status: 'ready',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: 'not_ready',
      error: 'Database not accessible',
      timestamp: new Date().toISOString()
    });
  }
}));

// GET /api/health/live - Liveness probe for Kubernetes/Docker
router.get('/live', (req, res) => {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

export default router;

