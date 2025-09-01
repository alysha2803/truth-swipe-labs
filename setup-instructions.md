# TruthSwipe Setup Instructions

Welcome to TruthSwipe! This guide will help you set up both the frontend and backend to get your fact-checking platform running.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- OpenAI API key
- Google Fact Check API key (optional but recommended)

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Set up environment variables
cp env.example .env
# Edit .env with your configuration (see below)

# Set up database
npm run db:generate
npm run db:migrate

# Start backend server
npm run dev
```

The backend will run on `http://localhost:3001`

### 2. Frontend Setup

```bash
# Navigate to project root
cd ..

# Install frontend dependencies
npm install

# Set up frontend environment
cp env.example .env
# Edit .env if needed (default API URL is http://localhost:3001/api)

# Start frontend development server
npm run dev
```

The frontend will run on `http://localhost:5173`

## 🔧 Environment Configuration

### Backend (.env)
```env
# Database (Required)
DATABASE_URL="postgresql://username:password@localhost:5432/truthswipe"

# OpenAI API (Required for AI analysis)
OPENAI_API_KEY="your_openai_api_key_here"

# Google Fact Check API (Optional but recommended)
GOOGLE_FACT_CHECK_API_KEY="your_google_fact_check_api_key"

# Server Configuration
PORT=3001
NODE_ENV="development"
CORS_ORIGIN="http://localhost:5173"

# JWT Secret (Required)
JWT_SECRET="your_super_secret_jwt_key_change_this_in_production"

# Optional: Redis for enhanced caching
REDIS_URL="redis://localhost:6379"
```

### Frontend (.env)
```env
# API Configuration
VITE_API_URL=http://localhost:3001/api
```

## 🗄️ Database Setup

1. **Install PostgreSQL** if you haven't already
2. **Create a database**:
   ```sql
   CREATE DATABASE truthswipe;
   CREATE USER truthswipe_user WITH PASSWORD 'your_password';
   GRANT ALL PRIVILEGES ON DATABASE truthswipe TO truthswipe_user;
   ```
3. **Update DATABASE_URL** in your backend `.env` file
4. **Run migrations**:
   ```bash
   cd backend
   npm run db:migrate
   ```

## 🔑 API Keys Setup

### OpenAI API Key (Required)
1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create a new API key
3. Add it to your backend `.env` as `OPENAI_API_KEY`

### Google Fact Check API Key (Optional)
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Enable the Fact Check Tools API
3. Create credentials (API key)
4. Add it to your backend `.env` as `GOOGLE_FACT_CHECK_API_KEY`

## 🧪 Testing the Setup

1. **Start both servers** (backend on :3001, frontend on :5173)
2. **Open your browser** to `http://localhost:5173`
3. **Test with a sample URL**:
   - Try a Reddit post: `https://www.reddit.com/r/todayilearned/comments/[any_post_id]/`
   - Try a YouTube video: `https://www.youtube.com/watch?v=[video_id]`
   - The analysis should take 3-8 seconds

## 📱 Supported Platforms

- ✅ **Reddit** - Full support with JSON API
- ✅ **YouTube** - Metadata extraction
- ⚠️ **TikTok** - Web scraping (may be limited)
- ⚠️ **Instagram** - Public posts only
- ⚠️ **Twitter/X** - Web scraping (may be limited)

## 🔍 Features Overview

### Core Features
- **Multi-platform link analysis** - Paste any social media link
- **AI credibility scoring** - GPT-4 powered analysis (0-100%)
- **Community notes** - Twitter-style community context
- **Fact-check integration** - Google Fact Check API + other sources
- **Real-time trending** - See what's being fact-checked

### Credibility Scoring
- 🟢 **CREDIBLE (70-100%)** - Well-sourced, factual content
- 🟡 **UNCLEAR (30-69%)** - Mixed signals, needs context  
- 🔴 **FALSE (0-29%)** - Misleading or harmful misinformation

## 🚦 API Endpoints

Once running, you can test the API:

- `GET /api/health` - Health check
- `POST /api/posts/analyze` - Analyze a URL
- `GET /api/posts/trending` - Get trending posts
- `POST /api/community-notes` - Add community note

Full API documentation available at: `http://localhost:3001/api/health`

## 🐛 Troubleshooting

### Common Issues

**"Database connection failed"**
- Check PostgreSQL is running
- Verify DATABASE_URL in .env
- Ensure database exists and user has permissions

**"OpenAI API error"**
- Verify OPENAI_API_KEY is correct
- Check you have API credits
- Ensure API key has proper permissions

**"CORS error"**
- Check CORS_ORIGIN in backend .env matches frontend URL
- Restart backend server after changing .env

**"Analysis taking too long"**
- Some platforms (TikTok, Instagram) may be slower due to scraping
- Check network connection
- Verify the URL is publicly accessible

### Performance Tips

- **Enable Redis** for better caching and rate limiting
- **Use environment variables** for production deployment
- **Monitor logs** in `backend/logs/` for debugging

## 🚀 Production Deployment

### Backend Deployment
1. Set `NODE_ENV=production`
2. Use a managed PostgreSQL service
3. Set up Redis for caching
4. Configure reverse proxy (nginx)
5. Set up SSL certificates
6. Use PM2 or Docker for process management

### Frontend Deployment
1. Build the frontend: `npm run build`
2. Deploy to Vercel, Netlify, or any static hosting
3. Update `VITE_API_URL` to your production backend URL

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

If you encounter issues:
1. Check this setup guide
2. Review the logs in `backend/logs/`
3. Check the browser console for frontend errors
4. Open an issue on GitHub with details

---

Happy fact-checking! 🕵️‍♀️✨

