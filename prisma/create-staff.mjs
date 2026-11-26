import "dotenv/config";
import pg from "pg";
import { hashPassword } from "../src/lib/auth/password.mjs";
import { emailSchema, newPasswordSchema } from "../src/lib/auth/validation.mjs";

const email = emailSchema.safeParse(process.argv[2]).data;
const role = process.argv[3] ?? "STAFF";
const connectionString = process.env.DATABASE_URL;
if (
  !email ||
  !connectionString ||
  process.stdin.isTTY ||
  !["STAFF", "ADMIN"].includes(role)
) {
  console.error(
    "Supply a valid email, an optional STAFF or ADMIN role, DATABASE_URL, and a password on standard input.",
  );
  process.exit(1);
}

let input = "";
process.stdin.setEncoding("utf8");
for await (const chunk of process.stdin) {
  input += chunk;
  if (input.length > 130) break;
}
const password = input.replace(/\r?\n$/, "");
const result = newPasswordSchema.safeParse(password);
if (!result.success) {
  console.error(result.error.issues[0].message);
  process.exit(1);
}

const db = new pg.Client({ connectionString });
await db.connect();
try {
  const result = await db.query(
    `INSERT INTO "Account" (email, "passwordHash", role, "approvedAt")
     VALUES ($1, $2, $3::"AccountRole", CURRENT_TIMESTAMP) ON CONFLICT (email) DO NOTHING`,
    [email, await hashPassword(password), role],
  );
  if (result.rowCount === 0) {
    console.error("An account with that email already exists.");
    process.exitCode = 1;
  } else {
    console.log(
      role === "ADMIN"
        ? "Registry Administrator account created."
        : "Staff account created.",
    );
  }
} finally {
  await db.end();
}
