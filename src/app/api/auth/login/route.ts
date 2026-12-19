import { z } from 'zod';
import { dbConnect } from '@/lib/mongodb';
import { User } from '@/models/User';
import { signToken, verifyPassword } from '@/lib/auth';
import { fail, ok, readJson } from '@/lib/http';
import { toUserProfile } from '@/lib/serialize';

const LoginBody = z.object({
  email: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(72),
});

export async function POST(request: Request) {
  const parsed = LoginBody.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(400, 'INVALID_BODY', 'Email and password are required.');
  }

  const email = parsed.data.email.toLowerCase();

  await dbConnect();

  // passwordHash is select: false on the schema, so ask for it explicitly.
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    return fail(401, 'INVALID_CREDENTIALS', 'Email or password is wrong.');
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return fail(401, 'INVALID_CREDENTIALS', 'Email or password is wrong.');
  }

  return ok({
    user: toUserProfile(user),
    token: signToken(user._id.toString()),
  });
}