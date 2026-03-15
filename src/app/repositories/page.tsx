'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Navbar from '@/components/navbar';
import { 
  Star, 
  GitBranch, 
  Eye, 
  Lock, 
  Globe, 
  Building,
  Plus,
  Search,
  Filter
} from 'lucide-react';

interface Repository {
  id: number;
  name: string;
  description: string | null;
  visibility: string;
  starsCount: number;
  forksCount: number;
  watchersCount: number;
  language: string | null;
  updatedAt: string;
  owner?: {
    id: number;
    username: string;
    fullName?: string | null;
    avatar?: string | null;
  };
}

export default function RepositoriesPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('updated');

  useEffect(() => {
    fetchRepositories();
  }, []);

  const fetchRepositories = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/repositories?limit=20');
      const data = await response.json();
      if (data.success) {
        setRepositories(data.repositories || []);
      }
    } catch (error) {
      console.error('获取仓库列表失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRepositories = repositories.filter((repo) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      repo.name.toLowerCase().includes(query) ||
      repo.description?.toLowerCase().includes(query) ||
      repo.language?.toLowerCase().includes(query)
    );
  });

  const sortedRepositories = [...filteredRepositories].sort((a, b) => {
    switch (sortBy) {
      case 'stars':
        return b.starsCount - a.starsCount;
      case 'forks':
        return b.forksCount - a.forksCount;
      case 'name':
        return a.name.localeCompare(b.name);
      case 'updated':
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
  });

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'private':
        return <Lock className="h-4 w-4" />;
      case 'internal':
        return <Building className="h-4 w-4" />;
      case 'public':
      default:
        return <Globe className="h-4 w-4" />;
    }
  };

  const getVisibilityBadge = (visibility: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
      public: 'default',
      private: 'secondary',
      internal: 'outline',
    };
    const labels: Record<string, string> = {
      public: '公开',
      private: '私有',
      internal: '内部',
    };
    return (
      <Badge variant={variants[visibility] || 'default'} className="flex items-center gap-1">
        {getVisibilityIcon(visibility)}
        {labels[visibility] || visibility}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold">仓库列表</h1>
            <Link href="/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                新建仓库
              </Button>
            </Link>
          </div>
          <p className="text-muted-foreground">
            浏览和探索 CodeHub 上的代码仓库
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="搜索仓库..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated">最近更新</SelectItem>
                <SelectItem value="stars">收藏数</SelectItem>
                <SelectItem value="forks">Fork 数</SelectItem>
                <SelectItem value="name">名称</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Repository Grid */}
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            加载中...
          </div>
        ) : sortedRepositories.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <GitBranch className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">没有找到仓库</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery ? '尝试使用不同的搜索词' : '创建您的第一个仓库吧！'}
              </p>
              {!searchQuery && (
                <Link href="/new">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    创建仓库
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedRepositories.map((repo) => (
              <Card key={repo.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <Link href={`/repos/${repo.owner?.username || repo.id}/${repo.name}`} className="hover:underline">
                      <CardTitle className="text-lg">
                        {repo.owner?.username}/{repo.name}
                      </CardTitle>
                    </Link>
                    {getVisibilityBadge(repo.visibility)}
                  </div>
                  {repo.description && (
                    <CardDescription className="line-clamp-2">
                      {repo.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {repo.language && (
                      <div className="flex items-center gap-1">
                        <span className="w-3 h-3 rounded-full bg-blue-500" />
                        <span>{repo.language}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4" />
                      <span>{repo.starsCount}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <GitBranch className="h-4 w-4" />
                      <span>{repo.forksCount}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      <span>{repo.watchersCount}</span>
                    </div>
                  </div>
                  <div className="mt-4 text-xs text-muted-foreground">
                    更新于 {new Date(repo.updatedAt).toLocaleDateString('zh-CN')}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
