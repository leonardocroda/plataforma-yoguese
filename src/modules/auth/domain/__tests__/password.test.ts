import { describe, expect, it } from "vitest";
import {
  generateTemporaryPassword,
  hashPassword,
  MIN_PASSWORD_LENGTH,
  validateNewPassword,
  verifyPassword,
} from "../password";

// AUTH-05: a senha vive so como hash com salt, nunca em texto puro.

describe("password", () => {
  it("hash nunca devolve a senha em claro e segue o formato scrypt:salt:hash", () => {
    const stored = hashPassword("S3nha!Segura");

    expect(stored).not.toContain("S3nha!Segura");
    const parts = stored.split(":");
    expect(parts).toHaveLength(3);
    expect(parts[0]).toBe("scrypt");
    // salt e hash em hex
    expect(parts[1]).toMatch(/^[0-9a-f]+$/);
    expect(parts[2]).toMatch(/^[0-9a-f]+$/);
  });

  it("duas hashes da mesma senha diferem (salt aleatorio)", () => {
    const first = hashPassword("S3nha!Segura");
    const second = hashPassword("S3nha!Segura");

    expect(first).not.toBe(second);
    expect(first.split(":")[1]).not.toBe(second.split(":")[1]);
  });

  it("verify aceita a senha certa", () => {
    const stored = hashPassword("S3nha!Segura");

    expect(verifyPassword("S3nha!Segura", stored)).toBe(true);
  });

  it("verify falha com senha errada", () => {
    const stored = hashPassword("S3nha!Segura");

    expect(verifyPassword("SenhaErrada", stored)).toBe(false);
  });

  it("verify falha com hash malformado", () => {
    expect(verifyPassword("S3nha!Segura", "scrypt:zzzz:2222")).toBe(false);
    expect(verifyPassword("S3nha!Segura", "texto-solto")).toBe(false);
  });

  it("generates temporary passwords with length and variety without ambiguous characters", () => {
    const generated = Array.from({ length: 200 }, () =>
      generateTemporaryPassword(),
    );

    for (const password of generated) {
      expect(password).toHaveLength(10);
      expect(password).toMatch(/^[A-Za-z0-9]+$/);
      // Sem 0, O, o, 1, I e l: confundem na digitacao
      expect(password).not.toMatch(/[0Oo1Il]/);
    }

    // Variedade: sorteios diferentes, com letras e digitos no alfabeto
    expect(new Set(generated).size).toBeGreaterThan(190);
    const allChars = new Set(generated.join(""));
    expect(allChars.size).toBeGreaterThanOrEqual(20);
    expect([...allChars].some((char) => /\d/.test(char))).toBe(true);
    expect([...allChars].some((char) => /[A-Za-z]/.test(char))).toBe(true);
  });

  it("validates length difference and confirmation", () => {
    const current = "Temp3rar!a";
    const verifyCurrent = (candidate: string) => candidate === current;

    // Menos de 8 caracteres: erro no campo da nova senha
    const tooShort = validateNewPassword({
      newPassword: "a".repeat(MIN_PASSWORD_LENGTH - 1),
      confirmation: "a".repeat(MIN_PASSWORD_LENGTH - 1),
      verifyCurrent,
    });
    expect(tooShort.ok).toBe(false);
    if (!tooShort.ok) {
      expect(tooShort.field).toBe("newPassword");
      expect(tooShort.error).toContain("8");
    }

    // Igual a atual: erro no campo da nova senha, via callback de verificacao
    let calledWith: string | null = null;
    const repeated = validateNewPassword({
      newPassword: current,
      confirmation: current,
      verifyCurrent: (candidate) => {
        calledWith = candidate;
        return verifyCurrent(candidate);
      },
    });
    expect(repeated.ok).toBe(false);
    if (!repeated.ok) {
      expect(repeated.field).toBe("newPassword");
      expect(repeated.error).toMatch(/diferente/i);
    }
    expect(calledWith).toBe(current);

    // Confirmacao diferente: erro no campo da confirmacao
    const mismatched = validateNewPassword({
      newPassword: "NovaSenha123",
      confirmation: "NovaSenha124",
      verifyCurrent,
    });
    expect(mismatched.ok).toBe(false);
    if (!mismatched.ok) {
      expect(mismatched.field).toBe("confirmation");
      expect(mismatched.error).toMatch(/confirma/i);
    }

    // Caso valido: aceita
    const valid = validateNewPassword({
      newPassword: "NovaSenha123",
      confirmation: "NovaSenha123",
      verifyCurrent,
    });
    expect(valid).toEqual({ ok: true });
  });
});
