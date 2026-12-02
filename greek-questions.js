'use strict';

// 記号のよみ候補.xlsx の「記号リスト」で「入れる」の19件。
const GREEK_LETTERS = [
  ['α', 'アルファ'], ['β', 'ベータ'], ['γ', 'ガンマ'], ['δ', 'デルタ'],
  ['ε', 'イプシロン'], ['θ', 'シータ'], ['λ', 'ラムダ'], ['μ', 'ミュー'],
  ['π', 'パイ'], ['ρ', 'ロー'], ['σ', 'シグマ'], ['φ', 'ファイ'],
  ['ψ', 'プサイ'], ['ω', 'オメガ'], ['Γ', 'ガンマ'], ['Δ', 'デルタ'],
  ['Σ', 'シグマ'], ['Φ', 'ファイ'], ['Ω', 'オメガ']
].map(([symbol, reading]) => ({ symbol, reading }));

const similarGreekShapes = ['θφΦ', 'ρσ', 'μω', 'γλ'];

function greekRound() {
  const uppercase = shuffle(GREEK_LETTERS.filter(item => item.symbol === item.symbol.toUpperCase()));
  const round = [uppercase[0]];
  for (const item of shuffle(GREEK_LETTERS)) {
    if (round.some(pick => pick.reading === item.reading)) continue;
    round.push(item);
    if (round.length === 8) break;
  }
  return shuffle(round).map((item, index) => ({
    item, options: greekOptionsFor(item), readingFirst: index % 2 === 1
  }));
}

function greekOptionsFor(correct) {
  const options = [correct];
  for (const item of shuffle(GREEK_LETTERS)) {
    if (options.some(option => option.reading === item.reading ||
      similarGreekShapes.some(group => group.includes(option.symbol) && group.includes(item.symbol)))) continue;
    options.push(item);
    if (options.length === 4) break;
  }
  return shuffle(options);
}
