'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Navbar from '@/components/navbar';
import { 
  Star, 
  GitBranch, 
  Eye, 
  Lock, 
  Globe, 
  Building,
  Copy,
  BookOpen,
  GitPullRequest,
  AlertCircle,
  Code,
  File,
  Folder,
  Clock,
  User,
  Calendar,
  ExternalLink,
} from 'lucide-react';

interface Repository {
  id: number;
  name: string;
  description: string | null;
  visibility: string;
  starsCount: number;
  forksCount: number;
  watchersCount: number;
  issuesCount: number;
  pullRequestsCount: number;
  language: string | null;
  defaultBranch: string;
  license: string | null;
  topics: string[] | null;
  readme: string | null;
  lastCommitSha: string | null;
  lastCommitAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: number;
    username: string;
    fullName?: string | null;
    avatar?: string | null;
  };
  isStarred: boolean;
}

export default function RepositoryPage() {
  const params = useParams();
  const router = useRouter();
  const { owner, repo } = params as { owner: string; repo: string };
  
  const [repository, setRepository] = useState<Repository | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('code');
  const [currentBranch, setCurrentBranch] = useState('main');
  const [isStarLoading, setIsStarLoading] = useState(false);
  const [isForkLoading, setIsForkLoading] = useState(false);

  useEffect(() => {
    fetchRepository();
  }, [owner, repo]);

  const fetchRepository = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/repositories/by-name/${owner}/${repo}`);
      const data = await response.json();
      
      if (data.success) {
        setRepository(data.repository);
        setCurrentBranch(data.repository.defaultBranch);
      } else {
        setError(data.error || '加载仓库失败');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStar = async () => {
    if (!repository || isStarLoading) return;

    try {
      setIsStarLoading(true);
      const method = repository.isStarred ? 'DELETE' : 'POST';
      const response = await fetch(`/api/repositories/${repository.id}/star`, {
        method,
      });
      const data = await response.json();

      if (data.success) {
        setRepository({
          ...repository,
          isStarred: !repository.isStarred,
          starsCount: data.starsCount,
        });
      } else {
        setError(data.error || '操作失败');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
    } finally {
      setIsStarLoading(false);
    }
  };

  const handleFork = async () => {
    if (!repository || isForkLoading) return;

    try {
      setIsForkLoading(true);
      const response = await fetch(`/api/repositories/${repository.id}/fork`, {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        router.push(`/repos/${repository.owner.username}/${data.repository.name}`);
      } else {
        setError(data.error || 'Fork 失败');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
    } finally {
      setIsForkLoading(false);
    }
  };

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12 text-muted-foreground">
            加载中...
          </div>
        </div>
      </div>
    );
  }

  if (error || !repository) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error || '仓库不存在'}</AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-6">
        {/* Repository Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <User className="h-4 w-4" />
            <Link href={`/${repository.owner.username}`} className="hover:underline">
              {repository.owner.username}
            </Link>
            <span>/</span>
            <span className="font-medium">{repository.name}</span>
            <Badge variant="secondary" className="flex items-center gap-1">
              {getVisibilityIcon(repository.visibility)}
              {repository.visibility === 'public' ? '公开' : repository.visibility === 'private' ? '私有' : '内部'}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">{repository.name}</h1>
              {repository.description && (
                <p className="text-muted-foreground">{repository.description}</p>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleStar}
                disabled={isStarLoading}
              >
                <Star className={`h-4 w-4 mr-2 ${repository.isStarred ? 'fill-current' : ''}`} />
                {repository.isStarred ? '已 Star' : 'Star'}
                <Badge variant="secondary" className="ml-2">
                  {repository.starsCount}
                </Badge>
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleFork}
                disabled={isForkLoading}
              >
                <Copy className="h-4 w-4 mr-2" />
                Fork
                <Badge variant="secondary" className="ml-2">
                  {repository.forksCount}
                </Badge>
              </Button>
              
              <Link href={`/repos/${owner}/${repo}/new`}>
                <Button size="sm">
                  <Code className="h-4 w-4 mr-2" />
                  添加文件
                </Button>
              </Link>
            </div>
          </div>

          {/* Topics */}
          {repository.topics && repository.topics.length > 0 && (
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              {repository.topics.map((topic) => (
                <Badge key={topic} variant="outline" className="cursor-pointer hover:bg-accent">
                  {topic}
                </Badge>
              ))}
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <BookOpen className="h-4 w-4" />
              <span>{repository.issuesCount} Issues</span>
            </div>
            <div className="flex items-center gap-1">
              <GitPullRequest className="h-4 w-4" />
              <span>{repository.pullRequestsCount} Pull Requests</span>
            </div>
            <div className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              <span>{repository.watchersCount} Watchers</span>
            </div>
            {repository.language && (
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-blue-500" />
                <span>{repository.language}</span>
              </div>
            )}
            {repository.license && (
              <div className="flex items-center gap-1">
                <ExternalLink className="h-4 w-4" />
                <span>{repository.license}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>更新于 {new Date(repository.updatedAt).toLocaleDateString('zh-CN')}</span>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="code">代码</TabsTrigger>
            <TabsTrigger value="issues">
              Issues
              {repository.issuesCount > 0 && <Badge className="ml-2">{repository.issuesCount}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="pulls">
              Pull Requests
              {repository.pullRequestsCount > 0 && <Badge className="ml-2">{repository.pullRequestsCount}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="wiki">Wiki</TabsTrigger>
            <TabsTrigger value="settings">设置</TabsTrigger>
          </TabsList>

          <TabsContent value="code">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-muted-foreground" />
                    <select
                      value={currentBranch}
                      onChange={(e) => setCurrentBranch(e.target.value)}
                      className="bg-background border rounded px-3 py-1 text-sm"
                    >
                      <option value="main">main</option>
                      <option value="develop">develop</option>
                    </select>
                    <Button variant="outline" size="sm">
                      <GitBranch className="h-4 w-4 mr-2" />
                      新建分支
                    </Button>
                  </div>
                  <Input
                    type="search"
                    placeholder="搜索文件..."
                    className="w-64"
                  />
                </div>

                {/* File Tree */}
                <div className="border rounded-lg">
                  <div className="p-4 border-b flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>最近提交</span>
                  </div>
                  
                  {repository.readme ? (
                    <div className="p-6">
                      <div className="prose prose-sm max-w-none">
                        <h3 className="text-lg font-semibold mb-4">README.md</h3>
                        <div className="bg-muted p-4 rounded-lg">
                          <pre className="whitespace-pre-wrap text-sm">{repository.readme}</pre>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-12 text-center text-muted-foreground">
                      <File className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>仓库暂无文件</p>
                      <Link href={`/repos/${owner}/${repo}/new`}>
                        <Button className="mt-4">
                          <Code className="h-4 w-4 mr-2" />
                          添加文件
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="issues">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Issues</h2>
                  <Link href={`/repos/${owner}/${repo}/issues/new`}>
                    <Button>
                      <AlertCircle className="h-4 w-4 mr-2" />
                      新建 Issue
                    </Button>
                  </Link>
                </div>
                <div className="text-center py-12 text-muted-foreground">
                  暂无 Issues
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pulls">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Pull Requests</h2>
                  <Link href={`/repos/${owner}/${repo}/pulls/new`}>
                    <Button>
                      <GitPullRequest className="h-4 w-4 mr-2" />
                      新建 Pull Request
                    </Button>
                  </Link>
                </div>
                <div className="text-center py-12 text-muted-foreground">
                  暂无 Pull Requests
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="wiki">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Wiki</h2>
                  <Link href={`/repos/${owner}/${repo}/wiki/new`}>
                    <Button>
                      <BookOpen className="h-4 w-4 mr-2" />
                      新建 Wiki 页面
                    </Button>
                  </Link>
                </div>
                <div className="text-center py-12 text-muted-foreground">
                  暂无 Wiki 页面
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">仓库设置</h2>
                <div className="text-muted-foreground">
                  设置功能开发中...
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
