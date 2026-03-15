import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, repositories } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, desc, and } from 'drizzle-orm';

// 创建仓库的验证 schema
const createRepoSchema = z.object({
  name: z.string().min(1).max(100).regex(/^[a-zA-Z0-9._-]+$/),
  description: z.string().max(1000).optional(),
  visibility: z.enum(['public', 'private', 'internal']).default('public'),
  autoInit: z.boolean().default(true),
  gitignore: z.string().optional(),
  license: z.string().optional(),
});

// GET /api/repositories - 获取仓库列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const visibility = searchParams.get('visibility');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search');

    const offset = (page - 1) * limit;

    // 构建查询条件
    const conditions = [];
    if (userId) {
      conditions.push(eq(repositories.ownerId, parseInt(userId)));
    }
    if (visibility) {
      conditions.push(eq(repositories.visibility, visibility));
    }

    // 执行查询
    const baseQuery = db
      .select({
        id: repositories.id,
        name: repositories.name,
        description: repositories.description,
        visibility: repositories.visibility,
        starsCount: repositories.starsCount,
        forksCount: repositories.forksCount,
        watchersCount: repositories.watchersCount,
        issuesCount: repositories.issuesCount,
        pullRequestsCount: repositories.pullRequestsCount,
        language: repositories.language,
        defaultBranch: repositories.defaultBranch,
        createdAt: repositories.createdAt,
        updatedAt: repositories.updatedAt,
      })
      .from(repositories)
      .orderBy(desc(repositories.updatedAt));

    let finalQuery = baseQuery;
    if (conditions.length > 0) {
      finalQuery = baseQuery.where(and(...conditions));
    }

    const repoList = await finalQuery.limit(limit).offset(offset);

    return NextResponse.json({
      success: true,
      repositories: repoList,
      pagination: {
        page,
        limit,
        total: repoList.length,
      },
    });
  } catch (error) {
    console.error('获取仓库列表失败:', error);
    return NextResponse.json(
      { error: '获取仓库列表失败' },
      { status: 500 }
    );
  }
}

// POST /api/repositories - 创建仓库
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const data = createRepoSchema.parse(body);

    // 检查仓库名是否已存在
    const existingRepo = await db.query.repositories.findFirst({
      where: (repos) => 
        and(eq(repos.ownerId, user.id), eq(repos.name, data.name)),
    });

    if (existingRepo) {
      return NextResponse.json(
        { error: '仓库名已被使用' },
        { status: 400 }
      );
    }

    // 创建仓库
    const [newRepo] = await db.insert(repositories).values({
      ownerId: user.id,
      name: data.name,
      description: data.description || null,
      visibility: data.visibility,
      defaultBranch: 'main',
      license: data.license || null,
      readme: data.autoInit ? `# ${data.name}\n\n${data.description || ''}\n\n## Getting Started\n\nWelcome to your new repository!` : null,
    }).returning();

    // 如果需要初始化，创建默认分支和初始提交
    if (data.autoInit) {
      // 这里可以添加创建初始文件和提交的逻辑
      // 简化版本，我们会在前端处理文件创建
    }

    // 更新用户仓库数
    await db
      .update(repositories)
      .set({ updatedAt: new Date() })
      .where(eq(repositories.id, newRepo.id));

    return NextResponse.json({
      success: true,
      repository: newRepo,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数错误', details: error.issues },
        { status: 400 }
      );
    }

    console.error('创建仓库失败:', error);
    return NextResponse.json(
      { error: '创建仓库失败' },
      { status: 500 }
    );
  }
}
