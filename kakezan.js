'use strict';

const multiplicationTables = [[2, 5], [3, 4]];

function multiplicationSet(tables) {
  const [first, second] = shuffle(tables);
  return shuffle([1, 2, 3, 4, 5]).map((b, i) => ({ a: i % 2 ? second : first, b }));
}

function multiplicationChoices(a, b) {
  const n = a * b;
  const others = new Set([n - a, n + a, a + b, n - 1, n + 1]);
  others.delete(n);
  return shuffle([n, ...shuffle(others).slice(0, 3)]);
}

// Each apple occupies its own 28 by 28 square inside the plate.
function plateMarkup(a, count) {
  const rows = a <= 2 ? [a] : [Math.ceil(a / 2), Math.floor(a / 2)];
  const apples = rows.map((size, row) => Array.from({ length: size }, (_, i) => {
    const x = 55 + (i - (size - 1) / 2) * 30;
    const y = 46 + (row - (rows.length - 1) / 2) * 30;
    return `<g class="apple" transform="translate(${x} ${y})">
      <circle r="14" fill="#ffda44" opacity="0"/>
      <path d="M0 -6l-2 -7" stroke="#72432d" stroke-width="2.5"/>
      <path d="M0 -7Q1 -15 10 -13Q8 -6 0 -7" fill="#36843c"/>
      <path d="M0 -6C-16 -13 -14 8 -6 12Q-4 13 0 12Q4 13 6 12C14 8 16 -13 0 -6" fill="#ee4137" stroke="#bd2926" stroke-width="1.4"/>
      <path d="M-6 -3q-2 1 -2 5" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
    </g>`;
  }).join('')).join('');
  return `<div class="plate"><svg viewBox="0 0 110 92" role="img" aria-label="りんご ${a}こ">
    <rect x="1" y="1" width="108" height="90" rx="41" fill="white" stroke="#c8bfcf" stroke-width="2"/>
    <rect x="6" y="6" width="98" height="80" rx="36" fill="#fff9ef" stroke="#ede4db"/>
    ${apples}</svg></div>`.repeat(count);
}

function multiplicationHeader(title) {
  const header = playHeader(title);
  header.firstChild.textContent = 'おうち';
  return header;
}

function multiplicationLevels() {
  const modes = element('section', 'modes');
  modes.append(element('h2', '', 'れべるを えらぼう'));
  multiplicationTables.forEach((tables, i) => {
    modes.append(modeButton(String(i + 1), i + 1, 'れべる' + (i + 1),
      tables.join('のだん と ') + 'のだん　×1 から ×5', () => playMultiplication(tables)));
  });
  show(multiplicationHeader('かけざん'), modes);
}

function jumpLine(a, b) {
  const line = element('div', 'jump-line');
  const frog = element('span', 'frog', '🐸');
  for (let i = 0; i <= b; i++) {
    const mark = element('span', 'jump-mark', i * a);
    mark.style.left = i * 100 / b + '%';
    line.append(mark);
  }
  line.append(frog);
  return { line, jump(i) {
    const arc = element('span', 'jump-arc');
    arc.style.left = (i - 1) * 100 / b + '%';
    arc.style.width = 100 / b + '%';
    line.append(arc);
    frog.style.left = i * 100 / b + '%';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frog.animate({ transform: ['translateY(0)', 'translateY(-32px)', 'translateY(0)'] }, 400);
    }
  }};
}

