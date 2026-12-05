// Walk de ponta a ponta da feature `aviso-falta-reservas`.
// Requer Docker (`yoguese-db`) e dev server em http://localhost:3001.
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { chromium } from "file:///C:/Users/leona/projects/plataforma-yoguese/node_modules/playwright-core/index.mjs";

const BASE = "http://localhost:3001";
const PREFIX = "Walk AVR";
const CLASS_TYPE_NAME = "Walk AVR Modalidade";
const results = [];

function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
}
function sql(query) {
  return execFileSync(
    "docker",
    ["exec", "yoguese-db", "psql", "-U", "test", "-d", "test", "-t", "-A", "-c", query],
    { encoding: "utf8" },
  ).trim();
}
function env(name) {
  const match = readFileSync(".env.local", "utf8").match(new RegExp(`^${name}=(.*)$`, "m"));
  if (!match) throw new Error(`${name} ausente no .env.local`);
  return match[1].trim();
}
function studioMoment(hoursAhead) {
  const target = new Date(Date.now() + hoursAhead * 3600000);
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Sao_Paulo",
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(target);
  return { date, time };
}
function weekdayOf(date) {
  return new Date(`${date}T12:00:00Z`).getUTCDay() + 1;
}
function addDays(date, amount) {
  const stamp = new Date(`${date}T12:00:00Z`).getTime() + amount * 86400000;
  return new Date(stamp).toISOString().slice(0, 10);
}

const today = sql("SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date");
const earlyDate = addDays(today, 7);
const lateStart = studioMoment(2);
const lateEnd = studioMoment(3);
const ids = Object.fromEntries(
  [
    "classType", "earlySlot", "lateSlot", "otherSlot", "fullSlot", "emptySlot",
    "earlySession", "lateSession", "otherSession", "fullSession", "emptySession",
    "fixed", "makeup", "reuse", "experimental", "lateMakeup", "fullExperimental", "filler",
    "makeupCredit", "reuseCredit", "lateCredit", "publicExperimental",
  ].map((key) => [key, randomUUID()]),
);

// Limpa somente o cenario deste walk, na ordem das dependencias.
sql(`
  DELETE FROM credit_transactions WHERE credit_id IN (
    SELECT id FROM credits WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%')
  );
  DELETE FROM booking_credit_uses WHERE credit_id IN (
    SELECT id FROM credits WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%')
  );
  DELETE FROM credits WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%');
  DELETE FROM bookings WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%');
  DELETE FROM experimental_reschedules WHERE experimental_id IN (SELECT id FROM experimentals WHERE name LIKE '${PREFIX}%');
  DELETE FROM experimentals WHERE name LIKE '${PREFIX}%';
  DELETE FROM fixed_enrollments WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%');
  DELETE FROM students WHERE name LIKE '${PREFIX}%';
  DELETE FROM class_sessions WHERE class_slot_id IN (
    SELECT id FROM class_slots WHERE class_type_id IN (SELECT id FROM class_types WHERE name = '${CLASS_TYPE_NAME}')
  );
  DELETE FROM class_slots WHERE class_type_id IN (SELECT id FROM class_types WHERE name = '${CLASS_TYPE_NAME}');
  DELETE FROM class_types WHERE name = '${CLASS_TYPE_NAME}';
`);

sql(`
  INSERT INTO class_types (id, name, status) VALUES ('${ids.classType}', '${CLASS_TYPE_NAME}', 'ATIVA');
  INSERT INTO class_slots (id, class_type_id, weekday, start_time, end_time, capacity, status)
  VALUES
    ('${ids.earlySlot}', '${ids.classType}', ${weekdayOf(earlyDate)}, '19:00:00', '20:00:00', 8, 'ATIVA'),
    ('${ids.lateSlot}', '${ids.classType}', ${weekdayOf(lateStart.date)}, '${lateStart.time}', '${lateEnd.time}', 8, 'ATIVA'),
    ('${ids.otherSlot}', '${ids.classType}', ${weekdayOf(earlyDate)}, '18:00:00', '19:00:00', 8, 'ATIVA'),
    ('${ids.fullSlot}', '${ids.classType}', ${weekdayOf(earlyDate)}, '19:00:00', '20:00:00', 1, 'ATIVA'),
    ('${ids.emptySlot}', '${ids.classType}', ${weekdayOf(earlyDate)}, '19:00:00', '20:00:00', 8, 'ATIVA');
  INSERT INTO class_sessions (id, class_slot_id, session_date, status)
  VALUES
    ('${ids.earlySession}', '${ids.earlySlot}', '${earlyDate}', 'AGENDADA'),
    ('${ids.lateSession}', '${ids.lateSlot}', '${lateStart.date}', 'AGENDADA'),
    ('${ids.otherSession}', '${ids.otherSlot}', '${earlyDate}', 'AGENDADA'),
    ('${ids.fullSession}', '${ids.fullSlot}', '${earlyDate}', 'AGENDADA'),
    ('${ids.emptySession}', '${ids.emptySlot}', '${earlyDate}', 'AGENDADA');
`);

