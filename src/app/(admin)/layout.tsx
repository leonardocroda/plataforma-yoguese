import { eq } from "drizzle-orm";

import { users } from "../../db/schema";
import { logoutAction } from "../../modules/auth/actions";
import { requireAdminSession } from "../../modules/auth/services/session";
import { AdminNavigation } from "../../modules/ui/components/admin-navigation";

/**
 * Shell da area logada (AUTH-01, SHELL-01, SHELL-02): o guard continua antes
 * do render. A navegacao muda de sidebar para bottom bar no breakpoint unico
 * de 1024px; o conteudo reserva a altura da barra e da safe area no mobile.
 */
export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireAdminSession();

  // O client so e necessario em tempo de execucao: o build roda sem
  // DATABASE_URL configurada.
  const { db } = await import("../../db");
  const [admin] = await db
    .select({ name: users.name })
    .from(users)
    .where(eq(users.id, session.userId));
  const adminName = admin?.name ?? "Admin";
  const initials = adminName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[var(--papel)] lg:flex">
      <AdminNavigation adminName={adminName} logoutAction={logoutAction} />

      <div className="min-w-0 flex-1">
        <header
          data-admin-mobile-header="true"
          className="flex h-[60px] items-center justify-between border-b border-[var(--linha)] bg-[var(--pena)] px-4 lg:hidden"
        >
          <span className="text-[18px] font-extrabold tracking-[-0.03em]">
            Yogue-se
          </span>
          <span
            aria-label={`Administradora: ${adminName}`}
            className="flex h-9 w-9 items-center justify-center rounded-[var(--r-pill)] border border-[var(--preto)] bg-[var(--pessego-claro)] text-[12px] font-bold"
          >
            {initials}
          </span>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 pb-[calc(72px+env(safe-area-inset-bottom)+24px)] pt-[22px] sm:px-8 lg:px-8 lg:pb-14 lg:pt-[30px]">
          {children}
        </main>
      </div>
    </div>
  );
}
