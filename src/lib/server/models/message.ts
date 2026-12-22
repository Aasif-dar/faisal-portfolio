import { type Model, model, models, Schema } from "mongoose";

/**
 * A message sent from the public contact form. The sender's IP is kept only
 * as a hash, for the per-hour limit.
 */
export interface IMessage {
  name: string;
  email: string;
  message: string;
  ipHash: string;
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    ipHash: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

MessageSchema.index({ createdAt: -1 });
MessageSchema.index({ ipHash: 1, createdAt: -1 });

export const MessageModel =
  (models.Message as Model<IMessage> | undefined) ?? model<IMessage>("Message", MessageSchema);
