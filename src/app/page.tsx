import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Navbar from '@/components/navbar';
import { 
  GitBranch, 
  Star, 
  Users, 
  Code2, 
  GitPullRequest, 
  Book, 
  Zap, 
  Shield,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';

export default function HomePage() {
  const features = [
    {
      icon: <Code2 className="h-6 w-6" />,
      title: '代码托管',
      description: '支持 Git 协议，提供完整的代码版本控制功能',
    },
    {
      icon: <GitPullRequest className="h-6 w-6" />,
      title: '协作开发',
      description: 'Pull Request/Merge Request 工作流，团队协作更高效',
    },
    {
      icon: <Star className="h-6 w-6" />,
      title: '社区生态',
      description: '关注、Fork、Star，构建活跃的开发者社区',
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: '团队管理',
      description: '完善的权限控制，支持多种角色和协作模式',
    },
    {
      icon: <Book className="h-6 w-6" />,
      title: 'Wiki 文档',
      description: '内置 Wiki 系统，轻松管理项目文档',
    },
    {
      icon: <Zap className="h-6 w-6" />,
      title: 'CI/CD 集成',
      description: '支持持续集成和持续部署，自动化工作流',
    },
  ];

  const popularRepos = [
    {
      name: 'awesome-project',
      owner: 'devteam',
      description: '一个令人惊艳的开源项目集合',
      language: 'TypeScript',
      stars: 1234,
      forks: 567,
    },
    {
      name: 'react-components',
      owner: 'frontend-wizard',
      description: '高质量 React 组件库',
      language: 'TypeScript',
      stars: 892,
      forks: 234,
    },
    {
      name: 'backend-framework',
      owner: 'backend-expert',
      description: '轻量级后端框架',
      language: 'Go',
      stars: 456,
      forks: 123,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <section className="py-20 px-4 bg-gradient-to-b from-background to-muted/20">
        <div className="container mx-auto max-w-6xl text-center">
          <Badge variant="secondary" className="mb-4">
            <Zap className="h-3 w-3 mr-1" />
            新一代代码托管平台
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600">
            CodeHub
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            融合 GitHub 与 Gitee 的强大功能，为开发者提供最完善的代码托管与协作平台
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg" className="h-12 px-8">
                免费注册
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/explore">
              <Button size="lg" variant="outline" className="h-12 px-8">
                探索仓库
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-center mb-12">
            强大的功能，无限的可能
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="border-2 hover:border-primary transition-colors">
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    {feature.icon}
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-primary mb-2">100K+</div>
              <div className="text-muted-foreground">活跃用户</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">50K+</div>
              <div className="text-muted-foreground">代码仓库</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">200K+</div>
              <div className="text-muted-foreground">Pull Requests</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">1M+</div>
              <div className="text-muted-foreground">代码提交</div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Repositories */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold">热门仓库</h2>
            <Link href="/explore">
              <Button variant="ghost">
                查看更多
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularRepos.map((repo, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <Link href={`/${repo.owner}/${repo.name}`} className="hover:underline">
                        <CardTitle className="text-lg">
                          {repo.owner}/{repo.name}
                        </CardTitle>
                      </Link>
                      <CardDescription className="mt-2">
                        {repo.description}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <span className="w-3 h-3 rounded-full bg-blue-500" />
                      <span>{repo.language}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4" />
                      <span>{repo.stars}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <GitBranch className="h-4 w-4" />
                      <span>{repo.forks}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary/10 via-purple-500/10 to-primary/10">
        <div className="container mx-auto max-w-4xl text-center">
          <h2 className="text-4xl font-bold mb-6">
            准备好开始了吗？
          </h2>
          <p className="text-xl text-muted-foreground mb-8">
            加入 CodeHub，与全球开发者一起构建更好的软件
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg" className="h-12 px-8 w-full sm:w-auto">
                立即注册，开始使用
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-12 px-8 w-full sm:w-auto">
                已有账号？登录
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 px-4">
        <div className="container mx-auto max-w-6xl text-center text-sm text-muted-foreground">
          <p>© 2024 CodeHub. 保留所有权利。</p>
        </div>
      </footer>
    </div>
  );
}
