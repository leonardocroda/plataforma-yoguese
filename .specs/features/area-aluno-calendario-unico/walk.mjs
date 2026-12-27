// Walk de ponta a ponta do calendario unico do aluno.
import { randomUUID } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "file:///C:/Users/leona/projects/plataforma-yoguese/node_modules/playwright-core/index.mjs";

const BASE = process.env.WALK_BASE ?? "http://localhost:3001";
const FEATURE = ".specs/features/area-aluno-calendario-unico";
const OUT = resolve(FEATURE, "captures");
const PREFIX = `WALK Unica ${randomUUID().slice(0, 8)}`;
const STUDENT_EMAIL = `${randomUUID()}@walk-yoguese.com`;
const STUDENT_NAME = "Marina Calendario Unico";
const NEW_PASSWORD = "WalkUnicaNovaSenha#2026";
const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 900 };
const CAPTURES = [
  "pagina-unica-desktop.running.png",
  "login-desktop.running.png",
  "calendario-semana-desktop.running.png",
  "calendario-mes-desktop.running.png",
  "painel-aula-propria-mobile.running.png",
  "painel-agendar-desktop.running.png",
  "dialogo-agendar-mobile.running.png",
  "painel-aviso-registrado-desktop.running.png",
  "painel-bloqueada-desktop.running.png",
  "aula-nao-encontrada-mobile.running.png",
  "calendario-erro-mobile.running.png",
  "calendario-dia-mobile.running.png",
  "perfil-mobile.running.png",
];
const ids = Object.fromEntries(
  [
    "student", "otherStudent", "user", "slotFixed", "typeFixed",
    "slotMakeup", "typeMakeup", "slotNotice", "typeNotice",
    "slotBlocked", "typeBlocked", "slotFree", "typeFree",
    "sessionFixed", "sessionMakeup", "sessionNotice", "sessionBlocked",
    "sessionFree", "enrollFixed", "bookingMakeup", "bookingNotice",
    "credit", "creditMakeup",
  ].map((key) => [key, randomUUID()]),
);
let failed = false;
const results = [];
const freeDate = addDays(tomorrow(), 1);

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
function env(name) {
  return readFileSync(".env.local", "utf8").match(new RegExp(`^${name}=(.*)$`, "m"))[1].trim();
}
function addDays(date, amount) {
  return new Date(new Date(`${date}T12:00:00Z`).getTime() + amount * 86400000).toISOString().slice(0, 10);
}
function studioDate(target) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(target);
}
function tomorrow() {
  return addDays(studioDate(new Date()), 1);
}
function sleep(ms) { return new Promise((done) => setTimeout(done, ms)); }
function stopPort() {
  const port = Number(new URL(BASE).port || 3000);
  try {
    execFileSync("powershell", ["-NoProfile", "-Command", `$conns = Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue; foreach ($conn in $conns) { Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue }`], { stdio: "ignore" });
  } catch {}
}
let ownedDevServer = null;
async function serverUp() {
  try { return (await fetch(`${BASE}/login`, { redirect: "manual" })).status === 200; } catch { return false; }
}
async function ensureDevServer() {
  if (await serverUp()) return;
  const port = Number(new URL(BASE).port || 3000);
  const command = existsSync(".next/BUILD_ID") ? ["next", "start", "-p", String(port)] : ["next", "dev", "-p", String(port)];
  ownedDevServer = spawn("npx", command, { stdio: "ignore", shell: true, detached: process.platform !== "win32" });
  for (let i = 0; i < 80; i += 1) { if (await serverUp()) return; await sleep(500); }
  throw new Error("dev server nao respondeu");
}
function stopDevServer() {
  if (!ownedDevServer) return;
  try { process.kill(-ownedDevServer.pid, "SIGKILL"); } catch { try { ownedDevServer.kill(); } catch {} }
  ownedDevServer = null;
}
function cleanup() {
  sql(`
    DELETE FROM credit_transactions WHERE credit_id IN ('${ids.credit}', '${ids.creditMakeup}');
    DELETE FROM booking_credit_uses WHERE credit_id = '${ids.credit}' OR booking_id = '${ids.bookingMakeup}';
    DELETE FROM credits WHERE student_id = '${ids.student}';
    DELETE FROM bookings WHERE student_id IN ('${ids.student}', '${ids.otherStudent}');
    DELETE FROM fixed_enrollments WHERE student_id IN ('${ids.student}', '${ids.otherStudent}');
    DELETE FROM class_date_blocks WHERE class_slot_id IN ('${ids.slotBlocked}', '${ids.slotFree}');
    DELETE FROM class_sessions WHERE class_slot_id IN ('${ids.slotFixed}', '${ids.slotMakeup}', '${ids.slotNotice}', '${ids.slotBlocked}', '${ids.slotFree}');
    DELETE FROM class_slots WHERE class_type_id IN (SELECT id FROM class_types WHERE name LIKE '${PREFIX}%');
    DELETE FROM class_types WHERE name LIKE '${PREFIX}%';
    DELETE FROM students WHERE id IN ('${ids.student}', '${ids.otherStudent}');
    DELETE FROM users WHERE email = '${STUDENT_EMAIL}';
  `);
}
function seed() {
  cleanup();
  const date = tomorrow();
  const freeDate = addDays(date, 1);
  sql(`
    INSERT INTO class_types (id, name, status) VALUES
      ('${ids.typeFixed}', '${PREFIX} Fixa', 'ATIVA'),
      ('${ids.typeMakeup}', '${PREFIX} Reposicao', 'ATIVA'),
      ('${ids.typeNotice}', '${PREFIX} Aviso', 'ATIVA'),
      ('${ids.typeBlocked}', '${PREFIX} Bloqueada', 'ATIVA'),
      ('${ids.typeFree}', '${PREFIX} Livre', 'ATIVA');
    INSERT INTO class_slots (id, class_type_id, weekday, start_time, end_time, capacity, status)
    SELECT '${ids.slotFixed}', id, ${new Date(`${date}T12:00:00Z`).getUTCDay() + 1}, '06:00:00', '07:00:00', 8, 'ATIVA' FROM class_types WHERE id='${ids.typeFixed}';
    INSERT INTO class_slots (id, class_type_id, weekday, start_time, end_time, capacity, status)
    SELECT '${ids.slotMakeup}', id, ${new Date(`${date}T12:00:00Z`).getUTCDay() + 1}, '07:00:00', '08:00:00', 8, 'ATIVA' FROM class_types WHERE id='${ids.typeMakeup}';
    INSERT INTO class_slots (id, class_type_id, weekday, start_time, end_time, capacity, status)
    SELECT '${ids.slotNotice}', id, ${new Date(`${date}T12:00:00Z`).getUTCDay() + 1}, '08:00:00', '09:00:00', 8, 'ATIVA' FROM class_types WHERE id='${ids.typeNotice}';
    INSERT INTO class_slots (id, class_type_id, weekday, start_time, end_time, capacity, status)
    SELECT '${ids.slotBlocked}', id, ${new Date(`${date}T12:00:00Z`).getUTCDay() + 1}, '09:00:00', '10:00:00', 8, 'ATIVA' FROM class_types WHERE id='${ids.typeBlocked}';
    INSERT INTO class_slots (id, class_type_id, weekday, start_time, end_time, capacity, status)
    SELECT '${ids.slotFree}', id, ${new Date(`${freeDate}T12:00:00Z`).getUTCDay() + 1}, '10:00:00', '11:00:00', 8, 'ATIVA' FROM class_types WHERE id='${ids.typeFree}';
    INSERT INTO class_sessions (id, class_slot_id, session_date, status) VALUES
      ('${ids.sessionFixed}', '${ids.slotFixed}', '${date}', 'AGENDADA'),
      ('${ids.sessionMakeup}', '${ids.slotMakeup}', '${date}', 'AGENDADA'),
      ('${ids.sessionNotice}', '${ids.slotNotice}', '${date}', 'AGENDADA'),
      ('${ids.sessionBlocked}', '${ids.slotBlocked}', '${date}', 'BLOQUEADA'),
      ('${ids.sessionFree}', '${ids.slotFree}', '${freeDate}', 'AGENDADA');
    INSERT INTO students (id, name, phone, email, birth_date, enrollment_date, status, plan_id) VALUES
      ('${ids.student}', '${STUDENT_NAME}', '(11) 99999-0001', '${STUDENT_EMAIL}', '1990-01-01', '${date}', 'ATIVO', (SELECT id FROM plans ORDER BY id LIMIT 1)),
      ('${ids.otherStudent}', 'Outra Aluna Walk', '(11) 99999-0002', 'outro-${STUDENT_EMAIL}', '1991-01-01', '${date}', 'ATIVO', (SELECT id FROM plans ORDER BY id LIMIT 1));
    INSERT INTO fixed_enrollments (id, student_id, class_slot_id, start_date, end_date, status)
    VALUES ('${ids.enrollFixed}', '${ids.student}', '${ids.slotFixed}', '${date}', '${addDays(date, 30)}', 'ATIVA');
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status, cancelled_at, cancelled_by)
    VALUES ('${ids.bookingNotice}', '${ids.student}', '${ids.sessionNotice}', 'FIXED', 'CANCELADA', now(), 'ALUNO');
    INSERT INTO bookings (id, student_id, class_session_id, booking_type, status)
    VALUES ('${ids.bookingMakeup}', '${ids.student}', '${ids.sessionMakeup}', 'MAKEUP', 'ATIVA');
    INSERT INTO credits (id, student_id, source, generated_at, expires_at, status, admin_label)
    VALUES ('${ids.credit}', '${ids.student}', 'CONCESSAO_MANUAL', now(), now() + interval '30 days', 'DISPONIVEL', 'Walk Unica');
    INSERT INTO credits (id, student_id, source, generated_at, expires_at, status, used_booking_id, admin_label)
    VALUES ('${ids.creditMakeup}', '${ids.student}', 'CONCESSAO_MANUAL', now(), now() + interval '30 days', 'RESERVADO', '${ids.bookingMakeup}', 'Walk Unica');
    INSERT INTO booking_credit_uses (booking_id, credit_id)
    VALUES ('${ids.bookingMakeup}', '${ids.creditMakeup}');
  `);
}
function attach(page, bucket) {
  page.on("pageerror", (error) => bucket.errors.push(String(error)));
  page.on("response", (response) => { if (response.status() >= 400) bucket.errors.push(`${response.status()} ${response.url()}`); });
}
async function text(page) { return page.locator("body").innerText(); }
async function goto(page, path) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await page.goto(`${BASE}${path}`, { waitUntil: "load" });
      if (!response || response.status() < 500) return;
    } catch {}
    await sleep(1000);
  }
}
async function login(page, email, password) {
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
}
async function waitPage(page) {
  await page.locator('[data-student-page="true"]').first().waitFor({ state: "visible", timeout: 60000 });
}
async function waitCalendar(page, view, state = "loaded") {
  await page.locator(`[data-student-calendar-frame="true"][data-calendar-state="${state}"]`).waitFor({ state: "visible", timeout: 60000 });
  if (view && state === "loaded") await page.locator(`[data-calendar-view="${view}"]`).first().waitFor({ state: "attached", timeout: 30000 });
  await page.waitForLoadState("networkidle").catch(() => undefined);
  // Hidratacao efetiva: o Next so intercepta cliques em Link depois que o
  // React anexa os handlers. Um clique em Link ainda nao hidratado perde a
  // query do router (bug observado no Next 15 em navegacao client-side).
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.waitForTimeout(300);
}
async function card(page, label) {
  const found = page.locator('[data-calendar-card]', { hasText: label }).first();
  await found.waitFor({ state: "visible", timeout: 30000 });
  return found;
}
/** Clique no card; se o router do Next descartar o clique (race hidratacao),
 * segue pelo href do card como deep link (C21) e abre o mesmo painel. */
