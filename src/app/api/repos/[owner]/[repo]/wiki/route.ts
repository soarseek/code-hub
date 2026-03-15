import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, wikiPages, repositories } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, desc, sql } from 'drizzle-orm';

// 创建 Wiki 页面的验证 schema
const createWikiSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().max(100000),
});

// GET /api/repos/[owner]/[repo]/wiki - 获取 Wiki 页面列表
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

    // 获取 Wiki 页面
    const wikiPagesList = await db.query.wikiPages.findMany({
      where: eq(wikiPages.repositoryId, repository.id),
      with: {
        author: {
          columns: {
            id: true,
            username: true,
            fullName: true,
            avatar: true,
          },
        },
      },
      orderBy: [desc(wikiPages.updatedAt)],
    });

    return NextResponse.json({
      success: true,
      wikiPages: wikiPagesList,
    });
  } catch (error) {
    console.error('获取 Wiki 页面列表失败:', error);
    return NextResponse.json(
      { error: '获取 Wiki 页面列表失败' },
      { status: 500 }
    );
  }
}

// POST /api/repos/[owner]/[repo]/wiki - 创建 Wiki 页面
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
    const data = createWikiSchema.parse(body);

    // 生成 slug
    const slug = data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    // 检查是否已存在
    const existingPage = await db.query.wikiPages.findFirst({
      where: (pages) => sql`${pages.repositoryId} = ${repository.id} AND ${pages.slug} = ${slug}`,
    });

    if (existingPage) {
      return NextResponse.json(
        { error: 'Wiki 页面标题已存在' },
        { status: 400 }
      );
    }

    // 创建 Wiki 页面
    const [newPage] = await db.insert(wikiPages).values({
      repositoryId: repository.id,
      title: data.title,
      slug,
      content: data.content,
      authorId: user.id,
    }).returning();

    // 获取完整的 Wiki 页面信息
    const fullPage = await db.query.wikiPages.findFirst({
      where: eq(wikiPages.id, newPage.id),
      with: {
        author: {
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
      wikiPage: fullPage,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数错误', details: error.issues },
        { status: 400 }
      );
    }

    console.error('创建 Wiki 页面失败:', error);
    return NextResponse.json(
      { error: '创建 Wiki 页面失败' },
      { status: 500 }
    );
  }
}
