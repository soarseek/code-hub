import { NextRequest, NextResponse } from 'next/server';
import { db, activities, users, repositories } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { eq, desc, and, sql } from 'drizzle-orm';

// 创建活动的验证 schema
const createActivitySchema = {
  type: ['push', 'star', 'fork', 'issue', 'pr', 'comment', 'wiki', 'create', 'delete'],
};

// GET /api/activities - 获取活动动态
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const repositoryId = searchParams.get('repositoryId');
    const type = searchParams.get('type');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const offset = (page - 1) * limit;

    // 构建查询条件
    const conditions = [];
    if (userId) {
      conditions.push(eq(activities.userId, parseInt(userId)));
    }
    if (repositoryId) {
      conditions.push(eq(activities.repositoryId, parseInt(repositoryId)));
    }
    if (type) {
      conditions.push(eq(activities.type, type));
    }

    // 执行查询
    const baseQuery = db
      .select({
        id: activities.id,
        type: activities.type,
        description: activities.description,
        metadata: activities.metadata,
        createdAt: activities.createdAt,
        user: {
          id: users.id,
          username: users.username,
          fullName: users.fullName,
          avatar: users.avatar,
        },
        repository: {
          id: repositories.id,
          name: repositories.name,
          visibility: repositories.visibility,
        },
      })
      .from(activities)
      .leftJoin(users, eq(activities.userId, users.id))
      .leftJoin(repositories, eq(activities.repositoryId, repositories.id))
      .orderBy(desc(activities.createdAt));

    let finalQuery = baseQuery;
    if (conditions.length > 0) {
      finalQuery = baseQuery.where(and(...conditions));
    }

    const activityList = await finalQuery.limit(limit).offset(offset);

    return NextResponse.json({
      success: true,
      activities: activityList,
      pagination: {
        page,
        limit,
        total: activityList.length,
      },
    });
  } catch (error) {
    console.error('获取活动动态失败:', error);
    return NextResponse.json(
      { error: '获取活动动态失败' },
      { status: 500 }
    );
  }
}

// POST /api/activities - 创建活动动态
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
    const { type, repositoryId, targetId, targetType, description, metadata } = body;

    // 验证类型
    if (!createActivitySchema.type.includes(type)) {
      return NextResponse.json(
        { error: '无效的活动类型' },
        { status: 400 }
      );
    }

    // 创建活动
    const [newActivity] = await db.insert(activities).values({
      userId: user.id,
      type,
      repositoryId: repositoryId || null,
      targetId: targetId || null,
      targetType: targetType || null,
      description: description || null,
      metadata: metadata || null,
    }).returning();

    return NextResponse.json({
      success: true,
      activity: newActivity,
    });
  } catch (error) {
    console.error('创建活动动态失败:', error);
    return NextResponse.json(
      { error: '创建活动动态失败' },
      { status: 500 }
    );
  }
}
