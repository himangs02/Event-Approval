import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getUserByEmail,
  updateUserPasswordByEmail,
  verifyAndConsumeOtp,
} from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      otp?: string;
      newPassword?: string;
    };

    const email = body.email?.trim().toLowerCase();
    const otp = body.otp?.trim();
    const newPassword = body.newPassword ?? '';

    if (!email || !otp || !newPassword) {
      return NextResponse.json(
        { error: 'Email, verification code, and new password are required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid verification code or email.' },
        { status: 400 }
      );
    }

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const result = await verifyAndConsumeOtp(email, otpHash);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'Invalid verification code.' },
        { status: 400 }
      );
    }

    await updateUserPasswordByEmail(email, newPassword);
    return NextResponse.json({
      ok: true,
      message: 'Password has been reset. You can now sign in.',
    });
  } catch (err) {
    console.error('Reset password error:', err);
    return NextResponse.json(
      { error: 'Failed to reset password.' },
      { status: 500 }
    );
  }
}
