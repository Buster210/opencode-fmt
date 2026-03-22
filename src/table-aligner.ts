type Alignment = "default" | "left" | "center" | "right";
function parseAlignment(cell: string): Alignment {
	const trimmed = cell.trim();
	const leftColon = trimmed.startsWith(":");
	const rightColon = trimmed.endsWith(":");
	if (leftColon && rightColon) return "center";
	if (rightColon) return "right";
	if (leftColon) return "left";
	return "default";
}
function formatSeparator(width: number, align: Alignment): string {
	const w = Math.max(3, width);
	if (align === "center") return `:${"-".repeat(w - 2)}:`;
	if (align === "right") return `${"-".repeat(w - 1)}:`;
	if (align === "left") return `:${"-".repeat(w - 1)}`;
	return "-".repeat(w);
}
function padCell(
	cell: string,
	width: number,
	align: Alignment,
	concealmentAware: boolean,
): string {
	const currentWidth = concealmentAware ? getVisualWidth(cell) : cell.length;
	const padding = Math.max(0, width - currentWidth);
	if (align === "center") {
		const leftPad = Math.floor(padding / 2);
		const rightPad = padding - leftPad;
		return " ".repeat(leftPad) + cell + " ".repeat(rightPad);
	}
	if (align === "right") {
		return " ".repeat(padding) + cell;
	}
	return cell + " ".repeat(padding);
}
function getVisualWidth(text: string): number {
	let processed = text.replace(/\[((?:[^[\]]+|\[[^\]]*\])*)\]\([^)]+\)/g, "$1");
	processed = processed
		.replace(/\\(.)/g, "$1")
		.replace(/\*\*(.+?)\*\*/g, "$1")
		.replace(/\*(.+?)\*/g, "$1")
		.replace(/__(.+?)__/g, "$1")
		.replace(/_(.+?)_/g, "$1")
		.replace(/~~(.+?)~~/g, "$1")
		.replace(/`([^`]+)`/g, "$1");
	return processed.length;
}
export function alignTableWithConfig(
	rows: string[],
	concealmentAware: boolean,
): string[] {
	const rowCount = rows.length;
	if (rowCount === 0) return rows;
	const tableData = new Array(rowCount);
	const colWidths: number[] = [];
	const colAlignments: Alignment[] = [];
	for (let i = 0; i < rowCount; i++) {
		const row = rows[i];
		let trimmedRow = row.trim();
		if (trimmedRow.startsWith("|")) trimmedRow = trimmedRow.slice(1);
		if (trimmedRow.endsWith("|")) trimmedRow = trimmedRow.slice(0, -1);
		const cells = trimmedRow
			.split(/(?<!\\)\|/)
			.map((c) => c.trim())
			.filter((c, index, array) => {
				if (index === 0 && c === "") return false;
				if (index === array.length - 1 && c === "") return false;
				return true;
			});
		const isSeparator =
			cells.length > 0 && cells.every((c) => /^\s*:?-+:?\s*$/.test(c));
		tableData[i] = { cells, isSeparator };
		if (isSeparator) {
			for (let j = 0; j < cells.length; j++) {
				colAlignments[j] = parseAlignment(cells[j]);
			}
		} else {
			for (let j = 0; j < cells.length; j++) {
				const cellLength = concealmentAware
					? getVisualWidth(cells[j])
					: cells[j].length;
				if (colWidths[j] === undefined || cellLength > colWidths[j]) {
					colWidths[j] = cellLength;
				}
			}
		}
	}
	const colCount = colWidths.length;
	for (let i = 0; i < colCount; i++) {
		colWidths[i] = Math.max(3, colWidths[i] || 0);
	}
	return tableData.map((row) => {
		const paddedCells = new Array(colCount);
		for (let i = 0; i < colCount; i++) {
			const cell = row.cells[i] || "";
			const width = colWidths[i];
			const align = colAlignments[i] || "default";
			if (row.isSeparator) {
				paddedCells[i] = formatSeparator(width, align);
			} else {
				paddedCells[i] = padCell(cell, width, align, concealmentAware);
			}
		}
		return `| ${paddedCells.join(" | ")} |`;
	});
}
export function alignTable(
	rows: string[],
	concealmentAware: boolean = true,
): string[] {
	return alignTableWithConfig(rows, concealmentAware);
}
