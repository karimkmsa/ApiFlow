import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import type { Types } from 'mongoose';
import { dbConnect } from '@/lib/mongodb';
import { User } from '@/models/User';

const SALT_ROUNDS = 12;
// `as const` matters: @types/jsonwebtoken wants a literal like '7d', not string.
const TOKEN_TTL = '7d' as const;

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is missing. Add it to .env.local');
  return secret;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, jwtSecret(), { expiresIn: TOKEN_TTL });
}

export function readBearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header) return null;

  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;

  return token;
}

export type SessionUser = {
  _id: Types.ObjectId;
  name: string;
  email: string;
};

// The one helper every protected route uses.
export async function getUserFromRequest(
  request: Request
): Promise<SessionUser | null> {
  const token = readBearerToken(request);
  if (!token) return null;

  let subject = '';
  try {
    const payload = jwt.verify(token, jwtSecret());
    if (typeof payload !== 'string') subject = String(payload.sub ?? '');
  } catch {
    return null;
  }

  if (!mongoose.isValidObjectId(subject)) return null;

  await dbConnect();

  const user = await User.findById(subject).select('name email').lean();
  if (!user) return null;

  return { _id: user._id, name: user.name, email: user.email };
}