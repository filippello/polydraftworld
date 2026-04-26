import crypto from 'crypto';
import { NextResponse } from 'next/server';

const NONCE_COOKIE = 'world_siwe_nonce';
const NONCE_TTL_SECONDS = 60 * 5;

export async function GET() {
  const nonce = crypto.randomBytes(16).toString('hex');

  const res = NextResponse.json({ nonce });
  res.cookies.set(NONCE_COOKIE, nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: NONCE_TTL_SECONDS,
    path: '/',
  });

  return res;
}
