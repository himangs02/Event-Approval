import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getSmtpSettings, saveSmtpSettings } from '@/lib/db';

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (currentUser.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
  }

  const cfg = await getSmtpSettings();
  return NextResponse.json({
    settings: {
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      user: cfg.user,
      fromEmail: cfg.fromEmail,
      hasPassword: Boolean(cfg.pass),
    },
  });
}

export async function PUT(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (currentUser.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      host?: string;
      port?: number;
      secure?: boolean;
      user?: string;
      pass?: string;
      fromEmail?: string;
    };

    const existing = await getSmtpSettings();
    const host = body.host?.trim() ?? '';
    const port = Number(body.port) || 587;
    const secure = Boolean(body.secure);
    const user = body.user?.trim() ?? '';
    const pass = body.pass && body.pass.length > 0 ? body.pass : existing.pass;
    const fromEmail = body.fromEmail?.trim() || user;

    if (!host || !user) {
      return NextResponse.json(
        { error: 'SMTP host and username are required.' },
        { status: 400 }
      );
    }

    await saveSmtpSettings({
      host,
      port,
      secure,
      user,
      pass,
      fromEmail,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Save SMTP error:', err);
    return NextResponse.json(
      { error: 'Failed to save SMTP settings.' },
      { status: 500 }
    );
  }
}