const students = [
  ["fixed", "Fixa", "ATIVO"],
  ["makeup", "Reposição", "ATIVO"],
  ["reuse", "Reuso", "ATIVO"],
  ["experimental", "Experimental", "EXPERIMENTAL"],
  ["lateMakeup", "Tarde", "ATIVO"],
  ["fullExperimental", "Lotada", "EXPERIMENTAL"],
  ["filler", "Preenchimento", "EXPERIMENTAL"],
];
for (const [index, [key, label, status]] of students.entries()) {
  sql(`
    INSERT INTO students (id, name, phone, email, birth_date, enrollment_date, status)
    VALUES ('${ids[key]}', '${PREFIX} ${label}', '1190000000${index}', 'walk-avr-${key}@yoguese.com', '1990-01-01', '${today}', '${status}');
  `);
}
sql(`
  INSERT INTO fixed_enrollments (student_id, class_slot_id, start_date, status)
  VALUES ('${ids.fixed}', '${ids.earlySlot}', '${today}', 'ATIVA');
  INSERT INTO credits (id, student_id, source, generated_at, expires_at, status, admin_label)
  VALUES
    ('${ids.makeupCredit}', '${ids.makeup}', 'CONCESSAO_MANUAL', now(), '2027-06-30T23:59:59-03:00', 'DISPONIVEL', 'Walk AVR'),
    ('${ids.reuseCredit}', '${ids.reuse}', 'CONCESSAO_MANUAL', now(), '2027-06-30T23:59:59-03:00', 'DISPONIVEL', 'Walk AVR'),
    ('${ids.lateCredit}', '${ids.lateMakeup}', 'CONCESSAO_MANUAL', now(), '2027-06-30T23:59:59-03:00', 'DISPONIVEL', 'Walk AVR');
  INSERT INTO experimentals (id, name, phone, phone_normalized, class_session_id, status, payment_status, health_declaration, requested_at, approved_at)
  VALUES ('${ids.publicExperimental}', '${PREFIX} Pública', '11911111111', '11911111111', '${ids.earlySession}', 'APROVADA', 'PENDENTE', 'declaracao', now(), now());
`);

const browser = await chromium.launch({ headless: true, channel: "msedge" });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
context.setDefaultNavigationTimeout(90000);
context.setDefaultTimeout(45000);
const page = await context.newPage();
const consoleErrors = [];
const badResponses = [];
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("pageerror", (error) => consoleErrors.push(String(error)));
page.on("response", (response) => {
  if (response.status() >= 400) badResponses.push(`${response.status()} ${response.url()}`);
});

