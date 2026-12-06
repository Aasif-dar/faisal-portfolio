import mongoose from "mongoose";

import { mongoUri } from "./env";

/**
 * One MongoDB connection per server instance.
 *
 * Serverless functions are reused between requests, and `next dev` reloads
 * modules on every edit, so the connection (and the promise of one) is kept on
 * globalThis rather than in module scope. A failed attempt is forgotten so the
 * next request retries instead of reusing the rejection.
 */
type Cache = { connection: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const globalCache = globalThis as typeof globalThis & { __faisalMongoose?: Cache };
const cache: Cache = (globalCache.__faisalMongoose ??= { connection: null, promise: null });

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cache.connection && mongoose.connection.readyState === 1) return cache.connection;

  cache.promise ??= mongoose.connect(mongoUri(), {
    bufferCommands: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
    dbName: process.env.MONGODB_DB?.trim() || undefined,
  });

  try {
    cache.connection = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
  return cache.connection;
}

/** For scripts: close the connection so the process can exit. */
export async function disconnectFromDatabase() {
  await mongoose.disconnect();
  cache.connection = null;
  cache.promise = null;
}
