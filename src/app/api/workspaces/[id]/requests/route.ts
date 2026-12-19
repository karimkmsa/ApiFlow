import { z } from 'zod';
import mongoose from 'mongoose';
import { getUserFromRequest } from '@/lib/auth';
import { dbConnect } from '@/lib/mongodb';
import { Workspace } from '@/models/Workspace';
import { ApiRequest, HTTP_METHODS } from '@/models/ApiRequest';
import { fail, notFound, ok, readJson, unauthorized } from '@/lib/http';
import { toApiRequestItem } from '@/lib/serialize';

type RouteParams = { params: Promise<{ id: string }> };

const KeyValueBody = z.object({
  id: z.string().max(64).optional(),
  key: z.string().max(200).default(''),
  value: z.string().max(4000).default(''),
  enabled: z.boolean().default(true),
});

const RequestBody = z.object({
  name: z.string().trim().min(1, 'Request name is required.').max(120),
  method: z.enum(HTTP_METHODS),
  url: z.string().trim().max(2000).default(''),
  params: z.array(KeyValueBody).max(100).default([]),
  headers: z.array(KeyValueBody).max(100).default([]),
  body: z.string().max(200_000).default(''),
});

export async function GET(request: Request, { params }: RouteParams) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return notFound('Workspace');

  await dbConnect();

  const workspace = await Workspace.exists({ _id: id, user: session._id });
  if (!workspace) return notFound('Workspace');

  const requests = await ApiRequest.find({ workspace: id, user: session._id })
    .sort({ updatedAt: -1 })
    .lean();

  return ok({ requests: requests.map(toApiRequestItem) });
}

export async function POST(request: Request, { params }: RouteParams) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return notFound('Workspace');

  const parsed = RequestBody.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(
      400,
      'INVALID_BODY',
      parsed.error.issues[0]?.message ?? 'Invalid input.'
    );
  }

  await dbConnect();

  // Check ownership before writing into the workspace.
  const workspace = await Workspace.exists({ _id: id, user: session._id });
  if (!workspace) return notFound('Workspace');

  const created = await ApiRequest.create({
    user: session._id,
    workspace: id,
    ...parsed.data,
  });

  await Workspace.updateOne(
    { _id: id, user: session._id },
    { $set: { updatedAt: new Date() } }
  );

  return ok({ request: toApiRequestItem(created) }, 201);
}