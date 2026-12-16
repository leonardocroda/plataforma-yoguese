// Walk de ponta a ponta da feature `aula-avulsa`.
// Requer Docker (`yoguese-db`) e dev server em http://localhost:3001.
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { chromium } from "file:///C:/Users/leona/projects/plataforma-yoguese/node_modules/playwright-core/index.mjs";

const BASE = "http://localhost:3001";
const PREFIX = "Walk AA";
const CLASS_TYPE_NAME = "Walk AA Modalidade";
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
function weekdayOf(date) {
  return new Date(`${date}T12:00:00Z`).getUTCDay() + 1;
}
function addDays(date, amount) {
  const stamp = new Date(`${date}T12:00:00Z`).getTime() + amount * 86400000;
  return new Date(stamp).toISOString().slice(0, 10);
}

const today = sql("SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date");
const targetDate = addDays(today, 7);
const ids = {
  classType: randomUUID(),
  farSlot: randomUUID(),
  studioSlot: randomUUID(),
  farSession: randomUUID(),
  studioSession: randomUUID(),
};

sql(`
  DELETE FROM credit_transactions WHERE credit_id IN (
    SELECT id FROM credits WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%')
  );
  DELETE FROM booking_credit_uses WHERE booking_id IN (
    SELECT id FROM bookings WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%')
      OR class_session_id IN (
        SELECT id FROM class_sessions WHERE class_slot_id IN (
          SELECT id FROM class_slots WHERE class_type_id IN (SELECT id FROM class_types WHERE name = '${CLASS_TYPE_NAME}')
        )
      )
  );
  DELETE FROM credits WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%');
  DELETE FROM bookings WHERE student_id IN (SELECT id FROM students WHERE name LIKE '${PREFIX}%')
    OR class_session_id IN (
      SELECT id FROM class_sessions WHERE class_slot_id IN (
        SELECT id FROM class_slots WHERE class_type_id IN (SELECT id FROM class_types WHERE name = '${CLASS_TYPE_NAME}')
      )
    );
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
    ('${ids.farSlot}', '${ids.classType}', ${weekdayOf(targetDate)}, '19:00:00', '20:00:00', 8, 'ATIVA'),
    ('${ids.studioSlot}', '${ids.classType}', ${weekdayOf(targetDate)}, '18:00:00', '19:00:00', 8, 'ATIVA');
  INSERT INTO class_sessions (id, class_slot_id, session_date, status)
  VALUES
    ('${ids.farSession}', '${ids.farSlot}', '${targetDate}', 'AGENDADA'),
    ('${ids.studioSession}', '${ids.studioSlot}', '${targetDate}', 'AGENDADA');
`);

const farTarget = { id: ids.farSlot, date: targetDate, sessionId: ids.farSession };
const studioTarget = { id: ids.studioSlot, date: targetDate, sessionId: ids.studioSession };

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

function occurrenceUrl(target) {
  const params = new URLSearchParams({
    view: "dia",
    data: target.date,
    ocorrencia: `${target.id}|${target.date}`,
  });
  return `${BASE}/grade?${params.toString()}`;
}
async function pause(ms = 600) {
  await page.waitForTimeout(ms);
}
async function bookingId(studentId, target) {
  return sql(
    `SELECT id FROM bookings WHERE student_id = '${studentId}' AND class_session_id = '${target.sessionId}' AND status = 'ATIVA' LIMIT 1`,
  );
}
async function creditsCount(studentId) {
  return Number(sql(`SELECT count(*) FROM credits WHERE student_id = '${studentId}'`));
}
async function addSingleBooking(target, studentId, channel) {
  await page.goto(occurrenceUrl(target), { waitUntil: "load" });
  await page.getByRole("link", { name: /Adicionar agendamento/ }).click();
  await page.waitForLoadState("networkidle");
  await page.selectOption("#grade-aluno", studentId);
  await page.selectOption("#grade-tipo", "SINGLE");
  await page.waitForSelector("#grade-canal");
  await page.selectOption("#grade-canal", channel);
  await page.getByRole("button", { name: "Confirmar agendamento" }).click();
  await page.waitForTimeout(1500);
}

