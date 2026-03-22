import type { Plugin, Hooks } from "@opencode-ai/plugin";
import fs from "node:fs";
import path from "node:path";
import { loadConfig, type PluginConfig } from "./config";
import { runPipeline } from "./engine";
import { measureExecution } from "./metrics";

export const OpenCodeFmt: Plugin = async (input) => {
  const logPath = path.join(input.directory, "opencode-fmt.log");

  let config: PluginConfig;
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
    "experimental.text.complete": async (_hookInput, hookOutput) => {
      const rawText = hookOutput.text || "";
      
      const { result: processedText, duration } = measureExecution(
        () => runPipeline(rawText, config),
        "opencode-fmt"
      );

      if (config?.logMetrics) {
        console.log(`[opencode-fmt] Processed in ${duration}ms`);
      }

      hookOutput.text = processedText;

      try {
        const timestamp = new Date().toLocaleString();
        let logMsg = "";

        if (rawText === processedText) {
          logMsg = `[opencode-fmt] ${timestamp} | Hook triggered | Response: ${JSON.stringify(rawText)}\n`;
        } else {
          logMsg = `[opencode-fmt] ${timestamp} | Hook triggered | Raw: ${JSON.stringify(rawText)} | Cleaned: ${JSON.stringify(processedText)}\n`;
        }

        fs.appendFileSync(logPath, logMsg);
      } catch (_) {}
    }
  } as Hooks;
};

export default OpenCodeFmt;
