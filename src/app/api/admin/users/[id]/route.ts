import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { deleteUser } from '@/lib/db';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (currentUser.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
  }

  const { id } = await context.params;
  const targetId = Number(id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 });
  }

  if (currentUser.id === targetId) {
    return NextResponse.json(
      { error: 'You cannot remove your own administrator account.' },
      { status: 400 }
    );
  }

  try {
    await deleteUser(targetId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to remove account.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
