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
import path from "node:path";
import { DEFAULT_CONFIG, loadConfig } from "../src/config";

describe("Config Loader", () => {
	const dir = "/fake/dir";
	const _configPath = path.join(dir, "config.json");

	beforeEach(() => {
		spyOn(fs, "existsSync");
		spyOn(fs, "readFileSync");
	});

	afterEach(() => {
		mock.restore();
	});

	test("throws error if config.json is missing", () => {
		spyOn(fs, "existsSync").mockReturnValue(false);
		expect(() => loadConfig(dir)).toThrow(
			/Configuration file "config.json" is missing/,
		);
	});

	test("throws error if config.json is invalid JSON", () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue("{ bad json ]");
		expect(() => loadConfig(dir)).toThrow(/Failed to parse config.json/);
	});

	test("loads config and merges with defaults", () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({ logging: true }),
		);

		const config = loadConfig(dir);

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

		expect(() => loadConfig(dir)).toThrow(/Nested object at "nested"/);
	});

	test("allows arrays in config (e.g. for future list features)", () => {
		spyOn(fs, "existsSync").mockReturnValue(true);
		spyOn(fs, "readFileSync").mockReturnValue(
			JSON.stringify({
				stripEmojis: true,
				ignoredPaths: ["node_modules"],
			}),
		);

		const config = loadConfig(dir) as Record<string, unknown>;
		expect(config.ignoredPaths).toEqual(["node_modules"]);
	});
});
