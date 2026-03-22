import { describe, test, expect } from "bun:test";
import { runPipeline } from "../src/engine";
import { DEFAULT_CONFIG } from "../src/config";

describe("Performance Benchmarks (O(n) Constraint)", () => {
  test("processes 10,000 mixed words in under 50ms", () => {
    // Generate an aggressive payload: paragraphs, emojis, and malformed tables
    const paragraph = "This is a standard paragraph containing some words. Here is an emoji 🚀 to make things interesting. Let's add some more text to bulk this out so we can truly stress test the single-pass nature of the traverse. We also have female pilots 👩‍✈️ and some flags 🇺🇸.\n";
    const tableBlock = "\n| Id | Name | Role |\n|---|---|\n| 1 | Alice 🦸‍♀️ | Admin |\n| 2 | Bob (No emoji) | User |\n| 3 | Charlie 👨‍💻 | Mod |\n";

    // 1 block = roughly 60 words
    // 166 blocks ≈ 10,000 words
    let payload = "";
    for (let i = 0; i < 200; i++) {
        payload += paragraph;
        if (i % 5 === 0) payload += tableBlock; // Add a table every 5 paragraphs
    }

    const wordCount = payload.split(/\s+/).length;
    expect(wordCount).toBeGreaterThanOrEqual(10000);

    const start = performance.now();
    const result = runPipeline(payload, DEFAULT_CONFIG);
    const durationMs = performance.now() - start;

    console.log(`[Benchmark] 10,000 words processed in ${durationMs.toFixed(2)}ms`);

    expect(durationMs).toBeLessThan(50);
    // Sanity check to ensure processing actually happened
    expect(result.includes("🚀")).toBe(false);
  });
});
