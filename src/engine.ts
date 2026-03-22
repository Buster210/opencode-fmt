import type { PluginConfig } from "./config";

const EMOJI_REGEX = /\p{Emoji_Presentation}|\p{Extended_Pictographic}|\u200d|\ufe0f|\u20e3|\u20e0|\p{RI}/gu;

export function runPipeline(text: string, config: PluginConfig): string {
  if (!text) return text;

  let result = text;

  if (config.stripEmojis) {
    result = result.replace(EMOJI_REGEX, "");
  }

  if (text.trim().length > 0 && result.trim().length === 0) {
    return "[Only emojis received and redacted by opencode-fmt]";
  }

  return result;
}
