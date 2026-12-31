import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { getAuthStore } from '../server/db.ts';

export type LoginLogStatus = 'OTP_SENT' | 'LOGIN_SUCCESS' | 'OTP_FAILED' | 'OTP_EXPIRED';

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

export interface LoginLogRow {
  id: number;
  email: string;
  status: LoginLogStatus;
  ip_address: string;
  user_agent: string;
  created_at: string;
}

interface OtpCodeRow {
  id: number;
  email: string;
  otp_hash: string;
  expires_at: string;
  used: number;
  created_at: string;
}

export interface SendOtpResult {
  success: boolean;
  status: 'OTP_SENT';
  expiresAt: string;
}

export interface VerifyOtpResult {
  valid: boolean;
  status: 'LOGIN_SUCCESS' | 'OTP_FAILED' | 'OTP_EXPIRED';
  error?: string;
}

const OTP_EXPIRY_MS = 5 * 60 * 1000;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

function hashesMatch(expectedHex: string, actualHex: string): boolean {
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = Buffer.from(actualHex, 'hex');
  if (expectedBuf.length === 0 || expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function createGmailTransporter() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();

  if (!user || !pass) {
    throw new Error(
      'Gmail SMTP is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in your environment variables.'
    );
  }

  return {
    user,
    transporter: nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user,
        pass,
      },
    }),
  };
}

function buildOtpEmailContent(otp: string): { subject: string; text: string; html: string } {
  const subject = 'Your AI Collaboration Platform Sign-In Code';
  const text = [
    'AI Collaboration Platform - One-Time Verification Code',
    '',
    `Your 6-digit verification code is: ${otp}`,
    '',
    'This code expires in 5 minutes and can only be used once.',
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="padding:24px 28px;border-bottom:1px solid #e2e8f0;">
          <h1 style="margin:0;font-size:18px;font-weight:700;color:#0f172a;">AI Collaboration Platform</h1>
          <p style="margin:6px 0 0;font-size:13px;color:#475569;">One-Time Sign-In Verification Code</p>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#334155;">
            Use the verification code below to complete your sign-in:
          </p>
          <div style="margin:0 0 20px;padding:16px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;color:#0f172a;">
            ${otp}
          </div>
          <p style="margin:0;font-size:13px;line-height:1.5;color:#64748b;">
            This code expires in <strong>5 minutes</strong> and can only be used once. If you did not request this sign-in, you can safely ignore this email.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export async function logLoginEvent(
  email: string,
  status: LoginLogStatus,
  meta: RequestMeta = {}
): Promise<void> {
  const store = await getAuthStore();
  const normalized = normalizeEmail(email);
  const ipAddress = String(meta.ipAddress || 'unknown').slice(0, 255);
  const userAgent = String(meta.userAgent || 'unknown').slice(0, 512);
  const createdAt = new Date().toISOString();

  await store.execute(
    `INSERT INTO login_logs (email, status, ip_address, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [normalized, status, ipAddress, userAgent, createdAt]
  );
}

export async function requestOtp(
  email: string,
  meta: RequestMeta = {}
): Promise<SendOtpResult> {
  const normalized = normalizeEmail(email);
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error('A valid email address is required.');
  }

  const { user, transporter } = createGmailTransporter();
  const otp = generateOtpCode();
  const otpHash = hashOtpCode(otp);
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + OTP_EXPIRY_MS).toISOString();
  const { subject, text, html } = buildOtpEmailContent(otp);

  await transporter.sendMail({
    from: `"AI Collaboration Platform" <${user}>`,
    to: normalized,
    subject,
    text,
    html,
  });

  const store = await getAuthStore();
  await store.execute(`UPDATE otp_codes SET used = 1 WHERE email = ? AND used = 0`, [normalized]);
  await store.execute(
    `INSERT INTO otp_codes (email, otp_hash, expires_at, used, created_at)
     VALUES (?, ?, ?, 0, ?)`,
    [normalized, otpHash, expiresAt, createdAt]
  );

  await logLoginEvent(normalized, 'OTP_SENT', meta);

  return {
    success: true,
    status: 'OTP_SENT',
    expiresAt,
  };
}

export async function verifyOtp(
  email: string,
  otp: string,
  meta: RequestMeta = {}
): Promise<VerifyOtpResult> {
  const normalized = normalizeEmail(email);
  const submittedOtp = String(otp || '').trim();
  const store = await getAuthStore();

  if (!normalized || !/^\d{6}$/.test(submittedOtp)) {
    await logLoginEvent(normalized || 'unknown', 'OTP_FAILED', meta);
    return {
      valid: false,
      status: 'OTP_FAILED',
      error: 'Invalid OTP. Please enter the 6-digit code sent to your Gmail.',
    };
  }

  const row = await store.queryOne<OtpCodeRow>(
    `SELECT id, email, otp_hash, expires_at, used, created_at
     FROM otp_codes
     WHERE email = ? AND used = 0
     ORDER BY id DESC
     LIMIT 1`,
    [normalized]
  );

  if (!row) {
    await logLoginEvent(normalized, 'OTP_FAILED', meta);
    return {
      valid: false,
      status: 'OTP_FAILED',
      error: 'Invalid OTP. Please request a new code.',
    };
  }

  if (Date.now() > new Date(row.expires_at).getTime()) {
    await store.execute(`UPDATE otp_codes SET used = 1 WHERE id = ?`, [Number(row.id)]);
    await logLoginEvent(normalized, 'OTP_EXPIRED', meta);
    return {
      valid: false,
      status: 'OTP_EXPIRED',
      error: 'OTP expired. Please request a new code.',
    };
  }

  const submittedHash = hashOtpCode(submittedOtp);
  if (!hashesMatch(row.otp_hash, submittedHash)) {
    await logLoginEvent(normalized, 'OTP_FAILED', meta);
    return {
      valid: false,
      status: 'OTP_FAILED',
      error: 'Invalid OTP. Please check your Gmail and try again.',
    };
  }

  await store.execute(`UPDATE otp_codes SET used = 1 WHERE id = ?`, [Number(row.id)]);
  await logLoginEvent(normalized, 'LOGIN_SUCCESS', meta);

  return {
    valid: true,
    status: 'LOGIN_SUCCESS',
  };
}

export async function getRecentLoginLogs(limit: number = 100): Promise<LoginLogRow[]> {
  const store = await getAuthStore();
  const safeLimit = Math.max(1, Math.min(Math.floor(limit), 100));
  return store.queryAll<LoginLogRow>(
    `SELECT id, email, status, ip_address, user_agent, created_at
     FROM login_logs
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
    [safeLimit]
  );
}
