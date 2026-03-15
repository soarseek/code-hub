'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Navbar from '@/components/navbar';
import { GitBranch, Loader2, Lock, Globe, Building, BookOpen } from 'lucide-react';

export default function NewRepoPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    visibility: 'public',
    autoInit: true,
    gitignore: 'Node',
    license: 'MIT',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/repositories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        router.push(`/repos/${data.repository.ownerId}/${data.repository.name}`);
      } else {
        setError(data.error || '创建仓库失败');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">创建新仓库</h1>
          <p className="text-muted-foreground">仓库是存放所有项目代码的地方，包括协作、版本控制和跟踪工作。</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6">
            {/* 基本信息 */}
            <Card>
              <CardHeader>
                <CardTitle>基本信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">仓库名称 *</Label>
                  <Input
                    id="name"
                    placeholder="my-awesome-project"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    disabled={isLoading}
                  />
                  <p className="text-xs text-muted-foreground">
                    仓库名称只能包含字母、数字、点、下划线和连字符
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">描述（可选）</Label>
                  <Textarea
                    id="description"
                    placeholder="简要描述您的项目"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    disabled={isLoading}
                  />
                </div>
              </CardContent>
            </Card>

            {/* 可见性设置 */}
            <Card>
              <CardHeader>
                <CardTitle>可见性</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={formData.visibility}
                  onValueChange={(value) => setFormData({ ...formData, visibility: value })}
                  disabled={isLoading}
                >
                  <div className="space-y-3">
                    <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-accent/50">
                      <RadioGroupItem value="public" id="public" className="mt-1" />
                      <div className="flex-1">
                        <Label htmlFor="public" className="flex items-center gap-2 font-medium cursor-pointer">
                          <Globe className="h-4 w-4" />
                          公开
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1">
                          任何人都可以查看此仓库
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-accent/50">
                      <RadioGroupItem value="private" id="private" className="mt-1" />
                      <div className="flex-1">
                        <Label htmlFor="private" className="flex items-center gap-2 font-medium cursor-pointer">
                          <Lock className="h-4 w-4" />
                          私有
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1">
                          只有您和您授权的人员才能查看此仓库
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-accent/50">
                      <RadioGroupItem value="internal" id="internal" className="mt-1" />
                      <div className="flex-1">
                        <Label htmlFor="internal" className="flex items-center gap-2 font-medium cursor-pointer">
                          <Building className="h-4 w-4" />
                          内部
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1">
                          组织内的成员可以访问
                        </p>
                      </div>
                    </div>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>

            {/* 初始化设置 */}
            <Card>
              <CardHeader>
                <CardTitle>初始化</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="autoInit"
                    checked={formData.autoInit}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, autoInit: checked as boolean })
                    }
                    disabled={isLoading}
                  />
                  <Label htmlFor="autoInit" className="cursor-pointer">
                    使用 README 文件初始化仓库
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="addGitignore"
                    checked={!!formData.gitignore}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, gitignore: checked ? 'Node' : '' })
                    }
                    disabled={isLoading}
                  />
                  <Label htmlFor="addGitignore" className="cursor-pointer">
                    添加 .gitignore 文件
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="addLicense"
                    checked={!!formData.license}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, license: checked ? 'MIT' : '' })
                    }
                    disabled={isLoading}
                  />
                  <Label htmlFor="addLicense" className="cursor-pointer">
                    添加许可证
                  </Label>
                </div>
              </CardContent>
            </Card>

            {/* 错误提示 */}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* 提交按钮 */}
            <div className="flex items-center gap-4">
              <Button type="submit" size="lg" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    创建中...
                  </>
                ) : (
                  '创建仓库'
                )}
              </Button>
              <Button type="button" variant="outline" size="lg" onClick={() => router.back()}>
                取消
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
