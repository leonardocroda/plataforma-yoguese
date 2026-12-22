"use server";

import type { DbClient } from "../bookings/services/sessions";
import {
  bookMakeupAsStudent,
  cancelMakeupAsStudent,
  type CancellationOutcome,
  type MakeupOutcome,
} from "./services/makeups";
import {
  notifyFixedAbsence,
  type NoticeOutcome,
  type ServiceResult,
} from "./services/notice";
import { getStudentActionActor } from "./services/session";

/**
 * Server actions da area do aluno (ALU-25 a ALU-27, ALU-42 a ALU-78).
 * Finas: derivam o ator exclusivamente da sessao e delegam aos servicos de
 * aviso e reposicao. O navegador nunca fornece o aluno; campos extras sao
 * ignorados e entradas ausentes ou malformadas sao recusadas pelos servicos.
 */

async function dbClient(): Promise<DbClient> {
  const { db } = await import("../../db");
  return db;
}

function asRecord(input: unknown): Record<string, unknown> {
  return input && typeof input === "object"
    ? (input as Record<string, unknown>)
    : {};
}

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Registra o aviso de falta do aluno da sessao numa aula fixa. */
export async function notifyFixedAbsenceAction(input: {
  classSlotId: string;
  date: string;
}): Promise<ServiceResult<NoticeOutcome>> {
  const db = await dbClient();
  const actor = await getStudentActionActor(db);
  if (!actor.ok) return { ok: false, error: actor.error };

  const raw = asRecord(input);
  return notifyFixedAbsence(db, {
    studentId: actor.value.studentId,
    classSlotId: asText(raw["classSlotId"]),
    date: asText(raw["date"]),
  });
}

/** Agenda a reposicao do aluno da sessao com um credito dele. */
export async function bookMakeupAction(input: {
  classSlotId: string;
  date: string;
  creditId: string;
}): Promise<ServiceResult<MakeupOutcome>> {
  const db = await dbClient();
  const actor = await getStudentActionActor(db);
  if (!actor.ok) return { ok: false, error: actor.error };

  const raw = asRecord(input);
  return bookMakeupAsStudent(db, {
    studentId: actor.value.studentId,
    classSlotId: asText(raw["classSlotId"]),
    date: asText(raw["date"]),
    creditId: asText(raw["creditId"]),
  });
}

/** Cancela uma reposicao do aluno da sessao com o feedback do credito. */
export async function cancelMakeupAction(input: {
  bookingId: string;
}): Promise<ServiceResult<CancellationOutcome>> {
  const db = await dbClient();
  const actor = await getStudentActionActor(db);
  if (!actor.ok) return { ok: false, error: actor.error };

  const raw = asRecord(input);
  return cancelMakeupAsStudent(db, {
    studentId: actor.value.studentId,
    bookingId: asText(raw["bookingId"]),
  });
}
