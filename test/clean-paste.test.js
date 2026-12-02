import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanPaste } from '../index.js';

test('normalizes pasted prose and reports the changed steps', () => {
  const result = cleanPaste('\uFEFF  Hello\u00A0 world!\r\n\r\n\r\nBye\u0000  ');
  assert.equal(result.text, 'Hello world!\n\nBye');
  assert.ok(result.changes.some(c => c.type === 'control-characters' && c.count === 1));
  assert.ok(result.changes.every(c => c.count > 0));
});
test('preserves Bengali, Arabic, emoji and meaningful invisible characters', () => {
  const input = 'বাংলা ক্\u200Dষ র\u200Cয می\u200Cروم 👩‍💻 👨‍👩‍👧‍👦 ✈️ ไทย\u200Bไทย \u200Fالعربية';
  assert.deepEqual(cleanPaste(input), { text: input, changes: [] });
});
test('code mode preserves indentation, line endings, NBSP and string contents', () => {
  const input = '\uFEFFconst x = "a  b\u00A0";\r\n\tconsole.log(x);\n\n\n';
  assert.deepEqual(cleanPaste(input, { mode: 'code' }), { text: input, changes: [] });
});
test('PDF joins are opt-in and preserve paragraph boundaries', () => {
  const input = 'A wrapped\nline.\n\nNext\nparagraph.';
  assert.equal(cleanPaste(input).text, input);
  assert.equal(cleanPaste(input, { pdf: true }).text, 'A wrapped line.\n\nNext paragraph.');
});
test('does not silently dehyphenate PDF words', () => {
  assert.equal(cleanPaste('well-\nknown', { pdf: true }).text, 'well- known');
});
test('cleanup is idempotent', () => {
  for (const text of ['', '  a\t b\r\n\n\n ', '\uFEFFhello', 'বাংলা 👩‍💻']) {
    const once = cleanPaste(text).text;
    assert.deepEqual(cleanPaste(once), { text: once, changes: [] });
  }
});
test('validates arguments', () => {
  assert.throws(() => cleanPaste(123), TypeError);
  assert.throws(() => cleanPaste('a', null), TypeError);
  assert.throws(() => cleanPaste('a', { mode: 'html' }), RangeError);
  assert.throws(() => cleanPaste('a', { pdf: 'yes' }), TypeError);
  assert.throws(() => cleanPaste('a', { mode: 'code', pdf: true }), RangeError);
});
test('plain text is not HTML sanitization', () => {
  assert.equal(cleanPaste('<script>alert(1)</script>').text, '<script>alert(1)</script>');
});

test('joins every single-character PDF line in one pass', () => {
  assert.equal(cleanPaste('a\nb\nc\nd', { pdf: true }).text, 'a b c d');
});
test('PDF preserves space-only paragraph boundaries', () => {
  assert.equal(cleanPaste('first\n \t\nsecond', { pdf: true }).text, 'first\n\nsecond');
});
test('leading BOMs exposed by whitespace or controls are removed in one pass', () => {
  assert.equal(cleanPaste(' \u0000\uFEFF\uFEFF hello ').text, 'hello');
});
test('change reports have exact per-rule match counts', () => {
  assert.deepEqual(cleanPaste('a\u00A0b\u202Fc').changes, [{ type: 'nonbreaking-spaces', count: 2 }]);
  assert.deepEqual(cleanPaste('a\nb\nc', { pdf: true }).changes, [{ type: 'pdf-line-wraps', count: 2 }]);
});
test('large inputs and long line runs', () => {
  assert.equal(cleanPaste('x'.repeat(200000)).text.length, 200000);
  assert.equal(cleanPaste('a' + '\n'.repeat(200000) + 'b').text, 'a\n\nb');
});
test('seeded Unicode fuzz: idempotence, deterministic output and code preservation', () => {
  const alphabet = ['a', 'b', ' ', '\t', '\r', '\n', '\uFEFF', '\u0000', '\u00A0', '\u202F', 'ক', '👩‍💻', '\u200C', '\u200D', '\u200B', '\u202E', '\uFE0F', '\uD800'];
  let seed = 107;
  function random(n) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n; }
  for (let i = 0; i < 5000; i++) {
    let input = '';
    for (let j = random(100); j > 0; j--) input += alphabet[random(alphabet.length)];
    for (const options of [{}, { pdf: true }, { mode: 'code' }]) {
      const result = cleanPaste(input, options);
      assert.deepEqual(cleanPaste(result.text, options), { text: result.text, changes: [] });
      assert.deepEqual(cleanPaste(input, options), result);
      if (options.mode === 'code') assert.equal(result.text, input);
    }
  }
});
