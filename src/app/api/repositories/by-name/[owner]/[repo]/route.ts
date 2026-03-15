import { NextRequest, NextResponse } from 'next/server';
import { db, repositories, users, stars } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';

// GET /api/repositories/by-name/[owner]/[repo] - 根据所有者和仓库名获取仓库详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ owner: string; repo: string }> }
) {
  try {
    const { owner, repo } = await params;

    // 获取用户
    const user = await db.query.users.findFirst({
      where: eq(users.username, owner),
    });

    if (!user) {
      return NextResponse.json(
        { error: '用户不存在' },
        { status: 404 }
      );
    }

    // 获取仓库
    const repository = await db.query.repositories.findFirst({
      where: (repos) => 
        and(eq(repos.ownerId, user.id), eq(repos.name, repo)),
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
      const currentUser = await getCurrentUser();
      if (!currentUser || (repository.ownerId !== currentUser.id && !currentUser.isAdmin)) {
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
            eq(stars.repositoryId, repository.id)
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
