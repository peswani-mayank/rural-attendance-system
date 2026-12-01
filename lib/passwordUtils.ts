/**
 * ============================================================================
 * PASSWORD SECURITY UTILITIES (lib/passwordUtils.ts)
 * Provides bcryptjs hashing, verification, and strength validation usable
 * both on the Node.js backend and client-side during offline authentication.
 * ============================================================================
 */

import bcrypt from "bcryptjs";

// Cost factor 8 balances brute-force resistance with fast execution on low-end rural phones
const SALT_ROUNDS = 8;

/**
 * Generates a salted bcrypt hash from a plain-text password or numeric PIN.
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  return bcrypt.hash(plainPassword.trim(), salt);
}

/**
 * Compares a user-entered password/PIN against a stored bcrypt hash.
 */
export async function verifyPassword(plainPassword: string, hash: string): Promise<boolean> {
  if (!plainPassword || !hash) return false;
  return bcrypt.compare(plainPassword.trim(), hash);
}

/**
 * Enforces minimum character length rules for passwords and PINs.
 */
export function validatePasswordStrength(password: string, minLength = 4): { valid: boolean; message?: string } {
  if (!password || password.trim().length < minLength) {
    return {
      valid: false,
      message: `Password must be at least ${minLength} characters long.`,
    };
  }
  return { valid: true };
}
