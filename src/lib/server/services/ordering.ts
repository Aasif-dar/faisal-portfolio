import "server-only";

import type { Model } from "mongoose";

import { ApiError } from "../api";
import { connectToDatabase } from "../db";

/**
 * Apply a display order. The ids given come first, in that order; every other
 * document follows in its current order. Positions are rewritten as 1..n, so
 * a partial order never leaves two documents sharing a position.
 */
export async function applyDisplayOrder<T extends { displayOrder: number }>(model: Model<T>, order: string[], missingMessage: string) {
  await connectToDatabase();
  const requested = [...new Set(order)];
  const current = (await model.find().sort({ displayOrder: 1, _id: 1 }).select("_id").lean()).map((doc) => String(doc._id));

  const known = new Set(current);
  if (requested.some((id) => !known.has(id))) throw new ApiError(422, missingMessage);

  const chosen = new Set(requested);
  const full = [...requested, ...current.filter((id) => !chosen.has(id))];
  await model.bulkWrite(
    full.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { displayOrder: i + 1 } } } })) as Parameters<
      Model<T>["bulkWrite"]
    >[0],
  );
}
