import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getEventById, updateAndReapplyEvent } from '@/lib/db';
import type { ProformaData } from '@/lib/types';
import { canConvenerEditEvent } from '@/lib/workflow';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
  }

  const event = await getEventById(eventId);
  if (!event) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }

  return NextResponse.json({ event });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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

  if (user.role !== 'CONVENER') {
    return NextResponse.json(
      { error: 'Only the Event Convener can edit and reapply.' },
      { status: 403 }
    );
  }

  if (!canConvenerEditEvent(existing, user.role)) {
    return NextResponse.json(
      {
        error:
          'Editing is blocked once approved by HOS. Editing is only unlocked if an authority rejects the event.',
      },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      proforma?: ProformaData;
      resubmitRemark?: string;
    };
    const proforma = body.proforma;

    if (!proforma || !proforma.eventTitle?.trim() || !proforma.schoolDepartment?.trim()) {
      return NextResponse.json(
        { error: 'School/Department and Event Title are required.' },
        { status: 400 }
      );
    }

    const updated = await updateAndReapplyEvent(
      eventId,
      user,
      proforma,
      body.resubmitRemark
    );
    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error('Update event error:', err);
    return NextResponse.json({ error: 'Failed to update event.' }, { status: 500 });
  }
}
