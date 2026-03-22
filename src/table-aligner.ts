export function alignTable(rows: string[]): string[] {
  if (rows.length === 0) return rows;

  const tableData = rows.map((row) => {
    let trimmedRow = row.trim();
    if (trimmedRow.startsWith("|")) trimmedRow = trimmedRow.slice(1);
    if (trimmedRow.endsWith("|")) trimmedRow = trimmedRow.slice(0, -1);

    const cells = trimmedRow.split("|").map((c) => c.trim());
    const isSeparator = rows[rows.indexOf(row)].includes("---");
    return { cells, isSeparator };
  });

  const maxCols = Math.max(...tableData.map((r) => r.cells.length));
  const colWidths = new Array(maxCols).fill(0);

  for (const row of tableData) {
    if (row.isSeparator) continue;
    for (let i = 0; i < row.cells.length; i++) {
      colWidths[i] = Math.max(colWidths[i], row.cells[i].length);
    }
  }

  return tableData.map((row) => {
    const paddedCells = colWidths.map((width, i) => {
      const cell = row.cells[i] || "";
      if (row.isSeparator) {
        return "-".repeat(Math.max(width, 3));
      }
      return cell.padEnd(width, " ");
    });

    return `| ${paddedCells.join(" | ")} |`;
  });
}
