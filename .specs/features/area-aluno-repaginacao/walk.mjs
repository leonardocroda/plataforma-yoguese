// Walk de ponta a ponta da feature `area-aluno-repaginacao` (T34).
// Requer Docker (`yoguese-db`) e inicia o dev server local em http://localhost:3001 se necessário.
import { randomUUID } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "file:///C:/Users/leona/projects/plataforma-yoguese/node_modules/playwright-core/index.mjs";

const BASE = process.env.WALK_BASE ?? "http://localhost:3001";
const FEATURE = ".specs/features/area-aluno-repaginacao";
const OUT = resolve(FEATURE, "captures");
const STUDENT_EMAIL = "walk-repag-student@yoguese.com";
const ORPHAN_EMAIL = "walk-repag-orphan@yoguese.com";
const OTHER_EMAIL = "walk-repag-other@yoguese.com";
const STUDENT_NAME = "Marina Walk Repag";
const OTHER_NAME = "Outra Aluna Walk Repag";
const OTHER_PHONE = "(11) 98888-7777";
const NEW_PASSWORD = "WalkRepagNovaSenha#2026";
const TYPE_PREFIX = "WALK Repag ";
const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 900 };
const WIDTHS = [320, 360, 390, 768, 1024, 1280, 1440];
const CAPTURES = [
  "home-mobile.running.png",
  "home-desktop.running.png",
  "menu-avatar-mobile.running.png",
  "creditos-mobile.running.png",
  "perfil-mobile.running.png",
  "agendar-aula-mobile.running.png",
  "calendario-dia-mobile.running.png",
  "calendario-dia-desktop.running.png",
  "calendario-semana-mobile.running.png",
  "calendario-semana-desktop.running.png",
  "calendario-mes-mobile.running.png",
  "calendario-mes-desktop.running.png",
  "calendario-erro-mobile.running.png",
];
const results = [];
let failed = false;

