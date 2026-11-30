const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { readTsv } = require('./sync_symbols.js');

const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const rows = readTsv();
assert.equal(rows.length, 60);

const json = JSON.parse(read('symbols.json'));
const embedded = {};
vm.runInNewContext(read('symbols.js'), embedded, { filename: 'symbols.js' });
assert.deepEqual(json, rows, 'symbols.json と TSV が違います');
assert.deepEqual(JSON.parse(JSON.stringify(embedded.MATH_SYMBOLS)), rows, 'symbols.js と TSV が違います');

const grades = [[9, 'しょうがっこう'], [23, 'ちゅうがっこう'], [47, 'こうこう'], [60, 'だいがく']];
for (const row of rows) {
  assert.equal(row.level, grades.find(([last]) => row.no <= last)[1]);
  if (row.no !== 34) assert.match(row.reading, /^[ぁ-ゖー]+$/u, `${row.no} 番のよみ`);
}
assert.deepEqual(rows.filter(row => /[ァ-ヶ]/u.test(row.reading)).map(row => row.no), [34]);
assert.equal(rows[33].reading, 'イマジナリーナンバー／きょすう');
assert.equal(rows[33].english, 'imaginary unit');
for (const [no, symbol] of [[27, 'd/dx'], [33, 'e'], [34, 'i'], [45, 'v⃗'], [50, '∏'], [51, 'ℕ'], [52, 'ℝ'], [60, 'ℏ']]) {
  assert.equal(rows[no - 1].symbol, symbol);
}

vm.runInNewContext(read('calc-questions.js'), embedded, { filename: 'calc-questions.js' });
const questions = embedded.CALC_QUESTIONS;
assert.equal(questions.length, 33);
assert.equal(new Set(questions.map(question => question.no)).size, questions.length);
for (const { no, level, prompt, answer, choices } of questions) {
  const label = `けいさん ${no} 番`;
  assert.ok(rows.some(row => row.no === no && row.level === level), `${label} の学年`);
  assert.ok(typeof prompt === 'string' && prompt.trim(), `${label} の問題文`);
  assert.ok(typeof answer === 'string' && answer.trim(), `${label} の正解`);
  assert.equal(choices.length, 4, `${label} の選択肢数`);
  assert.ok(choices.every(choice => typeof choice === 'string' && choice.trim()), `${label} の選択肢`);
  assert.equal(new Set(choices.map(choice => choice.normalize('NFKC').replace(/\s+/gu, ''))).size, 4,
    `${label} の選択肢が重複しています`);
  assert.equal(choices.filter(choice => choice === answer).length, 1, `${label} の正解は1つです`);
}

function relative(resource) {
  assert.match(resource, /^\.\/(?![./])|^\.\/$/, `相対パスが必要です ${resource}`);
  assert.doesNotMatch(resource, /[:\\?#]|(?:^|\/)\.\.(?:\/|$)/);
  assert.ok(fs.existsSync(path.join(__dirname, resource)), `${resource} がありません`);
}

const html = read('index.html');
const links = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match => match[1]);
links.forEach(relative);
for (const required of ['./styles.css', './symbols.js', './calc-questions.js', './app.js', './manifest.webmanifest']) {
  assert.ok(links.includes(required), `${required} の参照がありません`);
}
assert.ok(links.indexOf('./symbols.js') < links.indexOf('./app.js'));
assert.ok(links.indexOf('./calc-questions.js') < links.indexOf('./app.js'));
assert.match(html, /rel="apple-touch-icon"/);
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.start_url, './');
assert.equal(manifest.scope, './');
assert.equal(manifest.display, 'standalone');
for (const size of [192, 512]) {
  const icon = manifest.icons.find(icon => icon.sizes === `${size}x${size}`);
  assert.ok(icon && icon.type === 'image/png');
  relative(icon.src);
  const png = fs.readFileSync(path.join(__dirname, icon.src));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), size);
  assert.equal(png.readUInt32BE(20), size);
}

const worker = read('sw.js');
const assets = vm.runInNewContext(worker + '\nJSON.stringify(ASSETS)', { self: { addEventListener() {} } });
const cached = JSON.parse(assets);
cached.forEach(relative);
for (const resource of [...links, ...cached]) {
  assert.doesNotMatch(resource, /\.xlsx$/i, 'アプリで使うファイルに xlsx が含まれています');
}
const fonts = [...read('styles.css').matchAll(/url\("([^"]+)"\)/g)].map(match => match[1]);
for (const required of ['./', './index.html', './symbols.json', ...links, ...fonts, ...manifest.icons.map(icon => icon.src)]) {
  assert.ok(cached.includes(required), `キャッシュ対象に ${required} がありません`);
}
assert.match(read('app.js'), /serviceWorker\.register\('\.\/sw\.js', \{ scope: '\.\/' \}\)/);

const files = fs.readdirSync(__dirname, { recursive: true, withFileTypes: true });
for (const file of files) {
  if (!file.isFile()) continue;
  const name = path.relative(__dirname, path.join(file.parentPath, file.name));
  assert.doesNotMatch(name, /\.pdf$/i, 'PDF が含まれています');
  if (/\.(?:html|css|js)$/i.test(name) && name !== 'validate.js') {
    assert.doesNotMatch(read(name), /(?:https?:\/\/|["'`(]\s*\/\/)[^\s"'<>]+|\bcdn\.|unpkg\.com|jsdelivr|googleapis|cloudflare|typekit|fonts\.gstatic/i, `${name} に外部参照があります`);
  }
}
console.log('検証成功。記号60件、けいさん33問、相対パス、オフライン用ファイル、外部参照とPDFの有無を確認しました。');
