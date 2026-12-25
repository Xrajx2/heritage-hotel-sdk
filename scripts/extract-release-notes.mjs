import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function normalizeVersion(rawVersion) {
  const trimmed = String(rawVersion ?? '').trim();
  const withoutV = trimmed.startsWith('v') || trimmed.startsWith('V') ? trimmed.slice(1) : trimmed;
  if (!withoutV) {
    throw new Error('Version argument is required (e.g. "0.1.0" or "v0.1.0").');
  }
  return withoutV;
}

export function extractReleaseNotesFromMarkdown(markdown, rawVersion) {
  const version = normalizeVersion(rawVersion);
  const lines = markdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const exactPrefix = `## [${version}]`;

  let startIndex = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trimEnd();
    if (
      line === exactPrefix ||
      line.startsWith(`${exactPrefix} `) ||
      line.startsWith(`${exactPrefix}\t`)
    ) {
      startIndex = i + 1;
      break;
    }
  }

  if (startIndex === -1) {
    throw new Error(`Could not find changelog section "${exactPrefix}" in CHANGELOG.md.`);
  }

  const collected = [];
  for (let i = startIndex; i < lines.length; i += 1) {
    if (lines[i].startsWith('## ')) {
      break;
    }
    collected.push(lines[i]);
  }

  const body = collected.join('\n').trim();
  if (!body) {
    throw new Error(`Changelog section "${exactPrefix}" is empty.`);
  }
  return `${body}\n`;
}

function main() {
  const [rawVersion, outputArg] = process.argv.slice(2);
  if (!rawVersion) {
    console.error('Usage: node scripts/extract-release-notes.mjs <version> [output-file]');
    process.exit(1);
  }

  const changelogPath = path.resolve(process.cwd(), 'CHANGELOG.md');
  if (!fs.existsSync(changelogPath)) {
    console.error(`CHANGELOG.md not found at ${changelogPath}`);
    process.exit(1);
  }

  const markdown = fs.readFileSync(changelogPath, 'utf8');
  const notes = extractReleaseNotesFromMarkdown(markdown, rawVersion);
  const outputPath = path.resolve(process.cwd(), outputArg || 'release-notes.md');

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, notes, 'utf8');
  console.log(`Extracted release notes for v${normalizeVersion(rawVersion)} -> ${outputPath}`);
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  try {
    main();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${message}`);
    process.exit(1);
  }
}
