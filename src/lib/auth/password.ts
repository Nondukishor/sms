import {
  randomBytes,
  scrypt,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";

const cost: ScryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, cost, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}

const dummyHash = "0".repeat(32) + ":" + "0".repeat(128);

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt);
  return salt + ":" + key.toString("hex");
}

export async function verifyPassword(
  password: string,
  hash: string | undefined,
): Promise<boolean> {
  const [salt, value] = (hash ?? dummyHash).split(":");
  const key = await derive(password, salt);
  return timingSafeEqual(key, Buffer.from(value, "hex")) && hash !== undefined;
}
