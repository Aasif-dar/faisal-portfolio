/**
 * Create the first dashboard administrator from environment variables.
 *
 *   ADMIN_EMAIL=… ADMIN_PASSWORD=… [ADMIN_NAME=…] npm run seed:admin
 *
 * Values are read from .env.local (or the environment). Nothing is
 * hard-coded and the password is never printed. Running it again leaves an
 * existing admin untouched unless --reset-password is passed, which sets the
 * password from ADMIN_PASSWORD and signs out every existing session.
 */
import { loadEnvConfig } from "@next/env";
import bcrypt from "bcryptjs";

import { connectToDatabase, disconnectFromDatabase } from "../src/lib/server/db";
import { AdminModel } from "../src/lib/server/models/admin";

const PASSWORD_MIN = 12;

async function main() {
  loadEnvConfig(process.cwd());
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  const name = process.env.ADMIN_NAME?.trim() || "Admin";
  const resetPassword = process.argv.includes("--reset-password");

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set ADMIN_EMAIL to the administrator's email address.");
  }
  if (password.length < PASSWORD_MIN) {
    throw new Error(`Set ADMIN_PASSWORD to at least ${PASSWORD_MIN} characters.`);
  }

  await connectToDatabase();
  await AdminModel.syncIndexes();

  const existing = await AdminModel.findOne({ email });
  if (existing && !resetPassword) {
    console.log(`An admin with ${email} already exists. Nothing changed (pass --reset-password to set a new password).`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.isActive = true;
    existing.sessionVersion += 1;
    await existing.save();
    console.log(`Password reset for ${email}. Existing sessions were signed out.`);
    return;
  }

  await AdminModel.create({ name, email, passwordHash, role: "owner", isActive: true });
  console.log(`Admin ${email} created. Sign in at /admin/login.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => disconnectFromDatabase());
