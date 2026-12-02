import { cleanPaste } from './clean-paste.js';
const $ = id => document.getElementById(id);
let mode = 'plain';
const samples = {
  messy: '  Hello,   world!  \r\n\r\n\r\nThis text\u00a0 has   extra spaces.\r\n  Let’s make it easier to use.  ',
  pdf: 'Copied text from a PDF\noften breaks in the middle\nof a sentence.\n \nThis is a separate\nparagraph.',
  unicode: '  বাংলা ক্\u200dষ • العربية • 日本語  \n\n👩‍💻  👨‍👩‍👧‍👦  ✈️\n\nJoiners and emoji stay intact.  '
};
const labels = {'line-endings':'Line endings','control-characters':'Control characters','nonbreaking-spaces':'Nonbreaking spaces','horizontal-whitespace':'Extra spaces','outer-whitespace':'Outer whitespace','line-edge-whitespace':'Line edges','extra-blank-lines':'Blank lines','pdf-line-wraps':'PDF line wraps'};
function update() {
  const options = mode === 'pdf' ? { pdf: true } : { mode };
  const result = cleanPaste($('input').value, options);
  $('output').value = result.text;
  $('input-count').textContent = `${Array.from($('input').value).length} characters`;
  $('output-count').textContent = `${Array.from(result.text).length} characters`;
  $('change-summary').textContent = result.changes.length ? `${result.changes.length} cleanup steps` : 'No changes needed';
  $('changes').replaceChildren();
  if (!result.changes.length) $('changes').textContent = mode === 'code' ? 'Code mode preserves your input exactly.' : 'Nothing to clean up.';
  for (const change of result.changes) {
    const chip = document.createElement('span'); chip.className = 'chip';
    chip.textContent = `${labels[change.type] ?? change.type} · ${change.count}`;
    $('changes').append(chip);
  }
  $('copy').disabled = !result.text;
}
function setMode(next) {
  mode = next;
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.mode === mode)));
  $('mode-note').textContent = mode === 'pdf' ? 'Joins single line breaks in prose. May flatten lists or poetry; review your result.' : mode === 'code' ? 'Preserves your input exactly, including indentation and invisible characters.' : 'Normalizes spaces and line breaks. Keeps meaningful Unicode characters.';
  update();
}
$('input').addEventListener('input', update);
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('[data-sample]').forEach(b => b.addEventListener('click', () => {
  $('input').value = samples[b.dataset.sample]; setMode(b.dataset.sample === 'pdf' ? 'pdf' : 'plain');
}));
async function copy(text, button, label) {
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied!'; $('status').textContent = 'Copied to clipboard.'; setTimeout(() => button.textContent = label, 1800); }
  catch { $('status').textContent = 'Clipboard unavailable. Select and copy the text manually.'; if(button === $('copy')) { $('output').focus(); $('output').select(); } else { $('install').querySelector('span').textContent = 'Select command to copy'; } }
}
$('copy').addEventListener('click', () => copy($('output').value, $('copy'), 'Copy result'));
$('install').addEventListener('click', () => copy('npm install pasteplain', $('install').querySelector('span'), 'Copy'));
$('input').value = samples.messy; update();
