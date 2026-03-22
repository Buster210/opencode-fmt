import type { PluginConfig } from "./config";

const EMOJI_REGEX = /\p{Emoji_Presentation}|\p{Extended_Pictographic}|\u200d|\ufe0f|\u20e3|\u20e0|\p{RI}/gu;

export function runPipeline(text: string, config: PluginConfig): string {
  if (!text) return text;

  const lines = text.split("\n");
  const resultLines: string[] = [];

  for (const line of lines) {
    let processedLine = line;

    if (config.stripEmojis) {
      processedLine = processedLine.replace(EMOJI_REGEX, "");
    }

    resultLines.push(processedLine);
  }

  const result = resultLines.join("\n");

  if (text.trim().length > 0 && result.trim().length === 0) {
    return "[Only emojis received and redacted by opencode-fmt]";
  }

  return result;
}
