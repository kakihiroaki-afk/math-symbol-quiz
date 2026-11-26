'use strict';

const symbols = globalThis.MATH_SYMBOLS;
const levels = ['ぜんぶ', 'しょうがっこう', 'ちゅうがっこう', 'こうこう', 'だいがく'];
const storageKey = 'math-symbol-quiz-v1';
const app = document.querySelector('#app');
let level = levels[0];
try {
  const saved = localStorage.getItem(storageKey);
  if (levels.includes(saved)) level = saved;
} catch {
  // 端末の設定によって保存できないときも遊べる。
}

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function button(label, className, action) {
  const node = element('button', className, label);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function tone(name) {
  return 'tone-' + levels.indexOf(name);
}

function symbolView(item) {
  const view = element('span', 'symbol');
  if (item.no === 27 || item.no === 45) {
    view.setAttribute('role', 'img');
    view.setAttribute('aria-label', item.symbol);
    if (item.no === 27) {
      const fraction = element('span', 'fraction');
      fraction.setAttribute('aria-hidden', 'true');
      fraction.append(element('span', '', 'd'), element('span', '', 'dx'));
      view.append(fraction);
    } else {
      const vector = element('span', 'vector', Array.from(item.symbol)[0]);
      vector.setAttribute('aria-hidden', 'true');
      view.append(vector);
    }
  } else {
    view.textContent = item.symbol;
    if (item.no === 33 || item.no === 34) view.classList.add('italic');
  }
  return view;
}

function show(...nodes) {
  app.replaceChildren(...nodes);
  const title = app.querySelector('h1');
  title.tabIndex = -1;
  title.focus();
}

function filtered() {
  return symbols.filter(item => level === levels[0] || item.level === level);
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function home() {
  const hero = element('header', 'hero');
  const decoration = element('div', 'tiles');
  decoration.setAttribute('aria-hidden', 'true');
  ['＋', '√', '∞'].forEach((symbol, index) => {
    decoration.append(element('span', 'tile tone-' + (index + 1), symbol));
  });
  hero.append(decoration, element('h1', '', 'きごうで あそぼう'),
    element('p', '', 'かたちを みて、よみかたを おぼえよう。'));

  const filters = element('fieldset', 'filters');
  filters.append(element('legend', '', 'どの きごうで あそぶ？'));
  const choices = element('div', 'filters-grid');
  const count = element('p', 'count', filtered().length + 'こ');
  count.setAttribute('aria-live', 'polite');
  levels.forEach(name => {
    const label = element('label', 'filter ' + tone(name));
    const input = element('input');
    input.type = 'radio';
    input.name = 'level';
    input.checked = name === level;
    input.addEventListener('change', () => {
      level = name;
      try {
        localStorage.setItem(storageKey, level);
      } catch {
        // いま選んだ学年は画面内で使える。
      }
      count.textContent = filtered().length + 'こ';
    });
    label.append(input, element('span', '', name));
    choices.append(label);
  });
  filters.append(choices, count);

  const modes = element('section', 'modes');
  modes.append(element('h2', '', 'あそびかたを えらぼう'));
  const entries = [
    ['＋', 'きごう → よみ', 'きごうを みて、よみかたを えらぼう。', () => quiz(false)],
    ['√', 'よみ → きごう', 'よみかたを みて、きごうを えらぼう。', () => quiz(true)],
    ['∞', 'めくる たんごちょう', 'カードを めくって、よみかたを たしかめよう。', cards]
  ];
  entries.forEach(([icon, title, description, action], index) => {
    const mode = button(undefined, 'mode', action);
    const tile = element('span', 'mode-icon tone-' + (index === 2 ? 4 : index + 1), icon);
    tile.setAttribute('aria-hidden', 'true');
    const copy = element('span', 'mode-copy');
    copy.append(element('strong', '', title), element('span', '', description));
    mode.append(tile, copy);
    modes.append(mode);
  });
  show(hero, filters, modes);
}

function playHeader(title) {
  const header = element('header', 'play-header');
  header.append(button('ホーム', 'secondary', home), element('h1', '', title));
  return header;
}

function optionsFor(correct, pool) {
  const sameLevel = shuffle(pool.filter(item => item.level === correct.level));
  const otherLevels = shuffle(pool.filter(item => item.level !== correct.level));
  const options = [correct];
  for (const item of [...sameLevel, ...otherLevels]) {
    if (options.some(option => option.reading === item.reading || option.symbol === item.symbol)) continue;
    options.push(item);
    if (options.length === 4) break;
  }
  return shuffle(options);
}

function quiz(readingFirst) {
  const pool = filtered();
  const questions = shuffle(pool).slice(0, 20);
  const title = readingFirst ? 'よみ → きごう' : 'きごう → よみ';
  let index = 0;
  let score = 0;

  function question() {
    const correct = questions[index];
    const progress = element('p', 'progress', (index + 1) + 'もんめ ／ ' + questions.length + 'もん');
    const prompt = element('div', 'prompt ' + tone(correct.level));
    prompt.append(readingFirst ? element('span', 'reading', correct.reading) : symbolView(correct));
    const instruction = element('p', 'instruction', readingFirst ? 'きごうを えらんでね' : 'よみかたを えらんでね');
    const answers = element('div', 'answers');
    const feedback = element('p', 'feedback');
    feedback.setAttribute('role', 'status');
    const next = button(index === questions.length - 1 ? 'けっかを みる' : 'つぎへ', 'primary', () => {
      index++;
      if (index < questions.length) {
        question();
      } else {
        const result = element('section', 'result tone-2');
        result.append(element('h2', '', 'おしまい！'),
          element('p', '', questions.length + 'もんちゅう ' + score + 'もん せいかい'));
        show(playHeader(title), result, button('もういちど', 'primary', () => quiz(readingFirst)));
      }
    });
    next.hidden = true;
    let answered = false;
    const picks = optionsFor(correct, pool).map(item => {
      const pick = button(undefined, 'answer' + (readingFirst ? ' answer-symbol' : ''), () => {
        if (answered) return;
        answered = true;
        const right = item === correct;
        if (right) score++;
        picks.forEach(({ item: option, pick: control }) => {
          control.setAttribute('aria-disabled', 'true');
          control.tabIndex = -1;
          if (option === correct || option === item) {
            const isCorrect = option === correct;
            control.classList.add(isCorrect ? 'correct' : 'incorrect');
            control.append(element('span', 'answer-mark', isCorrect ? 'せいかい' : 'はずれ'));
          }
        });
        feedback.textContent = right ? 'せいかい！' : 'おしい！ みどりが せいかいだよ。';
        next.hidden = false;
      });
      pick.append(readingFirst ? symbolView(item) : element('span', '', item.reading));
      answers.append(pick);
      return { item, pick };
    });
    show(playHeader(title), progress, prompt, instruction, answers, feedback, next);
    progress.tabIndex = -1;
    progress.focus();
  }
  question();
}

function cards() {
  const deck = filtered();
  let index = 0;
  let flipped = false;
  const count = element('p', 'progress');
  count.setAttribute('aria-live', 'polite');
  const flip = button(undefined, 'flashcard', () => {
    flipped = !flipped;
    paintFace();
  });
  const inner = element('span', 'card-inner');
  const front = element('span', 'face front');
  const back = element('span', 'face back');
  const nav = element('nav', 'card-nav');
  nav.setAttribute('aria-label', 'カードを えらぶ');
  const previous = button('まえ', 'secondary', () => move(-1));
  const next = button('つぎ', 'primary', () => move(1));
  const tip = element('p', 'instruction', 'カードを おすと めくれるよ。');
  inner.append(front, back);
  flip.append(inner);
  nav.append(previous, next);

  function paintFace() {
    flip.classList.toggle('flipped', flipped);
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
    flip.setAttribute('aria-pressed', String(flipped));
  }

  function move(step) {
    index += step;
    const item = deck[index];
    flipped = false;
    flip.className = 'flashcard ' + tone(item.level);
    front.replaceChildren(element('span', 'card-number', String(item.no)), symbolView(item));
    const english = element('span', 'english', item.english);
    english.lang = 'en';
    back.replaceChildren(element('span', 'reading', item.reading), english);
    paintFace();
    count.textContent = (index + 1) + 'まいめ ／ ' + deck.length + 'まい';
    const focused = document.activeElement;
    previous.disabled = index === 0;
    next.disabled = index === deck.length - 1;
    if (focused === previous && previous.disabled) next.focus();
    if (focused === next && next.disabled) previous.focus();
  }
  move(0);
  show(playHeader('めくる たんごちょう'), count, flip, tip, nav);
}

home();

if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(error => {
    console.warn('オフラインの じゅんびが できませんでした。', error);
  });
}
