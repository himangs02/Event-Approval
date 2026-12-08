import nodemailer from 'nodemailer';
import { getSmtpSettings } from './db';

export async function sendOtpEmail(
  toEmail: string,
  recipientName: string,
  otp: string
): Promise<{ sent: boolean; error?: string }> {
  const cfg = await getSmtpSettings();

  if (!cfg.host || !cfg.user || !cfg.pass) {
    return {
      sent: false,
      error:
        'SMTP is not configured. Please configure SMTP settings in the Admin Portal (/admin) or set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env.local.',
    };
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });

  const fromAddress = cfg.fromEmail || cfg.user;

  await transporter.sendMail({
    from: `"Geeta University Event Portal" <${fromAddress}>`,
    to: toEmail,
    subject: 'Password Reset Verification Code — Geeta University',
    text: [
      `Hello ${recipientName},`,
      '',
      'We received a request to reset your password for the Geeta University Event Approval Portal.',
      '',
      `Your one-time verification code is: ${otp}`,
      '',
      'This code expires in 10 minutes. If you did not request this reset, you can safely ignore this email.',
    ].join('\n'),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #111111; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
        <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #787774; margin-bottom: 8px;">Geeta University • Event Approval Portal</div>
        <h2 style="font-size: 20px; font-weight: 600; margin: 0 0 16px 0; color: #111111;">Password reset code</h2>
        <p style="font-size: 14px; line-height: 1.6; color: #2f3437; margin: 0 0 24px 0;">
          Hello ${recipientName},<br/><br/>
          Use the verification code below to reset your portal password. This code is valid for 10 minutes.
        </p>
        <div style="background: #f7f6f3; border: 1px solid #eaeaea; border-radius: 6px; padding: 16px; text-align: center; margin-bottom: 24px;">
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 28px; font-weight: 600; letter-spacing: 0.2em; color: #111111;">${otp}</span>
        </div>
        <p style="font-size: 12px; line-height: 1.5; color: #787774; margin: 0;">
          If you did not request a password reset, please disregard this message.
        </p>
      </div>
    `,
  });

  return { sent: true };
}
