import { NextRequest, NextResponse } from 'next/server';
import { db, repositories, users } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';

// POST /api/repositories/[id]/fork - Fork 仓库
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

    // 不能 Fork 自己的仓库
    if (repository.ownerId === user.id) {
      return NextResponse.json(
        { error: '不能 Fork 自己的仓库' },
        { status: 400 }
      );
    }

    // 检查是否已经 Fork 过
    const existingFork = await db.query.repositories.findFirst({
      where: and(
        eq(repositories.ownerId, user.id),
        eq(repositories.forkedFromId, repoId)
      ),
    });

    if (existingFork) {
      return NextResponse.json(
        { error: '已经 Fork 过该仓库' },
        { status: 400 }
      );
    }

    // 创建 Fork
    const [forkedRepo] = await db.insert(repositories).values({
      ownerId: user.id,
      name: repository.name,
      description: repository.description,
      visibility: repository.visibility,
      language: repository.language,
      defaultBranch: repository.defaultBranch,
      license: repository.license,
      readme: repository.readme,
      forkedFromId: repository.id,
      homepage: repository.homepage,
    }).returning();

    // 更新原仓库的 Fork 数
    await db
      .update(repositories)
      .set({ 
        forksCount: repository.forksCount + 1,
        updatedAt: new Date(),
      })
      .where(eq(repositories.id, repoId));

    return NextResponse.json({
      success: true,
      repository: forkedRepo,
      message: 'Fork 成功',
    });
  } catch (error) {
    console.error('Fork 仓库失败:', error);
    return NextResponse.json(
      { error: 'Fork 仓库失败' },
      { status: 500 }
    );
  }
}
