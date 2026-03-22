import { describe, test, expect, spyOn, beforeEach, afterEach, mock } from "bun:test";
import fs from "node:fs";
import fsp from "node:fs/promises";
import { OpenCodeFmt } from "../src/index";
import { DEFAULT_CONFIG } from "../src/config";

describe("Plugin Entry (index.ts)", () => {
  const mockInput = {
    directory: "/fake/dir",
    client: {} as any,
    project: {} as any,
    worktree: "",
    serverUrl: new URL("http://localhost"),
    $: {} as any
  };

  beforeEach(() => {
    spyOn(fsp, "appendFile").mockResolvedValue(undefined as any);
    spyOn(fs, "existsSync");
    spyOn(fs, "readFileSync");
  });

  afterEach(() => {
    mock.restore();
  });

  test("initializes successfully with a valid config", async () => {
    spyOn(fs, "existsSync").mockReturnValue(true);
    spyOn(fs, "readFileSync").mockReturnValue(JSON.stringify(DEFAULT_CONFIG));

    const hooks = await OpenCodeFmt(mockInput);
    
    expect(hooks).toBeDefined();
    expect(typeof hooks["experimental.text.complete"]).toBe("function");
    expect(fsp.appendFile).toHaveBeenCalledWith(
      expect.stringContaining("opencode-fmt.log"),
      expect.stringContaining("Plugin Started")
    );
  });

  test("throws error when initializing with missing config", async () => {
    spyOn(fs, "existsSync").mockReturnValue(false);

    await expect(OpenCodeFmt(mockInput)).rejects.toThrow(/Configuration file "config.json" is missing/);
    
    expect(fsp.appendFile).toHaveBeenCalledWith(
      expect.stringContaining("opencode-fmt.log"),
      expect.stringContaining("FATAL STARTUP ERROR")
    );
  });

  test("hook processes text and strips emojis", async () => {
    spyOn(fs, "existsSync").mockReturnValue(true);
    spyOn(fs, "readFileSync").mockReturnValue(JSON.stringify({ stripEmojis: true }));

    const hooks = await OpenCodeFmt(mockInput);
    const textHook = hooks["experimental.text.complete"] as Function;

    const hookOutput = { text: "Hello 🚀 World" };
    
    await textHook({}, hookOutput);

    expect(hookOutput.text).toBe("Hello  World");
    expect(fsp.appendFile).toHaveBeenCalledWith(
      expect.stringContaining("opencode-fmt.log"),
      expect.stringContaining("Raw: \"Hello 🚀 World\" | Cleaned: \"Hello  World\"")
    );
  });

  test("hook processes clean text without emitting 'Cleaned' log", async () => {
    spyOn(fs, "existsSync").mockReturnValue(true);
    spyOn(fs, "readFileSync").mockReturnValue(JSON.stringify({ stripEmojis: true }));

    const hooks = await OpenCodeFmt(mockInput);
    const textHook = hooks["experimental.text.complete"] as Function;

    const hookOutput = { text: "No emojis here" };
    
    await textHook({}, hookOutput);

    expect(hookOutput.text).toBe("No emojis here");
    expect(fsp.appendFile).toHaveBeenCalledWith(
      expect.stringContaining("opencode-fmt.log"),
      expect.stringContaining("Response: \"No emojis here\"")
    );
  });

  test("hook logs performance metrics when logMetrics is true", async () => {
    spyOn(fs, "existsSync").mockReturnValue(true);
    spyOn(fs, "readFileSync").mockReturnValue(JSON.stringify({ logMetrics: true }));
    const consoleSpy = spyOn(console, "log").mockImplementation(() => {});

    const hooks = await OpenCodeFmt(mockInput);
    const textHook = hooks["experimental.text.complete"] as Function;
    
    await textHook({}, { text: "Hello" });

    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining("[opencode-fmt] Processed in"));
  });
});

