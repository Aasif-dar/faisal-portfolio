import "server-only";

import { accountSchema } from "@/lib/validation/auth";

import { ApiError } from "../api";
import { type AdminSession, hashPassword, startSession, verifyPassword } from "../auth";
import { connectToDatabase } from "../db";
import { AdminModel } from "../models";

/**
 * The signed-in admin's own account: name, email and password. Changing the
 * email or password needs the current password; a new password signs out
 * every other session (this one gets a fresh token).
 */
export async function updateAccount(admin: AdminSession, body: unknown): Promise<AdminSession> {
  const input = accountSchema.parse(body);
  await connectToDatabase();
  const doc = await AdminModel.findById(admin.id).select("+passwordHash");
  if (!doc || !doc.isActive) throw new ApiError(401, "Please sign in to continue.");

  const email = input.email.toLowerCase().trim();
  const changingEmail = email !== doc.email;
  const changingPassword = Boolean(input.newPassword);

  if (changingEmail || changingPassword) {
    if (!input.currentPassword || !(await verifyPassword(input.currentPassword, doc.passwordHash))) {
      throw new ApiError(422, "Please correct the highlighted fields.", { currentPassword: "Your current password is incorrect." });
    }
  }
  if (changingEmail && (await AdminModel.exists({ email, _id: { $ne: doc._id } }))) {
    throw new ApiError(422, "Please correct the highlighted fields.", { email: "Another admin uses this email." });
  }

  doc.name = input.name;
  doc.email = email;
  if (changingPassword) {
    doc.passwordHash = await hashPassword(input.newPassword!);
    doc.sessionVersion += 1;
  }
  await doc.save();
  if (changingPassword) await startSession({ id: String(doc._id), sessionVersion: doc.sessionVersion });

  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    lastLogin: doc.lastLogin ? doc.lastLogin.toISOString() : null,
  };
}
