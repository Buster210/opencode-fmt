export function alignTable(rows: string[]): string[] {
  const rowCount = rows.length;
  if (rowCount === 0) return rows;

  const tableData = new Array(rowCount);
  const colWidths: number[] = [];

  for (let i = 0; i < rowCount; i++) {
    const row = rows[i];
    let trimmedRow = row.trim();
    if (trimmedRow.startsWith("|")) trimmedRow = trimmedRow.slice(1);
    if (trimmedRow.endsWith("|")) trimmedRow = trimmedRow.slice(0, -1);

    const cells = trimmedRow.split("|").map((c) => c.trim());
    const isSeparator = row.includes("---");
    
    tableData[i] = { cells, isSeparator };

    if (!isSeparator) {
      for (let j = 0; j < cells.length; j++) {
        const cellLength = cells[j].length;
        if (colWidths[j] === undefined || cellLength > colWidths[j]) {
          colWidths[j] = cellLength;
        }
      }
    }
  }

  const colCount = colWidths.length;

  return tableData.map((row) => {
    const paddedCells = new Array(colCount);
    for (let i = 0; i < colCount; i++) {
      const cell = row.cells[i] || "";
      const width = colWidths[i] || 0;
      if (row.isSeparator) {
        paddedCells[i] = "-".repeat(Math.max(width, 3));
      } else {
        paddedCells[i] = cell.padEnd(width, " ");
      }
    }
    return `| ${paddedCells.join(" | ")} |`;
  });
}

