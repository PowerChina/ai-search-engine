import { NextRequest, NextResponse } from 'next/server';
import { search, seedData } from '@/lib/db';

// 确保 seed 数据初始化
seedData();

export async function POST(request: NextRequest) {
  const { query } = await request.json();
  if (!query || typeof query !== 'string') {
    return NextResponse.json({ error: '请提供搜索关键词' }, { status: 400 });
  }
  const result = search(query.trim());
  return NextResponse.json(result);
}
