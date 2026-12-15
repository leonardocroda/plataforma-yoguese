import { describe, expect, it } from "vitest";
import {
  accessChannelEnum,
  bookingTypeEnum,
} from "../../../../db/schema/sessions";
import {
  MIN_CREDIT_NOTICE_HOURS,
} from "../credit-rules";
import { resolveAbsence } from "../absence-policy";

const LATE_NOTICE = 23 + 59 / 60;

describe("absence policy", () => {
  it("resolves every supported absence combination from one function", () => {
    const cases = [
      {
        input: { bookingType: "FIXED", accessChannel: null, noticeHours: 24 },
        expected: { status: "CANCELADA", credit: "GENERATE" },
      },
      {
        input: { bookingType: "FIXED", accessChannel: null, noticeHours: LATE_NOTICE },
        expected: { status: "FALTA", credit: "NONE" },
      },
      {
        input: { bookingType: "MAKEUP", accessChannel: null, noticeHours: 24 },
        expected: { status: "CANCELADA", credit: "RETURN" },
      },
      {
        input: { bookingType: "MAKEUP", accessChannel: null, noticeHours: LATE_NOTICE },
        expected: { status: "FALTA", credit: "CANCEL" },
      },
      {
        input: { bookingType: "EXPERIMENTAL", accessChannel: null, noticeHours: LATE_NOTICE },
        expected: { status: "CANCELADA", credit: "GENERATE" },
      },
      {
        input: { bookingType: "SINGLE", accessChannel: "WELLHUB", noticeHours: 24 },
        expected: { status: "CANCELADA", credit: "NONE" },
      },
      {
        input: { bookingType: "SINGLE", accessChannel: "WELLHUB", noticeHours: LATE_NOTICE },
        expected: { status: "FALTA", credit: "NONE" },
      },
    ] as const;

    for (const { input, expected } of cases) {
      expect(resolveAbsence(input)).toEqual(expected);
    }
  });

  it("resolves every SINGLE channel as no credit", () => {
    for (const accessChannel of accessChannelEnum.enumValues) {
      expect(
        resolveAbsence({
          bookingType: "SINGLE",
          accessChannel,
          noticeHours: MIN_CREDIT_NOTICE_HOURS,
        }),
      ).toEqual({ status: "CANCELADA", credit: "NONE" });
      expect(
        resolveAbsence({
          bookingType: "SINGLE",
          accessChannel,
          noticeHours: LATE_NOTICE,
        }),
      ).toEqual({ status: "FALTA", credit: "NONE" });
    }
  });

  it("resolves FIXED at 24 hours and 23 hours 59 minutes", () => {
    expect(
      resolveAbsence({
        bookingType: "FIXED",
        accessChannel: null,
        noticeHours: MIN_CREDIT_NOTICE_HOURS,
      }),
    ).toEqual({ status: "CANCELADA", credit: "GENERATE" });
    expect(
      resolveAbsence({
        bookingType: "FIXED",
        accessChannel: null,
        noticeHours: LATE_NOTICE,
      }),
    ).toEqual({ status: "FALTA", credit: "NONE" });
  });

  it("resolves MAKEUP at 24 hours and 23 hours 59 minutes", () => {
    expect(
      resolveAbsence({
        bookingType: "MAKEUP",
        accessChannel: null,
        noticeHours: MIN_CREDIT_NOTICE_HOURS,
      }),
    ).toEqual({ status: "CANCELADA", credit: "RETURN" });
    expect(
      resolveAbsence({
        bookingType: "MAKEUP",
        accessChannel: null,
        noticeHours: LATE_NOTICE,
      }),
    ).toEqual({ status: "FALTA", credit: "CANCEL" });
  });

  it("resolves EXPERIMENTAL as cancelled with a generated credit", () => {
    for (const noticeHours of [MIN_CREDIT_NOTICE_HOURS, LATE_NOTICE]) {
      expect(
        resolveAbsence({
          bookingType: "EXPERIMENTAL",
          accessChannel: null,
          noticeHours,
        }),
      ).toEqual({ status: "CANCELADA", credit: "GENERATE" });
    }
  });

  it("covers every booking type and access channel", () => {
    const expected = {
      FIXED: {
        early: { status: "CANCELADA", credit: "GENERATE" },
        late: { status: "FALTA", credit: "NONE" },
      },
      MAKEUP: {
        early: { status: "CANCELADA", credit: "RETURN" },
        late: { status: "FALTA", credit: "CANCEL" },
      },
      EXPERIMENTAL: {
        early: { status: "CANCELADA", credit: "GENERATE" },
        late: { status: "CANCELADA", credit: "GENERATE" },
      },
      SINGLE: {
        early: { status: "CANCELADA", credit: "NONE" },
        late: { status: "FALTA", credit: "NONE" },
      },
    } as const;

    expect(bookingTypeEnum.enumValues).toEqual(Object.keys(expected));
    expect(accessChannelEnum.enumValues).toEqual([
      "STUDIO",
      "WELLHUB",
      "TOTALPASS",
    ]);

    for (const bookingType of bookingTypeEnum.enumValues) {
      for (const accessChannel of accessChannelEnum.enumValues) {
        for (const [timing, noticeHours] of [
          ["early", MIN_CREDIT_NOTICE_HOURS],
          ["late", LATE_NOTICE],
        ] as const) {
          expect(
            resolveAbsence({ bookingType, accessChannel, noticeHours }),
            `${bookingType}/${accessChannel}/${timing}`,
          ).toEqual(expected[bookingType][timing]);
        }
      }
    }
  });
});
