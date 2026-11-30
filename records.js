'use strict';

const recordPrefix = 'math-symbol-quiz-record-v1:';
// ページごとに保存先を分け、別のタブからも結果を上書きしない。
const recordKey = recordPrefix + Array.from(
  crypto.getRandomValues(new Uint32Array(4)), part => part.toString(16)
).join('-');
const sessionRecords = {};
const tokyoDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'
});

function todayInTokyo() {
  const date = Object.fromEntries(tokyoDate.formatToParts(new Date()).map(part => [part.type, part.value]));
  return date.year + '-' + date.month + '-' + date.day;
}

function recordAnswer(right, calculation) {
  const day = todayInTokyo();
  const tally = sessionRecords[day] ??= { correct: 0, answered: 0 };
  tally.answered++;
  if (right) tally.correct++;
  if (calculation) {
    const subtotal = tally.calculation ??= { correct: 0, answered: 0 };
    subtotal.answered++;
    if (right) subtotal.correct++;
  }
  savePreference(recordKey, JSON.stringify(sessionRecords));
}

function dailyTotals(calculationOnly) {
  const totals = {};

  function add(records) {
    for (const [day, counts] of Object.entries(records ?? {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
      const { correct, answered } = (calculationOnly ? counts?.calculation : counts) ?? {};
      if (!Number.isSafeInteger(correct) || !Number.isSafeInteger(answered) ||
          correct < 0 || answered < 1 || correct > answered) continue;
      const total = totals[day] ??= { correct: 0, answered: 0 };
      total.correct += correct;
      total.answered += answered;
    }
  }

  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(recordPrefix) || key === recordKey) continue;
      try {
        add(JSON.parse(localStorage.getItem(key)));
      } catch {
        // 読めない項目があっても、ほかの日の記録を表示する。
      }
    }
  } catch {
    // 保存できない端末では、いま開いているページの分を表示する。
  }
  add(sessionRecords);
  return totals;
}

function records() {
  const today = todayInTokyo();
  const [year, month] = today.split('-').map(Number);
  let firstDay = new Date(Date.UTC(year, month - 1, 1));
  let calculationOnly = false;
  const description = element('p', 'record-description', 'ぜんぶの がくねんの きろくだよ。');
  const calculationFilter = button('けいさんだけ', 'secondary', () => {
    calculationOnly = !calculationOnly;
    calculationFilter.setAttribute('aria-pressed', String(calculationOnly));
    paintMonth();
  });
  calculationFilter.setAttribute('aria-pressed', 'false');
  const recordFilters = element('div', 'record-filters');
  recordFilters.append(description, calculationFilter);
  const panel = element('section', 'calendar-panel tone-0');
  const monthTitle = element('h2', 'calendar-month');
  monthTitle.setAttribute('aria-live', 'polite');
  const toolbar = element('div', 'calendar-toolbar');
  toolbar.append(
    button('‹ まえ', 'secondary', () => moveMonth(-1)),
    monthTitle,
    button('つぎ ›', 'secondary', () => moveMonth(1))
  );
  const table = element('table', 'calendar');
  const headings = table.createTHead().insertRow();
  for (const weekday of ['にち', 'げつ', 'か', 'すい', 'もく', 'きん', 'ど']) {
    const heading = element('th', '', weekday);
    heading.scope = 'col';
    headings.append(heading);
  }
  const days = table.createTBody();
  const legend = element('p', 'calendar-legend',
    '「1/2」は 2もんの うち 1もん せいかい。いろが こいほど、せいかいが おおいよ。');

  function moveMonth(offset) {
    firstDay = new Date(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth() + offset, 1));
    paintMonth();
  }

  function paintMonth() {
    const totals = dailyTotals(calculationOnly);
    const displayYear = firstDay.getUTCFullYear();
    const displayMonth = firstDay.getUTCMonth() + 1;
    monthTitle.textContent = displayYear + 'ねん ' + displayMonth + 'がつ';
    const datePrefix = displayYear + '-' + String(displayMonth).padStart(2, '0') + '-';
    const start = firstDay.getUTCDay();
    const last = new Date(Date.UTC(displayYear, displayMonth, 0)).getUTCDate();
    days.replaceChildren();
    for (let weekStart = 1 - start; weekStart <= last; weekStart += 7) {
      const row = days.insertRow();
      for (let day = weekStart; day < weekStart + 7; day++) {
        const cell = row.insertCell();
        if (day < 1 || day > last) continue;

        const date = datePrefix + String(day).padStart(2, '0');
        const tally = totals[date];
        cell.className = 'calendar-day';
        if (date === today) cell.setAttribute('aria-current', 'date');
        cell.append(element('span', 'day-number', String(day)));
        if (tally) {
          const { correct, answered } = tally;
          const rate = Math.round(correct / answered * 100) + '％';
          cell.dataset.score = correct === 0 ? '0' : correct < 3 ? '1' : correct < 6 ? '2' : '3';
          cell.setAttribute('aria-label', day + 'にち、' + answered + 'もんちゅう ' +
            correct + 'もん せいかい、せいかいりつ ' + rate);
          cell.append(
            element('span', 'day-score', correct + '/' + answered),
            element('span', 'day-rate', rate)
          );
        } else {
          cell.setAttribute('aria-label', day + 'にち、きろく なし');
        }
      }
    }
  }

  panel.append(toolbar, table, legend);
  paintMonth();
  show(playHeader('きろく'), recordFilters, panel);
}
