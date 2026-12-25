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

// アプリと同じ出題処理を、一定の順序で検証する。
embedded.shuffle = items => [...items].reverse();
const run = (file, expression) => vm.runInNewContext(read(file) + '\n' + expression, embedded, { filename: file });
const currencies = run('currency-questions.js', 'CURRENCIES');
assert.equal(currencies.map(item => item.symbol).join(''), '¥$€£₩₹¢฿₽');
assert.equal(new Set(currencies.map(item => item.reading)).size, 9);
assert.equal(new Set(currencies.map(item => item.region)).size, 8);
for (const item of currencies) {
  assert.match(item.reading, /^[ぁ-ゖー]+$/u);
  assert.match(item.country, /^[ぁ-ゖー]+$/u);
  assert.doesNotMatch(embedded.currencyFlag(item.region), /undefined/);
  assert.doesNotMatch(embedded.currencyMap(item), /undefined|NaN/);
}

const greek = run('greek-questions.js', 'GREEK_LETTERS');
assert.equal(greek.map(item => item.symbol).join(''), 'αβγδεθλμπρσφψωΓΔΣΦΩ');
assert.equal(new Set(greek.map(item => item.reading)).size, 14);
for (const item of greek) {
  assert.match(item.reading, /^[ァ-ヶー]+$/u);
  const options = embedded.greekOptionsFor(item);
  assert.equal(options.length, 4);
  assert.equal(options.filter(choice => choice === item).length, 1);
  assert.ok(options.every(choice => greek.includes(choice)));
  assert.equal(new Set(options.map(choice => choice.reading)).size, 4);
  assert.equal(new Set(options.map(choice => choice.symbol)).size, 4);
  const glyphs = options.map(choice => choice.symbol);
  for (const group of ['Φφ', 'Σ∑', 'Δ△', 'ρp', 'ωΩ', 'ΓL', 'θφΦ', 'ρσ', 'μω', 'γλ']) {
    assert.ok(glyphs.filter(glyph => group.includes(glyph)).length <= 1, '似た字形が同じ選択肢にあります');
  }
}
const greekQuestions = embedded.greekRound();
assert.equal(greekQuestions.length, 8);
assert.equal(greekQuestions.filter(question => question.readingFirst).length, 4);
assert.equal(new Set(greekQuestions.map(question => question.item.reading)).size, 8);
const isUppercase = item => item.symbol === item.symbol.toUpperCase();
assert.ok(greekQuestions.some(question => isUppercase(question.item)));
assert.ok(greekQuestions.some(question => !isUppercase(question.item)));

const levelTwo = run('calc-level2.js', 'CALC_LEVEL_TWO');
const equations = {
  addition: [/^(\d+)＋(\d+)＝？$/u, (a, b) => a + b],
  subtraction: [/^(\d+)−(\d+)＝？$/u, (a, b) => a - b],
  multiplication: [/^(\d+)×(\d+)＝？$/u, (a, b) => a * b],
  division: [/^(\d+)÷(\d+)＝？$/u, (a, b) => a / b],
  ratio: [/^(\d+)：(\d+)＝(\d+)：？$/u, (a, b, c) => b * c / a]
};
assert.deepEqual(Object.keys(levelTwo).sort(), [...Object.keys(equations), 'comparison'].sort());
const categoryByPrompt = new Map();
for (const [category, group] of Object.entries(levelTwo)) {
  assert.equal(group.length, 6, `れべる2の ${category} の出題数`);
  for (const [prompt, answer, choices] of group) {
    assert.ok(!categoryByPrompt.has(prompt), `れべる2に同じ式があります ${prompt}`);
    categoryByPrompt.set(prompt, category);
    assert.equal(choices.length, 4, prompt);
    assert.equal(new Set(choices).size, 4, prompt);
    assert.equal(choices.filter(choice => choice === answer).length, 1, prompt);
    const numbers = Array.from(prompt.matchAll(/\d+/g), match => Number(match[0]));
    assert.ok(numbers.every(number => number >= 0 && number <= 14), prompt);
    if (category === 'comparison') {
      assert.match(prompt, /^\d+ □ \d+$/u);
      const [a, b] = numbers;
      assert.notEqual(a, b, prompt);
      assert.equal(answer, a < b ? '＜' : '＞', prompt);
      assert.deepEqual(Array.from(choices).sort(), ['＜', '＞', '＝', '＋'].sort(), prompt);
    } else {
      const [pattern, calculate] = equations[category];
      assert.match(prompt, pattern);
      const result = calculate(...numbers);
      assert.ok(Number.isInteger(result) && result >= 0 && result <= 14, prompt);
      assert.equal(answer, String(result), prompt);
      assert.ok(choices.every(choice => /^(?:0|[1-9]\d?)$/.test(choice) && Number(choice) <= 14), prompt);
      if (category === 'ratio') assert.ok(numbers.every(number => number > 0) && result > 0, prompt);
    }
  }
}
assert.equal(categoryByPrompt.size, 36);
const levelTwoRound = embedded.calcLevelTwoRound();
assert.equal(levelTwoRound.length, 8);
assert.equal(new Set(levelTwoRound.map(question => question.item.prompt)).size, 8);
const countByCategory = {};
for (const { item } of levelTwoRound) {
  const category = categoryByPrompt.get(item.prompt);
  assert.ok(category);
  countByCategory[category] = (countByCategory[category] ?? 0) + 1;
}
assert.deepEqual(Object.values(countByCategory).sort(), [1, 1, 1, 1, 2, 2]);

