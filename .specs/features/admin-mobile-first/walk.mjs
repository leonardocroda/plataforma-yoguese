// Walk do admin mobile-first. Este arquivo cresce com as tasks de rota e e
// concluido na T57. Usa ADMIN_WALK_BASE_URL (padrao 3005), iniciando o dev
// server quando necessario. Requer o Postgres de desenvolvimento e Edge/Chromium.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { chromium } from "file:///C:/Users/leona/projects/plataforma-yoguese/node_modules/playwright-core/index.mjs";

const BASE = process.env.ADMIN_WALK_BASE_URL ?? "http://localhost:3005";
const OUT = ".specs/features/admin-mobile-first/captures";
const ADMIN = {
  email: "admin@yoguese.com",
  password: "Admin!Yogue2026",
};
const studioToday = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

mkdirSync(OUT, { recursive: true });

const results = [];
const pageErrors = [];

/**
 * Token unico por execucao. So letras: a busca da Agenda aceita o mesmo texto
 * como nome ou telefone, e um token com digitos poderia casar com o telefone
 * de outra aluna e poluir o resultado que a prova exige.
 */
function randomLetters(length) {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  let token = "";
  for (let index = 0; index < length; index += 1) {
    token += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return token;
}

const walkToken = randomLetters(8);
const studentWalk = {
  name: `Aluna Walk ${walkToken}`,
  phone: `119${String(Date.now()).slice(-8)}`,
  editedName: "",
  id: "",
  planId: "",
  email: `walk-${walkToken}@yoguese.com`,
};
const classBaseMinutes = 20 * 60 + (Number(String(Date.now()).slice(-4)) % 180);
const classWalk = {
  slotId: "",
  secondSlotId: "",
  startTime: timeFromMinutes(classBaseMinutes),
  secondTime: timeFromMinutes(classBaseMinutes + 5),
  editTime: timeFromMinutes(classBaseMinutes + 1),
};
const modalityWalk = { name: `Modalidade Walk ${Date.now()}`, editedName: "", id: "" };
const planWalk = {
  name: `Plano Walk ${Date.now()}`,
  secondName: `Plano Walk Extra ${Date.now()}`,
  id: "",
};
const blockDateOffset = 400 + Number(String(Date.now()).slice(-4));
const blockWalk = {
  holidayName: `Feriado Walk ${Date.now()}`,
  secondHolidayName: `Feriado Walk Extra ${Date.now()}`,
  pastHolidayName: `Feriado Walk Histórico ${Date.now()}`,
  closureReason: `Recesso Walk ${Date.now()}`,
  firstDate: addDaysISO(studioToday, blockDateOffset),
  secondDate: addDaysISO(studioToday, blockDateOffset + 1),
  pastDate: addDaysISO(studioToday, -blockDateOffset),
  closureStart: addDaysISO(studioToday, blockDateOffset + 30),
  closureEnd: addDaysISO(studioToday, blockDateOffset + 35),
  holidayId: "",
  closureId: "",
};
const experimentalWalk = {
  approvalName: `Aprovação Walk ${Date.now()}`,
  conversionName: `Conversão Walk ${randomLetters(8)}`,
  refusalName: `Recusa Walk ${Date.now()}`,
  rescheduleName: `Reagendamento Walk ${Date.now()}`,
  approvalPhone: `1197${String(Date.now()).slice(-7)}`,
  conversionPhone: `1196${String(Date.now()).slice(-7)}`,
  refusalPhone: `1195${String(Date.now()).slice(-7)}`,
  reschedulePhone: `1194${String(Date.now()).slice(-7)}`,
};
const ERROR_ROUTE = "src/app/(admin)/walk-error-check";
mkdirSync(ERROR_ROUTE, { recursive: true });
writeFileSync(
  `${ERROR_ROUTE}/page.tsx`,
  `export const dynamic = "force-dynamic";\n\nexport default function WalkErrorPage() {\n  throw new Error("walk forced error");\n}\n`,
);
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
}

function sql(query) {
  return execFileSync(
    "docker",
    ["exec", "yoguese-db", "psql", "-U", "test", "-d", "test", "-t", "-A", "-c", query],
    { encoding: "utf8" },
  ).trim();
}

function pngSize(path) {
  const bytes = readFileSync(path);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

async function serverResponds() {
  try {
    const response = await fetch(`${BASE}/login`, { signal: AbortSignal.timeout(3000) });
    return response.ok;
  } catch {
    return false;
  }
}

let ownedServer = null;
if (!(await serverResponds())) {
  const url = new URL(BASE);
  ownedServer = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "dev",
      "--hostname",
      url.hostname,
      "--port",
      url.port || "3000",
    ],
    { cwd: process.cwd(), stdio: "ignore", windowsHide: true },
  );
  let ready = false;
  for (let attempt = 0; attempt < 180 && !ready; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    ready = await serverResponds();
  }
  if (!ready) {
    ownedServer.kill();
    throw new Error(`dev server did not start at ${BASE}`);
  }
}

const browser = await chromium.launch({ headless: true, channel: "msedge" });
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
await context.addInitScript(() => {
  const hideDevPortal = () => {
    const style = document.createElement("style");
    style.textContent = "nextjs-portal{display:none!important;pointer-events:none!important}";
    document.head.appendChild(style);
  };
  if (document.head) hideDevPortal();
  else document.addEventListener("DOMContentLoaded", hideDevPortal);
});
context.setDefaultNavigationTimeout(90000);
context.setDefaultTimeout(45000);
const page = await context.newPage();
page.on("pageerror", (error) => pageErrors.push(String(error)));

function timeFromMinutes(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function addDaysISO(date, amount) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}

