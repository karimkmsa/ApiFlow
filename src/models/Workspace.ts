import { Schema, model, models, Types, type Model } from 'mongoose';

export interface WorkspaceAttrs {
  user: Types.ObjectId;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const WorkspaceSchema = new Schema<WorkspaceAttrs>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

WorkspaceSchema.index({ user: 1, updatedAt: -1 });

export const Workspace: Model<WorkspaceAttrs> =
  (models.Workspace as Model<WorkspaceAttrs>) ??
  model<WorkspaceAttrs>('Workspace', WorkspaceSchema);