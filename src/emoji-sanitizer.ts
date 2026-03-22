export const EMOJI_REGEX = /\p{Emoji_Presentation}|\p{Extended_Pictographic}|\u200d|\ufe0f|\u20e3|\u20e0|\p{RI}/gu;

export function sanitizeEmojis(text: string): string {
  if (!text) return text;
  return text.replace(EMOJI_REGEX, "");
}
