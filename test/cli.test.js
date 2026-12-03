import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../bin/pasteplain.js', import.meta.url));
const run = (args = [], input = '', cwd) => spawnSync(process.execPath, [cli, ...args], { input, encoding: 'utf8', cwd });
test('CLI stdin cleans text without adding a newline', () => {
  const r = run([], '  Hello   বাংলা 👩‍💻  ');
  assert.equal(r.status, 0); assert.equal(r.stdout, 'Hello বাংলা 👩‍💻'); assert.equal(r.stderr, '');
});
test('CLI PDF, JSON and stderr report', () => {
  const r = run(['--pdf', '--json', '--report', '-'], 'a\nb\nc');
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).text, 'a b c');
  assert.deepEqual(JSON.parse(r.stderr), JSON.parse(r.stdout).changes);
});
test('CLI code preserves BOM, line endings and whitespace', () => {
  const text = '\uFEFF  const a = "a  b";\r\n\t';
  const r = run(['--mode', 'code'], text);
  assert.equal(r.status, 0); assert.equal(r.stdout, text);
});
test('CLI empty input', () => { const r = run(); assert.equal(r.status, 0); assert.equal(r.stdout, ''); });
test('CLI help/version without input', () => {
  assert.match(run(['--help']).stdout, /Usage: pasteplain/);
  assert.equal(run(['--version']).stdout.trim(), JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version);
});
test('CLI rejects bad options, conflicting modes and multiple inputs', () => {
  for (const args of [['--oops'], ['--mode'], ['--mode', 'oops'], ['--pdf', '--mode', 'code'], ['a', 'b']]) {
    const r = run(args); assert.equal(r.status, 1); assert.equal(r.stdout, ''); assert.match(r.stderr, /pasteplain:/);
  }
});
test('CLI file handling, dash names, missing files and UTF-8 validation', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pasteplain-'));
  try {
    const file = join(dir, '-notes.txt'); const original = '  hello   world  ';
    writeFileSync(file, original);
    assert.equal(run(['--', '-notes.txt'], '', dir).stdout, 'hello world');
    assert.equal(readFileSync(file, 'utf8'), original);
    assert.equal(run([join(dir, 'missing')]).status, 1);
    writeFileSync(file, Buffer.from([0xff, 0xfe]));
    const bad = run([file]); assert.equal(bad.status, 1); assert.equal(bad.stdout, '');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