const slot = {
  early: { id: ids.earlySlot, date: earlyDate },
  late: { id: ids.lateSlot, date: lateStart.date },
  other: { id: ids.otherSlot, date: earlyDate },
  full: { id: ids.fullSlot, date: earlyDate },
  empty: { id: ids.emptySlot, date: earlyDate },
};
function occurrenceUrl(target) {
  const params = new URLSearchParams({
    view: "dia",
    data: target.date,
    ocorrencia: `${target.id}|${target.date}`,
  });
  return `${BASE}/grade?${params.toString()}`;
}
async function pause() {
  await page.waitForTimeout(500);
}
async function addBooking(target, studentId, type) {
  await page.goto(occurrenceUrl(target), { waitUntil: "load" });
  await page.getByRole("link", { name: /Adicionar agendamento/ }).click();
  await page.waitForLoadState("networkidle");
  await page.selectOption("#grade-aluno", studentId);
  await page.selectOption("#grade-tipo", type);
  if (type === "MAKEUP") {
    try {
      await page.waitForFunction(
        () => document.querySelector("#grade-credito")?.options.length > 1,
        undefined,
        { timeout: 15000 },
      );
    } catch {
      throw new Error(`creditos nao carregaram: ${await page.locator("#grade-credito").innerHTML()}`);
    }
    await page.selectOption("#grade-credito", { index: 1 });
  } else {
    await page.waitForFunction(() => !document.querySelector("#grade-credito"));
  }
  await pause();
  await page.getByRole("button", { name: "Confirmar agendamento" }).click();
  await page.waitForTimeout(1000);
  const outcome = await page.locator("body").innerText();
  if (!/confirmada/i.test(outcome)) {
    throw new Error(`agendamento ${type} sem confirmacao: ${outcome.slice(-2000)}`);
  }
  await page.goto(occurrenceUrl(target), { waitUntil: "load" });
}
async function registerNotice(bookingId) {
  await page.selectOption("#grade-aviso", `BOOKING_ID:${bookingId}`);
  await page.getByRole("button", { name: "Registrar aviso" }).click();
  await pause();
}
async function withdrawNotice(name) {
  const row = page.locator("li").filter({ hasText: name }).first();
  await row.getByRole("button", { name: "Retirar aviso" }).click();
  await pause();
}
async function bookingId(studentId, target) {
  return sql(`SELECT id FROM bookings WHERE student_id = '${studentId}' AND class_session_id IN (SELECT id FROM class_sessions WHERE class_slot_id = '${target.id}' AND session_date = '${target.date}') AND status = 'ATIVA' LIMIT 1`);
}
async function participantIsVisible(studentId) {
  const link = page.locator(`a[href^="/alunos/${studentId}"]`).first();
  await link.waitFor({ state: "visible", timeout: 15000 });
  return true;
}

await page.goto(`${BASE}/login`, { waitUntil: "load" });
await page.fill('input[name="email"]', env("ADMIN_EMAIL"));
await page.fill('input[name="password"]', env("ADMIN_PASSWORD"));
await page.locator('button[type="submit"]').click();
await page.waitForURL("**/grade", { timeout: 30000 });

// Agenda cria as reservas pela propria tela, incluindo a aluna EXPERIMENTAL.
await addBooking(slot.early, ids.makeup, "MAKEUP");
const makeupBookingId = await bookingId(ids.makeup, slot.early);
check("reposição agendada pela interface cria reserva e vínculo histórico", Boolean(makeupBookingId) && Number(sql(`SELECT count(*) FROM booking_credit_uses WHERE booking_id = '${makeupBookingId}' AND credit_id = '${ids.makeupCredit}'`)) === 1);
await addBooking(slot.early, ids.reuse, "MAKEUP");
const reuseBookingId = await bookingId(ids.reuse, slot.early);
await addBooking(slot.early, ids.experimental, "EXPERIMENTAL");
const experimentalBookingId = await bookingId(ids.experimental, slot.early);
check("aluna EXPERIMENTAL pode ser agendada pela interface", Boolean(experimentalBookingId));

await page.goto(occurrenceUrl(slot.early), { waitUntil: "load" });
const optionText = await page.locator("#grade-aviso").textContent();
check("seletor mostra fixa, reposição e experimental cadastrada", optionText.includes("Fixa") && optionText.includes("Reposição") && optionText.includes("Experimental"));
check("experimental pública permanece participante, mas fora do seletor", !optionText.includes(`${PREFIX} Pública`) && (await page.getByText(`${PREFIX} Pública`).count()) >= 1);

// Reposição: devolução e retirada com o mesmo crédito.
const originalExpiry = sql(`SELECT expires_at::text FROM credits WHERE id = '${ids.makeupCredit}'`);
await registerNotice(makeupBookingId);
check("aviso da reposição devolve o crédito com a validade original", (await page.getByText(/crédito devolvido/).count()) >= 1 && sql(`SELECT status || '|' || expires_at::text FROM credits WHERE id = '${ids.makeupCredit}'`) === `DISPONIVEL|${originalExpiry}`);
await withdrawNotice(`${PREFIX} Reposição`);
check("retirada da reposição restaura participante e crédito RESERVADO", await participantIsVisible(ids.makeup) && sql(`SELECT status FROM credits WHERE id = '${ids.makeupCredit}'`) === "RESERVADO");

// Reutilização do crédito devolvido impede a retirada original.
await registerNotice(reuseBookingId);
await addBooking(slot.other, ids.reuse, "MAKEUP");
await page.goto(occurrenceUrl(slot.early), { waitUntil: "load" });
await withdrawNotice(`${PREFIX} Reuso`);
check("crédito reutilizado bloqueia a retirada sem apagar o aviso", (await page.getByText(/credito ja utilizado em outra reposicao/).count()) === 1 && (await page.getByText(new RegExp(`${PREFIX} Reuso — Reposição`)).count()) === 1);

