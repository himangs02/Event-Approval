import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createEvent, listEvents } from '@/lib/db';
import type { ProformaData } from '@/lib/types';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const events = await listEvents();
  return NextResponse.json({ events });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (user.role !== 'CONVENER') {
    return NextResponse.json(
      { error: 'Only the Event Convener can submit a new Event Approval Proforma.' },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as { proforma?: ProformaData };
    const proforma = body.proforma;

    if (!proforma || !proforma.eventTitle?.trim() || !proforma.schoolDepartment?.trim()) {
      return NextResponse.json(
        { error: 'School/Department and Event Title are required.' },
        { status: 400 }
      );
    }

    const created = await createEvent(user, proforma);
    return NextResponse.json({ event: created }, { status: 201 });
  } catch (err) {
    console.error('Create event error:', err);
    return NextResponse.json({ error: 'Failed to create event.' }, { status: 500 });
  }
}
