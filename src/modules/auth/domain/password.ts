// Hash de senha com scrypt e salt aleatorio (AUTH-05, PRD 13.4): sem
// dependencia nova - o formato no banco e `scrypt:<salt>:<hash>`, hex.

import {
  randomBytes,
  randomInt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const SALT_BYTES = 16;
const KEY_LENGTH = 64;

/** Senha so vive como `scrypt:<salt>:<hash>`; o salt e aleatorio por hash. */
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES);
  const hash = scryptSync(password, salt, KEY_LENGTH);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

/** Comparacao em tempo constante; hash malformado e recusa, nao excecao. */
export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const [ , saltHex, hashHex ] = parts;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  if (salt.length === 0 || expected.length === 0) return false;

  const actual = scryptSync(password, salt, expected.length);
  return timingSafeEqual(actual, expected);
}

// Senha temporaria (ALU-02, ALU-04): 10 caracteres de um alfabeto sem os
// simbolos que se confundem ao digitar (0, O, o, 1, I, l). O admin repassa
// por WhatsApp e o aluno digita no celular.
const TEMP_PASSWORD_LENGTH = 10;
const TEMP_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/** Senha temporaria gerada no servidor; o texto puro so e devolvido uma vez. */
export function generateTemporaryPassword(): string {
  let password = "";
  for (let index = 0; index < TEMP_PASSWORD_LENGTH; index += 1) {
    password += TEMP_ALPHABET[randomInt(TEMP_ALPHABET.length)];
  }
  return password;
}

export const MIN_PASSWORD_LENGTH = 8;

export type NewPasswordInput = {
  newPassword: string;
  confirmation: string;
  /** Confere se a candidata e a senha atual do usuario (contra o hash). */
  verifyCurrent: (candidate: string) => boolean;
};

export type NewPasswordValidation =
  | { ok: true }
  | { ok: false; error: string; field: "newPassword" | "confirmation" };

/**
 * Regra da nova senha do aluno (ALU-11): minimo de 8 caracteres, diferente
 * da senha temporaria/atual e igual a confirmacao.
 */
export function validateNewPassword(
  input: NewPasswordInput,
): NewPasswordValidation {
  if (input.newPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres`,
      field: "newPassword",
    };
  }
  if (input.verifyCurrent(input.newPassword)) {
    return {
      ok: false,
      error: "A nova senha precisa ser diferente da senha temporária",
      field: "newPassword",
    };
  }
  if (input.newPassword !== input.confirmation) {
    return {
      ok: false,
      error: "A confirmação precisa ser igual à nova senha",
      field: "confirmation",
    };
  }
  return { ok: true };
}
