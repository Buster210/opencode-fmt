import { describe, test, expect } from "bun:test";
import { runPipeline } from "../src/engine";
import { alignTable } from "../src/table-aligner";

describe("Table Aligner", () => {
  test("aligns basic table", () => {
    const input = [
      "| Header 1 | H2 |",
      "|---|---|",
      "| Val | Long Value |"
    ];
    const expected = [
      "| Header 1 | H2         |",
      "| -------- | ---------- |",
      "| Val      | Long Value |"
    ];
    expect(alignTable(input)).toEqual(expected);
  });

  test("handles misaligned input pipes", () => {
    const input = [
      "|   Key   | Value|",
      "|---|---|",
      "|a|b|"
    ];
    const expected = [
      "| Key | Value |",
      "| --- | ----- |",
      "| a   | b     |"
    ];
    expect(alignTable(input)).toEqual(expected);
  });

  test("fills missing columns in short rows", () => {
    const input = [
      "| H1 | H2 |",
      "|---|---|",
      "| Single |"
    ];
    const result = alignTable(input);
    expect(result[0]).toBe("| H1     | H2 |");
    expect(result[1]).toBe("| ------ | --- |");
    expect(result[2]).toBe("| Single |    |");
  });

  test("handles empty input", () => {
    expect(alignTable([])).toEqual([]);
  });
});

describe("Diff Stability", () => {
  const cfg = { stripEmojis: false, alignTables: true, logMetrics: false };

  test("plain text with no tables passes through byte-identical", () => {
    const input = "This is plain text.\nNo tables here.\nJust three lines.";
    expect(runPipeline(input, cfg)).toBe(input);
  });

  test("only table lines change in a mixed document", () => {
    const before = "Intro line — unchanged.";
    const table = "| A | B |\n|---|---|\n| 1 | 2 |";
    const after = "Outro line — unchanged.";
    const input = `${before}\n${table}\n${after}`;

    const result = runPipeline(input, cfg);
    const lines = result.split("\n");

    // Surrounding context must be byte-identical
    expect(lines[0]).toBe(before);
    expect(lines[lines.length - 1]).toBe(after);

    // Table lines must be padded (changed), not equal to raw input
    const rawTableLines = table.split("\n");
    const resultTableLines = lines.slice(1, lines.length - 1);
    expect(resultTableLines).not.toEqual(rawTableLines);

    // But cell content must still be present — just padded
    expect(resultTableLines[0]).toContain("A");
    expect(resultTableLines[0]).toContain("B");
  });

  test("multiple non-table blocks between tables are untouched", () => {
    const header = "# Title";
    const para = "Some paragraph text here.";
    const table = "| X | Y |\n|---|---|\n| a | b |";
    const footer = "Footer text.";
    const input = `${header}\n${para}\n${table}\n${footer}`;

    const result = runPipeline(input, cfg);
    const lines = result.split("\n");

    expect(lines[0]).toBe(header);
    expect(lines[1]).toBe(para);
    expect(lines[lines.length - 1]).toBe(footer);
  });
});
