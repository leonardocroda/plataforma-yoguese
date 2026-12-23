// Walk de ponta a ponta da feature `area-aluno` (T43).
// Requer Docker (`yoguese-db`) e dev server em http://localhost:3001.
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "file:///C:/Users/leona/projects/plataforma-yoguese/node_modules/playwright-core/index.mjs";

const BASE = "http://localhost:3001";
const STUDENT_EMAIL = "walk-alu-student@yoguese.com";
const ORPHAN_EMAIL = "walk-alu-orphan@yoguese.com";
const CLASS_TYPE_NAME = "Superioga clássico";
const NEW_PASSWORD = "NovaSenhaWalkAlu#2026";
const OUT = resolve(".specs/features/area-aluno/captures");
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const results = [];

function check(name, ok, detail = "") {
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
}
function sql(query) {
  return execFileSync(
    "docker",
    ["exec", "yoguese-db", "psql", "-U", "test", "-d", "test", "-t", "-A", "-c", query],
    { encoding: "utf8" },
  ).trim();
}
function quote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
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
function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}
async function waitForSql(query, predicate, timeoutMs = 15000) {
  const started = Date.now();
  let last = "";
  while (Date.now() - started < timeoutMs) {
    last = sql(query);
    if (predicate(last)) return last;
    await sleep(250);
  }
  throw new Error(`condicao SQL nao atendida: ${query} => ${last}`);
}
function bodyText(page) {
  return page.locator("body").innerText();
}
function attachErrorCollectors(page, bucket) {
  page.on("console", (message) => {
    if (message.type() === "error") bucket.consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => bucket.consoleErrors.push(String(error)));
  page.on("response", (response) => {
    if (response.status() >= 400) {
      bucket.badResponses.push(`${response.status()} ${response.url()}`);
    }
  });
}
async function openDialog(page) {
  const dialog = page.locator("dialog[open]").last();
  await dialog.waitFor({ state: "visible", timeout: 15000 });
  return dialog;
}
async function captureFullPage(page, fileName) {
  const original = page.viewportSize() ?? MOBILE;
  const fullHeight = await page.evaluate(() =>
    Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight,
      document.documentElement.offsetHeight,
    ),
  );
  await page.setViewportSize({ width: original.width, height: Math.ceil(fullHeight) });
  await page.evaluate(() => {
    for (const portal of document.querySelectorAll("nextjs-portal")) {
      portal.dataset.walkDisplay = portal.style.display;
      portal.style.display = "none";
    }
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  try {
    await page.screenshot({
      path: resolve(OUT, fileName),
      fullPage: true,
    });
  } finally {
    await page.evaluate(() => {
      for (const portal of document.querySelectorAll("nextjs-portal")) {
        if (portal.dataset.walkDisplay !== undefined) {
          portal.style.display = portal.dataset.walkDisplay;
          delete portal.dataset.walkDisplay;
        }
      }
    });
    await page.setViewportSize(original);
    await page.evaluate(() => window.scrollTo(0, 0));
  }
}
async function submitLogin(page, email, password) {
  await page.locator('input[name="email"]').waitFor({ state: "visible" });
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(700);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.waitForFunction(() => {
    const button = document.querySelector('button[type="submit"]');
    return button !== null && !button.disabled;
  });
  await page.locator('button[type="submit"]').click();
}

const WEEKDAYS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const MONTH_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
function hourLabel(time) {
  const [hour, minute] = time.split(":");
  return minute && minute !== "00" ? `${hour}h${minute}` : `${hour}h`;
}
function formatWeekdayTime(date, time) {
  return `${WEEKDAYS[weekdayOf(date) - 1]}, ${hourLabel(time)}`;
}
function formatLongDate(date) {
  const [, month, day] = date.split("-").map(Number);
  return `${WEEKDAYS[weekdayOf(date) - 1]}, ${day} de ${MONTHS[month - 1]}`;
}
function formatDayMonth(date) {
  const [, month, day] = date.split("-").map(Number);
  return `${day} ${MONTH_SHORT[month - 1]}`;
}

mkdirSync(OUT, { recursive: true });

const today = sql("SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date");
const earlyDate = addDays(today, 4);
const lateMoment = studioMoment(3);
const lateHour = Number(lateMoment.time.slice(0, 2));
const lateStartTime = `${String(lateHour).padStart(2, "0")}:00:00`;
const lateEndTime =
  lateHour >= 23
    ? "23:59:59"
    : `${String(lateHour + 1).padStart(2, "0")}:00:00`;
const makeupDate = addDays(today, 2);
const creditExpiry = `${addDays(makeupDate, 1)}T23:59:59-03:00`;
const earlyExpiryLabel = formatDayMonth(addDays(earlyDate, 30));

const ids = Object.fromEntries(
  [
    "classType",
    "earlySlot",
    "lateSlot",
    "makeupSlot",
    "student",
    "creditOne",
    "creditTwo",
    "orphan",
  ].map((key) => [key, randomUUID()]),
);

// Limpa somente o cenario deste walk, na ordem das dependencias.
sql(`
  DELETE FROM credit_transactions WHERE credit_id IN (
    SELECT id FROM credits WHERE student_id IN (SELECT id FROM students WHERE email = '${STUDENT_EMAIL}')
  );
  DELETE FROM booking_credit_uses WHERE credit_id IN (
    SELECT id FROM credits WHERE student_id IN (SELECT id FROM students WHERE email = '${STUDENT_EMAIL}')
  ) OR booking_id IN (
    SELECT id FROM bookings WHERE student_id IN (SELECT id FROM students WHERE email = '${STUDENT_EMAIL}')
  );
  DELETE FROM credits WHERE student_id IN (SELECT id FROM students WHERE email = '${STUDENT_EMAIL}');
  DELETE FROM bookings WHERE student_id IN (SELECT id FROM students WHERE email = '${STUDENT_EMAIL}');
  DELETE FROM fixed_enrollments WHERE student_id IN (SELECT id FROM students WHERE email = '${STUDENT_EMAIL}');
  DELETE FROM students WHERE email = '${STUDENT_EMAIL}';
  DELETE FROM users WHERE email IN ('${STUDENT_EMAIL}', '${ORPHAN_EMAIL}');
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
    ('${ids.lateSlot}', '${ids.classType}', ${weekdayOf(lateMoment.date)}, '${lateStartTime}', '${lateEndTime}', 8, 'ATIVA'),
    ('${ids.makeupSlot}', '${ids.classType}', ${weekdayOf(makeupDate)}, '18:00:00', '19:00:00', 8, 'ATIVA');
  INSERT INTO students (id, name, phone, email, birth_date, enrollment_date, status)
  VALUES ('${ids.student}', 'Marina', '(11) 99999-8888', '${STUDENT_EMAIL}', '1990-05-10', '${today}', 'ATIVO');
  INSERT INTO fixed_enrollments (student_id, class_slot_id, start_date, status)
  VALUES
    ('${ids.student}', '${ids.earlySlot}', '${today}', 'ATIVA'),
    ('${ids.student}', '${ids.lateSlot}', '${today}', 'ATIVA');
  INSERT INTO credits (id, student_id, source, generated_at, expires_at, status, admin_label)
  VALUES
    ('${ids.creditOne}', '${ids.student}', 'CONCESSAO_MANUAL', now(), '${creditExpiry}'::timestamptz, 'DISPONIVEL', 'Walk ALU'),
    ('${ids.creditTwo}', '${ids.student}', 'CONCESSAO_MANUAL', now(), '${creditExpiry}'::timestamptz, 'DISPONIVEL', 'Walk ALU');
  INSERT INTO users (id, name, email, password_hash, role, must_change_password)
  SELECT '${ids.orphan}', 'Walk ALU Sem Vinculo', '${ORPHAN_EMAIL}', password_hash, 'ALUNO', false
  FROM users WHERE email = '${env("ADMIN_EMAIL")}';
`);

const browser = await chromium.launch({ headless: true, channel: "msedge" });
let adminContext;
let studentContext;
let failed = false;

try {
  const collector = { consoleErrors: [], badResponses: [] };

  adminContext = await browser.newContext({ viewport: DESKTOP });
  adminContext.setDefaultNavigationTimeout(120000);
  adminContext.setDefaultTimeout(60000);
  const adminPage = await adminContext.newPage();
  attachErrorCollectors(adminPage, collector);

  studentContext = await browser.newContext({
    viewport: MOBILE,
    deviceScaleFactor: 2,
  });
  studentContext.setDefaultNavigationTimeout(120000);
  studentContext.setDefaultTimeout(60000);
  const studentPage = await studentContext.newPage();
  attachErrorCollectors(studentPage, collector);

  // ---------- Admin libera acesso e nao reve a senha depois de recarregar ----------
  await adminPage.goto(`${BASE}/login`, { waitUntil: "load" });
  await submitLogin(adminPage, env("ADMIN_EMAIL"), env("ADMIN_PASSWORD"));
  await adminPage.waitForURL("**/grade", { timeout: 30000 });
  check("login ADMIN termina em /grade", new URL(adminPage.url()).pathname === "/grade");

  await adminPage.goto(`${BASE}/alunos/${ids.student}`, { waitUntil: "load" });
  const accessCard = adminPage.locator("#student-access");
  await accessCard.waitFor({ state: "visible" });
  await accessCard.getByRole("button", { name: "Liberar acesso" }).click();
  const status = accessCard.locator('[role="status"]');
  await status.waitFor({ state: "visible", timeout: 30000 });
  const codes = await status.locator("code").allTextContents();
  const loginEmail = codes[0]?.trim() ?? "";
  const temporaryPassword = codes[1]?.trim() ?? "";
  check(
    "liberar acesso mostra e-mail normalizado e senha temporaria uma vez",
    loginEmail === STUDENT_EMAIL && temporaryPassword.length >= 8 && (await status.innerText()).includes("Acesso liberado."),
  );
  const userRow = sql(
    `SELECT role || '|' || must_change_password || '|' || (password_hash <> ${quote(temporaryPassword)}) FROM users WHERE email = '${STUDENT_EMAIL}'`,
  );
  const linkRow = sql(
    `SELECT user_id IS NOT NULL FROM students WHERE id = '${ids.student}'`,
  );
  check(
    "liberar acesso cria ALUNO vinculado com apenas o hash e troca obrigatoria",
    userRow === "ALUNO|true|true" && linkRow === "t",
    userRow,
  );

  await adminPage.reload({ waitUntil: "load" });
  await adminPage.locator("#student-access").waitFor({ state: "visible" });
  await adminPage
    .locator("#student-access")
    .getByRole("button", { name: "Gerar nova senha temporária" })
    .waitFor({ state: "visible" });
  const reloadedAccessHtml = await adminPage.locator("#student-access").innerHTML();
  const reloadedBody = await bodyText(adminPage);
  check(
    "recarregar o detalhe depois de liberar acesso não exibe a senha temporária",
    !reloadedAccessHtml.includes(temporaryPassword) &&
      !reloadedBody.includes(temporaryPassword) &&
      (await adminPage.locator("#student-access").locator('input[readonly]').inputValue()) ===
        STUDENT_EMAIL,
  );

  await adminPage.goto(`${BASE}/aluno`, { waitUntil: "load" });
  await adminPage.waitForURL("**/grade", { timeout: 30000 }).catch(() => undefined);
  check("ADMIN não abre /aluno e volta para /grade", new URL(adminPage.url()).pathname === "/grade");

  // ---------- Aluno entra com senha temporaria e troca a senha ----------
  await studentPage.goto(`${BASE}/login`, { waitUntil: "load" });
  await submitLogin(studentPage, STUDENT_EMAIL, temporaryPassword);
  await studentPage.waitForURL("**/nova-senha", { timeout: 30000 });
  check("login com senha temporária obriga troca antes da Home", new URL(studentPage.url()).pathname === "/nova-senha");

  await studentPage.goto(`${BASE}/aluno`, { waitUntil: "load" });
  await studentPage.waitForURL("**/nova-senha", { timeout: 30000 }).catch(() => undefined);
  check("aluno com troca pendente não abre /aluno", new URL(studentPage.url()).pathname === "/nova-senha");

  await studentPage.waitForLoadState("networkidle").catch(() => undefined);
  await studentPage.waitForTimeout(500);
  await studentPage.fill("#nova-senha-input", NEW_PASSWORD);
  await studentPage.fill("#nova-senha-confirmacao", NEW_PASSWORD);
  await studentPage.getByRole("button", { name: "Salvar nova senha" }).click();
  await studentPage.waitForURL("**/aluno", { timeout: 30000 });
  await studentPage.getByRole("heading", { name: "Suas aulas fixas" }).waitFor();
  const mustChangeAfter = sql(
    `SELECT must_change_password FROM users WHERE email = '${STUDENT_EMAIL}'`,
  );
  check("criar nova senha entra na Home e encerra a troca obrigatória", mustChangeAfter === "f");

  const homeAtRest = await bodyText(studentPage);
  const creditsCardAtRest = await studentPage
    .locator('section[aria-label="Créditos de reposição"]')
    .innerText();
  const remainingFixedForms = await studentPage
    .locator('li input[name="classSlotId"]')
    .count();
  const ownVacancyLabels = await studentPage
    .locator('[role="img"][aria-label="7 vagas livres de 8"]')
    .count();
  check(
    "Home em repouso mostra saudação, 2 créditos, 2 aulas fixas e reposições vazias",
    homeAtRest.includes("Oi,") &&
      homeAtRest.includes("Marina") &&
      creditsCardAtRest.includes("2") &&
      creditsCardAtRest.includes("créditos de reposição") &&
      creditsCardAtRest.includes("Repor") &&
      remainingFixedForms === 2 &&
      ownVacancyLabels === 2 &&
      homeAtRest.includes("Nenhuma reposição marcada"),
  );

  await captureFullPage(studentPage, "guide-home-aluno.running.png");
  console.log("  captura: captures/guide-home-aluno.running.png");

  // ---------- Aluno nao abre /grade ----------
  await studentPage.goto(`${BASE}/grade`, { waitUntil: "load" });
  await studentPage.waitForURL("**/aluno", { timeout: 90000 });
  check(
    "aluno não abre /grade",
    new URL(studentPage.url()).pathname === "/aluno" &&
      !(await bodyText(studentPage)).includes("Agenda da semana"),
    new URL(studentPage.url()).pathname,
  );

  // ---------- Responsividade 390/1440 em todas as telas do aluno ----------
  const screens = [
    { path: "/aluno", ready: "Suas aulas fixas" },
    { path: "/aluno/calendario", ready: "Meu calendário" },
    { path: "/aluno/creditos", ready: "Meus créditos" },
    { path: "/aluno/perfil", ready: "Meu perfil" },
    { path: "/aluno/repor", ready: "Agendar reposição" },
  ];
  const overflowFailures = [];
  for (const viewport of [MOBILE, DESKTOP]) {
    await studentPage.setViewportSize(viewport);
    for (const screen of screens) {
      await studentPage.goto(`${BASE}${screen.path}`, { waitUntil: "load" });
      await studentPage
        .getByRole("heading", { name: screen.ready, exact: false })
        .first()
        .waitFor({ state: "visible" });
      await studentPage.waitForLoadState("networkidle").catch(() => undefined);
      const overflow = await studentPage.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (overflow > 1) {
        overflowFailures.push(`${screen.path}@${viewport.width}:${overflow}`);
      }
    }
  }
  check(
    "todas as telas do aluno em 390px e 1440px sem overflow horizontal",
    overflowFailures.length === 0,
    overflowFailures.join(", "),
  );

  // ---------- Agendar reposicao ----------
  await studentPage.setViewportSize(DESKTOP);
  await studentPage.goto(`${BASE}/aluno/repor`, { waitUntil: "load" });
  const optionItems = studentPage
    .locator("li")
    .filter({ hasText: CLASS_TYPE_NAME })
    .filter({ hasText: "Agendar reposição" });
  await optionItems.first().waitFor({ state: "visible", timeout: 90000 });
  const optionText = await optionItems.first().innerText();
  check(
    "opção de reposição mostra data, hora, modalidade e vagas por extenso",
    optionText.includes("18h") &&
      optionText.includes(CLASS_TYPE_NAME) &&
      optionText.includes("8 vagas livres de 8"),
    optionText.replaceAll("\n", " / "),
  );
  await optionItems.first().getByRole("button", { name: "Agendar reposição" }).click();
  let dialog = await openDialog(studentPage);
  const bookingDialogText = await dialog.innerText();
  check(
    "agendar reposição confirma o uso de 1 crédito antes de reservar",
    bookingDialogText.includes("Você usará 1 crédito de reposição para agendar esta aula."),
  );
  await dialog.getByRole("button", { name: "Confirmar reposição" }).click();
  const bookingFeedback = studentPage.locator('[role="status"][data-feedback="success"]');
  await bookingFeedback.waitFor({ state: "visible", timeout: 45000 });
  const bookingFeedbackText = await bookingFeedback.innerText();
  await waitForSql(
    `SELECT count(*) FROM bookings WHERE student_id = '${ids.student}' AND booking_type = 'MAKEUP' AND status = 'ATIVA'`,
    (value) => value === "1",
  );
  const reservedCount = sql(
    `SELECT count(*) FROM credits WHERE student_id = '${ids.student}' AND status = 'RESERVADO'`,
  );
  const creditUseCount = sql(
    `SELECT count(*) FROM booking_credit_uses WHERE credit_id IN (SELECT id FROM credits WHERE student_id = '${ids.student}')`,
  );
  check(
    "agendar reposição persiste reserva, crédito RESERVADO e vínculo de uso",
    reservedCount === "1" && creditUseCount === "1",
    `reservados=${reservedCount} usos=${creditUseCount}`,
  );

  const expectedBookingLine = `${formatLongDate(makeupDate)}, 18h`;
  await studentPage.goto(`${BASE}/aluno`, { waitUntil: "load" });
  await studentPage.getByRole("heading", { name: "Reposições marcadas" }).waitFor();
  const homeWithMakeup = await bodyText(studentPage);
  await studentPage.goto(`${BASE}/aluno/calendario`, { waitUntil: "load" });
  await studentPage.getByRole("heading", { name: "Próximas aulas" }).waitFor();
  const calendarWithMakeup = await bodyText(studentPage);
  check(
    "agendar reposição mostra data hora e modalidade e aparece na Home e no calendário",
    bookingFeedbackText.includes(formatLongDate(makeupDate)) &&
      bookingFeedbackText.includes("às 18h") &&
      bookingFeedbackText.includes(CLASS_TYPE_NAME) &&
      homeWithMakeup.includes(expectedBookingLine) &&
      homeWithMakeup.includes("18h") &&
      homeWithMakeup.includes(CLASS_TYPE_NAME) &&
      homeWithMakeup.includes("Cancelar reposição") &&
      calendarWithMakeup.includes(formatWeekdayTime(makeupDate, "18:00:00")) &&
      calendarWithMakeup.includes(CLASS_TYPE_NAME) &&
      calendarWithMakeup.includes("Reposição") &&
      calendarWithMakeup.includes("Agendada"),
  );

  // ---------- Cancelar reposicao com confirmacao e consequencias ----------
  await studentPage.goto(`${BASE}/aluno`, { waitUntil: "load" });
  const makeupHomeItem = studentPage
    .locator("li")
    .filter({ hasText: CLASS_TYPE_NAME })
    .filter({ hasText: "Cancelar reposição" })
    .first();
  await makeupHomeItem.getByRole("button", { name: "Cancelar reposição" }).click();
  dialog = await openDialog(studentPage);
  const cancelDialogText = await dialog.innerText();
  check(
    "cancelar reposição explica as consequências do crédito antes de confirmar",
    cancelDialogText.includes("Com 24 horas ou mais de antecedência") &&
      cancelDialogText.includes("Abaixo de 24 horas"),
  );
  await dialog.getByRole("button", { name: "Manter reposição" }).click();
  await sleep(300);
  check(
    "manter reposição fecha o diálogo sem alterar a reserva",
    sql(
      `SELECT status FROM bookings WHERE student_id = '${ids.student}' AND booking_type = 'MAKEUP' ORDER BY created_at DESC LIMIT 1`,
    ) === "ATIVA",
  );

  await makeupHomeItem.getByRole("button", { name: "Cancelar reposição" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar cancelamento" }).click();
  const cancelFeedback = studentPage.locator('[role="status"][data-feedback="success"]');
  await cancelFeedback.waitFor({ state: "visible", timeout: 45000 });
  const cancelFeedbackText = await cancelFeedback.innerText();
  await waitForSql(
    `SELECT status FROM bookings WHERE student_id = '${ids.student}' AND booking_type = 'MAKEUP' ORDER BY created_at DESC LIMIT 1`,
    (value) => value === "CANCELADA",
  );
  const returnedCredits = sql(
    `SELECT count(*) FROM credits WHERE student_id = '${ids.student}' AND status = 'DISPONIVEL' AND expires_at = '${creditExpiry}'::timestamptz`,
  );
  check(
    "cancelar reposição devolve o crédito Disponível com o vencimento original",
    cancelFeedbackText.includes("crédito voltou para Disponível") &&
      returnedCredits === "2",
    `disponiveis com vencimento original=${returnedCredits}`,
  );

  await studentPage.goto(`${BASE}/aluno`, { waitUntil: "load" });
  const homeAfterCancel = await bodyText(studentPage);
  await studentPage.goto(`${BASE}/aluno/calendario`, { waitUntil: "load" });
  const calendarAfterCancel = await bodyText(studentPage);
  await studentPage.goto(`${BASE}/aluno/creditos`, { waitUntil: "load" });
  const creditsAfterCancel = await bodyText(studentPage);
  check(
    "cancelar reposição mostra a consequência do crédito e atualiza Home calendário e créditos",
    homeAfterCancel.includes("Nenhuma reposição marcada") &&
      !homeAfterCancel.includes("Cancelar reposição") &&
      calendarAfterCancel.includes(CLASS_TYPE_NAME) &&
      calendarAfterCancel.includes("Cancelada") &&
      creditsAfterCancel.includes("2 créditos disponíveis") &&
      creditsAfterCancel.includes("Disponível"),
  );

  // ---------- Aviso >=24h e <24h ----------
  await studentPage.goto(`${BASE}/aluno`, { waitUntil: "load" });
  const fixedBySlot = (slotId) =>
    studentPage.locator("li").filter({
      has: studentPage.locator(`input[name="classSlotId"][value="${slotId}"]`),
    });
  const earlyItem = fixedBySlot(ids.earlySlot);
  await earlyItem.waitFor({ state: "visible" });
  await earlyItem.getByRole("button", { name: "Avisar que não vou" }).click();
  dialog = await openDialog(studentPage);
  const noticeDialogText = await dialog.innerText();
  check(
    "aviso pede confirmação exata antes de alterar a aula",
    noticeDialogText.includes("Você deseja avisar que não poderá comparecer a esta aula?"),
  );
  await dialog.getByRole("button", { name: "Confirmar aviso" }).click();
  await waitForSql(
    `SELECT count(*) FROM bookings WHERE student_id = '${ids.student}' AND booking_type = 'FIXED' AND status = 'CANCELADA'`,
    (value) => value === "1",
  );
  const generatedCredit = sql(
    `SELECT count(*) FROM credits WHERE student_id = '${ids.student}' AND source = 'CANCELAMENTO_AULA_FIXA'`,
  );
  const earlyExpirySql = sql(
    `SELECT (expires_at AT TIME ZONE 'America/Sao_Paulo')::date FROM credits WHERE student_id = '${ids.student}' AND source = 'CANCELAMENTO_AULA_FIXA' LIMIT 1`,
  );
  check(
    "aviso com 24h ou mais registra CANCELADA e gera 1 crédito com vencimento em 30 dias",
    generatedCredit === "1" && earlyExpirySql === addDays(earlyDate, 30),
    `creditos=${generatedCredit} vencimento=${earlyExpirySql}`,
  );

  await studentPage.reload({ waitUntil: "load" });
  const homeAfterEarlyNotice = await bodyText(studentPage);
  check(
    "Home mostra aviso registrado desabilitado e a mensagem com o vencimento computado",
    homeAfterEarlyNotice.includes(
      `Aviso registrado. Você ganhou 1 crédito de reposição, válido até ${earlyExpiryLabel}.`,
    ) &&
      (await studentPage.getByRole("button", { name: "Aviso registrado" }).count()) >= 1,
  );

  const lateItem = fixedBySlot(ids.lateSlot);
  await lateItem.waitFor({ state: "visible" });
  await lateItem.getByRole("button", { name: "Avisar que não vou" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar aviso" }).click();
  await waitForSql(
    `SELECT count(*) FROM bookings WHERE student_id = '${ids.student}' AND booking_type = 'FIXED' AND status = 'FALTA'`,
    (value) => value === "1",
  );
  const afterLateSql = sql(
    `SELECT count(*) FROM credits WHERE student_id = '${ids.student}'`,
  );
  check(
    "aviso abaixo de 24h registra FALTA sem gerar crédito",
    afterLateSql === "3",
    `creditos=${afterLateSql}`,
  );

  await studentPage.reload({ waitUntil: "load" });
  const homeAfterNotices = await bodyText(studentPage);
  const disabledNoticeButtons = await studentPage
    .getByRole("button", { name: "Aviso registrado" })
    .count();
  check(
    "Home após os dois avisos mostra 3 créditos, mensagens e nenhuma retirada de aviso",
    homeAfterNotices.includes(
      "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
    ) &&
      disabledNoticeButtons === 2 &&
      homeAfterNotices.includes("3") &&
      homeAfterNotices.includes("créditos de reposição") &&
      homeAfterNotices.includes("Nenhuma reposição marcada") &&
      !homeAfterNotices.includes("Retirar aviso"),
  );

  await studentPage.setViewportSize(MOBILE);
  await captureFullPage(studentPage, "guide-home-aviso.running.png");
  console.log("  captura: captures/guide-home-aviso.running.png");

  // ---------- Sair, senha temporaria antiga invalida e sessao orfa ----------
  await studentPage.getByRole("button", { name: "Sair" }).first().click();
  await studentPage.waitForURL("**/login", { timeout: 30000 });
  check("Sair encerra a sessão do aluno e volta para /login", new URL(studentPage.url()).pathname === "/login");

  await submitLogin(studentPage, STUDENT_EMAIL, temporaryPassword);
  const invalidAlert = studentPage.locator('[role="alert"]').filter({
    hasText: "E-mail ou senha inválidos",
  });
  await invalidAlert.waitFor({ state: "visible", timeout: 30000 });
  check(
    "senha temporária antiga deixa de funcionar depois da nova senha",
    (await invalidAlert.innerText()).includes("E-mail ou senha inválidos") &&
      new URL(studentPage.url()).pathname === "/login",
  );

  await submitLogin(studentPage, ORPHAN_EMAIL, env("ADMIN_PASSWORD"));
  await studentPage.waitForURL("**/aluno", { timeout: 30000 });
  await studentPage.getByRole("heading", { name: "Acesso indisponível" }).waitFor();
  const orphanText = await bodyText(studentPage);
  check(
    "sessão órfã de ALUNO é recusada sem dados de aluno",
    orphanText.includes("Acesso indisponível") &&
      orphanText.includes("Este acesso ainda não está ligado a um aluno. Fale com o estúdio.") &&
      !orphanText.includes("Marina") &&
      !orphanText.includes("Suas aulas fixas"),
  );
  await studentPage.getByRole("button", { name: "Sair" }).click();
  await studentPage.waitForURL("**/login", { timeout: 30000 });
  check("Sair da recusa órfã volta para /login", new URL(studentPage.url()).pathname === "/login");

  check(
    "sem pageerror e sem resposta 4xx/5xx inesperada",
    collector.consoleErrors.length === 0 && collector.badResponses.length === 0,
    [...collector.consoleErrors, ...collector.badResponses].join(" | "),
  );
} catch (error) {
  failed = true;
  console.error(error);
  check("walk executou sem exceção", false, String(error));
} finally {
  if (adminContext) await adminContext.close();
  if (studentContext) await studentContext.close();
  await browser.close();
}

const failedChecks = results.filter((result) => !result.ok);
console.log(`\n${results.length - failedChecks.length}/${results.length} checks PASS`);
if (failed || failedChecks.length > 0) process.exit(1);
