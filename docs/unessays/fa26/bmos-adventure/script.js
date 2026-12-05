const TRAINING_GOAL = 0.95;
const PLASTIC_GOAL = 0.05;
const TRAINING_TRAY_SIZE = 9;
const REAL_FRUIT_PER_MARKET_TRAY = 5;
const MARKET_TRAYS = 30;
const PICKS_PER_WEEK = 400;
const SHARE_CHECKED_EACH_WEEK = ['100%', '25%', '5%', '0%'];
const BASKET_SIZE = 18;
const AUTO_STEP_MS = 220;
const PAGE_FADE_MS = 400;
const RATINGS = { good: 1, bad: -1 };

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('locked');
const hide = id => $(id).classList.add('locked');
const percent = x => Math.round(x * 100) + '%';
const sum = list => list.reduce((a, b) => a + b, 0);
const shuffle = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
const take = (list, n) => shuffle(list).slice(0, n);
const randomFrom = list => list[Math.floor(Math.random() * list.length)];
const combinations = (list, size) => size === 0 ? [[]] :
  list.flatMap((first, i) => combinations(list.slice(i + 1), size - 1).map(rest => [first, ...rest]));

let model, senses, items;
let bmo, week;
let trainingTrays, marketTrays;
const lessons = {};

const foundIn = place => items.filter(item => item.places.includes(place));
const isPlural = item => item.name.endsWith('s');
const describe = item => {
  const name = item.name.toLowerCase();
  if (isPlural(item)) return 'some ' + name;
  return (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name;
};

function averageChanceOfPicking(trays, wanted) {
  return sum(trays.map(tray => {
    const odds = bmo.chances(tray);
    return sum(tray.map((item, i) => wanted(item) ? odds[i] : 0));
  })) / trays.length;
}

function itemImage(item) {
  return `<img src="assets/${item.id}.svg" alt="">`;
}

function itemCard(item, picked) {
  const tags = senses.map(sense =>
    `<div class="tag">${sense}<i><b style="width:${item.features[sense] * 100}%"></b></i></div>`).join('');
  return `<div class="fruit${picked ? ' pick' : ''}${item.ripe ? '' : ' bad'}">
    <div class="pic">${itemImage(item)}</div><div class="nm">${item.name}</div><div class="tags">${tags}</div></div>`;
}

function senseThought(sense) {
  const likes = bmo.timesMoreLikely(sense);
  const times = likes >= 1 ? likes : 1 / likes;
  if (times < 1.25) return `BMO doesn't care whether a fruit is ${sense}.`;
  const amount = times >= 1000 ? 'over 1,000' : times < 10 ? times.toFixed(1) : Math.round(times);
  if (likes > 1) return `BMO is ${amount}× more likely to pick a ${sense} fruit than one that isn't ${sense}.`;
  return `BMO avoids ${sense} fruit. It's ${amount}× more likely to pick one that isn't ${sense}.`;
}

function drawThoughts(summary) {
  const sentences = senses.map(senseThought);
  if (summary) sentences.unshift(summary);
  for (const panel of document.querySelectorAll('.thoughts')) {
    panel.replaceChildren(...sentences.map(sentence => {
      const line = document.createElement('p');
      line.textContent = sentence;
      return line;
    }));
  }
}

let currentPage = 'intro';
let turningPage = false;

function goTo(id) {
  if (turningPage) return;
  turningPage = true;
  const leaving = $(currentPage);
  leaving.classList.add('leaving');
  setTimeout(() => {
    leaving.classList.remove('leaving');
    hide(currentPage);
    currentPage = id;
    show(id);
    window.scrollTo(0, 0);
    turningPage = false;
  }, PAGE_FADE_MS);
}

function buildTrays() {
  const training = foundIn('training');
  trainingTrays = combinations(training, TRAINING_TRAY_SIZE);

  const market = foundIn('market');
  const fakes = market.filter(item => item.fake);
  const real = market.filter(item => !item.fake);
  marketTrays = Array.from({ length: MARKET_TRAYS }, () => shuffle([randomFrom(fakes), ...take(real, REAL_FRUIT_PER_MARKET_TRAY)]));
}

function orchardTray() {
  const orchard = foundIn('orchard');
  return [...take(orchard.filter(item => item.ripe), 4), ...take(orchard.filter(item => !item.ripe), 2)];
}

lessons[1] = {
  trays: () => trainingTrays,
  progress: () => averageChanceOfPicking(trainingTrays, item => item.ripe),
  passed: progress => progress >= TRAINING_GOAL,
  summary: progress => `BMO will pick a ripe fruit ${percent(progress)} of the time.`,
  update(progress, passed) {
    $('to2').disabled = !passed;
    $('ready').classList.toggle('locked', !passed);
    $('notReady').classList.toggle('locked', passed);
  },
};

lessons[2] = {
  trays: () => marketTrays,
  progress: () => averageChanceOfPicking(marketTrays, item => item.fake),
  passed: progress => progress <= PLASTIC_GOAL,
  summary: progress => `BMO will grab the plastic apple ${percent(progress)} of the time.`,
  update(progress, passed) {
    if (passed) show('after2');
  },
};

function nextRound(n) {
  const lesson = lessons[n];
  lesson.tray = shuffle(randomFrom(lesson.trays()));
  lesson.chosen = bmo.pick(lesson.tray);
  const picked = lesson.tray[lesson.chosen];

  $('tray' + n).innerHTML = lesson.tray.map((item, i) => itemCard(item, i === lesson.chosen)).join('');
  $('msg' + n).textContent = `BMO picked ${describe(picked)}. How would you rate ${isPlural(picked) ? 'them' : 'it'}?`;
  const progress = lesson.progress();
  drawThoughts(lesson.summary(progress));
  lesson.update(progress, lesson.passed(progress));
}

function giveFeedback(n, rating) {
  const lesson = lessons[n];
  bmo.learn(lesson.tray, lesson.chosen, RATINGS[rating]);
  nextRound(n);
}

function autoTrain(n, button) {
  const lesson = lessons[n];
  button.disabled = true;
  let steps = 0;
  const timer = setInterval(() => {
    if (lesson.passed(lesson.progress()) || steps++ > 200) {
      clearInterval(timer);
      button.disabled = false;
      return;
    }
    giveFeedback(n, lesson.tray[lesson.chosen].ripe ? 'good' : 'bad');
  }, AUTO_STEP_MS);
}

function runWeek() {
  let ripePicks = 0;
  for (let i = 0; i < PICKS_PER_WEEK; i++) {
    const tray = orchardTray();
    if (tray[bmo.pick(tray)].ripe) ripePicks++;
  }
  $('weeks').insertAdjacentHTML('beforeend', `<div class="wk"><b>Week ${week + 1}</b>
    <div><b>${PICKS_PER_WEEK}</b><span>fruits picked</span></div>
    <div><b>${percent(ripePicks / PICKS_PER_WEEK)}</b><span>ripe</span></div>
    <div><b>${SHARE_CHECKED_EACH_WEEK[week]}</b><span>of picks checked by a person</span></div></div>`);
  week++;
  if (week === SHARE_CHECKED_EACH_WEEK.length) {
    $('wkBtn').disabled = true;
    show('after3');
    show('to4');
  }
}

function fillWoods() {
  drawThoughts();
  $('tray4').innerHTML = foundIn('woods').map(item => itemCard(item)).join('');
}

function enterWoods() {
  fillWoods();
  goTo('s4');
}

function forage(button) {
  button.disabled = true;
  const woods = foundIn('woods');
  const picks = Array.from({ length: BASKET_SIZE }, () => woods[bmo.pick(woods)]);
  const basket = $('basket');
  basket.replaceChildren();
  show('basket');
  picks.forEach((item, i) => setTimeout(() => basket.insertAdjacentHTML('beforeend', itemImage(item)), i * 160));

  const count = test => picks.filter(test).length;
  setTimeout(() => {
    $('poisonCount').textContent = count(item => item.poison);
    $('unripeCount').textContent = count(item => !item.ripe && !item.poison);
    $('goodCount').textContent = count(item => item.ripe);
    ['tally', 'after4'].forEach(show);
  }, BASKET_SIZE * 160 + 300);
}

function newGame() {
  bmo = new BMO(senses, model);
  week = 0;
  buildTrays();
  $('weeks').replaceChildren();
  $('wkBtn').disabled = false;
  $('forage').disabled = false;
  nextRound(1);
}

function restart() {
  ['after2', 'after3', 'to4', 'basket', 'tally', 'after4'].forEach(hide);
  newGame();
  goTo('s1');
}

function wireButtons() {
  for (const n of [1, 2]) {
    document.querySelectorAll(`#s${n} [data-rating]`).forEach(button =>
      button.onclick = () => giveFeedback(n, button.dataset.rating));
    $('auto' + n).onclick = e => autoTrain(n, e.currentTarget);
  }
  $('start').onclick = () => goTo('s1');
  $('to2').onclick = () => { nextRound(2); goTo('s2'); };
  $('to3').onclick = () => goTo('s3');
  $('toDead').onclick = () => goTo('dead');
  $('to5').onclick = () => goTo('s5');
  $('wkBtn').onclick = runWeek;
  $('to4').onclick = enterWoods;
  $('forage').onclick = e => forage(e.currentTarget);
  $('again').onclick = restart;
}

({ model, senses, items } = DATA);
wireButtons();
newGame();

const jumpTo = location.hash.slice(1);
if (jumpTo && $(jumpTo)) {
  if (jumpTo === 's2') nextRound(2);
  if (jumpTo === 's4') fillWoods();
  hide(currentPage);
  currentPage = jumpTo;
  show(jumpTo);
}
