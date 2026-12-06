import { type Model, model, models, Schema } from "mongoose";

/**
 * Failed sign-in counters for rate limiting. Stored in MongoDB rather than in
 * memory so the limit holds across serverless instances. The key is a hash,
 * so no email address or IP is stored. Documents expire on their own.
 */
export interface ILoginAttempt {
  key: string;
  count: number;
  /** Requests are refused until this time. */
  lockedUntil?: Date | null;
  /** TTL: the document is removed after this time. */
  expiresAt: Date;
}

const LoginAttemptSchema = new Schema<ILoginAttempt>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  lockedUntil: { type: Date, default: null },
  expiresAt: { type: Date, required: true },
});

LoginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const LoginAttemptModel =
  (models.LoginAttempt as Model<ILoginAttempt> | undefined) ??
  model<ILoginAttempt>("LoginAttempt", LoginAttemptSchema);
