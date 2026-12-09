import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getEventById, recordApprovalDecision } from '@/lib/db';
import type { ApprovalRole } from '@/lib/types';
import { canRoleReviewEvent, getNextStatusOnApprove } from '@/lib/workflow';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (user.role === 'CONVENER') {
    return NextResponse.json(
      { error: 'Event Convener cannot approve or reject events.' },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
  }

  const existing = await getEventById(eventId);
  if (!existing) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }

  if (!canRoleReviewEvent(existing, user.role)) {
    return NextResponse.json(
      {
        error: `This event is currently "${existing.status}" and is not awaiting ${user.role} review.`,
      },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      decision?: 'APPROVE' | 'REJECT';
      remark?: string;
    };

    const decision = body.decision;
    const remark = body.remark?.trim() ?? '';

    if (decision !== 'APPROVE' && decision !== 'REJECT') {
      return NextResponse.json(
        { error: 'Decision must be APPROVE or REJECT.' },
        { status: 400 }
      );
    }

    if (!remark) {
      return NextResponse.json(
        { error: 'Please enter a remark before submitting your approval or rejection.' },
        { status: 400 }
      );
    }

    const nextStatus =
      decision === 'APPROVE'
        ? getNextStatusOnApprove(existing, user.role as ApprovalRole)
        : 'REJECTED';

    if (!nextStatus) {
      return NextResponse.json(
        { error: 'Invalid state transition.' },
        { status: 400 }
      );
    }

    const updated = await recordApprovalDecision(eventId, user, decision, remark, nextStatus);
    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error('Decision error:', err);
    return NextResponse.json({ error: 'Failed to record decision.' }, { status: 500 });
  }
}
