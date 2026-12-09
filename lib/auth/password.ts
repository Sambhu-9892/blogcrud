import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";

function scrypt(
  password: string | Buffer,
  salt: string | Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_BYTES = 16;
const MAX_MEMORY = 64 * 1024 * 1024;
const PREFIX = "scrypt";

const DUMMY_SALT = "2f1d3a7f9b4c8e6d1a0b3c5e7f9d2a4c";
const DUMMY_HASH =
  "scrypt$32768$8$1$2f1d3a7f9b4c8e6d1a0b3c5e7f9d2a4c$6a1d35e31d2d394a4e6b66470149612a7ac55de3b3f1e939ef1f3e39d23bd98da511b4a5c0ef6a6f5c8c0b0d1f2f6a540cb1a8b20a7a037f1e9c5f0d4c7d9b";

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derived = await scrypt(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAX_MEMORY,
  });

  return [
    PREFIX,
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("hex"),
    derived.toString("hex"),
  ].join("$");
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const [prefix, nRaw, rRaw, pRaw, saltHex, hashHex] = storedHash.split("$");
    if (prefix !== PREFIX || !nRaw || !rRaw || !pRaw || !saltHex || !hashHex) {
      return false;
    }

    const n = Number.parseInt(nRaw, 10);
    const r = Number.parseInt(rRaw, 10);
    const p = Number.parseInt(pRaw, 10);
    if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p)) return false;

    const expected = Buffer.from(hashHex, "hex");
    const salt = Buffer.from(saltHex, "hex");
    if (expected.length === 0 || salt.length === 0) return false;

    const derived = await scrypt(password, salt, expected.length, {
      N: n,
      r,
      p,
      maxmem: MAX_MEMORY,
    });

    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function verifyDummyPassword(password: string): Promise<boolean> {
  try {
    const [prefix, nRaw, rRaw, pRaw, , hashHex] = DUMMY_HASH.split("$");
    if (prefix !== PREFIX || !nRaw || !rRaw || !pRaw || !hashHex) return false;
    const expected = Buffer.from(hashHex, "hex");
    const derived = await scrypt(password, Buffer.from(DUMMY_SALT, "hex"), expected.length, {
      N: Number(nRaw),
      r: Number(rRaw),
      p: Number(pRaw),
      maxmem: MAX_MEMORY,
    });
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export { DUMMY_HASH };
