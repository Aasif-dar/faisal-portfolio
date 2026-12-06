import "server-only";

import { v2 as cloudinary } from "cloudinary";

import type { UploadSignatureDTO } from "@/lib/admin-types";
import { type MediaFolderName, UPLOAD_RULES } from "@/lib/validation/media";

import { cloudinaryConfig } from "./env";
import { MEDIA_ROOT_FOLDER } from "./models/media";

/**
 * Cloudinary on the server: signing uploads, verifying what comes back and
 * deleting assets. The API secret is only ever used here; the browser gets a
 * short-lived signature for one folder and nothing else.
 */

function configure() {
  const config = cloudinaryConfig();
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
    upload_prefix: config.uploadPrefix,
  });
  return config;
}

export function folderPath(folder: MediaFolderName) {
  return `${MEDIA_ROOT_FOLDER}/${folder}`;
}

/** Parameters for one signed browser upload into a dashboard folder. Valid for about an hour. */
export function signUpload(folder: MediaFolderName): UploadSignatureDTO {
  const config = configure();
  const timestamp = Math.floor(Date.now() / 1000);
  const allowedFormats = UPLOAD_RULES.formats.join(",");
  const params = { timestamp, folder: folderPath(folder), allowed_formats: allowedFormats };
  const signature = cloudinary.utils.api_sign_request(params, config.apiSecret);
  return {
    uploadUrl: `${config.uploadPrefix}/v1_1/${config.cloudName}/image/upload`,
    apiKey: config.apiKey,
    timestamp,
    signature,
    folder: params.folder,
    allowedFormats,
    maxBytes: UPLOAD_RULES.maxBytes,
  };
}

/**
 * True when Cloudinary signed this upload response with our secret, so the
 * public ID and version really came from an upload to this account.
 */
export function verifyUploadResponse(publicId: string, version: number, signature: string) {
  configure();
  // Present in the SDK at runtime, missing from its type definitions.
  const utils = cloudinary.utils as typeof cloudinary.utils & {
    verify_api_response_signature(publicId: string, version: number, signature: string): boolean;
  };
  return utils.verify_api_response_signature(publicId, version, signature);
}

/** Delivery URL of an uploaded original, built on the server from verified values. */
export function deliveryUrl(publicId: string, version: number, format: string) {
  const config = configure();
  return `${config.deliveryPrefix}/${config.cloudName}/image/upload/v${version}/${publicId}.${format}`;
}

/** True when a URL points at this account's uploads. */
export function isOwnDeliveryUrl(url: string) {
  try {
    const config = configure();
    return url.startsWith(`${config.deliveryPrefix}/${config.cloudName}/image/upload/`);
  } catch {
    return false;
  }
}

/**
 * Delete an asset from Cloudinary with a signed call to the Upload API's
 * destroy endpoint. "not found" counts as done.
 */
export async function destroyAsset(publicId: string) {
  const config = configure();
  const params = { public_id: publicId, invalidate: "true", timestamp: Math.floor(Date.now() / 1000) };
  const signature = cloudinary.utils.api_sign_request(params, config.apiSecret);
  const body = new URLSearchParams({ ...params, timestamp: String(params.timestamp), api_key: config.apiKey, signature });

  const response = await fetch(`${config.uploadPrefix}/v1_1/${config.cloudName}/image/destroy`, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(15_000),
  });
  const result = (await response.json().catch(() => ({}))) as { result?: string; error?: { message?: string } };
  if (!response.ok || (result.result !== "ok" && result.result !== "not found")) {
    throw new Error(`Cloudinary could not delete ${publicId}: ${result.error?.message ?? result.result ?? response.status}`);
  }
}
