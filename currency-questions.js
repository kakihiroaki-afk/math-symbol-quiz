'use strict';

globalThis.CURRENCIES = [
  { symbol: '¥', reading: 'えん', country: 'にほん', region: 'jp' },
  { symbol: '$', reading: 'どる', country: 'あめりか', region: 'us' },
  { symbol: '€', reading: 'ゆーろ', country: 'よーろっぱ', region: 'eu' },
  { symbol: '£', reading: 'ぽんど', country: 'いぎりす', region: 'gb' },
  { symbol: '₩', reading: 'うぉん', country: 'かんこく', region: 'kr' },
  { symbol: '₹', reading: 'るぴー', country: 'いんど', region: 'in' },
  { symbol: '¢', reading: 'せんと', country: 'あめりか', region: 'us', note: 'どるの ちいさい おかね' },
  { symbol: '฿', reading: 'ばーつ', country: 'たい', region: 'th' },
  { symbol: '₽', reading: 'るーぶる', country: 'ろしあ', region: 'ru' }
];

function currencyFlag(region) {
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const star = '<path d="M0 -10 2.25 -3.1 9.51 -3.1 3.63 1.18 5.88 8.09 0 3.82 -5.88 8.09 -3.63 1.18 -9.51 -3.1 -2.25 -3.1Z"/>';
  const stripe = (y, height, color) => `<rect y="${y}" width="100%" height="${height}" fill="${color}"/>`;
  let width = 180;
  let art;
  switch (region) {
    case 'jp':
      art = '<circle cx="90" cy="60" r="36" fill="#bc002d"/>';
      break;
    case 'us':
      width = 228;
      art = repeat(7, i => stripe(i * 240 / 13, 120 / 13, '#b22234')) +
        '<rect width="91.2" height="64.62" fill="#3c3b6e"/>' +
        repeat(9, row => repeat(6 - row % 2, col =>
          `<g fill="white" transform="translate(${7.6 * (1 + row % 2 + 2 * col)} ${6.46 * (row + 1)}) scale(.37)">${star}</g>`));
      break;
    case 'eu':
      art = stripe(0, 120, '#003399') + repeat(12, i =>
        `<g fill="#ffcc00" transform="translate(90 60) rotate(${30 * i}) translate(0 -40) rotate(${-30 * i})">${star}</g>`);
      break;
    case 'gb':
      width = 240;
      art = stripe(0, 120, '#012169') + `
        <path stroke="white" stroke-width="24" d="M0 0L240 120M0 120L240 0"/>
        <path fill="#c8102e" d="M0 0L120 60H102L0 9ZM240 120L120 60H138L240 111ZM0 120L120 60V51L0 111ZM240 0L120 60V69L240 9Z"/>
        <path stroke="white" stroke-width="40" d="M120 0V120M0 60H240"/>
        <path stroke="#c8102e" stroke-width="24" d="M120 0V120M0 60H240"/>`;
      break;
    case 'kr':
      art = `<g transform="translate(90 60) rotate(33.69)">
        <circle r="30" fill="#0047a0"/>
        <path fill="#cd2e3a" d="M-30 0A30 30 0 0 1 30 0A15 15 0 0 0 0 0A15 15 0 0 1 -30 0"/>
        </g>` + [[33.69, -1, '000'], [33.69, 1, '111'], [-33.69, -1, '010'], [-33.69, 1, '101']]
        .map(([angle, side, breaks]) => `<g transform="translate(90 60) rotate(${angle}) scale(${side} 1)">` +
          repeat(3, i => `<path stroke="black" stroke-width="5" d="M${47.5 + i * 7.5} -15${breaks[i] === '1' ? 'v13.75m0 2.5v13.75' : 'v30'}"/>`) + '</g>').join('');
      break;
    case 'in':
      art = stripe(0, 40, '#ff9933') + stripe(80, 40, '#138808') +
        '<g stroke="#000080" transform="translate(90 60)"><circle r="17.5" fill="none" stroke-width="2"/><circle r="3" fill="#000080"/>' +
        repeat(24, i => `<path transform="rotate(${i * 15})" d="M0 0V-17"/>`) + '</g>';
      break;
    case 'th':
      art = stripe(0, 120, '#a51931') + stripe(20, 80, 'white') + stripe(40, 40, '#2d2a4a');
      break;
    case 'ru':
      art = stripe(40, 40, '#0039a6') + stripe(80, 40, '#d52b1e');
      break;
  }
  return `<svg class="currency-flag" aria-hidden="true" viewBox="0 0 ${width} 120">${art}</svg>`;
}

