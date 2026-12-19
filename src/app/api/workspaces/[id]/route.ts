import { z } from 'zod';
import mongoose from 'mongoose';
import { getUserFromRequest } from '@/lib/auth';
import { dbConnect } from '@/lib/mongodb';
import { Workspace } from '@/models/Workspace';
import { ApiRequest } from '@/models/ApiRequest';
import { fail, notFound, ok, readJson, unauthorized } from '@/lib/http';
import { toWorkspace } from '@/lib/serialize';

type RouteParams = { params: Promise<{ id: string }> };

const UpdateWorkspaceBody = z
  .object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(300),
  })
  .partial();

export async function GET(request: Request, { params }: RouteParams) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return notFound('Workspace');

  await dbConnect();

  const workspace = await Workspace.findOne({
    _id: id,
    user: session._id,
  }).lean();

  if (!workspace) return notFound('Workspace');

  const requestCount = await ApiRequest.countDocuments({
    workspace: workspace._id,
    user: session._id,
  });

  return ok({ workspace: toWorkspace(workspace, requestCount) });
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return notFound('Workspace');

  const parsed = UpdateWorkspaceBody.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(
      400,
      'INVALID_BODY',
      parsed.error.issues[0]?.message ?? 'Invalid input.'
    );
  }

  await dbConnect();

  const workspace = await Workspace.findOneAndUpdate(
    // user is part of the filter: nobody can touch someone else's workspace.
    { _id: id, user: session._id },
    { $set: parsed.data },
    // mongoose 9: `new: true` is deprecated, use returnDocument.
    { returnDocument: 'after', runValidators: true }
  ).lean();

  if (!workspace) return notFound('Workspace');

  const requestCount = await ApiRequest.countDocuments({
    workspace: workspace._id,
    user: session._id,
  });

  return ok({ workspace: toWorkspace(workspace, requestCount) });
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return notFound('Workspace');

  await dbConnect();

  const deleted = await Workspace.findOneAndDelete({
    _id: id,
    user: session._id,
  });

  if (!deleted) return notFound('Workspace');

  // No orphans: the workspace's requests go with it.
  await ApiRequest.deleteMany({ workspace: deleted._id, user: session._id });

  return ok({ deleted: true });
}