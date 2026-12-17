/**
 * Where raw KYC files (ID photos, selfies, utility bills) live (decision D-14). Callers never see
 * a path: they hold a key such as `kyc/<userId>/<verificationId>/selfie.jpg`, made by the backend.
 * The local adapter encrypts before writing; R2 or S3 can replace it by changing one file.
 */
export type StorageProvider = {
  /** Writes the bytes, replacing any object under the same key. */
  save(key: string, buffer: Buffer): Promise<void>;
  /**
   * A reference to an existing object, or NOT_FOUND. An adapter with direct access (S3) returns a
   * short-lived signed URL. The local and in-memory adapters have no URL a browser could open and
   * return an opaque `local://` or `memory://` reference: bytes come from `read`, behind an
   * authenticated, audited endpoint.
   */
  getAccessUrl(key: string): Promise<string>;
  /** Removes the object. A missing key is not an error, so a retry is safe. */
  delete(key: string): Promise<void>;
  /** The decrypted bytes, or NOT_FOUND. Never expose the result without a role check and an audit row. */
  read(key: string): Promise<Buffer>;
};
