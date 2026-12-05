/* Lists every sentence LEO can say, so each can be recorded once as a voice clip.
   Run: node voice/phrases.js > voice/phrases.json  (the voice workflow does this). Mirrors the say() calls in index.html. */
const C = require('../core.js');
const { KIDS } = require('../kids.js');
const NAMES = Object.values(KIDS).map((k) => k.name);

const NUM_WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const PRAISE = ['Brilliant!', 'Amazing!', 'Fantastic!', 'Yes! Great job!'];
const NAMED = []; // every line that says a child's name, kept so My Play Star can build it from pieces
const named = (fn) => { NAMED.push(fn); NAMES.forEach((n) => add(...[].concat(fn(n)))); }; // a line for every child's name
const PLURAL = ['footballs', 'apples', 'stars', 'music notes'];
const SHAPES = C.BASIC_SHAPES.concat(C.EXTRA_SHAPES);
const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);
const nums = upTo(20);
const texts = [];
const add = (...t) => texts.push(...t);

add(...C.GAMES.map((g) => g.name), ...PRAISE);
named((n) => [`Hello ${n}! Pick a game!`, `Hello ${n}! Can you hear me?`, `Well done, ${n}!`, `You're a superstar, ${n}!`,
  `Wow! You finished the game, ${n}! Open your surprise!`, `Happy birthday dear ${n}`]);
// Number games
for (const n of nums) {
  add(`Can you find number ${n}?`, `Kick the ball into goal number ${n}!`, `That's number ${n}.`, `Goal! Number ${n}!`,
    `${nums.slice(0, n).join(', ')}. ${NUM_WORD[n]}!`, NUM_WORD[n], `Look for number ${n}!`, `That's ${n}.`,
    `What comes after ${n}?`, `Find number ${n} first!`, `Start with number ${n}.`);
}
add(...PLURAL.map((p) => `How many ${p}? Let's count!`), 'Listen to my drum. How many bangs?', 'Ooh, nearly!');
// Shapes
for (const s of SHAPES) add(`Can you find the ${s}?`, `That's ${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}.`, `Yes! The ${s} fits!`);
add('Which shape fits in the hole?');
// Animals
for (const [a, sound] of Object.entries(C.ANIMALS)) add(`Listen! ${sound} Which animal says that?`, `That's a ${a}.`, `Yes! The ${a} says ${sound}`);
// Jigsaw
for (const p of C.PUZZLES) named((n) => [`Let's make a picture of ${C.puzzleText(p.name, n)}! Pick a piece, then find where it goes.`, `You did it, ${n}! ${C.puzzleText(p.done, n)}`]);
add('Where does this piece go?', 'Pick a piece first!', 'Look for the glowing space!', 'Not there. Look at the picture!', 'Yes!', 'Perfect!', 'Great!');
// Penalty
add('Penalty time! Pick where to shoot!', 'Shoot again!', 'Ooh, the goalie saved it! Try again!', 'What a save! Have another go!');
add('Goal! On the left!', 'Goal! In the middle!', 'Goal! On the right!');
// Copy my tune
add('Listen to my tune, then copy me!', 'Your turn!', 'Ooh, nearly! Listen again.', 'You copied my tune!');
for (let k = 2; k <= 4; k++) add(`Ready? ${k} notes this time!`);
// Number order
add('Put the numbers in order!');
for (const [level, top] of [[1, 10], [2, 20]]) {
  for (const len of new Set(C.levelSpec(level).order.lengths)) for (let start = 1; start + len - 1 <= top; start++) add(`${nums.slice(start - 1, start - 1 + len).join(', ')}!`);
}
// Middle and Big levels: sums, bigger numbers, spread-out number rows
add('Kick it in the right goal!', 'Put the numbers in order, smallest first!', 'Find the smallest number left!', 'You put them in order!');
for (let a = 1; a <= 10; a++) for (let b = 1; b <= Math.min(10, 20 - a); b++) add(`What is ${a} plus ${b}?`);
for (let a = 2; a <= 10; a++) for (let b = 2; b <= 10; b++) add(`What is ${a} times ${b}?`);
for (let a = 11; a <= 20; a++) for (let b = 2; b <= 10; b++) add(`What is ${a} take away ${b}?`);
for (const n of upTo(100)) add(`That's number ${n}.`, `Goal! Number ${n}!`, `That's ${n}.`, String(n));
for (let k = 5; k <= 7; k++) add(`Ready? ${k} notes this time!`);
// Shape builder
const an = (w) => (/^[aeiou]/.test(w) ? 'an' : 'a');
for (const b of C.BUILDS) {
  add(`Let's build a ${b.name}!`, `You built a ${b.name}!`);
  for (const l of b.layers) add(`Find the ${l.colour} ${l.shape}!`, `Yes! Now find the ${l.colour} ${l.shape}!`);
}
for (const colour of Object.keys(C.COLOURS)) for (const shape of C.BUILD_SHAPES) add(`That's ${an(colour)} ${colour} ${shape}.`);
// Memory pairs
add('Find the matching pairs! Turn over two cards.', 'Here are more cards!', 'Not a match. Try again!', 'You found all the pairs!');
for (const p of ['dogs', 'cats', 'pigs', 'cows', 'sheep', 'ducks', 'frogs', 'lions', 'hens', 'horses', 'mice', 'monkeys', 'birds', 'bees', 'snakes', 'goats']) add(`Two ${p}!`);
// Hide & Seek
for (const h of C.HIDERS) add(`Hide and seek! Can you find ${h}?`, `Can you find ${h}?`, `Boo! You found ${h}!`);
add('Not there! Keep looking!', "Here's a clue! Look carefully!");
// Fire Rescue
add('Nee naw! Fire! Drive to the fire and spray the water!', 'Fire! Fire! Put it out!', 'No fire there! Look for the flames!',
  'Hooray! All the fires are out!', 'Splash! The fire is out!', 'Well done, firefighter!', 'Woosh! Great spraying!');