function currencyMap({ region, country }) {
  // 太平洋を中央に置く略図。各地域の座標はピンの先とラベルの中心。
  const regions = {
    jp: [318, 126, 389, 155, 'M302 131l6 -4 5 1 6 -6 1 -6 4 1 -2 10 -8 5 -6 -1 -4 6ZM321 110l4 -5 7 5 -7 5Z'],
    us: [562, 121, 565, 67, 'M511 100L585 100 596 108 609 104 618 103 628 92 632 99 618 114 603 128 600 137 604 148 598 145 593 137 580 138 572 143 566 149 557 141 541 139 524 133 516 123Z M408 68L422 58 446 56 460 60 458 78 442 74 426 85 411 88 427 78 410 78Z'],
    eu: [61, 98, 109, 38, 'M22 111L24 85 37 86 47 78 59 73 69 78 79 73 93 84 86 99 92 111 82 113 72 100 65 99 71 111 66 115 56 100 46 101 38 111Z'],
    gb: [36, 91, 73, 26, 'M29 97L35 91 31 85 32 80 39 80 38 86 43 92 41 96Z M28 87h3v5h-3Z'],
    kr: [295, 127, 209, 92, 'M290 121L297 122 300 129 294 132 291 127Z'],
    in: [197, 154, 149, 209, 'M175 148L185 136 189 128 199 139 218 145 226 141 220 151 211 151 202 161 196 181 190 174 184 155Z'],
    th: [242, 168, 237, 227, 'M235 159L241 157 244 164 251 162 251 170 243 171 241 180 246 187 242 187 238 179 240 170Z'],
    ru: [220, 75, 212, 26, 'M99 67L113 59 105 50 128 55 145 49 163 54 175 44 198 46 212 39 235 47 251 44 270 51 288 46 302 55 323 53 341 59 358 54 379 60 398 66 383 73 370 69 358 82 354 94 350 98 348 86 354 75 333 78 321 89 311 91 321 99 305 113 302 99 287 93 278 98 262 96 247 91 235 96 216 94 202 99 188 92 169 88 150 95 137 90 132 102 119 108 112 99 102 98 107 87 98 81Z']
  };
  const land = `
    M22 111L24 85 39 85 50 77 57 66 50 64 59 55 76 44 95 49 104 65
    133 60 185 66 282 60 321 69 306 100 307 112 299 119 298 128
    288 119 278 124 285 136 279 148 262 156 258 164 265 176 255 181
    244 173 240 179 248 194 241 192 231 170 226 157 215 151 203 161
    196 181 186 163 182 153 168 148 157 148 142 139 151 154 128 168
    122 164 110 140 98 131 104 119 83 115 76 104 66 98 69 113 57 101 43 100 36 111Z
    M7 139L22 127 39 126 59 135 70 130 91 136 103 135 112 154 124 175
    143 173 134 190 121 201 119 220 110 230 110 239 95 252 80 267 69 265
    63 245 55 227 58 213 48 188 26 190 11 182 5 167Z
    M127 224L140 219 134 244 124 249Z M200 184l4 8 -6 1Z
    M229 188L246 199 255 214 245 210Z M254 213l28 5 5 5 -29 -4Z
    M258 193L274 184 281 197 272 207 261 205Z M284 192l10 -4 -5 10 5 9 -8 -2Z
    M280 163l8 5 -4 9 -4 -5Z M288 178l8 -3 -2 9Z M281 146l3 -5 1 8 -4 4Z
    M305 200L330 206 343 218 323 215 317 210 307 211Z
    M266 242L284 235 291 226 305 225 314 233 322 219 328 237 344 253
    340 271 329 277 319 274 311 262 297 261 276 268 268 263Z
    M329 280l8 1 -5 7Z M387 267l5 13 -8 4Z M382 283l-9 15 -5 -3Z
    M24 86l5 2 -2 7 -6 1Z M8 65l12 -2 -4 6 -10 1Z
    M453 60L474 58 487 62 509 58 534 64 554 57 566 65 553 76 565 86 579 77
    587 65 603 77 614 87 633 91 617 111 596 128 598 135 570 144 564 154
    576 156 582 152 588 155 584 165 597 177 606 179 600 185 587 179 574 168
    555 163 536 144 532 151 523 135 515 124 511 100 497 92 486 83 462 80Z
    M485 49l22 -12 25 7 -17 10Z M536 37l37 -6 13 16 -26 6Z M565 57l18 -5 15 15 -14 -2Z
    M594 35L626 24 661 29 670 42 648 55 633 73 619 64 612 48Z
    M583 154l19 1 7 5 -16 -1Z M611 159l13 2 -4 4 -10 -2Z
    M599 181L620 174 641 182 656 196 678 203 687 214 680 231 667 246
    660 250 656 263 644 273 636 290 633 304 645 311 627 308 618 294
    615 267 612 242 599 229 589 207 592 193Z`;
  const [x, y] = regions[region];
  const japan = region === 'jp';
  const pin = (key, label) => {
    const [px, py, lx, ly] = regions[key];
    const w = label.length * 27 + 24;
    const red = key === 'jp';
    const dx = key === 'kr' ? -12 : red ? 10 : 0;
    return `<g>
      <path stroke="#536080" stroke-width="2.5" d="M${lx} ${ly}L${px + dx} ${py - 23}"/>
      <rect x="${lx - w / 2}" y="${ly - 20}" width="${w}" height="40" rx="15" fill="white" stroke="#aacdd9" stroke-width="2"/>
      <text x="${lx}" y="${ly + 9}" text-anchor="middle" font-size="26" font-weight="800" fill="#202f45">${label}</text>
      <g transform="translate(${px} ${py}) rotate(${dx * 2})">
        <path d="M0 0Q-14 -16 -14 -24A14 14 0 0 1 14 -24Q14 -16 0 0Z" fill="${red ? '#df3047' : '#e26a00'}" stroke="white" stroke-width="3"/>
        <circle cy="-24" r="5" fill="white"/>
      </g></g>`;
  };
  return `<svg class="currency-map" role="img" aria-label="せかいちず　${japan ? 'にほん' : 'にほん と ' + country}" viewBox="0 0 720 340">
    <g fill="#e4efca" stroke="#a1c999" stroke-width="2" stroke-linejoin="round">
      <path d="${land}"/>
      ${['ru', 'us', 'gb', 'jp'].map(key => `<path d="${regions[key][4]}"/>`).join('')}
      <path d="${regions[region][4]}" fill="#ffad32" stroke="#ed8308" stroke-width="4"/>
    </g>
    ${japan ? '' : `<path d="M318 126 Q${(318 + x) / 2} ${Math.min(126, y) - (region === 'kr' ? 78 : 92)} ${x} ${y}"
      fill="none" stroke="#7950b8" stroke-width="6" stroke-dasharray="${region === 'kr' ? '1 9' : '2 12'}" stroke-linecap="round"/>
      ${pin(region, country)}`}
    ${pin('jp', 'にほん')}
  </svg>`;
}

function currencyCards(item) {
  const card = element('section', 'currency-country');
  const flag = element('div');
  flag.innerHTML = currencyFlag(item.region);
  const copy = element('div');
  copy.append(element('p', '', 'つかっている くに'), element('h2', '', item.country));
  if (item.note) copy.append(element('p', 'currency-note', item.note));
  card.append(flag, copy);
  const map = element('div', 'currency-atlas');
  map.innerHTML = currencyMap(item);
  return [card, map];
}