function playMultiplication(tables, rounds = multiplicationSet(tables)) {
  let index = 0;
  let score = 0;

  function step(number) {
    const { a, b } = rounds[index];
    const total = a * b;
    const formula = a + ' × ' + b;
    const solved = formula + ' = ' + total;
    const title = ['みてみよう', 'いっこ ふえると？', 'もんだい'][number - 1];
    const board = element('section', 'multiply');
    const plates = element('div', 'plates');
    const equation = element('p', 'product', formula);
    const next = button('つぎへ', 'primary', () => {
      if (number < 3) return step(number + 1);
      if (++index < rounds.length) return step(1);
      const result = element('section', 'result tone-2');
      result.append(element('h2', '', 'おしまい！'),
        element('p', '', rounds.length + 'もんちゅう ' + score + 'もん せいかい'));
      show(multiplicationHeader('かけざん'), result,
        button('もういちど', 'primary', () => playMultiplication(tables)));
    });
    board.append(element('p', 'round', (index + 1) + 'かいめ ／ ' + rounds.length + 'かい'));
    if (number === 1) {
      let count = 0;
      const sums = element('p', 'skip-count');
      sums.setAttribute('aria-live', 'polite');
      const { line, jump } = jumpLine(a, b);
      const add = button('おさらを ふやす', 'primary', () => {
        if (count >= b) return;
        plates.insertAdjacentHTML('beforeend', plateMarkup(a, 1));
        sums.textContent += (count ? '・' : '') + a * ++count;
        jump(count);
        if (count === b) {
          equation.textContent = solved;
          add.disabled = true;
          add.replaceWith(next);
          next.focus({ preventScroll: true });
        }
      });
      board.append(equation, element('p', 'caption', a + 'こ のった おさらが ' + b + 'まい'),
        plates, line, sums, add);
    } else if (number === 2) {
      plates.innerHTML = plateMarkup(a, b - 1);
      const previous = total - a;
      equation.textContent = solved;
      const addition = element('p', 'addition', previous + ' + ' + a + ' = ' + total);
      board.append(element('p', 'previous', a + ' × ' + (b - 1) + ' = ' + previous),
        plates, addition, equation, next);
      addition.hidden = equation.hidden = next.hidden = true;
      setTimeout(() => {
        if (!board.isConnected) return;
        plates.insertAdjacentHTML('beforeend', plateMarkup(a, 1));
        plates.lastChild.classList.add('incoming');
        plates.lastChild.append(element('span', 'plus-badge', '+' + a));
        addition.hidden = equation.hidden = next.hidden = false;
      }, 750);
    } else {
      plates.innerHTML = plateMarkup(a, b);
      equation.textContent = formula + ' = ？';
      const answers = element('div', 'answers');
      const feedback = element('p', 'caption');
      feedback.setAttribute('role', 'status');
      let first = true;
      let done = false;
      let timer;
      const hint = button('かぞえて みる', 'secondary', () => {
        hint.disabled = true;
        const apples = plates.querySelectorAll('.apple');
        let i = 0;
        function countOne() {
          if (!board.isConnected || done) return;
          if (i) apples[i - 1].classList.remove('lit');
          if (i === total) {
            hint.disabled = false;
            return;
          }
          apples[i++].classList.add('lit');
          feedback.textContent = i + 'こ';
          timer = setTimeout(countOne, 500);
        }
        countOne();
      });
      hint.hidden = next.hidden = true;
      for (const choice of multiplicationChoices(a, b)) {
        const pick = button(String(choice), 'answer', () => {
          if (done) return;
          const right = choice === total;
          if (first) {
            recordAnswer(right, true);
            if (right) score++;
            first = false;
          }
          playAnswerSound(right);
          if (!right) {
            pick.classList.add('incorrect');
            hint.hidden = false;
            if (!hint.disabled) feedback.textContent = 'もういちど！';
            return;
          }
          done = true;
          clearTimeout(timer);
          plates.querySelector('.lit')?.classList.remove('lit');
          for (const option of answers.children) option.disabled = true;
          pick.classList.add('correct');
          hint.hidden = true;
          feedback.textContent = 'せいかい！';
          equation.textContent = solved;
          showHanamaru();
          next.hidden = false;
          next.focus({ preventScroll: true });
        });
        answers.append(pick);
      }
      board.append(plates, equation, answers, feedback, hint, next);
    }
    show(multiplicationHeader(title), board);
    window.scrollTo(0, 0);
  }
  step(1);
}