// Experimental: crédito visível na carteira, guarda e retirada.
await page.goto(occurrenceUrl(slot.early), { waitUntil: "load" });
await registerNotice(experimentalBookingId);
check("aviso da experimental gera crédito da origem própria", (await page.getByText(/crédito gerado/).count()) >= 1 && Number(sql(`SELECT count(*) FROM credits WHERE source_booking_id = '${experimentalBookingId}' AND source = 'CANCELAMENTO_AULA_EXPERIMENTAL' AND student_id = '${ids.experimental}'`)) === 1);
const experimentalCreditId = sql(`SELECT id FROM credits WHERE source_booking_id = '${experimentalBookingId}' LIMIT 1`);
await page.goto(`${BASE}/creditos?aluno=${ids.experimental}`, { waitUntil: "load" });
const walletText = await page.locator("body").innerText();
check("carteira da experimental abre pelo deep link e mostra a origem", walletText.includes(`${PREFIX} Experimental`) && walletText.includes("Cancelamento de aula experimental"));
sql(`UPDATE credits SET status = 'RESERVADO' WHERE id = '${experimentalCreditId}'`);
await page.goto(occurrenceUrl(slot.early), { waitUntil: "load" });
await withdrawNotice(`${PREFIX} Experimental`);
check("crédito experimental RESERVADO bloqueia a retirada", (await page.getByText(/credito ja reservado ou utilizado/).count()) === 1);
sql(`UPDATE credits SET status = 'DISPONIVEL' WHERE id = '${experimentalCreditId}'`);
await withdrawNotice(`${PREFIX} Experimental`);
check("retirada experimental remove crédito gerado e restaura participante", Number(sql(`SELECT count(*) FROM credits WHERE id = '${experimentalCreditId}'`)) === 0 && await participantIsVisible(ids.experimental));

// Reposição abaixo de 24h: falta, crédito cancelado e restauração.
await addBooking(slot.late, ids.lateMakeup, "MAKEUP");
const lateBookingId = await bookingId(ids.lateMakeup, slot.late);
await registerNotice(lateBookingId);
check("aviso abaixo de 24h registra FALTA e cancela o mesmo crédito", (await page.getByText(/Falta registrado/).count()) >= 1 && sql(`SELECT status FROM credits WHERE id = '${ids.lateCredit}'`) === "CANCELADO");
await withdrawNotice(`${PREFIX} Tarde`);
check("retirada tardia restaura o crédito original sem novo vencimento", sql(`SELECT status || '|' || expires_at::text FROM credits WHERE id = '${ids.lateCredit}'`) === `RESERVADO|${originalExpiry}`);

// Capacidade: outra participante ocupa a vaga antes da retirada.
await addBooking(slot.full, ids.fullExperimental, "EXPERIMENTAL");
const fullBookingId = await bookingId(ids.fullExperimental, slot.full);
await registerNotice(fullBookingId);
await addBooking(slot.full, ids.filler, "EXPERIMENTAL");
await page.goto(occurrenceUrl(slot.full), { waitUntil: "load" });
await withdrawNotice(`${PREFIX} Lotada`);
check("retirada sem vaga é recusada sem exceder capacidade", (await page.getByText(/a vaga liberada ja foi ocupada/).count()) === 1 && Number(sql(`SELECT count(*) FROM bookings WHERE class_session_id = '${ids.fullSession}' AND status = 'ATIVA'`)) === 1);

// Estado vazio real, sem nenhuma participante elegível.
await page.goto(occurrenceUrl(slot.empty), { waitUntil: "load" });
check("ocorrência sem participantes impede o envio do aviso", (await page.locator("#grade-aviso").textContent()).includes("Nenhuma participante elegível") && await page.locator("#grade-aviso").isDisabled() && await page.getByRole("button", { name: "Registrar aviso" }).isDisabled());

check("walk sem erro de console ou resposta 4xx/5xx", consoleErrors.length === 0 && badResponses.length === 0, [...consoleErrors, ...badResponses].slice(0, 3).join(" | "));
await browser.close();

const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length} pass, ${failed.length} fail`);
process.exit(failed.length === 0 ? 0 : 1);
