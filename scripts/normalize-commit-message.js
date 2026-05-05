#!/usr/bin/env node

import fs from "node:fs";

const allowedTypes = new Set([
  "feat",
  "fix",
  "docs",
  "chore",
  "refactor",
  "test",
  "build",
  "ci",
  "perf",
  "style",
]);

const skipPatterns = [
  /^Merge\b/,
  /^Revert\b/,
  /^fixup!/i,
  /^squash!/i,
];

export function normalizeCommitMessage(input) {
  const lineEnding = input.includes("\r\n") ? "\r\n" : "\n";
  const normalizedInput = input.replace(/\r\n/g, "\n");
  const lines = normalizedInput.split("\n");
  const header = lines[0] ?? "";
  const trimmedHeader = header.trim();

  if (trimmedHeader.length === 0 || skipPatterns.some((pattern) => pattern.test(trimmedHeader))) {
    return { ok: true, skipped: true, message: input };
  }

  const match = trimmedHeader.match(/^([A-Za-z]+)(\([A-Za-z0-9._-]+\))?(!)?:\s*(\S(?:.*\S)?)$/);

  if (!match) {
    return {
      ok: false,
      error:
        "Commit message must use Conventional Commit format: type(scope)!: subject",
    };
  }

  const [, rawType, scope = "", breaking = "", subject] = match;
  const type = rawType.toLowerCase();

  if (!allowedTypes.has(type)) {
    return {
      ok: false,
      error: `Unsupported commit type "${rawType}". Allowed types: ${[...allowedTypes].join(", ")}`,
    };
  }

  const normalizedHeader = `${type}${scope}${breaking}: ${subject.trim()}`;
  lines[0] = normalizedHeader;

  return { ok: true, skipped: false, message: lines.join(lineEnding) };
}

function run() {
  const [, , messagePath] = process.argv;

  if (!messagePath) {
    console.error("Usage: normalize-commit-message.js <commit-message-file>");
    process.exit(2);
  }

  const originalMessage = fs.readFileSync(messagePath, "utf8");
  const result = normalizeCommitMessage(originalMessage);

  if (!result.ok) {
    console.error(result.error);
    console.error("");
    console.error("Examples:");
    console.error("  feat(search): add keyword filters");
    console.error("  fix!: remove deprecated cookie handling");
    process.exit(1);
  }

  if (result.message !== originalMessage) {
    fs.writeFileSync(messagePath, result.message, "utf8");
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run();
}