await page.goto(`${BASE}/login`, { waitUntil: "load" });
await page.fill('input[name="email"]', env("ADMIN_EMAIL"));
await page.fill('input[name="password"]', env("ADMIN_PASSWORD"));
await page.locator('button[type="submit"]').click();
await page.waitForURL("**/grade", { timeout: 30000 });

// C1: cadastro simplificado de avulsa.
await page.goto(`${BASE}/alunos?nova=1`, { waitUntil: "load" });
await page.waitForLoadState("networkidle");
await page.selectOption("#aluno-status", "AVULSO");
await pause();
const createForm = page.locator('form[aria-label="Cadastrar nova aluna"]');
const fieldNames = await createForm
  .locator("[name]")
  .evaluateAll((elements) => elements.map((element) => element.getAttribute("name")));
const createText = await createForm.innerText();
check(
  "formulário de avulsa mostra apenas nome, telefone, e-mail, status e observações",
  JSON.stringify(fieldNames) === JSON.stringify(["name", "phone", "email", "status", "notes"]) &&
    ["Nome", "Telefone", "E-mail", "Status", "Observações"].every((label) => createText.includes(label)) &&
    !createText.includes("Data de nascimento") &&
    !createText.includes("Data de matrícula") &&
    !createText.includes("Plano"),
  `campos=${fieldNames.join(",")}`,
);

await page.fill('input[name="name"]', `${PREFIX} Avulsa`);
await page.fill('input[name="phone"]', "11977776666");
await page.fill('input[name="email"]', "walk-aa-avulsa@yoguese.com");
await page.fill('input[name="notes"]', "Veio pelo Wellhub");
await page.getByRole("button", { name: "Cadastrar aluna" }).click();
await pause(1500);
const studentId = sql("SELECT id FROM students WHERE email = 'walk-aa-avulsa@yoguese.com'");
const createdRow = sql(
  `SELECT status || '|' || COALESCE(birth_date::text, 'null') || '|' || COALESCE(plan_id::text, 'null') FROM students WHERE id = '${studentId}'`,
);
check(
  "cadastro grava AVULSO sem nascimento e sem plano",
  studentId.length > 0 && createdRow === "AVULSO|null|null",
  createdRow,
);

await page.goto(`${BASE}/alunos?status=AVULSO`, { waitUntil: "load" });
const listText = await page.locator("body").innerText();
check(
  "lista mostra a avulsa com o rótulo Avulsa no filtro de status",
  listText.includes(`${PREFIX} Avulsa`) && listText.includes("Avulsa"),
);

await page.goto(`${BASE}/alunos/${studentId}`, { waitUntil: "load" });
const initialProfileText = await page.locator("body").innerText();
check(
  "perfil da avulsa mostra nascimento Não informado e nenhum plano",
  initialProfileText.includes("Não informado") &&
    initialProfileText.includes("Sem plano") &&
    Number(sql(`SELECT count(*) FROM fixed_enrollments WHERE student_id = '${studentId}'`)) === 0,
);

// Reserva avulsa pela Agenda com canal obrigatório.
await page.goto(occurrenceUrl(farTarget), { waitUntil: "load" });
await page.getByRole("link", { name: /Adicionar agendamento/ }).click();
await page.waitForLoadState("networkidle");
await page.selectOption("#grade-aluno", studentId);
await page.selectOption("#grade-tipo", "SINGLE");
await page.waitForSelector("#grade-canal");
const channelRequired = await page
  .locator("#grade-canal")
  .evaluate((element) => element.required);
