import { Schema, model, models, Types, type Model } from 'mongoose';

export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

export interface KeyValueAttrs {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface ApiRequestAttrs {
  user: Types.ObjectId;
  workspace: Types.ObjectId;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueAttrs[];
  headers: KeyValueAttrs[];
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

const KeyValueSchema = new Schema<KeyValueAttrs>(
  {
    // The UI already generates this id (kv-<timestamp>-<random>); keep it.
    id: { type: String, default: () => new Types.ObjectId().toString() },
    key: { type: String, default: '', trim: true },
    value: { type: String, default: '' },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const ApiRequestSchema = new Schema<ApiRequestAttrs>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    method: { type: String, enum: HTTP_METHODS, required: true, default: 'GET' },
    url: { type: String, default: '', trim: true, maxlength: 2000 },
    params: { type: [KeyValueSchema], default: [] },
    headers: { type: [KeyValueSchema], default: [] },
    body: { type: String, default: '' },
  },
  { timestamps: true }
);

ApiRequestSchema.index({ user: 1, workspace: 1, updatedAt: -1 });

export const ApiRequest: Model<ApiRequestAttrs> =
  (models.ApiRequest as Model<ApiRequestAttrs>) ??
  model<ApiRequestAttrs>('ApiRequest', ApiRequestSchema);