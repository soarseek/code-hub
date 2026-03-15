import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, issues, repositories } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, and, sql } from 'drizzle-orm';

// 更新 Issue 的验证 schema
const updateIssueSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  body: z.string().max(50000).optional(),
  state: z.enum(['open', 'closed']).optional(),
  labels: z.array(z.object({
    name: z.string(),
    color: z.string(),
  })).optional(),
  assigneeId: z.number().optional().nullable(),
});

// GET /api/repos/[owner]/[repo]/issues/[id] - 获取 Issue 详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ owner: string; repo: string; id: string }> }
) {
  try {
    const { id } = await params;
    const issueId = parseInt(id);

    const issue = await db.query.issues.findFirst({
      where: eq(issues.id, issueId),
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

    if (!issue) {
      return NextResponse.json(
        { error: 'Issue 不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      issue,
    });
  } catch (error) {
    console.error('获取 Issue 详情失败:', error);
    return NextResponse.json(
      { error: '获取 Issue 详情失败' },
      { status: 500 }
    );
  }
}

// PATCH /api/repos/[owner]/[repo]/issues/[id] - 更新 Issue
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ owner: string; repo: string; id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const issueId = parseInt(id);

    const issue = await db.query.issues.findFirst({
      where: eq(issues.id, issueId),
    });

    if (!issue) {
      return NextResponse.json(
        { error: 'Issue 不存在' },
        { status: 404 }
      );
    }

    // 检查权限
    const repository = await db.query.repositories.findFirst({
      where: eq(repositories.id, issue.repositoryId),
    });

    if (!repository || (repository.ownerId !== user.id && issue.authorId !== user.id && !user.isAdmin)) {
      return NextResponse.json(
        { error: '无权更新该 Issue' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data = updateIssueSchema.parse(body);

    // 准备更新数据
    const updateData: any = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.body !== undefined) updateData.body = data.body;
    if (data.state !== undefined) {
      updateData.state = data.state;
      if (data.state === 'closed') {
        updateData.closedAt = new Date();
        updateData.closedById = user.id;
      } else {
        updateData.closedAt = null;
        updateData.closedById = null;
      }
    }
    if (data.labels !== undefined) updateData.labels = data.labels;
    if (data.assigneeId !== undefined) updateData.assigneeId = data.assigneeId;
    updateData.updatedAt = new Date();

    // 更新 Issue
    await db
      .update(issues)
      .set(updateData)
      .where(eq(issues.id, issueId));

    // 如果状态改变，更新仓库 Issues 数
    if (data.state && data.state !== issue.state) {
      const issuesCount = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(issues)
        .where(and(
          eq(issues.repositoryId, repository.id),
          eq(issues.state, 'open')
        ));

      await db
        .update(repositories)
        .set({ 
          issuesCount: issuesCount[0]?.count || 0,
          updatedAt: new Date(),
        })
        .where(eq(repositories.id, repository.id));
    }

    // 获取更新后的 Issue
    const updatedIssue = await db.query.issues.findFirst({
      where: eq(issues.id, issueId),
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
      issue: updatedIssue,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数错误', details: error.issues },
        { status: 400 }
      );
    }

    console.error('更新 Issue 失败:', error);
    return NextResponse.json(
      { error: '更新 Issue 失败' },
      { status: 500 }
    );
  }
}
