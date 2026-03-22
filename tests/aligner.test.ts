import { describe, expect, test } from "bun:test";
import { runPipeline } from "../src/engine";
import { alignTable } from "../src/table-aligner";

describe("Table Aligner", () => {
	test("aligns basic table", () => {
		const input = ["| Header 1 | H2 |", "|---|---|", "| Val | Long Value |"];
		const expected = [
			"| Header 1 | H2         |",
			"| -------- | ---------- |",
			"| Val      | Long Value |",
		];
		expect(alignTable(input)).toEqual(expected);
	});

	test("handles misaligned input pipes", () => {
		const input = ["|   Key   | Value|", "|---|---|", "|a|b|"];
		const expected = ["| Key | Value |", "| --- | ----- |", "| a   | b     |"];
		expect(alignTable(input)).toEqual(expected);
	});

	test("fills missing columns in short rows", () => {
		const input = ["| H1 | H2 |", "|---|---|", "| Single |"];
		const result = alignTable(input);
		expect(result[0]).toBe("| H1     | H2 |");
		expect(result[1]).toBe("| ------ | --- |");
		expect(result[2]).toBe("| Single |    |");
	});

	test("handles empty input", () => {
		expect(alignTable([])).toEqual([]);
	});

	test("preserves center alignment", () => {
		const input = ["| Item | Amount |", "|:---:|----:|", "| a | long |"];
		const result = alignTable(input);
		expect(result[0]).toBe("| Item | Amount |");
		expect(result[1]).toBe("| :--: | -----: |");
		expect(result[2]).toBe("|  a   |   long |");
	});

	test("preserves right alignment", () => {
		const input = ["| Name | Score |", "|---:|-----:|", "| Alice | 100 |"];
		const result = alignTable(input);
		expect(result[0]).toBe("|  Name | Score |");
		expect(result[1]).toBe("| ----: | ----: |");
		expect(result[2]).toBe("| Alice |   100 |");
	});

	test("preserves mixed alignment", () => {
		const input = [
			"| Left | Center | Right |",
			"| :--- | :---: | ---: |",
			"| l | center | rvalue |",
		];
		const result = alignTable(input);
		expect(result[0]).toBe("| Left | Center |  Right |");
		expect(result[1]).toBe("| :--- | :----: | -----: |");
		expect(result[2]).toBe("| l    | center | rvalue |");
	});

	test("handles single column center", () => {
		const input = ["| A |", "|:--:|", "| x |"];
		const result = alignTable(input);
		expect(result[0]).toBe("| A |");
		expect(result[1]).toBe("| :-: |");
		expect(result[2]).toBe("| x |");
	});

	test("handles table without separator (defaults left)", () => {
		const input = ["| A | B |", "| a | b |"];
		const result = alignTable(input);
		expect(result[0]).toBe("| A | B |");
		expect(result[1]).toBe("| a | b |");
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

		expect(lines[0]).toBe(before);
		expect(lines[lines.length - 1]).toBe(after);

		const rawTableLines = table.split("\n");
		const resultTableLines = lines.slice(1, lines.length - 1);
		expect(resultTableLines).not.toEqual(rawTableLines);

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
