const toHex = (buffer) => Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');

/** SHA-256 of a string, as 64 lowercase hex characters. */
export async function sha256Hex(text) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error(
      'This browser cannot check for duplicate imports. Open the app over HTTPS (or on localhost) and try again.',
    );
  }
  return toHex(await subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/**
 * Identifies a set of sales records by what is in it, not by file name or row order, so re-saving or
 * re-sorting a file in Excel does not get around the duplicate check.
 */
export function fingerprintRecords(records) {
  const lines = records.map((r) => JSON.stringify([r.region, r.product, r.amount, r.quantity, r.saleDate]));
  return sha256Hex(lines.sort().join('\n'));
}

/** The sample data is dated relative to today, so it needs a fixed identity to be importable only once. */
export const sampleFingerprint = () => sha256Hex('axlero-sample-data-v1');