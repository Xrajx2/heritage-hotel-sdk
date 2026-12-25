import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const SCRIPT_PATH = path.resolve(process.cwd(), 'scripts/extract-release-notes.mjs');

function runExtractor(args: string[], cwd: string) {
  return spawnSync(process.execPath, [SCRIPT_PATH, ...args], {
    cwd,
    encoding: 'utf8',
  });
}

describe('extract-release-notes script', () => {
  it('extracts matching section with or without leading v and handles CRLF endings', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hh-notes-'));
    try {
      const changelog = [
        '# Changelog',
        '',
        '## [0.2.0] - 2027-01-10',
        '',
        '### Added',
        '- Second release note',
        '',
        '## [0.1.0] - 2026-12-25',
        '',
        '### Added',
        '- First release note',
        '',
      ].join('\r\n');
      fs.writeFileSync(path.join(tmpDir, 'CHANGELOG.md'), changelog, 'utf8');

      const withV = runExtractor(['v0.1.0', 'out-v.md'], tmpDir);
      expect(withV.status).toBe(0);
      expect(fs.readFileSync(path.join(tmpDir, 'out-v.md'), 'utf8')).toBe(
        '### Added\n- First release note\n',
      );

      const withoutV = runExtractor(['0.2.0'], tmpDir);
      expect(withoutV.status).toBe(0);
      expect(fs.readFileSync(path.join(tmpDir, 'release-notes.md'), 'utf8')).toBe(
        '### Added\n- Second release note\n',
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('exits with code 1 when the section is missing, empty, or does not match exactly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hh-notes-err-'));
    try {
      const changelog = [
        '# Changelog',
        '',
        '## [0.1.00] - 2026-12-25',
        '- Prefix decoy',
        '',
        '## [0.2.0] - 2027-01-01',
        '',
        '## [0.3.0] - 2027-01-02',
        '- Real notes',
      ].join('\n');
      fs.writeFileSync(path.join(tmpDir, 'CHANGELOG.md'), changelog, 'utf8');

      const missing = runExtractor(['v0.1.0'], tmpDir);
      expect(missing.status).toBe(1);
      expect(missing.stderr).toContain('Could not find changelog section "## [0.1.0]"');

      const empty = runExtractor(['0.2.0'], tmpDir);
      expect(empty.status).toBe(1);
      expect(empty.stderr).toContain('empty');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
