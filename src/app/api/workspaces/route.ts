import { z } from 'zod';
import type { Types } from 'mongoose';
import { getUserFromRequest } from '@/lib/auth';
import { dbConnect } from '@/lib/mongodb';
import { Workspace } from '@/models/Workspace';
import { ApiRequest } from '@/models/ApiRequest';
import { fail, ok, readJson, unauthorized } from '@/lib/http';
import { toWorkspace } from '@/lib/serialize';

const CreateWorkspaceBody = z.object({
  name: z.string().trim().min(1, 'Workspace name is required.').max(80),
  description: z.string().trim().max(300).optional().default(''),
});

export async function GET(request: Request) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  await dbConnect();

  const [workspaces, counts] = await Promise.all([
    Workspace.find({ user: session._id }).sort({ updatedAt: -1 }).lean(),
    ApiRequest.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { user: session._id } },
      { $group: { _id: '$workspace', count: { $sum: 1 } } },
    ]),
  ]);

  const countByWorkspace = new Map(
    counts.map((row) => [row._id.toString(), row.count])
  );

  return ok({
    workspaces: workspaces.map((workspace) =>
      toWorkspace(workspace, countByWorkspace.get(workspace._id.toString()) ?? 0)
    ),
  });
}

export async function POST(request: Request) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  const parsed = CreateWorkspaceBody.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(
      400,
      'INVALID_BODY',
      parsed.error.issues[0]?.message ?? 'Invalid input.'
    );
  }

  await dbConnect();

  const workspace = await Workspace.create({
    user: session._id,
    name: parsed.data.name,
    description: parsed.data.description || 'Custom API workspace.',
  });

  return ok({ workspace: toWorkspace(workspace, 0) }, 201);
}