function walkDateLabel(date) {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

function nextWeekday(date, weekday) {
  const value = new Date(`${date}T12:00:00Z`);
  while (value.getUTCDay() !== weekday) value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

async function waitForReactControl(selector) {
  await page.waitForFunction((target) => {
    const element = document.querySelector(target);
    return element && Object.keys(element).some((key) => key.startsWith("__reactProps$"));
  }, selector, { timeout: 30000 });
}

async function openMoreMenu() {
  const trigger = page.getByRole("button", { name: "Mais", exact: true });
  await waitForReactControl('nav[aria-label="Navegação principal"] button');
  await trigger.click();
  await page.locator("#admin-more-menu").waitFor({ state: "visible" });
}

/**
 * O banco de desenvolvimento guarda turmas de execucoes anteriores do walk e
 * varias podem comecar no mesmo horario. A linha recem-criada e localizada
 * pelo id que ainda nao existia, e nao por horario.
 */
async function classIdsSnapshot() {
  return page.locator("[data-class-id]").evaluateAll((rows) =>
    rows.map((row) => row.getAttribute("data-class-id") ?? ""),
  );
}

async function waitForNewClassRow(previousIds) {
  await page.waitForFunction(
    (ids) =>
      [...document.querySelectorAll("[data-class-id]")].some(
        (row) => !ids.includes(row.getAttribute("data-class-id") ?? ""),
      ),
    previousIds,
    { timeout: 30000 },
  );
  const ids = await classIdsSnapshot();
  const fresh = ids.filter((id) => !previousIds.includes(id));
  const id = fresh[fresh.length - 1];
  return page.locator(`[data-class-id="${id}"]`);
}

async function openGrade(width) {
  await page.setViewportSize({ width, height: width < 1024 ? 844 : 900 });
  await page.goto(`${BASE}/grade`, { waitUntil: "networkidle" });
  await page.locator("main").last().waitFor();
}

async function capture(options) {
  // O indicador do Next Dev nao faz parte da tela do produto nem das capturas.
  const style = await page.addStyleTag({
    content: "nextjs-portal{display:none!important}",
  });
  try {
    await page.screenshot(options);
  } finally {
    await style.evaluate((element) => element.remove());
  }
}

async function requestExperimental(name, phone) {
  await page.goto(`${BASE}/experimental`, { waitUntil: "networkidle" });
  await page.locator('button[aria-pressed]').first().click();
  await page.getByLabel("Seu nome", { exact: true }).fill(name);
  await page.getByLabel("Telefone", { exact: true }).fill(phone);
  await page.locator('input[name="healthDeclaration"]').check();
  await page.getByRole("button", { name: "Pedir aula experimental", exact: true }).click();
  await page.getByRole("heading", { name: "Pedido enviado", exact: true }).waitFor();
}

try {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.getByLabel("E-mail").fill(ADMIN.email);
  await page.getByLabel("Senha").fill(ADMIN.password);
  await Promise.all([
    page.waitForURL(/\/grade/),
    page.getByRole("button", { name: "Entrar" }).click(),
  ]);

  await openGrade(390);
  check(
    "grade sem parametros abre Dia na data de hoje",
    (await page.getByRole("link", { name: "Dia", exact: true }).getAttribute("aria-current")) === "page" &&
      (await page.getByLabel("Data", { exact: true }).inputValue()) === studioToday,
  );
  check(
    "opcoes de alunas e creditos ficam fora da leitura inicial",
    (await page.locator('select[name="studentId"], select[name="creditId"]').count()) === 0,
  );
  await capture({ path: `${OUT}/agenda-mobile.running.png`, fullPage: false });

  await page.goto(`${BASE}/grade?view=dia&data=${studioToday}&ocorrencia=missing`, { waitUntil: "networkidle" });
  check(
    "ocorrencia invalida mostra estado explicito",
    await page.getByText("A aula não encontrada", { exact: true }).isVisible(),
  );
  check(
    "ocorrencia invalida nao escolhe outra aula",
    (await page.locator("#occurrence-title").count()) === 0 &&
      (await page.locator('[data-workflow-panel="true"]').count()) === 0,
  );

  for (const width of [390, 768, 1280]) {
    await openGrade(width);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    check(`shell sem overflow a ${width}px`, overflow);

    const mobile = await page.locator('[data-admin-mobile-header="true"]').isVisible();
    const bottom = page.locator('nav[aria-label="Navegação principal"]');
    const sidebar = page.locator('aside[aria-label="Navegação administrativa"]');
    if (width < 1024) {
      check(`header compacto visivel a ${width}px`, mobile);
      check(`bottom bar visivel a ${width}px`, await bottom.isVisible());
      check(
        `quatro destinos na bottom bar a ${width}px`,
        (await bottom.locator("[data-admin-nav]").count()) === 4,
      );
      const primaryDestinations = await bottom.locator("[data-admin-nav]").evaluateAll((items) =>
        items.map((item) => {
          const control = item.querySelector(":scope > a") ?? item.querySelector(":scope > button");
          return {
            label: control?.querySelector("span")?.textContent?.trim() ?? control?.textContent?.trim(),
            href: control?.tagName === "A" ? control.getAttribute("href") : "Mais",
          };
        }),
      );
      check(
        `bottom bar tem labels e destinos corretos a ${width}px`,
        JSON.stringify(primaryDestinations) === JSON.stringify([
          { label: "Agenda", href: "/grade" },
          { label: "Alunas", href: "/alunos" },
          { label: "Experimentais", href: "/experimentais" },
          { label: "Mais", href: "Mais" },
        ]),
        JSON.stringify(primaryDestinations),
      );
      check(`sidebar oculta a ${width}px`, !(await sidebar.isVisible()));

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const clearance = await page.evaluate(() => {
        const bar = document.querySelector('nav[aria-label="Navegação principal"]');
        const controls = [...document.querySelectorAll("main a, main button, main input, main select, main textarea")]
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          });
        if (!bar || controls.length === 0) return true;
        const lastBottom = Math.max(...controls.map((element) => element.getBoundingClientRect().bottom));
        return lastBottom <= bar.getBoundingClientRect().top + 1;
      });
      check(`ultimo controle livre da bottom bar a ${width}px`, clearance);
    } else {
      check(`sidebar visivel a ${width}px`, await sidebar.isVisible());
      check(`bottom bar oculta a ${width}px`, !(await bottom.isVisible()));
      check(
        "sidebar conserva os sete destinos",
        (await sidebar.locator("a").count()) === 7,
      );
    }
  }

  for (const [label, path] of [["Alunas", "/alunos"], ["Experimentais", "/experimentais"], ["Agenda", "/grade"]]) {
    await openGrade(390);
    await page.locator(`nav[aria-label="Navegação principal"] a[href="${path}"]`).click();
    await page.waitForURL((url) => url.pathname === path);
    check(`bottom bar leva a ${label}`, new URL(page.url()).pathname === path);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/alunos`, { waitUntil: "networkidle" });
  await page.route("**/grade", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.locator('nav[aria-label="Navegação principal"] a[href="/grade"]').click();
  let loadingVisible = false;
  try {
    await page.getByRole("heading", { name: "Respirando fundo…", exact: true }).waitFor({ timeout: 5000 });
    loadingVisible = true;
  } catch {
    loadingVisible = false;
  }
  check("loading da rota usa Respirando fundo", loadingVisible);
  await page.waitForURL(/\/grade/);
  await page.unroute("**/grade");

  await page.goto(`${BASE}/walk-error-check`, { waitUntil: "networkidle" });
  let errorVisible = false;
  try {
    await page.getByRole("heading", { name: "Não foi possível carregar", exact: true }).waitFor({ timeout: 45000 });
    errorVisible = true;
  } catch {
    errorVisible = false;
  }
  check("error boundary mostra erro e nao estado vazio", errorVisible);
  check(
    "error boundary nao expoe diagnostico",
    !(await page.locator("body").innerText()).includes("walk forced error"),
  );
  if (errorVisible) {
    await page.getByRole("button", { name: "Tentar de novo", exact: true }).click();
    await page.waitForLoadState("networkidle");
    check(
      "retry do error boundary permanece no shell administrativo",
      page.url().includes("/walk-error-check") &&
        await page.locator('nav[aria-label="Navegação principal"]').isVisible(),
    );
  }

  await openGrade(390);
  const moreTrigger = page.getByRole("button", { name: "Mais", exact: true });
  await openMoreMenu();
  const dialog = page.locator("#admin-more-menu");
  const dialogText = await dialog.innerText();
  for (const label of ["Créditos", "Turmas e modalidades", "Planos", "Feriados e recessos", "Sair"]) {
    check(`Mais contem ${label}`, dialogText.includes(label));
  }
  check(
    "Mais abre com foco no primeiro controle",
    await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Fechar menu"),
  );
  await page.keyboard.press("Shift+Tab");
  check(
    "Mais contém foco ao retroceder do primeiro ao último controle",
    await page.evaluate(() =>
      document.activeElement?.textContent?.trim() === "Sair" &&
      Boolean(document.querySelector("#admin-more-menu")?.contains(document.activeElement)),
    ),
    await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ""),
  );
  await page.keyboard.press("Tab");
  check(
    "Mais contém foco ao avançar do último ao primeiro controle",
    await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Fechar menu"),
  );
  await capture({ path: `${OUT}/more-mobile.running.png`, fullPage: false });
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  check(
    "Escape fecha Mais e devolve foco ao gatilho",
    await moreTrigger.evaluate((element) => element === document.activeElement),
  );

  await page.goto(`${BASE}/grade?view=dia&data=2026-12-01&ocorrencia=slot-antigo`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Semana", exact: true }).click();
  await page.waitForURL(/view=semana/);
  let url = new URL(page.url());
  check(
    "trocar vista remove a ocorrencia selecionada",
    url.searchParams.get("view") === "semana" && !url.searchParams.has("ocorrencia"),
    page.url(),
  );
  check(
    "fragmento devolve foco ao titulo da Agenda",
    await page.evaluate(() => document.activeElement?.id === "agenda-titulo"),
  );
  await page.getByLabel("Data", { exact: true }).fill("2026-12-02");
  await page.waitForURL(/data=2026-12-02/);
  url = new URL(page.url());
  check(
    "GET da data preserva vista e limpa selecao",
    url.searchParams.get("view") === "semana" &&
      url.searchParams.get("data") === "2026-12-02" &&
      !url.searchParams.has("ocorrencia"),
    page.url(),
  );

  const weekDayChoice = page.locator('section[aria-label="Escolha um dia da semana"] a')
    .filter({ hasText: /[1-9]\d* aulas?/ })
    .first();
  const weekDayHref = new URL(await weekDayChoice.getAttribute("href") ?? "", BASE);
  await weekDayChoice.click();
  await page.locator('section[aria-label="Aulas do dia"]').waitFor();
  check(
    "Semana mobile escolhe um dia e abre sua lista vertical",
    new URL(page.url()).searchParams.get("view") === "dia" &&
      new URL(page.url()).searchParams.get("data") === weekDayHref.searchParams.get("data") &&
      await page.locator('section[aria-label="Aulas do dia"] a[href*="ocorrencia="]').first().isVisible(),
  );

  await page.goto(`${BASE}/grade?view=mes&data=2026-12-02`, { waitUntil: "networkidle" });
  const monthDayChoice = page.locator('section[aria-label="Resumo do mês"] a').first();
  const monthDayHref = new URL(await monthDayChoice.getAttribute("href") ?? "", BASE);
  check(
    "Mês mobile oferece resumo por dia em deep link próprio",
    await page.locator('section[aria-label="Resumo do mês"]').isVisible() &&
      monthDayHref.searchParams.get("view") === "dia",
  );
  await monthDayChoice.click();
  await page.locator('section[aria-label="Aulas do dia"]').waitFor();
  check(
    "Mês mobile abre o dia escolhido em Dia",
    new URL(page.url()).searchParams.get("view") === "dia" &&
      new URL(page.url()).searchParams.get("data") === monthDayHref.searchParams.get("data"),
  );

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/grade?view=semana&data=2026-12-02`, { waitUntil: "networkidle" });
  check(
    "Semana desktop conserva sete colunas legíveis",
    (await page.locator('section[aria-label="Grade da semana"] > div').count()) === 7 &&
      (await page.locator('section[aria-label="Grade da semana"] h2').count()) === 7,
  );
  await page.goto(`${BASE}/grade?view=mes&data=2026-12-02`, { waitUntil: "networkidle" });
  check(
    "Mês desktop conserva sete cabeçalhos e o grid de resumos",
    (await page.locator('section[aria-label="Grade do mês"] h2').count()) === 7 &&
      (await page.locator('section[aria-label="Grade do mês"] .grid.grid-cols-7 > a, section[aria-label="Grade do mês"] .grid.grid-cols-7 > div').count()) >= 28,
  );

  await openGrade(390);
  check(
    "reserva nao abre sem uma ocorrencia escolhida",
    (await page.locator('form[aria-label="Adicionar agendamento"]').count()) === 0,
  );
  const firstOccurrence = page.locator('a[href*="ocorrencia="]').first();
  if ((await firstOccurrence.count()) > 0) {
    await firstOccurrence.click();
    await page.locator("#occurrence-title").waitFor();
    check(
      "selecionar aula nao reserva automaticamente",
      (await page.locator('form[aria-label="Adicionar agendamento"]').count()) === 0 &&
        (await page.locator('#grade-aluno, #grade-credito, #fixed-student').count()) === 0,
    );
    check(
      "controles de periodo e vista nao conservam a selecao",
      await page.locator('nav[aria-label="Navegação do calendário"] a').evaluateAll(
        (links) => links.every((link) => !link.getAttribute("href")?.includes("ocorrencia=")),
      ),
    );
    check(
      "resumo vagas participantes e ações ficam nessa ordem",
      await page.locator("article[aria-labelledby=\"occurrence-title\"]").evaluate((article) => {
        const selectors = [
          "header",
          'section[aria-label="Vagas da aula"]',
          'section[aria-label="Participantes"]',
          'section[aria-label="Atendimento da aula"]',
          'section[aria-label="Ações da aula"]',
        ];
        const elements = selectors.map((selector) => article.querySelector(selector));
        return elements.every((element, index) => element && index > 0 && elements[index - 1]
          ? Boolean(elements[index - 1].compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
          : Boolean(element));
      }),
    );
    await capture({ path: `${OUT}/occurrence-mobile.running.png`, fullPage: false });
    const occurrenceMobileUrl = new URL(page.url());
    await page.getByRole("link", { name: "Voltar para a Agenda", exact: true }).click();
    await page.locator('section[aria-label="Aulas do dia"]').waitFor();
    check(
      "Voltar da ocorrência restaura vista e data sem seleção residual",
      new URL(page.url()).searchParams.get("view") === occurrenceMobileUrl.searchParams.get("view") &&
        new URL(page.url()).searchParams.get("data") === occurrenceMobileUrl.searchParams.get("data") &&
        !new URL(page.url()).searchParams.has("ocorrencia") &&
        (await page.locator("#occurrence-title").count()) === 0,
    );
    await page.goto(occurrenceMobileUrl.toString(), { waitUntil: "networkidle" });
    await page.locator("#occurrence-title").waitFor();

    await page.setViewportSize({ width: 1280, height: 900 });
    const overviewBox = await page.locator('section[aria-label="Aulas do dia"]').boundingBox();
    const detailBox = await page.locator('[data-workflow-panel="true"]').boundingBox();
    check(
      "detalhe desktop fica adjacente a agenda",
      Boolean(overviewBox && detailBox && overviewBox.x + overviewBox.width <= detailBox.x + 1),
    );
    await capture({ path: `${OUT}/agenda-desktop.running.png`, fullPage: false });
    await page.setViewportSize({ width: 390, height: 844 });

    await page.getByRole("link", { name: "Adicionar agendamento", exact: true }).click();
    await page.locator('form[aria-label="Adicionar agendamento"]').waitFor();
    check("acao abre a reserva com a aula na URL", new URL(page.url()).searchParams.has("ocorrencia"));
    check(
      "abrir reserva carrega alunas e creditos sob demanda",
      (await page.locator('select[name="studentId"]').count()) > 0 &&
        (await page.locator('select[name="creditId"]').count()) > 0,
    );
    const fixedUrl = new URL(page.url());
    fixedUrl.searchParams.set("acao", "fixo");
    await page.goto(fixedUrl.toString(), { waitUntil: "networkidle" });
    await page.locator('form[aria-label="Vincular horário fixo"]').waitFor();
    check(
      "fixo abre com a mesma ocorrencia e sem submeter",
      new URL(page.url()).searchParams.has("ocorrencia"),
    );
    const attendance = page.locator('form[aria-label="Avisar que não vou"]');
    if ((await attendance.count()) > 0) {
      const selected = await attendance.locator('select[name="studentId"]').inputValue();
      check("aviso preseleciona uma aluna fixa", selected.length > 0, selected);
      check("aviso explica a regra de 24 horas", (await attendance.innerText()).includes("24 horas"));
    }

    const occurrenceUrl = new URL(page.url());
    occurrenceUrl.searchParams.delete("acao");
    await page.goto(occurrenceUrl.toString(), { waitUntil: "networkidle" });
    const liveAttendance = page.locator('form[aria-label="Avisar que não vou"]');
    check("aviso fica disponível na ocorrência futura", (await liveAttendance.count()) === 1);
    if ((await liveAttendance.count()) > 0) {
      await liveAttendance.locator('select[name="studentId"]').selectOption({ index: 1 });
      await liveAttendance.getByRole("button", { name: "Registrar aviso", exact: true }).click();
      await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });
      const noticeResult = await page.locator('[data-feedback="success"]').innerText();
      check(
        "aviso registrado mostra antecedência e resultado da regra de 24 horas",
        /\d+h de antecedência/.test(noticeResult) && /(crédito gerado|sem crédito)/.test(noticeResult),
        noticeResult,
      );
      check(
        "aviso com menos de 24 horas registra falta sem crédito",
        /Falta registrado \(\d+h de antecedência\): sem crédito/.test(noticeResult),
        noticeResult,
      );
      const withdraw = page.getByRole("button", { name: "Retirar aviso", exact: true });
      await withdraw.waitFor();
      await withdraw.click();
      await page.getByText(/Aviso retirado: a aluna volta para a turma/).waitFor();
      await page
        .getByRole("button", { name: "Retirar aviso", exact: true })
        .waitFor({ state: "hidden", timeout: 20000 })
        .catch(() => {});
      check(
        "retirar aviso antes da aula restaura a participante",
        (await page.getByRole("button", { name: "Retirar aviso", exact: true }).count()) === 0,
      );
    }
    const lessonActions = page.locator('section[aria-label="Ações da aula"]');
    if ((await lessonActions.count()) > 0) {
      check(
        "acoes da aula ficam depois do atendimento",
        await page.locator('section[aria-label="Presença e avisos"]').evaluate(
          (element) => Boolean(element.compareDocumentPosition(document.querySelector('section[aria-label="Ações da aula"]')) & Node.DOCUMENT_POSITION_FOLLOWING),
        ),
      );

      const cancelTrigger = page.getByRole("button", { name: "Cancelar aula", exact: true });
      if ((await cancelTrigger.count()) > 0) {
        await cancelTrigger.click();
        const cancelDialog = page.getByRole("dialog", { name: /Cancelar esta aula/ });
        await cancelDialog.waitFor({ state: "visible" });
        check(
          "cancelamento informa reservas e creditos antes de agir",
          (await cancelDialog.innerText()).includes("reservas ativas") &&
            (await cancelDialog.innerText()).includes("créditos"),
        );
        await cancelDialog.getByRole("button", { name: "Manter aula", exact: true }).click();
        await cancelDialog.waitFor({ state: "hidden" });
        const cancelFeedbacks = await page.locator('[data-feedback]').allInnerTexts();
        check(
          "cancelar a confirmacao nao executa a mutation",
          !cancelFeedbacks.some((text) => text.includes("Aula cancelada")) &&
            new URL(page.url()).searchParams.has("ocorrencia"),
          cancelFeedbacks.join(" | "),
        );
      }

      const blockTrigger = page.getByRole("button", { name: /^(Bloquear|Desbloquear) aula nesta data$/ });
      if ((await blockTrigger.count()) > 0) {
        const initialBlockLabel = await blockTrigger.innerText();
        const blocking = initialBlockLabel.startsWith("Bloquear");
        await blockTrigger.click();
        const blockDialog = page.getByRole("dialog", { name: blocking ? /Bloquear aula nesta data/ : /Desbloquear aula nesta data/ });
        await blockDialog.waitFor({ state: "visible" });
        check(
          "bloqueio informa a consequencia concreta",
          blocking
            ? (await blockDialog.innerText()).includes("reservas ativas serão canceladas")
            : (await blockDialog.innerText()).includes("não serão restauradas"),
        );
        await blockDialog.getByRole("button", { name: blocking ? "Sim, bloquear a aula" : "Sim, desbloquear a aula", exact: true }).click();
        await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });

        const restoreTrigger = page.getByRole("button", { name: blocking ? "Desbloquear aula nesta data" : "Bloquear aula nesta data", exact: true });
        await restoreTrigger.waitFor();
        check(
          "bloqueio confirmado atualiza a ocorrencia e a agenda",
          (await restoreTrigger.count()) === 1 &&
            (await page.locator('a[aria-current="true"][href*="ocorrencia="]').count()) > 0,
        );
        await restoreTrigger.click();
        const restoreDialog = page.getByRole("dialog", { name: blocking ? /Desbloquear aula nesta data/ : /Bloquear aula nesta data/ });
        await restoreDialog.getByRole("button", { name: blocking ? "Sim, desbloquear a aula" : "Sim, bloquear a aula", exact: true }).click();
        await page.getByRole("button", { name: initialBlockLabel, exact: true }).waitFor();
        check(
          "desfazer o bloqueio restaura o estado inicial",
          (await page.getByRole("button", { name: initialBlockLabel, exact: true }).count()) === 1,
        );
      }
    }
  }

  await requestExperimental(experimentalWalk.approvalName, experimentalWalk.approvalPhone);
  await requestExperimental(experimentalWalk.conversionName, experimentalWalk.conversionPhone);
  await requestExperimental(experimentalWalk.refusalName, experimentalWalk.refusalPhone);
  await requestExperimental(experimentalWalk.rescheduleName, experimentalWalk.reschedulePhone);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/experimentais`, { waitUntil: "networkidle" });
  check(
    "experimentais abre pendencias antes das proximas",
    await page.locator('[data-experimental-list="true"]').isVisible() &&
      await page.locator('[data-section="pending"]').evaluate(
        (element) => Boolean(element.compareDocumentPosition(document.querySelector('[data-section="upcoming"]')) & Node.DOCUMENT_POSITION_FOLLOWING),
      ),
  );
  const experimentalViewStyles = await page.getByRole("navigation", { name: "Visualizações de experimentais" }).evaluate((nav) => {
    const active = nav.querySelector('[aria-current="page"]');
    const inactive = nav.querySelector('a:not([aria-current="page"])');
    if (!active || !inactive) return null;
    const navStyle = getComputedStyle(nav);
    const activeStyle = getComputedStyle(active);
    const inactiveStyle = getComputedStyle(inactive);
    return {
      display: navStyle.display,
      background: navStyle.backgroundColor,
      activeBackground: activeStyle.backgroundColor,
      activeBorder: activeStyle.borderTopWidth,
      inactiveBorder: inactiveStyle.borderTopWidth,
      inactiveColor: inactiveStyle.color,
    };
  });
  check(
    "seletor de experimentais usa o segmento claro do wireframe sem botoes contornados",
    experimentalViewStyles?.display === "inline-flex" &&
      experimentalViewStyles.background === "rgb(234, 233, 231)" &&
      experimentalViewStyles.activeBackground === "rgb(255, 251, 249)" &&
      experimentalViewStyles.activeBorder === "0px" &&
      experimentalViewStyles.inactiveBorder === "0px" &&
      experimentalViewStyles.inactiveColor === "rgb(107, 106, 104)",
    JSON.stringify(experimentalViewStyles),
  );
  await capture({ path: `${OUT}/experimentals-mobile.running.png`, fullPage: false });

  await page.getByRole("link", { name: "Histórico", exact: true }).click();
  await page.waitForURL(/visao=historico/);
  check(
    "historico fica na URL fora dos grupos operacionais",
    await page.locator('[data-section="history"]').isVisible() &&
      (await page.locator('[data-section="pending"], [data-section="upcoming"]').count()) === 0,
  );

  const experimentalPhone = "(11) 97777-0001";
  await page.getByLabel("Buscar por telefone", { exact: true }).fill(experimentalPhone);
  await page.getByLabel("Buscar por telefone", { exact: true }).press("Enter");
  await page.waitForURL(/telefone=/);
  check(
    "busca de experimental por telefone ignora o recorte da visao",
    new URL(page.url()).searchParams.get("visao") === "historico" &&
      await page.getByRole("heading", { name: "Tentativas do telefone", exact: true }).isVisible() &&
      (await page.locator('[data-section="phone"] [data-experimental-id]').count()) > 0,
  );
  const phoneListUrl = `${new URL(page.url()).pathname}${new URL(page.url()).search}`;
  const experimentalDetailLink = page.locator('[data-section="phone"] a').filter({ hasText: "Ver detalhe" }).first();
  const experimentalDetailHref = new URL(await experimentalDetailLink.getAttribute("href") ?? "", BASE);
  check(
    "detalhe da experimental conserva a URL completa da lista",
    experimentalDetailHref.searchParams.get("from") === phoneListUrl,
    experimentalDetailHref.toString(),
  );
  await experimentalDetailLink.click();
  await page.locator("main h1").waitFor();
  check(
    "linha da experimental abre o detalhe correspondente",
    new URL(page.url()).pathname.startsWith("/experimentais/") &&
      new URL(page.url()).searchParams.get("from") === phoneListUrl,
  );
  const duplicateSections = await page.locator("[data-detail-section]").evaluateAll(
    (sections) => sections.map((section) => section.getAttribute("data-detail-section")),
  );
  check(
    "detalhe da duplicada coloca dados status ações e histórico em ordem",
    ["summary", "status", "actions", "history"].every((section, index, expected) =>
      duplicateSections.indexOf(section) >= 0 &&
      (index === 0 || duplicateSections.indexOf(expected[index - 1]) < duplicateSections.indexOf(section)),
    ),
    duplicateSections.join(","),
  );
  const canonicalLink = page.getByRole("link", { name: "Abrir solicitação canônica", exact: true });
  const canonicalHref = new URL(await canonicalLink.getAttribute("href") ?? "", BASE);
  check(
    "duplicada é somente leitura e aponta para a canônica",
    await page.locator('[data-read-only="true"]').isVisible() &&
      (await page.locator("main form").count()) === 0 &&
      canonicalHref.pathname.startsWith("/experimentais/") &&
      canonicalHref.searchParams.get("from") === phoneListUrl,
    canonicalHref.toString(),
  );
  await canonicalLink.click();
  await page.locator("main h1").waitFor();
  check(
    "link da duplicada abre a solicitação canônica",
    new URL(page.url()).pathname === canonicalHref.pathname &&
      (await page.locator('[data-read-only="true"]').count()) === 0,
  );
  const exactReturn = page.getByRole("link", { name: "Voltar para experimentais", exact: true });
  await exactReturn.click();
  await page.locator('[data-experimental-list="true"]').waitFor();
  check(
    "voltar do detalhe restaura a URL exata da lista",
    `${new URL(page.url()).pathname}${new URL(page.url()).search}` === phoneListUrl,
    page.url(),
  );

  await page.goto(`${BASE}/experimentais?visao=invalida&telefone=abc`, { waitUntil: "networkidle" });
  check(
    "filtros invalidos de experimentais voltam ao quadro seguro",
    (await page.getByLabel("Buscar por telefone", { exact: true }).inputValue()) === "" &&
      (await page.getByRole("link", { name: "Agora", exact: true }).getAttribute("aria-current")) === "page" &&
      await page.locator('[data-section="pending"]').isVisible() &&
      await page.locator('[data-section="upcoming"]').isVisible(),
  );

  await page.goto(`${BASE}/experimentais`, { waitUntil: "networkidle" });
  const approvalRow = page.locator("[data-experimental-id]").filter({ hasText: experimentalWalk.approvalName }).first();
  await approvalRow.getByRole("link", { name: "Ver detalhe", exact: true }).click();
  await page.locator('[data-detail-section="summary"]').waitFor();
  const approvalDetailUrl = page.url();
  const pendingSections = await page.locator("[data-detail-section]").evaluateAll(
    (sections) => sections.map((section) => section.getAttribute("data-detail-section")),
  );
  check(
    "detalhe pendente mostra dados e status antes das ações e do histórico",
    ["summary", "status", "actions", "history"].every((section, index, expected) =>
      pendingSections.indexOf(section) >= 0 &&
      (index === 0 || pendingSections.indexOf(expected[index - 1]) < pendingSections.indexOf(section)),
    ),
    pendingSections.join(","),
  );
  await page.getByRole("button", { name: "Aprovar", exact: true }).click();
  await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Aprovar", exact: true }).waitFor({ state: "hidden" });
  check(
    "aprovação atualiza o mesmo detalhe da experimental",
    await page.getByText("Aprovada", { exact: true }).first().isVisible() &&
      page.url() === approvalDetailUrl &&
      (await page.getByRole("button", { name: "Aprovar", exact: true }).count()) === 0,
  );

  const paymentValue = page.locator("dt").filter({ hasText: /^Pagamento$/ }).locator("xpath=following-sibling::dd[1]");
  await page.getByLabel("Pagamento", { exact: true }).selectOption("PAGO");
  await page.getByRole("button", { name: "Registrar pagamento", exact: true }).click();
  await paymentValue.getByText("Pago", { exact: true }).waitFor();
  const dismissPayment = page.getByRole("button", { name: "Fechar aviso", exact: true });
  if ((await dismissPayment.count()) > 0) await dismissPayment.click();
  await page.getByLabel("Pagamento", { exact: true }).selectOption("REEMBOLSADO");
  await page.getByRole("button", { name: "Registrar pagamento", exact: true }).click();
  await paymentValue.getByText("Reembolsado", { exact: true }).waitFor();
  check(
    "duas mutations de experimental atualizam o detalhe duas vezes",
    (await paymentValue.innerText()) === "Reembolsado",
  );

  const approvalSummaryText = await page.locator('[data-detail-section="summary"]').innerText();
  const approvalStatusText = await page.locator('[data-detail-section="status"]').innerText();
  const approvalHistoryText = await page.locator('[data-detail-section="history"]').innerText();
  check(
    "detalhe da experimental mostra identidade modalidade data status pagamento e histórico",
    approvalSummaryText.includes(experimentalWalk.approvalName) &&
      approvalSummaryText.includes(experimentalWalk.approvalPhone) &&
      approvalSummaryText.includes("Modalidade") &&
      approvalSummaryText.includes("Data e horário") &&
      approvalStatusText.includes("Aprovada") &&
      approvalStatusText.includes("Pagamento") &&
      approvalStatusText.includes("Reembolsado") &&
      approvalHistoryText.includes("Solicitada em") &&
      approvalHistoryText.includes("Aprovada em"),
    `${approvalSummaryText.slice(0, 80)} | ${approvalStatusText.slice(0, 80)}`,
  );

  const whatsappForm = page.locator('form[aria-label="Registrar contato via WhatsApp"]');
  await whatsappForm.getByRole("button", { name: "Registrar contato via WhatsApp", exact: true }).click();
  await whatsappForm.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  check(
    "contato via WhatsApp registra a mutation no mesmo detalhe",
    (await whatsappForm.locator('[data-feedback="success"]').innerText()).includes("Contato via WhatsApp registrado"),
  );
  const dismissWhatsapp = page.getByRole("button", { name: "Fechar aviso", exact: true });
  if ((await dismissWhatsapp.count()) > 0) await dismissWhatsapp.first().click();

  await page.goto(`${BASE}/experimentais?visao=todas`, { waitUntil: "networkidle" });
  const refusalRow = page.locator("[data-experimental-id]").filter({ hasText: experimentalWalk.refusalName }).first();
  await refusalRow.getByRole("link", { name: "Ver detalhe", exact: true }).click();
  await page.locator('[data-detail-section="summary"]').waitFor();
  const refusalForm = page.locator('form[aria-label="Recusar"]');
  await refusalForm.getByRole("button", { name: "Recusar", exact: true }).click();
  const refusalDialog = page.getByRole("dialog", { name: "Recusar esta solicitação?" });
  await refusalDialog.waitFor({ state: "visible" });
  check(
    "recusa explica que o telefone volta a ficar livre",
    (await refusalDialog.innerText()).includes("O telefone volta a ficar livre"),
  );
  await refusalDialog.getByRole("button", { name: "Sim, recusar solicitação", exact: true }).click();
  await page.locator('[data-detail-section="status"]').getByText("Recusada", { exact: true }).waitFor();
  check(
    "recusa encerra a solicitação e remove as ações de decisão",
    (await page.locator('form[aria-label="Recusar"]').count()) === 0 &&
      (await page.locator('form[aria-label="Aprovar"]').count()) === 0,
  );

  await page.goto(`${BASE}/experimentais?visao=todas`, { waitUntil: "networkidle" });
  const rescheduleRow = page.locator("[data-experimental-id]").filter({ hasText: experimentalWalk.rescheduleName }).first();
  await rescheduleRow.getByRole("link", { name: "Ver detalhe", exact: true }).click();
  await page.locator('[data-detail-section="summary"]').waitFor();
  const rescheduleId = new URL(page.url()).pathname.split("/").pop();
  const approveReschedule = page.locator('form[aria-label="Aprovar"]');
  await approveReschedule.getByRole("button", { name: "Aprovar", exact: true }).click();
  await approveReschedule.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  await page.locator('[data-detail-section="status"]').getByText("Aprovada", { exact: true }).waitFor();
  await page.locator('form[aria-label="Trocar data e horário"]').waitFor();
  check(
    "aprovação libera troca de data e cancelamento",
    (await page.locator('form[aria-label="Trocar data e horário"]').count()) === 1 &&
      (await page.locator('form[aria-label="Cancelar"]').count()) === 1,
  );

  const changeForm = page.locator('form[aria-label="Trocar data e horário"]');
  const changeOptions = changeForm.locator('select[name="occurrence"] option:not([value=""])');
  check("troca de data e horário oferece ocorrências futuras", (await changeOptions.count()) > 0);
  const currentOccurrence = sql(
    `SELECT cs.class_slot_id || '|' || cs.session_date FROM experimentals e JOIN class_sessions cs ON cs.id = e.class_session_id WHERE e.id = '${rescheduleId}'`,
  );
  const changeValues = await changeOptions.evaluateAll((options) => options.map((option) => option.value));
  const changeValue = changeValues.find((value) => value !== currentOccurrence) ?? changeValues[0];
  await changeForm.locator('select[name="occurrence"]').selectOption(changeValue);
  await changeForm.getByRole("button", { name: "Trocar data e horário", exact: true }).click();
  await changeForm.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  const changedOccurrence = sql(
    `SELECT cs.class_slot_id || '|' || cs.session_date FROM experimentals e JOIN class_sessions cs ON cs.id = e.class_session_id WHERE e.id = '${rescheduleId}'`,
  );
  check(
    "troca de data e horário grava a nova ocorrência",
    changedOccurrence === changeValue &&
      (await changeForm.locator('[data-feedback="success"]').innerText()).includes("Data e horário atualizados"),
    `${currentOccurrence} -> ${changedOccurrence}`,
  );

  const cancelExperimentalForm = page.locator('form[aria-label="Cancelar"]');
  await cancelExperimentalForm.getByRole("button", { name: "Cancelar", exact: true }).click();
  const cancelExperimentalDialog = page.getByRole("dialog", { name: "Cancelar esta solicitação?" });
  await cancelExperimentalDialog.waitFor({ state: "visible" });
  check(
    "cancelamento da experimental explica a consequência do direito",
    /direito ao reagendamento/.test(await cancelExperimentalDialog.innerText()),
  );
  await cancelExperimentalDialog.getByRole("button", { name: "Sim, cancelar solicitação", exact: true }).click();
  await page.locator('[data-detail-section="status"]').getByText(/Cancelada com direito a reagendamento/).waitFor();
  check(
    "cancelamento mantém o direito e libera o reagendamento",
    (await page.locator('form[aria-label="Reagendar"]').count()) === 1 &&
      (await page.locator('form[aria-label="Cancelar"]').count()) === 0,
  );

  const rescheduleForm = page.locator('form[aria-label="Reagendar"]');
  const rescheduleOptions = rescheduleForm.locator('select[name="occurrence"] option:not([value=""])');
  const rescheduleValues = await rescheduleOptions.evaluateAll((options) => options.map((option) => option.value));
  const rescheduleValue = rescheduleValues.find((value) => value !== changedOccurrence) ?? rescheduleValues[0];
  await rescheduleForm.locator('select[name="occurrence"]').selectOption(rescheduleValue);
  await rescheduleForm.getByRole("button", { name: "Reagendar", exact: true }).click();
  await rescheduleForm.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  const rescheduledOccurrence = sql(
    `SELECT cs.class_slot_id || '|' || cs.session_date FROM experimentals e JOIN class_sessions cs ON cs.id = e.class_session_id WHERE e.id = '${rescheduleId}'`,
  );
  await page.locator('[data-detail-section="status"]').getByText("Aprovada", { exact: true }).waitFor();
  check(
    "reagendamento grava a nova ocorrência e devolve a experimental à agenda",
    rescheduledOccurrence === rescheduleValue &&
      (await page.locator('[data-detail-section="status"]').getByText("Aprovada", { exact: true }).count()) === 1,
    `${changedOccurrence} -> ${rescheduledOccurrence}`,
  );

  await page.goto(`${BASE}/experimentais?visao=todas`, { waitUntil: "networkidle" });
  const noShowRow = page.locator("[data-experimental-id]").filter({ hasText: experimentalWalk.approvalName }).first();
  await noShowRow.getByRole("link", { name: "Ver detalhe", exact: true }).click();
  await page.locator('[data-detail-section="summary"]').waitFor();
  const noShowId = new URL(page.url()).pathname.split("/").pop();
  sql(`UPDATE class_sessions SET session_date = CURRENT_DATE - (1 + floor(random() * 1000))::int WHERE id = (SELECT class_session_id FROM experimentals WHERE id = '${noShowId}')`);
  await page.reload({ waitUntil: "networkidle" });
  const noShowForm = page.locator('form[aria-label="Registrar falta"]');
  await noShowForm.waitFor();
  await noShowForm.getByRole("button", { name: "Registrar falta", exact: true }).click();
  const noShowDialog = page.getByRole("dialog", { name: "Registrar falta nesta experimental?" });
  await noShowDialog.waitFor({ state: "visible" });
  check(
    "falta explica que a vaga é liberada",
    (await noShowDialog.innerText()).includes("A vaga é liberada"),
  );
  await noShowDialog.getByRole("button", { name: "Sim, registrar falta", exact: true }).click();
  await page.locator('[data-detail-section="status"]').getByText("Falta", { exact: true }).waitFor();
  check(
    "falta encerra a experimental e remove as ações de decisão",
    (await page.locator('form[aria-label="Registrar falta"]').count()) === 0 &&
      (await page.locator('form[aria-label="Reagendar"]').count()) === 0,
  );

  await page.goto(`${BASE}/experimentais?visao=todas`, { waitUntil: "networkidle" });
  const conversionRow = page.locator("[data-experimental-id]").filter({ hasText: experimentalWalk.conversionName }).first();
  await conversionRow.getByRole("link", { name: "Ver detalhe", exact: true }).click();
  await page.locator('[data-detail-section="summary"]').waitFor();
  const conversionId = new URL(page.url()).pathname.split("/").pop();
  const approveConversion = page.getByRole("button", { name: "Aprovar", exact: true });
  if ((await approveConversion.count()) > 0) {
    await approveConversion.click();
    await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });
    const dismiss = page.getByRole("button", { name: "Fechar aviso", exact: true });
    if ((await dismiss.count()) > 0) await dismiss.click();
  }
  sql(`UPDATE class_sessions SET session_date = CURRENT_DATE - (1 + floor(random() * 1000))::int WHERE id = (SELECT class_session_id FROM experimentals WHERE id = '${conversionId}')`);
  await page.reload({ waitUntil: "networkidle" });
  const conversionForm = page.locator('form[aria-label="Converter experimental em aluna"]');
  await conversionForm.waitFor();
  const conversionSlotId = sql(`SELECT cs.id FROM class_slots cs JOIN class_types ct ON ct.id = cs.class_type_id WHERE cs.status = 'ATIVA' AND ct.status = 'ATIVA' AND (SELECT COUNT(*) FROM fixed_enrollments fe WHERE fe.class_slot_id = cs.id AND fe.status = 'ATIVA' AND (fe.end_date IS NULL OR fe.end_date >= CURRENT_DATE)) < cs.capacity ORDER BY cs.created_at DESC LIMIT 1`);
  const scheduleChoice = conversionForm.locator(`input[name="classSlotIds"][value="${conversionSlotId}"]`);
  const scheduleLabel = await scheduleChoice.locator("xpath=..").innerText();
  check(
    "conversão descreve dia horário e modalidade em cada escolha",
    /(Domingo|Segunda|Terça|Quarta|Quinta|Sexta|Sábado)/.test(scheduleLabel) &&
      /\d{1,2}h/.test(scheduleLabel) &&
      /·\s*\S+/.test(scheduleLabel),
    scheduleLabel,
  );
  await conversionForm.getByLabel("E-mail da aluna", { exact: true }).fill(`walk-experimental-${Date.now()}@yoguese.com`);
  await conversionForm.getByLabel("Data de nascimento", { exact: true }).fill("1991-04-12");
  await conversionForm.getByLabel("Plano", { exact: true }).selectOption({ index: 1 });
  await conversionForm.getByRole("button", { name: "Converter em aluna", exact: true }).click();
  const conversionDialog = page.getByRole("dialog", { name: /Converter esta experimental em aluna/ });
  await conversionDialog.getByRole("button", { name: "Sim, converter em aluna", exact: true }).click();
  check(
    "conversão exige ao menos um horário fixo",
    (await conversionForm.locator('input[name="classSlotIds"]:invalid').count()) > 0 &&
      (await page.locator('[data-feedback="success"]').count()) === 0,
  );
  await scheduleChoice.check();
  await conversionForm.getByRole("button", { name: "Converter em aluna", exact: true }).click();
  await conversionDialog.waitFor({ state: "visible" });
  check(
    "confirmação da conversão informa a consequência",
    (await conversionDialog.innerText()).includes("plano") &&
      (await conversionDialog.innerText()).includes("horário fixo"),
  );
  await conversionDialog.getByRole("button", { name: "Sim, converter em aluna", exact: true }).click();
  await page.getByRole("heading", { name: "Aluna convertida", exact: true }).waitFor();
  check(
    "conversão conclui e conserva o detalhe atualizado",
    await page.getByText("Convertida em aluna", { exact: true }).first().isVisible() &&
      (await conversionForm.count()) === 0,
  );

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/alunos`, { waitUntil: "networkidle" });
  check(
    "lista de alunas abre sem formularios montados",
    (await page.locator('[data-student-list="true"]').isVisible()) &&
      (await page.locator('form[aria-label="Cadastrar nova aluna"], form[aria-label="Editar cadastro da aluna"]').count()) === 0,
  );
  await page.getByRole("link", { name: "Nova aluna", exact: true }).click();
  const createForm = page.locator('form[aria-label="Cadastrar nova aluna"]');
  await createForm.waitFor();
  check(
    "Nova aluna abre formulario vazio sob demanda",
    new URL(page.url()).searchParams.get("nova") === "1" &&
      (await createForm.getByLabel("Nome", { exact: true }).inputValue()) === "",
  );
  await waitForReactControl('form[aria-label="Cadastrar nova aluna"] button[type="submit"]');
  await createForm.evaluate((form) => { form.noValidate = true; });
  await createForm.getByRole("button", { name: "Cadastrar aluna", exact: true }).click();
  await createForm.locator('#aluno-nome[aria-invalid="true"]').waitFor();
  check(
    "erro de campo associa mensagem e foca o primeiro campo inválido",
    (await createForm.locator("#aluno-nome").getAttribute("aria-describedby"))?.includes("aluno-nome-message") &&
      (await createForm.locator("#aluno-nome-message").innerText()).length > 0 &&
      await page.evaluate(() => document.activeElement?.id === "aluno-nome"),
  );
  await createForm.getByLabel("Nome", { exact: true }).fill(studentWalk.name);
  await createForm.getByLabel("Telefone", { exact: true }).fill(studentWalk.phone);
  await createForm.getByLabel("E-mail", { exact: true }).fill(studentWalk.email);
  await createForm.getByLabel("Data de nascimento", { exact: true }).fill("1990-05-10");
  const createPlan = createForm.getByLabel(/Plano \(obrigatório/);
  if ((await createPlan.locator("option").count()) > 1) {
    await createPlan.selectOption({ index: 1 });
    studentWalk.planId = await createPlan.inputValue();
  }
  await createForm.getByRole("button", { name: "Cadastrar aluna", exact: true }).click();
  await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  await page.getByText(studentWalk.name, { exact: true }).first().waitFor();
  check("cadastro atualiza a lista ao lado do painel", await page.getByText(studentWalk.name, { exact: true }).first().isVisible());

  const dismissCreateFeedback = page.getByRole("button", { name: "Fechar aviso", exact: true });
  if ((await dismissCreateFeedback.count()) > 0) await dismissCreateFeedback.click();
  let studentRow = page.locator("main li").filter({ hasText: studentWalk.name }).first();
  await studentRow.getByRole("link", { name: "Editar", exact: true }).click();
  const editForm = page.locator('form[aria-label="Editar cadastro da aluna"]');
  await editForm.waitFor();
  studentWalk.id = new URL(page.url()).searchParams.get("editar") ?? "";
  check(
    "Editar abre o cadastro preenchido da mesma aluna",
    studentWalk.id.length > 0 &&
      (await editForm.getByLabel("Nome", { exact: true }).inputValue()) === studentWalk.name,
  );

  studentWalk.editedName = `${studentWalk.name} Editada`;
  await editForm.getByLabel("Nome", { exact: true }).fill(studentWalk.editedName);
  await editForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await page.getByText(studentWalk.editedName, { exact: true }).first().waitFor();
  const dismissFirstEdit = page.getByRole("button", { name: "Fechar aviso", exact: true });
  if ((await dismissFirstEdit.count()) > 0) await dismissFirstEdit.click();

  studentWalk.editedName = `${studentWalk.name} Revisada`;
  await editForm.getByLabel("Nome", { exact: true }).fill(studentWalk.editedName);
  await editForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await page.getByText(studentWalk.editedName, { exact: true }).first().waitFor();
  check(
    "duas edicoes seguidas atualizam a lista duas vezes",
    await page.getByText(studentWalk.editedName, { exact: true }).first().isVisible(),
  );

  studentRow = page.locator("main li").filter({ hasText: studentWalk.editedName }).first();
  const activate = studentRow.getByRole("button", { name: "Ativar", exact: true });
  if ((await activate.count()) > 0) {
    await activate.click();
    await studentRow.getByRole("button", { name: "Inativar", exact: true }).waitFor();
    check("status permitido atualiza a acao e a lista", await studentRow.getByRole("button", { name: "Inativar", exact: true }).isVisible());
  } else {
    check("status permitido atualiza a acao e a lista", false, "aluna criada sem plano ativo para o gesto");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/alunos`, { waitUntil: "networkidle" });
  check(
    "Alunas mobile mantém lista e Nova aluna sem formulário montado",
    await page.locator('[data-student-list="true"]').isVisible() &&
      await page.getByRole("link", { name: "Nova aluna", exact: true }).isVisible() &&
      (await page.locator('form[aria-label="Cadastrar nova aluna"], form[aria-label="Editar cadastro da aluna"]').count()) === 0,
  );
  await capture({ path: `${OUT}/students-mobile.running.png`, fullPage: false });
  const nameFragment = studentWalk.editedName.split(" ")[2].toUpperCase();
  await page.getByLabel("Buscar por nome ou telefone", { exact: true }).fill(nameFragment);
  await page.getByRole("button", { name: "Aplicar filtros", exact: true }).click();
  await page.waitForURL(/search=/);
  await page.waitForLoadState("networkidle");
  check(
    "busca por nome sem caixa e por fragmento fica na URL e limita o resultado",
    new URL(page.url()).searchParams.get("search") === nameFragment &&
      (await page.locator("main li").count()) === 1 &&
      (await page.locator("main li").first().innerText()).includes(studentWalk.editedName),
    `${page.url()} | itens=${await page.locator("main li").count()} | ${(await page.locator("main li").allInnerTexts()).slice(0, 3).join(" // ")}`,
  );
  await page.reload({ waitUntil: "networkidle" });
  check(
    "busca sobrevive ao refresh",
    (await page.getByLabel("Buscar por nome ou telefone", { exact: true }).inputValue()) === nameFragment &&
      (await page.locator("main li").count()) === 1,
  );

  const maskedStudentPhone = `(${studentWalk.phone.slice(0, 2)}) ${studentWalk.phone.slice(2, 7)}-${studentWalk.phone.slice(7)}`;
  await page.getByLabel("Buscar por nome ou telefone", { exact: true }).fill(maskedStudentPhone);
  await page.getByRole("button", { name: "Aplicar filtros", exact: true }).click();
  await page.waitForURL(/search=/);
  await page.waitForLoadState("networkidle");
  check(
    "busca por telefone normalizado encontra a mesma aluna e conserva a URL",
    new URL(page.url()).searchParams.get("search") === maskedStudentPhone &&
      (await page.locator("main li").count()) === 1 &&
      (await page.locator("main li").first().innerText()).includes(studentWalk.editedName),
  );
  await page.reload({ waitUntil: "networkidle" });
  check(
    "busca por telefone também sobrevive ao refresh",
    (await page.getByLabel("Buscar por nome ou telefone", { exact: true }).inputValue()) === maskedStudentPhone &&
      (await page.locator("main li").count()) === 1,
  );
  const emailSearch = studentWalk.email.toUpperCase();
  await page.getByLabel("Buscar por nome ou telefone", { exact: true }).fill(emailSearch);
  await page.getByRole("button", { name: "Aplicar filtros", exact: true }).click();
  await page.waitForURL(/search=/);
  await page.waitForLoadState("networkidle");
  check(
    "busca por e-mail usa o fallback documentado com @",
    new URL(page.url()).searchParams.get("search") === emailSearch &&
      (await page.locator("main li").count()) === 1 &&
      (await page.locator("main li").first().innerText()).includes(studentWalk.editedName) &&
      (await page.locator("body").innerText()).includes("Para buscar por e-mail, informe um endereço com @."),
  );

  await page.goto(`${BASE}/alunos?status=ATIVO&plano=${studentWalk.planId}`, { waitUntil: "networkidle" });
  check(
    "status e plano ficam explícitos na URL e nos controles",
    (await page.locator("#student-status").inputValue()) === "ATIVO" &&
      (await page.locator("#student-plan").inputValue()) === studentWalk.planId &&
      await page.getByText(studentWalk.editedName, { exact: true }).first().isVisible(),
  );
  await page.goto(`${BASE}/alunos?status=INATIVO&plano=${studentWalk.planId}`, { waitUntil: "networkidle" });
  check(
    "status e plano combinam com AND",
    await page.getByRole("heading", { name: "Nenhuma aluna encontrada", exact: true }).isVisible() &&
      (await page.getByText(studentWalk.editedName, { exact: true }).count()) === 0,
  );

  await page.goto(`${BASE}/alunos?status=REMOVIDA&plano=missing`, { waitUntil: "networkidle" });
  check(
    "filtros inválidos voltam ao default seguro",
    (await page.locator("#student-status").inputValue()) === "" &&
      (await page.locator("#student-plan").inputValue()) === "" &&
      await page.getByText(studentWalk.editedName, { exact: true }).first().isVisible(),
  );
  await page.goto(`${BASE}/alunos?busca=${encodeURIComponent(studentWalk.editedName)}`, { waitUntil: "networkidle" });
  check(
    "deep link legado busca continua resolvendo",
    (await page.locator("main li").count()) === 1 &&
      (await page.getByLabel("Buscar por nome ou telefone", { exact: true }).inputValue()) === studentWalk.editedName,
  );

  await page.goto(`${BASE}/alunos?editar=${studentWalk.id}`, { waitUntil: "networkidle" });
  check(
    "edicao mobile usa a pagina inteira sem duplicar a lista",
    await page.locator('[data-workflow-panel="true"]').isVisible() &&
      !(await page.locator('[data-student-list="true"]').isVisible()),
  );

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/alunos?search=${encodeURIComponent(studentWalk.editedName)}&editar=${studentWalk.id}`, { waitUntil: "networkidle" });
  const studentOverviewBox = await page.locator('[data-student-list="true"]').boundingBox();
  const studentPanelBox = await page.locator('[data-workflow-panel="true"]').boundingBox();
  check(
    "edicao desktop fica ao lado da lista",
    Boolean(studentOverviewBox && studentPanelBox && studentOverviewBox.x + studentOverviewBox.width <= studentPanelBox.x + 1),
  );
  await capture({ path: `${OUT}/students-desktop.running.png`, fullPage: false });
  await page.getByRole("link", { name: "Fechar Editar aluna e voltar", exact: true }).click();
  await page.waitForURL((url) => !url.searchParams.has("editar"));
  const closedStudentUrl = new URL(page.url());
  check(
    "fechar edicao preserva somente os filtros",
    closedStudentUrl.searchParams.get("search") === studentWalk.editedName &&
      !closedStudentUrl.searchParams.has("editar") &&
      !closedStudentUrl.searchParams.has("nova"),
  );

  for (const width of [390, 1024]) {
    await page.setViewportSize({ width, height: width < 1024 ? 844 : 900 });
    await page.goto(`${BASE}/alunos?search=${encodeURIComponent(studentWalk.editedName)}`, { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Nova aluna", exact: true }).click();
    await page.locator('form[aria-label="Cadastrar nova aluna"]').waitFor();
    check(
      `Nova aluna abre no contexto correto a ${width}px`,
      await page.locator('[data-workflow-panel="true"]').isVisible() &&
        (width < 1024
          ? !(await page.locator('[data-student-list="true"]').isVisible())
          : await page.locator('[data-student-list="true"]').isVisible()),
    );
    await page.getByRole("link", { name: "Fechar Nova aluna e voltar", exact: true }).click();
    await page.waitForURL((url) => !url.searchParams.has("nova"));
    check(
      `fechar criação restaura a origem a ${width}px`,
      new URL(page.url()).searchParams.get("search") === studentWalk.editedName &&
        (await page.locator('form[aria-label="Cadastrar nova aluna"]').count()) === 0,
    );
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/turmas`, { waitUntil: "networkidle" });
  check(
    "turmas abre as duas seções sem formulários montados",
    await page.locator('[data-class-config="true"]').isVisible() &&
      await page.getByRole("link", { name: "Turmas", exact: true }).isVisible() &&
      await page.getByRole("link", { name: "Modalidades", exact: true }).isVisible() &&
      (await page.locator("main form").count()) === 0,
  );
  const classStatusOrder = await page.locator("[data-class-status]").evaluateAll(
    (sections) => sections.map((section) => section.getAttribute("data-class-status")),
  );
  check(
    "turmas ativas agrupadas por modalidade vêm antes das inativas",
    classStatusOrder.join(",") === "active,inactive" &&
      (await page.locator('[data-class-status="active"] [data-class-modality]').count()) > 0 &&
      await page.locator("[data-class-id]").first().evaluate(
        (row) => /(Domingo|Segunda|Terça|Quarta|Quinta|Sexta|Sábado)/.test(row.textContent ?? "") &&
          /\d{2}:\d{2}/.test(row.textContent ?? "") &&
          /(Ativa|Inativa)/.test(row.textContent ?? ""),
      ),
    classStatusOrder.join(","),
  );

  await page.getByRole("link", { name: "Nova turma", exact: true }).click();
  const classCreateForm = page.locator('form[aria-label="Criar nova turma"]');
  await classCreateForm.waitFor();
  check(
    "Nova turma abre criação sob demanda ao lado da lista",
    new URL(page.url()).searchParams.get("nova") === "1" &&
      await page.locator('[data-workflow-panel="true"]').isVisible() &&
      await page.locator('[data-class-config="true"]').isVisible(),
  );
  check(
    "criação de turma nomeia os campos e exige o default de 8 vagas",
    (await classCreateForm.getByLabel("Capacidade", { exact: true }).inputValue()) === "8" &&
      (await classCreateForm.getByLabel("Capacidade", { exact: true }).getAttribute("required")) !== null &&
      await classCreateForm.getByLabel("Modalidade", { exact: true }).isVisible() &&
      await classCreateForm.getByLabel("Dia da semana", { exact: true }).isVisible() &&
      await classCreateForm.getByLabel("Horário de início", { exact: true }).isVisible() &&
      await classCreateForm.getByLabel("Horário de término", { exact: true }).isVisible(),
  );
  await classCreateForm.getByLabel("Dia da semana", { exact: true }).selectOption({ label: "Sábado" });
  await classCreateForm.getByLabel("Horário de início", { exact: true }).fill(classWalk.startTime);
  await classCreateForm.getByLabel("Horário de término", { exact: true }).fill("23:55");
  const classIdsBeforeFirst = await classIdsSnapshot();
  await classCreateForm.getByRole("button", { name: "Criar turma", exact: true }).click();
  const createdClassRow = await waitForNewClassRow(classIdsBeforeFirst);
  await createdClassRow.waitFor();
  classWalk.slotId = await createdClassRow.getAttribute("data-class-id") ?? "";
  await page.waitForFunction(() => document.querySelector("#turma-inicio")?.value === "");
  const firstClassText = await createdClassRow.innerText();
  const firstClassStart = await classCreateForm.getByLabel("Horário de início", { exact: true }).inputValue();
  const firstClassCapacity = await classCreateForm.getByLabel("Capacidade", { exact: true }).inputValue();
  check(
    "criar turma usa 8 vagas atualiza o grupo e limpa o formulário",
    /Capacidade\s+8\s+alunas/.test(firstClassText) &&
      firstClassStart === "" &&
      firstClassCapacity === "8",
    `${firstClassText} | inicio=${firstClassStart} | capacidade=${firstClassCapacity}`,
  );
  await classCreateForm.getByLabel("Dia da semana", { exact: true }).selectOption({ label: "Sábado" });
  await classCreateForm.getByLabel("Horário de início", { exact: true }).fill(classWalk.secondTime);
  await classCreateForm.getByLabel("Horário de término", { exact: true }).fill("23:56");
  const classIdsBeforeSecond = await classIdsSnapshot();
  await classCreateForm.getByRole("button", { name: "Criar turma", exact: true }).click();
  const secondCreatedClassRow = await waitForNewClassRow(classIdsBeforeSecond);
  await secondCreatedClassRow.waitFor();
  classWalk.secondSlotId = await secondCreatedClassRow.getAttribute("data-class-id") ?? "";
  check(
    "segunda criação de turma também atualiza o grupo",
    classWalk.slotId.length > 0 &&
      classWalk.secondSlotId.length > 0 &&
      classWalk.slotId !== classWalk.secondSlotId &&
      (await secondCreatedClassRow.innerText()).includes("Capacidade 8 alunas"),
  );
  await page.getByRole("link", { name: "Fechar Nova turma e voltar", exact: true }).click();
  const editableClass = page.locator(`[data-class-id="${classWalk.slotId}"]`);
  const editableClassId = classWalk.slotId;
  await editableClass.getByRole("link", { name: "Editar", exact: true }).click();
  await page.locator(`#turma-dia-${editableClassId}`).waitFor();
  check(
    "edição de turma mantém a lista e avisa a consequência de horário",
    await page.locator('[data-class-config="true"]').isVisible() &&
      (await page.locator('[data-workflow-panel="true"]').innerText()).includes("ocorrências") &&
      (await page.locator('[data-workflow-panel="true"]').innerText()).includes("créditos"),
  );
  await page.getByRole("link", { name: "Fechar Editar turma e voltar", exact: true }).click();

  await page.goto(`${BASE}/turmas?recurso=turmas&editar=${classWalk.slotId}`, { waitUntil: "networkidle" });
  const classEditForm = page.locator('form[aria-label="Editar turma"]');
  await classEditForm.waitFor();
  check(
    "edição contextual da turma abre preenchida sem esconder a lista desktop",
    (await classEditForm.getByLabel("Horário de início", { exact: true }).inputValue()) === classWalk.startTime &&
      await page.locator('[data-class-config="true"]').isVisible(),
  );
  await classEditForm.getByLabel("Horário de início", { exact: true }).fill(classWalk.editTime);
  await classEditForm.getByLabel("Horário de início", { exact: true }).press("Tab");
  await classEditForm.getByRole("button", { name: "Revisar alterações", exact: true }).click();
  const scheduleDialog = page.getByRole("dialog", { name: /Alterar dia ou horário da turma/ });
  await scheduleDialog.waitFor({ state: "visible" });
  check(
    "mudança de horário exige confirmação com a consequência",
    (await scheduleDialog.innerText()).includes("As próximas ocorrências da grade antiga poderão ser canceladas") &&
      (await scheduleDialog.innerText()).includes("As alunas fixas afetadas poderão receber créditos"),
  );
  await scheduleDialog.getByRole("button", { name: "Manter horário atual", exact: true }).click();
  await scheduleDialog.waitFor({ state: "hidden" });
  check(
    "desistir da mudança de horário não salva a turma",
    (await classEditForm.getByLabel("Horário de início", { exact: true }).inputValue()) === classWalk.editTime &&
      (await page.locator(`[data-class-id="${classWalk.slotId}"]`).innerText()).includes(classWalk.startTime),
  );
  await classEditForm.getByLabel("Horário de início", { exact: true }).fill(classWalk.startTime);
  await classEditForm.getByLabel("Capacidade", { exact: true }).fill("7");
  await classEditForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  const managedClassRow = page.locator(`[data-class-id="${classWalk.slotId}"]`);
  await managedClassRow.getByText("Capacidade 7 alunas", { exact: true }).waitFor();
  check(
    "edição sem mudança de horário salva e atualiza a lista",
    (await managedClassRow.innerText()).includes("Capacidade 7 alunas") &&
      (await page.getByRole("dialog", { name: /Alterar dia ou horário da turma/ }).count()) === 0,
  );

  await page.locator('form[aria-label="Desativar turma"]')
    .getByRole("button", { name: "Desativar turma", exact: true })
    .click();
  await managedClassRow.getByText("Inativa", { exact: true }).waitFor();
  check(
    "desativar turma atualiza o status e oferece somente reativação",
    await page.locator('form[aria-label="Reativar turma"]').isVisible() &&
      (await page.locator('form[aria-label="Desativar turma"]').count()) === 0,
  );
  await page.locator('form[aria-label="Reativar turma"]')
    .getByRole("button", { name: "Reativar turma", exact: true })
    .click();
  await managedClassRow.getByText("Ativa", { exact: true }).waitFor();
  check(
    "reativar turma atualiza o grupo e restaura a transição permitida",
    await page.locator('form[aria-label="Desativar turma"]').isVisible() &&
      (await page.locator('form[aria-label="Reativar turma"]').count()) === 0,
  );

  await page.getByRole("link", { name: "Modalidades", exact: true }).click();
  await page.locator('[data-class-resource="modalidades"]').waitFor();
  check(
    "Modalidades abre lista própria sem formulários",
    new URL(page.url()).searchParams.get("recurso") === "modalidades" &&
      (await page.locator("main form").count()) === 0 &&
      (await page.locator("[data-modality-id]").count()) > 0,
  );
  await page.getByRole("link", { name: "Nova modalidade", exact: true }).click();
  const modalityCreateForm = page.locator('form[aria-label="Criar modalidade"]');
  await modalityCreateForm.waitFor();
  check(
    "Nova modalidade abre criação sob demanda",
    new URL(page.url()).searchParams.get("nova") === "1" &&
      await page.locator('[data-class-resource="modalidades"]').isVisible(),
  );
  await modalityCreateForm.getByLabel("Nome da modalidade", { exact: true }).fill(modalityWalk.name);
  await modalityCreateForm.getByRole("button", { name: "Criar modalidade", exact: true }).click();
  const createdModalityRow = page.locator("[data-modality-id]").filter({ hasText: modalityWalk.name }).first();
  await createdModalityRow.waitFor();
  modalityWalk.id = await createdModalityRow.getAttribute("data-modality-id") ?? "";
  check(
    "criar modalidade atualiza a lista e limpa o formulário",
    modalityWalk.id.length > 0 &&
      (await modalityCreateForm.getByLabel("Nome da modalidade", { exact: true }).inputValue()) === "",
  );
  await page.getByRole("link", { name: "Fechar Nova modalidade e voltar", exact: true }).click();
  await createdModalityRow.getByRole("link", { name: "Editar", exact: true }).click();
  const modalityEditForm = page.locator('form[aria-label="Editar modalidade"]');
  await modalityEditForm.waitFor();
  check(
    "edição de modalidade abre preenchida ao lado da lista",
    await page.locator('[data-class-resource="modalidades"]').isVisible() &&
      (await modalityEditForm.getByLabel("Nome", { exact: true }).inputValue()) === modalityWalk.name,
  );
  modalityWalk.editedName = `${modalityWalk.name} Editada`;
  await modalityEditForm.getByLabel("Nome", { exact: true }).fill(modalityWalk.editedName);
  await modalityEditForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  const editedModalityRow = page.locator(`[data-modality-id="${modalityWalk.id}"]`);
  await editedModalityRow.getByText(modalityWalk.editedName, { exact: true }).waitFor();
  check(
    "edição de modalidade atualiza o grupo e mantém a seção aberta",
    new URL(page.url()).searchParams.get("recurso") === "modalidades" &&
      new URL(page.url()).searchParams.get("editar") === modalityWalk.id,
  );
  await modalityEditForm.getByLabel("Status", { exact: true }).selectOption("INATIVA");
  await modalityEditForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await editedModalityRow.getByText("Inativa", { exact: true }).waitFor();
  check(
    "desativar modalidade atualiza o status sem esconder o registro",
    (await editedModalityRow.getAttribute("class"))?.includes("border-dashed") === true,
  );
  await modalityEditForm.getByLabel("Status", { exact: true }).selectOption("ATIVA");
  await modalityEditForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await editedModalityRow.getByText("Ativa", { exact: true }).waitFor();
  check(
    "segunda atualização consecutiva de modalidade também refresca",
    (await editedModalityRow.innerText()).includes(modalityWalk.editedName) &&
      (await editedModalityRow.innerText()).includes("Ativa"),
  );
  await page.getByRole("link", { name: "Fechar Editar modalidade e voltar", exact: true }).click();

  await page.goto(`${BASE}/planos`, { waitUntil: "networkidle" });
  check(
    "planos abrem lista antes de qualquer formulário",
    await page.locator('[data-plan-list="true"]').isVisible() &&
      (await page.locator("main form").count()) === 0,
  );
  check(
    "planos ativos aparecem antes dos inativos",
    await page.locator("#active-plans").evaluate((heading) =>
      Boolean(heading.compareDocumentPosition(document.querySelector("#inactive-plans")) & Node.DOCUMENT_POSITION_FOLLOWING),
    ),
  );
  await page.getByRole("link", { name: "Novo plano", exact: true }).click();
  const planCreateForm = page.locator('form[aria-label="Criar plano"]');
  await planCreateForm.waitFor();
  check(
    "novo plano explica o formato do preço",
    (await planCreateForm.innerText()).includes("ponto decimal") &&
      (await planCreateForm.getByLabel("Valor mensal (R$)", { exact: true }).getAttribute("placeholder")) === "Ex.: 180.00",
  );
  await planCreateForm.getByLabel("Nome", { exact: true }).fill(planWalk.name);
  await planCreateForm.getByLabel("Valor mensal (R$)", { exact: true }).fill("123.45");
  await planCreateForm.getByLabel("Aulas por semana", { exact: true }).fill("1");
  await planCreateForm.getByRole("button", { name: "Criar plano", exact: true }).click();
  const createdPlanRow = page.locator("[data-plan-id]").filter({ hasText: planWalk.name }).first();
  await createdPlanRow.waitFor();
  planWalk.id = await createdPlanRow.getAttribute("data-plan-id") ?? "";
  check(
    "criar plano atualiza a lista em BRL e limpa o formulário",
    planWalk.id.length > 0 &&
      /R\$\s*123,45/.test(await createdPlanRow.innerText()) &&
      (await planCreateForm.getByLabel("Nome", { exact: true }).inputValue()) === "",
  );
  await planCreateForm.getByLabel("Nome", { exact: true }).fill(planWalk.secondName);
  await planCreateForm.getByLabel("Valor mensal (R$)", { exact: true }).fill("99.00");
  await planCreateForm.getByLabel("Aulas por semana", { exact: true }).fill("2");
  await planCreateForm.getByRole("button", { name: "Criar plano", exact: true }).click();
  await page.locator("[data-plan-id]").filter({ hasText: planWalk.secondName }).first().waitFor();
  check(
    "segunda criação de plano também atualiza a lista",
    await createdPlanRow.isVisible() &&
      (await page.locator("[data-plan-id]").filter({ hasText: planWalk.secondName }).count()) === 1,
  );
  await page.getByRole("link", { name: "Fechar Novo plano e voltar", exact: true }).click();
  await createdPlanRow.getByRole("link", { name: "Editar", exact: true }).click();
  const planEditForm = page.locator('form[aria-label="Editar plano"]');
  await planEditForm.waitFor();
  check(
    "edição de plano abre preenchida com o valor atual em BRL",
    (await planEditForm.getByLabel("Valor mensal (R$)", { exact: true }).inputValue()) === "123.45" &&
      /R\$\s*123,45/.test(await planEditForm.innerText()),
  );
  await planEditForm.getByLabel("Valor mensal (R$)", { exact: true }).fill("124.00");
  await planEditForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await createdPlanRow.getByText(/R\$\s*124,00/).waitFor();
  check("salvar plano atualiza o preço na lista", await createdPlanRow.isVisible());
  await page.getByRole("button", { name: "Inativar plano", exact: true }).click();
  await createdPlanRow.getByText("Inativo", { exact: true }).waitFor();
  check("inativar plano atualiza o status sem esconder o registro", await createdPlanRow.isVisible());

  await page.goto(`${BASE}/feriados`, { waitUntil: "networkidle" });
  check(
    "feriados abrem lista sem formulários e com grupos ordenados",
    (await page.locator('form[aria-label="Criar feriado"], form[aria-label="Criar recesso"], form[aria-label="Editar feriado"], form[aria-label="Editar recesso"]').count()) === 0 &&
      (await page.locator("[data-block-group]").evaluateAll((groups) => groups.map((group) => group.getAttribute("data-block-group")).join(","))) === "upcoming,history",
  );
  await page.getByRole("link", { name: "Novo feriado", exact: true }).click();
  const holidayCreateForm = page.locator('form[aria-label="Criar feriado"]');
  await holidayCreateForm.waitFor();
  await holidayCreateForm.getByLabel("Data", { exact: true }).fill(blockWalk.firstDate);
  await holidayCreateForm.getByLabel("Nome", { exact: true }).fill(blockWalk.holidayName);
  await holidayCreateForm.getByRole("button", { name: "Cadastrar feriado", exact: true }).click();
  const createdHolidayRow = page.locator("[data-holiday-id]").filter({ hasText: blockWalk.holidayName }).first();
  await createdHolidayRow.waitFor();
  blockWalk.holidayId = await createdHolidayRow.getAttribute("data-holiday-id") ?? "";
  check(
    "cadastrar feriado atualiza próximos e limpa o formulário",
    blockWalk.holidayId.length > 0 &&
      (await holidayCreateForm.getByLabel("Nome", { exact: true }).inputValue()) === "",
  );
  await holidayCreateForm.getByLabel("Data", { exact: true }).fill(blockWalk.secondDate);
  await holidayCreateForm.getByLabel("Nome", { exact: true }).fill(blockWalk.secondHolidayName);
  await holidayCreateForm.getByRole("button", { name: "Cadastrar feriado", exact: true }).click();
  await page.locator("[data-holiday-id]").filter({ hasText: blockWalk.secondHolidayName }).first().waitFor();
  check("segundo cadastro de feriado também atualiza a lista", await createdHolidayRow.isVisible());
  await holidayCreateForm.getByLabel("Data", { exact: true }).fill(blockWalk.pastDate);
  await holidayCreateForm.getByLabel("Nome", { exact: true }).fill(blockWalk.pastHolidayName);
  await holidayCreateForm.getByRole("button", { name: "Cadastrar feriado", exact: true }).click();
  const pastHolidayRow = page.locator('[data-block-group="history"] [data-holiday-id]').filter({ hasText: blockWalk.pastHolidayName }).first();
  await pastHolidayRow.waitFor();
  check("feriado passado fica no histórico", await pastHolidayRow.isVisible());
  await page.getByRole("link", { name: "Fechar Novo feriado e voltar", exact: true }).click();
  await page.getByLabel("Buscar no histórico", { exact: true }).fill(blockWalk.pastHolidayName);
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  await pastHolidayRow.waitFor();
  check(
    "histórico de feriados é pesquisável sem misturar próximos",
    new URL(page.url()).searchParams.get("busca") === blockWalk.pastHolidayName &&
      !(await page.locator('[data-block-group="upcoming"]').innerText()).includes(blockWalk.pastHolidayName),
  );
  await page.getByRole("link", { name: "Limpar filtros", exact: true }).click();
  const managedHolidayRow = page.locator(`[data-holiday-id="${blockWalk.holidayId}"]`);
  await managedHolidayRow.getByRole("link", { name: "Editar", exact: true }).click();
  const holidayEditForm = page.locator('form[aria-label="Editar feriado"]');
  await holidayEditForm.waitFor();
  await holidayEditForm.getByLabel("Nome", { exact: true }).fill(`${blockWalk.holidayName} Editado`);
  await holidayEditForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await managedHolidayRow.getByText(`${blockWalk.holidayName} Editado`, { exact: true }).waitFor();
  check("editar feriado atualiza a data e o nome na lista", await managedHolidayRow.isVisible());
  await page.getByRole("button", { name: "Remover feriado", exact: true }).click();
  const holidayDialog = page.getByRole("dialog", { name: "Remover este feriado?" });
  await holidayDialog.waitFor({ state: "visible" });
  check(
    "confirmação abre com foco no cancelamento",
    await holidayDialog.getByRole("button", { name: "Manter feriado", exact: true }).evaluate((button) => button === document.activeElement),
  );
  await page.keyboard.press("Shift+Tab");
  check(
    "confirmação contém foco no botão de remoção",
    await holidayDialog.getByRole("button", { name: "Remover feriado", exact: true }).evaluate((button) => button === document.activeElement),
  );
  await page.keyboard.press("Tab");
  check(
    "confirmação devolve foco ao cancelamento por Tab",
    await holidayDialog.getByRole("button", { name: "Manter feriado", exact: true }).evaluate((button) => button === document.activeElement),
  );
  check(
    "remover feriado confirma a data e a consequência",
    (await holidayDialog.innerText()).includes(walkDateLabel(blockWalk.firstDate)) &&
      (await holidayDialog.innerText()).includes("desbloqueadas"),
  );
  await holidayDialog.getByRole("button", { name: "Manter feriado", exact: true }).click();
  await holidayDialog.waitFor({ state: "hidden" });
  check("desistir da remoção mantém o feriado", await managedHolidayRow.isVisible());
  check(
    "cancelar confirmação devolve foco ao gatilho",
    await page.evaluate(() => document.activeElement?.textContent?.includes("Remover feriado")),
  );
  await page.getByRole("button", { name: "Remover feriado", exact: true }).click();
  await holidayDialog.getByRole("button", { name: "Remover feriado", exact: true }).click();
  await managedHolidayRow.waitFor({ state: "detached" });
  check("confirmar remoção retira o feriado da lista", (await page.locator(`[data-holiday-id="${blockWalk.holidayId}"]`).count()) === 0);

  await page.getByRole("link", { name: "Recessos", exact: true }).click();
  await page.getByRole("link", { name: "Novo recesso", exact: true }).click();
  const closureCreateForm = page.locator('form[aria-label="Criar recesso"]');
  await closureCreateForm.waitFor();
  await closureCreateForm.getByLabel("Início", { exact: true }).fill(blockWalk.closureStart);
  await closureCreateForm.getByLabel("Fim", { exact: true }).fill(blockWalk.closureEnd);
  await closureCreateForm.getByLabel("Motivo", { exact: true }).fill(blockWalk.closureReason);
  await closureCreateForm.getByRole("button", { name: "Cadastrar recesso", exact: true }).click();
  const createdClosureRow = page.locator("[data-closure-id]").filter({ hasText: blockWalk.closureReason }).first();
  await createdClosureRow.waitFor();
  blockWalk.closureId = await createdClosureRow.getAttribute("data-closure-id") ?? "";
  check("cadastrar recesso atualiza os próximos", blockWalk.closureId.length > 0);
  await page.getByRole("link", { name: "Fechar Novo recesso e voltar", exact: true }).click();
  const managedClosureRow = page.locator(`[data-closure-id="${blockWalk.closureId}"]`);
  await managedClosureRow.getByRole("link", { name: "Editar", exact: true }).click();
  const closureEditForm = page.locator('form[aria-label="Editar recesso"]');
  await closureEditForm.waitFor();
  await closureEditForm.getByLabel("Motivo", { exact: true }).fill(`${blockWalk.closureReason} Editado`);
  await closureEditForm.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await managedClosureRow.getByText(`${blockWalk.closureReason} Editado`, { exact: true }).waitFor();
  await page.getByRole("button", { name: "Remover recesso", exact: true }).click();
  const closureDialog = page.getByRole("dialog", { name: "Remover este recesso?" });
  await closureDialog.waitFor({ state: "visible" });
  check(
    "remover recesso confirma o período afetado",
    (await closureDialog.innerText()).includes(walkDateLabel(blockWalk.closureStart)) &&
      (await closureDialog.innerText()).includes(walkDateLabel(blockWalk.closureEnd)) &&
      (await closureDialog.innerText()).includes("desbloqueadas"),
  );
  await closureDialog.getByRole("button", { name: "Remover recesso", exact: true }).click();
  await managedClosureRow.waitFor({ state: "detached" });
  check("confirmar remoção retira o recesso da lista", (await page.locator(`[data-closure-id="${blockWalk.closureId}"]`).count()) === 0);

  const bookingDate = nextWeekday(studioToday, 6);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/grade?view=dia&data=${bookingDate}`, { waitUntil: "networkidle" });
  await page.locator(`a[href*="${classWalk.slotId}"]`).first().click();
  await page.getByRole("link", { name: "Vincular horário fixo", exact: true }).click();
  const fixedEnrollmentForm = page.locator('form[aria-label="Vincular horário fixo"]');
  await fixedEnrollmentForm.waitFor();
  await waitForReactControl('form[aria-label="Vincular horário fixo"] select');
  await fixedEnrollmentForm.locator("#fixed-student").selectOption({ label: experimentalWalk.conversionName });
  check(
    "vínculo fixo não salva antes do submit",
    (await page.locator('[data-feedback="success"]').count()) === 0,
  );
  await fixedEnrollmentForm.getByRole("button", { name: "Vincular horário fixo", exact: true }).click();
  await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  check(
    "vínculo fixo salva e conserva data e ocorrência",
    new URL(page.url()).searchParams.get("view") === "dia" &&
      new URL(page.url()).searchParams.get("data") === bookingDate &&
      new URL(page.url()).searchParams.get("ocorrencia") === `${classWalk.slotId}|${bookingDate}` &&
      (await page.locator("article").innerText()).includes(experimentalWalk.conversionName),
  );

  await page.goto(
    `${BASE}/grade?view=dia&data=${bookingDate}&ocorrencia=${encodeURIComponent(`${classWalk.slotId}|${bookingDate}`)}`,
    { waitUntil: "networkidle" },
  );
  const futureAttendance = page.locator('form[aria-label="Avisar que não vou"]');
  await futureAttendance.waitFor();
  await futureAttendance.locator('select[name="studentId"]').selectOption({ index: 1 });
  await futureAttendance.getByRole("button", { name: "Registrar aviso", exact: true }).click();
  await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  const futureNoticeResult = await page.locator('[data-feedback="success"]').innerText();
  check(
    "aviso com 24 horas ou mais gera crédito e informa o vencimento",
    /Cancelamento registrado \(\d+h de antecedência\): crédito gerado, vence em /.test(futureNoticeResult),
    futureNoticeResult,
  );
  const futureWithdraw = page.getByRole("button", { name: "Retirar aviso", exact: true });
  await futureWithdraw.waitFor();
  await futureWithdraw.click();
  await page.getByText(/Aviso retirado: a aluna volta para a turma/).waitFor();
  await page
    .getByRole("button", { name: "Retirar aviso", exact: true })
    .waitFor({ state: "hidden", timeout: 20000 })
    .catch(() => {});

  await page.goto(`${BASE}/grade?view=dia&data=${bookingDate}`, { waitUntil: "networkidle" });
  await page.locator(`a[href*="${classWalk.secondSlotId}"]`).first().click();
  await page.getByRole("button", { name: "Cancelar aula", exact: true }).click();
  const confirmClassCancellation = page.getByRole("dialog", { name: /Cancelar esta aula/ });
  await confirmClassCancellation.getByRole("button", { name: "Sim, cancelar a aula", exact: true }).click();
  await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  await page.locator("article").getByText("Cancelada", { exact: true }).first().waitFor();
  check(
    "cancelamento confirmado marca a ocorrência como cancelada",
    (await page.locator("article").innerText()).includes("Cancelada") &&
      (await page.getByRole("button", { name: "Cancelar aula", exact: true }).count()) === 0,
    await page.locator("article").innerText(),
  );

  const pastBookingDate = addDaysISO(bookingDate, -7);
  sql(`INSERT INTO class_sessions (class_slot_id, session_date, status) VALUES ('${classWalk.slotId}', '${pastBookingDate}', 'AGENDADA') ON CONFLICT (class_slot_id, session_date) DO NOTHING`);
  await page.goto(`${BASE}/grade?view=dia&data=${pastBookingDate}&ocorrencia=${encodeURIComponent(`${classWalk.slotId}|${pastBookingDate}`)}`, { waitUntil: "networkidle" });
  await page.locator("#occurrence-title").waitFor();
  check(
    "ocorrência passada é somente leitura e não oferece mutations",
    (await page.locator("article").innerText()).includes("modo de leitura") &&
      (await page.getByRole("link", { name: "Adicionar agendamento", exact: true }).count()) === 0 &&
      (await page.getByRole("link", { name: "Vincular horário fixo", exact: true }).count()) === 0 &&
      (await page.locator('form[aria-label="Avisar que não vou"]').count()) === 0 &&
      (await page.getByRole("button", { name: "Cancelar aula", exact: true }).count()) === 0,
  );

  await page.goto(`${BASE}/grade?view=dia&data=${bookingDate}`, { waitUntil: "networkidle" });
  const bookableOccurrence = page.locator(`a[href*="${classWalk.slotId}"]`).first();
  await bookableOccurrence.click();
  await page.getByRole("link", { name: "Adicionar agendamento", exact: true }).click();
  const historyBookingForm = page.locator('form[aria-label="Adicionar agendamento"]');
  await historyBookingForm.waitFor();
  await page.waitForLoadState("networkidle");
  await waitForReactControl('form[aria-label="Adicionar agendamento"] select');
  await historyBookingForm.locator("#grade-aluno").selectOption({ label: studentWalk.editedName });
  await historyBookingForm.locator("#grade-tipo").selectOption("EXPERIMENTAL");
  const bookingResponsePromise = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().includes("/grade"),
    { timeout: 45000 },
  );
  await historyBookingForm.getByRole("button", { name: "Confirmar agendamento", exact: true }).click();
  const bookingResponse = await bookingResponsePromise;
  const bookingResponseBody = await bookingResponse.text();
  const historyBookingFeedbackRegion = page.locator('[data-feedback="success"], [data-feedback="error"]').first();
  let historyBookingFeedback = "";
  try {
    await historyBookingFeedbackRegion.waitFor({ state: "visible", timeout: 10000 });
    historyBookingFeedback = await historyBookingFeedbackRegion.innerText();
  } catch {
    historyBookingFeedback = `${bookingResponseBody.slice(0, 500)} | ${page.url()} | ${await historyBookingForm.innerText()}`;
  }
  check(
    "reserva para o histórico é confirmada e atualiza participantes na mesma ocorrência",
    (await page.locator('[data-feedback="success"]').count()) > 0 &&
      new URL(page.url()).searchParams.get("view") === "dia" &&
      new URL(page.url()).searchParams.get("data") === bookingDate &&
      new URL(page.url()).searchParams.get("ocorrencia") === `${classWalk.slotId}|${bookingDate}` &&
      (await page.locator("article").innerText()).includes(studentWalk.editedName),
    historyBookingFeedback,
  );
  const bookingFeedbackBox = await page.locator('[data-feedback="success"]').boundingBox();
  const bottomBarBox = await page.locator('nav[aria-label="Navegação principal"]').boundingBox();
  check(
    "sucesso da reserva é status legível acima da bottom bar",
    await page.locator('[data-feedback="success"][role="status"]').isVisible() &&
      Boolean(bookingFeedbackBox && bottomBarBox && bookingFeedbackBox.y + bookingFeedbackBox.height <= bottomBarBox.y + 1),
  );
  const bookedOccurrenceUrl = new URL(page.url());
  bookedOccurrenceUrl.searchParams.delete("acao");
  const bookedDate = bookedOccurrenceUrl.searchParams.get("data") ?? "";
  const bookedOccurrence = bookedOccurrenceUrl.searchParams.get("ocorrencia") ?? "";

  await page.goto(bookedOccurrenceUrl.toString(), { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Adicionar agendamento", exact: true }).click();
  const refusedBookingForm = page.locator('form[aria-label="Adicionar agendamento"]');
  await refusedBookingForm.waitFor();
  await waitForReactControl('form[aria-label="Adicionar agendamento"] select');
  await refusedBookingForm.locator("#grade-aluno").selectOption({ label: studentWalk.editedName });
  await refusedBookingForm.locator("#grade-tipo").selectOption("EXPERIMENTAL");
  await refusedBookingForm.getByRole("button", { name: "Confirmar agendamento", exact: true }).click();
  await refusedBookingForm.locator('#grade-aluno[aria-invalid="true"]').waitFor();
  const refusedFieldError = refusedBookingForm.locator("#grade-aluno-message");
  const refusedErrorPosition = await refusedFieldError.evaluate((element) => ({
    position: getComputedStyle(element).position,
    visible: element.getClientRects().length > 0,
  }));
  check(
    "reserva recusada aparece como erro de campo legível no fluxo do formulário",
    (await refusedFieldError.getAttribute("role")) === "alert" &&
      (await refusedFieldError.innerText()).includes("reserva ativa") &&
      refusedErrorPosition.visible &&
      refusedErrorPosition.position !== "fixed",
    await refusedFieldError.innerText(),
  );

  await page.goto(`${BASE}/alunos/${studentWalk.id}`, { waitUntil: "networkidle" });
  const profileHeadings = await page.locator("main h1, main h2").allTextContents();
  const requiredProfileSections = [
    "Dados cadastrais",
    "Horários fixos ativos",
    "Créditos disponíveis",
    "Histórico de reservas",
  ];
  check(
    "perfil começa pela identidade e conserva todas as seções",
    profileHeadings[0] === studentWalk.editedName &&
      requiredProfileSections.every((section) => profileHeadings.includes(section)) &&
      requiredProfileSections.every((section, index, sections) =>
        index === 0 || profileHeadings.indexOf(sections[index - 1]) < profileHeadings.indexOf(section)),
  );
  check(
    "perfil oferece somente a transição de status permitida",
    await page.getByRole("button", { name: "Inativar", exact: true }).isVisible() &&
      (await page.getByRole("button", { name: "Ativar", exact: true }).count()) === 0 &&
      (await page.getByRole("button", { name: "Reativar", exact: true }).count()) === 0,
  );

  const historyRows = page.locator("a[data-student-history]");
  check(
    "cada linha do histórico tem ocorrência e caminho de retorno",
    await historyRows.evaluateAll((links) => links.length > 0 && links.every((link) => {
      const href = new URL(link.getAttribute("href") ?? "", window.location.origin);
      return href.searchParams.get("view") === "dia" &&
        Boolean(href.searchParams.get("data")) &&
        Boolean(href.searchParams.get("ocorrencia")) &&
        Boolean(href.searchParams.get("from"));
    })),
  );
  const historyLink = historyRows.first();
  await historyLink.waitFor();
  const historyHref = new URL(await historyLink.getAttribute("href") ?? "", BASE);
  check(
    "histórico aponta para o dia e a ocorrência reservados",
    historyHref.searchParams.get("view") === "dia" &&
      historyHref.searchParams.get("data") === bookedDate &&
      historyHref.searchParams.get("ocorrencia") === bookedOccurrence &&
      historyHref.searchParams.get("from") === `/alunos/${studentWalk.id}`,
    historyHref.toString(),
  );
  await historyLink.click();
  await page.locator("#occurrence-title").waitFor();
  check(
    "abrir histórico seleciona a aula correspondente",
    new URL(page.url()).searchParams.get("data") === bookedDate &&
      new URL(page.url()).searchParams.get("ocorrencia") === bookedOccurrence,
  );
  await page.goBack({ waitUntil: "networkidle" });
  check(
    "voltar do histórico restaura a ficha da aluna",
    new URL(page.url()).pathname === `/alunos/${studentWalk.id}`,
  );
  await page.goForward({ waitUntil: "networkidle" });
  await page.locator("#occurrence-title").waitFor();

  const participant = page.locator("main li").filter({ hasText: studentWalk.editedName }).first();
  await participant.getByRole("link", { name: studentWalk.editedName, exact: true }).click();
  await page.getByRole("link", { name: "Voltar para a aula", exact: true }).waitFor();
  check(
    "perfil preserva o from emitido pelo detalhe da aula",
    (new URL(page.url()).searchParams.get("from") ?? "").includes(`ocorrencia=${encodeURIComponent(bookedOccurrence)}`) ||
      decodeURIComponent(new URL(page.url()).searchParams.get("from") ?? "").includes(`ocorrencia=${bookedOccurrence}`),
    page.url(),
  );
  await page.getByRole("link", { name: "Voltar para a aula", exact: true }).click();
  await page.locator("#occurrence-title").waitFor();
  check(
    "voltar da ficha retorna à mesma vista data e ocorrência",
    new URL(page.url()).searchParams.get("view") === "dia" &&
      new URL(page.url()).searchParams.get("data") === bookedDate &&
      new URL(page.url()).searchParams.get("ocorrencia") === bookedOccurrence,
  );

  await page.goto(`${BASE}/alunos/${studentWalk.id}`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await page.locator('form[aria-label="Editar cadastro da aluna"]').waitFor();
  check(
    "Editar do perfil abre o cadastro da mesma aluna",
    new URL(page.url()).searchParams.get("editar") === studentWalk.id &&
      (await page.locator("#aluno-nome").inputValue()) === studentWalk.editedName,
  );
  await page.goto(`${BASE}/alunos/${studentWalk.id}`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Ver créditos", exact: true }).click();
  await page.waitForURL(/\/creditos/);
  await page.getByRole("heading", { name: `Créditos de ${studentWalk.editedName}`, exact: true }).waitFor();
  check(
    "Ver créditos conserva a aluna na URL legada do perfil",
    new URL(page.url()).pathname === "/creditos" &&
      new URL(page.url()).searchParams.get("aluno") === studentWalk.id,
    page.url(),
  );

  check(
    "deep link de créditos abre a aluna selecionada com resumo antes do ledger",
    await page.getByRole("heading", { name: `Créditos de ${studentWalk.editedName}`, exact: true }).isVisible() &&
      await page.locator('[data-credit-summary="true"]').evaluate(
        (summary) => Boolean(summary.compareDocumentPosition(summary.ownerDocument.querySelector('[data-credit-ledger="true"]')) & Node.DOCUMENT_POSITION_FOLLOWING),
      ),
  );
  check(
    "concessão de crédito fica oculta até a escolha",
    (await page.locator('form[aria-label="Conceder crédito"]').count()) === 0 &&
      await page.getByRole("link", { name: "Conceder crédito", exact: true }).isVisible(),
  );
  await page.getByRole("link", { name: "Conceder crédito", exact: true }).click();
  const grantForm = page.locator('form[aria-label="Conceder crédito"]');
  await grantForm.waitFor();
  const manualCredits = page.locator('[data-credit-source="CONCESSAO_MANUAL"]');
  const creditsBeforeGrant = await manualCredits.count();
  await grantForm.getByLabel("Motivo da concessão").fill(`Bonificação walk ${Date.now()}`);
  await grantForm.getByRole("button", { name: "Conceder crédito", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Crédito concedido" }).waitFor();
  await page.waitForFunction(
    (previous) => document.querySelectorAll('[data-credit-source="CONCESSAO_MANUAL"]').length > previous,
    creditsBeforeGrant,
  );
  check(
    "conceder crédito atualiza o ledger",
    (await manualCredits.count()) > creditsBeforeGrant,
  );
  await page.getByRole("link", { name: "Fechar Conceder crédito e voltar", exact: true }).click();
  await page.locator('[data-credit-summary="true"]').waitFor({ state: "visible" });

  const changedCredit = manualCredits.first();
  const changedCreditId = await changedCredit.getAttribute("data-credit-id");
  const changedCreditSelector = `[data-credit-id="${changedCreditId}"]`;
  const cancelForm = changedCredit.locator('form[aria-label="Cancelar crédito"]');
  await changedCredit.locator('details[data-credit-action="cancel"] summary').click();
  await waitForReactControl(`#${await cancelForm.getAttribute("id")} button`);
  await cancelForm.evaluate((form) => { form.noValidate = true; });
  await cancelForm.getByRole("button", { name: "Revisar cancelamento", exact: true }).click();
  const blankReasonDialog = page.getByRole("dialog").filter({ hasText: "Cancelar este crédito?" });
  await blankReasonDialog.waitFor({ state: "visible" });
  await blankReasonDialog.getByRole("button", { name: "Confirmar cancelamento", exact: true }).click();
  await cancelForm.locator('input[name="reason"][aria-invalid="true"]').waitFor();
  check(
    "cancelamento sem motivo é recusado no campo",
    (await cancelForm.locator('input[name="reason"]').getAttribute("aria-describedby"))?.includes("message") &&
      (await cancelForm.locator(".ajuda").innerText()).length > 0,
    await cancelForm.locator(".ajuda").innerText(),
  );
  await cancelForm.getByLabel("Motivo do cancelamento").fill(`Ajuste walk ${Date.now()}`);
  await cancelForm.getByRole("button", { name: "Revisar cancelamento", exact: true }).click();
  const cancelDialog = page.getByRole("dialog").filter({ hasText: "Cancelar este crédito?" });
  await cancelDialog.waitFor({ state: "visible" });
  check(
    "cancelamento de crédito exige confirmação com consequência",
    (await cancelDialog.innerText()).includes("não poderá ser usado") &&
      (await cancelDialog.innerText()).includes("histórico será preservado"),
  );
  await cancelDialog.getByRole("button", { name: "Manter crédito", exact: true }).click();
  check(
    "desistir do cancelamento conserva o crédito",
    (await changedCredit.getAttribute("data-credit-status")) === "DISPONIVEL",
  );
  await cancelForm.getByRole("button", { name: "Revisar cancelamento", exact: true }).click();
  await cancelDialog.getByRole("button", { name: "Confirmar cancelamento", exact: true }).click();
  await page.waitForFunction(
    (selector) => document.querySelector(selector)?.getAttribute("data-credit-status") === "CANCELADO",
    changedCreditSelector,
  );
  const returnForm = changedCredit.locator('form[aria-label="Devolver crédito"]');
  await returnForm.waitFor({ state: "attached" });
  const returnActionSummary = changedCredit.locator('details[data-credit-action="return"] summary');
  check(
    "cancelar crédito refaz as ações permitidas",
    (await changedCredit.getAttribute("data-credit-status")) === "CANCELADO" &&
      await returnActionSummary.isVisible(),
  );

  await returnActionSummary.click();
  await returnForm.getByLabel("Motivo da devolução").fill(`Devolução walk ${Date.now()}`);
  await returnForm.getByRole("button", { name: "Confirmar devolução", exact: true }).click();
  await page.waitForFunction(
    (selector) => document.querySelector(selector)?.getAttribute("data-credit-status") === "DISPONIVEL",
    changedCreditSelector,
  );
  check(
    "devolver crédito atualiza o status e remove a ação indisponível",
    (await changedCredit.getAttribute("data-credit-status")) === "DISPONIVEL" &&
      (await changedCredit.locator('form[aria-label="Devolver crédito"]').count()) === 0,
  );

  const creditsBeforeSecondGrant = await manualCredits.count();
  await page.getByRole("link", { name: "Conceder crédito", exact: true }).click();
  await grantForm.waitFor();
  await grantForm.getByLabel("Motivo da concessão").fill(`Segunda bonificação walk ${Date.now()}`);
  await grantForm.getByRole("button", { name: "Conceder crédito", exact: true }).click();
  await page.waitForFunction(
    (previous) => document.querySelectorAll('[data-credit-source="CONCESSAO_MANUAL"]').length > previous,
    creditsBeforeSecondGrant,
  );
  check(
    "duas concessões consecutivas atualizam o ledger nas duas vezes",
    (await manualCredits.count()) > creditsBeforeSecondGrant,
  );
  await page.getByRole("link", { name: "Fechar Conceder crédito e voltar", exact: true }).click();
  await page.locator('[data-credit-summary="true"]').waitFor({ state: "visible" });

  const firstHistory = manualCredits.nth(0).locator("details[data-credit-history]");
  const secondHistory = manualCredits.nth(1).locator("details[data-credit-history]");
  check(
    "históricos começam fechados de forma independente",
    (await firstHistory.getAttribute("open")) === null &&
      (await secondHistory.getAttribute("open")) === null,
  );
  await firstHistory.locator("summary").click();
  check(
    "abrir o primeiro histórico mantém o segundo fechado",
    (await firstHistory.getAttribute("open")) !== null &&
      (await secondHistory.getAttribute("open")) === null,
  );
  await secondHistory.locator("summary").click();
  const firstHistoryText = await firstHistory.innerText();
  check(
    "históricos expandem independentemente e mostram motivo data e transição",
    (await firstHistory.getAttribute("open")) !== null &&
      (await secondHistory.getAttribute("open")) !== null &&
      firstHistoryText.toLowerCase().includes("bonificação walk") &&
      firstHistoryText.includes("→ Disponível") &&
      /\d{2}\/\d{2}\/\d{4}/.test(firstHistoryText),
    firstHistoryText,
  );
  const deepLinkedCreditId = await manualCredits.nth(1).getAttribute("data-credit-id");
  await page.goto(`${BASE}/creditos?aluna=${studentWalk.id}&credito=${deepLinkedCreditId}`, { waitUntil: "networkidle" });
  const deepLinkedHistory = page.locator(`details[data-credit-history="${deepLinkedCreditId}"]`);
  await deepLinkedHistory.waitFor();
  check(
    "credito na URL abre somente o histórico correspondente",
    (await deepLinkedHistory.getAttribute("open")) !== null &&
      (await page.locator("details[data-credit-history][open]").count()) === 1,
  );

  await page.goto(`${BASE}/creditos?aluna=${studentWalk.id}&credito=missing`, { waitUntil: "networkidle" });
  check(
    "credito inválido não escolhe outro histórico",
    await page.getByRole("heading", { name: `Créditos de ${studentWalk.editedName}`, exact: true }).isVisible() &&
      (await page.locator("details[data-credit-history][open]").count()) === 0,
  );
  await page.goto(`${BASE}/creditos?aluna=missing&credito=${deepLinkedCreditId}`, { waitUntil: "networkidle" });
  check(
    "aluna inválida mostra estado seguro sem vazar créditos",
    await page.getByRole("heading", { name: "Aluna não encontrada", exact: true }).isVisible() &&
      (await page.locator('[data-credit-list="true"], details[data-credit-history]').count()) === 0,
  );

  await page.goto(`${BASE}/creditos`, { waitUntil: "networkidle" });
  check(
    "créditos sem aluna oferece busca e nenhum ledger",
    await page.getByLabel("Buscar aluna", { exact: true }).isVisible() &&
      (await page.locator('[data-credit-list="true"]').count()) === 0,
  );
  await page.getByLabel("Buscar aluna", { exact: true }).fill(studentWalk.editedName);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.waitForURL((url) => url.searchParams.get("busca") === studentWalk.editedName);
  const studentCreditChoice = page.locator(`a[data-credit-student="${studentWalk.id}"]`);
  await studentCreditChoice.waitFor();
  check(
    "busca de aluna filtra a seleção de créditos",
    (await page.locator("[data-credit-student]").count()) === 1 &&
      await studentCreditChoice.isVisible(),
  );
  await studentCreditChoice.click();
  await page.waitForURL((url) => url.searchParams.get("aluna") === studentWalk.id);
  await page.getByRole("heading", { name: `Créditos de ${studentWalk.editedName}`, exact: true }).waitFor();
  check(
    "selecionar aluna grava aluna na URL",
    await page.getByRole("heading", { name: `Créditos de ${studentWalk.editedName}`, exact: true }).isVisible(),
  );

  await page.goto(`${BASE}/creditos?aluno=${studentWalk.id}`, { waitUntil: "networkidle" });
  check(
    "parâmetro legado aluno conserva a seleção correta",
    await page.getByRole("heading", { name: `Créditos de ${studentWalk.editedName}`, exact: true }).isVisible(),
  );

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/creditos?aluna=${studentWalk.id}`, { waitUntil: "networkidle" });
  await page.locator('[data-credit-summary="true"]').waitFor();
  check(
    "creditos ja abertos nao repetem o submit Abrir créditos",
    (await page.getByRole("button", { name: "Abrir créditos", exact: true }).count()) === 0,
  );
  const availableChipBackgrounds = await page.locator('[data-credit-status="DISPONIVEL"] .chip').evaluateAll(
    (chips) => chips.map((chip) => getComputedStyle(chip).backgroundColor),
  );
  check(
    "chips disponiveis usam o pessego claro do wireframe",
    availableChipBackgrounds.length > 0 &&
      availableChipBackgrounds.every((color) => color === "rgb(243, 226, 212)"),
    availableChipBackgrounds.join(","),
  );
  await capture({ path: `${OUT}/credits-desktop.running.png`, fullPage: false });

  const creditStudentSelect = page.getByLabel("Aluna", { exact: true });
  const alternateStudentId = await creditStudentSelect.locator("option").evaluateAll(
    (options, currentId) => options.find((option) => option.value !== currentId)?.value,
    studentWalk.id,
  );
  let automaticStudentSelection = false;
  if (alternateStudentId) {
    await creditStudentSelect.selectOption(alternateStudentId);
    await page.waitForURL((url) => url.searchParams.get("aluna") === alternateStudentId);
    await page.locator('[data-credit-summary="true"]').waitFor();
    const openedAlternate = new URL(page.url()).searchParams.get("aluna") === alternateStudentId;
    await creditStudentSelect.selectOption(studentWalk.id);
    await page.waitForURL((url) => url.searchParams.get("aluna") === studentWalk.id);
    await page.getByRole("heading", { name: `Créditos de ${studentWalk.editedName}`, exact: true }).waitFor();
    automaticStudentSelection = openedAlternate;
  }
  check(
    "trocar a aluna no seletor abre seus créditos automaticamente",
    automaticStudentSelection,
  );

  // T57: matriz completa de rotas e viewports, incluindo os deep links criados.
  const matrixRoutes = [
    `${BASE}/grade`,
    `${BASE}/alunos`,
    `${BASE}/experimentais`,
    `${BASE}/creditos`,
    `${BASE}/turmas`,
    `${BASE}/planos`,
    `${BASE}/feriados`,
    `${BASE}/alunos/${studentWalk.id}`,
    approvalDetailUrl,
    bookedOccurrenceUrl.toString(),
  ];
  for (const width of [320, 360, 390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: width < 1024 ? 844 : 900 });
    for (const route of matrixRoutes) {
      await page.goto(route, { waitUntil: "networkidle" });
      const path = new URL(route).pathname;
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        nested: [...document.querySelectorAll("main *")]
          .filter((element) => {
            const style = getComputedStyle(element);
            return !element.closest("dialog") &&
              ["auto", "scroll"].includes(style.overflowY) &&
              element.scrollHeight > element.clientHeight + 1;
          })
          .map((element) => element.tagName)
          .slice(0, 4),
      }));
      check(
        `${path} sem overflow a ${width}px`,
        metrics.scrollWidth <= metrics.clientWidth,
        `${metrics.scrollWidth}/${metrics.clientWidth}`,
      );
      if (width === 390 || width === 1280) {
        check(
          `${path} sem scroll vertical aninhado a ${width}px`,
          metrics.nested.length === 0,
          metrics.nested.join(","),
        );
      }
      if (width === 390) {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        const clearance = await page.evaluate(() => {
          const bar = document.querySelector('nav[aria-label="Navegação principal"]');
          const controls = [...document.querySelectorAll("main a, main button, main input, main select, main textarea, main summary")]
            .filter((element) => {
              const rect = element.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0;
            });
          if (!bar || controls.length === 0) return true;
          const lastBottom = Math.max(...controls.map((element) => element.getBoundingClientRect().bottom));
          return lastBottom <= bar.getBoundingClientRect().top + 1;
        });
        check(`${path} mantém o último controle acima da bottom bar`, clearance);
      }
    }
  }

  for (const route of matrixRoutes) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route, { waitUntil: "networkidle" });
    const interactiveAudit = await page.evaluate(() => {
      const candidates = [
        ...document.querySelectorAll(
          "main a, main button, main summary, main select, main textarea, nav a, nav button",
        ),
        ...document.querySelectorAll("main input"),
      ];
      const visible = candidates.filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
      });
      const targetOf = (element) => {
        if (element instanceof HTMLInputElement && ["checkbox", "radio"].includes(element.type)) {
          return element.closest("label") ?? element;
        }
        return element;
      };
      const small = visible
        .map((element) => ({ element, target: targetOf(element) }))
        .filter(({ target }) => {
          const rect = target.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
        })
        .map(({ element, target }) => {
          const rect = target.getBoundingClientRect();
          return `${element.textContent?.trim().slice(0, 24) || element.getAttribute("aria-label") || element.tagName}:${Math.round(rect.width)}x${Math.round(rect.height)}`;
        })
        .slice(0, 5);
      const withoutFocusRing = visible
        .filter((element) => {
          if (element instanceof HTMLInputElement && ["checkbox", "radio", "hidden"].includes(element.type)) return false;
          element.focus();
          const style = getComputedStyle(element);
          return style.boxShadow === "none" && style.outlineStyle === "none";
        })
        .map((element) => element.textContent?.trim().slice(0, 24) || element.getAttribute("aria-label") || element.tagName)
        .slice(0, 5);
      return { small, withoutFocusRing };
    });
    check(
      `${new URL(route).pathname} tem alvos de pelo menos 44px`,
      interactiveAudit.small.length === 0,
      interactiveAudit.small.join(" | "),
    );
    check(
      `${new URL(route).pathname} mantém anel de foco visível`,
      interactiveAudit.withoutFocusRing.length === 0,
      interactiveAudit.withoutFocusRing.join(" | "),
    );
  }

  await openMoreMenu();
  const moreDialog = page.locator("#admin-more-menu");
  const smallDialogTargets = await moreDialog.evaluate((dialog) =>
    [...dialog.querySelectorAll("a, button")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
      })
      .map((element) => element.textContent?.trim()),
  );
  check("menu Mais mantém alvos de 44px", smallDialogTargets.length === 0, smallDialogTargets.join(" | "));
  await page.keyboard.press("Escape");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${BASE}/grade`, { waitUntil: "networkidle" });
  const reduced = await page.evaluate(() => ({
    scroll: getComputedStyle(document.documentElement).scrollBehavior,
    durations: [...document.querySelectorAll("body *")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.display !== "none";
      })
      .map((element) => {
        const style = getComputedStyle(element);
        return `${style.transitionDuration}|${style.animationDuration}`;
      }),
  }));
  check(
    "reduced motion remove transições e smooth scroll",
    reduced.scroll === "auto" && reduced.durations.every((value) =>
      value.split("|").every((part) => part.split(", ").every((piece) => parseFloat(piece) === 0))),
    `${reduced.scroll} | ${reduced.durations.slice(0, 4).join(",")}`,
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await page.goto(`${BASE}/planos?nova=1`, { waitUntil: "networkidle" });
  const pendingForm = page.locator('form[aria-label="Criar plano"]');
  await pendingForm.getByLabel("Nome", { exact: true }).fill(`Plano Pending ${Date.now()}`);
  await pendingForm.getByLabel("Valor mensal (R$)", { exact: true }).fill("50.00");
  await pendingForm.getByLabel("Aulas por semana", { exact: true }).fill("1");
  let pendingPosts = 0;
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST") {
      pendingPosts += 1;
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    await route.continue();
  });
  const pendingButton = pendingForm.getByRole("button", { name: "Criar plano", exact: true });
  await waitForReactControl('form[aria-label="Criar plano"] button[type="submit"]');
  await pendingButton.evaluate((button) => button.click());
  const pendingDisabled = await page.waitForFunction(() => {
    const button = document.querySelector('form[aria-label="Criar plano"] button[type="submit"]');
    return button?.disabled === true && button.getAttribute("aria-disabled") === "true";
  }, undefined, { timeout: 4000 }).then(() => true).catch(() => false);
  check("pending desabilita o submit e expõe aria-disabled", pendingDisabled);
  check(
    "pending mantem o rótulo de progresso e bloqueia novo envio",
    (await pendingForm.getByRole("button").innerText()).includes("Criando") &&
      (await pendingForm.locator('button[type="submit"]').isDisabled()),
  );
  await pendingForm.locator('button[type="submit"]').evaluate((button) => button.click());
  await page.waitForTimeout(400);
  check("pending ignora o segundo clique sem duplicar o POST", pendingPosts === 1, `${pendingPosts} POSTs`);
  await page.locator('[data-feedback="success"]').waitFor({ state: "visible" });
  await page.unroute("**/*");

  const invalidCases = [
    [`${BASE}/grade?view=ano&data=2026-99-99`, "Agenda"],
    [`${BASE}/grade?view=semana&data=2026-99-99`, "Agenda"],
    [`${BASE}/grade?view=mes&data=2026-99-99`, "Agenda"],
    [`${BASE}/grade?view=dia&data=2026-12-02&ocorrencia=missing%7C2026-12-02`, "aula não encontrada"],
    [`${BASE}/alunos?status=REMOVIDA&plano=missing`, "Alunas"],
    [`${BASE}/alunos/missing-student-id`, "Aluna não encontrada"],
    [`${BASE}/experimentais?visao=invalida&telefone=abc`, "Experimentais"],
    [`${BASE}/experimentais/missing-experimental-id`, "Solicitação não encontrada"],
    [`${BASE}/creditos?aluna=missing&credito=missing`, "Aluna não encontrada"],
    [`${BASE}/turmas?recurso=invalido&editar=missing`, "Turma não encontrada"],
    [`${BASE}/planos?editar=missing`, "Plano não encontrado"],
    [`${BASE}/feriados?recurso=invalido&editar=missing`, "Feriado não encontrado"],
  ];
  for (const [route, expected] of invalidCases) {
    await page.goto(route, { waitUntil: "networkidle" });
    const text = await page.locator("body").innerText();
    check(
      `URL inválida tem fallback seguro: ${new URL(route).pathname}${new URL(route).search}`,
      text.includes(expected) && !text.includes("Application error"),
      text.slice(0, 120),
    );
  }

  const guestContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const guest = await guestContext.newPage();
  for (const route of matrixRoutes) {
    await guest.goto(route, { waitUntil: "networkidle" });
    check(
      `admin sem sessão redireciona para login: ${new URL(route).pathname}`,
      guest.url().includes("/login"),
      guest.url(),
    );
  }
  await guestContext.close();

  const expectedCaptures = {
    "agenda-mobile": [390, 844],
    "occurrence-mobile": [390, 844],
    "students-mobile": [390, 844],
    "experimentals-mobile": [390, 844],
    "more-mobile": [390, 844],
    "agenda-desktop": [1280, 900],
    "students-desktop": [1280, 900],
    "credits-desktop": [1280, 900],
  };
  for (const [name, [width, height]] of Object.entries(expectedCaptures)) {
    const size = pngSize(`${OUT}/${name}.running.png`);
    check(
      `captura ${name} existe em ${width}x${height}`,
      size.width === width && size.height === height,
      `${size.width}x${size.height}`,
    );
  }
} catch (error) {
  check("walk do shell sem excecao", false, String(error));
} finally {
  check("shell sem pageerror", pageErrors.length === 0, pageErrors.join(" | "));
  await browser.close();
  rmSync(ERROR_ROUTE, { recursive: true, force: true });
  // A rota temporaria deixa tipos orfaos em `.next/types`; eles quebram o
  // `tsc --noEmit` seguinte ate o typegen rodar de novo.
  rmSync(".next/types/app/(admin)/walk-error-check", { recursive: true, force: true });
  ownedServer?.kill();
}

const failed = results.filter((result) => !result.ok);
for (const result of failed) {
  console.log(`FAILED ${result.name}${result.detail ? ` - ${result.detail}` : ""}`);
}
console.log(`shell walk: ${results.length - failed.length}/${results.length} assertions passed`);
if (failed.length === 0) {
  console.log("walk: every route, gesture and 8 captures passed");
} else {
  process.exitCode = 1;
}
