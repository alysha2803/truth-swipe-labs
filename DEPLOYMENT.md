# 🚀 FaxOverCap Deployment Guide

## Free Deployment Options

### Option 1: Vercel (Frontend) + Railway (Backend) - **RECOMMENDED**

#### 🎯 **Backend Deployment (Railway)**

1. **Create Railway Account**
   - Go to [railway.app](https://railway.app)
   - Sign up with GitHub

2. **Deploy Backend**
   ```bash
   # Push your code to GitHub first
   git add .
   git commit -m "Prepare for deployment"
   git push origin main
   ```

3. **Connect to Railway**
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repository
   - Choose the `backend` folder as the root directory

4. **Environment Variables**
   Set these in Railway dashboard:
   ```
   NODE_ENV=production
   PORT=3001
   DATABASE_URL=your_database_url
   OPENROUTER_API_KEY=your_openrouter_key
   OLLAMA_URL=http://localhost:11434
   ```

5. **Database Setup**
   - Railway will provide a PostgreSQL database
   - Copy the DATABASE_URL to your environment variables

#### 🌐 **Frontend Deployment (Vercel)**

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Deploy Frontend**
   ```bash
   # From the root directory
   vercel
   ```

3. **Environment Variables**
   Set in Vercel dashboard:
   ```
   VITE_API_URL=https://your-railway-backend-url.railway.app
   ```

### Option 2: Netlify (Frontend) + Render (Backend)

#### **Backend on Render**
1. Go to [render.com](https://render.com)
2. Connect GitHub repository
3. Choose "Web Service"
4. Set build command: `npm run build`
5. Set start command: `npm start`

#### **Frontend on Netlify**
1. Go to [netlify.com](https://netlify.com)
2. Drag & drop your `dist` folder after running `npm run build`

### Option 3: All-in-One Solutions

#### **Heroku (Free tier ended, but still good option)**
1. Install Heroku CLI
2. Create two apps: one for frontend, one for backend

#### **DigitalOcean App Platform**
- $5/month but very reliable
- Can deploy both frontend and backend

## 🛠️ Pre-Deployment Checklist

### Backend
- ✅ Environment variables configured
- ✅ Database connection string set
- ✅ CORS configured for your frontend domain
- ✅ API keys secured
- ✅ Prisma migrations ready

### Frontend
- ✅ API URL environment variable set
- ✅ Build command works locally
- ✅ All assets optimized

## 🔐 Environment Variables

### Backend (.env)
```env
NODE_ENV=production
PORT=3001
DATABASE_URL="your_database_connection_string"
OPENROUTER_API_KEY="your_openrouter_api_key"
OLLAMA_URL="http://localhost:11434"
CORS_ORIGIN="https://your-frontend-domain.vercel.app"
```

### Frontend (.env)
```env
VITE_API_URL="https://your-backend-domain.railway.app"
```

## 📝 Step-by-Step Deployment

### 1. Prepare Code
```bash
# Make sure everything works locally
npm run build  # in frontend
npm run dev    # in backend
```

### 2. Push to GitHub
```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

### 3. Deploy Backend First
- Use Railway, Render, or similar
- Set environment variables
- Note the backend URL

### 4. Deploy Frontend
- Use Vercel, Netlify, or similar  
- Set VITE_API_URL to your backend URL

### 5. Test
- Visit your frontend URL
- Try submitting a link
- Check if AI analysis works

## 🚨 Common Issues

### CORS Errors
Make sure your backend CORS is configured for your frontend domain:
```javascript
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:8080'
}));
```

### Database Connection
- Railway provides PostgreSQL automatically
- Update your Prisma schema if needed
- Run migrations: `npm run db:migrate`

### Environment Variables
- Double-check all environment variables are set
- Frontend variables must start with `VITE_`
- Backend variables should not be exposed to frontend

## 🎉 Success!

Your FaxOverCap app should now be live! 

**Frontend**: https://your-app.vercel.app  
**Backend**: https://your-backend.railway.app

## 💡 Pro Tips

1. **Custom Domain**: Both Vercel and Railway support custom domains
2. **SSL**: Automatically provided by both platforms
3. **Monitoring**: Set up health checks and monitoring
4. **Scaling**: Railway auto-scales based on usage
5. **Database Backups**: Railway provides automatic backups

## 🆘 Need Help?

- Railway Docs: [docs.railway.app](https://docs.railway.app)
- Vercel Docs: [vercel.com/docs](https://vercel.com/docs)
- GitHub Issues: Create an issue in your repository
