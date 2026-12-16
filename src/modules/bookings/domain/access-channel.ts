import { accessChannelEnum } from "../../../db/schema/sessions";

export type AccessChannel = (typeof accessChannelEnum.enumValues)[number];

/** Rotulos de apresentacao dos canais de acesso da reserva avulsa. */
export const ACCESS_CHANNEL_LABELS: Record<AccessChannel, string> = {
  STUDIO: "Estúdio",
  WELLHUB: "Wellhub",
  TOTALPASS: "TotalPass",
};
