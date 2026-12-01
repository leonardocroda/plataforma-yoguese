// Walk de fechamento da feature `credito-aviso-falta` (C12 / AVC-12).
// Abre a grade com uma ocorrencia futura, registra um aviso pela propria tela,
// retira o aviso pelo botao novo e confere que o aluno volta para os fixos e
// que o credito sai do banco. Depois abre uma ocorrencia passada com aviso e
// confere que o botao nao aparece.
//
// Roda com: node .specs/features/credito-aviso-falta/walk.mjs
// Requer o dev server em http://localhost:3001 e o Postgres de desenvolvimento
// (container `yoguese-db`, o mesmo do .env.local).
import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "file:///C:/Users/leona/projects/plataforma-yoguese/node_modules/playwright-core/index.mjs";

const BASE = "http://localhost:3001";
const OUT = ".specs/features/credito-aviso-falta/captures";
const DESKTOP = { width: 1440, height: 900 };
const ADMIN = {
  email: "admin@yoguese.com",
  password: "Admin!Yogue2026",
};

mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
}

/** Comando no Postgres de desenvolvimento (o mesmo do .env.local). */
function sql(query) {
  return execFileSync(
    "docker",
    ["exec", "yoguese-db", "psql", "-U", "test", "-d", "test", "-t", "-A", "-c", query],
    { encoding: "utf8" },
  ).trim();
}

/** Datas do studio sao strings "YYYY-MM-DD"; a aritmetica e em UTC. */
function parse(date) {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}
function iso(stamp) {
  return new Date(stamp).toISOString().slice(0, 10);
}
function addDays(date, amount) {
  return iso(parse(date) + amount * 86400000);
}
/** 1 = domingo ... 7 = sabado (a convencao de class_slots.weekday). */
function weekdayOf(date) {
  return new Date(parse(date)).getUTCDay() + 1;
}
/** Proxima ocorrencia do horario que ainda tem pelo menos `minHours` de folga. */
function nextOccurrence(weekday, startTime, minHours) {
  for (let offset = 0; offset < 8; offset++) {
    const date = addDays(today, offset);
    if (weekdayOf(date) !== weekday) continue;
    // America/Sao_Paulo nao tem mais horario de verao: UTC-3 o ano todo.
    const start = new Date(`${date}T${startTime}-03:00`);
    if (start.getTime() - Date.now() >= minHours * 3600000) return date;
  }
  throw new Error(`sem ocorrencia de weekday ${weekday} em ${startTime}`);
}

const today = sql("SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date");

// ---------- Cenario (repetivel: limpa o que o walk anterior deixou) ----------
sql(`
  DELETE FROM credit_transactions WHERE credit_id IN (
    SELECT id FROM credits
    WHERE student_id IN (SELECT id FROM students WHERE name LIKE 'Walk Aviso%')
  );
  DELETE FROM credits
    WHERE student_id IN (SELECT id FROM students WHERE name LIKE 'Walk Aviso%');
  DELETE FROM bookings
    WHERE student_id IN (SELECT id FROM students WHERE name LIKE 'Walk Aviso%');
  DELETE FROM fixed_enrollments
    WHERE student_id IN (SELECT id FROM students WHERE name LIKE 'Walk Aviso%');
  DELETE FROM students WHERE name LIKE 'Walk Aviso%';
`);

// A turma de quarta 09:30 fica a mais de 24h daqui: o aviso gera credito.
const slotRow = sql(
  "SELECT id || '|' || weekday || '|' || start_time FROM class_slots WHERE weekday = 4 AND start_time = '09:30' AND status = 'ATIVA' LIMIT 1",
);
if (!slotRow) throw new Error("turma de quarta 09:30 nao encontrada no seed");
const [slotId, slotWeekdayText, startTime] = slotRow.split("|");
const sessionDate = nextOccurrence(Number(slotWeekdayText), startTime, 26);
const pastDate = addDays(sessionDate, -7);

sql(`
  INSERT INTO students (name, phone, email, birth_date, enrollment_date, status)
  VALUES ('Walk Aviso 1', '11999990001', 'walk-aviso-1@yoguese.com', '1990-01-01', '${today}', 'ATIVO'),
         ('Walk Aviso Passado', '11999990002', 'walk-aviso-passado@yoguese.com', '1990-01-01', '${today}', 'ATIVO');
  INSERT INTO fixed_enrollments (student_id, class_slot_id, start_date, status)
  SELECT id, '${slotId}', '${addDays(today, -60)}', 'ATIVA'
  FROM students WHERE name IN ('Walk Aviso 1', 'Walk Aviso Passado');
  INSERT INTO class_sessions (class_slot_id, session_date, status)
  VALUES ('${slotId}', '${sessionDate}', 'AGENDADA'),
         ('${slotId}', '${pastDate}', 'AGENDADA')
  ON CONFLICT (class_slot_id, session_date) DO UPDATE SET status = 'AGENDADA';
`);

const studentId = sql("SELECT id FROM students WHERE name = 'Walk Aviso 1'");
const pastStudentId = sql("SELECT id FROM students WHERE name = 'Walk Aviso Passado'");
const pastSessionId = sql(
  `SELECT id FROM class_sessions WHERE class_slot_id = '${slotId}' AND session_date = '${pastDate}'`,
);

