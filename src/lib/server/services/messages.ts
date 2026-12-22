import "server-only";

import { createHmac } from "node:crypto";

import { isValidObjectId } from "mongoose";

import type { MessageDTO } from "@/lib/admin-types";
import { type ContactInput } from "@/lib/validation/contact";

import { ApiError } from "../api";
import { connectToDatabase } from "../db";
import { type IMessage, MessageModel } from "../models";

/** Messages one visitor can send per hour. */
const HOURLY_LIMIT = 5;

const hashIp = (ip: string) =>
  createHmac("sha256", process.env.JWT_SECRET ?? "faisal-portfolio")
    .update(`contact:${ip}`)
    .digest("hex");

function toDTO(doc: IMessage & { _id: unknown }): MessageDTO {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    message: doc.message,
    read: doc.read,
    createdAt: doc.createdAt.toISOString(),
  };
}

/**
 * Store a message from the contact form. A filled honeypot is accepted
 * silently and dropped, so bots get no signal; past the hourly limit the
 * sender is asked to wait.
 */
export async function createMessage(input: ContactInput, ip: string) {
  if (input.website) return;
  await connectToDatabase();
  const ipHash = hashIp(ip);
  const recent = await MessageModel.countDocuments({ ipHash, createdAt: { $gt: new Date(Date.now() - 3_600_000) } });
  if (recent >= HOURLY_LIMIT) throw new ApiError(429, "Too many messages for now. Please try again in an hour.");
  await MessageModel.create({ name: input.name, email: input.email, message: input.message, ipHash });
}

export async function listMessages(): Promise<MessageDTO[]> {
  await connectToDatabase();
  const docs = await MessageModel.find().sort({ createdAt: -1 }).limit(500).lean();
  return docs.map(toDTO);
}

export async function setMessageRead(id: string, read: boolean): Promise<MessageDTO> {
  if (!isValidObjectId(id)) throw new ApiError(404, "Message not found.");
  await connectToDatabase();
  const doc = await MessageModel.findByIdAndUpdate(id, { read }, { new: true }).lean();
  if (!doc) throw new ApiError(404, "Message not found.");
  return toDTO(doc);
}

export async function deleteMessage(id: string) {
  if (!isValidObjectId(id)) throw new ApiError(404, "Message not found.");
  await connectToDatabase();
  const doc = await MessageModel.findByIdAndDelete(id);
  if (!doc) throw new ApiError(404, "Message not found.");
}
