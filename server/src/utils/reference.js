import crypto from 'node:crypto';

/**
 * Generates a unique, human-readable reference number for submitted requests.
 * Format: PREFIX-YYYY-XXXXXX (e.g. REG-2026-482910)
 */
export function generateReference(prefix) {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `${prefix}-${year}-${suffix}`;
}
