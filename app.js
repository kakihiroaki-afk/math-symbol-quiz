'use strict';

const symbols = globalThis.MATH_SYMBOLS;
const examples = globalThis.MATH_EXAMPLES;
const calcQuestions = globalThis.CALC_QUESTIONS;
const exampleLabels = {
  calculation: 'けいさんで つかう',
  geometry: 'ずけいを かくときに つかう',
  logic: 'わけや きまりを かくときに つかう',
  sets: 'なかまを かくときに つかう'
};
const levels = ['ぜんぶ', 'しょうがっこう', 'ちゅうがっこう', 'こうこう', 'だいがく'];
const storageKey = 'math-symbol-quiz-v1';
const soundKey = 'math-symbol-quiz-sound-v1';
const app = document.querySelector('#app');
const savedLevel = loadPreference(storageKey);
let level = levels.includes(savedLevel) ? savedLevel : levels[0];
let soundEnabled = loadPreference(soundKey) !== 'off';
let audioContext;

function loadPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 端末の設定によって保存できないときも遊べる。
  }
}

async function unlockAudio() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!soundEnabled || !Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state !== 'running') await audioContext.resume();
    return audioContext;
  } catch {
    // 音を出せないときは、画面の表示だけで知らせる。
  }
}

async function playAnswerSound(right) {
  const context = await unlockAudio();
  if (!context || !soundEnabled) return;
  const start = context.currentTime + .01;
  const frequencies = right ? [659.25, 880] : [175, 130];
  const spacing = right ? .105 : .12;
  const peak = right ? .13 : .06;
  const duration = right ? .19 : .11;
  frequencies.forEach((frequency, index) => {
    const time = start + index * spacing;
    const note = context.createOscillator();
    const volume = context.createGain();
    note.type = right ? 'sine' : 'triangle';
    note.frequency.value = frequency;
    volume.gain.setValueAtTime(0, time);
    volume.gain.linearRampToValueAtTime(peak, time + .012);
    volume.gain.exponentialRampToValueAtTime(.001, time + duration - .01);
    note.connect(volume);
    volume.connect(context.destination);
    note.start(time);
    note.stop(time + duration);
  });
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

function filtered(items = symbols) {
  return items.filter(item => level === levels[0] || item.level === level);
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function modeButton(icon, color, title, description, action) {
  const mode = button(undefined, 'mode', action);
  const tile = element('span', 'mode-icon tone-' + color, icon);
  tile.setAttribute('aria-hidden', 'true');
  const copy = element('span', 'mode-copy');
  copy.append(element('strong', '', title), element('span', '', description));
  mode.append(tile, copy);
  return mode;
}

function home() {
  const hero = element('header', 'hero');
  const tools = element('div', 'home-tools');
  const map = element('a', 'map-link tone-2', '計算マップ');
  map.href = './keisan-map.pdf';
  map.target = '_blank';
  map.rel = 'noopener';
  map.setAttribute('aria-label', '計算マップ（PDFを新しいタブで開く）');
  map.insertAdjacentHTML('afterbegin', `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
    <path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15"/>
  </svg>`);
  const sound = button(undefined, 'secondary', () => {
    soundEnabled = !soundEnabled;
    savePreference(soundKey, soundEnabled ? 'on' : 'off');
    paintSound();
    if (soundEnabled) unlockAudio();
  });
  sound.setAttribute('aria-label', 'おと');
  function paintSound() {
    sound.textContent = soundEnabled ? 'おと オン' : 'おと オフ';
    sound.setAttribute('aria-pressed', String(soundEnabled));
  }
  paintSound();
  tools.append(map, button('きろく', 'secondary', records), sound);
  const decoration = element('div', 'tiles');
  decoration.setAttribute('aria-hidden', 'true');
  ['＋', '√', '∞'].forEach((symbol, index) => {
    decoration.append(element('span', 'tile tone-' + (index + 1), symbol));
  });
  hero.append(tools, decoration, element('h1', '', '計算ゲーム'),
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
      savePreference(storageKey, level);
      count.textContent = filtered().length + 'こ';
    });
    label.append(input, element('span', '', name));
    choices.append(label);
  });
  filters.append(choices, count);

  const modes = element('section', 'modes');
  modes.append(element('h2', '', 'あそびかたを えらぼう'));
  const entries = [
    ['∞', 4, 'めくる たんごちょう', 'カードを めくって、よみかたを たしかめよう。', cards],
    ['＋', 1, 'きごう → よみ', 'きごうを みて、よみかたを えらぼう。', () => quiz('symbol')],
    ['√', 2, 'よみ → きごう', 'よみかたを みて、きごうを えらぼう。', () => quiz('reading')],
    ['×', 2, 'かけざん', 'おさらと りんごで かけざんを みてみよう。', multiplicationLevels],
    ['＝', 3, 'けいさん', 'けいさんして、こたえを えらぼう。', calculationLevels],
    ['α', 4, 'ぐりしゃの よみ', 'きごうと よみかたを あわせよう。', greekQuiz],
    ['$', 0, 'おかねの きごう', 'おかねの きごうと くにを おぼえよう。', currencyQuiz]
  ];
  modes.append(...entries.map(entry => modeButton(...entry)));
  show(hero, filters, modes);
}

function playHeader(title) {
  const header = element('header', 'play-header');
  header.append(button('ホーム', 'secondary', home), element('h1', '', title));
  return header;
}

