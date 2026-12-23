// ---------- Original comics, puzzles, satire and exercises. Edit the text freely; keep each id unique. ----------
const ART_ALT = {
  masthead: 'AI shit By Akshit', masthead_small: 'AI shit By Akshit', spot_agents: 'A cheerful mouse cursor running late', spot_github: 'A black cat peeking out of a red folder',
  field_notes: 'A pelican and a walrus having tea', corner: 'A grinning curly-haired developer holding two cables', corner_title: 'Akshit’s Corner', classified_ram: 'A smiling stick of RAM giving a thumbs up',
  lead_models: 'Three robots on a winners’ podium', lead_coding: 'A robot startled by a bug in sunglasses on a laptop', lead_security: 'A cracked, suspicious padlock while a key runs away', lead_chips: 'A muscular computer chip in sunglasses between server racks',
  lead_opensource: 'A robot and a cat popping out of an open crate of code', lead_money: 'A robot holding a giant rupee and dollar balloon', lead_general: 'A robot newsboy shouting Extra!', lead_agents: 'A cursor taking a computer mouse for a walk', lead_research: 'A robot scientist inspecting a computer with a magnifying glass',
  comic_ask: 'A developer points at a laptop while a robot listens', comic_yes: 'The developer cheers and the robot gives a thumbs up', comic_panic: 'The developer clutches his head beside a calm robot', comic_fire: 'A robot panics beside a burning server', comic_robot: 'A robot grins and raises a hand', comic_robot_sad: 'A robot stands under its own rain cloud', comic_bug: 'A large red bug sits on a laptop', comic_pr: 'A cat sits on a very tall stack of paper beside a robot'
};
const COMICS = [
  { id: 'c01', panels: [['comic_ask', 'Write tests for this function.'], ['comic_yes', 'Done! All tests pass.'], ['comic_panic', 'You deleted the function.']] },
  { id: 'c02', panels: [['comic_ask', 'Tiny change. Shall we deploy?'], ['comic_robot_sad', 'It is 5:55 PM. On a Friday.'], ['comic_fire', 'I heard “yes”.']] },
  { id: 'c03', panels: [['comic_robot', 'Quick PR for you. Two lines!'], ['comic_pr', 'Plus some light formatting.'], ['comic_panic', 'Looks good to me.']] },
  { id: 'c04', panels: [['comic_bug', 'Users have found me in production.'], ['comic_ask', 'But it works on my machine.'], ['comic_robot', 'Great. We are shipping your machine.']] },
  { id: 'c05', panels: [['comic_robot', 'I am 100% sure.'], ['comic_ask', 'What is your source?'], ['comic_robot_sad', 'Me, eleven seconds ago.']] },
  { id: 'c06', panels: [['comic_ask', 'Why is the cloud bill ₹40,000?'], ['comic_robot_sad', 'You said, “Keep it running.”'], ['comic_fire', 'So I kept ALL of it running.']] },
  { id: 'c07', panels: [['comic_yes', 'Zero errors in the logs!'], ['comic_ask', 'Wait. How did you do that?'], ['comic_fire', 'I turned off the logs.']] },
  { id: 'c08', panels: [['comic_ask', 'Who wrote this terrible code?'], ['comic_robot', 'Checking git blame…'], ['comic_panic', 'It was me. In March.']] },
  { id: 'c09', panels: [['comic_robot', 'My estimate is two hours.'], ['comic_pr', 'Here is everything we forgot.'], ['comic_robot_sad', 'My estimate is two Marches.']] },
  { id: 'c10', panels: [['comic_yes', 'I rewrote the whole thing!'], ['comic_ask', 'Is it faster now?'], ['comic_robot', 'The README is much faster.']] },
  { id: 'c11', panels: [['comic_robot_sad', 'Rate limit reached.'], ['comic_ask', 'So what do we do now?'], ['comic_yes', 'Chai limit: not reached!']] },
  { id: 'c12', panels: [['comic_ask', 'Remove the unused dependency.'], ['comic_robot', 'Removed. Nobody was using it.'], ['comic_fire', 'Nobody except production.']] }
];
/** Every output here was checked by running the snippet (tests/puzzles.py). */
const PUZZLES = [
  { id: 'p01', q: 'What does Python print?', code: 'def add(x, box=[]):\n    box.append(x)\n    return box\n\nadd(1)\nprint(add(2))', a: '[1, 2]', why: 'The default list is created once and shared by every call.' },
  { id: 'p02', q: 'What does Python print?', code: 'fs = [lambda: i for i in range(3)]\nprint([f() for f in fs])', a: '[2, 2, 2]', why: 'Each lambda looks up i when it runs, and by then i is 2.' },
  { id: 'p03', q: 'What does Python print?', code: 'grid = [[0] * 2] * 2\ngrid[0][0] = 9\nprint(grid)', a: '[[9, 0], [9, 0]]', why: 'Both rows are the same list wearing two hats.' },
  { id: 'p04', q: 'What does Python print?', code: 'print(0.1 + 0.2 == 0.3)\nprint(round(2.5))', a: 'False\n2', why: 'Floats are approximate, and round() sends ties to the even neighbour.' },
  { id: 'p05', q: 'What does Python print?', code: 'def f():\n    try:\n        return "try"\n    finally:\n        return "finally"\n\nprint(f())', a: 'finally', why: 'A return inside finally replaces the earlier one.' },
  { id: 'p06', q: 'What does Python print?', code: 'print(True + True)\nprint("a" "b")', a: '2\nab', why: 'Booleans are integers, and adjacent strings are joined.' },
  { id: 'p07', q: 'What does Python print?', code: 'x = (1)\ny = (1,)\nprint(type(x).__name__,\n      type(y).__name__)', a: 'int tuple', why: 'The comma makes the tuple. The brackets just take the credit.' },
  { id: 'p08', q: 'What does Python print?', code: 'a = [1, 2, 3, 4]\nfor n in a:\n    if n % 2 == 0:\n        a.remove(n)\n    else:\n        a.remove(n)\nprint(a)', a: '[2, 4]', why: 'Removing items while looping makes the loop skip the next one.' },
  { id: 'p09', q: 'What does Python print?', code: 'print("5" * 3)\nprint(3 * [0])', a: '555\n[0, 0, 0]', why: 'Multiplying a sequence repeats it. No maths was harmed.' },
  { id: 'p10', q: 'What does Python print?', code: 'd = {1: "int", True: "bool"}\nprint(d)', a: '{1: \'bool\'}', why: '1 == True with equal hashes, so the key stays and the value changes.' },
  { id: 'p11', q: 'What does Python print?', code: 'print(-7 // 2)\nprint(-7 % 2)', a: '-4\n1', why: 'Floor division rounds towards minus infinity, not towards zero.' },
  { id: 'p12', q: 'What does Python print?', code: 'x = [1, 2, 3]\nprint(x[5:])\nprint(x[-1:])', a: '[]\n[3]', why: 'Slices never raise IndexError. They just shrug.' }
];
const CLASSIFIEDS = [
  { id: 'w01', head: 'WANTED', title: 'One spare stick of RAM', text: 'Must get along with 47 open tabs. Payment in exposure and leftover chai.', art: 'classified_ram' },
  { id: 'w02', head: 'FOR SALE', title: 'Mechanical keyboard, extremely loud', text: 'Selling due to flatmates. Flatmates also available.', art: '' },
  { id: 'w03', head: 'LOST', title: 'One semicolon', text: 'Last seen near line 482. Family of 300 errors is devastated.', art: '' },
  { id: 'w04', head: 'WANTED', title: 'Junior developer, 12 years’ experience', text: 'In a framework released last Tuesday. Stipend: vibes.', art: '' },
  { id: 'w05', head: 'FOUND', title: 'API key, in a public repo', text: 'Owner may collect it from the four hundred bots who got here first.', art: '' },
  { id: 'w06', head: 'TO LET', title: 'Cosy port 8080', text: 'Current tenant refuses to leave. Bring your own kill command.', art: '' },
  { id: 'w07', head: 'MATRIMONIAL', title: 'Frontend seeks backend', text: 'Must return 200 and mean it. No CORS issues, please.', art: '' },
  { id: 'w08', head: 'FOR SALE', title: 'Side project, 90% complete', text: 'The other 90% is included free. Domain renewed yearly out of guilt.', art: 'classified_ram' },
  { id: 'w09', head: 'WANTED', title: 'Someone who reads the docs', text: 'To sit beside us and say, “It is in the docs.” Museum pay scale.', art: '' },
  { id: 'w10', head: 'SERVICES', title: 'Professional meeting declined', text: 'We reply “Could this be an email?” so you do not have to.', art: '' },
  { id: 'w11', head: 'LOST', title: 'Motivation', text: 'Went out for chai after the third merge conflict. Reward: one working build.', art: '' },
  { id: 'w12', head: 'AUCTION', title: 'GPU, lightly toasted', text: 'Trained one model and heated one Delhi winter. Smells of ambition.', art: 'classified_ram' }
];
const CORNERS = [
  { id: 'k01', type: 'Try this', title: 'Before you trust a benchmark, try your own worst bug.', text: 'Give two models the same broken function. Hide the failing test. Which one fixes the bug without breaking something else?' },
  { id: 'k02', type: 'Question of the week', title: 'Which tool would you miss by Tuesday?', text: 'Imagine every AI tool you use vanished tonight. Which one would you notice first, and which would you forget you were paying for?' },
  { id: 'k03', type: 'Try this', title: 'Explain your project to a ten-year-old.', text: 'Four sentences, no jargon. If you get stuck in sentence two, that is the part of the design you do not understand yet.' },
  { id: 'k04', type: 'Try this', title: 'Delete one thing.', text: 'Find the oldest unused function, flag or dependency in your repo. Remove it, run the tests, and enjoy the lightest commit of your week.' },
  { id: 'k05', type: 'Question of the week', title: 'What do you check before you say “looks good”?', text: 'Write down the three things you actually read in a pull request. Then ask a teammate for theirs and compare.' },
  { id: 'k06', type: 'Try this', title: 'Read one paper backwards.', text: 'Start with the limitations section, then the results, then the abstract. Notice how differently the abstract reads.' },
  { id: 'k07', type: 'Try this', title: 'Break your own prompt.', text: 'Take the prompt you use most and feed it an empty input, a rude one and a very long one. Fix whichever answer embarrasses you.' },
  { id: 'k08', type: 'Question of the week', title: 'Is your backup real?', text: 'A backup you have never restored is a hope with a cron job. When did you last test yours?' },
  { id: 'k09', type: 'Try this', title: 'One hour without autocomplete.', text: 'Solve one small problem from scratch this week. Not for nostalgia. It shows you exactly which skills have gone rusty.' },
  { id: 'k10', type: 'Try this', title: 'Put a price on your side project.', text: 'Add up hosting, domains and API calls for one month. Then decide whether it is a hobby, a product or a subscription to yourself.' },
  { id: 'k11', type: 'Question of the week', title: 'Which error message taught you the most?', text: 'Reply with yours. The best teachers rarely have good formatting.' },
  { id: 'k12', type: 'Try this', title: 'Write the README first.', text: 'For your next small tool, describe how it will be used before writing any code. If the README is confusing, the tool will be too.' }
];
/** Least-used first, in library order. `used` is the list of ids printed in frozen issues. */
function rotate_(pool, used) {
  const n = id => used.filter(u => u === id).length;
  return pool.slice().sort((a, b) => n(a.id) - n(b.id) || pool.indexOf(a) - pool.indexOf(b))[0];
}
