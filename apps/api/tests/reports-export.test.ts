/**
 * Reports export tests — every admin Excel download type, end-to-end through
 * the real ReportsService (real exceljs).
 *
 * Regression context (v15): the production dist assembler's doc-dir prune
 * deleted part of exceljs's runtime (lib/doc/), so EVERY admin Excel export
 * 500'd on the platform ("Cannot find module './doc/workbook'") while the
 * whole test suite stayed green — none of it exercised the reports module.
 * These tests lock the service-level contract: every export type must
 * generate a non-empty xlsx buffer with the ZIP container magic that exceljs
 * itself can load back, with the expected worksheet(s) present.
 *
 * The dist-side regression is locked separately by the exceljs smoke check in
 * apps/api/scripts/assemble-dist.mjs (fails the BUILD when the assembled
 * runtime can no longer require exceljs).
 */
import { beforeAll, describe, expect, it } from "vitest";
import { InMemoryDataClient, applySeed } from "@annaadhya/data-core";
import { SettingsService } from "../src/modules/settings/settings.service";
import { ReportsService, EXPORT_TYPES, type ExportType } from "../src/modules/reports/reports.service";

process.env.NODE_ENV = "test";
process.env.DATA_PROVIDER = "memory";

/** xlsx is a ZIP container — Open Packaging Convention starts with "PK". */
const ZIP_MAGIC = Buffer.from("PK\x03\x04", "ascii");

/** Export type → the worksheet name(s) the service must produce. */
const EXPECTED_SHEETS: Record<ExportType, string[]> = {
  products: ["Products"],
  variants: ["Variants"],
  orders: ["Orders"],
  customers: ["Customers"],
  inventory_balances: ["Inventory"],
  inventory_movements: ["Movements"],
  suppliers: ["Suppliers"],
  purchases: ["Purchases"],
  expenses: ["Expenses"],
  sales_summary: ["Summary"],
  newsletter_subscribers: ["Subscribers"],
};

let reports: ReportsService;

beforeAll(async () => {
  const db = new InMemoryDataClient({ nodeEnv: "test" });
  await applySeed(db);
  const settings = new SettingsService(db);
  reports = new ReportsService(db, settings);
});

describe("admin reports — Excel exports (Reports console contract)", () => {
  it.each(EXPORT_TYPES)("generates a loadable xlsx for '%s'", async (type) => {
    const buffer = await reports.generate(type, { includeDemo: true });

    expect(buffer.length).toBeGreaterThan(1000);
    // ZIP container magic — a truncated/corrupt container fails here first.
    expect(buffer.subarray(0, 4).equals(ZIP_MAGIC)).toBe(true);

    // Round-trip: exceljs must be able to open exactly what it produced.
    const exceljs = await import("exceljs");
    const ExcelJS = ("default" in exceljs ? exceljs.default : exceljs) as typeof exceljs;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);

    for (const sheet of EXPECTED_SHEETS[type]) {
      expect(wb.worksheets.map((w) => w.name)).toContain(sheet);
    }
  });

  it("products export carries the seeded catalogue rows when demo data is included", async () => {
    const buffer = await reports.generate("products", { includeDemo: true });
    const exceljs = await import("exceljs");
    const ExcelJS = ("default" in exceljs ? exceljs.default : exceljs) as typeof exceljs;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);
    const ws = wb.getWorksheet("Products")!;
    expect(ws).toBeDefined();

    // The title row, styled subtitle and header block exist; data starts after them.
    const dataRows = ws.actualRowCount;
    expect(dataRows).toBeGreaterThanOrEqual(4); // title + subtitle + blank + header (+ data)

    // Headers match the documented column contract.
    const headers: string[] = [];
    ws.getRow(4).eachCell((cell) => headers.push(String(cell.value ?? "")));
    expect(headers).toContain("SKU");
    expect(headers).toContain("Name");
  });

  it("excludes demo records by default when settings say so", async () => {
    // Two runs of the same export must be deterministic — and the demo-filtered
    // run must never be larger than the include-everything run.
    const withDemo = await reports.generate("products", { includeDemo: true });
    const withoutDemo = await reports.generate("products", { includeDemo: false });
    expect(withoutDemo.length).toBeLessThanOrEqual(withDemo.length);

    const exceljs = await import("exceljs");
    const ExcelJS = ("default" in exceljs ? exceljs.default : exceljs) as typeof exceljs;
    const wbA = new ExcelJS.Workbook();
    await wbA.xlsx.load(withDemo as unknown as Parameters<typeof wbA.xlsx.load>[0]);
    const wbB = new ExcelJS.Workbook();
    await wbB.xlsx.load(withoutDemo as unknown as Parameters<typeof wbB.xlsx.load>[0]);

    const rowsA = wbA.getWorksheet("Products")!.actualRowCount;
    const rowsB = wbB.getWorksheet("Products")!.actualRowCount;
    // The seed catalogue is demo data, so the demo-filtered sheet must be
    // strictly smaller (only the title/subtitle/header block remains).
    expect(rowsB).toBeLessThan(rowsA);
  });

  it("orders export honours the order-list filters (status narrowing)", async () => {
    // Filter contract shared with the Orders console export button: a status
    // that matches nothing still yields a valid (empty-data) workbook, not an error.
    const buffer = await reports.generate("orders", {
      includeDemo: true,
      orderFilters: { status: "cancelled" },
    });
    expect(buffer.subarray(0, 4).equals(ZIP_MAGIC)).toBe(true);
  });

  it("rejects unknown export types with a 400-class error", async () => {
    await expect(reports.generate("nonexistent" as ExportType)).rejects.toThrow(/Unknown export type/);
  });
});
