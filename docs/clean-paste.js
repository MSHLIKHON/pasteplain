/** Clean text without accessing the clipboard or sending data anywhere. */
export function cleanPaste(text, options = {}) {
  if (typeof text !== 'string') throw new TypeError('text must be a string');
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('options must be an object');
  }
  const { mode = 'plain', pdf = false } = options;
  if (!['plain', 'code'].includes(mode)) throw new RangeError('mode must be plain or code');
  if (typeof pdf !== 'boolean') throw new TypeError('pdf must be a boolean');
  if (pdf && mode === 'code') throw new RangeError('pdf cannot be used in code mode');
  const changes = [];
  function replace(type, pattern, replacement) {
    let count = 0;
    text = text.replace(pattern, (...args) => {
      const result = typeof replacement === 'function' ? replacement(...args) : replacement;
      if (result !== args[0]) count++;
      return result;
    });
    if (count) changes.push({ type, count });
  }
  // Code is deliberately verbatim: whitespace and invisible characters can be data.
  if (mode === 'code') return { text, changes };
  replace('line-endings', /\r\n|\r/g, '\n');
  replace('control-characters', /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  replace('nonbreaking-spaces', /[\u00A0\u202F]/g, ' ');
  // Preserve ZWJ/ZWNJ, zero-width spaces, direction marks and variation selectors.
  // They may carry meaning in scripts, line breaking, and emoji sequences.
  replace('horizontal-whitespace', /[ \t]+/g, ' ');
  replace('line-edge-whitespace', /^ +| +$/gm, '');
  replace('extra-blank-lines', /\n{3,}/g, '\n\n');
  // Collapse blank runs first to avoid quadratic trailing-whitespace matching.
  replace('outer-whitespace', /^[ \n\uFEFF]+|[ \n]+$/g, '');
  if (pdf) {
    // Lookarounds avoid consuming the neighboring character, so a\nb\nc works.
    replace('pdf-line-wraps', /(?<=[^\n])\n(?=[^\n])/g, ' ');
  }
  return { text, changes };
}
