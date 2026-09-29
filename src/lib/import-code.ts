import { customAlphabet } from 'nanoid';

export const IMPORT_CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const IMPORT_CODE_LENGTH = 8;
export const IMPORT_CODE_PATTERN = /^[A-Z0-9]{8}$/;

/** Generates an 8-character upper-case share code, the only form /import accepts. */
export const generateImportCode = customAlphabet(IMPORT_CODE_ALPHABET, IMPORT_CODE_LENGTH);

export function isValidImportCode(code: string): boolean {
  return IMPORT_CODE_PATTERN.test(code);
}
