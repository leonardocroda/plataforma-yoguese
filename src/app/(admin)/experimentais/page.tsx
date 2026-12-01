import {
  parseExperimentalBoardParams,
  type ExperimentalBoardSearchParams,
} from "../../../modules/experimentals/domain/list";
import { listExperimentalBoard } from "../../../modules/experimentals/services/experimentals";
import { ExperimentalList } from "./experimental-list";

export const dynamic = "force-dynamic";

function singleParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

/** O quadro operacional e os deep links usam a mesma query validada. */
export default async function AdminExperimentalsPage({
  searchParams,
}: {
  searchParams: Promise<ExperimentalBoardSearchParams>;
}) {
  // O client só é necessário em runtime: o build não exige DATABASE_URL.
  const { db } = await import("../../../db");
  const params = await searchParams;
  const query = parseExperimentalBoardParams(params);
  const board = await listExperimentalBoard(db, params);
  const rawPhone = singleParam(params.telefone)?.trim() ?? "";
  const phone = query.phone ? rawPhone : "";

  const listParams = new URLSearchParams();
  if (query.view !== "agora") listParams.set("visao", query.view);
  if (phone) listParams.set("telefone", phone);
  const listQuery = listParams.toString();
  const listUrl = `/experimentais${listQuery ? `?${listQuery}` : ""}`;

  return (
    <main>
      <ExperimentalList
        board={board}
        view={query.view}
        phone={phone}
        detailHref={(experimentalId) =>
          `/experimentais/${experimentalId}?from=${encodeURIComponent(listUrl)}`
        }
      />
    </main>
  );
}
