import { sql } from "drizzle-orm";
import {
  check,
  date,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { classSlots } from "./classes";
import { students } from "./students";

export const sessionStatusEnum = pgEnum("status_sessao", [
  "AGENDADA",
  "BLOQUEADA",
  "CANCELADA",
]);

export const bookingTypeEnum = pgEnum("tipo_reserva", [
  "FIXED",
  "MAKEUP",
  "EXPERIMENTAL",
  "SINGLE",
]);

export const accessChannelEnum = pgEnum("canal_acesso", [
  "STUDIO",
  "WELLHUB",
  "TOTALPASS",
]);

export const bookingStatusEnum = pgEnum("status_reserva", [
  "ATIVA",
  "CANCELADA",
  "FALTA",
]);

export const bookingCancelledByEnum = pgEnum("cancelado_por", [
  "ALUNO",
  "ESTUDIO",
]);

export const classSessions = pgTable(
  "class_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    classSlotId: uuid("class_slot_id")
      .notNull()
      .references(() => classSlots.id),
    sessionDate: date("session_date").notNull(),
    status: sessionStatusEnum("status").notNull().default("AGENDADA"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("class_sessions_slot_data_unica").on(
      t.classSlotId,
      t.sessionDate,
    ),
  ],
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id),
    classSessionId: uuid("class_session_id")
      .notNull()
      .references(() => classSessions.id),
    bookingType: bookingTypeEnum("booking_type").notNull(),
    accessChannel: accessChannelEnum("access_channel"),
    status: bookingStatusEnum("status").notNull().default("ATIVA"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledBy: bookingCancelledByEnum("cancelled_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // Um registro por aluno e ocorrencia quando a reserva e fixa: o aviso
    // de falta/cancelamento do fixo e uma linha FIXED (AD-022, CRD-07).
    uniqueIndex("bookings_aluno_ocorrencia_fixa_unica")
      .on(t.studentId, t.classSessionId)
      .where(sql`${t.bookingType} = 'FIXED'`),
    check(
      "bookings_access_channel_by_type",
      sql`(${t.bookingType} = 'SINGLE') = (${t.accessChannel} is not null)`,
    ),
  ],
);