function relative(resource) {
  assert.match(resource, /^\.\/(?![./])|^\.\/$/, `相対パスが必要です ${resource}`);
  assert.doesNotMatch(resource, /[:\\?#]|(?:^|\/)\.\.(?:\/|$)/);
  assert.ok(fs.existsSync(path.join(__dirname, resource)), `${resource} がありません`);
}

const html = read('index.html');
assert.match(html, /<title>計算ゲーム<\/title>/);
assert.match(html, /name="apple-mobile-web-app-title" content="計算ゲーム"/);
const links = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match => match[1]);
links.forEach(relative);
for (const required of ['./styles.css', './symbols.js', './calc-questions.js', './calc-level2.js',
  './greek-questions.js', './currency-questions.js', './app.js', './kakezan.js', './manifest.webmanifest']) {
  assert.ok(links.includes(required), `${required} の参照がありません`);
}
for (const data of ['./symbols.js', './calc-questions.js', './calc-level2.js', './greek-questions.js', './currency-questions.js']) {
  assert.ok(links.indexOf(data) < links.indexOf('./app.js'), `${data} の読み込み順`);
}
assert.match(html, /rel="apple-touch-icon"/);
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.name, '計算ゲーム');
assert.equal(manifest.short_name, manifest.name);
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

const multiplication = vm.runInNewContext(read('kakezan.js') +
  '\n({ plateMarkup, multiplicationChoices, multiplicationSet, multiplicationTables })',
  { shuffle: items => Array.from(items).reverse() });
for (const tables of multiplication.multiplicationTables) {
  const rounds = multiplication.multiplicationSet(tables);
  assert.equal(rounds.length, 5);
  assert.equal(new Set(rounds.map(q => q.a)).size, 2);
  assert.equal(new Set(rounds.map(q => q.b)).size, 5);
  for (const a of tables) {
    for (let b = 1; b <= 5; b++) {
      const markup = multiplication.plateMarkup(a, b);
      const plates = markup.match(/<div class="plate">.*?<\/div>/gs) || [];
      assert.equal(plates.length, b);
      for (const plate of plates) assert.equal(plate.match(/class="apple"/g).length, a);
      assert.equal(markup.match(/class="apple"/g).length, a * b);
      const choices = multiplication.multiplicationChoices(a, b);
      assert.equal(choices.length, 4);
      assert.equal(new Set(choices).size, 4);
      assert.ok(choices.every(n => Number.isInteger(n) && n >= 0));
      assert.equal(choices.filter(n => n === a * b).length, 1);
    }
  }
}

const worker = read('sw.js');
const metadata = vm.runInNewContext(worker + '\nJSON.stringify({ CACHE_NAME, ASSETS })', { self: { addEventListener() {} } });
const { CACHE_NAME: cacheName, ASSETS: cached } = JSON.parse(metadata);
assert.equal(cacheName, 'math-symbol-quiz-v10');
cached.forEach(relative);
for (const resource of [...links, ...cached]) {
  assert.doesNotMatch(resource, /\.xlsx$/i, 'アプリで使うファイルに xlsx が含まれています');
}
const fonts = [...read('styles.css').matchAll(/url\("([^"]+)"\)/g)].map(match => match[1]);
for (const required of ['./', './index.html', './symbols.json', './keisan-map.pdf', './keisan-map.html', './keisan-map-p1.png', './keisan-map-p2.png', ...links, ...fonts, ...manifest.icons.map(icon => icon.src)]) {
  assert.ok(cached.includes(required), `キャッシュ対象に ${required} がありません`);
}
assert.match(read('app.js'), /serviceWorker\.register\('\.\/sw\.js', \{ scope: '\.\/' \}\)/);

const files = fs.readdirSync(__dirname, { recursive: true, withFileTypes: true });
for (const file of files) {
  if (!file.isFile()) continue;
  const name = path.relative(__dirname, path.join(file.parentPath, file.name));
  if (/\.pdf$/i.test(name)) assert.equal(name, 'keisan-map.pdf', '計算マップ以外のPDFが含まれています');
  if (/\.(?:html|css|js)$/i.test(name) && name !== 'validate.js') {
    assert.doesNotMatch(read(name), /(?:https?:\/\/|["'`(]\s*\/\/)[^\s"'<>]+|\bcdn\.|unpkg\.com|jsdelivr|googleapis|cloudflare|typekit|fonts\.gstatic/i, `${name} に外部参照があります`);
  }
}
console.log('検証成功。かけざん20問、記号60件、ギリシャ文字19件、通貨9件、けいさん33問・36問、アプリ名、相対パス、計算マップを含むv10のオフライン用ファイル、外部参照の有無を確認しました。');