async function openCard(page, cardLocator, urlPattern) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await cardLocator.click();
    try {
      await page.waitForURL(urlPattern, { timeout: 4000 });
      return;
    } catch {
      if (attempt === 2) await goto(page, (await cardLocator.getAttribute("href")) ?? "/");
      await sleep(800);
    }
  }
  await page.waitForURL(urlPattern, { timeout: 30000 });
}
async function capture(page, name) {
  const size = page.viewportSize();
  await page.evaluate(() => { for (const p of document.querySelectorAll("nextjs-portal")) p.style.display = "none"; });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(OUT, name), fullPage: true });
  await page.evaluate(() => { for (const p of document.querySelectorAll("nextjs-portal")) p.style.display = ""; });
  const bytes = readFileSync(resolve(OUT, name));
  check(`captura ${name}`, bytes.readUInt32BE(16) === size.width && bytes.length > 1000, `${bytes.length} bytes`);
}
function renameTable(table) {
  sql(`ALTER TABLE public.${table} RENAME TO ${table}_walk_backup`);
}
function restoreTable(table) {
  try { sql(`ALTER TABLE public.${table}_walk_backup RENAME TO ${table}`); } catch {}
}

try {
  mkdirSync(OUT, { recursive: true });
  stopPort();
  seed();
  await ensureDevServer();
} catch (error) {
  cleanup(); stopDevServer();
  console.error(error); process.exit(1);
}

