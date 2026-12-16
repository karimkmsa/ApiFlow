import { getUserFromRequest } from '@/lib/auth';
import { ok, unauthorized } from '@/lib/http';

export async function GET(request: Request) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  return ok({
    user: {
      id: session._id.toString(),
      name: session.name,
      email: session.email,
    },
  });
}