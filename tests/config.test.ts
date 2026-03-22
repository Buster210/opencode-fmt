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
import { DEFAULT_CONFIG, loadConfig } from "../src/config";

describe("Config Loader", () => {
	beforeEach(() => {
		spyOn(fs, "mkdirSync").mockImplementation(() => undefined);
		spyOn(fs, "existsSync");
		spyOn(fs, "readFileSync");
		spyOn(fs, "writeFileSync").mockImplementation(() => undefined);
	});

	afterEach(() => {
		mock.restore();
	});

	test("creates config.json with defaults when file is missing and returns DEFAULT_CONFIG", () => {
		spyOn(fs, "existsSync").mockReturnValue(false);

		const config = loadConfig();

		expect(fs.writeFileSync).toHaveBeenCalledWith(
			expect.stringContaining("config.json"),
			expect.stringContaining("stripEmojis"),
			"utf-8",
		);
		expect(config).toEqual(DEFAULT_CONFIG);
	});

	test("throws error if config.json is invalid JSON", () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue("{ bad json ]");
		expect(() => loadConfig()).toThrow(/Failed to parse config.json/);
	});

	test("loads config and merges with defaults", () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({ logging: true }),
		);

		const config = loadConfig();

		expect(config.logging).toBe(true);
		expect(config.stripEmojis).toBe(DEFAULT_CONFIG.stripEmojis);
		expect(config.alignTables).toBe(DEFAULT_CONFIG.alignTables);
	});

	test("throws error if config contains nested objects", () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({
				stripEmojis: true,
				nested: { deeply: true },
			}),
		);

		expect(() => loadConfig()).toThrow(/Nested object at "nested"/);
	});

	test("allows arrays in config (e.g. for future list features)", () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({
				stripEmojis: true,
				ignoredPaths: ["node_modules"],
			}),
		);

		const config = loadConfig() as Record<string, unknown>;
		expect(config.ignoredPaths).toEqual(["node_modules"]);
	});
});
