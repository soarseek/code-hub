import { NextRequest, NextResponse } from 'next/server';
import { db, repositories, users, stars } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';

// GET /api/repositories/[id] - 获取仓库详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const repoId = parseInt(id);

    const repository = await db.query.repositories.findFirst({
      where: eq(repositories.id, repoId),
      with: {
        owner: {
          columns: {
            id: true,
            username: true,
            fullName: true,
            avatar: true,
          },
        },
      },
    });

    if (!repository) {
      return NextResponse.json(
        { error: '仓库不存在' },
        { status: 404 }
      );
    }

    // 检查权限（私有仓库）
    if (repository.visibility === 'private') {
      const user = await getCurrentUser();
      if (!user || (repository.ownerId !== user.id && !user.isAdmin)) {
        return NextResponse.json(
          { error: '无权访问该仓库' },
          { status: 403 }
        );
      }
    }

    // 检查当前用户是否已 Star
    const currentUser = await getCurrentUser();
    const isStarred = currentUser
      ? await db.query.stars.findFirst({
          where: and(
            eq(stars.userId, currentUser.id),
            eq(stars.repositoryId, repoId)
          ),
        })
      : null;

    return NextResponse.json({
      success: true,
      repository: {
        ...repository,
        isStarred: !!isStarred,
      },
    });
  } catch (error) {
    console.error('获取仓库详情失败:', error);
    return NextResponse.json(
      { error: '获取仓库详情失败' },
      { status: 500 }
    );
  }
}

// DELETE /api/repositories/[id] - 删除仓库
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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
    const repoId = parseInt(id);

    const repository = await db.query.repositories.findFirst({
      where: eq(repositories.id, repoId),
    });

    if (!repository) {
      return NextResponse.json(
        { error: '仓库不存在' },
        { status: 404 }
      );
    }

    // 检查权限
    if (repository.ownerId !== user.id && !user.isAdmin) {
      return NextResponse.json(
        { error: '无权删除该仓库' },
        { status: 403 }
      );
    }

    // 删除仓库
    await db.delete(repositories).where(eq(repositories.id, repoId));

    return NextResponse.json({
      success: true,
      message: '仓库已删除',
    });
  } catch (error) {
    console.error('删除仓库失败:', error);
    return NextResponse.json(
      { error: '删除仓库失败' },
      { status: 500 }
    );
  }
}
