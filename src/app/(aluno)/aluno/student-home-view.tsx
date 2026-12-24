import {
  hourLabel,
} from "../../../modules/bookings/domain/presentation";
import {
  formatLongDate,
  formatWeekdayTime,
} from "../../../modules/student-area/domain/presentation";
import type {
  StudentHome,
  UpcomingFixedClass,
  UpcomingMakeup,
} from "../../../modules/student-area/services/home";
import { Icon } from "../../../modules/ui/components/icon";
import { VacancyDucks } from "../../../modules/ui/components/vacancy-ducks";
import { CancelMakeupAction } from "./cancel-makeup-action";
import { NoticeAction } from "./notice-action";
import { StudentPage } from "./student-page";

// Home repaginada do aluno (ALUV-29 a ALUV-34, ALUV-44 a ALUV-46, ALUV-54,
// ALUV-76): cabecalho padrao, painel leve de creditos, aulas fixas com
// patinhos/aviso e a secao condicional de aulas extras. Nao existe estado
// vazio ou mascote para extras; quando nao ha nenhuma, a secao e omitida.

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
  // `fixedCount` ja inclui a propria reserva fixa quando `own` e true; o
  // patinho pessego substitui um dos patinhos fixos, sem somar uma vaga extra.
  const ownDuck = item.composition.own && item.composition.fixedCount > 0;
  const fixedDucks = ownDuck
    ? item.composition.fixedCount - 1
    : item.composition.fixedCount;

  return (
    <li className="py-4 sm:py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[18px] font-extrabold tracking-[-0.02em] text-[color:var(--preto)]">
            {formatWeekdayTime(item.date, item.startTime)}
          </h3>
          <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
            {`${item.classTypeName}, ${item.relativeLabel}`}
          </p>
        </div>
        <VacancyDucks
          fixed={fixedDucks}
          makeup={item.composition.makeupCount}
          experimental={item.composition.experimentalCount}
          single={item.composition.singleCount}
          own={ownDuck}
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

function ExtraClassItem({ makeup }: { makeup: UpcomingMakeup }) {
  const canCancel = makeup.bookingType === "MAKEUP";

  return (
    <li className="flex flex-wrap items-center justify-between gap-4 py-4 sm:py-5">
      <div className="min-w-0">
        <p className="text-[18px] font-extrabold tracking-[-0.02em] text-[color:var(--preto)]">
          {formatLongDate(makeup.date)}, {hourLabel(makeup.startTime)}
        </p>
        <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
          {`${makeup.classTypeName} · Aula extra`}
        </p>
      </div>
      {canCancel ? <CancelMakeupAction bookingId={makeup.bookingId} /> : null}
    </li>
  );
}

function sectionTitle(id: string, children: React.ReactNode) {
  return (
    <h2
      id={id}
      className="mb-3 text-[22px] font-extrabold tracking-[-0.02em] text-[color:var(--preto)]"
    >
      {children}
    </h2>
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
    <StudentPage>
      <header>
        <h1 className="text-[30px] font-extrabold tracking-[-0.04em] text-[color:var(--preto)] lg:text-[34px]">
          {`Oi, ${home.studentName}`}
        </h1>
        <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
          Suas aulas, créditos e aulas extras.
        </p>
      </header>

      <section
        aria-label="Créditos de reposição"
        className="flex flex-wrap items-center gap-4 rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-5"
      >
        <span
          aria-hidden="true"
          className="flex h-14 w-14 flex-none items-center justify-center rounded-full border border-[var(--preto)] bg-[var(--pessego)] text-[28px] font-extrabold tracking-[-0.03em]"
        >
          {availableCredits.count}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold leading-tight text-[color:var(--preto)]">
            {creditLabel}
          </p>
          {availableCredits.expiryHint ? (
            <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
              {availableCredits.expiryHint}
            </p>
          ) : null}
        </div>
        {availableCredits.canBook ? (
          <a href="/aluno/repor" className="btn btn-prim peq flex-none">
            Agendar
          </a>
        ) : null}
      </section>

      <section aria-labelledby="fixed-classes-heading">
        {sectionTitle("fixed-classes-heading", "Suas aulas fixas")}
        {home.fixedClasses.length === 0 ? (
          <section
            data-state="empty"
            className="flex flex-col items-start gap-2 rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-5 text-[color:var(--preto)]"
          >
            <Icon name="agenda" />
            <h3 className="text-[20px] font-extrabold tracking-[-0.02em]">
              Nenhuma aula fixa marcada
            </h3>
            <p className="text-[15px]">
              Quando você entrar numa aula fixa, ela aparece aqui.
            </p>
          </section>
        ) : (
          <div className="rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] px-5 py-2 sm:px-6">
            <ul className="divide-y divide-[var(--linha)]">
              {home.fixedClasses.map((item) => (
                <FixedClassItem key={item.enrollmentId} item={item} />
              ))}
            </ul>
          </div>
        )}
      </section>

      {home.makeups.length > 0 ? (
        <section aria-labelledby="extras-heading">
          {sectionTitle("extras-heading", "Aulas extras agendadas")}
          <div className="rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] px-5 py-2 sm:px-6">
            <ul className="divide-y divide-[var(--linha)]">
              {home.makeups.map((makeup) => (
                <ExtraClassItem key={makeup.bookingId} makeup={makeup} />
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </StudentPage>
  );
}
