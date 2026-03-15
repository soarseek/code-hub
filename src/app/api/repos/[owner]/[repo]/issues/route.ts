import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, issues, repositories, users } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, and, desc, sql } from 'drizzle-orm';

// 创建 Issue 的验证 schema
const createIssueSchema = z.object({
  title: z.string().min(1).max(500),
  body: z.string().max(50000).optional(),
  labels: z.array(z.object({
    name: z.string(),
    color: z.string(),
  })).optional(),
  assigneeId: z.number().optional(),
});

// GET /api/repos/[owner]/[repo]/issues - 获取 Issues 列表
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

    // 获取 Issues
    const issueList = await db.query.issues.findMany({
      where: eq(issues.repositoryId, repository.id),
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
      orderBy: [desc(issues.createdAt)],
    });

    return NextResponse.json({
      success: true,
      issues: issueList,
    });
  } catch (error) {
    console.error('获取 Issues 列表失败:', error);
    return NextResponse.json(
      { error: '获取 Issues 列表失败' },
      { status: 500 }
    );
  }
}

// POST /api/repos/[owner]/[repo]/issues - 创建 Issue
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
    const data = createIssueSchema.parse(body);

    // 获取下一个 Issue number
    const maxNumber = await db
      .select({ max: sql<number>`MAX(number)` })
      .from(issues)
      .where(eq(issues.repositoryId, repository.id));

    const nextNumber = (maxNumber[0]?.max || 0) + 1;

    // 创建 Issue
    const [newIssue] = await db.insert(issues).values({
      repositoryId: repository.id,
      authorId: user.id,
      title: data.title,
      body: data.body || null,
      number: nextNumber,
      labels: data.labels || null,
      assigneeId: data.assigneeId || null,
    }).returning();

    // 更新仓库 Issues 数
    await db
      .update(repositories)
      .set({ 
        issuesCount: repository.issuesCount + 1,
        updatedAt: new Date(),
      })
      .where(eq(repositories.id, repository.id));

    // 获取完整的 Issue 信息（包含作者和分配人）
    const fullIssue = await db.query.issues.findFirst({
      where: eq(issues.id, newIssue.id),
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
      issue: fullIssue,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数错误', details: error.issues },
        { status: 400 }
      );
    }

    console.error('创建 Issue 失败:', error);
    return NextResponse.json(
      { error: '创建 Issue 失败' },
      { status: 500 }
    );
  }
}
