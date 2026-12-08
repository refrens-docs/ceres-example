// Ported from the ceres repo so the copy of the date helpers that lives here keeps its own
// guard. The line-item block of the original is left out: ceres-example has no
// `src/main/lineItemCells`.
import dateFormats from "../src/widgets/shared/dateFormats.json";
import {
  currentBusinessDateFormat,
  renderBusinessDate,
  resolveBusinessDateFormat,
} from "../src/widgets/shared/businessDateFormat";

type Helper = (...args: any[]) => string;

const loadHelpers = (businessFormat?: string): Record<string, Helper> => {
  const helpers: Record<string, Helper> = {};
  (global as any).window = {
    Handlebars: {
      registerHelper: (n: string, f: Helper) => {
        helpers[n] = f;
      },
    },
    ceresBusinessDateFormat: businessFormat,
  };
  jest.isolateModules(() => {
    // eslint-disable-next-line global-require
    require("../src/widgets/date-time/index");
  });
  return helpers;
};

afterEach(() => {
  delete (global as any).window;
});

describe("renderBusinessDate", () => {
  it("prints every fence format as its own example", () => {
    const date = new Date(Date.UTC(2026, 11, 31, 12));
    expect(dateFormats).toHaveLength(15);
    dateFormats.forEach((f) => {
      expect(renderBusinessDate(date, f.moment, "UTC")).toBe(f.example);
    });
  });

  it("a 1 January date keeps the padding each format promises", () => {
    const jan = new Date(Date.UTC(2026, 0, 1, 12));
    const padded: Record<string, string> = {
      DD_MM_YYYY_DOT: "01.01.2026",
      MM_DD_YYYY_SLASH: "01/01/2026",
      YYYY_MM_DD_DASH: "2026-01-01",
      DD_MM_YYYY_SPACE: "01 01 2026",
      MMM_DD_YYYY: "Jan 01, 2026",
      MMM_DD_YY: "Jan 01, 26",
      DD_MMM_YYYY: "01 Jan 2026",
    };
    Object.entries(padded).forEach(([key, expected]) => {
      const f = dateFormats.find((d) => d.key === key)!;
      expect(renderBusinessDate(jan, f.moment, "UTC")).toBe(expected);
    });
  });

  it("renders the month-name tokens from a name, not from a number", () => {
    const date = new Date(Date.UTC(2026, 11, 31, 12));
    expect(renderBusinessDate(date, "MMM DD, YYYY", "UTC")).toBe(
      "Dec 31, 2026"
    );
    expect(renderBusinessDate(date, "MMM DD, YY", "UTC")).toBe("Dec 31, 26");
  });

  it("resolves a key to its moment spelling, and an unknown key to nothing", () => {
    expect(resolveBusinessDateFormat("DD_MM_YYYY_DOT")).toBe("DD.MM.YYYY");
    expect(resolveBusinessDateFormat("NOPE")).toBeUndefined();
    expect(resolveBusinessDateFormat(undefined)).toBeUndefined();
  });

  it("reads the format per call, and is undefined with no window", () => {
    expect(currentBusinessDateFormat()).toBeUndefined();
    (global as any).window = { ceresBusinessDateFormat: "DD.MM.YYYY" };
    expect(currentBusinessDateFormat()).toBe("DD.MM.YYYY");
    (global as any).window.ceresBusinessDateFormat = "YYYY-MM-DD";
    expect(currentBusinessDateFormat()).toBe("YYYY-MM-DD");
  });
});

describe("ceres date helpers", () => {
  const lateIst = "2026-12-31T18:00:00.000Z"; // 23:30 on 31 Dec in IST

  it("every helper that prints a year follows the business format", () => {
    const h = loadHelpers("DD.MM.YYYY");
    expect(h.formatDate("2026-12-31T12:00:00Z")).toBe("31.12.2026");
    expect(h.formatDateWithOffset(lateIst, "+05:30")).toBe("31.12.2026");
    expect(h.formatShortDateWithOffset(lateIst, "+05:30")).toBe("31.12.2026");
    expect(h.formatFullDate("2026-12-31T12:00:00Z")).toBe("31.12.2026");
    expect(h.formatFullDateWithOffset(lateIst, "+05:30")).toBe("31.12.2026");
    expect(h.formateShortDateWithOffset(lateIst, "+05:30")).toBe("31.12.2026");
    expect(h.formateDateWithOffset(lateIst, "+05:30")).toBe("31.12.2026");
    expect(h.formatDateInTimeZone(lateIst, "Asia/Kolkata", "SHORT")).toBe(
      "31.12.2026"
    );
    expect(h.formatDateAddDays("2026-12-30T12:00:00Z", 1, "+00:00")).toBe(
      "31.12.2026"
    );
    expect(h.formatDateTime("2026-12-31T12:00:00Z")).toContain("31.12.2026 | ");
  });

  it("the yearless helpers and the month style are left alone", () => {
    const h = loadHelpers("DD.MM.YYYY");
    expect(h.formatHalfDate("2026-12-31T12:00:00Z")).toBe("Dec 31");
    expect(h.formatShortDateTime("2026-12-31T12:00:00Z")).toMatch(/^Dec 31, /);
    expect(h.formatDateInTimeZone("2026-12-31T12:00:00Z", "UTC", "MONTH")).toBe(
      "December 2026"
    );
  });

  it("with no format chosen every helper prints what it always did", () => {
    const h = loadHelpers(undefined);
    expect(h.formatDate("2026-12-01T12:00:00Z")).toBe("Dec 01, 2026");
    expect(h.formatFullDate("2026-12-01T12:00:00Z")).toBe("December 01, 2026");
    expect(h.formatShortDateWithOffset("2026-12-01T12:00:00Z", "+00:00")).toBe(
      "Dec 01, 2026"
    );
  });
});
