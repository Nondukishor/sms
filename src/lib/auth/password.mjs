import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const cost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummyHash = "0".repeat(32) + ":" + "0".repeat(128);

/** @param {string} password */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64, cost);
  return salt + ":" + key.toString("hex");
}

/** @param {string} password @param {string | undefined} hash */
export async function verifyPassword(password, hash) {
  const [salt, value] = (hash ?? dummyHash).split(":");
  const key = await derive(password, salt, 64, cost);
  return timingSafeEqual(key, Buffer.from(value, "hex")) && hash !== undefined;
}
