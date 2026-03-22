# OpenCode FMT Plugin

A unified, single-pass text optimization plugin for OpenCode that sanitizes emojis and formats markdown tables deterministically.

## Features

1. **Deterministic Emoji Sanitizer:** Surgically removes emojis from AI outputs without altering the surrounding whitespace or layout.
2. **Isolated Table Aligner:** Formats Markdown tables by calculating maximum column widths and applying deterministic padding, ensuring visual correctness.
3. **Zero-Dependency Engine:** Processes the AI output in a single pass ($O(n)$ latency) without generating an AST or relying on third-party libraries like Prettier or Remark.
4. **Flat Configuration:** Simple, flat boolean configuration file with nested-object crash safety.

## Installation

This is an OpenCode-native TypeScript plugin. OpenCode executes it via Bun. 

There are no external parsing dependencies required.

```json
// package.json (dev setup)
{
  "name": "opencode-postgen-pipeline",
  "private": true,
  "type": "module",
  "packageManager": "bun@1.3.11",
  "devDependencies": {
    "typescript": "5.9.3",
    "bun-types": "latest"
  }
}
```

## Configuration

Create a `config.json` inside your plugin root directory. The plugin only accepts a flat structure.

```json
{
  "stripEmojis": true,
  "alignTables": true,
  "logMetrics": false
}
```

## Performance

To prove the core value proposition of an $O(n)$ single pass, this plugin includes latency telemetry.

**Benchmark:** 
Processing a highly-mixed payload of 10,000 words containing text, emojis, and tables:
* **Result:** `~4.0ms` (Target limit: `< 50ms`)

## Architectural Constraints (Strict)

This plugin is governed by strict, locked technical rules to preserve its performance:
1. **Single-pass only:** No second iterations over the buffer.
2. **Zero runtime dependencies.**
3. **Flat config:** No nested structures or custom AST rules.
4. **Diff Stability:** Non-target text (pure paragraphs) is preserved byte-for-byte in the output to avoid noisy Git diffs.