/**
 * Server configuration, read from environment variables at call time.
 *
 * Nothing here is imported by client code: secrets never reach the browser.
 * The public site still builds and runs without a database (it falls back to
 * the static content in src/content), so these are checked when used rather
 * than at startup.
 */

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

/** True once MONGODB_URI is set: the public site then reads MongoDB. */
export function databaseConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export function mongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new ConfigError("MONGODB_URI is not set.");
  return uri;
}

/** Key for signing admin sessions. At least 32 characters. */
export function sessionSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new ConfigError("JWT_SECRET must be set to a random string of at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export type CloudinaryConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  /** API host. Only overridden to test against a local mock. */
  uploadPrefix: string;
  /** Delivery host. Only overridden to test against a local mock. */
  deliveryPrefix: string;
};

export function cloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim(),
  );
}

export function cloudinaryConfig(): CloudinaryConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new ConfigError("Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.");
  }
  return {
    cloudName,
    apiKey,
    apiSecret,
    uploadPrefix: (process.env.CLOUDINARY_UPLOAD_PREFIX?.trim() || "https://api.cloudinary.com").replace(/\/$/, ""),
    deliveryPrefix: (process.env.CLOUDINARY_DELIVERY_PREFIX?.trim() || "https://res.cloudinary.com").replace(/\/$/, ""),
  };
}

export const isProduction = process.env.NODE_ENV === "production";
