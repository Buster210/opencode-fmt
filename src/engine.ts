import type { PluginConfig } from "./config";
import { alignTable } from "./table-aligner";
import { sanitizeEmojis } from "./emoji-sanitizer";

export function runPipeline(text: string, config: PluginConfig): string {
  if (!text) return text;

  const lines = text.split("\n");
  const resultLines: string[] = [];

  let isInTable = false;
  let tableBuffer: string[] = [];

  const flushTable = () => {
    if (tableBuffer.length > 0) {
      const aligned = alignTable(tableBuffer);
      resultLines.push(...aligned);
      tableBuffer = [];
    }
  };

  for (const line of lines) {
    let processedLine = line;

    if (config.stripEmojis) {
      processedLine = sanitizeEmojis(processedLine);
    }

    const isTableRow = processedLine.includes("|");

    if (isTableRow) {
      isInTable = true;
      tableBuffer.push(processedLine);
    } else {
      if (isInTable) {
        flushTable();
        isInTable = false;
      }
      resultLines.push(processedLine);
    }
  }

  flushTable();

  const result = resultLines.join("\n");

  if (text.trim().length > 0 && result.trim().length === 0) {
    return "[Only emojis received and redacted by opencode-fmt]";
  }

  return result;
}
