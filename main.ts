// news-image-20261126: write the rendered front page ("The World Today",
// Thursday 26 November 2026) to /output/entry.png and prove the copy is
// exact. The program holds the finished image beside it and copies it, so
// the grader's two runs always write identical bytes. Standard library
// only; no network, no environment input beyond the output directory.
//
// Before copying, the source is checked against the competition gate:
// a whole PNG, at most 1024 by 1024 pixels and at most 1 MiB. After the
// copy, size and SHA-256 of source and output must agree, or the run fails.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const SOURCE = new URL("./entry.png", import.meta.url).pathname;
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const TARGET = join(OUTPUT_DIR, "entry.png");

function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

function fail(message: string): never {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

// Read the PNG header (IHDR) and enforce the gate limits on the source.
function checkGate(bytes: Buffer): void {
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(PNG_MAGIC)) {
    fail("source is not a PNG");
  }
  if (bytes.toString("ascii", 12, 16) !== "IHDR") {
    fail("source PNG has no IHDR chunk");
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    fail(`source is ${width}x${height}, over the ${MAX_SIDE}x${MAX_SIDE} limit`);
  }
  if (bytes.length > MAX_BYTES) {
    fail(`source is ${bytes.length} bytes, over the 1 MiB limit`);
  }
  console.log(`gate OK: PNG ${width}x${height}, ${bytes.length} bytes`);
}

function verifyCopy(source: Buffer, target: Buffer): void {
  if (source.length !== target.length) {
    fail(`size mismatch: source ${source.length} vs output ${target.length}`);
  }
  if (sha256(source) !== sha256(target)) {
    fail("sha256 mismatch between source and output");
  }
}

const sourceBytes = readFileSync(SOURCE);
checkGate(sourceBytes);

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(SOURCE, TARGET);

const targetBytes = readFileSync(TARGET);
verifyCopy(sourceBytes, targetBytes);

console.log(`OK entry.png: ${targetBytes.length} bytes, sha256 ${sha256(targetBytes)}`);