const channelOptions = await page.locator("#grade-canal").innerText();
check(
  "tipo Avulsa exige canal entre Estúdio, Wellhub e TotalPass",
  channelRequired &&
    ["Estúdio", "Wellhub", "TotalPass"].every((label) => channelOptions.includes(label)),
);
await page.selectOption("#grade-canal", "WELLHUB");
await page.getByRole("button", { name: "Confirmar agendamento" }).click();
await pause(1500);
const bookingFeedback = await page.locator("body").innerText();
const farBookingId = await bookingId(studentId, farTarget);
const farBookingRow = farBookingId
  ? sql(
      `SELECT booking_type::text || '|' || COALESCE(access_channel::text, 'null') || '|' || status::text || '|' || COALESCE(cancelled_by::text, 'null') FROM bookings WHERE id = '${farBookingId}'`,
    )
  : "";
check(
  "reserva pela Agenda confirma SINGLE com Wellhub e sem crédito",
  /Reserva confirmada/.test(bookingFeedback) &&
    farBookingRow === "SINGLE|WELLHUB|ATIVA|null" &&
    (await creditsCount(studentId)) === 0,
  farBookingRow,
);

// T20/C16: resumo e patinhos na página real da grade.
await page.goto(`${BASE}/grade?view=dia&data=${targetDate}`, { waitUntil: "load" });
const overviewText = await page.locator("body").innerText();
const overviewEuDots = await page.locator(".dot.eu").count();
check(
  "resumo da grade separa N avulsas e os patinhos contam a vaga",
  overviewText.includes("0 fixas · 1 avulsas") &&
    overviewEuDots === 1 &&
    (await page.locator('[aria-label="7 vagas livres de 8"]').count()) >= 1,
  `dots=${overviewEuDots}`,
);

// C14/C15/C26/T18: participante, seletor e aviso da avulsa.
await page.goto(occurrenceUrl(farTarget), { waitUntil: "load" });
const detailText = await page.locator("body").innerText();
const participantSection = page.locator('section[aria-label="Participantes"]');
const participantText = await participantSection.innerText();
const optionText = await page.locator("#grade-aviso").textContent();
const detailEuDucks = await page.locator(".pato.eu").count();
check(
  "ocorrência mostra participante Avulsa · Wellhub e patinhos de avulsa ocupando a vaga",
  participantText.includes(`${PREFIX} Avulsa`) &&
    participantText.includes("Avulsa · Wellhub") &&
    (await participantSection.locator(`a[href*="/alunos/${studentId}"]`).count()) === 1 &&
    detailEuDucks === 1 &&
    detailText.includes("7 vagas livres") &&
    (await page.locator('[aria-label="7 vagas livres de 8"]').count()) >= 1,
  `patos=${detailEuDucks}`,
);
check(
  "seletor de aviso lista a avulsa com nome, tipo e canal",
  optionText.includes(`${PREFIX} Avulsa — Avulsa · Wellhub`) &&
    detailText.includes("Na avulsa, o aviso nunca gera, devolve nem cancela crédito"),
);

await page.selectOption("#grade-aviso", `BOOKING_ID:${farBookingId}`);
await page.getByRole("button", { name: "Registrar aviso" }).click();
await pause(1500);
const afterNoticeText = await page.locator("body").innerText();
const noticeRow = sql(
  `SELECT status::text || '|' || COALESCE(cancelled_by::text, 'null') FROM bookings WHERE id = '${farBookingId}'`,
);
check(
  "aviso da avulsa com 24h ou mais registra cancelamento sem crédito no feedback",
  /Cancelamento registrado \(\d+h de antecedência\): sem crédito\. Tipo: Avulsa · Wellhub\./.test(afterNoticeText) &&
    noticeRow === "CANCELADA|ALUNO" &&
    (await creditsCount(studentId)) === 0,
  noticeRow,
);
check(
  "Avisos desta aula mostra a avulsa com status e consequência sem crédito",
  afterNoticeText.includes("Avisos desta aula") &&
    afterNoticeText.includes(`${PREFIX} Avulsa — Avulsa (Wellhub): cancelamento, sem crédito.`) &&
    (await page.getByRole("button", { name: "Retirar aviso" }).count()) === 1 &&
    !(await participantSection.innerText()).includes(`${PREFIX} Avulsa`),
);

// C32/T18: retirada restaura participante e mostra feedback de sucesso.
const noticeItem = page
  .locator("li")
  .filter({ hasText: `${PREFIX} Avulsa — Avulsa (Wellhub): cancelamento, sem crédito.` })
  .first();
