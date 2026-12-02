# Pasteplain

A small, dependency-free text cleanup package for Node.js and modern browsers.
Includes TypeScript declarations. No clipboard permissions, network requests, or telemetry.

[Try the live playground](https://mshlikhon.github.io/pasteplain/) · [Report a bug](https://github.com/MSHLIKHON/pasteplain/issues)

## Install and try

Package name: `pasteplain`. Install from npm:

```sh
npm install pasteplain
```

From the source directory:

```sh
npm test
node --input-type=module -e "import { cleanPaste } from 'pasteplain'; console.log(cleanPaste('  Hello   world!  '))"
npm pack --dry-run
```

```js
import { cleanPaste } from 'pasteplain';

cleanPaste('  Hello\u00A0 world!\r\n');
// { text: 'Hello world!', changes: [...] }

cleanPaste('A wrapped\nPDF sentence.\n\nA new paragraph.', { pdf: true });
// text: 'A wrapped PDF sentence.\n\nA new paragraph.'

cleanPaste('  const x = "a  b";\r\n', { mode: 'code' });
// Returns the input exactly, with an empty changes array.
```

## Behavior

Plain mode normalizes CRLF/CR to LF, removes a leading byte order mark and selected
ASCII controls, converts NBSP/narrow NBSP to spaces, collapses spaces/tabs, trims
line edges and keeps at most one blank line between paragraphs.

It preserves zero-width joiners/non-joiners, zero-width spaces, bidirectional
marks and variation selectors. Removing every invisible character would damage
some languages and emoji. This first version deliberately avoids that.

`pdf: true` joins single line breaks. It is an explicit heuristic: lists, poetry,
addresses and columns may lose structure. It does not infer word hyphenation or
recover PDF reading order. Review the output before replacing source text.

Code mode preserves everything because whitespace and invisible characters may
be meaningful inside source code. PDF mode cannot be combined with code mode.

The change report lists transformation types and the number of changed regex
matches at each step, in execution order. Counts are not character totals or
positions in the original input. No-op steps are omitted.

## Browser paste example

```js
import { cleanPaste } from 'pasteplain';

const editor = document.querySelector('textarea');
editor.addEventListener('paste', event => {
  if (!event.clipboardData) return;
  event.preventDefault();
  const { text } = cleanPaste(event.clipboardData.getData('text/plain'));
  editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, 'end');
  editor.dispatchEvent(new Event('input', { bubbles: true }));
});
```

This processes plain text, not HTML. It is not an HTML sanitizer or a detector of
malicious Unicode. Render output as text (for example with `textContent`).

## Development

Run `npm test` and `npm pack --dry-run` before publishing. This package is ESM;
CommonJS callers can use dynamic `import()`. The API does not mutate its options.

## License

MIT

## Contributing

Bug reports and small, focused pull requests are welcome. Include the original
text (without private data), expected output, and actual output. Run `npm test`
before submitting.