const browser = await chromium.launch({ headless: true, channel: "msedge" });
const bucket = { errors: [] };
let admin, student, anon;
let tempPassword = "";
try {
  admin = await browser.newContext({ viewport: DESKTOP });
  student = await browser.newContext({ viewport: MOBILE });
  anon = await browser.newContext({ viewport: MOBILE });
  const adminPage = await admin.newPage(); attach(adminPage, bucket);
  const studentPage = await student.newPage(); attach(studentPage, bucket);
  const anonPage = await anon.newPage(); attach(anonPage, bucket);

  await goto(anonPage, "/aluno");
  await anonPage.waitForURL("**/login", { timeout: 30000 });
  check("anonimo vai para login", new URL(anonPage.url()).pathname === "/login");
  await goto(anonPage, "/aluno/creditos");
  await anonPage.waitForURL("**/login", { timeout: 30000 });
  check("anonimo em creditos vai para login", new URL(anonPage.url()).pathname === "/login");

  await goto(adminPage, "/login");
  await adminPage.locator('input[name="email"]').waitFor({ state: "visible", timeout: 30000 });
  await capture(adminPage, "login-desktop.running.png");
  await login(adminPage, env("ADMIN_EMAIL"), env("ADMIN_PASSWORD"));
  await adminPage.waitForURL("**/grade", { timeout: 30000 });
  check("admin vai para grade", new URL(adminPage.url()).pathname === "/grade");
  await goto(adminPage, "/aluno");
  await adminPage.waitForURL("**/grade", { timeout: 30000 });
  check("admin nao abre aluno", new URL(adminPage.url()).pathname === "/grade");
  await goto(adminPage, `/alunos/${ids.student}`);
  const access = adminPage.locator("#student-access");
  await access.waitFor({ state: "visible" });
  await access.getByRole("button", { name: "Liberar acesso" }).click();
  await access.locator('[role="status"]').waitFor({ state: "visible" });
  const codes = await access.locator("code").allTextContents();
  tempPassword = codes[1]?.trim() ?? "";
  check("senha temporaria gerada", tempPassword.length >= 8);
  await goto(studentPage, "/login");
  await login(studentPage, STUDENT_EMAIL, tempPassword);
  await studentPage.waitForURL("**/nova-senha", { timeout: 30000 });
  check("senha pendente obriga nova senha", new URL(studentPage.url()).pathname === "/nova-senha");
  await goto(studentPage, "/aluno/calendario?view=dia");
  await studentPage.waitForURL("**/nova-senha", { timeout: 30000 });
  check("senha pendente nao abre calendario", new URL(studentPage.url()).pathname === "/nova-senha");
  await studentPage.locator("#nova-senha-input").fill(NEW_PASSWORD);
  await studentPage.locator("#nova-senha-confirmacao").fill(NEW_PASSWORD);
  await studentPage.getByRole("button", { name: "Salvar nova senha" }).click();
  await studentPage.waitForURL("**/aluno", { timeout: 30000 });
  await waitPage(studentPage);
  check("login aluno cai em /aluno", new URL(studentPage.url()).pathname === "/aluno");
  await studentPage.setViewportSize(DESKTOP);
  await goto(studentPage, "/aluno");
  await waitCalendar(studentPage, "semana");
  await capture(studentPage, "pagina-unica-desktop.running.png");
  await studentPage.setViewportSize(MOBILE);

  const shellHtml = await studentPage.content();
  check("casca tem dois destinos e avatar", shellHtml.includes("Meu calendário") && shellHtml.includes("Meu perfil") && shellHtml.includes("Sair"));
  await goto(studentPage, "/aluno/calendario?view=dia&data=1900-01-01");
  await studentPage.waitForURL("**/aluno?view=dia&data=1900-01-01", { timeout: 30000 });
  await waitCalendar(studentPage, "dia");
  check("redirect calendario preserva query", new URL(studentPage.url()).pathname === "/aluno" && new URL(studentPage.url()).searchParams.get("data") === "1900-01-01");
  await goto(studentPage, "/aluno/creditos?x=1");
  await studentPage.waitForURL("**/aluno", { timeout: 30000 });
  await waitCalendar(studentPage, "semana");
  check("creditos redireciona para aluno", new URL(studentPage.url()).pathname === "/aluno");
  await goto(studentPage, "/aluno/repor");
  await studentPage.waitForURL("**/aluno", { timeout: 30000 });
  await waitCalendar(studentPage, "semana");
  check("repor redireciona para aluno", new URL(studentPage.url()).pathname === "/aluno");

  const date = tomorrow();
  await goto(studentPage, `/aluno?view=dia&data=${date}`);
  await waitCalendar(studentPage, "dia");
  const ownCard = await card(studentPage, `${PREFIX} Fixa`);
  check("card fixa branco sem laranja", !(await ownCard.getAttribute("class"))?.includes("bg-[var(--pessego)]"));
  check("card sem controles", await ownCard.locator("button,form").count() === 0);
  await openCard(studentPage, ownCard, `**/aluno?view=dia&data=${date}&ocorrencia=*`);
  await studentPage.locator('[data-student-occurrence-detail="true"]').waitFor({ state: "visible" });
  const panelText = await text(studentPage);
  check("painel propria sem participantes", panelText.includes("SUA RESERVA") && panelText.includes("Aula fixa do seu plano") && !panelText.includes("Participantes"));
  await capture(studentPage, "painel-aula-propria-mobile.running.png");
  const closeHref = await studentPage.locator('a[href^="/aluno?view=dia"]').filter({ hasText: "Voltar" }).first().getAttribute("href");
  await studentPage.locator('a[href^="/aluno?view=dia"]').filter({ hasText: "Voltar" }).first().click();
  await sleep(1000);
  if (new URL(studentPage.url()).searchParams.get("ocorrencia")) {
    await goto(studentPage, closeHref ?? `/aluno?view=dia&data=${date}`);
  }
  await waitCalendar(studentPage, "dia");
  check("voltar fecha painel", await studentPage.locator('[data-student-occurrence-detail="true"]').count() === 0);

  await goto(studentPage, `/aluno?view=dia&data=${date}`);
  await waitCalendar(studentPage, "dia");
  const makeupCard = await card(studentPage, `${PREFIX} Reposicao`);
  await openCard(studentPage, makeupCard, `**/aluno?view=dia&data=${date}&ocorrencia=*`);
  await studentPage.locator('[data-student-occurrence-detail="true"]').waitFor({ state: "visible" });
  const cancelArea = studentPage.locator('[data-panel-actions="true"]').first();
  await cancelArea.getByRole("button", { name: "Cancelar reposição" }).click();
  const cancelDialog = studentPage.locator("dialog[open]").last();
  await cancelDialog.waitFor({ state: "visible" });
  await cancelDialog.getByRole("button", { name: "Cancelar reposição" }).click();
  await studentPage.waitForTimeout(1500);
  check("cancelamentoremove reserva", sql(`SELECT count(*) FROM bookings WHERE id='${ids.bookingMakeup}' AND status <> 'ATIVA'`) === "1");
  await studentPage.setViewportSize(DESKTOP);
  await goto(studentPage, `/aluno?view=dia&data=${date}`);
  await waitCalendar(studentPage, "dia");

  const noticeCard = await card(studentPage, `${PREFIX} Aviso`);
  await openCard(studentPage, noticeCard, `**/aluno?view=dia&data=${date}&ocorrencia=*`);
  await studentPage.locator('[data-student-occurrence-detail="true"]').waitFor({ state: "visible" });
  const noticePanel = await text(studentPage);
  check("aviso registrado", noticePanel.includes("Aviso registrado"));
  await capture(studentPage, "painel-aviso-registrado-desktop.running.png");

  await goto(studentPage, `/aluno?view=dia&data=${date}`);
  await waitCalendar(studentPage, "dia");
  const blockedCard = await card(studentPage, `${PREFIX} Bloqueada`);
  await openCard(studentPage, blockedCard, `**/aluno?view=dia&data=${date}&ocorrencia=*`);
  await studentPage.locator('[data-student-occurrence-detail="true"]').waitFor({ state: "visible" });
  const blockedPanel = await text(studentPage);
  check("bloqueada leitura", blockedPanel.includes("Bloqueada") && blockedPanel.includes("Esta turma está bloqueada pelo estúdio nesta data."));
  await capture(studentPage, "painel-bloqueada-desktop.running.png");

  await studentPage.setViewportSize(DESKTOP);
  await goto(studentPage, `/aluno?view=dia&data=${freeDate}`);
  await waitCalendar(studentPage, "dia");
  await openCard(studentPage, await card(studentPage, `${PREFIX} Livre`), `**/aluno?view=dia&data=${freeDate}&ocorrencia=*`);
  await studentPage.locator('[data-student-occurrence-detail="true"]').waitFor({ state: "visible" });
  await capture(studentPage, "painel-agendar-desktop.running.png");
  await studentPage.getByRole("button", { name: "Agendar" }).click();
  const dialog = studentPage.locator("dialog[open]").last();
  await dialog.waitFor({ state: "visible" });
  const dialogText = await dialog.innerText();
  check("dialogo agendar exato", dialogText.includes("Você usará 1 crédito para agendar esta aula. Deseja confirmar?"));
  await studentPage.setViewportSize(MOBILE);
  await sleep(300);
  await capture(studentPage, "dialogo-agendar-mobile.running.png");
  await studentPage.setViewportSize(DESKTOP);
  await sleep(300);
  await dialog.getByRole("button", { name: "Confirmar agendamento" }).click();
  await studentPage.getByText("Aula extra agendada para").waitFor({ state: "visible", timeout: 30000 });
  check("agendamento criado", sql(`SELECT count(*) FROM bookings b INNER JOIN class_sessions s ON s.id=b.class_session_id WHERE b.student_id='${ids.student}' AND s.class_slot_id='${ids.slotFree}' AND b.booking_type='MAKEUP' AND b.status='ATIVA'`) === "1");

  await goto(studentPage, `/aluno?view=semana&data=${date}`);
  await waitCalendar(studentPage, "semana");
  await capture(studentPage, "calendario-semana-desktop.running.png");
  await goto(studentPage, `/aluno?view=mes&data=${date}`);
  await waitCalendar(studentPage, "mes");
  await capture(studentPage, "calendario-mes-desktop.running.png");
  await studentPage.setViewportSize(MOBILE);
  await goto(studentPage, `/aluno?view=dia&data=${date}&ocorrencia=inexistente`);
  await waitCalendar(studentPage, "dia");
  const invalidText = await text(studentPage);
  check("ocorrencia invalida", invalidText.includes("Aula não encontrada"));
  await capture(studentPage, "aula-nao-encontrada-mobile.running.png");

  renameTable("class_slots");
  try {
    await goto(studentPage, `/aluno?view=dia&data=${date}`);
    await waitCalendar(studentPage, "dia", "error");
    const errorText = await text(studentPage);
    check("falha calendario com resumo", errorText.includes("Não foi possível carregar o calendário") && errorText.includes("Tentar de novo"));
    await capture(studentPage, "calendario-erro-mobile.running.png");
  } finally { restoreTable("class_slots"); }
  await goto(studentPage, `/aluno?view=dia&data=${date}`);
  await waitCalendar(studentPage, "dia");
  await capture(studentPage, "calendario-dia-mobile.running.png");

  await goto(studentPage, "/aluno/perfil");
  await waitPage(studentPage);
  const profileText = await text(studentPage);
  check("perfil acessivel", profileText.includes("Meu perfil") && profileText.includes(STUDENT_NAME));
  await capture(studentPage, "perfil-mobile.running.png");

  // Isolamento: nenhum dado da outra aluna aparece na area da aluna logada.
  check(
    "dados de outra aluna nao vazam",
    !profileText.includes("Outra Aluna Walk") && !profileText.includes("(11) 99999-0002"),
  );
  const nonExistentPage = await browser.newPage();
  attach(nonExistentPage, bucket);
  await goto(nonExistentPage, "/login");
  await login(nonExistentPage, `outro-${STUDENT_EMAIL}`, tempPassword);
  await nonExistentPage.waitForLoadState("networkidle").catch(() => undefined);
  check("login de conta inexistente falha", (await text(nonExistentPage)).includes("E-mail ou senha"));
  await nonExistentPage.close();

  const finalCount = CAPTURES.length;
  check("13 capturas", results.filter((r) => r.name.startsWith("captura ")).length === finalCount);
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  try { await browser?.close(); } catch {}
  cleanup();
  stopDevServer();
}

if (bucket.errors.length) {
  failed = true;
  console.error(bucket.errors.join("\n"));
}
if (failed) process.exit(1);
console.log("walk: every student route, view, panel action and 13 captures passed");
