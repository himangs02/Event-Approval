import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { createPasswordResetOtp, getUserByEmail } from '@/lib/db';
import { sendOtpEmail } from '@/lib/mailer';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = body.email?.trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { error: 'Please enter your university email address.' },
        { status: 400 }
      );
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({
        ok: true,
        message: 'If an account exists for this email, a verification code has been sent.',
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await createPasswordResetOtp(user.email, otpHash, expiresAt);

    const mailResult = await sendOtpEmail(user.email, user.name, otp);
    if (!mailResult.sent) {
      return NextResponse.json(
        { error: mailResult.error || 'Failed to send OTP email via SMTP.' },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: 'A 6-digit verification code has been sent to your email.',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return NextResponse.json(
      { error: 'Unable to send verification code. Check SMTP configuration.' },
      { status: 500 }
    );
  }
}
