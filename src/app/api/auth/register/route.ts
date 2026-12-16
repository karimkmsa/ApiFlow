import { z } from 'zod';
import { dbConnect } from '@/lib/mongodb';
import { User } from '@/models/User';
import { hashPassword, signToken } from '@/lib/auth';
import { fail, isDuplicateKeyError, ok, readJson } from '@/lib/http';
import { toUserProfile } from '@/lib/serialize';

const RegisterBody = z.object({
  name: z.string().trim().min(2, 'Name is too short.').max(80),
  email: z.email('Enter a valid email address.').max(254),
  // bcrypt silently ignores anything past 72 bytes, so cap it here.
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72),
});

export async function POST(request: Request) {
  const parsed = RegisterBody.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(
      400,
      'INVALID_BODY',
      parsed.error.issues[0]?.message ?? 'Invalid input.'
    );
  }

  const name = parsed.data.name;
  const email = parsed.data.email.trim().toLowerCase();

  await dbConnect();

  const existing = await User.exists({ email });
  if (existing) {
    return fail(409, 'EMAIL_TAKEN', 'This email is already registered.');
  }

  const passwordHash = await hashPassword(parsed.data.password);

  try {
    const user = await User.create({ name, email, passwordHash });
    return ok(
      { user: toUserProfile(user), token: signToken(user._id.toString()) },
      201
    );
  } catch (error) {
    // Two tabs registering the same email at once: the unique index wins.
    if (isDuplicateKeyError(error)) {
      return fail(409, 'EMAIL_TAKEN', 'This email is already registered.');
    }
    throw error;
  }
}