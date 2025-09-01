# TruthSwipe Backend API

A powerful fact-checking backend that analyzes social media content for credibility using AI and community-driven verification.

## 🚀 Features

- **Multi-Platform Support**: TikTok, Instagram, Reddit, Twitter/X, YouTube
- **AI-Powered Analysis**: OpenAI GPT-4 credibility assessment
- **Fact-Check Integration**: Google Fact Check API and other sources
- **Community Notes**: Twitter-style community-driven context
- **Real-time Trending**: Track viral misinformation
- **Rate Limiting**: Protect against abuse
- **Comprehensive Logging**: Winston-based logging system

## 🛠 Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **AI**: OpenAI GPT-4 Turbo
- **Scraping**: Puppeteer + Cheerio
- **Caching**: Redis (optional)
- **Validation**: Joi
- **Logging**: Winston

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- OpenAI API key
- Google Fact Check API key (optional)
- Redis (optional, for enhanced rate limiting)

## 🔧 Installation

1. **Clone and setup**:
   ```bash
   cd backend
   npm install
   ```

2. **Environment setup**:
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

3. **Database setup**:
   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. **Start development server**:
   ```bash
   npm run dev
   ```

## 🌐 API Endpoints

### Posts Analysis
- `POST /api/posts/analyze` - Analyze a social media URL
- `GET /api/posts/:id` - Get specific post details
- `GET /api/posts/trending` - Get trending posts
- `GET /api/posts/recent` - Get recently analyzed posts
- `GET /api/posts/stats` - Get platform statistics

### Community Notes
- `POST /api/community-notes` - Create a community note
- `POST /api/community-notes/vote` - Vote on a note
- `GET /api/community-notes/:postId` - Get notes for a post
- `GET /api/community-notes/top` - Get top-rated notes

### Trending & Analytics
- `GET /api/trending` - Get trending content with filters
- `GET /api/trending/stats` - Get credibility statistics
- `GET /api/trending/viral` - Get viral posts
- `GET /api/trending/categories/:category` - Get posts by credibility

### Health & Monitoring
- `GET /api/health` - Basic health check
- `GET /api/health/detailed` - Detailed system status
- `GET /api/health/ready` - Readiness probe
- `GET /api/health/live` - Liveness probe

## 📊 Example Usage

### Analyze a TikTok Video
```bash
curl -X POST http://localhost:3001/api/posts/analyze \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.tiktok.com/@user/video/123456789"}'
```

### Add Community Note
```bash
curl -X POST http://localhost:3001/api/community-notes \
  -H "Content-Type: application/json" \
  -d '{
    "postId": "post_id_here",
    "content": "This claim lacks scientific evidence. Here are the facts...",
    "source": "https://reliable-source.com/article",
    "authorName": "FactChecker123"
  }'
```

### Get Trending False Information
```bash
curl "http://localhost:3001/api/trending/categories/false?limit=10"
```

## 🔒 Security Features

- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Heavy Operation Limits**: 10 analysis requests per hour per IP
- **Input Validation**: Joi schema validation
- **Error Handling**: Comprehensive error responses
- **CORS Protection**: Configurable origins
- **Helmet**: Security headers

## 🎯 Credibility Scoring

The AI analyzes content based on:

1. **Content Quality**: Sensational language, clickbait patterns
2. **Source Credibility**: Author reputation and expertise
3. **Factual Claims**: Verifiable vs opinion-based content
4. **Red Flags**: Conspiracy theories, medical misinformation
5. **Context**: Platform norms and viral patterns

**Scoring System**:
- 🟢 **CREDIBLE** (70-100%): Well-sourced, factual content
- 🟡 **UNCLEAR** (30-69%): Mixed signals, needs context
- 🔴 **FALSE** (0-29%): Misleading or harmful misinformation

## 🌍 Supported Platforms

| Platform | Scraping | API Support | Notes |
|----------|----------|-------------|-------|
| TikTok | ✅ | ⚠️ Limited | Web scraping + fallbacks |
| Instagram | ✅ | ❌ | Public posts only |
| Reddit | ✅ | ✅ | JSON API support |
| Twitter/X | ✅ | ⚠️ Limited | Web scraping |
| YouTube | ✅ | ✅ | Metadata extraction |

## 📈 Performance

- **Analysis Time**: ~3-8 seconds per URL
- **Concurrent Requests**: Handles 100+ simultaneous
- **Database**: Optimized queries with indexing
- **Caching**: Results cached for 24 hours
- **Memory Usage**: ~150MB baseline

## 🚦 Rate Limits

- **General API**: 100 requests/15min per IP
- **Analysis Endpoint**: 10 requests/hour per IP
- **Community Notes**: 20 notes/hour per IP
- **Voting**: 100 votes/hour per IP

## 🔍 Monitoring

The API provides comprehensive health checks:

- **Basic**: `/api/health` - Service status
- **Detailed**: `/api/health/detailed` - Full system metrics
- **Ready**: `/api/health/ready` - Database connectivity
- **Live**: `/api/health/live` - Process health

## 🐛 Error Handling

All endpoints return consistent error responses:

```json
{
  "error": "Error Type",
  "message": "Human-readable description",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/api/posts/analyze"
}
```

## 📝 Logging

Logs are written to:
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only
- Console (development only)

## 🚀 Deployment

### Docker
```bash
docker build -t truthswipe-backend .
docker run -p 3001:3001 truthswipe-backend
```

### Production Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Configure PostgreSQL connection
- [ ] Set up Redis for caching
- [ ] Configure reverse proxy (nginx)
- [ ] Set up SSL certificates
- [ ] Configure monitoring (PM2/Docker)
- [ ] Set up log rotation

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Issues**: GitHub Issues
- **Docs**: API documentation at `/api/health`
- **Community**: Discord/Slack (coming soon)

---

Built with ❤️ for truth and transparency in social media.

