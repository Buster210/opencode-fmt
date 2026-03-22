import type { Plugin, Hooks } from "@opencode-ai/plugin";
import fs from "node:fs";
import path from "node:path";

export const OpenCodeFmt: Plugin = async (input) => {
  const logPath = path.join(input.directory, "opencode-fmt.log");

  return {
    "experimental.text.complete": async (_input, output) => {
      const timestamp = new Date().toLocaleString();
      const logMsg = `[opencode-fmt] ${timestamp} | Hook triggered | Response: ${output.text}\n`;

      fs.appendFileSync(logPath, logMsg);

      return;
    }
  } as Hooks;
};

export default OpenCodeFmt;