await noticeItem.getByRole("button", { name: "Retirar aviso" }).click();
await pause(1500);
const afterWithdrawText = await page.locator("body").innerText();
const withdrawnRow = sql(
  `SELECT status::text || '|' || COALESCE(cancelled_by::text, 'null') FROM bookings WHERE id = '${farBookingId}'`,
);
check(
  "retirada do aviso devolve a participante e mostra feedback de sucesso sem crédito",
  afterWithdrawText.includes("Aviso retirado: a aluna volta para a turma (sem crédito). Tipo: Avulsa.") &&
    (await participantSection.locator(`a[href*="/alunos/${studentId}"]`).count()) === 1 &&
    withdrawnRow === "ATIVA|null" &&
    (await creditsCount(studentId)) === 0,
  withdrawnRow,
);

// C7: perfil com histórico Avulsa, nascimento Não informado e sem plano/horário fixo.
await page.goto(`${BASE}/alunos/${studentId}`, { waitUntil: "load" });
const profileText = await page.locator("body").innerText();
check(
  "perfil da avulsa mostra histórico Avulsa, nascimento Não informado e nenhum plano",
  profileText.includes("Não informado") &&
    profileText.includes("Sem plano") &&
    /-\s*Avulsa\s*-\s*Ativa/.test(profileText) &&
    Number(sql(`SELECT count(*) FROM fixed_enrollments WHERE student_id = '${studentId}'`)) === 0,
);

// C31: estúdio cancela a avulsa sem gerar crédito.
await addSingleBooking(studioTarget, studentId, "TOTALPASS");
const studioBookingId = await bookingId(studentId, studioTarget);
const studioConfirmText = await page.locator("body").innerText();
check(
  "segunda reserva avulsa confirma com TotalPass",
  /Reserva confirmada/.test(studioConfirmText) &&
    Boolean(studioBookingId) &&
    sql(`SELECT booking_type::text || '|' || access_channel::text || '|' || status::text FROM bookings WHERE id = '${studioBookingId}'`) === "SINGLE|TOTALPASS|ATIVA",
);

await page.goto(occurrenceUrl(studioTarget), { waitUntil: "load" });
const studioParticipant = await page.locator('section[aria-label="Participantes"]').innerText();
check("participante avulsa mostra o canal TotalPass", studioParticipant.includes("Avulsa · TotalPass"));

await page.getByRole("button", { name: "Cancelar aula", exact: true }).click();
const cancelDialog = page.getByRole("dialog", { name: /Cancelar esta aula/ });
await cancelDialog.waitFor({ state: "visible" });
await cancelDialog.getByRole("button", { name: "Sim, cancelar a aula", exact: true }).click();
await pause(1500);
const sessionStatus = sql(`SELECT status FROM class_sessions WHERE id = '${ids.studioSession}'`);
const cancelledRow = sql(
  `SELECT status::text || '|' || COALESCE(cancelled_by::text, 'null') FROM bookings WHERE id = '${studioBookingId}'`,
);
const afterStudioCancelText = await page.locator("body").innerText();
check(
  "cancelamento pelo estúdio marca a avulsa como ESTUDIO e não gera crédito",
  sessionStatus === "CANCELADA" &&
    cancelledRow === "CANCELADA|ESTUDIO" &&
    (await creditsCount(studentId)) === 0 &&
    afterStudioCancelText.includes("1 reservas canceladas pelo estúdio.") &&
    afterStudioCancelText.includes("Esta aula já está cancelada pelo estúdio"),
  `session=${sessionStatus} booking=${cancelledRow}`,
);

check(
  "walk sem erro de console ou resposta 4xx/5xx",
  consoleErrors.length === 0 && badResponses.length === 0,
  [...consoleErrors, ...badResponses].slice(0, 3).join(" | "),
);
await browser.close();

const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length} pass, ${failed.length} fail`);
process.exit(failed.length === 0 ? 0 : 1);
