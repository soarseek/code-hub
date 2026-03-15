import { NextRequest, NextResponse } from 'next/server';
import { db, repositories, stars } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';

// POST /api/repositories/[id]/star - Star 仓库
export async function POST(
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

    // 检查是否已 Star
    const existingStar = await db.query.stars.findFirst({
      where: and(
        eq(stars.userId, user.id),
        eq(stars.repositoryId, repoId)
      ),
    });

    if (existingStar) {
      return NextResponse.json(
        { error: '已经 Star 过该仓库' },
        { status: 400 }
      );
    }

    // 添加 Star
    await db.insert(stars).values({
      userId: user.id,
      repositoryId: repoId,
    });

    // 更新仓库 Star 数
    await db
      .update(repositories)
      .set({ 
        starsCount: repository.starsCount + 1,
        updatedAt: new Date(),
      })
      .where(eq(repositories.id, repoId));

    return NextResponse.json({
      success: true,
      message: 'Star 成功',
      starsCount: repository.starsCount + 1,
    });
  } catch (error) {
    console.error('Star 仓库失败:', error);
    return NextResponse.json(
      { error: 'Star 仓库失败' },
      { status: 500 }
    );
  }
}

// DELETE /api/repositories/[id]/star - 取消 Star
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

    // 检查是否已 Star
    const existingStar = await db.query.stars.findFirst({
      where: and(
        eq(stars.userId, user.id),
        eq(stars.repositoryId, repoId)
      ),
    });

    if (!existingStar) {
      return NextResponse.json(
        { error: '未 Star 该仓库' },
        { status: 400 }
      );
    }

    // 删除 Star
    await db
      .delete(stars)
      .where(and(eq(stars.userId, user.id), eq(stars.repositoryId, repoId)));

    // 更新仓库 Star 数
    await db
      .update(repositories)
      .set({ 
        starsCount: Math.max(0, repository.starsCount - 1),
        updatedAt: new Date(),
      })
      .where(eq(repositories.id, repoId));

    return NextResponse.json({
      success: true,
      message: '已取消 Star',
      starsCount: Math.max(0, repository.starsCount - 1),
    });
  } catch (error) {
    console.error('取消 Star 失败:', error);
    return NextResponse.json(
      { error: '取消 Star 失败' },
      { status: 500 }
    );
  }
}
