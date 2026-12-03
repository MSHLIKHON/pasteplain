#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { TextDecoder } from 'node:util';
import { cleanPaste } from '../index.js';

const help = `Usage: pasteplain [options] [file|-]

Clean UTF-8 text from a file or stdin. Output goes to stdout.

  --pdf          Join single line breaks in PDF prose
  --mode <mode>  plain (default) or code (verbatim)
  --json         Output { text, changes } as JSON
  --report       Write the change report to stderr
  --help, -h     Show this help
  --version, -v  Show package version
  --             End options (for filenames starting with a dash)

Examples:
  pasteplain notes.txt
  cat notes.txt | pasteplain --pdf
  pasteplain --json notes.txt

Files are read in full. Source files are never modified by this program.
Shell redirection can overwrite files: never redirect output to your input file.
`;
process.stdout.on('error', error => {
  if (error.code === 'EPIPE') process.exit(0);
  else { console.error(`pasteplain: ${error.message}`); process.exit(1); }
});
async function main() {
  const args = process.argv.slice(2);
  let mode = 'plain', pdf = false, json = false, report = false, file, endOptions = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!endOptions && arg === '--') { endOptions = true; continue; }
    if (!endOptions && ['--help', '-h'].includes(arg)) { process.stdout.write(help); return; }
    if (!endOptions && ['--version', '-v'].includes(arg)) {
      const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
      process.stdout.write(pkg.version + '\n'); return;
    }
    if (!endOptions && arg === '--pdf') { pdf = true; continue; }
    if (!endOptions && arg === '--json') { json = true; continue; }
    if (!endOptions && arg === '--report') { report = true; continue; }
    if (!endOptions && arg === '--mode') {
      mode = args[++i];
      if (!['plain', 'code'].includes(mode)) throw new Error('--mode must be plain or code');
      continue;
    }
    if (!endOptions && arg.startsWith('-') && arg !== '-') throw new Error(`Unknown option: ${arg}`);
    if (file !== undefined) throw new Error('Only one input file is supported');
    file = arg;
  }
  // Validate before reading stdin, so invalid arguments cannot hang on input.
  cleanPaste('', { mode, pdf });
  let bytes;
  if (file !== undefined && file !== '-') bytes = await readFile(file);
  else {
    if (process.stdin.isTTY) { process.stdout.write(help); return; }
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    bytes = Buffer.concat(chunks);
  }
  // Keep the BOM for the library to handle; reject invalid UTF-8, never replace it.
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  const result = cleanPaste(text, { mode, pdf });
  if (report) process.stderr.write(JSON.stringify(result.changes) + '\n');
  process.stdout.write(json ? JSON.stringify(result) + '\n' : result.text);
}
main().catch(error => { console.error(`pasteplain: ${error.message}`); process.exitCode = 1; });
