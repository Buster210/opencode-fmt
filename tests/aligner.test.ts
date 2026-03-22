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
		expect(result[0]).toBe("| H1     | H2  |");
		expect(result[1]).toBe("| ------ | --- |");
		expect(result[2]).toBe("| Single |     |");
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
		expect(result[0]).toBe("|  A  |");
		expect(result[1]).toBe("| :-: |");
		expect(result[2]).toBe("|  x  |");
	});

	test("handles table without separator (defaults left)", () => {
		const input = ["| A | B |", "| a | b |"];
		const result = alignTable(input);
		expect(result[0]).toBe("| A   | B   |");
		expect(result[1]).toBe("| a   | b   |");
	});

	test("handles escaped pipes without splitting columns", () => {
		const input = [
			"| Header 1 | Header 2 |",
			"| --- | --- |",
			"| Value with \\| pipe | Next Col |",
		];
		const result = alignTable(input, true);
		expect(result[2]).toContain("\\|");
		const matches = result[2].match(/(?<!\\)\|/g);
		expect(matches?.length).toBe(3);
	});
});

describe("Concealment Aware Width Calculation", () => {
	test("concealmentAware=true strips bold for width", () => {
		const input = ["| Feature | Status |", "|---|---|", "| **bold** | Done |"];
		const result = alignTable(input, true);
		expect(result[0]).toBe("| Feature | Status |");
		expect(result[1]).toBe("| ------- | ------ |");
		expect(result[2]).toBe("| **bold**    | Done   |");
	});

	test("concealmentAware=true strips italic for width", () => {
		const input = ["| Feature | Status |", "|---|---|", "| *italic* | Done |"];
		const result = alignTable(input, true);
		expect(result[2]).toBe("| *italic*  | Done   |");
	});

	test("concealmentAware=true strips underscore bold for width", () => {
		const input = ["| Feature | Status |", "|---|---|", "| __bold__ | Done |"];
		const result = alignTable(input, true);
		expect(result[2]).toBe("| __bold__    | Done   |");
	});

	test("concealmentAware=true strips underscore italic for width", () => {
		const input = ["| Feature | Status |", "|---|---|", "| _italic_ | Done |"];
		const result = alignTable(input, true);
		expect(result[2]).toBe("| _italic_  | Done   |");
	});

	test("concealmentAware=true strips strikethrough for width", () => {
		const input = [
			"| Feature | Status |",
			"|---|---|",
			"| ~~strike~~ | Done |",
		];
		const result = alignTable(input, true);
		expect(result[2]).toBe("| ~~strike~~  | Done   |");
	});

	test("concealmentAware=false uses raw length", () => {
		const input = ["| Feature | Status |", "|---|---|", "| **bold** | Done |"];
		const result = alignTable(input, false);
		expect(result[1]).toBe("| -------- | ------ |");
		expect(result[2]).toBe("| **bold** | Done   |");
	});

	test("defaults to concealmentAware=true for backwards compatibility", () => {
		const input = ["| A | B |", "|---|---|", "| **x** | y |"];
		const result = alignTable(input);
		expect(result).toEqual(alignTable(input, true));
	});

	test("mixed markdown in cells", () => {
		const input = ["| Col1 | Col2 |", "|---|--- |", "| **bold** | *italic* |"];
		const result = alignTable(input, true);
		expect(result[2]).toBe("| **bold** | *italic* |");
	});

	test("concealmentAware=true should strip links for width", () => {
		const input = [
			"| Page | Link |",
			"|---|---|",
			"| Home | [Google](https://google.com) |",
		];
		const result = alignTable(input, true);
		expect(result[0]).toBe("| Page | Link   |");
		expect(result[1]).toBe("| ---- | ------ |");
		expect(result[2]).toBe("| Home | [Google](https://google.com) |");
	});

	test("concealmentAware=true should strip escaped characters", () => {
		const input = ["| A | B |", "|---|---|", "| \\* | \\*\\* |"];
		const result = alignTable(input, true);
		expect(result[2]).toBe("| \\*   | \\*\\*  |");
	});
});

describe("Diff Stability", () => {
	const cfg = {
		stripEmojis: false,
		alignTables: true,
		logging: false,
		concealmentAware: true,
	};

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