// Race Day
add('Race day! Jump over the cones and win the race!', 'Another race! Jump over the cones!', 'Oops! Jump over the cones!', 'You won the race!', 'Try again! Jump over the cones!',
  "Ooh, you came second! So close! Let's race again!", "Ooh, you came third! Jump over the cones! Let's race again!");
// First Letters, Spell It
const cap = (t) => t[0].toUpperCase() + t.slice(1);
for (const w of C.LETTER_WORDS) add(`${cap(w)}!`, `Which letter does ${w} start with?`, `Yes! ${cap(w)} starts with the letter ${w[0].toUpperCase()}!`);
for (const l of C.ALPHABET) add(`That's the letter ${l}.`, `Yes! It's the letter ${l}!`, `Not that one! Find the letter ${l}.`, `The letter ${l}!`);
add('Which letter is missing?', 'Tap the letters in order.');
for (const lv of [1, 2, 3]) for (const w of C.SPELL_WORDS[lv]) add(`Let's spell ${w}!`, `You spelt ${w}!`);
// Space Trip
for (const lv of [1, 2, 3]) for (const x of C.SPACE_QUIZ[lv]) add(x.q);
for (const p of C.SPACE) add(`That's ${p.name}.`, `Yes! ${p.fact}`);
// Reward wheel and treats
add(...C.TREATS.map((t) => t.say), 'Spin the wheel!', 'Watch me moonwalk!', 'Watch me skate!', 'Watch me stomp!', 'Watch me twirl!',
  'Pick a toy!', 'Pick what to wear!', 'Looking good!', 'Look at this!', 'A new piece for your world!', 'Your world is complete!',
  'Dance with me, one, two, three!', 'Clap your hands and spin around!');
for (const w of C.WARDROBE) add(`You won a ${w.name}!`);
for (const z of C.ZONES) add(`You finished the ${z.name}!`, `Next: the ${z.name}!`);
named((n) => [`Hey, hey, it's ${n}!`, `${n}, you're a superstar!`]);
// Rewards, video, friends
add('Watch your video, or skip it?', "Let's dance!",
  'Here are all your friends!', 'Play games to find new friends!');
for (const f of C.FRIENDS) add(`You found ${f.name}!`, `${f.name} is your new friend!`);
// Birthday (25 Nov 2026)
add('Happy birthday to you', 'Happy birthday to you!', "Let's play!");


// Odd One Out, What Comes Next?, More or Less, Colours, Tell the Time, Coin Shop, Letter Tracing
add('Which one is the odd one out?', 'What comes next in the pattern?', 'What number comes next?', 'Look at the pattern again.',
  'Look again.', 'Count them again.', 'What time does the clock say?', 'Look at the little hand.', 'Which coin do you need?',
  'Start at the green dot.', 'Follow the dots!', 'Advent calendar', 'Come back tomorrow for the next door!');
