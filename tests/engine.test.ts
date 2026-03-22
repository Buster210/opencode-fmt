import { describe, expect, test } from "bun:test";
import { runPipeline } from "../src/engine";

const cfg = {
	stripEmojis: true,
	alignTables: true,
	concealmentAware: true,
	logging: false,
};
const cfgOff = {
	stripEmojis: false,
	alignTables: false,
	concealmentAware: false,
	logging: false,
};

describe("Emoji Sanitizer", () => {
	test("strips a single emoji", () => {
		expect(runPipeline("Hello 👋", cfg)).toBe("Hello ");
	});

	test("strips multiple emojis in a single pass", () => {
		expect(runPipeline("🚀 Launch 🎉 Done", cfg)).toBe(" Launch  Done");
	});

	test("leaves plain text untouched", () => {
		expect(runPipeline("No emojis here", cfg)).toBe("No emojis here");
	});

	test("empty string stays empty", () => {
		expect(runPipeline("", cfg)).toBe("");
	});

	test("strips emojis at start and end of string", () => {
		expect(runPipeline("🔥 hot take 🔥", cfg)).toBe(" hot take ");
	});

	test("returns redaction placeholder for emoji-only string", () => {
		expect(runPipeline("😀🎉🚀", cfg)).toBe(
			"[Only emojis received and redacted by opencode-fmt]",
		);
	});

	test("returns redaction placeholder for emoji-only string with spaces", () => {
		expect(runPipeline("  🚀  ", cfg)).toBe(
			"[Only emojis received and redacted by opencode-fmt]",
		);
	});

	test("returns redaction placeholder for emojis with newlines", () => {
		expect(runPipeline("🚀 \n\n 🔥", cfg)).toBe(
			"[Only emojis received and redacted by opencode-fmt]",
		);
	});

	test("does NOT trigger redaction for plain whitespace messages", () => {
		expect(runPipeline("   \n   ", cfg)).toBe("   \n   ");
	});

	test("preserves numbers and punctuation around emojis", () => {
		expect(runPipeline("Step 1: 📋 check", cfg)).toBe("Step 1:  check");
	});

	test("preserves newlines and multiline content", () => {
		expect(runPipeline("Line 1 🌍\nLine 2 🌏", cfg)).toBe("Line 1 \nLine 2 ");
	});

	test("strips skin-tone modifier sequences", () => {
		expect(runPipeline("Hi 👋🏾 there", cfg)).toBe("Hi  there");
	});

	test("strips ZWJ family emoji sequences", () => {
		expect(runPipeline("Family: 👨‍👩‍👧‍👦", cfg)).toBe("Family: ");
	});

	test("strips Unicode flag emojis", () => {
		expect(runPipeline("🇮🇳 India", cfg)).toBe(" India");
	});

	test("strips Keycap sequence emojis like 1️⃣", () => {
		expect(runPipeline("Count: 1️⃣ 2️⃣", cfg)).toBe("Count: 1 2");
	});

	test("strips dingbat emojis (Supplemental Symbols)", () => {
		expect(runPipeline("Status: ✅ OK ❌ Fail", cfg)).toBe("Status:  OK  Fail");
	});

	test("strips extended pictographic symbols like 🤖 and 🦾", () => {
		expect(runPipeline("AI 🤖 is 🦾 strong", cfg)).toBe("AI  is  strong");
	});

	test("strips emojis from markdown headings", () => {
		expect(runPipeline("# Hello 👋 World", cfg)).toBe("# Hello  World");
		expect(runPipeline("### Feature 🚀", cfg)).toBe("### Feature ");
	});

	test("strips emojis from markdown bold and italic text", () => {
		expect(runPipeline("**Bold 💥 text** and *Italic 📝*", cfg)).toBe(
			"**Bold  text** and *Italic *",
		);
	});

	test("strips emojis from markdown lists (unordered and ordered)", () => {
		expect(runPipeline("- Item 1 🍎\n- Item 2 🍌", cfg)).toBe(
			"- Item 1 \n- Item 2 ",
		);
		expect(runPipeline("1. First 🥇\n2. Second 🥈", cfg)).toBe(
			"1. First \n2. Second ",
		);
	});

	test("strips emojis from markdown blockquotes", () => {
		expect(runPipeline("> This is a quote 💭", cfg)).toBe("> This is a quote ");
	});

	test("strips emojis from markdown inline code", () => {
		expect(runPipeline("Run `npm install 📦`", cfg)).toBe("Run `npm install `");
	});

	test("strips emojis from markdown code blocks", () => {
		const input = "```javascript\nconsole.log('Success ✅');\n```";
		const expected = "```javascript\nconsole.log('Success ');\n```";
		expect(runPipeline(input, cfg)).toBe(expected);
	});

	test("strips emojis from markdown links and images", () => {
		expect(runPipeline("[Click here 🔗](https://example.com)", cfg)).toBe(
			"[Click here ](https://example.com)",
		);
		expect(runPipeline("![Image 🖼️](/path/to/img)", cfg)).toBe(
			"![Image ](/path/to/img)",
		);
	});

	test("strips emojis from markdown tables", () => {
		const input = "| Col 1 🍎 | Col 2 🍌 |\n|---|---|\n| Val 1 🟢 | Val 2 🔴 |";
		const expected = "| Col 1 | Col 2 |\n| ----- | ----- |\n| Val 1 | Val 2 |";
		expect(runPipeline(input, cfg)).toBe(expected);
	});

	test("flushes table when followed by non-table text", () => {
		const input = "| Col |\n|---|\n| Val |\n\nNormal text";
		const expected = "| Col |\n| --- |\n| Val |\n\nNormal text";
		expect(runPipeline(input, cfg)).toBe(expected);
	});

	test("strips emojis inside HTML tags within markdown", () => {
		expect(runPipeline('<div title="Awesome 👍">Content 💯</div>', cfg)).toBe(
			'<div title="Awesome ">Content </div>',
		);
	});

	test("does NOT strip emojis when stripEmojis is false", () => {
		expect(runPipeline("Hello 👋 World", cfgOff)).toBe("Hello 👋 World");
	});

	test("does NOT format non-table lines starting with pipes", () => {
		const input = "| This is just a line with a pipe\nSome other text";
		expect(runPipeline(input, cfg)).toBe(input);
	});
});
