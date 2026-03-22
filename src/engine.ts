import type { PluginConfig } from "./config";
import { sanitizeEmojis } from "./emoji-sanitizer";
import { alignTable } from "./table-aligner";
export function runPipeline(text: string, config: PluginConfig): string {
	if (!text) return text;
	const lines = text.split(/\r?\n/);
	const isCRLF = text.includes("\r\n");
	const resultLines: string[] = [];
	let isInTable = false;
	let tableBuffer: string[] = [];
	let hasSeparator = false;
	const flushTable = () => {
		if (tableBuffer.length > 0) {
			const output =
				config.alignTables && hasSeparator
					? alignTable(tableBuffer, config.concealmentAware)
					: tableBuffer;
			resultLines.push(...output);
			tableBuffer = [];
			hasSeparator = false;
		}
	};
	for (const line of lines) {
		let processedLine = line;
		if (config.stripEmojis) {
			processedLine = sanitizeEmojis(processedLine);
		}
		const trimmedLine = processedLine.trim();
		const isTableRow = trimmedLine.startsWith("|");
		if (isTableRow) {
			isInTable = true;
			tableBuffer.push(processedLine);
			const content = trimmedLine.slice(1, -1);
			if (
				content.length > 0 &&
				/^[|\s:.-]+$/.test(content) &&
				content.includes("-")
			) {
				const cells = content.split("|");
				if (cells.every((c) => /^\s*:?-+:?\s*$/.test(c))) {
					hasSeparator = true;
				}
			}
		} else {
			if (isInTable) {
				flushTable();
				isInTable = false;
			}
			resultLines.push(processedLine);
		}
	}
	flushTable();
	const lineEnding = isCRLF ? "\r\n" : "\n";
	const result = resultLines.join(lineEnding);
	if (text.trim().length > 0 && result.trim().length === 0) {
		return "[Only emojis received and redacted by opencode-fmt]";
	}
	return result;
}
