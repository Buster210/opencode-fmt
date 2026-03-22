import {
	afterEach,
	beforeEach,
	describe,
	expect,
	mock,
	spyOn,
	test,
} from "bun:test";
import fs from "node:fs";
import fsp from "node:fs/promises";
import { DEFAULT_CONFIG } from "../src/config";
import { OpenCodeFmt, type PluginInput } from "../src/index";

describe("Plugin Entry (index.ts)", () => {
	const mockInput = {
		directory: "/fake/dir",
		client: {} as unknown,
		project: {} as unknown,
		worktree: "",
		serverUrl: new URL("http://localhost"),
		$: {} as unknown,
	};

	type TextCompleteHook = (
		arg0: unknown,
		arg1: { text: string },
	) => Promise<void> | void;

	beforeEach(() => {
		spyOn(fsp, "appendFile").mockResolvedValue(undefined as undefined);
		spyOn(fs, "mkdirSync").mockImplementation(() => undefined);
		spyOn(fs, "writeFileSync").mockImplementation(() => undefined);
		spyOn(fs, "existsSync");
		spyOn(fs, "readFileSync");
	});

	afterEach(() => {
		mock.restore();
	});

	test("initializes successfully with a valid config", async () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({ ...DEFAULT_CONFIG, logging: true }),
		);

		const hooks = await OpenCodeFmt(mockInput as PluginInput);

		expect(hooks).toBeDefined();
		expect(typeof hooks["experimental.text.complete"]).toBe("function");
		expect(fsp.appendFile).toHaveBeenCalledWith(
			expect.stringContaining("opencode-fmt.log"),
			expect.stringContaining("Plugin Started"),
		);
	});

	test("initializes with default config when config.json is missing", async () => {
		spyOn(fs, "existsSync").mockReturnValue(false);

		const hooks = await OpenCodeFmt(mockInput as PluginInput);

		expect(hooks).toBeDefined();
		expect(fs.writeFileSync).toHaveBeenCalledWith(
			expect.stringContaining("config.json"),
			expect.stringContaining("stripEmojis"),
			"utf-8",
		);
		expect(fsp.appendFile).not.toHaveBeenCalledWith(
			expect.anything(),
			expect.stringContaining("FATAL STARTUP ERROR"),
		);
	});

	test("hook processes text and strips emojis", async () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({ stripEmojis: true, logging: true }),
		);

		const hooks = await OpenCodeFmt(mockInput as PluginInput);
		const textHook = hooks["experimental.text.complete"] as TextCompleteHook;

		const hookOutput = { text: "Hello 🚀 World" };

		await textHook({}, hookOutput);

		expect(hookOutput.text).toBe("Hello  World");
		expect(fsp.appendFile).toHaveBeenCalledWith(
			expect.stringContaining("opencode-fmt.log"),
			expect.stringContaining("| Duration: "),
		);
		expect(fsp.appendFile).toHaveBeenCalledWith(
			expect.stringContaining("opencode-fmt.log"),
			expect.stringContaining(
				'Raw: "Hello 🚀 World" | Cleaned: "Hello  World"',
			),
		);
	});

	test("hook processes clean text without emitting 'Cleaned' log", async () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({ stripEmojis: true, logging: true }),
		);

		const hooks = await OpenCodeFmt(mockInput as PluginInput);
		const textHook = hooks["experimental.text.complete"] as TextCompleteHook;

		const hookOutput = { text: "No emojis here" };

		await textHook({}, hookOutput);

		expect(hookOutput.text).toBe("No emojis here");
		expect(fsp.appendFile).toHaveBeenCalledWith(
			expect.stringContaining("opencode-fmt.log"),
			expect.stringContaining('Response: "No emojis here"'),
		);
	});

	test("does not log anything when logging is false", async () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({ logging: false }),
		);

		const hooks = await OpenCodeFmt(mockInput as PluginInput);
		const appendSpy = fsp.appendFile as { mockClear: () => void };
		appendSpy.mockClear();

		const textHook = hooks["experimental.text.complete"] as TextCompleteHook;
		await textHook({}, { text: "Hello" });

		expect(fsp.appendFile).not.toHaveBeenCalled();
	});

	test("hook logs performance metrics when logging is true", async () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({ logging: true }),
		);

		const hooks = await OpenCodeFmt(mockInput as PluginInput);
		const textHook = hooks["experimental.text.complete"] as TextCompleteHook;

		await textHook({}, { text: "Hello" });

		expect(fsp.appendFile).toHaveBeenCalledWith(
			expect.stringContaining("opencode-fmt.log"),
			expect.stringContaining("Duration:"),
		);
	});

	test("handles error during appendFile gracefully", async () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({ logging: true }),
		);
		(
			fsp.appendFile as { mockRejectedValueOnce: (err: Error) => void }
		).mockRejectedValueOnce(new Error("Disk Full"));

		const hooks = await OpenCodeFmt(mockInput as PluginInput);
		const textHook = hooks["experimental.text.complete"] as TextCompleteHook;

		const hookOutput = { text: "Hello" };
		await textHook({}, hookOutput);

		expect(hookOutput.text).toBe("Hello");
	});

	test("trigger FATAL STARTUP ERROR path in OpenCodeFmt", async () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockImplementation(() => {
			throw new Error("Critical FS Error");
		});

		await expect(OpenCodeFmt(mockInput as PluginInput)).rejects.toThrow(
			/\[opencode-fmt\] Failed to parse config\.json: Critical FS Error/,
		);

		expect(fsp.appendFile).toHaveBeenCalledWith(
			expect.stringContaining("opencode-fmt.log"),
			expect.stringContaining(
				"FATAL STARTUP ERROR: [opencode-fmt] Failed to parse config.json: Critical FS Error",
			),
		);
	});
});
