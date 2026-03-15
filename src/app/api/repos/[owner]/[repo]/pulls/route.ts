import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, pullRequests, repositories } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, desc, sql } from 'drizzle-orm';

// 创建 PR 的验证 schema
const createPRSchema = z.object({
  title: z.string().min(1).max(500),
  body: z.string().max(50000).optional(),
  sourceBranch: z.string().min(1),
  targetBranch: z.string().min(1),
  labels: z.array(z.object({
    name: z.string(),
    color: z.string(),
  })).optional(),
  assigneeId: z.number().optional(),
  isDraft: z.boolean().optional().default(false),
});

// GET /api/repos/[owner]/[repo]/pulls - 获取 PR 列表
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ owner: string; repo: string }> }
) {
  try {
    const { owner, repo } = await params;

    // 获取仓库
    const repository = await db.query.repositories.findFirst({
      where: (repos) => sql`${repos.name} = ${repo}`,
    });

    if (!repository) {
      return NextResponse.json(
        { error: '仓库不存在' },
        { status: 404 }
      );
    }

    // 获取 PRs
    const prList = await db.query.pullRequests.findMany({
      where: eq(pullRequests.repositoryId, repository.id),
      with: {
        author: {
          columns: {
            id: true,
            username: true,
            fullName: true,
            avatar: true,
          },
        },
        assignee: {
          columns: {
            id: true,
            username: true,
            fullName: true,
            avatar: true,
          },
        },
      },
      orderBy: [desc(pullRequests.createdAt)],
    });

    return NextResponse.json({
      success: true,
      pullRequests: prList,
    });
  } catch (error) {
    console.error('获取 PR 列表失败:', error);
    return NextResponse.json(
      { error: '获取 PR 列表失败' },
      { status: 500 }
    );
  }
}

// POST /api/repos/[owner]/[repo]/pulls - 创建 PR
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ owner: string; repo: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      );
    }

    const { owner, repo } = await params;

    // 获取仓库
    const repository = await db.query.repositories.findFirst({
      where: (repos) => sql`${repos.name} = ${repo}`,
    });

    if (!repository) {
      return NextResponse.json(
        { error: '仓库不存在' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const data = createPRSchema.parse(body);

    // 获取下一个 PR number
    const maxNumber = await db
      .select({ max: sql<number>`MAX(number)` })
      .from(pullRequests)
      .where(eq(pullRequests.repositoryId, repository.id));

    const nextNumber = (maxNumber[0]?.max || 0) + 1;

    // 创建 PR
    const [newPR] = await db.insert(pullRequests).values({
      repositoryId: repository.id,
      authorId: user.id,
      title: data.title,
      body: data.body || null,
      number: nextNumber,
      sourceBranch: data.sourceBranch,
      targetBranch: data.targetBranch,
      labels: data.labels || null,
      assigneeId: data.assigneeId || null,
      isDraft: data.isDraft,
    }).returning();

    // 更新仓库 PR 数
    await db
      .update(repositories)
      .set({ 
        pullRequestsCount: repository.pullRequestsCount + 1,
        updatedAt: new Date(),
      })
      .where(eq(repositories.id, repository.id));

    // 获取完整的 PR 信息
    const fullPR = await db.query.pullRequests.findFirst({
      where: eq(pullRequests.id, newPR.id),
      with: {
        author: {
          columns: {
            id: true,
            username: true,
            fullName: true,
            avatar: true,
          },
        },
        assignee: {
          columns: {
            id: true,
            username: true,
            fullName: true,
            avatar: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      pullRequest: fullPR,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数错误', details: error.issues },
        { status: 400 }
      );
    }

    console.error('创建 PR 失败:', error);
    return NextResponse.json(
      { error: '创建 PR 失败' },
      { status: 500 }
    );
  }
}
