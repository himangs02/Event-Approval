import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createUser, listUsers } from '@/lib/db';
import type { Role } from '@/lib/types';
import { ALL_ROLES } from '@/lib/workflow';

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (currentUser.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
  }

  return NextResponse.json({ users: await listUsers() });
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (currentUser.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      role?: Role;
      designation?: string;
      department?: string;
      password?: string;
    };

    const name = body.name?.trim() || '';
    const email = body.email?.trim() || '';
    const role = body.role;
    const designation = body.designation?.trim() || '';
    const department = body.department?.trim() || '';
    const password = body.password ?? '';

    if (!name || !email || !role || !designation || !department || !password) {
      return NextResponse.json(
        { error: 'All fields including initial password are required.' },
        { status: 400 }
      );
    }

    if (!ALL_ROLES.includes(role)) {
      return NextResponse.json({ error: 'Invalid role selected.' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const user = await createUser({
      name,
      email,
      role,
      designation,
      department,
      password,
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create account.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
