import Image from "next/image";
import Link from "next/link";

import { hourLabel } from "../../../modules/bookings/domain/presentation";
import {
  formatLongDate,
  formatWeekdayTime,
} from "../../../modules/student-area/domain/presentation";
import {
  getStudentHome,
  type StudentHome,
  type UpcomingFixedClass,
  type UpcomingMakeup,
} from "../../../modules/student-area/services/home";
import { requireStudentPageActor } from "../../../modules/student-area/services/session";
import { StatePanel } from "../../../modules/ui/components/admin-primitives";
import { VacancyDucks } from "../../../modules/ui/components/vacancy-ducks";
import { CancelMakeupAction } from "./cancel-makeup-action";
import { NoticeAction } from "./notice-action";

// Home do aluno (ALU-33 a ALU-41, ALU-45, ALU-48, ALU-55): composicao do
// guia com saudacao, cartao de creditos disponiveis, aulas fixas com
// patinhos/aviso e reposicoes marcadas com cancelamento. Toda data e hora
// chegam prontas do servico, no fuso do estudio; falha de leitura vira
// estado de erro com tentativa, nunca uma tela quebrada.

export const dynamic = "force-dynamic";

const DISABLED_NOTICE_BASE =
  "inline-flex min-h-[44px] items-center rounded-[var(--r-pill)] border-2 px-[18px] text-[14.5px] font-semibold opacity-70";

function registeredButtonClass(status: "CANCELADA" | "FALTA"): string {
  return status === "CANCELADA"
    ? `${DISABLED_NOTICE_BASE} border-[var(--cinza)] text-[color:var(--cinza)]`
    : `${DISABLED_NOTICE_BASE} border-[var(--cinza)] bg-[var(--cinza)] text-[color:var(--papel)]`;
}

function registeredMessageClass(status: "CANCELADA" | "FALTA"): string {
  return status === "CANCELADA"
    ? "mt-4 rounded-[var(--r-md)] bg-[var(--pessego-claro)] p-4 text-[15px]"
    : "mt-4 rounded-[var(--r-md)] border-2 border-[var(--preto)] bg-[var(--pena)] p-4 text-[15px]";
}

function FixedClassItem({ item }: { item: UpcomingFixedClass }) {
  return (
    <li className="py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[22px] font-extrabold tracking-[-0.02em]">
            {formatWeekdayTime(item.date, item.startTime)}
          </h3>
          <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
            {`${item.classTypeName}, ${item.relativeLabel}`}
          </p>
        </div>
        <VacancyDucks
          fixed={item.composition.fixedCount}
          makeup={item.composition.makeupCount}
          experimental={item.composition.experimentalCount}
          single={item.composition.singleCount}
          own={item.composition.own}
          capacity={item.capacity}
        />
      </div>

      <div className="mt-4">
        {item.canNotice ? (
          <NoticeAction classSlotId={item.classSlotId} date={item.date} />
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className={registeredButtonClass(item.notice?.status ?? "FALTA")}
          >
            Aviso registrado
          </button>
        )}
        {item.notice ? (
          <p className={registeredMessageClass(item.notice.status)}>
            {item.notice.message}
          </p>
        ) : null}
      </div>
    </li>
  );
}

function MarkedMakeupItem({ makeup }: { makeup: UpcomingMakeup }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--r-md)] border-2 border-[var(--preto)] bg-[var(--pena)] p-4 sm:p-5">
      <div className="min-w-0">
        <p className="text-[19px] font-extrabold tracking-[-0.02em]">
          {formatLongDate(makeup.date)}, {hourLabel(makeup.startTime)}
        </p>
        <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
          {makeup.classTypeName}
        </p>
      </div>
      <div className="min-w-0">
        <CancelMakeupAction bookingId={makeup.bookingId} />
      </div>
    </li>
  );
}

