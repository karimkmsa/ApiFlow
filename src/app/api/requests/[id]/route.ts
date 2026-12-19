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

const UpdateRequestBody = z
  .object({
    name: z.string().trim().min(1).max(120),
    method: z.enum(HTTP_METHODS),
    url: z.string().trim().max(2000),
    params: z.array(KeyValueBody).max(100),
    headers: z.array(KeyValueBody).max(100),
    body: z.string().max(200_000),
  })
  .partial();

export async function PATCH(request: Request, { params }: RouteParams) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return notFound('Request');

  const parsed = UpdateRequestBody.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(
      400,
      'INVALID_BODY',
      parsed.error.issues[0]?.message ?? 'Invalid input.'
    );
  }

  await dbConnect();

  const updated = await ApiRequest.findOneAndUpdate(
    { _id: id, user: session._id },
    { $set: parsed.data },
    { returnDocument: 'after', runValidators: true }
  ).lean();

  if (!updated) return notFound('Request');

  await Workspace.updateOne(
    { _id: updated.workspace, user: session._id },
    { $currentDate: { updatedAt: true } }
  );

  return ok({ request: toApiRequestItem(updated) });
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const session = await getUserFromRequest(request);
  if (!session) return unauthorized();

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return notFound('Request');

  await dbConnect();

  const deleted = await ApiRequest.findOneAndDelete({
    _id: id,
    user: session._id,
  });

  if (!deleted) return notFound('Request');

  await Workspace.updateOne(
    { _id: deleted.workspace, user: session._id },
    { $currentDate: { updatedAt: true } }
  );

  return ok({ deleted: true });
}