function calculationLevels() {
  const modes = element('section', 'modes');
  modes.append(
    element('h2', '', 'れべるを えらぼう'),
    modeButton('1', 1, 'れべる1', 'ことばを よんで けいさん', () => quiz('calculation')),
    modeButton('2', 3, 'れべる2', 'しきだけで けいさん', calcLevelTwoQuiz)
  );
  show(playHeader('けいさん'), modes);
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

function showHanamaru() {
  const flower = element('span', 'hanamaru');
  flower.setAttribute('aria-hidden', 'true');
  const stamp = element('span', 'hanamaru-stamp');
  for (let turn = 0; turn < 360; turn += 60) {
    const petal = element('span', 'hanamaru-petal');
    petal.style.setProperty('--turn', turn + 'deg');
    stamp.append(petal);
  }
  flower.append(stamp);
  app.append(flower);
  setTimeout(() => flower.remove(), 950);
}

function quiz(mode) {
  const calculation = mode === 'calculation';
  const readingFirst = mode === 'reading';
  const pool = filtered(calculation ? calcQuestions : symbols);
  const questions = shuffle(pool).slice(0, calculation ? 8 : 20).map(item => ({
    item, readingFirst, options: calculation ? item.choices : optionsFor(item, pool)
  }));
  const title = calculation ? 'けいさん' : readingFirst ? 'よみ → きごう' : 'きごう → よみ';
  if (questions.length === 0) {
    show(playHeader(title), element('p', 'result tone-0',
      'この がくねんには もんだいが ないよ。もどって がくねんを えらびなおしてね。'));
    return;
  }
  playQuiz(title, questions, () => quiz(mode), { calculation });
}

function greekQuiz() {
  playQuiz('ぐりしゃの よみ', greekRound(), greekQuiz, { greek: true });
}

function currencyQuiz() {
  const pool = globalThis.CURRENCIES;
  const questions = shuffle(pool).map(item => ({ item, options: optionsFor(item, pool) }));
  playQuiz('おかねの きごう', questions, currencyQuiz, { currency: true });
}

function calcLevelTwoQuiz() {
  playQuiz('けいさん れべる2', calcLevelTwoRound(), calcLevelTwoQuiz,
    { calculation: true, formulaOnly: true });
}

function greekPrompt(item, readingFirst) {
  const face = element('span', 'greek-prompt');
  const uppercase = item.symbol === item.symbol.toUpperCase();
  face.append(
    readingFirst ? element('span', 'reading', item.reading) : symbolView(item),
    element('span', 'greek-case', uppercase ? 'おおもじ' : 'こもじ')
  );
  return face;
}

function playQuiz(title, questions, restart, { calculation = false, formulaOnly = false, greek = false, currency = false } = {}) {
  let index = 0;
  let score = 0;

  function question() {
    const { item, options, readingFirst } = questions[index];
    const correct = calculation ? item.answer : item;
    const instruction = calculation ? 'こたえを えらんでね' :
      readingFirst ? 'きごうを えらんでね' : 'よみかたを えらんでね';
    const progress = element('p', 'progress', (index + 1) + 'もんめ ／ ' + questions.length + 'もん');
    const color = currency ? 'tone-0' : greek ? 'tone-4' : formulaOnly ? 'tone-3' : tone(item.level);
    const prompt = element('div', 'prompt ' + color);
    if (calculation) {
      const promptClass = formulaOnly ? 'calculation-prompt formula' : 'calculation-prompt';
      prompt.append(element('span', promptClass, item.prompt));
    } else if (currency) {
      prompt.append(element('span', 'currency-symbol', item.symbol));
    } else if (greek) {
      prompt.append(greekPrompt(item, readingFirst));
    } else {
      prompt.append(readingFirst ? element('span', 'reading', item.reading) : symbolView(item));
    }
    const instructionText = element('p', 'instruction', instruction);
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
        show(playHeader(title), result, button('もういちど', 'primary', restart));
      }
    });
    next.hidden = true;
    let answered = false;
    const picks = options.map(option => {
      const pick = button(undefined, 'answer' + (readingFirst ? ' answer-symbol' : ''), () => {
        if (answered) return;
        answered = true;
        const right = option === correct;
        if (right) {
          score++;
          showHanamaru();
        }
        playAnswerSound(right);
        recordAnswer(right, calculation);
        next.hidden = false;
        if (currency) {
          instructionText.remove();
          answers.remove();
          prompt.classList.add('currency-solved');
          feedback.classList.add('currency-feedback', right ? 'right' : 'wrong');
          feedback.textContent = (right ? 'せいかい！ ' : 'おしい！ ') +
            item.symbol + ' は ' + item.reading + (right ? '' : ' だよ');
          feedback.after(...currencyCards(item));
          next.focus({ preventScroll: true });
          window.scrollTo(0, 0);
          return;
        }
        picks.forEach(({ option: choice, pick: control }) => {
          control.setAttribute('aria-disabled', 'true');
          control.tabIndex = -1;
          if (choice === correct || choice === option) {
            const isCorrect = choice === correct;
            control.classList.add(isCorrect ? 'correct' : 'incorrect');
            control.append(element('span', 'answer-mark', isCorrect ? 'せいかい' : 'はずれ'));
          }
        });
        feedback.textContent = right ? 'せいかい！' : 'おしい！ みどりが せいかいだよ。';
      });
      pick.append(readingFirst ? symbolView(option) :
        element('span', '', calculation ? option : option.reading));
      answers.append(pick);
      return { option, pick };
    });
    show(playHeader(title), progress, prompt, instructionText, answers, feedback, next);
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
    const [category, example, explanation] = examples[item.no];
    const usage = element('span', 'usage');
    usage.append(element('span', 'usage-label', exampleLabels[category]),
      element('span', 'example', example), element('span', 'example-explanation', explanation));
    back.replaceChildren(element('span', 'reading', item.reading), usage, english);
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

// Safari でもユーザー操作中に音を出す準備を始める。
document.addEventListener('click', unlockAudio, { capture: true });
home();

if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(error => {
    console.warn('オフラインの じゅんびが できませんでした。', error);
  });
}
