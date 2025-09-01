const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface Post {
  id: string;
  url: string;
  platform: 'TIKTOK' | 'INSTAGRAM' | 'REDDIT' | 'TWITTER' | 'YOUTUBE' | 'FACEBOOK';
  title: string;
  author: string;
  authorUrl?: string;
  thumbnail?: string;
  content?: string;
  credibilityScore: 'CREDIBLE' | 'UNCLEAR' | 'FALSE';
  credibilityPercentage: number;
  aiAnalysis?: string;
  factCheckSources?: any;
  viewCount: number;
  checkCount: number;
  communityNotes?: CommunityNote[];
  _count?: { communityNotes: number };
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface CommunityNote {
  id: string;
  postId: string;
  content: string;
  source?: string;
  authorName: string;
  helpfulVotes: number;
  notHelpfulVotes: number;
  isVerified: boolean;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AnalysisResponse {
  success: boolean;
  data: Post;
  cached: boolean;
  analysis?: {
    credibility: any;
    factCheck: {
      summary: string;
      resultsCount: number;
    };
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Posts API
  async analyzePost(url: string, forceRefresh = false): Promise<AnalysisResponse> {
    return this.request<AnalysisResponse>('/posts/analyze', {
      method: 'POST',
      body: JSON.stringify({ url, forceRefresh }),
    });
  }

  async getPost(id: string): Promise<ApiResponse<Post>> {
    return this.request<ApiResponse<Post>>(`/posts/${id}`);
  }

  async getTrendingPosts(limit = 20, offset = 0): Promise<ApiResponse<Post[]>> {
    return this.request<ApiResponse<Post[]>>(`/posts/trending?limit=${limit}&offset=${offset}`);
  }

  async getRecentPosts(limit = 10): Promise<ApiResponse<Post[]>> {
    return this.request<ApiResponse<Post[]>>(`/posts/recent?limit=${limit}`);
  }

  async getPostStats(): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/posts/stats');
  }

  // Community Notes API
  async addCommunityNote(
    postId: string,
    content: string,
    authorName: string,
    source?: string
  ): Promise<ApiResponse<CommunityNote>> {
    return this.request<ApiResponse<CommunityNote>>('/community-notes', {
      method: 'POST',
      body: JSON.stringify({ postId, content, authorName, source }),
    });
  }

  async voteCommunityNote(
    noteId: string,
    voteType: 'HELPFUL' | 'NOT_HELPFUL'
  ): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/community-notes/vote', {
      method: 'POST',
      body: JSON.stringify({ noteId, voteType }),
    });
  }

  async getCommunityNotes(
    postId: string,
    limit = 20,
    offset = 0
  ): Promise<ApiResponse<CommunityNote[]>> {
    return this.request<ApiResponse<CommunityNote[]>>(
      `/community-notes/${postId}?limit=${limit}&offset=${offset}`
    );
  }

  async getTopCommunityNotes(
    limit = 10,
    timeframe = '7d'
  ): Promise<ApiResponse<CommunityNote[]>> {
    return this.request<ApiResponse<CommunityNote[]>>(
      `/community-notes/top?limit=${limit}&timeframe=${timeframe}`
    );
  }

  // Trending API
  async getTrending(
    limit = 20,
    timeframe = '7d',
    platform?: string
  ): Promise<ApiResponse<Post[]>> {
    const params = new URLSearchParams({
      limit: limit.toString(),
      timeframe,
      ...(platform && { platform }),
    });
    
    return this.request<ApiResponse<Post[]>>(`/trending?${params}`);
  }

  async getTrendingStats(timeframe = '7d'): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>(`/trending/stats?timeframe=${timeframe}`);
  }

  async getViralPosts(limit = 10, minEngagement = 50): Promise<ApiResponse<Post[]>> {
    return this.request<ApiResponse<Post[]>>(
      `/trending/viral?limit=${limit}&minEngagement=${minEngagement}`
    );
  }

  async getPostsByCategory(
    category: 'credible' | 'unclear' | 'false',
    limit = 15
  ): Promise<ApiResponse<Post[]>> {
    return this.request<ApiResponse<Post[]>>(
      `/trending/categories/${category}?limit=${limit}`
    );
  }

  // Translation API
  async translateTexts(
    texts: string[],
    srcLang: string,
    targetLang: string,
    persona: string = 'PAX',
    service: string = 'truthswipe-mcp',
    additionalContext?: string
  ): Promise<any> {
    return this.request<any>('/translate', {
      method: 'POST',
      body: JSON.stringify({
        texts,
        srcLang,
        targetLang,
        persona,
        service,
        additionalContext
      }),
    });
  }

  // Health API
  async getHealthStatus(): Promise<any> {
    return this.request<any>('/health');
  }
}

export const apiService = new ApiService();

// Helper functions for frontend components
export const mapPlatformToDisplay = (platform: Post['platform']) => {
  const platformMap = {
    TIKTOK: { name: 'TikTok', emoji: '🎵', color: 'bg-black' },
    INSTAGRAM: { name: 'Instagram', emoji: '📸', color: 'bg-gradient-to-r from-purple-500 to-pink-500' },
    REDDIT: { name: 'Reddit', emoji: '🔥', color: 'bg-orange-500' },
    TWITTER: { name: 'X', emoji: '🐦', color: 'bg-black' },
    YOUTUBE: { name: 'YouTube', emoji: '📺', color: 'bg-red-500' },
    FACEBOOK: { name: 'Facebook', emoji: '👥', color: 'bg-blue-600' },
  };
  
  return platformMap[platform] || { name: platform, emoji: '📱', color: 'bg-gray-500' };
};

export const mapCredibilityScore = (score: Post['credibilityScore']) => {
  const scoreMap = {
    CREDIBLE: { label: 'Likely True', emoji: '✅', color: 'credible' },
    UNCLEAR: { label: 'Needs Context', emoji: '⚠️', color: 'unclear' },
    FALSE: { label: 'Likely False', emoji: '❌', color: 'false' },
  };
  
  return scoreMap[score] || { label: 'Unknown', emoji: '❓', color: 'unclear' };
};

export const formatTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  
  return date.toLocaleDateString();
};

