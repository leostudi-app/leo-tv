/* LEO core logic — pure functions, no DOM. Shared by index.html and the Node tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; // Node (tests)
  else {
    root.LeoCore = api; // Browser
    // Elements with the hidden attribute must really disappear: CSS display rules were overriding it,
    // leaving an invisible layer over the video that swallowed taps on phones.
    if (typeof document !== 'undefined' && document.head) {
      const fix = document.createElement('style');
      fix.textContent = '[hidden]{display:none!important}';
      document.head.appendChild(fix);
    }
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STORAGE_KEY = 'leo.v1';
  const HISTORY_LEN = 10; // rolling window used to judge mastery
  const MASTERY = 0.8; // 80% first-try accuracy unlocks the next level

  const BASIC_SHAPES = ['circle', 'square', 'triangle', 'star'];
  const EXTRA_SHAPES = ['heart', 'rectangle', 'diamond', 'oval', 'hexagon', 'pentagon', 'semicircle'];
  const ROUND_TYPES = ['findNumber', 'countIt', 'findShape', 'shapeFit', 'drumCount', 'goal'];

  // The games on the menu; each cycles through its round types.
  const GAMES = [
    { id: 'balloons', name: 'Number Balloons', types: ['findNumber'] },
    { id: 'goal', name: 'Score a Goal', types: ['goal'] },
    { id: 'count', name: 'Count & Drum', types: ['countIt', 'drumCount'] },
    { id: 'shapes', name: 'Shape Hunt', types: ['findShape'] },
    { id: 'puzzle', name: 'Shape Puzzle', types: ['shapeFit'] },
    { id: 'jigsaw', name: 'Jigsaw', types: ['jigsaw'] }, // one 10-piece picture per game
    { id: 'penalty', name: 'Penalty Shootout', types: ['penalty'] }, // just for fun
    { id: 'tune', name: 'Copy My Tune', types: ['simon'] }, // memory + music
    { id: 'animals', name: 'Animal Sounds', types: ['animal'] },
    { id: 'order', name: 'Number Order', types: ['order'] },
    { id: 'build', name: 'Shape Builder', types: ['build'] }, // one colour per layer
    { id: 'pairs', name: 'Memory Pairs', types: ['pairs'] },
    { id: 'hide', name: 'Hide & Seek', types: ['hide'] }, // find the puppy family
    { id: 'fire', name: 'Fire Rescue', types: ['fire'] }, // drive the fire engine, spray the fires
    { id: 'race', name: 'Race Day', types: ['race'] }, // jump the cones, win the race
    { id: 'letters', name: 'First Letters', types: ['letterStart'] }, // which letter does the picture start with?
    { id: 'spell', name: 'Spell It', types: ['spell'] }, // tap the letters in order
    { id: 'planets', name: 'Space Trip', types: ['planet'] }, // find the planet, fly the rocket there
    { id: 'oddone', name: 'Odd One Out', types: ['oddOne'] },
    { id: 'pattern', name: 'What Comes Next?', types: ['pattern'] },
    { id: 'more', name: 'More or Less', types: ['moreLess'] },
    { id: 'colours', name: 'Colours', types: ['colour'] }, // Little and Middle
    { id: 'clock', name: 'Tell the Time', types: ['clock'] }, // Middle and Big
    { id: 'coins', name: 'Coin Shop', types: ['coins'] }, // Middle and Big
    { id: 'trace', name: 'Letter Tracing', types: ['trace'] }, // touch screens only
    { id: 'rhyme', name: 'Rhyme Time', types: ['rhyme'] }, // Little
    { id: 'match', name: 'Big & Little Letters', types: ['caseMatch'] } // on TVs, in place of Letter Tracing
  ];

  // Shape Builder: each picture is built layer by layer; every layer is one shape in one colour.
  // Boxes are [x, y, width, height] on a 200 x 200 board.
  const COLOURS = { red: '#e63946', blue: '#2a7de1', green: '#2fbf71', yellow: '#ffc93c', purple: '#8a5cf6',
    orange: '#ff9a3c', pink: '#ff7eb6', black: '#2b2118', brown: '#8d5a2b' };
  const BUILDS = [
    { name: 'house', layers: [
      { shape: 'square', colour: 'red', boxes: [[40, 95, 120, 95]] },
      { shape: 'triangle', colour: 'blue', boxes: [[28, 30, 144, 68]] },
      { shape: 'rectangle', colour: 'yellow', boxes: [[86, 132, 28, 58]] },
      { shape: 'square', colour: 'green', boxes: [[52, 110, 26, 26], [122, 110, 26, 26]] }] },
    { name: 'car', layers: [
      { shape: 'rectangle', colour: 'red', boxes: [[16, 100, 168, 52]] },
      { shape: 'rectangle', colour: 'blue', boxes: [[56, 60, 88, 42]] },
      { shape: 'circle', colour: 'black', boxes: [[34, 130, 44, 44], [122, 130, 44, 44]] },
      { shape: 'circle', colour: 'yellow', boxes: [[166, 110, 16, 16]] }] },
    { name: 'rocket', layers: [
      { shape: 'rectangle', colour: 'blue', boxes: [[74, 62, 52, 112]] },
      { shape: 'triangle', colour: 'red', boxes: [[74, 16, 52, 48]] },
      { shape: 'triangle', colour: 'orange', boxes: [[46, 132, 30, 44], [124, 132, 30, 44]] },
      { shape: 'circle', colour: 'yellow', boxes: [[86, 84, 28, 28]] }] },
    { name: 'tree', layers: [
      { shape: 'rectangle', colour: 'brown', boxes: [[86, 118, 28, 72]] },
      { shape: 'circle', colour: 'green', boxes: [[40, 20, 120, 112]] },
      { shape: 'circle', colour: 'red', boxes: [[68, 52, 18, 18], [112, 44, 18, 18], [98, 86, 18, 18]] }] },
    { name: 'train', layers: [
      { shape: 'rectangle', colour: 'red', boxes: [[10, 92, 84, 58], [106, 92, 84, 58]] },
      { shape: 'square', colour: 'yellow', boxes: [[30, 102, 26, 26], [126, 102, 26, 26]] },
      { shape: 'rectangle', colour: 'black', boxes: [[150, 60, 16, 32]] },
      { shape: 'circle', colour: 'black', boxes: [[18, 138, 30, 30], [56, 138, 30, 30], [114, 138, 30, 30], [152, 138, 30, 30]] }] },
    { name: 'boat', layers: [
      { shape: 'rectangle', colour: 'brown', boxes: [[26, 132, 148, 40]] },
      { shape: 'rectangle', colour: 'black', boxes: [[96, 26, 8, 106]] },
      { shape: 'triangle', colour: 'red', boxes: [[106, 34, 62, 92]] },
      { shape: 'triangle', colour: 'yellow', boxes: [[38, 58, 54, 68]] }] },
    { name: 'castle', layers: [
      { shape: 'rectangle', colour: 'purple', boxes: [[50, 92, 100, 98]] },
      { shape: 'rectangle', colour: 'pink', boxes: [[18, 64, 40, 126], [142, 64, 40, 126]] },
      { shape: 'triangle', colour: 'blue', boxes: [[12, 18, 52, 46], [136, 18, 52, 46]] },
      { shape: 'rectangle', colour: 'brown', boxes: [[84, 142, 32, 48]] },
      { shape: 'star', colour: 'yellow', boxes: [[86, 52, 28, 28]] }] },
    { name: 'flower', layers: [
      { shape: 'rectangle', colour: 'green', boxes: [[96, 104, 8, 88]] },
      { shape: 'heart', colour: 'green', boxes: [[106, 136, 30, 26], [64, 150, 30, 26]] },
      { shape: 'circle', colour: 'pink', boxes: [[80, 8, 40, 40], [118, 36, 40, 40], [104, 76, 40, 40], [56, 76, 40, 40], [42, 36, 40, 40]] },
      { shape: 'circle', colour: 'yellow', boxes: [[78, 42, 44, 44]] }] },
    { name: 'robot', layers: [
      { shape: 'rectangle', colour: 'red', boxes: [[56, 76, 88, 70]] },
      { shape: 'square', colour: 'blue', boxes: [[68, 18, 64, 56]] },
      { shape: 'circle', colour: 'yellow', boxes: [[80, 32, 16, 16], [104, 32, 16, 16]] },
      { shape: 'rectangle', colour: 'black', boxes: [[68, 148, 22, 42], [110, 148, 22, 42]] },
      { shape: 'heart', colour: 'pink', boxes: [[86, 96, 28, 24]] }] },
    { name: 'bus', layers: [
      { shape: 'rectangle', colour: 'yellow', boxes: [[14, 70, 172, 82]] },
      { shape: 'square', colour: 'blue', boxes: [[28, 82, 28, 28], [66, 82, 28, 28], [104, 82, 28, 28]] },
      { shape: 'rectangle', colour: 'red', boxes: [[146, 82, 26, 60]] },
      { shape: 'circle', colour: 'black', boxes: [[34, 134, 36, 36], [126, 134, 36, 36]] }] }
  ];
  const BUILD_SHAPES = ['square', 'rectangle', 'triangle', 'circle', 'star', 'heart'];

  /*
   * How each game changes with the level. 1 Little (3-5) is the original game; 2 Middle (5-7); 3 Big (7-9).
   * Number games: Middle finds numbers to 20 and adds within 20; Big does times tables and taking away within 20.
   */
  const LEVEL_SPEC = {
    1: { options: 3, countMax: null, drumMax: 5, allShapes: false, simon: [2, 2, 3, 3, 4], order: { lengths: [3, 3, 4, 4, 5], max: null, spread: false },
      pairs: [3, 3, 4, 5, 6], peek: [0.6, 0.5, 0.42, 0.34, 0.28], clue: true, keeperSave: 0.25, jigGuide: 0.22,
      fire: [{ total: 2, atOnce: 1 }, { total: 3, atOnce: 1 }, { total: 3, atOnce: 2 }, { total: 4, atOnce: 2 }, { total: 5, atOnce: 2 }],
      race: { length: 4200, gap: 750, rounds: [{ cones: 3, speed: 1 }, { cones: 3, speed: 1 }, { cones: 4, speed: 1.05 }, { cones: 4, speed: 1.05 }, { cones: 5, speed: 1.1 }] } },
    2: { options: 3, countMax: 15, drumMax: 8, allShapes: true, simon: [3, 3, 4, 4, 5], order: { lengths: [4, 4, 5, 5, 6], max: 20, spread: false },
      pairs: [4, 5, 6, 6, 8], peek: [0.45, 0.38, 0.32, 0.26, 0.2], clue: true, keeperSave: 0.3, jigGuide: 0.1,
      fire: [{ total: 3, atOnce: 1 }, { total: 4, atOnce: 2 }, { total: 5, atOnce: 2 }, { total: 5, atOnce: 2 }, { total: 6, atOnce: 3 }],
      race: { length: 4800, gap: 700, rounds: [{ cones: 4, speed: 1.05 }, { cones: 4, speed: 1.1 }, { cones: 5, speed: 1.1 }, { cones: 5, speed: 1.15 }, { cones: 6, speed: 1.2 }] } },
    3: { options: 4, countMax: 20, drumMax: 10, allShapes: true, simon: [4, 5, 5, 6, 7], order: { lengths: [5, 5, 6, 6, 6], max: 100, spread: true },
      pairs: [6, 8, 8, 8, 8], peek: [0.32, 0.26, 0.2, 0.16, 0.12], clue: false, keeperSave: 0.35, jigGuide: 0,
      fire: [{ total: 4, atOnce: 2 }, { total: 5, atOnce: 2 }, { total: 6, atOnce: 3 }, { total: 7, atOnce: 3 }, { total: 8, atOnce: 3 }],
      race: { length: 5400, gap: 700, rounds: [{ cones: 5, speed: 1.15 }, { cones: 5, speed: 1.2 }, { cones: 6, speed: 1.25 }, { cones: 6, speed: 1.3 }, { cones: 6, speed: 1.3 }] } }
  };
  const levelOf = (state) => clampLevel(state && state.settings ? state.settings.level : 1);
  function levelSpec(stateOrLevel) {
    return LEVEL_SPEC[typeof stateOrLevel === 'object' ? levelOf(stateOrLevel) : clampLevel(stateOrLevel)];
  }
  const atRound = (list, i) => list[Math.min(Math.max(0, i), list.length - 1)];
  // The Little level's settings under their original names.
  const PAIRS_SIZES = LEVEL_SPEC[1].pairs; // Memory Pairs: pairs per board, growing across a game

  // LEO makes each noise himself; art for every animal lives in index.html.
  const ANIMALS = {
    dog: 'Woof! Woof!', cat: 'Meow!', pig: 'Oink! Oink!', cow: 'Moooo!',
    sheep: 'Baa! Baa!', duck: 'Quack! Quack!', frog: 'Ribbit! Ribbit!', lion: 'Roar!',
    hen: 'Cluck! Cluck!', horse: 'Neigh!', mouse: 'Squeak! Squeak!', monkey: 'Ooh ooh! Aah aah!',
    bird: 'Tweet! Tweet!', bee: 'Buzz! Buzz!', snake: 'Hiss! Hiss!', goat: 'Maa! Maa!'
  };
  const ORDER_LENGTHS = LEVEL_SPEC[1].order.lengths;

  // Letter games: every word has a picture in index.html (WORD_ART).
  const SPELL_WORDS = {
    1: ['cat', 'dog', 'pig', 'cow', 'sun', 'hat', 'bus', 'egg', 'cup', 'bed', 'car', 'key', 'hen', 'fox', 'bat', 'ant',
      'bee', 'owl', 'bug', 'web', 'net', 'map', 'pan', 'pot', 'jam', 'box', 'bag', 'van', 'jet', 'log', 'nut', 'pen',
      'fan', 'bun', 'zip', 'leg', 'ear', 'eye', 'mop', 'tap', 'six'],
    2: ['duck', 'frog', 'fish', 'moon', 'star', 'cake', 'tree', 'ball', 'boat', 'kite', 'lion', 'bear', 'goat', 'crab',
      'seal', 'deer', 'worm', 'bird', 'ship', 'sock', 'shoe', 'hand', 'foot', 'bell', 'drum', 'coat', 'gift', 'lamp',
      'milk', 'nest', 'ring', 'tent', 'leaf', 'corn', 'pear', 'book', 'bone', 'door', 'wolf', 'fork'],
    3: ['apple', 'sheep', 'train', 'house', 'robot', 'rocket', 'banana', 'flower', 'rainbow', 'castle', 'pencil', 'planet',
      'tiger', 'zebra', 'snake', 'horse', 'mouse', 'panda', 'rabbit', 'monkey', 'turtle', 'spider', 'penguin', 'giraffe',
      'octopus', 'whale', 'carrot', 'cheese', 'orange', 'lemon', 'pizza', 'teddy', 'guitar', 'clock', 'chair', 'window',
      'balloon', 'candle', 'snowman', 'umbrella']
  };
  const LETTER_WORDS = [...new Set(SPELL_WORDS[1].concat(SPELL_WORDS[2], SPELL_WORDS[3]))];
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const VOWELS = ['A', 'E', 'I', 'O', 'U'];
  const up = (w) => w.toUpperCase();

  /** Letter round. Little/Middle: the word's first letter. Big: the missing letter inside a longer word. */
  function letterRound(state, rng = Math.random) {
    const level = levelOf(state), n = LEVEL_SPEC[level].options;
    if (level === 3) {
      const pool = SPELL_WORDS[3], word = pool[Math.floor(rng() * pool.length)];
      const gap = 1 + Math.floor(rng() * (word.length - 2)); // never the first or last letter
      const target = up(word[gap]);
      // Wrong choices that look like real spellings: vowels for vowels, sound-alikes for consonants.
      const alike = { C: ['K', 'S'], K: ['C'], S: ['C', 'Z'], N: ['M'], M: ['N'], B: ['D', 'P'], D: ['B', 'T'], P: ['B'], T: ['D'], L: ['R'], R: ['L', 'W'], W: ['R'], H: ['N'], E: ['A', 'I'] };
      const near = VOWELS.includes(target) ? VOWELS : (alike[target] || []).concat(ALPHABET);
      const others = [...new Set(near.filter((l) => l !== target))];
      const options = shuffle([target, ...others.slice(0, Math.min(2, others.length)), ...shuffle(others.slice(2), rng)].slice(0, n), rng);
      return { type: 'letterStart', skill: 'letters', ask: 'missing', word, gap, target, options, noStats: true };
    }
    const word = pickWeighted(LETTER_WORDS, state.stats.letters || {}, rng);
    const target = up(word[0]);
    const firsts = [...new Set(LETTER_WORDS.map((w) => up(w[0])))];
    return { type: 'letterStart', skill: 'letters', ask: 'first', word, target, options: makeOptions(target, firsts, n, rng), statKey: word };
  }

  /** Spell It: the letters to tap (shuffled, plus decoys at Middle/Big) and whether the word is shown faintly to copy. */
  function spellRound(level, rng = Math.random, used = []) {
    const lv = clampLevel(level), skip = [].concat(used || []);
    const fresh = SPELL_WORDS[lv].filter((w) => !skip.includes(w)), pool = fresh.length ? fresh : SPELL_WORDS[lv];
    const word = pool[Math.floor(rng() * pool.length)];
    const extras = lv === 1 ? 0 : lv === 2 ? 1 : 2;
    const decoys = shuffle(ALPHABET.filter((l) => !up(word).includes(l)), rng).slice(0, extras);
    let tray = shuffle(up(word).split('').concat(decoys), rng);
    for (let i = 0; i < 5 && tray.join('') === up(word); i++) tray = shuffle(tray, rng); // never already spelt
    return { word, tray, guide: lv === 1 };
  }
  /** The letter wanted next, or null when the word is spelt. */
  function nextSpellLetter(word, typed) {
    return typed < word.length ? up(word[typed]) : null;
  }

  // Space Trip: the Sun, the eight planets in order, and the Moon.
  const SPACE = [
    { id: 'sun', name: 'the Sun', look: "It's a big, hot star!", fact: 'The Sun is a star. It keeps us warm!' },
    { id: 'mercury', name: 'Mercury', fact: 'Mercury is the closest planet to the Sun.' },
    { id: 'venus', name: 'Venus', fact: 'Venus is the hottest planet.' },
    { id: 'earth', name: 'Earth', look: "It's blue and green!", fact: 'Earth is our home!' },
    { id: 'mars', name: 'Mars', look: "It's red!", fact: 'Mars is the red planet.' },
    { id: 'jupiter', name: 'Jupiter', look: "It's the biggest, with stripes!", fact: 'Jupiter is the biggest planet.' },
    { id: 'saturn', name: 'Saturn', look: 'It has rings!', fact: 'Saturn has beautiful rings.' },
    { id: 'uranus', name: 'Uranus', fact: 'Uranus spins on its side.' },
    { id: 'neptune', name: 'Neptune', fact: 'Neptune is the farthest planet from the Sun.' },
    { id: 'moon', name: 'the Moon', look: "It's grey and bumpy!", fact: 'The Moon goes round the Earth.' }
  ];
  const PLANETS = SPACE.slice(1, 9).map((p) => p.id); // in order from the Sun
  const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  const spaceName = (id) => SPACE.find((p) => p.id === id).name;
  const capital = (t) => t[0].toUpperCase() + t.slice(1);
  const SPACE_QUIZ = {
    1: ['sun', 'moon', 'earth', 'mars', 'jupiter', 'saturn'].map((id) => {
      const p = SPACE.find((x) => x.id === id);
      return { q: `Can you find ${p.name}? ${p.look}`, a: id };
    }),
    2: [
      { q: 'Find the red planet!', a: 'mars' }, { q: 'Find the planet with rings!', a: 'saturn' },
      { q: 'Find the planet we live on!', a: 'earth' }, { q: 'Find the biggest planet!', a: 'jupiter' },
      { q: 'Find the star that keeps us warm!', a: 'sun' }, { q: 'Find the Moon!', a: 'moon' },
      ...['mercury', 'venus', 'uranus', 'neptune'].map((id) => ({ q: `Can you find ${spaceName(id)}?`, a: id }))
    ],
    3: [
      { q: 'Which planet is closest to the Sun?', a: 'mercury' }, { q: 'Which planet is the hottest?', a: 'venus' },
      { q: 'Which planet is farthest from the Sun?', a: 'neptune' }, { q: 'Which planet spins on its side?', a: 'uranus' },
      { q: 'Which planet has a giant storm called the Great Red Spot?', a: 'jupiter' }, { q: 'Which planet is the smallest?', a: 'mercury' },
      { q: 'Which planet has the biggest rings?', a: 'saturn' }, { q: 'Which planet comes after Earth?', a: 'mars' },
      { q: 'Which planet comes before Earth?', a: 'venus' },
      ...PLANETS.map((id, i) => ({ q: `Which planet is ${ORDINAL[i]} from the Sun?`, a: id }))
    ]
  };
  /** A Space Trip question; prev (last question asked) is never asked twice in a row. */
  function planetRound(level, rng = Math.random, prev = null) {
    const lv = clampLevel(level), bank = SPACE_QUIZ[lv].filter((x) => x.q !== prev);
    const { q, a } = bank[Math.floor(rng() * bank.length)];
    const pool = lv === 1 ? ['sun', 'moon', 'earth', 'mars', 'jupiter', 'saturn'] : lv === 2 ? SPACE.map((p) => p.id) : PLANETS;
    const fact = SPACE.find((p) => p.id === a).fact;
    return { type: 'planet', skill: 'space', q, target: a, fact, options: makeOptions(a, pool, LEVEL_SPEC[lv].options, rng), labels: lv > 1, noStats: true };
  }

  const SIMON_PADS = 4;

  const JIGSAW_COLS = 5;
  const JIGSAW_ROWS = 2;
  const JIGSAW_PIECES = JIGSAW_COLS * JIGSAW_ROWS;
  // Original pictures drawn in index.html (symbols #pic0..#pic3).
  const PUZZLES = [
    { name: '{name} playing football', done: '{name} is playing football!' }, // {name}: the child's name
    { name: 'a birthday party', done: "It's a birthday party!" },
    { name: 'the bottom of the sea', done: "It's under the sea!" },
    { name: 'a rocket in space', done: "It's a rocket in space!" },
    { name: 'a farm', done: "It's a farm!" },
    { name: 'a snowy day', done: "It's a snowy day!" },
    { name: 'the jungle', done: "It's the jungle!" },
    { name: 'a fire engine', done: "It's a fire engine!" }
  ];

  // Prize videos chosen by Leo's dad; editable in the grown-ups area.
  // Video N plays after game N (Number Balloons first ... Number Order tenth).
  const DEFAULT_VIDEOS = ['nEUTY8n2iZo', 'XcTvDcJt058', 'uaEcjl_jO9w', 'S-lkBBl-KG4', 'oVL8CvA5NIs',
    'uFs-T_iq6lc', '64FUWQMZakY', 'd3XW_lvBRVw', 'PfpLAqAtjnI', 'EW6cIIRayXc',
    'eEV_z7kXO6c', 'GHpyJ5svbgM',
    '6dWXexP_WMk', 'KzSamG3CwLU', 'fdGWRq1dVBA']; // Hide & Seek, Fire Rescue, Race Day
  // Earlier built-in lists: a device still on one of these (never customised) moves to the full list.
  const OLD_DEFAULT_LISTS = [DEFAULT_VIDEOS.slice(0, 5).join(), DEFAULT_VIDEOS.slice(0, 10).join(), DEFAULT_VIDEOS.slice(0, 12).join()];

  // Original collectable friends (no third-party characters).
  const FRIENDS = [
    { name: 'Zuzu', colour: '#ff7eb6', ears: 'round' },
    { name: 'Pom', colour: '#ffb84d', ears: 'pointy' },
    { name: 'Wiggle', colour: '#7ad66b', ears: 'antenna' },
    { name: 'Bop', colour: '#5fb8ff', ears: 'round' },
    { name: 'Tiko', colour: '#b48cff', ears: 'pointy' },
    { name: 'Mimo', colour: '#ff6b6b', ears: 'antenna' },
    { name: 'Fizz', colour: '#3fd4c4', ears: 'round' },
    { name: 'Nubs', colour: '#f2d24b', ears: 'pointy' },
    { name: 'Loopy', colour: '#ff9a62', ears: 'antenna' },
    { name: 'Bimble', colour: '#8fa8ff', ears: 'round' },
    { name: 'Squish', colour: '#e57ee0', ears: 'pointy' },
    { name: 'Tumble', colour: '#9be15d', ears: 'antenna' }
  ];

  /** Difficulty: 1 Little (3-5), 2 Middle (5-7), 3 Big (7-9). */
  /** 0–100 as words: 3 → 'three', 47 → 'forty-seven'. Anything else stays as digits. */
  const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numberWord(n) {
    if (!Number.isInteger(n) || n < 0 || n > 100) return String(n);
    if (n === 100) return 'one hundred';
    if (n < 20) return ONES[n];
    return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  }
  function clampLevel(level) {
    const n = Number(level);
    return n === 2 || n === 3 ? n : 1;
  }

  function puzzleText(text, name) {
    return String(text).replace(/\{name\}/g, name);
  }

  function defaultState(level = 1) {
    return {
      version: 5,
      settings: { starsPerReward: 5, tvMinutes: 4, videoIds: DEFAULT_VIDEOS.slice(), pin: null, level: clampLevel(level) },
      stars: 0,
      rewardsEarned: 0,
      friends: [], // indexes into FRIENDS
      nextVideo: 0,
      nextPuzzle: 0,
      stats: { numbers: {}, shapes: {}, animals: {}, letters: {} }, // item -> { right, tries }
      wardrobe: [], // dress-up items won (ids from WARDROBE)
      wear: { hat: null, face: null }, // what the host is wearing
      world: 0, // world pieces collected, all time
      lastTreat: null, // the wheel never lands on the same reward twice running
      history: { numbers: [], shapes: [], animals: [], letters: [] } // rolling first-try results (true/false)
    };
  }

  /** Merge stored data over defaults so new fields survive upgrades. */
  function normaliseState(raw, level = 1) {
    const base = defaultState(level);
    if (!raw || typeof raw !== 'object') return base;
    const settings = { ...base.settings, ...(raw.settings || {}) };
    settings.level = clampLevel(settings.level);
    if (!Array.isArray(settings.videoIds) || settings.videoIds.length === 0) settings.videoIds = DEFAULT_VIDEOS.slice();
    // v2: 8 games x (play + 4 min prize) is about an hour. Move the old 10-minute default to 4.
    if ((raw.version || 1) < 2 && settings.tvMinutes === 10) settings.tvMinutes = 4;
    // v3/v4: more built-in videos. Only replace a list nobody has customised (exactly an old built-in list).
    if ((raw.version || 1) < 5 && OLD_DEFAULT_LISTS.includes(settings.videoIds.join())) settings.videoIds = DEFAULT_VIDEOS.slice();
    return {
      ...base,
      ...raw,
      version: base.version,
      settings,
      stats: { ...base.stats, ...(raw.stats || {}) },
      history: { ...base.history, ...(raw.history || {}) }
    };
  }

  function loadState(storage, key = STORAGE_KEY, level = 1) {
    try {
      const text = storage && storage.getItem(key);
      return normaliseState(text ? JSON.parse(text) : null, level);
    } catch (err) {
      // Corrupt or blocked storage: start fresh rather than crash the child's game.
      if (typeof console !== 'undefined') console.warn('[LEO] could not load progress', err);
      return defaultState(level);
    }
  }

  function saveState(storage, state, key = STORAGE_KEY) {
    try {
      if (storage) storage.setItem(key, JSON.stringify(state));
      return true;
    } catch (err) {
      if (typeof console !== 'undefined') console.warn('[LEO] could not save progress', err);
      return false;
    }
  }

  /** Accepts watch, youtu.be, shorts, embed and youtube-kids links, or a bare 11-char id. */
  function extractYouTubeId(input) {
    if (typeof input !== 'string') return null;
    const s = input.trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    const m = s.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }

  function parseVideoList(text) {
    if (typeof text !== 'string') return [];
    const ids = text.split(/[\s,]+/).map(extractYouTubeId).filter(Boolean);
    return [...new Set(ids)];
  }

  function clampInt(value, min, max, fallback) {
    const n = Number.parseInt(value, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function accuracy(list) {
    if (!list || list.length === 0) return 0;
    return list.filter(Boolean).length / list.length;
  }

  function isMastered(state, skill) {
    const h = state.history[skill] || [];
    return h.length >= HISTORY_LEN && accuracy(h) >= MASTERY;
  }

  function numberMax(state) {
    return isMastered(state, 'numbers') ? 10 : 5;
  }

  function shapePool(state) {
    return isMastered(state, 'shapes') ? BASIC_SHAPES.concat(EXTRA_SHAPES) : BASIC_SHAPES.slice();
  }

  /** Returns a new state; firstTry decides mastery, any answer is still praised in the UI. */
  function recordAnswer(state, skill, item, firstTry) {
    if (!state.stats[skill]) throw new Error(`Unknown skill: ${skill}`);
    const key = String(item);
    const prev = state.stats[skill][key] || { right: 0, tries: 0 };
    const history = (state.history[skill] || []).concat(Boolean(firstTry)).slice(-HISTORY_LEN);
    return {
      ...state,
      stats: { ...state.stats, [skill]: { ...state.stats[skill], [key]: { right: prev.right + (firstTry ? 1 : 0), tries: prev.tries + 1 } } },
      history: { ...state.history, [skill]: history }
    };
  }

  /** Weak or unseen items are picked more often. */
  function pickWeighted(items, stats, rng) {
    const weights = items.map((it) => {
      const s = stats[String(it)];
      if (!s || s.tries === 0) return 3;
      return 1 + 3 * (1 - s.right / s.tries);
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** Target plus distinct distractors from the pool, shuffled. */
  function makeOptions(target, pool, count, rng) {
    const others = shuffle(pool.filter((x) => x !== target), rng).slice(0, count - 1);
    return shuffle([target, ...others], rng);
  }

  function range(a, b) {
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }

  /** Answers near the right one (never below 1), so a wrong pick is a sensible slip. */
  function nearOptions(target, count, rng, extra = []) {
    const cands = [...new Set(extra.concat([target - 1, target + 1, target - 2, target + 2, target + 10, target - 10]))]
      .filter((x) => x >= 1 && x !== target);
    return shuffle([target, ...shuffle(cands, rng).slice(0, count - 1)], rng);
  }

  /** A sum for the number games at Middle (adding within 20) and Big (times tables, taking away within 20). */
  function sumRound(type, level, rng) {
    const n = SPEC_OPTIONS(level);
    if (level === 2) {
      const a = 1 + Math.floor(rng() * 10), b = 1 + Math.floor(rng() * Math.min(10, 20 - a));
      return { type, skill: 'numbers', ask: 'plus', a, b, target: a + b, options: nearOptions(a + b, n, rng), noStats: true };
    }
    if (type === 'findNumber') {
      const a = 2 + Math.floor(rng() * 9), b = 2 + Math.floor(rng() * 9);
      return { type, skill: 'numbers', ask: 'times', a, b, target: a * b, options: nearOptions(a * b, n, rng, [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b]), noStats: true };
    }
    const a = 11 + Math.floor(rng() * 10), b = 2 + Math.floor(rng() * 9);
    return { type, skill: 'numbers', ask: 'minus', a, b, target: a - b, options: nearOptions(a - b, n, rng), noStats: true };
  }
  const SPEC_OPTIONS = (level) => LEVEL_SPEC[level].options;

  function makeRound(type, state, rng = Math.random) {
    const level = levelOf(state), spec = LEVEL_SPEC[level];
    const nums = range(1, numberMax(state));
    switch (type) {
      case 'findNumber':
      case 'goal': {
        if (level === 3 || (level === 2 && type === 'goal')) return sumRound(type, level, rng);
        if (level === 2) {
          const pool = range(1, 20), target = pool[Math.floor(rng() * pool.length)];
          return { type, skill: 'numbers', target, options: nearOptions(target, spec.options, rng), noStats: target > 10 };
        }
        const target = pickWeighted(nums, state.stats.numbers, rng);
        return { type, skill: 'numbers', target, options: makeOptions(target, nums, 3, rng) };
      }
      case 'countIt': {
        if (spec.countMax) {
          const pool = range(6, spec.countMax), target = pool[Math.floor(rng() * pool.length)];
          return { type, skill: 'numbers', target, options: nearOptions(target, spec.options, rng), thing: shuffle(['ball', 'apple', 'star', 'note'], rng)[0], noStats: true };
        }
        const target = pickWeighted(nums, state.stats.numbers, rng);
        return { type, skill: 'numbers', target, options: makeOptions(target, nums, 3, rng), thing: shuffle(['ball', 'apple', 'star', 'note'], rng)[0] };
      }
      case 'drumCount': {
        const small = level === 1 ? range(1, Math.min(5, numberMax(state))) : range(3, spec.drumMax); // beats get hard to count past 5 for little ones
        const target = pickWeighted(small, state.stats.numbers, rng);
        return { type, skill: 'numbers', target, options: level === 1 ? makeOptions(target, small, 3, rng) : nearOptions(target, spec.options, rng), noStats: target > 10 };
      }
      case 'findShape':
      case 'shapeFit': {
        const pool = spec.allShapes ? BASIC_SHAPES.concat(EXTRA_SHAPES) : shapePool(state);
        const target = pickWeighted(pool, state.stats.shapes, rng);
        return { type, skill: 'shapes', target, options: makeOptions(target, pool, spec.options, rng) };
      }
      case 'animal': {
        const pool = Object.keys(ANIMALS);
        const target = pickWeighted(pool, state.stats.animals || {}, rng);
        return { type, skill: 'animals', target, sound: ANIMALS[target], options: makeOptions(target, pool, spec.options, rng) };
      }
      case 'letterStart': return letterRound(state, rng);
      case 'planet': return planetRound(levelOf(state), rng);
      case 'oddOne': return oddOneRound(levelOf(state), rng);
      case 'pattern': return patternRound(levelOf(state), rng);
      case 'moreLess': return moreLessRound(levelOf(state), rng);
      case 'colour': return colourRound(levelOf(state), rng);
      case 'clock': return clockRound(levelOf(state), rng);
      case 'coins': return coinRound(levelOf(state), rng);
      case 'rhyme': return rhymeRound(levelOf(state), rng);
      case 'caseMatch': return caseMatchRound(levelOf(state), rng);
      default:
        throw new Error(`Unknown round type: ${type}`);
    }
  }

  /** What a question asks, so the same question isn't asked twice in one game. */
  function roundKey(r) {
    if (!r) return '';
    if (r.key) return r.key; // the newer games say what makes a question different
    if (r.q) return r.q; // Space Trip: the question text
    if (r.ask && r.a != null) return `${r.a}${r.ask}${r.b}`; // sums
    if (r.word) return `${r.ask || ''}:${r.word}`; // letter games
    return `${r.type}:${r.target}`;
  }
  /** Makes rounds until one hasn't been asked yet in this game. If every question has been used
   *  (Little's 4 shapes in a 5-question game), it still never asks the same one twice in a row. */
  function freshRound(make, asked, tries = 40) {
    const last = asked[asked.length - 1];
    let r = make(), fallback = null;
    for (let i = 0; i < tries && asked.includes(roundKey(r)); i++) {
      if (!fallback && roundKey(r) !== last) fallback = r;
      r = make();
    }
    if (asked.includes(roundKey(r)) && roundKey(r) === last && fallback) return fallback;
    return r;
  }

  // Menu order, grouped by kind of game (rows of 6 on TV, 3 on phones). GAMES keeps its order so each game keeps its prize video.
  const MENU = ['balloons', 'goal', 'count', 'order', 'more', 'pattern', // numbers
    'clock', 'coins', // time and money
    'letters', 'spell', 'trace', 'match', 'rhyme', // letters and sounds (trace on touch screens, match on TVs)
    'shapes', 'puzzle', 'build', 'colours', // shapes and colours
    'oddone', 'jigsaw', 'pairs', 'tune', // thinking, memory and music
    'animals', 'planets', 'hide', 'fire', 'race', 'penalty']; // the world around us, adventures

  /** Round type for a given game and round number (0-based). */
  function roundTypeFor(gameId, roundIndex) {
    const game = GAMES.find((g) => g.id === gameId);
    if (!game) throw new Error(`Unknown game: ${gameId}`);
    return game.types[roundIndex % game.types.length];
  }

  /** Rotates through activities so the same game never repeats back to back. */
  function nextRoundType(previous, rng = Math.random) {
    const choices = ROUND_TYPES.filter((t) => t !== previous);
    return choices[Math.floor(rng() * choices.length)];
  }

  /** Tray order for a new jigsaw: shuffled, never already in solved order. */
  function jigsawOrder(n = JIGSAW_PIECES, rng = Math.random) {
    const solved = range(0, n - 1);
    if (n < 2) return solved;
    let order = shuffle(solved, rng);
    for (let i = 0; i < 5 && order.every((v, k) => v === k); i++) order = shuffle(solved, rng);
    if (order.every((v, k) => v === k)) order = solved.slice(1).concat(0); // rotate as a last resort
    return order;
  }

  /** Pure placement check: a piece belongs in the slot with the same index. */
  function placePiece(placed, piece, slot) {
    if (!Number.isInteger(piece) || !Number.isInteger(slot)) throw new Error('piece and slot must be integers');
    if (placed.includes(piece) || piece !== slot) return { ok: false, placed };
    return { ok: true, placed: placed.concat(piece) };
  }

  function isJigsawDone(placed, n = JIGSAW_PIECES) {
    return new Set(placed).size >= n;
  }

  /** Picture to use next, advancing so the puzzles rotate. */
  function takeNextPuzzle(state) {
    const i = (Number.isInteger(state.nextPuzzle) ? state.nextPuzzle : 0) % PUZZLES.length;
    return { state: { ...state, nextPuzzle: (i + 1) % PUZZLES.length }, puzzle: i };
  }

  /** Random tune of pad indexes; never the same pad three times running. */
  function simonSequence(len, pads = SIMON_PADS, rng = Math.random) {
    if (!Number.isInteger(len) || len < 1) throw new Error('len must be a positive integer');
    const seq = [];
    while (seq.length < len) {
      const p = Math.floor(rng() * pads);
      if (seq.length >= 2 && seq[seq.length - 1] === p && seq[seq.length - 2] === p) continue;
      seq.push(p);
    }
    return seq;
  }

  function simonLength(roundIndex, level = 1) {
    return atRound(levelSpec(level).simon, roundIndex);
  }

  /** 'wrong' as soon as an input differs, 'done' when the whole tune matches, else 'continue'. */
  function checkSimon(seq, inputs) {
    for (let i = 0; i < inputs.length; i++) if (inputs[i] !== seq[i]) return 'wrong';
    return inputs.length >= seq.length ? 'done' : 'continue';
  }

  /**
   * Where the goalie dives (0 left, 1 middle, 2 right). Saves are rare so it stays fun:
   * never on the first shot, never twice in a row, otherwise about one in four.
   */
  function keeperDive(shot, { firstShot = false, lastSaved = false, level = 1 } = {}, rng = Math.random) {
    if (![0, 1, 2].includes(shot)) throw new Error('shot must be 0, 1 or 2');
    const save = !firstShot && !lastSaved && rng() < levelSpec(level).keeperSave;
    if (save) return shot;
    const others = [0, 1, 2].filter((x) => x !== shot);
    return others[Math.floor(rng() * others.length) % others.length];
  }

  /**
   * Number Order round: consecutive numbers to put smallest-first, shown shuffled.
   * Starts at 1 until numbers are mastered, then can start anywhere up to 10.
   */
  function orderRound(roundIndex, state, rng = Math.random) {
    const spec = levelSpec(state).order;
    const len = atRound(spec.lengths, roundIndex);
    let numbers;
    if (spec.spread) { // Big: any numbers up to 100, not next to each other
      const picked = new Set();
      while (picked.size < len) picked.add(1 + Math.floor(rng() * spec.max));
      numbers = [...picked].sort((a, b) => a - b);
    } else {
      const top = spec.max || numberMax(state);
      const start = top > 5 ? 1 + Math.floor(rng() * (top - len + 1)) : 1;
      numbers = range(start, start + len - 1);
    }
    let shuffled = shuffle(numbers, rng);
    if (shuffled.every((v, i) => v === numbers[i])) shuffled = numbers.slice(1).concat(numbers[0]);
    return { numbers, shuffled };
  }

  /** The number that should be tapped next, or null when the row is complete. */
  function nextInOrder(numbers, placed) {
    return placed.length < numbers.length ? numbers[placed.length] : null;
  }

  /** Three choices for a build layer: the right piece, the same shape in another colour, another shape in the same colour. */
  function buildOptions(layer, rng = Math.random) {
    const colours = Object.keys(COLOURS).filter((c) => c !== layer.colour);
    const shapes = BUILD_SHAPES.filter((s) => s !== layer.shape);
    const opts = [
      { shape: layer.shape, colour: layer.colour },
      { shape: layer.shape, colour: colours[Math.floor(rng() * colours.length)] },
      { shape: shapes[Math.floor(rng() * shapes.length)], colour: layer.colour }
    ];
    return shuffle(opts, rng);
  }

  /** Shuffled memory cards: `pairs` different items, each appearing twice. */
  function memoryDeck(pairs, items, rng = Math.random) {
    if (!Number.isInteger(pairs) || pairs < 1 || pairs > items.length) throw new Error('bad number of pairs');
    const chosen = shuffle(items, rng).slice(0, pairs);
    return shuffle(chosen.concat(chosen), rng);
  }

  function isPair(deck, i, j) {
    return i !== j && deck[i] !== undefined && deck[i] === deck[j];
  }

  // Hide & Seek: an original puppy family hides around the garden, showing less of themselves each round.
  const HIDERS = ['Pip', 'Mum', 'Dad', 'Tilly', 'Cousin Bo'];
  const HIDE_SPOTS = ['tree', 'bush', 'chimney', 'window', 'car'];
  const HIDE_PEEK = LEVEL_SPEC[1].peek; // share of the peek still showing, round by round

  /** Who hides where this round: never the same spot or hider twice running. */
  function hideRound(roundIndex, prev = null, rng = Math.random, level = 1, used = []) {
    const pick = (list, not) => { const pool = list.filter((x) => x !== not); return pool[Math.floor(rng() * pool.length)]; };
    const fresh = HIDERS.filter((h) => !used.includes(h)); // everyone hides once before anyone hides again
    return {
      hider: fresh.length ? pick(fresh, prev && prev.hider) || fresh[0] : pick(HIDERS, prev && prev.hider),
      spot: pick(HIDE_SPOTS, prev && prev.spot),
      peek: atRound(levelSpec(level).peek, roundIndex),
      clue: levelSpec(level).clue
    };
  }

  // Fire Rescue: fires pop up in the windows of a street; drive to each one and spray it out.
  const FIRE_COLS = 5; // buildings along the street
  const FIRE_FLOORS = 2; // window rows per building
  const FIRE_ROUNDS = LEVEL_SPEC[1].fire;

  function fireRoundPlan(roundIndex, level = 1) {
    return atRound(levelSpec(level).fire, roundIndex);
  }

  /** A window for the next fire: never one already burning, and not the last one put out. */
  function nextFire(active, last = null, rng = Math.random) {
    const busy = new Set(active.map((f) => `${f.col},${f.floor}`));
    if (last) busy.add(`${last.col},${last.floor}`);
    const free = [];
    for (let col = 0; col < FIRE_COLS; col++) for (let floor = 0; floor < FIRE_FLOORS; floor++) if (!busy.has(`${col},${floor}`)) free.push({ col, floor });
    return free.length ? free[Math.floor(rng() * free.length)] : null;
  }

  // Race Day: one-button racing. Jump the cones in LEO's lane; races get longer and busier.
  const RACE_LENGTH = LEVEL_SPEC[1].race.length; // track units from start line to finish (Little)
  // Cones stay well apart (a full jump plus time to get ready) so it's fair with a TV remote's small delay.
  const RACE_ROUNDS = LEVEL_SPEC[1].race.rounds;

  function raceRoundPlan(roundIndex, level = 1) {
    const r = levelSpec(level).race;
    return { ...atRound(r.rounds, roundIndex), length: r.length, gap: r.gap };
  }

  /** Cone positions along the track: sorted, clear of the start and finish, and at least `gap` apart. */
  function raceObstacles(count, length = RACE_LENGTH, rng = Math.random, gap = 750) {
    const first = 800, last = length - 350;
    const slack = Math.max(0, (last - first) - gap * (count - 1));
    const offsets = Array.from({ length: count }, () => rng() * slack).sort((a, b) => a - b);
    return offsets.map((o, i) => Math.round(first + o + gap * i));
  }

  /*
   * Reward wheel: after each game a spin picks one treat. 'clip' needs funny clips available and
   * 'video' needs a grown-up's prize video, so those slices only appear when they can play.
   */
  const TREATS = [
    { id: 'celebrate', name: 'Celebration', say: "It's a celebration!" },
    { id: 'toybox', name: 'Toy box', say: "It's toy time!" },
    { id: 'dressup', name: 'Dress up', say: "It's dress up time!" },
    { id: 'clip', name: 'Funny clip', say: "It's a funny clip!" },
    { id: 'dance', name: 'Dance party', say: "It's a dance party!" },
    { id: 'world', name: 'My world', say: "It's a new piece for your world!" },
    { id: 'video', name: 'My video', say: "It's your video!" }
  ];
  function wheelSlices({ hasClips = false, hasVideo = false } = {}) {
    return TREATS.filter((t) => (t.id !== 'clip' || hasClips) && (t.id !== 'video' || hasVideo));
  }
  /** Index of the slice the wheel lands on: never the same treat as last time. */
  function pickTreat(slices, last = null, rng = Math.random) {
    const choices = slices.map((t, i) => i).filter((i) => slices[i].id !== last);
    const pool = choices.length ? choices : slices.map((t, i) => i);
    return pool[Math.floor(rng() * pool.length)];
  }

  // Dress up: one hat and one pair of glasses can be worn at a time.
  const WARDROBE = [
    { id: 'party', slot: 'hat', name: 'party hat' }, { id: 'crown', slot: 'hat', name: 'crown' },
    { id: 'cap', slot: 'hat', name: 'cap' }, { id: 'wizard', slot: 'hat', name: 'wizard hat' },
    { id: 'cowboy', slot: 'hat', name: 'cowboy hat' }, { id: 'tophat', slot: 'hat', name: 'top hat' },
    { id: 'shades', slot: 'face', name: 'pair of sunglasses' }, { id: 'stars', slot: 'face', name: 'pair of star glasses' },
    { id: 'hearts', slot: 'face', name: 'pair of heart glasses' }
  ];
  /** A new item to win (one not owned yet), or null once everything is won. */
  function nextWardrobeItem(owned, rng = Math.random) {
    const left = WARDROBE.filter((w) => !owned.includes(w.id));
    return left.length ? left[Math.floor(rng() * left.length)] : null;
  }
  /** Wearing an item swaps out whatever was in its slot; wearing it again takes it off. */
  function toggleWear(wear, itemId) {
    const item = WARDROBE.find((w) => w.id === itemId);
    if (!item) return wear;
    return { ...wear, [item.slot]: wear[item.slot] === itemId ? null : itemId };
  }

  // My world: each zone fills up piece by piece; when every zone is full a fresh world begins.
  const ZONES = [
    { id: 'garden', name: 'Garden', pieces: ['sun', 'tree', 'flowers', 'pond', 'swing', 'butterflies'] },
    { id: 'farm', name: 'Farm', pieces: ['barn', 'haystack', 'tractor', 'cow', 'sheep', 'windmill'] },
    { id: 'seaside', name: 'Seaside', pieces: ['lighthouse', 'sandcastle', 'umbrella', 'boat', 'crab', 'seagulls'] },
    { id: 'space', name: 'Space', pieces: ['stars', 'moon', 'planet', 'rocket', 'astronaut', 'alien'] }
  ];
  const WORLD_SIZE = ZONES.reduce((n, z) => n + z.pieces.length, 0);
  /** Where a world stands after `count` pieces: current zone, pieces shown in it, and the score. */
  function worldProgress(count) {
    const n = Math.max(0, Math.floor(count || 0));
    const round = Math.floor(n / WORLD_SIZE), inWorld = n % WORLD_SIZE;
    let left = inWorld, zone = 0;
    while (zone < ZONES.length - 1 && left >= ZONES[zone].pieces.length) { left -= ZONES[zone].pieces.length; zone++; }
    const zonesDone = ZONES.slice(0, zone).length + round * ZONES.length;
    return { zone, placed: left, zonesDone, worlds: round, score: n * 10 + zonesDone * 50 };
  }

  function addStar(state) {
    const stars = state.stars + 1;
    return { state: { ...state, stars }, rewardReady: stars >= state.settings.starsPerReward };
  }

  /** Spends the stars, awards a new friend (cycling once all are collected) and returns it. */
  function claimReward(state) {
    const owned = new Set(state.friends);
    const missing = FRIENDS.map((_, i) => i).filter((i) => !owned.has(i));
    const friendIndex = missing.length ? missing[0] : state.rewardsEarned % FRIENDS.length;
    const friends = owned.has(friendIndex) ? state.friends : state.friends.concat(friendIndex);
    return {
      state: { ...state, stars: 0, rewardsEarned: state.rewardsEarned + 1, friends },
      friend: FRIENDS[friendIndex]
    };
  }

  /** Next approved video id, advancing the pointer so episodes rotate. */
  function takeNextVideo(state) {
    const ids = state.settings.videoIds;
    if (!ids.length) return { state, videoId: null };
    const i = state.nextVideo % ids.length;
    return { state: { ...state, nextVideo: (i + 1) % ids.length }, videoId: ids[i] };
  }

  /**
   * Each game has its own prize video: the Nth video in the grown-ups list goes with the Nth game
   * (wrapping round if there are fewer videos than games). `attempt` moves on to the next video
   * when one refuses to play. Returns null when no videos are set.
   */
  function videoForGame(state, gameId, attempt = 0) {
    const ids = state.settings.videoIds;
    if (!ids.length) return null;
    const g = GAMES.findIndex((x) => x.id === gameId);
    const i = ((g < 0 ? 0 : g) + attempt) % ids.length;
    return ids[i];
  }

  /** Splits what LEO says into sentences; each sentence has its own recorded voice clip. */
  function speechParts(text) {
    return String(text || '').split(/(?<=[.!?])\s+/).map((t) => t.trim()).filter(Boolean);
  }

  /** Stable file name for a sentence's clip: readable slug plus a short hash to keep it unique. */
  function clipKey(sentence) {
    const t = String(sentence).trim();
    let h = 5381;
    for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    const slug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x';
    return `${slug}-${h.toString(36)}`;
  }

  /** Splits a sentence around a child's name so it can be spoken from shared clips:
   *  "Well done, Ava!" → { before: 'Well done,', name: 'Ava!', after: '' }. The name keeps the punctuation after it. */
  function nameSplit(sentence, name) {
    const t = String(sentence), i = name ? t.indexOf(name) : -1;
    if (i < 0) return null;
    let after = t.slice(i + name.length), punct = '';
    const m = /^[,!.?]/.exec(after);
    if (m) { punct = m[0]; after = after.slice(1); }
    return { before: t.slice(0, i).trim(), punct, after: after.trim() };
  }


  /* ---------- More games: Odd One Out, What Comes Next?, More or Less, Colours, Tell the Time, Coin Shop, Letter Tracing ---------- */
  const pick = (list, rng) => list[Math.floor(rng() * list.length)];
  // Ages each game suits. Games not listed show at every level.
  const GAME_LEVELS = { colours: [1], rhyme: [1], clock: [2, 3], coins: [2, 3] }; // 24 games at every level
  /** The menu for a level: every game that suits that age, in menu order. */
  function gamesForLevel(level, { touch = true } = {}) {
    const lv = clampLevel(level), swapOut = touch ? 'match' : 'trace'; // a TV remote can't trace, so TVs get Big & Little Letters instead
    return MENU.filter((id) => id !== swapOut && (!GAME_LEVELS[id] || GAME_LEVELS[id].includes(lv)));
  }


  // Rhyme Time: which picture rhymes with this one? Every word has a picture (WORD_ART).
  const RHYMES = [['cat', 'hat', 'bat'], ['dog', 'log', 'frog'], ['sun', 'bun'], ['pan', 'van', 'fan'], ['box', 'fox'], ['bee', 'tree', 'key'],
    ['cake', 'snake'], ['goat', 'boat', 'coat'], ['sock', 'clock'], ['ear', 'deer'], ['house', 'mouse'], ['hen', 'pen'], ['jet', 'net'],
    ['zip', 'ship'], ['egg', 'leg'], ['car', 'star']];
  function rhymeRound(level, rng = Math.random) {
    const lv = clampLevel(level), n = LEVEL_SPEC[lv].options;
    const group = pick(RHYMES, rng), [word, target] = shuffle(group, rng);
    const others = shuffle(RHYMES.filter((g) => g !== group).flat(), rng).slice(0, n - 1);
    return { type: 'rhyme', skill: 'thinking', word, target, options: shuffle([target, ...others], rng), noStats: true, key: `rhy:${word}` };
  }


  // Big & Little Letters: match a capital to its small letter (Big: the other way round). Middle and Big add look-alikes.
  const LOOK_ALIKE = [['b', 'd', 'p', 'q'], ['m', 'n', 'u', 'h'], ['i', 'l', 'j', 't'], ['c', 'e', 'o', 'a'], ['v', 'w', 'y', 'x'], ['f', 't', 'k', 'l'], ['g', 'q', 'y', 'j'], ['r', 'n', 'm', 'h'], ['s', 'z', 'c', 'x']];
  function caseMatchRound(level, rng = Math.random) {
    const lv = clampLevel(level), n = LEVEL_SPEC[lv].options;
    const letter = pick(ALPHABET, rng).toLowerCase();
    const alike = lv === 1 ? [] : [...new Set(LOOK_ALIKE.filter((g) => g.includes(letter)).flat())].filter((l) => l !== letter);
    const rest = shuffle(ALPHABET.map((l) => l.toLowerCase()).filter((l) => l !== letter && !alike.includes(l)), rng);
    const others = shuffle(alike, rng).slice(0, n - 2).concat(rest).slice(0, n - 1);
    const big = lv === 3; // Big: shown small, pick the capital
    const show = big ? letter : letter.toUpperCase(), conv = (l) => (big ? l.toUpperCase() : l);
    return { type: 'caseMatch', skill: 'thinking', letter: letter.toUpperCase(), show, toBig: big, target: conv(letter), options: shuffle([letter, ...others], rng).map(conv), noStats: true, key: `case:${letter}` };
  }

  // Odd One Out: n-1 pictures from one group and one from another. Every word has a picture (WORD_ART).
  const ODD_GROUPS = {
    animals: { label: 'animals', words: ['cat', 'dog', 'pig', 'cow', 'hen', 'fox', 'owl', 'duck', 'frog', 'lion', 'sheep', 'bear', 'goat', 'tiger',
      'zebra', 'horse', 'mouse', 'panda', 'rabbit', 'monkey', 'bird', 'bee', 'snake', 'crab', 'seal', 'deer'] },
    food: { label: 'food', words: ['egg', 'jam', 'bun', 'cake', 'pear', 'corn', 'apple', 'banana', 'carrot', 'cheese', 'orange', 'lemon', 'pizza', 'milk'] },
    go: { label: 'things that go', words: ['bus', 'car', 'van', 'jet', 'boat', 'ship', 'train', 'rocket'] },
    clothes: { label: 'clothes', words: ['hat', 'sock', 'shoe', 'coat'] },
    body: { label: 'parts of the body', words: ['leg', 'ear', 'eye', 'hand', 'foot'] },
    home: { label: 'things at home', words: ['bed', 'cup', 'pot', 'pan', 'lamp', 'door', 'chair', 'clock', 'window', 'fork', 'key'] }
  };
  function oddOneRound(level, rng = Math.random) {
    const lv = clampLevel(level), n = LEVEL_SPEC[lv].options;
    const groups = lv === 1 ? ['animals', 'food', 'go'] : Object.keys(ODD_GROUPS);
    const group = pick(groups, rng), other = pick(groups.filter((g) => g !== group), rng);
    const same = shuffle(ODD_GROUPS[group].words, rng).slice(0, n - 1);
    const odd = pick(ODD_GROUPS[other].words, rng);
    return { type: 'oddOne', skill: 'thinking', group, target: odd, options: shuffle(same.concat(odd), rng), noStats: true, key: `odd:${odd}` };
  }

  // What Comes Next?: colour and shape patterns; Big also counts in steps (2, 5, 10, 3), up or down.
  const PATTERN_COLOURS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink'];
  const PATTERN_SHAPES = ['circle', 'square', 'triangle', 'star', 'heart'];
  const PATTERN_UNITS = { 1: ['AB'], 2: ['AB', 'ABC', 'AAB', 'ABB'], 3: ['ABC', 'AAB', 'ABB', 'AABB', 'ABCD'] };
  function patternRound(level, rng = Math.random) {
    const lv = clampLevel(level), n = LEVEL_SPEC[lv].options;
    if (lv === 3 && rng() < 0.6) {
      const step = pick([2, 5, 10, 3], rng), down = rng() < 0.35, len = 4;
      const lowest = step * (1 + Math.floor(rng() * 6));
      const seq = range(0, len).map((i) => lowest + step * i); // len + 1 numbers, the last is the answer
      if (down) seq.reverse();
      const answer = seq.pop();
      const near = [answer + step, answer - step, answer + 1, answer - 1, answer + 2 * step].filter((x) => x > 0 && x !== answer);
      const options = shuffle([answer, ...shuffle([...new Set(near)], rng).slice(0, n - 1)], rng).map(String);
      return { type: 'pattern', skill: 'thinking', kind: 'number', seq: seq.map(String), target: String(answer), options, noStats: true, key: `pat:${seq.join(',')}` };
    }
    const kind = lv === 1 || rng() < 0.5 ? 'colour' : 'shape';
    const pool = shuffle(kind === 'colour' ? PATTERN_COLOURS : PATTERN_SHAPES, rng);
    const unit = pick(PATTERN_UNITS[lv], rng), letters = [...new Set(unit)];
    const item = (ch) => pool[letters.indexOf(ch)];
    const shown = unit.length * 2 + Math.floor(rng() * unit.length); // at least two full repeats
    const seq = range(0, shown - 1).map((i) => item(unit[i % unit.length]));
    const answer = item(unit[shown % unit.length]);
    const others = letters.map(item).filter((x) => x !== answer).concat(pool.slice(letters.length));
    const options = shuffle([answer, ...others.slice(0, n - 1)], rng);
    return { type: 'pattern', skill: 'thinking', kind, seq, target: answer, options, noStats: true, key: `pat:${seq.join(',')}` };
  }

  // More or Less: two groups to compare (Little: more; Middle: more or fewer); Big compares numbers to 100.
  const MORE_THINGS = ['apple', 'star', 'ball', 'note'];
  function moreLessRound(level, rng = Math.random) {
    const lv = clampLevel(level);
    const two = (max, gap) => { let a, b; do { a = 1 + Math.floor(rng() * max); b = 1 + Math.floor(rng() * max); } while (Math.abs(a - b) < gap); return [a, b]; };
    if (lv === 3) {
      const [left, right] = two(100, 1), ask = rng() < 0.5 ? 'bigger' : 'smaller';
      const target = (ask === 'bigger') === (left > right) ? 'L' : 'R';
      return { type: 'moreLess', skill: 'thinking', mode: 'number', left, right, ask, target, options: ['L', 'R'], noStats: true, key: `ml:${left}:${right}:${ask}` };
    }
    const [left, right] = lv === 1 ? two(6, 2) : two(10, 1);
    const ask = lv === 1 || rng() < 0.5 ? 'more' : 'fewer';
    const target = (ask === 'more') === (left > right) ? 'L' : 'R';
    return { type: 'moreLess', skill: 'thinking', mode: 'count', thing: pick(MORE_THINGS, rng), left, right, ask, target, options: ['L', 'R'], noStats: true, key: `ml:${left}:${right}:${ask}` };
  }

  // Colours: find a colour (Little); Middle also asks what colour things are and mixes paints.
  const COLOUR_NAMES = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'brown'];
  const COLOUR_THINGS = { apple: 'red', banana: 'yellow', frog: 'green', sun: 'yellow', carrot: 'orange', orange: 'orange', pig: 'pink', leaf: 'green',
    bear: 'brown', crab: 'red', lemon: 'yellow', whale: 'blue', bird: 'blue', octopus: 'purple', bag: 'purple', log: 'brown', balloon: 'red',
    van: 'blue', corn: 'yellow', snake: 'green', jam: 'red', tiger: 'orange', box: 'brown', door: 'purple' };
  const MIXES = [['red', 'yellow', 'orange'], ['blue', 'yellow', 'green'], ['red', 'blue', 'purple'], ['red', 'white', 'pink']];
  function colourRound(level, rng = Math.random) {
    const lv = clampLevel(level), n = LEVEL_SPEC[lv].options;
    const choices = (answer) => shuffle([answer, ...shuffle(COLOUR_NAMES.filter((c) => c !== answer), rng).slice(0, n - 1)], rng);
    const mode = lv === 1 ? 'find' : pick(['find', 'thing', 'thing', 'mix', 'mix'], rng);
    if (mode === 'thing') {
      const thing = pick(Object.keys(COLOUR_THINGS), rng), target = COLOUR_THINGS[thing];
      return { type: 'colour', skill: 'thinking', mode, thing, target, options: choices(target), noStats: true, key: `col:${thing}` };
    }
    if (mode === 'mix') {
      const [a, b, target] = pick(MIXES, rng);
      const options = shuffle([target, ...shuffle(COLOUR_NAMES.filter((c) => c !== target && c !== a && c !== b), rng).slice(0, n - 1)], rng);
      return { type: 'colour', skill: 'thinking', mode, a, b, target, options, noStats: true, key: `col:${a}+${b}` };
    }
    const target = pick(COLOUR_NAMES, rng);
    return { type: 'colour', skill: 'thinking', mode: 'find', target, options: choices(target), noStats: true, key: `col:${target}` };
  }

  // Tell the Time: Middle o'clock and half past; Big adds quarter past and quarter to. Times are 'h:mm'.
  const timeKey = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  function timeWords(key) {
    const [h, m] = String(key).split(':').map(Number);
    if (m === 0) return `${h} o'clock`;
    if (m === 30) return `half past ${h}`;
    if (m === 15) return `quarter past ${h}`;
    return `quarter to ${h % 12 + 1}`;
  }
  function clockRound(level, rng = Math.random) {
    const lv = clampLevel(level), n = LEVEL_SPEC[lv].options;
    const minutes = lv === 3 ? [0, 30, 15, 45] : [0, 0, 30];
    const h = 1 + Math.floor(rng() * 12), m = pick(minutes, rng), target = timeKey(h, m);
    const opts = new Set([target]);
    const hours = shuffle(range(1, 12).filter((x) => x !== h), rng);
    if (m !== 0) opts.add(timeKey(h, m === 30 ? 0 : 30)); // right hour, wrong minutes
    for (const x of hours) { if (opts.size >= n) break; opts.add(timeKey(x, rng() < 0.6 ? m : pick(minutes, rng))); }
    return { type: 'clock', skill: 'time', h, m, target, options: shuffle([...opts].slice(0, n), rng), noStats: true, key: `clk:${target}` };
  }

  // Coin Shop: UK coins. Middle pays with one coin; Big picks the group of coins that makes the price.
  const COINS = [1, 2, 5, 10, 20];
  const SHOP_THINGS = ['apple', 'banana', 'pear', 'carrot', 'orange', 'lemon', 'cake', 'bun', 'balloon', 'kite', 'ball', 'teddy', 'pencil', 'cheese', 'pizza', 'milk'];
  const coinsSum = (id) => String(id).split('-').reduce((s, c) => s + Number(c), 0);
  function coinsFor(price) { // fewest coins, biggest first
    const out = []; let left = price;
    for (const c of [...COINS].reverse()) while (left >= c) { out.push(c); left -= c; }
    return out;
  }
  function coinRound(level, rng = Math.random) {
    const lv = clampLevel(level), n = LEVEL_SPEC[lv].options, item = pick(SHOP_THINGS, rng);
    if (lv < 3) {
      const price = pick(COINS, rng);
      const options = shuffle([price, ...shuffle(COINS.filter((c) => c !== price), rng).slice(0, n - 1)], rng).map(String);
      return { type: 'coins', skill: 'money', mode: 'one', item, price, target: String(price), options, noStats: true, key: `coin:${item}:${price}` };
    }
    let price, set;
    do { price = 3 + Math.floor(rng() * 28); set = coinsFor(price); } while (set.length < 2 || set.length > 4);
    const id = (coins) => [...coins].sort((a, b) => b - a).join('-');
    const target = id(set), wrong = new Map();
    for (let tries = 0; wrong.size < n - 1 && tries < 60; tries++) {
      const c = set.slice(), i = Math.floor(rng() * c.length), kind = rng();
      if (kind < 0.5) c[i] = pick(COINS.filter((x) => x !== c[i]), rng);
      else if (kind < 0.75 && c.length > 1) c.splice(i, 1);
      else c.push(pick([1, 2, 5], rng));
      const s = c.reduce((a, b) => a + b, 0), k = id(c);
      if (s !== price && c.length <= 4 && !wrong.has(k)) wrong.set(k, s);
    }
    return { type: 'coins', skill: 'money', mode: 'set', item, price, target, options: shuffle([target, ...wrong.keys()], rng), noStats: true, key: `coin:${item}:${price}` };
  }

  // Letter Tracing: lowercase letters (school order first) and, from Middle, the digits. Shapes of the strokes live in index.html.
  const TRACE_LETTERS = 'satpinmdgocklehrbfujwvxyzq'.split('');
  const TRACE_DIGITS = '0123456789'.split('');
  function traceRound(level, rng = Math.random, used = []) {
    const lv = clampLevel(level);
    const pool = lv === 1 ? TRACE_LETTERS : TRACE_LETTERS.concat(TRACE_DIGITS);
    const fresh = pool.filter((g) => !used.includes(g));
    return { type: 'trace', glyph: pick(fresh.length ? fresh : pool, rng) };
  }

  /* ---------- Christmas Advent calendar: one door a day from 1 to 24 December ---------- */
  const ADVENT = [['star', 'a star'], ['bell', 'a bell'], ['sock', 'a Christmas stocking'], ['candle', 'a candle'], ['snowman', 'a snowman'],
    ['teddy', 'a teddy'], ['drum', 'a drum'], ['penguin', 'a penguin'], ['deer', 'a reindeer'], ['train', 'a toy train'], ['moon', 'the moon'],
    ['cake', 'a Christmas cake'], ['robot', 'a toy robot'], ['owl', 'an owl'], ['rocket', 'a toy rocket'], ['guitar', 'a guitar'], ['ball', 'a football'],
    ['fox', 'a fox'], ['house', 'a cosy house'], ['bun', 'a yummy bun'], ['tree', 'a tree'], ['balloon', 'a balloon'], ['hat', 'a hat'], ['gift', 'a present']];
  /** Day of Advent for a date: 1–24 in December up to Christmas Eve, 25 on Christmas Day and after (every door open), 0 otherwise. */
  function adventDay(date = new Date()) {
    if (date.getMonth() !== 11) return 0;
    return Math.min(date.getDate(), 25);
  }
  /** Opens a door if its day has come. Returns the new state and whether it was newly opened. */
  function openAdventDoor(state, door, date = new Date()) {
    const today = adventDay(date), year = date.getFullYear();
    if (!Number.isInteger(door) || door < 1 || door > 24 || door > today) return { state, opened: false };
    const prev = state.advent && state.advent.year === year ? state.advent.opened : [];
    if (prev.includes(door)) return { state, opened: false };
    return { state: { ...state, advent: { year, opened: prev.concat(door) } }, opened: true };
  }
  const openedDoors = (state, date = new Date()) => (state.advent && state.advent.year === date.getFullYear() ? state.advent.opened : []);

  /* ---------- Weekly progress for grown-ups: stars and games per day, the last 3 weeks kept ---------- */
  const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  function logStar(state, gameId, date = new Date()) {
    const log = { ...(state.log || {}) }, k = dayKey(date);
    const day = log[k] ? { s: log[k].s, g: { ...log[k].g } } : { s: 0, g: {} };
    day.s += 1; if (gameId) day.g[gameId] = (day.g[gameId] || 0) + 1;
    log[k] = day;
    const keep = Object.keys(log).sort().slice(-21);
    return { ...state, log: Object.fromEntries(keep.map((x) => [x, log[x]])) };
  }
  /** The last 7 days (today included): days played, stars, the games played most, and what's going well. */
  function weekSummary(state, date = new Date()) {
    const days = range(0, 6).map((i) => { const d = new Date(date); d.setDate(d.getDate() - i); return dayKey(d); });
    const log = state.log || {}, games = {};
    let stars = 0, played = 0;
    for (const k of days) {
      const d = log[k]; if (!d) continue;
      played++; stars += d.s;
      for (const [g, c] of Object.entries(d.g)) games[g] = (games[g] || 0) + c;
    }
    const top = Object.entries(games).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => (GAMES.find((g) => g.id === id) || { name: id }).name);
    const known = (skill) => Object.values((state.stats || {})[skill] || {}).filter((s) => s.tries >= 2 && s.right / s.tries >= 0.8).length;
    return { days: played, stars, games: Object.keys(games).length, top, numbers: known('numbers'), shapes: known('shapes'), letters: known('letters') };
  }

  function isValidPin(pin) {
    return typeof pin === 'string' && /^\d{4}$/.test(pin);
  }

  function checkPin(state, pin) {
    return isValidPin(pin) && state.settings.pin === pin;
  }

  return {
    STORAGE_KEY, FRIENDS, numberWord, clampLevel, puzzleText, BASIC_SHAPES, EXTRA_SHAPES, ROUND_TYPES, GAMES, DEFAULT_VIDEOS, roundTypeFor,
    defaultState, normaliseState, loadState, saveState,
    extractYouTubeId, parseVideoList, clampInt, accuracy, isMastered, numberMax, shapePool,
    recordAnswer, pickWeighted, makeOptions, makeRound, nextRoundType,
    JIGSAW_COLS, JIGSAW_ROWS, JIGSAW_PIECES, PUZZLES, jigsawOrder, placePiece, isJigsawDone, takeNextPuzzle,
    ANIMALS, orderRound, nextInOrder, COLOURS, BUILDS, BUILD_SHAPES, buildOptions, PAIRS_SIZES, memoryDeck, isPair,
    SIMON_PADS, simonSequence, simonLength, checkSimon, keeperDive,
    LEVEL_SPEC, levelSpec, pairsSize: (roundIndex, level = 1) => atRound(levelSpec(level).pairs, roundIndex), jigGuide: (level = 1) => levelSpec(level).jigGuide,
    speechParts, clipKey, nameSplit, ORDER_LENGTHS, HIDERS, HIDE_SPOTS, HIDE_PEEK, hideRound,
    FIRE_COLS, FIRE_FLOORS, FIRE_ROUNDS, fireRoundPlan, nextFire, RACE_LENGTH, RACE_ROUNDS, raceRoundPlan, raceObstacles,
    TREATS, wheelSlices, pickTreat, WARDROBE, nextWardrobeItem, toggleWear, ZONES, WORLD_SIZE, worldProgress,
    SPELL_WORDS, LETTER_WORDS, ALPHABET, letterRound, spellRound, nextSpellLetter, SPACE, PLANETS, SPACE_QUIZ, planetRound, capital,
    roundKey, freshRound, MENU,
    addStar, claimReward, takeNextVideo, videoForGame, isValidPin, checkPin,
    GAME_LEVELS, gamesForLevel, ODD_GROUPS, oddOneRound, PATTERN_COLOURS, PATTERN_SHAPES, patternRound, MORE_THINGS, moreLessRound,
    COLOUR_NAMES, COLOUR_THINGS, MIXES, colourRound, timeWords, clockRound, COINS, SHOP_THINGS, coinsSum, coinsFor, coinRound,
    TRACE_LETTERS, TRACE_DIGITS, traceRound, RHYMES, rhymeRound, caseMatchRound, ADVENT, adventDay, openAdventDoor, openedDoors, dayKey, logStar, weekSummary
  };
});
