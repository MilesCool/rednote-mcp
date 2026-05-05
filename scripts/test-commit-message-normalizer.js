#!/usr/bin/env node

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { normalizeCommitMessage } from "./normalize-commit-message.js";

const scriptPath = new URL("./normalize-commit-message.js", import.meta.url).pathname;

const cases = [
  {
    name: "valid message remains unchanged",
    input: "feat(search): add keyword filters\n",
    expected: { ok: true, skipped: false, message: "feat(search): add keyword filters\n" },
  },
  {
    name: "spacing around colon is normalized",
    input: "fix(parser):     trim note title\n",
    expected: { ok: true, skipped: false, message: "fix(parser): trim note title\n" },
  },
  {
    name: "uppercase type is lowercased",
    input: "DOCS: update usage notes\n",
    expected: { ok: true, skipped: false, message: "docs: update usage notes\n" },
  },
  {
    name: "invalid messages are rejected",
    input: "update usage notes\n",
    expected: { ok: false },
  },
  {
    name: "merge commits are skipped",
    input: "Merge branch 'master' into feature\n",
    expected: { ok: true, skipped: true, message: "Merge branch 'master' into feature\n" },
  },
  {
    name: "fixup commits are skipped",
    input: "fixup! feat(search): add keyword filters\n",
    expected: { ok: true, skipped: true, message: "fixup! feat(search): add keyword filters\n" },
  },
  {
    name: "revert commits are skipped",
    input: "Revert \"feat(search): add keyword filters\"\n",
    expected: { ok: true, skipped: true, message: "Revert \"feat(search): add keyword filters\"\n" },
  },
];

for (const testCase of cases) {
  const actual = normalizeCommitMessage(testCase.input);

  if (testCase.expected.ok === false) {
    assert.equal(actual.ok, false, testCase.name);
    assert.match(actual.error, /Conventional Commit format/, testCase.name);
    continue;
  }

  assert.deepEqual(actual, testCase.expected, testCase.name);
}

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "commit-msg-"));
const messagePath = path.join(tempDir, "COMMIT_EDITMSG");
fs.writeFileSync(messagePath, "FEAT(api)!:   add typed response\n\nBody stays intact.\n", "utf8");

const result = spawnSync(process.execPath, [scriptPath, messagePath], {
  encoding: "utf8",
});

assert.equal(result.status, 0, result.stderr);
assert.equal(
  fs.readFileSync(messagePath, "utf8"),
  "feat(api)!: add typed response\n\nBody stays intact.\n",
);

fs.rmSync(tempDir, { recursive: true, force: true });

console.log("commit message normalizer tests passed");