for (const g of Object.values(C.ODD_GROUPS)) {
  add(`The others are all ${g.label}!`);
  for (const w of g.words) add(`Yes! The ${w} is the odd one out!`, `The ${w} goes with the others.`);
}
for (const c of C.PATTERN_COLOURS) add(`Yes! ${cap(c)} comes next!`);
for (const sh of C.PATTERN_SHAPES) add(`Yes! The ${sh} comes next!`);
for (let n = 1; n <= 100; n++) add(`Yes! ${n} comes next!`, `Yes! ${n} is bigger!`, `Yes! ${n} is smaller!`);
add('Which number is bigger?', 'Which number is smaller?', 'Yes! That side has more!', 'Yes! That side has fewer!');
for (const p of PLURAL) add(`Which side has more ${p}?`, `Which side has fewer ${p}?`);
for (const c of C.COLOUR_NAMES) add(`Can you find ${c}?`, `Yes! That's ${c}!`, `That's ${c}.`);
for (const [t, c] of Object.entries(C.COLOUR_THINGS)) add(`What colour is the ${t}?`, `Yes! The ${t} is ${c}!`);
for (const [a, b, c] of C.MIXES) add(`${cap(a)} and ${b} make which colour?`, `Yes! ${cap(a)} and ${b} make ${c}!`);
for (let h = 1; h <= 12; h++) for (const m of ['00', '15', '30', '45']) { const t = C.timeWords(`${h}:${m}`); add(`Yes! It's ${t}!`, `That's ${t}.`); }
for (const item of C.SHOP_THINGS) { add(`Here's your ${item}!`); for (let p = 1; p <= 30; p++) add(`The ${item} costs ${p}p.`); }
for (let p = 1; p <= 30; p++) add(`Which coins make ${p}p?`, `Yes! That makes ${p}p!`);
for (let p = 1; p <= 80; p++) add(`That makes ${p}p.`);
for (const c of C.COINS) add(`That's ${c}p.`);
for (const l of C.TRACE_LETTERS) add(`Let's write the letter ${l.toUpperCase()}!`, `You wrote the letter ${l.toUpperCase()}!`);
for (const d of C.TRACE_DIGITS) add(`Let's write number ${d}!`, `You wrote number ${d}!`);
for (const g of C.RHYMES) for (const w of g) { add(`Which one rhymes with ${w}?`); for (const t of g) if (t !== w) add(`Yes! ${cap(w)} and ${t} rhyme!`); }
add("That one doesn't rhyme.");
for (const l of C.ALPHABET) add(`Which little letter matches big ${l}?`, `Which big letter matches little ${l}?`, `Yes! Big ${l} and little ${l} match!`);
// Advent calendar
named((n) => [`Merry Christmas, ${n}!`]);
C.ADVENT.forEach(([, name], i) => add(`Can you find door number ${i + 1}?`, `That door opens on day ${i + 1}.`, `Door ${i + 1}!`, `It's ${name}!`));

// My Play Star: any child's name, spoken from pieces ("Well done," + "Ava!"), plus "superstar" for names not recorded yet
const TOKEN = 'Zqxname';
for (const fn of NAMED) {
  for (const text of [].concat(fn(TOKEN))) {
    for (const part of C.speechParts(text)) {
      const sp = C.nameSplit(part, TOKEN);
      if (sp) { if (sp.before) add(sp.before); if (sp.after) add(sp.after); }
    }
  }
}
const requested = require('fs').readFileSync(require('path').join(__dirname, 'names-requested.txt'), 'utf8').split('\n').map((t) => t.trim()).filter(Boolean); // added by families at setup
for (const n of [...new Set(require('./names.js').concat(requested, 'superstar'))]) add(n); // the plain name joins smoothly onto any sentence piece
// The most popular names (and every name a family has asked for) also get each name line recorded whole,
// so "Well done, Ava!" flows as one sentence instead of being joined from pieces. names.js lists girls then boys, most popular first.
const src = require('fs').readFileSync(require('path').join(__dirname, 'names.js'), 'utf8');
const listed = (from, to) => (src.split(from)[1].split(to)[0].match(/'([^']+)'/g) || []).map((q) => q.slice(1, -1));
const WHOLE = [...new Set(listed('// Girls', '// Boys').slice(0, 75).concat(listed('// Boys', '// Either').slice(0, 75), requested))];
for (const fn of NAMED) for (const n of WHOLE) for (const text of [].concat(fn(n))) C.speechParts(text).filter((part) => part.includes(n)).forEach((part) => add(part));
add('That was a taste! Ask a grown-up to unlock all the games.', 'Hooray! All the games are unlocked!', 'Give it a big flick!');

const seen = new Map();
for (const t of texts) for (const part of C.speechParts(t)) seen.set(C.clipKey(part), part);
const out = [...seen].map(([key, text]) => ({ key, text }));
if (require.main === module) process.stdout.write(JSON.stringify(out, null, 1));
module.exports = out;