/** Composicao visual da Home, separada da leitura para testes de estado. */
export function StudentHomeView({ home }: { home: StudentHome }) {
  const { availableCredits } = home;
  const creditLabel =
    availableCredits.count === 1
      ? "crédito de reposição"
      : "créditos de reposição";

  return (
    <div className="mx-auto flex w-full max-w-[760px] min-w-0 flex-col gap-9 pb-4">
      <header className="relative overflow-hidden pb-1 pt-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 h-60 w-60"
        >
          <span className="bolha inset-0" />
        </div>
        <h1 className="relative text-[52px] font-extrabold leading-[0.95] tracking-[-0.04em] sm:text-[68px]">
          <span className="block">Oi,</span>
          <span className="block break-words">{home.studentName}</span>
        </h1>
      </header>

      <section
        aria-label="Créditos de reposição"
        className="flex flex-wrap items-center gap-4 rounded-[var(--r-lg)] border-2 border-[var(--preto)] bg-[var(--pessego)] px-5 py-4 sm:flex-nowrap sm:gap-6 sm:px-7"
      >
        <span className="flex-none text-[56px] font-extrabold leading-none tracking-[-0.04em]">
          {availableCredits.count}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold leading-tight">{creditLabel}</p>
          {availableCredits.expiryHint ? (
            <p className="mt-1 text-[15px] text-[color:var(--grafite)]">
              {availableCredits.expiryHint}
            </p>
          ) : null}
        </div>
        {availableCredits.canBook ? (
          <Link href="/aluno/repor" className="btn btn-prim peq flex-none">
            Repor
          </Link>
        ) : null}
      </section>

      <section aria-labelledby="fixed-classes-heading">
        <h2
          id="fixed-classes-heading"
          className="border-b-2 border-[var(--preto)] pb-3 text-[28px] font-extrabold tracking-[-0.03em]"
        >
          Suas aulas fixas
        </h2>
        {home.fixedClasses.length === 0 ? (
          <div className="mt-4 rounded-[var(--r-md)] border-2 border-dashed border-[var(--grafite)] p-5">
            <p className="text-[20px] font-extrabold tracking-[-0.02em]">
              Nenhuma aula fixa marcada
            </p>
            <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
              Quando você entrar numa aula fixa, ela aparece aqui.
            </p>
          </div>
        ) : (
          <ul className="divide-y-2 divide-[var(--preto)]">
            {home.fixedClasses.map((item) => (
              <FixedClassItem key={item.enrollmentId} item={item} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="makeups-heading">
        <h2
          id="makeups-heading"
          className="text-[28px] font-extrabold tracking-[-0.03em]"
        >
          Reposições marcadas
        </h2>
        {home.makeups.length === 0 ? (
          <div className="mt-4 grid grid-cols-[1fr_auto] items-center gap-4 rounded-[var(--r-lg)] border-2 border-dashed border-[var(--grafite)] p-5 sm:p-6">
            <div className="min-w-0">
              <p className="text-[24px] font-extrabold leading-tight tracking-[-0.03em]">
                Nenhuma reposição marcada
              </p>
              <p className="mt-2 text-[16px]">
                Você tem créditos para usar quando quiser.
              </p>
            </div>
            <Image
              src="/assets/pato.png"
              alt=""
              width={96}
              height={101}
              className="h-auto w-[84px] sm:w-[96px]"
            />
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {home.makeups.map((makeup) => (
              <MarkedMakeupItem key={makeup.bookingId} makeup={makeup} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default async function StudentHomePage() {
  const { db } = await import("../../../db");
  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let home: StudentHome;
  try {
    home = await getStudentHome(db, actor.studentId);
  } catch {
    return (
      <StatePanel
        kind="error"
        title="Não foi possível carregar sua Home"
        retryHref="/aluno"
      />
    );
  }

  return (
    <StudentHomeView
      home={{
        ...home,
        studentName: home.studentName || actor.name,
      }}
    />
  );
}
