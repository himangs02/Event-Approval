import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { listDemoUsers } from '@/lib/db';

export async function GET() {
  try {
    const user = await getCurrentUser();
    const accounts = listDemoUsers();
    return NextResponse.json({ user, accounts });
  } catch (err) {
    console.error('Auth me error:', err);
    return NextResponse.json({ user: null, accounts: [] }, { status: 500 });
  }
}
