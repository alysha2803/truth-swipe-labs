#!/bin/bash

echo "🚀 FaxOverCap Deployment Script"
echo "================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if git is initialized
if [ ! -d ".git" ]; then
    print_error "Git repository not found. Please initialize git first:"
    echo "  git init"
    echo "  git add ."
    echo "  git commit -m 'Initial commit'"
    echo "  git remote add origin <your-github-repo-url>"
    echo "  git push -u origin main"
    exit 1
fi

print_status "Building frontend..."
npm run build
if [ $? -eq 0 ]; then
    print_success "Frontend build completed"
else
    print_error "Frontend build failed"
    exit 1
fi

print_status "Testing backend..."
cd backend
npm run build
if [ $? -eq 0 ]; then
    print_success "Backend build completed"
else
    print_error "Backend build failed"
    exit 1
fi

cd ..

print_status "Committing changes..."
git add .
git commit -m "Deploy: $(date '+%Y-%m-%d %H:%M:%S')"

print_status "Pushing to GitHub..."
git push origin main

print_success "Code pushed to GitHub!"
echo ""
print_status "Next steps:"
echo "1. Deploy backend to Railway:"
echo "   - Go to https://railway.app"
echo "   - Create new project from GitHub repo"
echo "   - Select 'backend' folder as root directory"
echo ""
echo "2. Deploy frontend to Vercel:"
echo "   - Run: npx vercel"
echo "   - Or go to https://vercel.com and import from GitHub"
echo ""
echo "3. Set environment variables:"
echo "   Backend: NODE_ENV, DATABASE_URL, OPENROUTER_API_KEY"
echo "   Frontend: VITE_API_URL"
echo ""
print_success "Deployment preparation complete! 🎉"
