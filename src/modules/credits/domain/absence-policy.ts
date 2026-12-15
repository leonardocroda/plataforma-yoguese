import { accessChannelEnum } from "../../../db/schema/sessions";
import { isEligibleForCredit } from "./credit-rules";
import type { BookingType } from "./credit-week";

export type CreditConsequence = "GENERATE" | "RETURN" | "CANCEL" | "NONE";

export type AbsenceOutcome = {
  status: "CANCELADA" | "FALTA";
  credit: CreditConsequence;
};

type AccessChannel = (typeof accessChannelEnum.enumValues)[number];

type AbsenceInput = {
  bookingType: BookingType;
  accessChannel: AccessChannel | null;
  noticeHours: number;
};

const SINGLE_CREDIT_BY_CHANNEL: Record<AccessChannel, CreditConsequence> = {
  STUDIO: "NONE",
  WELLHUB: "NONE",
  TOTALPASS: "NONE",
};

export function resolveAbsence({
  bookingType,
  accessChannel,
  noticeHours,
}: AbsenceInput): AbsenceOutcome {
  if (bookingType === "EXPERIMENTAL") {
    return { status: "CANCELADA", credit: "GENERATE" };
  }

  const early = isEligibleForCredit(noticeHours);
  const status = early ? "CANCELADA" : "FALTA";

  if (bookingType === "SINGLE") {
    return {
      status,
      credit: accessChannel
        ? SINGLE_CREDIT_BY_CHANNEL[accessChannel]
        : "NONE",
    };
  }

  if (bookingType === "FIXED") {
    return { status, credit: early ? "GENERATE" : "NONE" };
  }

  return { status, credit: early ? "RETURN" : "CANCEL" };
}