// O aviso da data passada existe, mas a tela nao deve oferecer a retirada.
sql(`
  INSERT INTO bookings (student_id, class_session_id, booking_type, status, cancelled_at, cancelled_by)
  VALUES ('${pastStudentId}', '${pastSessionId}', 'FIXED', 'CANCELADA', '${pastDate}T12:00:00-03:00', 'ALUNO')
  ON CONFLICT (student_id, class_session_id) WHERE booking_type = 'FIXED'
  DO UPDATE SET status = 'CANCELADA', cancelled_by = 'ALUNO';
`);

// ---------- Navegador ----------
const browser = await chromium.launch({ headless: true, channel: "msedge" });
const context = await browser.newContext({ viewport: DESKTOP });
context.setDefaultNavigationTimeout(90000);
context.setDefaultTimeout(45000);
const page = await context.newPage();

const consoleErrors = [];
const badResponses = [];
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});
page.on("pageerror", (error) => consoleErrors.push(String(error)));
page.on("response", (response) => {
  if (response.status() >= 400) badResponses.push(`${response.status()} ${response.url()}`);
});

async function shot(name) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}.running.png`, fullPage: true });
  console.log(`  captura: captures/${name}.running.png`);
}

function occurrenceUrl(date) {
  const params = new URLSearchParams({
    view: "dia",
    data: date,
    ocorrencia: `${slotId}|${date}`,
  });
  return `${BASE}/grade?${params.toString()}`;
}

// ---------- Login ----------
await page.goto(`${BASE}/login`, { waitUntil: "load" });
await page.fill('input[name="email"]', ADMIN.email);
await page.fill('input[name="password"]', ADMIN.password);
await page.locator('button[type="submit"]').click();
await page.waitForURL("**/grade", { timeout: 30000 });
await page.waitForLoadState("load");

// ---------- C12: registra e retira o aviso pela grade ----------
await page.goto(occurrenceUrl(sessionDate), { waitUntil: "load" });
await page.waitForSelector("#grade-aviso", { timeout: 30000 });
check(
  "a ocorrencia futura abre com o formulario de aviso",
  (await page.locator("#grade-aviso").count()) === 1,
  `ocorrencia ${sessionDate}`,
);

await page.selectOption("#grade-aviso", studentId);
await page.getByRole("button", { name: "Registrar aviso" }).click();
const noticeText = page.getByText(/Walk Aviso 1: cancelamento/);
await noticeText.waitFor({ state: "visible", timeout: 30000 });
await shot("credito-aviso-falta-aviso");

const creditBefore = Number(
  sql(`SELECT count(*) FROM credits WHERE student_id = '${studentId}' AND status = 'DISPONIVEL'`),
);
check(
  "o aviso registrado pela grade gerou o credito disponivel",
  creditBefore === 1,
  `${creditBefore} credito(s)`,
);

const noticeRow = page
  .locator("div.flex.flex-wrap")
  .filter({ hasText: "Walk Aviso 1:" });
check(
  "o aviso mostra o botao Retirar aviso antes do inicio da aula",
  (await noticeRow.getByRole("button", { name: "Retirar aviso" }).count()) === 1,
);

await noticeRow.getByRole("button", { name: "Retirar aviso" }).click();
await page
  .getByText("Aviso retirado: o aluno volta para a turma.")
  .waitFor({ state: "visible", timeout: 30000 });
await page.waitForTimeout(800);

check(
  "o aviso desaparece do painel depois da retirada",
  (await page.getByText(/Walk Aviso 1: cancelamento/).count()) === 0,
);
check(
  "o aluno volta para a lista de fixos da aula",
  (await page.locator(`a[href="/alunos/${studentId}"]`).count()) >= 1,
);
await shot("credito-aviso-falta-retirado");

const bookingsLeft = Number(
  sql(`SELECT count(*) FROM bookings WHERE student_id = '${studentId}'`),
);
const creditsLeft = Number(
  sql(`SELECT count(*) FROM credits WHERE student_id = '${studentId}'`),
);
check(
  "o registro do aviso e o credito saem do banco",
  bookingsLeft === 0 && creditsLeft === 0,
  `${bookingsLeft} reserva(s), ${creditsLeft} credito(s)`,
);

// ---------- T6: o botao nao aparece em data passada ----------
await page.goto(occurrenceUrl(pastDate), { waitUntil: "load" });
await page.getByText(/Walk Aviso Passado: cancelamento/).waitFor({
  state: "visible",
  timeout: 30000,
});
const pastRow = page
  .locator("div.flex.flex-wrap")
  .filter({ hasText: "Walk Aviso Passado:" });
check(
  "o aviso de uma data passada nao mostra o botao Retirar aviso",
  (await pastRow.getByRole("button", { name: "Retirar aviso" }).count()) === 0,
);
check(
  "a data passada aparece em modo de leitura",
  (await page.getByText(/Esta data já passou/).count()) === 1,
);
await shot("credito-aviso-falta-passado");

check(
  "o walk nao viu erro de console nem resposta 4xx/5xx",
  consoleErrors.length === 0 && badResponses.length === 0,
  [...consoleErrors, ...badResponses].slice(0, 3).join(" | "),
);

await browser.close();

const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length} pass, ${failed.length} fail`);
process.exit(failed.length === 0 ? 0 : 1);
