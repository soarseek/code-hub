import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, users } from '@/lib/db';
import { hashPassword, isUsernameExists, isEmailExists, setAuthCookie, generateToken } from '@/lib/auth';

const registerSchema = z.object({
  username: z.string().min(3).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  fullName: z.string().max(255).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = registerSchema.parse(body);

    // 检查用户名是否已存在
    if (await isUsernameExists(data.username)) {
      return NextResponse.json(
        { error: '用户名已被使用' },
        { status: 400 }
      );
    }

    // 检查邮箱是否已存在
    if (await isEmailExists(data.email)) {
      return NextResponse.json(
        { error: '邮箱已被注册' },
        { status: 400 }
      );
    }

    // 哈希密码
    const hashedPassword = await hashPassword(data.password);

    // 创建用户
    const [newUser] = await db.insert(users).values({
      username: data.username,
      email: data.email,
      password: hashedPassword,
      fullName: data.fullName || null,
    }).returning();

    // 生成 token 并设置 cookie
    const token = await generateToken({
      userId: newUser.id,
      email: newUser.email,
      username: newUser.username,
    });
    await setAuthCookie(token);

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        fullName: newUser.fullName,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数错误', details: error.issues },
        { status: 400 }
      );
    }

    console.error('注册失败:', error);
    return NextResponse.json(
      { error: '注册失败，请稍后重试' },
      { status: 500 }
    );
  }
}
