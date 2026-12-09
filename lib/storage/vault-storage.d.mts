export const STORAGE_PLACEHOLDER: string;
export function validateStorageSession(env?: Record<string, string | undefined>): string;
export function createVaultStorage(env?: Record<string, string | undefined>): {
  check(): Promise<{ok: boolean; isolated: boolean; credential_mode: string}>;
  signUpload(input: {key: string; mimeType: string; bytes: number; expiresIn?: number}): Promise<{url: string; headers: {'Content-Type': string}}>;
  signRead(key: string, fileName: string, expiresIn?: number): Promise<string>;
  headObject(key: string): Promise<{ContentLength: number; ContentType: string; Metadata?: Record<string, string>}>;
};
