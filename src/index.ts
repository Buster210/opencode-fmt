import type { Plugin, Hooks } from "@opencode-ai/plugin";
import fs from "node:fs";
import path from "node:path";
import { loadConfig } from "./config";

export const OpenCodeFmt: Plugin = async (input) => {
  const logPath = path.join(input.directory, "opencode-fmt.log");

  let config;
  try {
    config = loadConfig(input.directory);
    const bootMsg = `[opencode-fmt] ${new Date().toLocaleString()} | Plugin Started | Config: ${JSON.stringify(config)}\n`;
    fs.appendFileSync(logPath, bootMsg);
  } catch (err) {
    const fatalMsg = `[opencode-fmt] ${new Date().toLocaleString()} | FATAL STARTUP ERROR: ${err instanceof Error ? err.message : String(err)}\n`;
    fs.appendFileSync(logPath, fatalMsg);
    throw err;
  }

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