function check(name, ok, detail = "") {
  results.push({ name, ok: Boolean(ok), detail });
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
}
function sql(query) {
  return execFileSync(
    "docker",
    ["exec", "yoguese-db", "psql", "-U", "test", "-d", "test", "-t", "-A", "-v", "ON_ERROR_STOP=1", "-c", query],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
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
function tableExists(name) {
  return sql(`SELECT to_regclass('public.${name}') IS NOT NULL`) === "t";
}
function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}
let ownedDevServer = null;
function devServerPort() {
  const url = new URL(BASE);
  return url.port || (url.protocol === "https:" ? "443" : "80");
}
async function loginStatus() {
  try {
    const response = await fetch(`${BASE}/login`, { redirect: "manual" });
    return response.status;
  } catch {
    return 0;
  }
}
function stopDevServerOnPort(port) {
  if (process.platform === "win32") {
    const script = `
$conns = Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue
foreach ($conn in $conns) {
  $owner = $conn.OwningProcess
  $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$owner"
  taskkill /PID $owner /T /F 2>$null | Out-Null
  if ($proc.ParentProcessId) { taskkill /PID $($proc.ParentProcessId) /T /F 2>$null | Out-Null }
}`;
    try {
      execFileSync("powershell", ["-NoProfile", "-Command", script], { stdio: "ignore" });
    } catch {
      // Best effort: the port may already be free.
    }
    return;
  }
  try {
    execFileSync("bash", ["-lc", `lsof -ti tcp:${port} | xargs -r kill -9`], { stdio: "ignore" });
  } catch {
    // Best effort: the port may already be free.
  }
}
function stopOwnedDevServer() {
  if (!ownedDevServer) return;
  const pid = ownedDevServer.pid;
  ownedDevServer = null;
  try {
    if (process.platform === "win32") {
      execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      process.kill(pid, "SIGKILL");
    }
  } catch {
    // The server may already have exited.
  }
}
async function ensureDevServer() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if ((await loginStatus()) === 200) return;
    await sleep(500);
  }
  const port = devServerPort();
  stopDevServerOnPort(port);
  await sleep(500);
  const nextBin = resolve("node_modules/next/dist/bin/next");
  ownedDevServer = spawn(process.execPath, [nextBin, "dev", "--port", port], {
    cwd: process.cwd(),
    stdio: "ignore",
    windowsHide: true,
    detached: process.platform !== "win32",
  });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    await sleep(1000);
    if ((await loginStatus()) === 200) return;
    if (ownedDevServer.exitCode !== null) break;
  }
  throw new Error(`dev server não respondeu 200 em ${BASE}/login na porta ${port}`);
}
function addDays(date, amount) {
  const stamp = new Date(`${date}T12:00:00Z`).getTime() + amount * 86400000;
  return new Date(stamp).toISOString().slice(0, 10);
}
function weekdayOf(date) {
  return new Date(`${date}T12:00:00Z`).getUTCDay() + 1;
}
function mondayOf(date) {
  const weekday = weekdayOf(date);
  const offset = (weekday - 2 + 7) % 7;
  return addDays(date, -offset);
}
function studioDateTime(target) {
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
function futureSlotMoment(hoursAhead) {
  const target = new Date(Date.now() + hoursAhead * 3600000);
  const { date, time } = studioDateTime(target);
  let startTime = time;
  if (startTime >= "22:30:00") startTime = "23:00:00";
  const endTarget = new Date(target.getTime() + 45 * 60000);
  const endParts = studioDateTime(endTarget);
  let endTime = endParts.date === date ? endParts.time : "23:59:59";
  if (endTime <= startTime) endTime = "23:59:59";
  return { date, startTime, endTime };
}
function hourLabel(time) {
  const [hour, minute] = time.split(":");
  return minute && minute !== "00" ? `${hour}h${minute}` : `${hour}h`;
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
function formatLongDate(date) {
  const [, month, day] = date.split("-").map(Number);
  return `${WEEKDAYS[weekdayOf(date) - 1]}, ${day} de ${MONTHS[month - 1]}`;
}
function formatDayMonth(date) {
  const [, month, day] = date.split("-").map(Number);
  return `${day} ${MONTH_SHORT[month - 1]}`;
}
function formatWeekdayTime(date, time) {
  return `${WEEKDAYS[weekdayOf(date) - 1]}, ${hourLabel(time)}`;
}
function idsFromCsv(value) {
  return value ? value.split(",").filter(Boolean) : [];
}
function sqlDateArray(dates) {
  return dates.map((date) => quote(date)).join(",");
}
async function waitForSql(query, predicate, timeoutMs = 20000) {
  const started = Date.now();
  let last = "";
  while (Date.now() - started < timeoutMs) {
    last = sql(query);
    if (predicate(last)) return last;
    await sleep(200);
  }
  throw new Error(`condição SQL não atendida: ${query} => ${last}`);
}
function attachCollectors(page, bucket) {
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
async function bodyText(page) {
  return page.locator("body").innerText();
}
async function openDialog(page) {
  const dialog = page.locator("dialog[open]").last();
  await dialog.waitFor({ state: "visible", timeout: 15000 });
  return dialog;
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
    await page.screenshot({ path: resolve(OUT, fileName), fullPage: true });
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
  const bytes = readFileSync(resolve(OUT, fileName));
  const width = bytes.readUInt32BE(16);
  check(
    `captura ${fileName} existe com largura ${original.width}px`,
    statSync(resolve(OUT, fileName)).size > 1000 && width === original.width,
    `${width}px`,
  );
}
async function gotoPath(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: "load" });
}
async function waitStudentPage(page) {
  await page.locator('[data-student-page="true"]').first().waitFor({ state: "visible", timeout: 120000 });
}
async function waitCalendar(page, view, state = "loaded") {
  await page
    .locator(`[data-student-calendar-frame="true"][data-calendar-state="${state}"]`)
    .waitFor({ state: "visible", timeout: 120000 });
  if (state === "loaded" && view) {
    await page.locator(`[data-calendar-view="${view}"]`).waitFor({ state: "visible", timeout: 30000 });
  }
}
function calendarParams(page) {
  const url = new URL(page.url());
  return {
    path: url.pathname,
    view: url.searchParams.get("view"),
    data: url.searchParams.get("data"),
  };
}
async function waitCalendarChange(page, view, match) {
  await page.waitForFunction(
    ({ view, match }) => {
      const url = new URL(window.location.href);
      const data = url.searchParams.get("data") ?? "";
      const state = document.querySelector(
        '[data-student-calendar-frame="true"][data-calendar-state="loaded"]',
      );
      if (url.pathname !== "/aluno/calendario") return false;
      if (url.searchParams.get("view") !== view) return false;
      if (match.kind === "eq" && data !== match.data) return false;
      if (match.kind === "monthLt" && !(data.slice(0, 7) < match.month)) return false;
      if (match.kind === "monthEq" && data.slice(0, 7) !== match.month) return false;
      return Boolean(state && document.querySelector(`[data-calendar-view="${view}"]`));
    },
    { view, match },
    { timeout: 45000 },
  );
  await waitCalendar(page, view);
}
function hasInternalLeak(text) {
  return new RegExp(
    [
      "does not exist",
      "__walk_repag_hidden",
      "walk_repag_backup",
      "relation .* does not exist",
      "TypeError:",
      "ReferenceError:",
      "stack trace",
      "postgres",
      "drizzle",
    ].join("|"),
    "i",
  ).test(text);
}
async function withRenamedTable(table, fn) {
  const hidden = `${table}__walk_repag_hidden`;
  sql(`ALTER TABLE "${table}" RENAME TO "${hidden}"`);
  try {
    return await fn();
  } finally {
    if (tableExists(hidden)) {
      if (!tableExists(table)) sql(`ALTER TABLE "${hidden}" RENAME TO "${table}"`);
    }
  }
}
function dayCard(page, label) {
  return page.locator('article[data-calendar-card="day"]').filter({ hasText: label }).first();
}
function weekCard(page, label) {
  return page.locator('article[data-calendar-card="week"]').filter({ hasText: label }).first();
}
async function expectNoCardControls(card) {
  return {
    notice: await card.getByRole("button", { name: "Avisar que não vou" }).count(),
    cancel: await card.getByRole("button", { name: "Cancelar aula extra" }).count(),
    book: await card.getByRole("button", { name: "Agendar" }).count(),
  };
}

// ---------------------------------------------------------------------------
// Estado de banco: backups temporarios restaurados sempre no finally.
// ---------------------------------------------------------------------------
function restoreHiddenTables() {
  for (const table of ["fixed_enrollments", "credits", "plans", "class_slots"]) {
    const hidden = `${table}__walk_repag_hidden`;
    if (tableExists(hidden) && !tableExists(table)) {
      sql(`ALTER TABLE "${hidden}" RENAME TO "${table}"`);
    }
  }
}
function restoreStaleBackups() {
  if (tableExists("walk_repag_backup_slots")) {
    sql(`UPDATE class_slots cs SET status = b.status FROM walk_repag_backup_slots b WHERE cs.id = b.id`);
  }
  if (tableExists("walk_repag_backup_sessions")) {
    sql(`UPDATE class_sessions cs SET status = b.status FROM walk_repag_backup_sessions b WHERE cs.id = b.id`);
  }
  if (tableExists("walk_repag_backup_holidays")) {
    sql(`TRUNCATE holidays; INSERT INTO holidays SELECT * FROM walk_repag_backup_holidays`);
  }
  if (tableExists("walk_repag_backup_closures")) {
    sql(`TRUNCATE studio_closures; INSERT INTO studio_closures SELECT * FROM walk_repag_backup_closures`);
  }
  sql(`
    DROP TABLE IF EXISTS walk_repag_backup_slots;
    DROP TABLE IF EXISTS walk_repag_backup_sessions;
    DROP TABLE IF EXISTS walk_repag_backup_holidays;
    DROP TABLE IF EXISTS walk_repag_backup_closures;
  `);
}
function cleanupWalkFixtures() {
  const studentEmails = sqlDateArray([STUDENT_EMAIL, OTHER_EMAIL]);
  const typeLike = quote(`${TYPE_PREFIX}%`);
  sql(`
    DELETE FROM credit_transactions WHERE credit_id IN (
      SELECT id FROM credits WHERE student_id IN (SELECT id FROM students WHERE email IN (${studentEmails}))
    );
    DELETE FROM booking_credit_uses WHERE credit_id IN (
      SELECT id FROM credits WHERE student_id IN (SELECT id FROM students WHERE email IN (${studentEmails}))
    ) OR booking_id IN (
      SELECT id FROM bookings WHERE student_id IN (SELECT id FROM students WHERE email IN (${studentEmails}))
    );
    DELETE FROM credits WHERE student_id IN (SELECT id FROM students WHERE email IN (${studentEmails}));
    DELETE FROM bookings WHERE student_id IN (SELECT id FROM students WHERE email IN (${studentEmails}));
    DELETE FROM fixed_enrollments WHERE student_id IN (SELECT id FROM students WHERE email IN (${studentEmails}));
    DELETE FROM students WHERE email IN (${studentEmails});
    DELETE FROM users WHERE email IN (${quote(STUDENT_EMAIL)}, ${quote(ORPHAN_EMAIL)});
    DELETE FROM class_date_blocks WHERE class_slot_id IN (
      SELECT s.id FROM class_slots s INNER JOIN class_types t ON t.id = s.class_type_id WHERE t.name LIKE ${typeLike}
    );
    DELETE FROM class_sessions WHERE class_slot_id IN (
      SELECT s.id FROM class_slots s INNER JOIN class_types t ON t.id = s.class_type_id WHERE t.name LIKE ${typeLike}
    );
    DELETE FROM class_slots WHERE class_type_id IN (SELECT id FROM class_types WHERE name LIKE ${typeLike});
    DELETE FROM class_types WHERE name LIKE ${typeLike};
  `);
  if (tableExists("holidays")) {
    sql(`DELETE FROM holidays WHERE name = 'Feriado WALK Repag'`);
  }
  if (tableExists("studio_closures")) {
    sql(`DELETE FROM studio_closures WHERE reason = 'Recesso WALK Repag'`);
  }
}
function restoreBaselineAndCleanup() {
  restoreHiddenTables();
  try {
    if (tableExists("walk_repag_backup_slots")) {
      sql(`UPDATE class_slots cs SET status = b.status FROM walk_repag_backup_slots b WHERE cs.id = b.id`);
    }
    if (tableExists("walk_repag_backup_sessions")) {
      sql(`UPDATE class_sessions cs SET status = b.status FROM walk_repag_backup_sessions b WHERE cs.id = b.id`);
    }
    if (tableExists("walk_repag_backup_holidays")) {
      sql(`TRUNCATE holidays; INSERT INTO holidays SELECT * FROM walk_repag_backup_holidays`);
    }
    if (tableExists("walk_repag_backup_closures")) {
      sql(`TRUNCATE studio_closures; INSERT INTO studio_closures SELECT * FROM walk_repag_backup_closures`);
    }
  } catch (error) {
    console.error("Falha ao restaurar backups:", error);
  }
  try {
    cleanupWalkFixtures();
  } catch (error) {
    console.error("Falha ao limpar fixtures:", error);
  }
  try {
    sql(`
      DROP TABLE IF EXISTS walk_repag_backup_slots;
      DROP TABLE IF EXISTS walk_repag_backup_sessions;
      DROP TABLE IF EXISTS walk_repag_backup_holidays;
      DROP TABLE IF EXISTS walk_repag_backup_closures;
    `);
  } catch (error) {
    console.error("Falha ao remover backups:", error);
  }
}

mkdirSync(OUT, { recursive: true });
restoreHiddenTables();
restoreStaleBackups();
cleanupWalkFixtures();

const today = sql("SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date");
const baseMonday = addDays(mondayOf(today), 14);
const earlyDate = baseMonday;
const noticedEarlyDate = addDays(baseMonday, 1);
const eligibleDate = addDays(baseMonday, 2);
const experimentalDate = addDays(baseMonday, 3);
const singleDate = addDays(baseMonday, 4);
const blockedOwnDate = addDays(baseMonday, 5);
const holidayDate = addDays(baseMonday, 6);
const closureDate = addDays(baseMonday, 7);
const studioCancelledOwnDate = addDays(baseMonday, 8);
const blockedNonOwnDate = addDays(baseMonday, 9);
const cancelledNonOwnDate = addDays(baseMonday, 10);
const homeNoticeDate = addDays(today, 4);
const homeCancelDate = addDays(today, 5);
const fillerDate = addDays(today, 6);
const makeupEarlyDate = addDays(today, 3);
const historicalDate = addDays(today, -6);
const farPast = "2019-06-15";
const farFuture = addDays(today, 210);

const lateMoment = futureSlotMoment(2);
const noticedLateMoment = futureSlotMoment(1.25);
const lateMakeupMoment = futureSlotMoment(1.75);
const lateDate = lateMoment.date;
const noticedLateDate = noticedLateMoment.date;
const lateMakeupDate = lateMakeupMoment.date;

const slotLabels = {
  earlyFixed: "Fixa Cedo",
  lateFixed: "Fixa Perto",
  noticedEarlyFixed: "Fixa Aviso Cedo",
  noticedLateFixed: "Fixa Aviso Perto",
  homeNoticeFixed: "Fixa Home",
  historicalFixed: "Fixa Historica",
  blockedOwnFixed: "Fixa Bloqueada",
  holidayOwnFixed: "Fixa Feriado",
  closureOwnFixed: "Fixa Recesso",
  studioCancelledOwnFixed: "Fixa Cancelada Estudio",
  nonOwnNeutral: "Estudio Neutro",
  blockedNonOwn: "Estudio Bloqueado",
  cancelledNonOwn: "Estudio Cancelado",
  makeupEarlyExtra: "Extra Cedo",
  makeupLateExtra: "Extra Perto",
  homeCancelExtra: "Extra Home",
  experimentalExtra: "Extra Experimental",
  singleExtra: "Extra Avulsa",
  eligibleTarget: "Opcao Alvo",
  eligibleOther: "Opcao Alternativa",
  filler1: "Estudio Filler 1",
  filler2: "Estudio Filler 2",
  filler3: "Estudio Filler 3",
  filler4: "Estudio Filler 4",
};
const slotName = (key) => `${TYPE_PREFIX}${slotLabels[key]}`;
const slotDefs = {
  earlyFixed: { weekday: weekdayOf(earlyDate), startTime: "19:00:00", endTime: "20:00:00" },
  lateFixed: { weekday: weekdayOf(lateDate), startTime: lateMoment.startTime, endTime: lateMoment.endTime },
  noticedEarlyFixed: { weekday: weekdayOf(noticedEarlyDate), startTime: "18:00:00", endTime: "19:00:00" },
  noticedLateFixed: { weekday: weekdayOf(noticedLateDate), startTime: noticedLateMoment.startTime, endTime: noticedLateMoment.endTime },
  homeNoticeFixed: { weekday: weekdayOf(homeNoticeDate), startTime: "09:00:00", endTime: "10:00:00" },
  historicalFixed: { weekday: weekdayOf(historicalDate), startTime: "10:00:00", endTime: "11:00:00" },
  blockedOwnFixed: { weekday: weekdayOf(blockedOwnDate), startTime: "11:00:00", endTime: "12:00:00" },
  holidayOwnFixed: { weekday: weekdayOf(holidayDate), startTime: "12:00:00", endTime: "13:00:00" },
  closureOwnFixed: { weekday: weekdayOf(closureDate), startTime: "13:00:00", endTime: "14:00:00" },
  studioCancelledOwnFixed: { weekday: weekdayOf(studioCancelledOwnDate), startTime: "14:00:00", endTime: "15:00:00" },
  nonOwnNeutral: { weekday: weekdayOf(earlyDate), startTime: "17:00:00", endTime: "18:00:00" },
  blockedNonOwn: { weekday: weekdayOf(blockedNonOwnDate), startTime: "16:00:00", endTime: "17:00:00" },
  cancelledNonOwn: { weekday: weekdayOf(cancelledNonOwnDate), startTime: "15:00:00", endTime: "16:00:00" },
  makeupEarlyExtra: { weekday: weekdayOf(makeupEarlyDate), startTime: "18:00:00", endTime: "19:00:00" },
  makeupLateExtra: { weekday: weekdayOf(lateMakeupDate), startTime: lateMakeupMoment.startTime, endTime: lateMakeupMoment.endTime },
  homeCancelExtra: { weekday: weekdayOf(homeCancelDate), startTime: "17:00:00", endTime: "18:00:00" },
  experimentalExtra: { weekday: weekdayOf(experimentalDate), startTime: "18:00:00", endTime: "19:00:00" },
  singleExtra: { weekday: weekdayOf(singleDate), startTime: "18:00:00", endTime: "19:00:00" },
  eligibleTarget: { weekday: weekdayOf(eligibleDate), startTime: "18:00:00", endTime: "19:00:00" },
  eligibleOther: { weekday: weekdayOf(eligibleDate), startTime: "19:00:00", endTime: "20:00:00" },
  filler1: { weekday: weekdayOf(fillerDate), startTime: "08:00:00", endTime: "09:00:00" },
  filler2: { weekday: weekdayOf(fillerDate), startTime: "09:00:00", endTime: "10:00:00" },
  filler3: { weekday: weekdayOf(fillerDate), startTime: "10:00:00", endTime: "11:00:00" },
  filler4: { weekday: weekdayOf(fillerDate), startTime: "11:00:00", endTime: "12:00:00" },
};

const ids = {
  student: randomUUID(),
  otherStudent: randomUUID(),
  orphan: randomUUID(),
  creditAvail1: randomUUID(),
  creditAvail2: randomUUID(),
  creditMakeupEarly: randomUUID(),
  creditMakeupLate: randomUUID(),
  creditHomeCancel: randomUUID(),
  bookingNoticedEarly: randomUUID(),
  bookingNoticedLate: randomUUID(),
  bookingMakeupEarly: randomUUID(),
  bookingMakeupLate: randomUUID(),
  bookingHomeCancel: randomUUID(),
  bookingExperimental: randomUUID(),
  bookingSingle: randomUUID(),
  holiday: randomUUID(),
  closure: randomUUID(),
  blockOwn: randomUUID(),
  blockNonOwn: randomUUID(),
};
for (const key of Object.keys(slotDefs)) {
  ids[`type_${key}`] = randomUUID();
  ids[`slot_${key}`] = randomUUID();
  ids[`enroll_${key}`] = randomUUID();
}
for (const key of [
  "noticedEarly",
  "noticedLate",
  "historical",
  "blockedOwn",
  "holidayOwn",
  "closureOwn",
  "studioCancelled",
  "blockedNonOwn",
  "cancelledNonOwn",
  "makeupEarly",
  "makeupLate",
  "homeCancel",
  "experimental",
  "single",
  "eligibleTarget",
  "eligibleOther",
  "nonOwnNeutral",
]) {
  ids[`session_${key}`] = randomUUID();
}
ids.enroll_other = randomUUID();

const availableExpiry = `${addDays(baseMonday, 12)}T23:59:59-03:00`;
const extraCreditExpiry = (date) => `${addDays(date, 30)}T23:59:59-03:00`;
const ownCoverage = [
  ["earlyFixed", earlyDate, "ATIVA"],
  ["lateFixed", lateDate, "ATIVA"],
  ["noticedEarlyFixed", noticedEarlyDate, "ATIVA"],
  ["noticedLateFixed", noticedLateDate, "ATIVA"],
  ["homeNoticeFixed", homeNoticeDate, "ATIVA"],
  ["historicalFixed", historicalDate, "INATIVA"],
  ["blockedOwnFixed", blockedOwnDate, "ATIVA"],
  ["holidayOwnFixed", holidayDate, "ATIVA"],
  ["closureOwnFixed", closureDate, "ATIVA"],
  ["studioCancelledOwnFixed", studioCancelledOwnDate, "ATIVA"],
];
const sessionSpecs = {
  noticedEarly: ["noticedEarlyFixed", noticedEarlyDate, "AGENDADA"],
  noticedLate: ["noticedLateFixed", noticedLateDate, "AGENDADA"],
  historical: ["historicalFixed", historicalDate, "AGENDADA"],
  blockedOwn: ["blockedOwnFixed", blockedOwnDate, "AGENDADA"],
  holidayOwn: ["holidayOwnFixed", holidayDate, "AGENDADA"],
  closureOwn: ["closureOwnFixed", closureDate, "AGENDADA"],
  studioCancelled: ["studioCancelledOwnFixed", studioCancelledOwnDate, "CANCELADA"],
  blockedNonOwn: ["blockedNonOwn", blockedNonOwnDate, "AGENDADA"],
  cancelledNonOwn: ["cancelledNonOwn", cancelledNonOwnDate, "CANCELADA"],
  makeupEarly: ["makeupEarlyExtra", makeupEarlyDate, "AGENDADA"],
  makeupLate: ["makeupLateExtra", lateMakeupDate, "AGENDADA"],
  homeCancel: ["homeCancelExtra", homeCancelDate, "AGENDADA"],
  experimental: ["experimentalExtra", experimentalDate, "AGENDADA"],
  single: ["singleExtra", singleDate, "AGENDADA"],
  eligibleTarget: ["eligibleTarget", eligibleDate, "AGENDADA"],
  eligibleOther: ["eligibleOther", eligibleDate, "AGENDADA"],
  nonOwnNeutral: ["nonOwnNeutral", earlyDate, "AGENDADA"],
};

sql(`
  SELECT 1;
`);
sql(`
  CREATE TABLE walk_repag_backup_slots AS SELECT id, status FROM class_slots;
  CREATE TABLE walk_repag_backup_sessions AS SELECT id, status FROM class_sessions;
  CREATE TABLE walk_repag_backup_holidays AS TABLE holidays;
  CREATE TABLE walk_repag_backup_closures AS TABLE studio_closures;
  UPDATE class_slots SET status = 'INATIVA' WHERE status = 'ATIVA';
  UPDATE class_sessions SET status = 'AGENDADA' WHERE status <> 'AGENDADA';
  DELETE FROM holidays;
  DELETE FROM studio_closures;
`);

function seedFixtures() {
  for (const [key, def] of Object.entries(slotDefs)) {
    sql(`
      INSERT INTO class_types (id, name, status) VALUES (${quote(ids[`type_${key}`])}, ${quote(slotName(key))}, 'ATIVA');
      INSERT INTO class_slots (id, class_type_id, weekday, start_time, end_time, capacity, status)
      VALUES (${quote(ids[`slot_${key}`])}, ${quote(ids[`type_${key}`])}, ${def.weekday}, ${quote(def.startTime)}, ${quote(def.endTime)}, 8, 'ATIVA');
    `);
  }
  sql(`
    INSERT INTO students (id, name, phone, email, birth_date, enrollment_date, status, plan_id)
    VALUES (
      ${quote(ids.student)}, ${quote(STUDENT_NAME)}, '(11) 99999-8888', ${quote(STUDENT_EMAIL)}, '1990-05-10', ${quote(today)}, 'ATIVO',
      (SELECT id FROM plans ORDER BY id LIMIT 1)
    );
    INSERT INTO students (id, name, phone, email, birth_date, enrollment_date, status, plan_id)
    VALUES (
      ${quote(ids.otherStudent)}, ${quote(OTHER_NAME)}, ${quote(OTHER_PHONE)}, ${quote(OTHER_EMAIL)}, '1988-08-20', ${quote(today)}, 'ATIVO',
      (SELECT id FROM plans ORDER BY id LIMIT 1)
    );
  `);
  for (const [key, date, status] of ownCoverage) {
    sql(`
      INSERT INTO fixed_enrollments (id, student_id, class_slot_id, start_date, end_date, status)
      VALUES (${quote(ids[`enroll_${key}`])}, ${quote(ids.student)}, ${quote(ids[`slot_${key}`])}, ${quote(date)}, ${quote(addDays(date, 1))}, ${quote(status)});
    `);
  }
  sql(`
    INSERT INTO fixed_enrollments (id, student_id, class_slot_id, start_date, end_date, status)
    VALUES (${quote(ids.enroll_other)}, ${quote(ids.otherStudent)}, ${quote(ids.slot_nonOwnNeutral)}, ${quote(earlyDate)}, ${quote(addDays(earlyDate, 1))}, 'ATIVA');
  `);
  for (const [sessionKey, [slotKey, date, status]] of Object.entries(sessionSpecs)) {
    sql(`
      INSERT INTO class_sessions (id, class_slot_id, session_date, status)
      VALUES (${quote(ids[`session_${sessionKey}`])}, ${quote(ids[`slot_${slotKey}`])}, ${quote(date)}, ${quote(status)});
    `);
  }
  sql(`
    INSERT INTO holidays (id, date, name) VALUES (${quote(ids.holiday)}, ${quote(holidayDate)}, 'Feriado WALK Repag');
    INSERT INTO studio_closures (id, start_date, end_date, reason)
    VALUES (${quote(ids.closure)}, ${quote(closureDate)}, ${quote(closureDate)}, 'Recesso WALK Repag');
    INSERT INTO class_date_blocks (id, class_slot_id, session_date, reason)
    VALUES (${quote(ids.blockOwn)}, ${quote(ids.slot_blockedOwnFixed)}, ${quote(blockedOwnDate)}, 'Bloqueio WALK Repag');
    INSERT INTO class_date_blocks (id, class_slot_id, session_date, reason)
    VALUES (${quote(ids.blockNonOwn)}, ${quote(ids.slot_blockedNonOwn)}, ${quote(blockedNonOwnDate)}, 'Bloqueio WALK Repag');
  `);
  sql(`
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status, cancelled_at, cancelled_by)
    VALUES (${quote(ids.bookingNoticedEarly)}, ${quote(ids.student)}, ${quote(ids.session_noticedEarly)}, 'FIXED', 'CANCELADA', now(), 'ALUNO');
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status)
    VALUES (${quote(ids.bookingNoticedLate)}, ${quote(ids.student)}, ${quote(ids.session_noticedLate)}, 'FIXED', 'FALTA');
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status)
    VALUES (${quote(ids.bookingMakeupEarly)}, ${quote(ids.student)}, ${quote(ids.session_makeupEarly)}, 'MAKEUP', 'ATIVA');
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status)
    VALUES (${quote(ids.bookingMakeupLate)}, ${quote(ids.student)}, ${quote(ids.session_makeupLate)}, 'MAKEUP', 'ATIVA');
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status)
    VALUES (${quote(ids.bookingHomeCancel)}, ${quote(ids.student)}, ${quote(ids.session_homeCancel)}, 'MAKEUP', 'ATIVA');
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status)
    VALUES (${quote(ids.bookingExperimental)}, ${quote(ids.student)}, ${quote(ids.session_experimental)}, 'EXPERIMENTAL', 'ATIVA');
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status, access_channel)
    VALUES (${quote(ids.bookingSingle)}, ${quote(ids.student)}, ${quote(ids.session_single)}, 'SINGLE', 'ATIVA', 'STUDIO');
  `);
  sql(`
    INSERT INTO credits (id, student_id, source, generated_at, expires_at, status, admin_label)
    VALUES
      (${quote(ids.creditAvail1)}, ${quote(ids.student)}, 'CONCESSAO_MANUAL', now(), ${quote(availableExpiry)}::timestamptz, 'DISPONIVEL', 'Walk Repag'),
      (${quote(ids.creditAvail2)}, ${quote(ids.student)}, 'CONCESSAO_MANUAL', now(), ${quote(availableExpiry)}::timestamptz, 'DISPONIVEL', 'Walk Repag');
    INSERT INTO credits (id, student_id, source, generated_at, expires_at, status, used_booking_id, admin_label)
    VALUES
      (${quote(ids.creditMakeupEarly)}, ${quote(ids.student)}, 'CONCESSAO_MANUAL', now(), ${quote(extraCreditExpiry(makeupEarlyDate))}::timestamptz, 'RESERVADO', ${quote(ids.bookingMakeupEarly)}, 'Walk Repag'),
      (${quote(ids.creditMakeupLate)}, ${quote(ids.student)}, 'CONCESSAO_MANUAL', now(), ${quote(extraCreditExpiry(lateMakeupDate))}::timestamptz, 'RESERVADO', ${quote(ids.bookingMakeupLate)}, 'Walk Repag'),
      (${quote(ids.creditHomeCancel)}, ${quote(ids.student)}, 'CONCESSAO_MANUAL', now(), ${quote(extraCreditExpiry(homeCancelDate))}::timestamptz, 'RESERVADO', ${quote(ids.bookingHomeCancel)}, 'Walk Repag');
    INSERT INTO booking_credit_uses (booking_id, credit_id)
    VALUES
      (${quote(ids.bookingMakeupEarly)}, ${quote(ids.creditMakeupEarly)}),
      (${quote(ids.bookingMakeupLate)}, ${quote(ids.creditMakeupLate)}),
      (${quote(ids.bookingHomeCancel)}, ${quote(ids.creditHomeCancel)});
    INSERT INTO users (id, name, email, password_hash, role, must_change_password)
    SELECT ${quote(ids.orphan)}, 'Walk Repag Sem Vinculo', ${quote(ORPHAN_EMAIL)}, password_hash, 'ALUNO', false
    FROM users WHERE email = ${quote(env("ADMIN_EMAIL"))};
  `);
}
try {
  seedFixtures();
} catch (error) {
  restoreBaselineAndCleanup();
  console.error("Falha ao criar fixtures do walk:", error);
  process.exit(1);
}

check(
  "fixtures do walk criadas com agenda completa de 24 turmas ativas",
  sql(`SELECT count(*) FROM class_slots s INNER JOIN class_types t ON t.id = s.class_type_id WHERE t.name LIKE ${quote(`${TYPE_PREFIX}%`)} AND s.status = 'ATIVA'`) === "24",
);
check(
  "fixtures proprias cobrem creditos reservados, avisos e extras das duas faixas de horario",
  sql(`SELECT count(*) FROM bookings b INNER JOIN students s ON s.id = b.student_id WHERE s.email = ${quote(STUDENT_EMAIL)}`) === "7" &&
    ids.creditAvail1.length === 36 &&
    ids.creditAvail2.length === 36,
);

try {
  await ensureDevServer();
} catch (error) {
  stopOwnedDevServer();
  restoreBaselineAndCleanup();
  console.error("Falha ao preparar o dev server do walk:", error);
  process.exit(1);
}

const browser = await chromium.launch({ headless: true, channel: "msedge" });
const collector = { consoleErrors: [], badResponses: [] };
let adminContext;
let anonContext;
let orphanContext;
let studentContext;
let fatal = null;

try {
  adminContext = await browser.newContext({ viewport: DESKTOP });
  adminContext.setDefaultNavigationTimeout(120000);
  adminContext.setDefaultTimeout(60000);
  const adminPage = await adminContext.newPage();
  attachCollectors(adminPage, collector);

  studentContext = await browser.newContext({ viewport: MOBILE, deviceScaleFactor: 1 });
  studentContext.setDefaultNavigationTimeout(120000);
  studentContext.setDefaultTimeout(60000);
  const studentPage = await studentContext.newPage();
  attachCollectors(studentPage, collector);

  // ---------- Guardas anonimo ----------
  anonContext = await browser.newContext({ viewport: MOBILE });
  anonContext.setDefaultNavigationTimeout(120000);
  anonContext.setDefaultTimeout(60000);
  const anonPage = await anonContext.newPage();
  attachCollectors(anonPage, collector);
  await gotoPath(anonPage, "/aluno");
  await anonPage.waitForURL("**/login", { timeout: 30000 }).catch(() => undefined);
  check(
    "anonimo em /aluno é levado para /login sem dados do aluno",
    new URL(anonPage.url()).pathname === "/login" &&
      !(await bodyText(anonPage)).includes(STUDENT_NAME) &&
      !(await bodyText(anonPage)).includes("Suas aulas fixas"),
  );
  await gotoPath(anonPage, `/aluno/calendario?view=dia&data=${earlyDate}`);
  await anonPage.waitForURL("**/login", { timeout: 30000 }).catch(() => undefined);
  check(
    "anonimo em /aluno/calendario é levado para /login",
    new URL(anonPage.url()).pathname === "/login",
  );
  await anonContext.close();
  anonContext = null;

  // ---------- Admin libera acesso ----------
  await gotoPath(adminPage, "/login");
  await submitLogin(adminPage, env("ADMIN_EMAIL"), env("ADMIN_PASSWORD"));
  await adminPage.waitForURL("**/grade", { timeout: 30000 });
  check("login ADMIN termina em /grade", new URL(adminPage.url()).pathname === "/grade");
  await gotoPath(adminPage, "/aluno");
  await adminPage.waitForURL("**/grade", { timeout: 30000 }).catch(() => undefined);
  check("ADMIN não abre /aluno e volta para /grade", new URL(adminPage.url()).pathname === "/grade");

  await gotoPath(adminPage, `/alunos/${ids.student}`);
  const accessCard = adminPage.locator("#student-access");
  await accessCard.waitFor({ state: "visible" });
  await accessCard.getByRole("button", { name: "Liberar acesso" }).click();
  const status = accessCard.locator('[role="status"]');
  await status.waitFor({ state: "visible", timeout: 30000 });
  const codes = await status.locator("code").allTextContents();
  const loginEmail = codes[0]?.trim() ?? "";
  const temporaryPassword = codes[1]?.trim() ?? "";
  check(
    "admin libera acesso mostrando e-mail e senha temporária uma única vez",
    loginEmail === STUDENT_EMAIL &&
      temporaryPassword.length >= 8 &&
      (await status.innerText()).includes("Acesso liberado."),
  );
  check(
    "liberar acesso cria ALUNO vinculado com troca obrigatória e apenas hash",
    sql(`SELECT role || '|' || must_change_password || '|' || (password_hash <> ${quote(temporaryPassword)}) FROM users WHERE email = ${quote(STUDENT_EMAIL)}`) ===
      "ALUNO|true|true" &&
      sql(`SELECT user_id IS NOT NULL FROM students WHERE id = ${quote(ids.student)}`) === "t",
  );
  await adminPage.reload({ waitUntil: "load" });
  await adminPage.locator("#student-access").waitFor({ state: "visible" });
  const reloadedAccessHtml = await adminPage.locator("#student-access").innerHTML();
  const reloadedBody = await bodyText(adminPage);
  check(
    "recarregar detalhe do aluno não revela a senha temporária",
    !reloadedAccessHtml.includes(temporaryPassword) && !reloadedBody.includes(temporaryPassword),
  );

  // ---------- Aluno com troca pendente e troca de senha ----------
  await gotoPath(studentPage, "/login");
  await submitLogin(studentPage, STUDENT_EMAIL, temporaryPassword);
  await studentPage.waitForURL("**/nova-senha", { timeout: 30000 });
  check("login com senha temporária obriga troca antes da Home", new URL(studentPage.url()).pathname === "/nova-senha");
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${earlyDate}`);
  await studentPage.waitForURL("**/nova-senha", { timeout: 30000 }).catch(() => undefined);
  check("aluno com troca pendente não abre o calendário", new URL(studentPage.url()).pathname === "/nova-senha");
  await gotoPath(studentPage, "/aluno/creditos");
  await studentPage.waitForURL("**/nova-senha", { timeout: 30000 }).catch(() => undefined);
  check("aluno com troca pendente não abre créditos", new URL(studentPage.url()).pathname === "/nova-senha");
  await studentPage.waitForLoadState("networkidle").catch(() => undefined);
  await studentPage.waitForTimeout(400);
  await studentPage.fill("#nova-senha-input", NEW_PASSWORD);
  await studentPage.fill("#nova-senha-confirmacao", NEW_PASSWORD);
  await studentPage.getByRole("button", { name: "Salvar nova senha" }).click();
  await studentPage.waitForURL("**/aluno", { timeout: 30000 });
  await waitStudentPage(studentPage);
  check(
    "trocar a senha entra na Home e encerra a troca obrigatória",
    new URL(studentPage.url()).pathname === "/aluno" &&
      sql(`SELECT must_change_password FROM users WHERE email = ${quote(STUDENT_EMAIL)}`) === "f",
  );

  // ---------- ALUNO não abre /grade ----------
  await gotoPath(studentPage, "/grade");
  await studentPage.waitForURL("**/aluno", { timeout: 30000 });
  check(
    "ALUNO não abre /grade e volta para /aluno",
    new URL(studentPage.url()).pathname === "/aluno" && !(await bodyText(studentPage)).includes("Agenda da semana"),
  );

  // ---------- Orfao ALUNO sem vinculo ----------
  orphanContext = await browser.newContext({ viewport: MOBILE });
  orphanContext.setDefaultNavigationTimeout(120000);
  orphanContext.setDefaultTimeout(60000);
  const orphanPage = await orphanContext.newPage();
  attachCollectors(orphanPage, collector);
  await gotoPath(orphanPage, "/login");
  await submitLogin(orphanPage, ORPHAN_EMAIL, env("ADMIN_PASSWORD"));
  await orphanPage.waitForURL("**/aluno", { timeout: 30000 });
  const orphanText = await bodyText(orphanPage);
  check(
    "ALUNO sem vínculo vê acesso indisponível com Sair e sem dados de aluno",
    orphanText.includes("Acesso indisponível") &&
      orphanText.includes("Sair") &&
      !orphanText.includes("Suas aulas fixas") &&
      (await orphanPage.locator('aside[aria-label="Navegação do aluno"]').count()) === 0,
  );
  await orphanPage.getByRole("button", { name: "Sair" }).click();
  await orphanPage.waitForURL("**/login", { timeout: 30000 });
  check("Sair do acesso sem vínculo volta para /login", new URL(orphanPage.url()).pathname === "/login");
  await orphanContext.close();
  orphanContext = null;

  // ---------- Home inicial + capturas mobile/desktop ----------
  await gotoPath(studentPage, "/aluno");
  await waitStudentPage(studentPage);
  await studentPage.getByRole("heading", { name: "Suas aulas fixas" }).waitFor();
  const initialHomeText = await bodyText(studentPage);
  const initialCreditsCard = await studentPage.locator('section[aria-label="Créditos de reposição"]').innerText();
  check(
    "Home inicial tem saudação, 2 créditos de reposição, Agendar e todas as seções",
    initialHomeText.includes(`Oi, ${STUDENT_NAME}`) &&
      initialCreditsCard.includes("2") &&
      initialCreditsCard.includes("créditos de reposição") &&
      initialCreditsCard.includes("Agendar") &&
      (await studentPage.getByRole("link", { name: "Agendar", exact: true }).getAttribute("href")) === "/aluno/repor" &&
      initialHomeText.includes("Suas aulas fixas") &&
      initialHomeText.includes("Aulas extras agendadas"),
  );
  const initialFixedLabels = [
    slotName("earlyFixed"),
    slotName("lateFixed"),
    slotName("noticedEarlyFixed"),
    slotName("noticedLateFixed"),
    slotName("homeNoticeFixed"),
  ];
  const missingFixedLabels = [];
  for (const label of initialFixedLabels) {
    if (!initialHomeText.includes(label)) missingFixedLabels.push(label);
  }
  check(
    "Home lista as aulas fixas ativas futuras e omite histórica/bloqueadas/canceladas",
    missingFixedLabels.length === 0 &&
      !initialHomeText.includes(slotName("historicalFixed")) &&
      !initialHomeText.includes(slotName("blockedOwnFixed")) &&
      !initialHomeText.includes(slotName("holidayOwnFixed")) &&
      !initialHomeText.includes(slotName("closureOwnFixed")) &&
      !initialHomeText.includes(slotName("studioCancelledOwnFixed")),
    missingFixedLabels.join(", "),
  );
  check(
    "Home mostra avisos registrados desabilitados com mensagem de crédito e sem crédito",
    (await studentPage.getByRole("button", { name: "Aviso registrado" }).count()) === 2 &&
      initialHomeText.includes(
        `Aviso registrado. Você ganhou 1 crédito de reposição, válido até ${formatDayMonth(addDays(noticedEarlyDate, 30))}.`,
      ) &&
      initialHomeText.includes("Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.") &&
      (await studentPage.getByRole("button", { name: "Avisar que não vou" }).count()) === 3,
  );
  const initialExtras = [
    slotName("makeupEarlyExtra"),
    slotName("makeupLateExtra"),
    slotName("homeCancelExtra"),
    slotName("experimentalExtra"),
    slotName("singleExtra"),
  ];
  const missingExtras = initialExtras.filter((label) => !initialHomeText.includes(label));
  check(
    "Home mostra todas as aulas extras ativas e cancela apenas reservas MAKEUP",
    missingExtras.length === 0 &&
      initialHomeText.includes("Aula extra") &&
      (await studentPage.getByRole("button", { name: "Cancelar aula extra" }).count()) === 3 &&
      (await studentPage.locator('[role="img"][aria-label="7 vagas livres de 8"]').count()) >= 3 &&
      !initialHomeText.includes(OTHER_NAME),
    missingExtras.join(", "),
  );
  await captureFullPage(studentPage, "home-mobile.running.png");
  await studentPage.setViewportSize(DESKTOP);
  await gotoPath(studentPage, "/aluno");
  await waitStudentPage(studentPage);
  await studentPage.getByRole("heading", { name: "Suas aulas fixas" }).waitFor();
  await captureFullPage(studentPage, "home-desktop.running.png");
  await studentPage.setViewportSize(MOBILE);

  // ---------- Avatar: foco, Escape, fechar, retorno de foco e logout ----------
  await gotoPath(studentPage, "/aluno");
  await waitStudentPage(studentPage);
  const avatarTrigger = studentPage.locator(`button[aria-label="Conta: ${STUDENT_NAME}"]`);
  await avatarTrigger.waitFor({ state: "visible" });
  await avatarTrigger.click();
  let accountDialog = studentPage.locator("#student-account-menu");
  await accountDialog.waitFor({ state: "visible" });
  const accountText = await accountDialog.innerText();
  check(
    "menu do avatar abre diálogo com nome, Sair e foco dentro do menu",
    accountText.includes(STUDENT_NAME) &&
      accountText.includes("Sair") &&
      !accountText.includes("Mais") &&
      (await accountDialog.evaluate((el) => el.contains(document.activeElement))),
  );
  await studentPage.keyboard.press("Tab");
  check("Tab mantém o foco contido no menu do avatar", await accountDialog.evaluate((el) => el.contains(document.activeElement)));
  await studentPage.keyboard.press("Shift+Tab");
  check("Shift+Tab mantém o foco contido no menu do avatar", await accountDialog.evaluate((el) => el.contains(document.activeElement)));
  await captureFullPage(studentPage, "menu-avatar-mobile.running.png");
  await studentPage.keyboard.press("Escape");
  await accountDialog.waitFor({ state: "hidden", timeout: 10000 });
  check(
    "Escape fecha o menu do avatar e devolve o foco ao gatilho",
    !(await accountDialog.isVisible()) &&
      (await studentPage.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === `Conta: ${STUDENT_NAME}`,
  );
  await studentPage.keyboard.press("Enter");
  await accountDialog.waitFor({ state: "visible" });
  await accountDialog.getByRole("button", { name: "Fechar menu" }).click();
  await accountDialog.waitFor({ state: "hidden", timeout: 10000 });
  check(
    "botão Fechar menu fecha o diálogo e devolve o foco ao gatilho",
    (await studentPage.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === `Conta: ${STUDENT_NAME}`,
  );
  await avatarTrigger.click();
  accountDialog = studentPage.locator("#student-account-menu");
  await accountDialog.waitFor({ state: "visible" });
  await accountDialog.getByRole("button", { name: "Sair" }).click();
  await studentPage.waitForURL("**/login", { timeout: 30000 });
  check("Sair pelo menu do avatar encerra a sessão e volta para /login", new URL(studentPage.url()).pathname === "/login");

  // ---------- Shell responsiva em todas as rotas e larguras ----------
  await submitLogin(studentPage, STUDENT_EMAIL, NEW_PASSWORD);
  await studentPage.waitForURL("**/aluno", { timeout: 30000 });
  await waitStudentPage(studentPage);
  const shellRoutes = [
    { path: "/aluno", active: "home", ready: "Suas aulas fixas" },
    { path: `/aluno/calendario?view=dia&data=${earlyDate}`, active: "calendario", ready: "Meu calendário" },
    { path: `/aluno/calendario?view=semana&data=${today}`, active: "calendario", ready: "Meu calendário" },
    { path: `/aluno/calendario?view=mes&data=${today}`, active: "calendario", ready: "Meu calendário" },
    { path: "/aluno/creditos", active: "creditos", ready: "Meus créditos" },
    { path: "/aluno/perfil", active: "perfil", ready: "Meu perfil" },
    { path: "/aluno/repor", active: "home", ready: "Agendar aula" },
  ];
  for (const width of WIDTHS) {
    const height = width < 1024 ? 844 : 900;
    await studentPage.setViewportSize({ width, height });
    const overflowFailures = [];
    const shellFailures = [];
    const clearanceFailures = [];
    const nestedScrollerFailures = [];
    const navFailures = [];
    for (const route of shellRoutes) {
      await gotoPath(studentPage, route.path);
      await waitStudentPage(studentPage);
      await studentPage.getByRole("heading", { name: route.ready, exact: false }).first().waitFor({ state: "visible", timeout: 60000 });
      await studentPage.waitForLoadState("networkidle").catch(() => undefined);
      const metrics = await studentPage.evaluate(() => {
        const visible = (el) => {
          if (!el) return false;
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
        };
        const aside = document.querySelector('aside[aria-label="Navegação do aluno"]');
        const header = document.querySelector('[data-student-mobile-header="true"]');
        const bottom = document.querySelector('nav[aria-label="Navegação principal"]');
        const activeAside =
          aside
            ?.querySelector('[data-student-nav-sidebar] a[aria-current="page"]')
            ?.closest("[data-student-nav-sidebar]")
            ?.getAttribute("data-student-nav-sidebar") ?? null;
        const activeBottom =
          bottom
            ?.querySelector('[data-student-nav] a[aria-current="page"]')
            ?.closest("[data-student-nav]")
            ?.getAttribute("data-student-nav") ?? null;
        const nested = [...document.querySelectorAll("body *")]
          .filter((el) => {
            if (!(el instanceof HTMLElement)) return false;
            if (!visible(el)) return false;
            const style = getComputedStyle(el);
            return (
              (style.overflowY === "auto" || style.overflowY === "scroll") &&
              el.scrollHeight > el.clientHeight + 1
            );
          })
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          asideVisible: visible(aside),
          asideWidth: aside ? aside.getBoundingClientRect().width : 0,
          headerVisible: visible(header),
          headerHeight: header ? header.getBoundingClientRect().height : 0,
          bottomVisible: visible(bottom),
          bottomHeight: bottom ? bottom.getBoundingClientRect().height : 0,
          activeAside,
          activeBottom,
          nested,
          scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
        };
      });
      if (metrics.overflow > 1) overflowFailures.push(`${route.path}@${width}:${metrics.overflow}`);
      if (width < 1024) {
        if (!metrics.headerVisible || Math.abs(metrics.headerHeight - 60) > 1 || !metrics.bottomVisible || Math.abs(metrics.bottomHeight - 72) > 1 || metrics.asideVisible) {
          shellFailures.push(`${route.path}:${JSON.stringify(metrics)}`);
        }
        if (metrics.activeBottom !== route.active) {
          navFailures.push(`${route.path}:mobile=${metrics.activeBottom}`);
        }
        await studentPage.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await studentPage.waitForTimeout(50);
        const clearance = await studentPage.evaluate(() => {
          const nav = document.querySelector('nav[aria-label="Navegação principal"]');
          const main = document.querySelector("main");
          if (!nav || !main) return { navTop: 0, lastBottom: 99999 };
          const navTop = nav.getBoundingClientRect().top;
          const controls = [...main.querySelectorAll('a,button,input,select,textarea,[tabindex]')].filter((el) => {
            if (!(el instanceof HTMLElement)) return false;
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
          });
          const lastBottom = controls.length
            ? Math.max(...controls.map((el) => el.getBoundingClientRect().bottom))
            : 0;
          return { navTop, lastBottom };
        });
        if (clearance.lastBottom > clearance.navTop + 1) {
          clearanceFailures.push(`${route.path}:last=${clearance.lastBottom.toFixed(1)}>nav=${clearance.navTop.toFixed(1)}`);
        }
      } else {
        if (!metrics.asideVisible || Math.abs(metrics.asideWidth - 232) > 1 || metrics.headerVisible || metrics.bottomVisible) {
          shellFailures.push(`${route.path}:${JSON.stringify(metrics)}`);
        }
        if (metrics.activeAside !== route.active) {
          navFailures.push(`${route.path}:desktop=${metrics.activeAside}`);
        }
      }
      if ((width === 390 || width === 1280) && metrics.nested.length > 0) {
        nestedScrollerFailures.push(`${route.path}@${width}:${metrics.nested.join("|")}`);
      }
    }
    check(`sem overflow horizontal em todas as rotas do aluno @${width}px`, overflowFailures.length === 0, overflowFailures.join(", "));
    check(`casca desktop/mobile correta em todas as rotas @${width}px`, shellFailures.length === 0, shellFailures[0] ?? "");
    check(`destino ativo da navegação correto em todas as rotas @${width}px`, navFailures.length === 0, navFailures.join(", "));
    if (width < 1024) {
      check(`último controle fica acima da barra inferior @${width}px`, clearanceFailures.length === 0, clearanceFailures[0] ?? "");
    }
    if (width === 390 || width === 1280) {
      check(`nenhum scroller vertical aninhado @${width}px`, nestedScrollerFailures.length === 0, nestedScrollerFailures[0] ?? "");
    }
  }
  await studentPage.setViewportSize(MOBILE);

  // Alvos de toque (navegação, avatar, abas, setas, seletor, ações e links).
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${earlyDate}`);
  await waitCalendar(studentPage, "dia");
  const mobileTargets = await studentPage.evaluate(() => {
    const selectors = [
      'header[data-student-mobile-header="true"] button',
      'nav[aria-label="Navegação principal"] a',
      '[data-student-calendar-nav="true"] a',
      '[data-student-calendar-nav="true"] input[type="date"]',
      'article[data-calendar-card="day"] button',
    ];
    const bad = [];
    for (const selector of selectors) {
      for (const el of document.querySelectorAll(selector)) {
        if (!(el instanceof HTMLElement)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.width < 44 || rect.height < 44) {
          bad.push(`${selector}:${Math.round(rect.width)}x${Math.round(rect.height)}`);
        }
      }
    }
    return bad;
  });
  await studentPage.setViewportSize(DESKTOP);
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${earlyDate}`);
  await waitCalendar(studentPage, "dia");
  const desktopTargets = await studentPage.evaluate(() => {
    const selectors = [
      'aside[aria-label="Navegação do aluno"] li a',
      'aside[aria-label="Navegação do aluno"] button',
      '[data-student-calendar-nav="true"] a',
      '[data-student-calendar-nav="true"] input[type="date"]',
      'article[data-calendar-card="day"] button',
    ];
    const bad = [];
    for (const selector of selectors) {
      for (const el of document.querySelectorAll(selector)) {
        if (!(el instanceof HTMLElement)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.width < 44 || rect.height < 44) {
          bad.push(`${selector}:${Math.round(rect.width)}x${Math.round(rect.height)}`);
        }
      }
    }
    return bad;
  });
  check("alvos de toque têm ao menos 44x44 no mobile", mobileTargets.length === 0, mobileTargets.join(", "));
  check("alvos de toque têm ao menos 44x44 no desktop", desktopTargets.length === 0, desktopTargets.join(", "));
  await studentPage.setViewportSize(MOBILE);

  // ---------- Home: cancelar aula extra e avisar falta com refresh ----------
  await gotoPath(studentPage, "/aluno");
  await waitStudentPage(studentPage);
  const homeCancelItem = studentPage.locator("li").filter({ hasText: slotName("homeCancelExtra") }).first();
  await homeCancelItem.getByRole("button", { name: "Cancelar aula extra" }).click();
  let dialog = await openDialog(studentPage);
  const homeCancelDialogText = await dialog.innerText();
  check(
    "Home abre confirmação de cancelar aula extra com consequência das 24h",
    homeCancelDialogText.includes("Cancelar aula extra") &&
      homeCancelDialogText.includes("24 horas ou mais") &&
      homeCancelDialogText.includes("Abaixo de 24 horas") &&
      homeCancelDialogText.includes("Confirmar cancelamento") &&
      homeCancelDialogText.includes("Manter aula extra"),
  );
  await dialog.getByRole("button", { name: "Manter aula extra" }).click();
  await sleep(300);
  check(
    "manter aula extra fecha o diálogo sem mutar a reserva",
    sql(`SELECT status FROM bookings WHERE id = ${quote(ids.bookingHomeCancel)}`) === "ATIVA" &&
      sql(`SELECT status FROM credits WHERE id = ${quote(ids.creditHomeCancel)}`) === "RESERVADO",
  );
  await homeCancelItem.getByRole("button", { name: "Cancelar aula extra" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar cancelamento" }).click();
  const homeCancelFeedback = studentPage.locator('[role="status"][data-feedback="success"]');
  await homeCancelFeedback.waitFor({ state: "visible", timeout: 45000 });
  const homeCancelFeedbackText = await homeCancelFeedback.innerText();
  await waitForSql(
    `SELECT status FROM bookings WHERE id = ${quote(ids.bookingHomeCancel)}`,
    (value) => value === "CANCELADA",
  );
  check(
    "cancelar aula extra na Home devolve crédito Disponível e mostra feedback com vencimento",
    homeCancelFeedbackText.includes("Aula extra cancelada. Seu crédito voltou para Disponível e continua válido até o vencimento original.") &&
      sql(`SELECT status || '|' || coalesce(used_booking_id::text, '') FROM credits WHERE id = ${quote(ids.creditHomeCancel)}`) === "DISPONIVEL|",
  );
  await waitForSql(
    `SELECT count(*) FROM credits WHERE student_id = ${quote(ids.student)} AND status = 'DISPONIVEL'`,
    (value) => value === "3",
  );
  await homeCancelItem.waitFor({ state: "detached", timeout: 20000 }).catch(() => undefined);
  const homeAfterCancelText = await bodyText(studentPage);
  check(
    "Home atualiza após cancelar aula extra, remove o item e mantém a seção com as outras extras",
    !homeAfterCancelText.includes(slotName("homeCancelExtra")) &&
      homeAfterCancelText.includes("Aulas extras agendadas") &&
      homeAfterCancelText.includes(slotName("makeupEarlyExtra")) &&
      (await studentPage.getByRole("button", { name: "Cancelar aula extra" }).count()) === 2,
  );
  const feedbackBox = await homeCancelFeedback.boundingBox();
  const bottomBarBox = await studentPage.locator('nav[aria-label="Navegação principal"]').boundingBox();
  check(
    "feedback de sucesso fica acima da barra inferior com acessibilidade e fechamento",
    Boolean(feedbackBox && bottomBarBox && feedbackBox.y + feedbackBox.height <= bottomBarBox.y + 1) &&
      (await homeCancelFeedback.getByRole("button", { name: "Fechar aviso" }).count()) === 1,
  );
  await studentPage.getByRole("button", { name: "Fechar aviso" }).click();
  await homeCancelFeedback.waitFor({ state: "detached", timeout: 10000 }).catch(() => undefined);
  check("feedback de sucesso pode ser dispensado manualmente", (await homeCancelFeedback.count()) === 0);

  const homeNoticeItem = studentPage.locator("li").filter({ hasText: slotName("homeNoticeFixed") }).first();
  await homeNoticeItem.getByRole("button", { name: "Avisar que não vou" }).click();
  dialog = await openDialog(studentPage);
  const noticeDialogText = await dialog.innerText();
  check(
    "Home abre confirmação de aviso com texto exato e botões Manter aula/Confirmar aviso",
    noticeDialogText.includes("Você deseja avisar que não poderá comparecer a esta aula?") &&
      noticeDialogText.includes("Confirmar aviso") &&
      noticeDialogText.includes("Manter aula"),
  );
  await dialog.getByRole("button", { name: "Manter aula" }).click();
  await sleep(250);
  check(
    "manter aula fecha o aviso sem criar reserva",
    sql(`SELECT count(*) FROM bookings WHERE id = ${quote(ids.bookingNoticedEarly)}`) === "1" &&
      sql(`SELECT count(*) FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.session_date = ${quote(homeNoticeDate)} AND b.booking_type = 'FIXED'`) === "0",
  );
  await homeNoticeItem.getByRole("button", { name: "Avisar que não vou" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar aviso" }).click();
  const homeNoticeFeedback = studentPage.locator('[role="status"][data-feedback="success"]');
  await homeNoticeFeedback.waitFor({ state: "visible", timeout: 45000 });
  const homeNoticeFeedbackText = await homeNoticeFeedback.innerText();
  check(
    "aviso na Home com 24h ou mais mostra crédito ganho e persiste CANCELADA + crédito",
    homeNoticeFeedbackText.includes("Aviso registrado. Você ganhou 1 crédito de reposição.") &&
      sql(`SELECT b.status FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.class_slot_id = ${quote(ids.slot_homeNoticeFixed)} AND cs.session_date = ${quote(homeNoticeDate)} AND b.booking_type = 'FIXED'`) === "CANCELADA" &&
      sql(`SELECT count(*) FROM credits WHERE student_id = ${quote(ids.student)} AND source = 'CANCELAMENTO_AULA_FIXA' AND status = 'DISPONIVEL'`) === "1" &&
      sql(`SELECT (expires_at AT TIME ZONE 'America/Sao_Paulo')::date FROM credits WHERE student_id = ${quote(ids.student)} AND source = 'CANCELAMENTO_AULA_FIXA' LIMIT 1`) === addDays(homeNoticeDate, 30),
  );
  await waitForSql(
    `SELECT count(*) FROM credits WHERE student_id = ${quote(ids.student)} AND status = 'DISPONIVEL'`,
    (value) => value === "4",
  );
  await homeNoticeItem.getByRole("button", { name: "Aviso registrado" }).waitFor({ state: "visible", timeout: 20000 });
  const homeAfterNoticeText = await bodyText(studentPage);
  check(
    "Home atualiza após o segundo sucesso consecutivo e mostra aviso registrado com validade",
    !(await homeNoticeItem.getByRole("button", { name: "Avisar que não vou" }).count()) &&
      homeAfterNoticeText.includes(
        `Aviso registrado. Você ganhou 1 crédito de reposição, válido até ${formatDayMonth(addDays(homeNoticeDate, 30))}.`,
      ) &&
      (await homeNoticeItem.locator("button:disabled").count()) === 1,
  );

  // ---------- /aluno/repor: lista, confirmação sem mutação e captura ----------
  await gotoPath(studentPage, "/aluno/repor");
  await waitStudentPage(studentPage);
  await studentPage.getByRole("heading", { name: "Agendar aula", exact: true }).waitFor();
  const reporText = await bodyText(studentPage);
  const targetOptionItem = studentPage.locator("li").filter({ hasText: slotName("eligibleTarget") }).first();
  await targetOptionItem.waitFor({ state: "visible" });
  const targetOptionText = await targetOptionItem.innerText();
  const dateHeadings = await studentPage.locator('h2[id^="makeup-date-"]').allTextContents();
  check(
    "/aluno/repor mostra título Agendar aula, descrição, Voltar para a Home e opções agrupadas por data",
    reporText.includes("Escolha uma aula com vaga livre para usar um crédito.") &&
      reporText.includes("Voltar para a Home") &&
      (await studentPage.getByRole("link", { name: "Voltar para a Home" }).getAttribute("href")) === "/aluno" &&
      dateHeadings.length > 0 &&
      targetOptionText.includes(formatWeekdayTime(eligibleDate, "18:00:00")) &&
      targetOptionText.includes(slotName("eligibleTarget")) &&
      targetOptionText.includes("8 vagas livres de 8") &&
      (await targetOptionItem.getByRole("button", { name: "Agendar" }).count()) === 1,
  );
  const orderedDates = await studentPage.locator('h2[id^="makeup-date-"]').evaluateAll((headings) =>
    headings.map((heading) => heading.id.replace("makeup-date-", "")),
  );
  check(
    "opções de /aluno/repor estão em ordem cronológica de data",
    orderedDates.every((date, index) => index === 0 || orderedDates[index - 1] < date),
    orderedDates.slice(0, 6).join(", "),
  );
  await captureFullPage(studentPage, "agendar-aula-mobile.running.png");
  await targetOptionItem.getByRole("button", { name: "Agendar" }).click();
  dialog = await openDialog(studentPage);
  const makeupDialogText = await dialog.innerText();
  check(
    "Agendar abre confirmação exata de uso de 1 crédito com Confirmar agendamento e Voltar",
    makeupDialogText.includes("Agendar aula") &&
      makeupDialogText.includes("Você usará 1 crédito para agendar esta aula. Deseja confirmar?") &&
      makeupDialogText.includes("Confirmar agendamento") &&
      makeupDialogText.includes("Voltar"),
  );
  await dialog.getByRole("button", { name: "Voltar" }).click();
  await sleep(300);
  check(
    "Voltar fecha confirmação de agendamento sem mutar reserva ou crédito",
    sql(`SELECT count(*) FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.session_date = ${quote(eligibleDate)} AND b.booking_type = 'MAKEUP'`) === "0" &&
      sql(`SELECT status FROM credits WHERE id = ${quote(ids.creditAvail1)}`) === "DISPONIVEL",
  );

  // ---------- Calendário Semana padrão (mobile + desktop) ----------
  await gotoPath(studentPage, "/aluno/calendario");
  await waitCalendar(studentPage, "semana");
  const weekMobileText = await bodyText(studentPage);
  check(
    "Semana é o padrão do calendário, abre em hoje, mostra abas Dia/Semana/Mês, Hoje e setas",
    (await studentPage.locator('[data-student-calendar-nav="true"]').count()) === 1 &&
      (await studentPage.locator('[data-week-picker="true"] [data-week-picker-day]').count()) === 7 &&
      (await studentPage.locator('[role="group"][aria-label="Visualização"] a[aria-current="page"]').innerText()) === "Semana" &&
      (await studentPage.locator('input[type="date"][aria-label="Data"]').inputValue()) === today &&
      weekMobileText.includes("Meu calendário") &&
      weekMobileText.includes("Hoje"),
  );
  await gotoPath(studentPage, `/aluno/calendario?view=semana&data=${earlyDate}`);
  await waitCalendar(studentPage, "semana");
  const weekMobileFixtureText = await bodyText(studentPage);
  const weekMobileControls = await studentPage.locator('[data-calendar-view="semana"] button').count();
  check(
    "Semana não tem controles de aviso, cancelamento ou agendamento",
    weekMobileControls === 0 &&
      (await studentPage.locator('[data-calendar-view="semana"]').getByRole("button", { name: "Avisar que não vou" }).count()) === 0 &&
      (await studentPage.locator('[data-calendar-view="semana"]').getByRole("button", { name: "Cancelar aula extra" }).count()) === 0 &&
      (await studentPage.locator('[data-calendar-view="semana"]').getByRole("button", { name: "Agendar" }).count()) === 0,
  );
  check(
    "Semana mobile usa seletor de dias com indicadores e sem escopo de 20 aulas",
    weekMobileFixtureText.includes("1 sua aula") &&
      weekMobileFixtureText.includes("turmas com vaga") &&
      (await studentPage.locator('[data-week-picker="true"] [data-week-picker-day]').count()) === 7 &&
      (await studentPage.locator('[data-week-picker="true"] [data-week-picker-day]').evaluateAll((links) => links.every((link) => link.getAttribute("href")?.includes("view=dia&data=")))),
  );
  await captureFullPage(studentPage, "calendario-semana-mobile.running.png");
  await studentPage.setViewportSize(DESKTOP);
  await gotoPath(studentPage, "/aluno/calendario?view=semana&data=" + earlyDate);
  await waitCalendar(studentPage, "semana");
  const weekDesktopCards = studentPage.locator('[data-calendar-view="semana"] article[data-calendar-card="week"]');
  const weekDesktopCount = await weekDesktopCards.count();
  const weekDesktopText = await bodyText(studentPage);
  const weekOwnStyle = await weekCard(studentPage, slotName("earlyFixed")).evaluate((el) => ({
    own: el.getAttribute("data-own"),
    className: el.className,
    bg: getComputedStyle(el).backgroundColor,
    border: getComputedStyle(el).borderTopColor,
  }));
  const weekNonOwnStyle = await weekCard(studentPage, slotName("nonOwnNeutral")).evaluate((el) => ({
    own: el.getAttribute("data-own"),
    className: el.className,
    bg: getComputedStyle(el).backgroundColor,
    border: getComputedStyle(el).borderTopColor,
  }));
  check(
    "Semana desktop mostra a grade completa de 7 dias com todas as 24 turmas do estúdio",
    weekDesktopCount >= 24 &&
      (await studentPage.locator('[data-week-grid="true"] > [data-week-day]').count()) === 7 &&
      weekDesktopText.includes(slotName("earlyFixed")) &&
      weekDesktopText.includes(slotName("nonOwnNeutral")),
    `cards=${weekDesktopCount}`,
  );
  check(
    "Semana desktop destaca aula própria com pêssego/borda preta e mantém não própria neutra",
    weekOwnStyle.own === "true" &&
      weekOwnStyle.className.includes("bg-[var(--pessego)]") &&
      weekOwnStyle.className.includes("border-[var(--preto)]") &&
      weekOwnStyle.bg !== weekNonOwnStyle.bg &&
      weekNonOwnStyle.own === "false" &&
      weekNonOwnStyle.className.includes("bg-[var(--pena)]") &&
      weekNonOwnStyle.className.includes("border-[var(--linha)]") &&
      weekOwnStyle.border !== weekNonOwnStyle.border,
  );
  check(
    "Semana desktop exibe ocupação agregada acessível sem nomes ou dados de terceiros",
    (await weekCardsWithDuckLabel(studentPage, "7 vagas livres de 8")) >= 5 &&
      !weekDesktopText.includes(OTHER_NAME) &&
      !weekDesktopText.includes(OTHER_PHONE) &&
      !weekDesktopText.includes(STUDENT_EMAIL) &&
      !weekDesktopText.includes("Créditos"),
  );
  await captureFullPage(studentPage, "calendario-semana-desktop.running.png");
  await studentPage.setViewportSize(MOBILE);

  // Semana mobile -> Dia de hoje (data de hoje) e navegação.
  await gotoPath(studentPage, "/aluno/calendario?view=semana&data=" + today);
  await waitCalendar(studentPage, "semana");
  await studentPage.locator(`[data-week-picker-day="${today}"]`).click();
  await waitCalendarChange(studentPage, "dia", { kind: "eq", data: today });
  let params = calendarParams(studentPage);
  check(
    "clicar num dia do seletor mobile da Semana abre o Dia daquela data",
    params.path === "/aluno/calendario" && params.view === "dia" && params.data === today,
  );

  // ---------- Navegação: setas, Hoje, abas e date picker ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${earlyDate}`);
  await waitCalendar(studentPage, "dia");
  await studentPage.getByRole("link", { name: "Período anterior" }).click();
  await waitCalendarChange(studentPage, "dia", { kind: "eq", data: addDays(earlyDate, -1) });
  params = calendarParams(studentPage);
  check("seta anterior no Dia volta um dia mantendo a vista", params.view === "dia" && params.data === addDays(earlyDate, -1));
  await studentPage.getByRole("link", { name: "Próximo período" }).click();
  await waitCalendarChange(studentPage, "dia", { kind: "eq", data: earlyDate });
  params = calendarParams(studentPage);
  check("seta próxima no Dia avança um dia mantendo a vista", params.view === "dia" && params.data === earlyDate);
  await studentPage.getByRole("link", { name: "Hoje", exact: true }).click();
  await waitCalendarChange(studentPage, "dia", { kind: "eq", data: today });
  params = calendarParams(studentPage);
  check("Hoje no Dia leva à data atual mantendo Dia", params.view === "dia" && params.data === today);
  const dateInput = studentPage.locator('input[type="date"][aria-label="Data"]');
  await dateInput.fill(experimentalDate);
  await waitCalendarChange(studentPage, "dia", { kind: "eq", data: experimentalDate });
  params = calendarParams(studentPage);
  check("seletor de data nativo navega para a data escolhida mantendo a vista", params.view === "dia" && params.data === experimentalDate);

  await studentPage.getByRole("link", { name: "Semana", exact: true }).click();
  await waitCalendarChange(studentPage, "semana", { kind: "eq", data: experimentalDate });
  params = calendarParams(studentPage);
  check("aba Semana mantém a data selecionada ao trocar de vista", params.view === "semana" && params.data === experimentalDate);
  await studentPage.getByRole("link", { name: "Período anterior" }).click();
  await waitCalendarChange(studentPage, "semana", { kind: "eq", data: addDays(experimentalDate, -7) });
  params = calendarParams(studentPage);
  check("seta anterior na Semana recua sete dias", params.view === "semana" && params.data === addDays(experimentalDate, -7));
  await studentPage.getByRole("link", { name: "Próximo período" }).click();
  await waitCalendarChange(studentPage, "semana", { kind: "eq", data: experimentalDate });
  params = calendarParams(studentPage);
  check("seta próxima na Semana avança sete dias", params.view === "semana" && params.data === experimentalDate);
  await studentPage.getByRole("link", { name: "Hoje", exact: true }).click();
  await waitCalendarChange(studentPage, "semana", { kind: "eq", data: today });
  params = calendarParams(studentPage);
  check("Hoje na Semana leva à semana atual", params.view === "semana" && params.data === today);

  await studentPage.getByRole("link", { name: "Mês", exact: true }).click();
  await waitCalendarChange(studentPage, "mes", { kind: "eq", data: today });
  params = calendarParams(studentPage);
  check("aba Mês mantém a data e abre a vista mensal", params.view === "mes" && params.data === today);
  const thisMonth = today.slice(0, 7);
  await studentPage.getByRole("link", { name: "Período anterior" }).click();
  await waitCalendarChange(studentPage, "mes", { kind: "monthLt", month: thisMonth });
  const prevMonthData = calendarParams(studentPage);
  check("seta anterior no Mês recua um mês", prevMonthData.view === "mes" && prevMonthData.data.slice(0, 7) < thisMonth);
  await studentPage.getByRole("link", { name: "Próximo período" }).click();
  await waitCalendarChange(studentPage, "mes", { kind: "monthEq", month: thisMonth });
  params = calendarParams(studentPage);
  check("seta próxima no Mês avança um mês de volta", params.view === "mes" && params.data.slice(0, 7) === thisMonth);
  await studentPage.getByRole("link", { name: "Hoje", exact: true }).click();
  await waitCalendarChange(studentPage, "mes", { kind: "eq", data: today });
  params = calendarParams(studentPage);
  check("Hoje no Mês leva ao mês atual", params.view === "mes" && params.data === today);

  // ---------- Mês mobile + desktop e indicadores ----------
  await gotoPath(studentPage, `/aluno/calendario?view=mes&data=${earlyDate}`);
  await waitCalendar(studentPage, "mes");
  const monthMobileText = await bodyText(studentPage);
  const monthListLinks = studentPage.locator('[data-month-list="true"] [data-month-list-day]');
  check(
    "Mês mobile lista dias qualificados com contagem, aula própria e turmas com vaga",
    (await monthListLinks.count()) > 0 &&
      monthMobileText.includes("1 sua aula") &&
      monthMobileText.includes("turmas com vaga") &&
      (await monthListLinks.first().getAttribute("href"))?.includes("view=dia&data="),
  );
  const monthControls = await studentPage.locator('[data-calendar-view="mes"] button').count();
  check(
    "Mês não oferece controles de aviso, cancelamento ou agendamento",
    monthControls === 0 &&
      (await studentPage.locator('[data-calendar-view="mes"]').getByRole("button", { name: "Agendar" }).count()) === 0 &&
      (await studentPage.locator('[data-calendar-view="mes"]').getByRole("button", { name: "Cancelar aula extra" }).count()) === 0,
  );
  await captureFullPage(studentPage, "calendario-mes-mobile.running.png");
  await gotoPath(studentPage, `/aluno/calendario?view=mes&data=${earlyDate}`);
  await waitCalendar(studentPage, "mes");
  await studentPage.setViewportSize(DESKTOP);
  await gotoPath(studentPage, `/aluno/calendario?view=mes&data=${earlyDate}`);
  await waitCalendar(studentPage, "mes");
  const monthDesktopText = await bodyText(studentPage);
  const grid = studentPage.locator('[data-month-grid="true"]');
  const monthDayCells = grid.locator('[data-month-cell]:not([data-month-outside="true"])');
  const monthOwnCell = monthDayCells.filter({ hasText: "1 sua aula" }).first();
  const monthAvailabilityCell = monthDayCells.filter({ hasText: /turma com vaga|turmas com vaga/ }).first();
  check(
    "Mês desktop mostra grade de 7 colunas, dias fora mudos e dias do mês navegáveis",
    (await grid.locator("h2").count()) === 7 &&
      (await grid.locator('[data-month-outside="true"]').count()) > 0 &&
      (await monthDayCells.count()) >= 28 &&
      (await monthOwnCell.count()) >= 1 &&
      (await monthOwnCell.getAttribute("href"))?.includes("view=dia&data="),
  );
  check(
    "Mês desktop marca dias próprios e disponibilidade discreta sem participantes",
    monthDesktopText.includes("1 sua aula") &&
      (await monthAvailabilityCell.count()) >= 1 &&
      !monthDesktopText.includes(OTHER_NAME) &&
      !monthDesktopText.includes("Avisar que não vou") &&
      !monthDesktopText.includes("Cancelar aula extra") &&
      !monthDesktopText.includes("Agendar aula"),
  );
  await captureFullPage(studentPage, "calendario-mes-desktop.running.png");
  await studentPage.setViewportSize(MOBILE);

  // ---------- Navegação profunda e fallback de parâmetros ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${farPast}`);
  await waitCalendar(studentPage, "dia");
  const farPastText = await bodyText(studentPage);
  check(
    "Dia em passado profundo mostra estado vazio claro sem ações",
    farPastText.includes("Nenhuma aula neste dia") &&
      farPastText.includes("Escolha outra data") &&
      (await studentPage.locator('article[data-calendar-card="day"]').count()) === 0,
  );
  await gotoPath(studentPage, `/aluno/calendario?view=mes&data=${farPast}`);
  await waitCalendar(studentPage, "mes");
  const farPastMonthText = await bodyText(studentPage);
  check(
    "Mês em passado profundo mostra estado vazio claro e não lista dias falsos",
    farPastMonthText.includes("Nenhuma aula neste mês") &&
      (await studentPage.locator('[data-month-list-day]').count()) === 0,
  );
  await gotoPath(studentPage, `/aluno/calendario?view=semana&data=${farFuture}`);
  await waitCalendar(studentPage, "semana");
  const farFutureCards = await studentPage.locator('[data-calendar-view="semana"] article[data-calendar-card="week"]').count();
  check(
    "Semana em futuro distante mantém a agenda completa acima do antigo corte de 20 aulas",
    farFutureCards >= 24,
    `cards=${farFutureCards}`,
  );
  await gotoPath(studentPage, "/aluno/calendario?view=invalido&data=2020-99-99");
  await waitCalendar(studentPage, "semana");
  params = calendarParams(studentPage);
  check(
    "parâmetros inválidos de vista/data caem na Semana de hoje sem erro",
    (await studentPage.locator('[data-calendar-view="semana"]').count()) === 1 &&
      (await studentPage.locator('input[type="date"][aria-label="Data"]').inputValue()) === today &&
      (await studentPage.locator('[role="group"][aria-label="Visualização"] a[aria-current="page"]').innerText()) === "Semana" &&
      params.path === "/aluno/calendario" &&
      params.view === "invalido",
  );
  const invalidFallbackText = await bodyText(studentPage);
  check("fallback de parâmetros inválidos não vaza erro interno", !hasInternalLeak(invalidFallbackText));

  // ---------- Vista Dia mobile: captura e estados ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${earlyDate}`);
  await waitCalendar(studentPage, "dia");
  const earlyCard = dayCard(studentPage, slotName("earlyFixed"));
  const neutralCard = dayCard(studentPage, slotName("nonOwnNeutral"));
  await earlyCard.waitFor({ state: "visible" });
  await neutralCard.waitFor({ state: "visible" });
  const earlyStyle = await earlyCard.evaluate((el) => ({
    own: el.getAttribute("data-own"),
    className: el.className,
    bg: getComputedStyle(el).backgroundColor,
  }));
  const neutralStyle = await neutralCard.evaluate((el) => ({
    own: el.getAttribute("data-own"),
    className: el.className,
    bg: getComputedStyle(el).backgroundColor,
  }));
  check(
    "Dia mobile mostra cards completos com própria destacada e não própria neutra",
    earlyStyle.own === "true" &&
      earlyStyle.className.includes("bg-[var(--pessego)]") &&
      earlyStyle.className.includes("border-[var(--preto)]") &&
      neutralStyle.own === "false" &&
      neutralStyle.className.includes("bg-[var(--pena)]") &&
      neutralStyle.className.includes("border-[var(--linha)]") &&
      earlyStyle.bg !== neutralStyle.bg &&
      (await earlyCard.innerText()).includes("Fixa") &&
      (await earlyCard.innerText()).includes("Agendada") &&
      (await earlyCard.getByRole("button", { name: "Avisar que não vou" }).count()) === 1,
  );
  const neutralCardText = await neutralCard.innerText();
  const neutralControls = await expectNoCardControls(neutralCard);
  check(
    "card não próprio mostra ocupação acessível 7 vagas livres de 8 e não tem ações do aluno",
    neutralCardText.includes("Agendada") &&
      !neutralCardText.includes(slotName("earlyFixed")) &&
      (await neutralCard.locator('[role="img"][aria-label="7 vagas livres de 8"]').count()) === 1 &&
      neutralControls.notice === 0 &&
      neutralControls.cancel === 0 &&
      neutralControls.book === 0,
  );
  const earlyDayText = await bodyText(studentPage);
  check(
    "Dia não expõe nomes, telefone, e-mail ou créditos de outros participantes",
    !earlyDayText.includes(OTHER_NAME) &&
      !earlyDayText.includes(OTHER_PHONE) &&
      !earlyDayText.includes(STUDENT_EMAIL) &&
      !earlyDayText.includes("Créditos"),
  );
  await captureFullPage(studentPage, "calendario-dia-mobile.running.png");

  // Já registrado (estático) nas duas faixas na vista Dia.
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${noticedEarlyDate}`);
  await waitCalendar(studentPage, "dia");
  const staticEarlyCard = dayCard(studentPage, slotName("noticedEarlyFixed"));
  await staticEarlyCard.waitFor({ state: "visible" });
  const staticEarlyText = await staticEarlyCard.innerText();
  check(
    "Dia mostra aviso estático >=24h como Cancelada, botão desabilitado e mensagem com vencimento",
    staticEarlyText.includes("Cancelada") &&
      staticEarlyText.includes("Aviso registrado") &&
      staticEarlyText.includes(
        `Aviso registrado. Você ganhou 1 crédito de reposição, válido até ${formatDayMonth(addDays(noticedEarlyDate, 30))}.`,
      ) &&
      (await staticEarlyCard.getByRole("button", { name: "Aviso registrado" }).isDisabled()) &&
      (await staticEarlyCard.getByRole("button", { name: "Avisar que não vou" }).count()) === 0,
  );
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${noticedLateDate}`);
  await waitCalendar(studentPage, "dia");
  const staticLateCard = dayCard(studentPage, slotName("noticedLateFixed"));
  await staticLateCard.waitFor({ state: "visible" });
  const staticLateText = await staticLateCard.innerText();
  check(
    "Dia mostra aviso estático <24h como Falta, botão desabilitado e mensagem sem crédito",
    staticLateText.includes("Falta") &&
      staticLateText.includes("Aviso registrado") &&
      staticLateText.includes("Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.") &&
      (await staticLateCard.getByRole("button", { name: "Aviso registrado" }).isDisabled()) &&
      (await staticLateCard.getByRole("button", { name: "Avisar que não vou" }).count()) === 0,
  );

  // ---------- Dia: aviso >=24h com falha, pendência, sucesso e refresh ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${earlyDate}`);
  await waitCalendar(studentPage, "dia");
  const earlyDateUrl = studentPage.url();
  const earlyCardAgain = dayCard(studentPage, slotName("earlyFixed"));
  await earlyCardAgain.getByRole("button", { name: "Avisar que não vou" }).click();
  dialog = await openDialog(studentPage);
  check(
    "confirmação de aviso no Dia tem o mesmo texto e ações",
    (await dialog.innerText()).includes("Você deseja avisar que não poderá comparecer a esta aula?") &&
      (await dialog.getByRole("button", { name: "Confirmar aviso" }).count()) === 1 &&
      (await dialog.getByRole("button", { name: "Manter aula" }).count()) === 1,
  );
  sql(`UPDATE class_slots SET status = 'INATIVA' WHERE id = ${quote(ids.slot_earlyFixed)}`);
  try {
    await dialog.getByRole("button", { name: "Confirmar aviso" }).click();
    const noticeError = studentPage.locator('[role="alert"][data-feedback="error"]');
    await noticeError.waitFor({ state: "visible", timeout: 45000 });
    const errorText = await noticeError.innerText();
    const afterErrorText = await bodyText(studentPage);
    check(
      "falha no aviso do Dia mantém URL, agenda completa e erro claro sem detalhes internos",
      errorText.includes("Esta aula não está disponível para aviso.") &&
        !hasInternalLeak(errorText) &&
        !hasInternalLeak(afterErrorText) &&
        studentPage.url() === earlyDateUrl &&
        (await dayCard(studentPage, slotName("earlyFixed")).isVisible()) &&
        (await dayCard(studentPage, slotName("nonOwnNeutral")).isVisible()) &&
        sql(`SELECT count(*) FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.session_date = ${quote(earlyDate)} AND b.booking_type = 'FIXED'`) === "0",
    );
  } finally {
    sql(`UPDATE class_slots SET status = 'ATIVA' WHERE id = ${quote(ids.slot_earlyFixed)}`);
  }
  await earlyCardAgain.getByRole("button", { name: "Avisar que não vou" }).click();
  dialog = await openDialog(studentPage);
  let interceptedPending = false;
  let releasePending = () => {};
  const pendingGate = new Promise((resolvePromise) => {
    releasePending = resolvePromise;
  });
  const pendingRoute = async (route) => {
    if (route.request().method() === "POST" && !interceptedPending) {
      interceptedPending = true;
      await pendingGate;
    }
    await route.continue();
  };
  await studentPage.route("**/aluno/calendario**", pendingRoute);
  try {
    await dialog.getByRole("button", { name: "Confirmar aviso" }).click();
    for (let attempt = 0; attempt < 100 && !interceptedPending; attempt += 1) {
      await sleep(50);
    }
    await earlyCardAgain.getByRole("button", { name: "Avisar que não vou" }).click();
    const pendingDialog = await openDialog(studentPage);
    const pendingDisabled = await pendingDialog.getByRole("button", { name: "Confirmar aviso" }).isDisabled();
    check(
      "enquanto a action de aviso está pendente o botão de confirmar fica desabilitado",
      interceptedPending && pendingDisabled,
    );
    await pendingDialog.getByRole("button", { name: "Manter aula" }).click();
    releasePending();
    const earlySuccess = studentPage.locator('[role="status"][data-feedback="success"]');
    await earlySuccess.waitFor({ state: "visible", timeout: 45000 });
    const earlySuccessText = await earlySuccess.innerText();
    check(
      "sucesso no aviso do Dia >=24h mostra feedback exato e persiste CANCELADA com crédito até +30 dias",
      earlySuccessText.includes("Aviso registrado. Você ganhou 1 crédito de reposição.") &&
        sql(`SELECT b.status FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.class_slot_id = ${quote(ids.slot_earlyFixed)} AND cs.session_date = ${quote(earlyDate)} AND b.booking_type = 'FIXED'`) === "CANCELADA" &&
        sql(`SELECT (expires_at AT TIME ZONE 'America/Sao_Paulo')::date FROM credits WHERE student_id = ${quote(ids.student)} AND source = 'CANCELAMENTO_AULA_FIXA' ORDER BY generated_at DESC, id DESC LIMIT 1`) === addDays(earlyDate, 30),
    );
    await waitForSql(
      `SELECT count(*) FROM credits WHERE student_id = ${quote(ids.student)} AND source = 'CANCELAMENTO_AULA_FIXA' AND status = 'DISPONIVEL'`,
      (value) => value === "2",
    );
    await earlyCardAgain.getByRole("button", { name: "Aviso registrado" }).waitFor({ state: "visible", timeout: 20000 });
    const refreshedEarlyText = await earlyCardAgain.innerText();
    check(
      "depois do sucesso o Dia permanece na mesma data e o card atualiza para Cancelada/Aviso registrado",
      studentPage.url() === earlyDateUrl &&
        refreshedEarlyText.includes("Cancelada") &&
        refreshedEarlyText.includes("Aviso registrado") &&
        refreshedEarlyText.includes(
          `Aviso registrado. Você ganhou 1 crédito de reposição, válido até ${formatDayMonth(addDays(earlyDate, 30))}.`,
        ) &&
        (await earlyCardAgain.getByRole("button", { name: "Avisar que não vou" }).count()) === 0 &&
        (await dayCard(studentPage, slotName("nonOwnNeutral")).isVisible()) &&
        (await studentPage.locator('[data-calendar-view="dia"]').count()) === 1,
    );
  } finally {
    releasePending();
    await studentPage.unroute("**/aluno/calendario**", pendingRoute).catch(() => undefined);
  }

  // ---------- Dia: aviso <24h sucesso ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${lateDate}`);
  await waitCalendar(studentPage, "dia");
  const lateCard = dayCard(studentPage, slotName("lateFixed"));
  await lateCard.waitFor({ state: "visible" });
  const creditCountBeforeLateNotice = sql(`SELECT count(*) FROM credits WHERE student_id = ${quote(ids.student)}`);
  await lateCard.getByRole("button", { name: "Avisar que não vou" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar aviso" }).click();
  const lateSuccess = studentPage.locator('[role="status"][data-feedback="success"]');
  await lateSuccess.waitFor({ state: "visible", timeout: 45000 });
  const lateSuccessText = await lateSuccess.innerText();
  await lateCard.getByRole("button", { name: "Aviso registrado" }).waitFor({ state: "visible", timeout: 20000 });
  check(
    "aviso no Dia abaixo de 24h registra Falta, não gera crédito e atualiza o card",
    lateSuccessText.includes("Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.") &&
      sql(`SELECT b.status FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.class_slot_id = ${quote(ids.slot_lateFixed)} AND cs.session_date = ${quote(lateDate)} AND b.booking_type = 'FIXED' AND b.status <> 'ATIVA'`) === "FALTA" &&
      sql(`SELECT count(*) FROM credits WHERE student_id = ${quote(ids.student)}`) === creditCountBeforeLateNotice &&
      (await lateCard.innerText()).includes("Falta") &&
      (await lateCard.innerText()).includes("Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.") &&
      (await lateCard.getByRole("button", { name: "Avisar que não vou" }).count()) === 0,
  );

  // ---------- Dia: cards sem ações em bloqueio, feriado, recesso, estúdio cancelado e histórico ----------
  const inactiveCases = [
    { key: "blockedOwnFixed", date: blockedOwnDate, status: "Cancelada", label: "Bloqueada" },
    { key: "holidayOwnFixed", date: holidayDate, status: "Cancelada", label: "Feriado" },
    { key: "closureOwnFixed", date: closureDate, status: "Cancelada", label: "Recesso" },
    { key: "studioCancelledOwnFixed", date: studioCancelledOwnDate, status: "Cancelada", label: "Origem" },
  ];
  const inactiveFailures = [];
  for (const item of inactiveCases) {
    await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${item.date}`);
    await waitCalendar(studentPage, "dia");
    const card = dayCard(studentPage, slotName(item.key));
    await card.waitFor({ state: "visible" });
    const text = await card.innerText();
    const own = await card.getAttribute("data-own");
    const controls = await expectNoCardControls(card);
    if (
      own !== "true" ||
      !text.includes(item.status) ||
      !text.includes("Fixa") ||
      controls.notice !== 0 ||
      controls.cancel !== 0 ||
      controls.book !== 0
    ) {
      inactiveFailures.push(`${item.key}:${own}:${text.replaceAll("\n", "/")}`);
    }
  }
  check(
    "Dia mantém aulas próprias bloqueadas/feriado/recesso/canceladas sem controles de ação",
    inactiveFailures.length === 0,
    inactiveFailures.join(" | "),
  );
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${blockedNonOwnDate}`);
  await waitCalendar(studentPage, "dia");
  const blockedNonOwn = dayCard(studentPage, slotName("blockedNonOwn"));
  await blockedNonOwn.waitFor({ state: "visible" });
  const blockedNonOwnText = await blockedNonOwn.innerText();
  const blockedNonOwnOwn = await blockedNonOwn.getAttribute("data-own");
  const blockedNonOwnControls = await expectNoCardControls(blockedNonOwn);
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${cancelledNonOwnDate}`);
  await waitCalendar(studentPage, "dia");
  const cancelledNonOwn = dayCard(studentPage, slotName("cancelledNonOwn"));
  await cancelledNonOwn.waitFor({ state: "visible" });
  const cancelledNonOwnText = await cancelledNonOwn.innerText();
  const cancelledNonOwnOwn = await cancelledNonOwn.getAttribute("data-own");
  const cancelledNonOwnControls = await expectNoCardControls(cancelledNonOwn);
  check(
    "Dia mostra aulas de estúdio bloqueadas/canceladas como neutras Cancelada/Bloqueada sem ações",
    blockedNonOwnOwn === "false" &&
      blockedNonOwnText.includes("Bloqueada") &&
      blockedNonOwnControls.notice === 0 &&
      blockedNonOwnControls.cancel === 0 &&
      blockedNonOwnControls.book === 0 &&
      cancelledNonOwnOwn === "false" &&
      cancelledNonOwnText.includes("Cancelada") &&
      cancelledNonOwnControls.notice === 0 &&
      cancelledNonOwnControls.cancel === 0 &&
      cancelledNonOwnControls.book === 0,
  );
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${historicalDate}`);
  await waitCalendar(studentPage, "dia");
  const historicalCard = dayCard(studentPage, slotName("historicalFixed"));
  await historicalCard.waitFor({ state: "visible" });
  const historicalText = await historicalCard.innerText();
  const historicalControls = await expectNoCardControls(historicalCard);
  check(
    "Dia em data histórica mostra Presença própria sem ações",
    (await historicalCard.getAttribute("data-own")) === "true" &&
      historicalText.includes("Fixa") &&
      historicalText.includes("Presença") &&
      historicalControls.notice === 0 &&
      historicalControls.cancel === 0 &&
      historicalControls.book === 0,
  );

  // Experimentais e avulsas próprias sem cancelamento; ocupação própria agregada.
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${experimentalDate}`);
  await waitCalendar(studentPage, "dia");
  const experimentalCard = dayCard(studentPage, slotName("experimentalExtra"));
  await experimentalCard.waitFor({ state: "visible" });
  const experimentalText = await experimentalCard.innerText();
  const experimentalOwn = await experimentalCard.getAttribute("data-own");
  const experimentalControls = await expectNoCardControls(experimentalCard);
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${singleDate}`);
  await waitCalendar(studentPage, "dia");
  const singleCard = dayCard(studentPage, slotName("singleExtra"));
  await singleCard.waitFor({ state: "visible" });
  const singleText = await singleCard.innerText();
  const singleOwn = await singleCard.getAttribute("data-own");
  const singleControls = await expectNoCardControls(singleCard);
  check(
    "aulas extras próprias EXPERIMENTAL e SINGLE aparecem destacadas como Aula extra/Agendada sem Cancelar aula extra",
    experimentalOwn === "true" &&
      experimentalText.includes("Aula extra") &&
      experimentalText.includes("Agendada") &&
      experimentalControls.cancel === 0 &&
      experimentalControls.notice === 0 &&
      experimentalControls.book === 0 &&
      singleOwn === "true" &&
      singleText.includes("Aula extra") &&
      singleText.includes("Agendada") &&
      singleControls.cancel === 0 &&
      singleControls.notice === 0 &&
      singleControls.book === 0 &&
      (await singleCard.locator('[role="img"][aria-label="7 vagas livres de 8"]').count()) === 1,
  );

  // ---------- Dia: cancelar aula extra >=24h com falha, sucesso e refresh ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${makeupEarlyDate}`);
  await waitCalendar(studentPage, "dia");
  const makeupEarlyUrl = studentPage.url();
  const makeupEarlyCard = dayCard(studentPage, slotName("makeupEarlyExtra"));
  await makeupEarlyCard.waitFor({ state: "visible" });
  check(
    "card de aula extra MAKEUP futura >=24h mostra Cancelar aula extra e ocupação própria",
    (await makeupEarlyCard.getAttribute("data-own")) === "true" &&
      (await makeupEarlyCard.innerText()).includes("Aula extra") &&
      (await makeupEarlyCard.innerText()).includes("Agendada") &&
      (await makeupEarlyCard.getByRole("button", { name: "Cancelar aula extra" }).count()) === 1 &&
      (await makeupEarlyCard.locator('[role="img"][aria-label="7 vagas livres de 8"]').count()) === 1,
  );
  await makeupEarlyCard.getByRole("button", { name: "Cancelar aula extra" }).click();
  dialog = await openDialog(studentPage);
  check(
    "cancelamento de aula extra no Dia pede confirmação com consequência das 24h",
    (await dialog.innerText()).includes("Com 24 horas ou mais de antecedência") &&
      (await dialog.innerText()).includes("Confirmar cancelamento") &&
      (await dialog.innerText()).includes("Manter aula extra"),
  );
  await dialog.getByRole("button", { name: "Manter aula extra" }).click();
  await sleep(250);
  check(
    "manter aula extra no Dia não muta reserva nem crédito",
    sql(`SELECT status FROM bookings WHERE id = ${quote(ids.bookingMakeupEarly)}`) === "ATIVA" &&
      sql(`SELECT status FROM credits WHERE id = ${quote(ids.creditMakeupEarly)}`) === "RESERVADO",
  );
  sql(`UPDATE bookings SET status = 'CANCELADA', cancelled_at = now(), cancelled_by = 'ALUNO' WHERE id = ${quote(ids.bookingMakeupEarly)}`);
  try {
    await makeupEarlyCard.getByRole("button", { name: "Cancelar aula extra" }).click();
    dialog = await openDialog(studentPage);
    await dialog.getByRole("button", { name: "Confirmar cancelamento" }).click();
    const cancelError = studentPage.locator('[role="alert"][data-feedback="error"]');
    await cancelError.waitFor({ state: "visible", timeout: 45000 });
    const cancelErrorText = await cancelError.innerText();
    const afterCancelError = await bodyText(studentPage);
    check(
      "falha ao cancelar aula extra mantém URL, card e agenda com erro claro sem detalhes internos",
      cancelErrorText.includes("Esta aula extra já foi cancelada ou não está mais ativa.") &&
        !hasInternalLeak(cancelErrorText) &&
        !hasInternalLeak(afterCancelError) &&
        studentPage.url() === makeupEarlyUrl &&
        (await makeupEarlyCard.isVisible()) &&
        (await makeupEarlyCard.getByRole("button", { name: "Cancelar aula extra" }).count()) === 1 &&
        (await studentPage.locator('[data-calendar-view="dia"]').count()) === 1,
    );
  } finally {
    sql(`UPDATE bookings SET status = 'ATIVA', cancelled_at = NULL, cancelled_by = NULL WHERE id = ${quote(ids.bookingMakeupEarly)}`);
  }
  await makeupEarlyCard.getByRole("button", { name: "Cancelar aula extra" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar cancelamento" }).click();
  const cancelEarlyFeedback = studentPage.locator('[role="status"][data-feedback="success"]');
  await cancelEarlyFeedback.waitFor({ state: "visible", timeout: 45000 });
  const cancelEarlyFeedbackText = await cancelEarlyFeedback.innerText();
  check(
    "cancelar aula extra no Dia >=24h devolve crédito Disponível com vencimento original e feedback exato",
    cancelEarlyFeedbackText.includes("Aula extra cancelada. Seu crédito voltou para Disponível e continua válido até o vencimento original.") &&
      sql(`SELECT status FROM bookings WHERE id = ${quote(ids.bookingMakeupEarly)}`) === "CANCELADA" &&
      sql(`SELECT status FROM credits WHERE id = ${quote(ids.creditMakeupEarly)}`) === "DISPONIVEL" &&
      sql(`SELECT (expires_at AT TIME ZONE 'America/Sao_Paulo')::date FROM credits WHERE id = ${quote(ids.creditMakeupEarly)}`) === addDays(makeupEarlyDate, 30),
  );
  await waitForSql(
    `SELECT count(*) FROM credits WHERE id = ${quote(ids.creditMakeupEarly)} AND used_booking_id IS NULL`,
    (value) => value === "1",
  );
  await waitForSql(
    `SELECT count(*) FROM bookings WHERE id = ${quote(ids.bookingMakeupEarly)} AND status = 'CANCELADA'`,
    (value) => value === "1",
  );
  await makeupEarlyCard.getByRole("button", { name: "Cancelar aula extra" }).waitFor({ state: "detached", timeout: 20000 });
  check(
    "após cancelar no Dia a URL/data permanecem e o card atualiza para Cancelada sem Cancelar e com Agendar liberado",
    studentPage.url() === makeupEarlyUrl &&
      (await makeupEarlyCard.innerText()).includes("Cancelada") &&
      (await makeupEarlyCard.innerText()).includes("Aula extra") &&
      (await makeupEarlyCard.getByRole("button", { name: "Cancelar aula extra" }).count()) === 0 &&
      (await makeupEarlyCard.getByRole("button", { name: "Agendar" }).count()) === 1,
  );

  // ---------- Dia: cancelar aula extra <24h sucesso ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${lateMakeupDate}`);
  await waitCalendar(studentPage, "dia");
  const lateMakeupCard = dayCard(studentPage, slotName("makeupLateExtra"));
  await lateMakeupCard.waitFor({ state: "visible" });
  await lateMakeupCard.getByRole("button", { name: "Cancelar aula extra" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar cancelamento" }).click();
  const cancelLateFeedback = studentPage.locator('[role="status"][data-feedback="success"]');
  await cancelLateFeedback.waitFor({ state: "visible", timeout: 45000 });
  const cancelLateFeedbackText = await cancelLateFeedback.innerText();
  await waitForSql(
    `SELECT status FROM credits WHERE id = ${quote(ids.creditMakeupLate)}`,
    (value) => value === "CANCELADO",
  );
  await waitForSql(
    `SELECT status FROM bookings WHERE id = ${quote(ids.bookingMakeupLate)}`,
    (value) => value === "FALTA",
  );
  await lateMakeupCard.getByRole("button", { name: "Cancelar aula extra" }).waitFor({ state: "detached", timeout: 20000 });
  check(
    "cancelar aula extra no Dia abaixo de 24h registra Falta, cancela o crédito e mostra feedback exato",
    cancelLateFeedbackText.includes("Aula extra cancelada. Como a aula acontece em menos de 24 horas, seu crédito foi cancelado e não poderá ser usado.") &&
      sql(`SELECT status FROM bookings WHERE id = ${quote(ids.bookingMakeupLate)}`) === "FALTA" &&
      sql(`SELECT status FROM credits WHERE id = ${quote(ids.creditMakeupLate)}`) === "CANCELADO" &&
      (await lateMakeupCard.innerText()).includes("Falta") &&
      (await lateMakeupCard.getByRole("button", { name: "Cancelar aula extra" }).count()) === 0,
  );

  // ---------- Dia: ausência de Agendar quando bloqueado por crédito, limite semanal, aula no dia ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${singleDate}`);
  await waitCalendar(studentPage, "dia");
  check(
    "Dia com aula própria ativa no dia não mostra Agendar em nenhum card",
    (await studentPage.locator('[data-calendar-view="dia"]').getByRole("button", { name: "Agendar" }).count()) === 0 &&
      (await dayCard(studentPage, slotName("singleExtra")).isVisible()) &&
      (await studentPage.locator('article[data-calendar-card="day"]').count()) >= 1,
  );
  const availableNow = idsFromCsv(
    sql(`SELECT string_agg(id::text, ',') FROM credits WHERE student_id = ${quote(ids.student)} AND status = 'DISPONIVEL'`),
  );
  sql(`UPDATE credits SET status = 'RESERVADO' WHERE id IN (${sqlDateArray(availableNow)})`);
  try {
    await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${eligibleDate}`);
    await waitCalendar(studentPage, "dia");
    const noCreditDayText = await bodyText(studentPage);
    check(
      "sem crédito válido o Dia mantém a agenda completa e não mostra Agendar",
      (await studentPage.locator('[data-calendar-view="dia"]').getByRole("button", { name: "Agendar" }).count()) === 0 &&
        (await dayCard(studentPage, slotName("eligibleTarget")).isVisible()) &&
        (await dayCard(studentPage, slotName("nonOwnNeutral")).count()) === 0 &&
        (await dayCard(studentPage, slotName("eligibleOther")).isVisible()) &&
        (await studentPage.locator('article[data-calendar-card="day"]').count()) >= 2 &&
        !hasInternalLeak(noCreditDayText),
    );
    await gotoPath(studentPage, "/aluno/repor");
    await waitStudentPage(studentPage);
    const noCreditReportText = await bodyText(studentPage);
    check(
      "/aluno/repor sem crédito válido mostra motivo claro de vazio",
      noCreditReportText.includes("Nenhuma aula disponível para agendar") &&
        noCreditReportText.includes("Você não tem crédito de reposição disponível para agendar uma aula extra."),
    );
  } finally {
    sql(`UPDATE credits SET status = 'DISPONIVEL' WHERE id IN (${sqlDateArray(availableNow)})`);
  }
  const availableExpiryRows = sql(
    `SELECT id || '|' || expires_at::text FROM credits WHERE student_id = ${quote(ids.student)} AND status = 'DISPONIVEL' ORDER BY id`,
  )
    .split("\n")
    .filter(Boolean);
  const tempBookings = [
    { slotId: ids.slot_filler1, date: today },
    { slotId: ids.slot_filler2, date: today },
    { slotId: ids.slot_filler1, date: addDays(baseMonday, -7) },
    { slotId: ids.slot_filler2, date: addDays(baseMonday, -7) },
    { slotId: ids.slot_filler1, date: earlyDate },
    { slotId: ids.slot_filler2, date: noticedEarlyDate },
  ].map((item) => ({
    ...item,
    sessionId: randomUUID(),
    bookingId: randomUUID(),
  }));
  sql(`
    ${tempBookings
      .map(
        (item) =>
          `INSERT INTO class_sessions (id, class_slot_id, session_date, status) VALUES (${quote(item.sessionId)}, ${quote(item.slotId)}, ${quote(item.date)}, 'AGENDADA');`,
      )
      .join("\n")}
    ${tempBookings
      .map(
        (item) =>
          `INSERT INTO bookings (id, student_id, class_session_id, booking_type, status) VALUES (${quote(item.bookingId)}, ${quote(ids.student)}, ${quote(item.sessionId)}, 'MAKEUP', 'ATIVA');`,
      )
      .join("\n")}
    UPDATE credits
    SET expires_at = (${quote(eligibleDate)}::date + time '23:59:59') AT TIME ZONE 'America/Sao_Paulo'
    WHERE student_id = ${quote(ids.student)} AND status = 'DISPONIVEL';
  `);
  try {
    await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${eligibleDate}`);
    await waitCalendar(studentPage, "dia");
    check(
      "limite semanal de 2 aulas extras esconde Agendar no Dia sem ocultar a agenda",
      (await studentPage.locator('[data-calendar-view="dia"]').getByRole("button", { name: "Agendar" }).count()) === 0 &&
        (await dayCard(studentPage, slotName("eligibleTarget")).isVisible()) &&
        (await studentPage.locator('article[data-calendar-card="day"]').count()) >= 2,
    );
    await gotoPath(studentPage, "/aluno/repor");
    await waitStudentPage(studentPage);
    const weeklyReportText = await bodyText(studentPage);
    check(
      "/aluno/repor no limite semanal mostra motivo claro de vazio",
      weeklyReportText.includes("Você já tem 2 aulas extras agendadas nesta semana. Escolha uma aula em outra semana."),
    );
  } finally {
    for (const row of availableExpiryRows) {
      const [id, expiresAt] = row.split("|");
      sql(`UPDATE credits SET expires_at = ${quote(expiresAt)}::timestamptz WHERE id = ${quote(id)}`);
    }
    sql(`DELETE FROM bookings WHERE id IN (${sqlDateArray(tempBookings.map((item) => item.bookingId))})`);
    sql(`DELETE FROM class_sessions WHERE id IN (${sqlDateArray(tempBookings.map((item) => item.sessionId))})`);
  }

  // ---------- Dia: Agendar no card — confirmação, falha, sucesso e refresh ----------
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${eligibleDate}`);
  await waitCalendar(studentPage, "dia");
  const eligibleUrl = studentPage.url();
  const targetCard = dayCard(studentPage, slotName("eligibleTarget"));
  const otherOptionCard = dayCard(studentPage, slotName("eligibleOther"));
  await targetCard.waitFor({ state: "visible" });
  await otherOptionCard.waitFor({ state: "visible" });
  check(
    "Dia em data elegível mostra Agendar nos cards com opção e não expõe ações em cards não elegíveis",
    (await targetCard.getByRole("button", { name: "Agendar" }).count()) === 1 &&
      (await otherOptionCard.getByRole("button", { name: "Agendar" }).count()) === 1 &&
      (await targetCard.getAttribute("data-own")) === "false" &&
      (await targetCard.locator('[role="img"][aria-label="8 vagas livres de 8"]').count()) === 1,
  );
  await targetCard.getByRole("button", { name: "Agendar" }).click();
  dialog = await openDialog(studentPage);
  const dayBookingDialogText = await dialog.innerText();
  check(
    "Agendar no card do Dia abre confirmação exata com Confirmar agendamento e Voltar",
    dayBookingDialogText.includes("Agendar aula") &&
      dayBookingDialogText.includes("Você usará 1 crédito para agendar esta aula. Deseja confirmar?") &&
      dayBookingDialogText.includes("Confirmar agendamento") &&
      dayBookingDialogText.includes("Voltar"),
  );
  await dialog.getByRole("button", { name: "Voltar" }).click();
  await sleep(250);
  check(
    "Voltar no agendamento do card não cria reserva",
    sql(`SELECT count(*) FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.session_date = ${quote(eligibleDate)} AND b.booking_type = 'MAKEUP'`) === "0",
  );
  const chosenCreditId = await targetCard.locator('input[name="creditId"]').inputValue();
  check(
    "ação do card carrega o crédito elegível escolhido deterministicamente",
    /^[0-9a-f-]{36}$/i.test(chosenCreditId) &&
      sql(`SELECT status FROM credits WHERE id = ${quote(chosenCreditId)}`) === "DISPONIVEL",
  );
  sql(`UPDATE credits SET status = 'RESERVADO' WHERE id = ${quote(chosenCreditId)}`);
  try {
    await targetCard.getByRole("button", { name: "Agendar" }).click();
    dialog = await openDialog(studentPage);
    await dialog.getByRole("button", { name: "Confirmar agendamento" }).click();
    const bookingError = studentPage.locator('[role="alert"][data-feedback="error"]');
    await bookingError.waitFor({ state: "visible", timeout: 45000 });
    const bookingErrorText = await bookingError.innerText();
    const afterBookingError = await bodyText(studentPage);
    check(
      "falha no agendamento do Dia mantém URL/data, agenda completa, card com Agendar e erro claro",
      bookingErrorText.includes("Você não tem crédito de reposição disponível e válido para agendar uma aula extra.") &&
        !hasInternalLeak(bookingErrorText) &&
        !hasInternalLeak(afterBookingError) &&
        studentPage.url() === eligibleUrl &&
        (await targetCard.isVisible()) &&
        (await targetCard.getByRole("button", { name: "Agendar" }).count()) === 1 &&
        (await targetCard.getAttribute("data-own")) === "false" &&
        (await studentPage.locator('article[data-calendar-card="day"]').count()) >= 2 &&
        sql(`SELECT count(*) FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.session_date = ${quote(eligibleDate)} AND b.booking_type = 'MAKEUP'`) === "0",
    );
  } finally {
    sql(`UPDATE credits SET status = 'DISPONIVEL' WHERE id = ${quote(chosenCreditId)}`);
  }
  await targetCard.getByRole("button", { name: "Agendar" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar agendamento" }).click();
  const bookingFeedback = studentPage.locator('[role="status"][data-feedback="success"]');
  await bookingFeedback.waitFor({ state: "visible", timeout: 45000 });
  const bookingFeedbackText = await bookingFeedback.innerText();
  const expectedBookedMessage = `Aula extra agendada para ${formatLongDate(eligibleDate)}, às ${hourLabel("18:00:00")} - ${slotName("eligibleTarget")}.`;
  await waitForSql(
    `SELECT count(*) FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.class_slot_id = ${quote(ids.slot_eligibleTarget)} AND cs.session_date = ${quote(eligibleDate)} AND b.booking_type = 'MAKEUP' AND b.status = 'ATIVA'`,
    (value) => value === "1",
  );
  const createdTargetBookingId = sql(
    `SELECT b.id FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.class_slot_id = ${quote(ids.slot_eligibleTarget)} AND cs.session_date = ${quote(eligibleDate)} AND b.booking_type = 'MAKEUP' AND b.status = 'ATIVA' LIMIT 1`,
  );
  check(
    "agendamento no Dia persiste reserva MAKEUP + crédito RESERVADO/uso e feedback com data/hora/modalidade",
    bookingFeedbackText.includes(expectedBookedMessage) &&
      sql(`SELECT status FROM credits WHERE id = ${quote(chosenCreditId)}`) === "RESERVADO" &&
      sql(`SELECT coalesce(used_booking_id::text, '') FROM credits WHERE id = ${quote(chosenCreditId)}`) === createdTargetBookingId &&
      sql(`SELECT count(*) FROM booking_credit_uses WHERE booking_id = ${quote(createdTargetBookingId)} AND credit_id = ${quote(chosenCreditId)}`) === "1",
  );
  await waitForSql(
    `SELECT b.status FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND cs.class_slot_id = ${quote(ids.slot_eligibleTarget)} AND cs.session_date = ${quote(eligibleDate)} AND b.booking_type = 'MAKEUP' LIMIT 1`,
    (value) => value === "ATIVA",
  );
  await studentPage.waitForFunction(
    ({ label }) => {
      const card = [...document.querySelectorAll('article[data-calendar-card="day"]')].find((el) => el.textContent?.includes(label));
      return Boolean(card && card.getAttribute("data-own") === "true" && card.textContent?.includes("Aula extra") && card.textContent?.includes("Cancelar aula extra"));
    },
    { label: slotName("eligibleTarget") },
    { timeout: 25000 },
  );
  const bookedTargetCard = dayCard(studentPage, slotName("eligibleTarget"));
  const bookedTargetText = await bookedTargetCard.innerText();
  const bookedTargetStyle = await bookedTargetCard.evaluate((el) => ({
    own: el.getAttribute("data-own"),
    className: el.className,
    bg: getComputedStyle(el).backgroundColor,
  }));
  check(
    "sucesso do Dia mantém URL/data e transforma o card em Aula extra/Agendada destacada com Cancelar aula extra",
    studentPage.url() === eligibleUrl &&
      bookedTargetStyle.own === "true" &&
      bookedTargetStyle.className.includes("bg-[var(--pessego)]") &&
      bookedTargetStyle.bg !== neutralStyle.bg &&
      bookedTargetText.includes("Aula extra") &&
      bookedTargetText.includes("Agendada") &&
      (await bookedTargetCard.getByRole("button", { name: "Agendar" }).count()) === 0 &&
      (await bookedTargetCard.getByRole("button", { name: "Cancelar aula extra" }).count()) === 1 &&
      (await dayCard(studentPage, slotName("eligibleOther")).isVisible()) &&
      (await studentPage.locator('article[data-calendar-card="day"]').count()) >= 2 &&
      !hasInternalLeak(await bodyText(studentPage)),
  );
  await gotoPath(studentPage, "/aluno/calendario?view=dia&data=" + eligibleDate);
  await waitCalendar(studentPage, "dia");
  await studentPage.setViewportSize(DESKTOP);
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${eligibleDate}`);
  await waitCalendar(studentPage, "dia");
  const bookedDesktopCard = dayCard(studentPage, slotName("eligibleTarget"));
  await bookedDesktopCard.waitFor({ state: "visible" });
  check(
    "Dia desktop após agendamento mantém card destacado com Aula extra/Agendada e Cancelar aula extra",
    (await bookedDesktopCard.getAttribute("data-own")) === "true" &&
      (await bookedDesktopCard.innerText()).includes("Aula extra") &&
      (await bookedDesktopCard.innerText()).includes("Agendada") &&
      (await bookedDesktopCard.getByRole("button", { name: "Cancelar aula extra" }).count()) === 1 &&
      (await dayCard(studentPage, slotName("eligibleOther")).getAttribute("data-own")) === "false",
  );
  await captureFullPage(studentPage, "calendario-dia-desktop.running.png");
  await studentPage.setViewportSize(MOBILE);

  // Segunda mutação consecutiva no mesmo Dia: cancelar a aula recém-agendada.
  await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${eligibleDate}`);
  await waitCalendar(studentPage, "dia");
  const freshTargetCard = dayCard(studentPage, slotName("eligibleTarget"));
  await freshTargetCard.getByRole("button", { name: "Cancelar aula extra" }).click();
  dialog = await openDialog(studentPage);
  await dialog.getByRole("button", { name: "Confirmar cancelamento" }).click();
  const secondRefreshFeedback = studentPage.locator('[role="status"][data-feedback="success"]');
  await secondRefreshFeedback.waitFor({ state: "visible", timeout: 45000 });
  const secondRefreshText = await secondRefreshFeedback.innerText();
  await waitForSql(
    `SELECT status FROM bookings WHERE id = ${quote(createdTargetBookingId)}`,
    (value) => value === "CANCELADA",
  );
  await waitForSql(
    `SELECT status FROM credits WHERE id = ${quote(chosenCreditId)}`,
    (value) => value === "DISPONIVEL",
  );
  await freshTargetCard.getByRole("button", { name: "Cancelar aula extra" }).waitFor({ state: "detached", timeout: 20000 });
  check(
    "segunda mutação seguida no Dia (cancelar aula recém-agendada) atualiza reserva, crédito, card e feedback",
    secondRefreshText.includes("Aula extra cancelada. Seu crédito voltou para Disponível e continua válido até o vencimento original.") &&
      sql(`SELECT status FROM bookings WHERE id = ${quote(createdTargetBookingId)}`) === "CANCELADA" &&
      sql(`SELECT status || '|' || coalesce(used_booking_id::text, '') FROM credits WHERE id = ${quote(chosenCreditId)}`) === "DISPONIVEL|" &&
      (await freshTargetCard.innerText()).includes("Cancelada") &&
      (await freshTargetCard.getByRole("button", { name: "Cancelar aula extra" }).count()) === 0 &&
      (await dayCard(studentPage, slotName("eligibleOther")).isVisible()),
  );
  await gotoPath(studentPage, "/aluno");
  await waitStudentPage(studentPage);
  const homeAfterDayMutations = await bodyText(studentPage);
  check(
    "Home reflete o cancelamento do Dia e não lista mais a aula extra cancelada",
    !homeAfterDayMutations.includes(slotName("eligibleTarget")) &&
      homeAfterDayMutations.includes(slotName("experimentalExtra")) &&
      homeAfterDayMutations.includes("Aulas extras agendadas"),
  );
  await gotoPath(studentPage, "/aluno/creditos");
  await waitStudentPage(studentPage);
  const creditsAfterMutations = await bodyText(studentPage);
  check(
    "Meus créditos reflete movimentações, disponíveis e cancelados após as ações",
    creditsAfterMutations.includes("Meus créditos") &&
      creditsAfterMutations.includes("Disponível") &&
      creditsAfterMutations.includes("Cancelado") &&
      creditsAfterMutations.includes("Cancelamento de aula fixa") &&
      creditsAfterMutations.includes("Histórico"),
  );
  await captureFullPage(studentPage, "creditos-mobile.running.png");
  await gotoPath(studentPage, "/aluno/perfil");
  await waitStudentPage(studentPage);
  await studentPage.getByRole("heading", { name: "Meu perfil", exact: true }).waitFor();
  const profileText = await bodyText(studentPage);
  const profileEditable = await studentPage
    .locator('[data-student-page="true"] input, [data-student-page="true"] select, [data-student-page="true"] textarea, [data-student-page="true"] form, [data-student-page="true"] button')
    .count();
  check(
    "Meu perfil é somente leitura com Seus dados e Aulas fixas ativas",
    profileText.includes("Seus dados") &&
      profileText.includes("Aulas fixas ativas") &&
      profileText.includes(STUDENT_NAME) &&
      profileText.includes(STUDENT_EMAIL) &&
      profileText.includes("Data de nascimento") &&
      profileText.includes("Data de matrícula") &&
      profileText.includes("Plano") &&
      profileEditable === 0,
  );
  await captureFullPage(studentPage, "perfil-mobile.running.png");

  // ---------- Estados vazios: créditos, Home sem crédito, perfil sem fixo, extras canceladas ----------
  const allOwnCreditIds = idsFromCsv(
    sql(`SELECT string_agg(id::text, ',') FROM credits WHERE student_id = ${quote(ids.student)}`),
  );
  if (allOwnCreditIds.length > 0) {
    sql(`UPDATE credits SET student_id = ${quote(ids.otherStudent)} WHERE id IN (${sqlDateArray(allOwnCreditIds)})`);
    try {
      await gotoPath(studentPage, "/aluno/creditos");
      await waitStudentPage(studentPage);
      const emptyCreditsText = await bodyText(studentPage);
      check(
        "Meus créditos vazio mostra estado próprio sem parecer erro",
        emptyCreditsText.includes("Você não tem créditos agora") &&
          emptyCreditsText.includes("Faltas avisadas com 24 horas ou mais geram crédito de reposição.") &&
          !emptyCreditsText.includes("Não foi possível carregar"),
      );
      await gotoPath(studentPage, "/aluno");
      await waitStudentPage(studentPage);
      const homeNoCredits = await bodyText(studentPage);
      check(
        "Home sem créditos mostra 0 créditos de reposição e não oferece Agendar",
        homeNoCredits.includes("0") &&
          homeNoCredits.includes("créditos de reposição") &&
          (await studentPage.getByRole("link", { name: "Agendar", exact: true }).count()) === 0 &&
          homeNoCredits.includes(slotName("earlyFixed")),
      );
      await gotoPath(studentPage, "/aluno/repor");
      await waitStudentPage(studentPage);
      const reporNoCredit = await bodyText(studentPage);
      check(
        "/aluno/repor sem créditos mostra vazio com motivo e mantém link da Home",
        reporNoCredit.includes("Nenhuma aula disponível para agendar") &&
          reporNoCredit.includes("Você não tem crédito de reposição disponível para agendar uma aula extra.") &&
          (await studentPage.getByRole("link", { name: "Voltar para a Home" }).count()) === 1,
      );
      await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${eligibleDate}`);
      await waitCalendar(studentPage, "dia");
      check(
        "Dia sem crédito permanece carregado com agenda e sem Agendar",
        (await studentPage.locator('[data-calendar-view="dia"]').getByRole("button", { name: "Agendar" }).count()) === 0 &&
          (await dayCard(studentPage, slotName("eligibleTarget")).isVisible()),
      );
    } finally {
      sql(`UPDATE credits SET student_id = ${quote(ids.student)} WHERE id IN (${sqlDateArray(allOwnCreditIds)})`);
    }
  }

  // Home sem aulas extras: cancelar todas as extras ativas restantes (inclusive via banco
  // apenas para checar a seção condicional) e restaurar os estados ativos ao final.
  const activeExtraRows = sql(
    `SELECT b.id || '|' || cs.session_date || '|' || b.booking_type || '|' || b.status FROM bookings b INNER JOIN class_sessions cs ON cs.id = b.class_session_id WHERE b.student_id = ${quote(ids.student)} AND b.booking_type IN ('MAKEUP','EXPERIMENTAL','SINGLE') AND b.status = 'ATIVA' ORDER BY b.id`,
  )
    .split("\n")
    .filter(Boolean);
  if (activeExtraRows.length > 0) {
    const activeExtraIds = activeExtraRows.map((row) => row.split("|")[0]);
    sql(`UPDATE bookings SET status = 'CANCELADA', cancelled_at = now(), cancelled_by = 'ALUNO' WHERE id IN (${sqlDateArray(activeExtraIds)})`);
    try {
      await gotoPath(studentPage, "/aluno");
      await waitStudentPage(studentPage);
      const homeWithoutExtras = await bodyText(studentPage);
      check(
        "Home omite completamente Aulas extras agendadas quando não há extras ativas",
        !homeWithoutExtras.includes("Aulas extras agendadas") &&
          !homeWithoutExtras.includes("Cancelar aula extra") &&
          homeWithoutExtras.includes("Suas aulas fixas"),
      );
    } finally {
      for (const row of activeExtraRows) {
        const [id, , , status] = row.split("|");
        sql(`UPDATE bookings SET status = ${quote(status)}, cancelled_at = NULL, cancelled_by = NULL WHERE id = ${quote(id)}`);
      }
    }
  }

  // Perfil sem aulas fixas ativas: desativar temporariamente os vínculos próprios.
  sql(`UPDATE fixed_enrollments SET status = 'INATIVA' WHERE student_id = ${quote(ids.student)}`);
  try {
    await gotoPath(studentPage, "/aluno/perfil");
    await waitStudentPage(studentPage);
    const profileEmptyText = await bodyText(studentPage);
    check(
      "Meu perfil sem aulas fixas ativas mostra vazio claro",
      profileEmptyText.includes("Nenhuma aula fixa ativa") &&
        !profileEmptyText.includes("Não foi possível carregar o perfil"),
    );
  } finally {
    for (const [key, , status] of ownCoverage) {
      if (status === "ATIVA") {
        sql(`UPDATE fixed_enrollments SET status = 'ATIVA' WHERE id = ${quote(ids[`enroll_${key}`])}`);
      }
    }
  }

  // ---------- Erros de leitura: Home, Créditos, Perfil, Repor e Calendário ----------
  await withRenamedTable("fixed_enrollments", async () => {
    await gotoPath(studentPage, "/aluno");
    await waitStudentPage(studentPage);
    const errorText = await bodyText(studentPage);
    check(
      "erro de leitura na Home mostra estado próprio, retry /aluno e não vaza interno",
      errorText.includes("Não foi possível carregar sua Home") &&
        errorText.includes("Tentar de novo") &&
        (await studentPage.getByRole("link", { name: "Tentar de novo" }).getAttribute("href")) === "/aluno" &&
        !hasInternalLeak(errorText),
    );
  });
  await gotoPath(studentPage, "/aluno");
  await waitStudentPage(studentPage);
  await studentPage.getByRole("heading", { name: "Suas aulas fixas" }).waitFor();
  check("retry da Home volta a carregar a tela normal", (await studentPage.getByRole("heading", { name: "Suas aulas fixas" }).count()) === 1);

  await withRenamedTable("credits", async () => {
    await gotoPath(studentPage, "/aluno/creditos");
    await waitStudentPage(studentPage);
    const errorText = await bodyText(studentPage);
    check(
      "erro de leitura em créditos mostra estado próprio, retry e não vaza interno",
      errorText.includes("Não foi possível carregar os créditos") &&
        errorText.includes("Tentar de novo") &&
        (await studentPage.getByRole("link", { name: "Tentar de novo" }).getAttribute("href")) === "/aluno/creditos" &&
        !hasInternalLeak(errorText),
    );
  });
  await withRenamedTable("plans", async () => {
    await gotoPath(studentPage, "/aluno/perfil");
    await waitStudentPage(studentPage);
    const errorText = await bodyText(studentPage);
    check(
      "erro de leitura no perfil mostra estado próprio, retry e não vaza interno",
      errorText.includes("Não foi possível carregar o perfil") &&
        errorText.includes("Tentar de novo") &&
        (await studentPage.getByRole("link", { name: "Tentar de novo" }).getAttribute("href")) === "/aluno/perfil" &&
        !hasInternalLeak(errorText),
    );
  });
  await withRenamedTable("credits", async () => {
    await gotoPath(studentPage, "/aluno/repor");
    await waitStudentPage(studentPage);
    const errorText = await bodyText(studentPage);
    check(
      "erro de leitura em Agendar aula mostra estado próprio, retry e não vaza interno",
      errorText.includes("Não foi possível carregar as aulas") &&
        errorText.includes("Tentar de novo") &&
        (await studentPage.getByRole("link", { name: "Tentar de novo" }).getAttribute("href")) === "/aluno/repor" &&
        !hasInternalLeak(errorText),
    );
  });

  await withRenamedTable("class_slots", async () => {
    await gotoPath(studentPage, `/aluno/calendario?view=dia&data=${earlyDate}`);
    await waitCalendar(studentPage, undefined, "error");
    const errorText = await bodyText(studentPage);
    check(
      "erro de leitura do calendário mantém cabeçalho/navegação, estado de erro e retry preservando view/data",
      (await studentPage.locator('[data-student-calendar-nav="true"]').count()) === 1 &&
        errorText.includes("Não foi possível carregar o calendário") &&
        errorText.includes("Tentar de novo") &&
        !errorText.includes("Nenhuma aula neste dia") &&
        !hasInternalLeak(errorText) &&
        (await studentPage.getByRole("link", { name: "Tentar de novo" }).getAttribute("href")) ===
          `/aluno/calendario?view=dia&data=${earlyDate}` &&
        (await studentPage.locator('[role="group"][aria-label="Visualização"] a[aria-current="page"]').innerText()) === "Dia",
    );
    await captureFullPage(studentPage, "calendario-erro-mobile.running.png");
  });
  await studentPage.getByRole("link", { name: "Tentar de novo" }).click();
  await waitCalendar(studentPage, "dia");
  params = calendarParams(studentPage);
  check(
    "retry do calendário volta à vista/data originais carregadas",
    params.view === "dia" &&
      params.data === earlyDate &&
      (await dayCard(studentPage, slotName("earlyFixed")).isVisible()),
  );

  // Erro de action também preserva opções de /aluno/repor.
  const reporOptionCredit = idsFromCsv(
    sql(`SELECT string_agg(id::text, ',') FROM credits WHERE student_id = ${quote(ids.student)} AND status = 'DISPONIVEL'`),
  );
  if (reporOptionCredit.length > 0) {
    await gotoPath(studentPage, "/aluno/repor");
    await waitStudentPage(studentPage);
    const reporTarget = studentPage.locator("li").filter({ hasText: slotName("eligibleTarget") }).first();
    await reporTarget.waitFor({ state: "visible" });
    const reporChosenCredit = await reporTarget.locator('input[name="creditId"]').inputValue();
    sql(`UPDATE credits SET status = 'RESERVADO' WHERE id = ${quote(reporChosenCredit)}`);
    try {
      await reporTarget.getByRole("button", { name: "Agendar" }).click();
      dialog = await openDialog(studentPage);
      await dialog.getByRole("button", { name: "Confirmar agendamento" }).click();
      const reporError = studentPage.locator('[role="alert"][data-feedback="error"]');
      await reporError.waitFor({ state: "visible", timeout: 45000 });
      const reporErrorText = await reporError.innerText();
      const reporAfterError = await bodyText(studentPage);
      check(
        "falha de agendamento em /aluno/repor preserva lista e mostra erro claro",
        reporErrorText.includes("Você não tem crédito de reposição disponível e válido para agendar uma aula extra.") &&
          !hasInternalLeak(reporErrorText) &&
          !hasInternalLeak(reporAfterError) &&
          (await reporTarget.isVisible()) &&
          (await reporTarget.getByRole("button", { name: "Agendar" }).count()) === 1,
      );
    } finally {
      sql(`UPDATE credits SET status = 'DISPONIVEL' WHERE id = ${quote(reporChosenCredit)}`);
    }
  }

  // ---------- Reduced motion ----------
  await studentPage.emulateMedia({ reducedMotion: "reduce" });
  await gotoPath(studentPage, `/aluno/calendario?view=semana&data=${today}`);
  await waitCalendar(studentPage, "semana");
  const reduced = await studentPage.evaluate(() => ({
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    transition: getComputedStyle(document.querySelector('a,button') ?? document.body).transitionDuration,
    animation: getComputedStyle(document.querySelector('a,button') ?? document.body).animationName,
  }));
  check(
    "prefers-reduced-motion remove transições, animações e scroll suave",
    reduced.scrollBehavior === "auto" &&
      (reduced.transition === "0s" || reduced.transition === "0s, 0s" || reduced.transition.startsWith("0s")) &&
      reduced.animation === "none",
    JSON.stringify(reduced),
  );
  await studentPage.emulateMedia({ reducedMotion: "no-preference" });

  // ---------- Sair pela sidebar desktop ----------
  await studentPage.setViewportSize(DESKTOP);
  await gotoPath(studentPage, "/aluno");
  await waitStudentPage(studentPage);
  await studentPage
    .locator('aside[aria-label="Navegação do aluno"]')
    .getByRole("button", { name: "Sair" })
    .click();
  await studentPage.waitForURL("**/login", { timeout: 30000 });
  check("Sair pela sidebar desktop encerra a sessão", new URL(studentPage.url()).pathname === "/login");

  check(
    "todas as 13 capturas obrigatórias foram geradas",
    CAPTURES.every((fileName) => {
      try {
        return statSync(resolve(OUT, fileName)).size > 1000;
      } catch {
        return false;
      }
    }),
    CAPTURES.filter((fileName) => {
      try {
        return statSync(resolve(OUT, fileName)).size <= 1000;
      } catch {
        return true;
      }
    }).join(", "),
  );
  check(
    "não houve erros de console nem respostas HTTP >=400 durante o walk",
    collector.consoleErrors.length === 0 && collector.badResponses.length === 0,
    [...collector.consoleErrors, ...collector.badResponses].slice(0, 5).join(" | "),
  );
} catch (error) {
  fatal = error;
  console.error("WALK ERROR:", error);
} finally {
  for (const context of [anonContext, orphanContext, adminContext, studentContext]) {
    await context?.close().catch(() => undefined);
  }
  await browser.close().catch(() => undefined);
  stopOwnedDevServer();
  restoreBaselineAndCleanup();
}

const failedChecks = results.filter((result) => !result.ok);
if (failedChecks.length > 0) {
  console.error(`FALHAS (${failedChecks.length}):`);
  for (const result of failedChecks) {
    console.error(`- ${result.name}${result.detail ? `: ${result.detail}` : ""}`);
  }
}
if (fatal) console.error(fatal.stack ?? fatal);
if (fatal || failed || results.length === 0) {
  process.exitCode = 1;
} else {
  console.log("walk: every student route, view, action and 13 captures passed");
}

async function weekCardsWithDuckLabel(page, label) {
  return page.locator(`[data-calendar-view="semana"] [role="img"][aria-label="${label}"]`).count();
}
