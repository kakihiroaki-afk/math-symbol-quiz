const fs = require('node:fs');
const path = require('node:path');

const levels = ['しょうがっこう', 'ちゅうがっこう', 'こうこう', 'だいがく'];
const levelFor = no => levels[no <= 9 ? 0 : no <= 23 ? 1 : no <= 47 ? 2 : 3];
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const write = (file, data) => fs.writeFileSync(path.join(__dirname, file), data);

function readTsv() {
  const [header, ...lines] = read('readings-60.tsv').replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  if (header !== 'no\tsymbol\treading\tenglish\tnote') throw new Error('TSV の列が違います');
  return lines.map((line, index) => {
    const [no, symbol, reading, english, note, ...extra] = line.split('\t');
    if (no !== String(index + 1) || !symbol || !reading || !english || note === undefined || extra.length) {
      throw new Error(`TSV の ${index + 2} 行目を確認してください`);
    }
    return { no: Number(no), symbol, reading, english, level: levelFor(Number(no)) };
  });
}

if (require.main === module) {
  const source = process.argv[2] || 'readings-60.tsv';
  if (!['readings-60.tsv', 'symbols.json'].includes(source) || process.argv.length > 3) {
    throw new Error('node sync_symbols.js [readings-60.tsv|symbols.json]');
  }
  const rows = source === 'symbols.json' ? JSON.parse(read(source)) : readTsv();
  if (!Array.isArray(rows) || rows.length !== 60) throw new Error('記号は 60 件必要です');
  const json = JSON.stringify(rows, null, 2);
  write('symbols.json', json + '\n');
  write('symbols.js', '// sync_symbols.js で生成\nglobalThis.MATH_SYMBOLS = ' + json + ';\n');
}

module.exports = { readTsv };
