// ============================================================
// STUDENT-FACING CONTENT — edit freely, no AI touches this.
// Techniques written from evidence-based learning science.
// Stories are real (real life / film / animation).
// Quotes rotate daily (see getDailyQuote).
// ============================================================

export const studyTechniques = [
  {
    id: 'active-recall',
    name: 'Active Recall',
    oneLiner: 'Test yourself instead of re-reading.',
    body: `Close the book and try to write down everything you remember. The act of pulling information out of your head — not putting it in — is what builds strong memory. Re-reading feels productive but mostly builds false confidence. After studying a topic, shut everything and ask: "What did I just learn?" Then check what you missed.`,
    try: 'After each chapter, write 5 questions and answer them from memory the next day.',
  },
  {
    id: 'spaced-repetition',
    name: 'Spaced Repetition',
    oneLiner: 'Review at growing intervals, not all at once.',
    body: `Your brain forgets on a predictable curve. Reviewing just before you would forget resets the curve and makes memory last longer each time. Instead of cramming one topic for 3 hours, review it for 20 minutes today, again in 2 days, then in a week. The same total time gives far better retention when spread out.`,
    try: 'Review new material after 1 day, 3 days, 7 days, then 21 days.',
  },
  {
    id: 'pomodoro',
    name: 'The Pomodoro Method',
    oneLiner: 'Study in focused 25-minute sprints.',
    body: `Work with full focus for 25 minutes, then take a 5-minute break. After four rounds, take a longer 15–30 minute break. Short deadlines fight procrastination — starting is easier when you only owe the task 25 minutes. Breaks keep your focus fresh instead of fading after an hour.`,
    try: 'Set a 25-min timer. Phone in another room. One task only.',
  },
  {
    id: 'feynman',
    name: 'The Feynman Technique',
    oneLiner: 'Explain it simply, as if to a child.',
    body: `Pick a concept and explain it in plain words, out loud, as if teaching a 12-year-old. The moment you stumble or reach for jargon, you have found the exact gap in your understanding. Go back, learn that piece, and try again. If you can teach it simply, you truly know it.`,
    try: 'Explain today\'s hardest topic to a friend, a wall, or your phone\'s voice recorder.',
  },
  {
    id: 'interleaving',
    name: 'Interleaving',
    oneLiner: 'Mix different topics in one session.',
    body: `Instead of doing 20 problems of one type in a row, mix problem types. Blocked practice ("all of topic A, then all of topic B") feels smoother but teaches your brain to expect the answer. Mixing forces you to first figure out WHICH method applies — which is exactly the skill exams test.`,
    try: 'In a problem set, shuffle question types instead of grouping them.',
  },
  {
    id: 'sleep',
    name: 'Sleep Is Study Time',
    oneLiner: 'Memory is consolidated while you sleep.',
    body: `While you sleep, your brain replays and locks in what you learned during the day. Pulling an all-nighter to cram trades away the very process that would have saved the information. 7–8 hours of sleep after studying beats 2 extra hours of tired cramming almost every time.`,
    try: 'Review your toughest material right before sleeping, then sleep fully.',
  },
  {
    id: 'two-minute',
    name: 'The Two-Minute Start',
    oneLiner: 'Beat procrastination by starting tiny.',
    body: `When a task feels too big to begin, shrink it: commit to just two minutes. Open the book. Write one line. Solve one problem. Starting is the hardest part — once you are moving, continuing is easy. Motivation usually follows action, not the other way around.`,
    try: 'Dreading a subject? Promise yourself only 2 minutes. You\'ll usually keep going.',
  },
  {
    id: 'distraction-list',
    name: 'The Distraction Parking Lot',
    oneLiner: 'Park stray thoughts, don\'t chase them.',
    body: `When a random thought pops up mid-study ("check phone", "reply to that message"), don't act on it — write it on a "parking lot" paper beside you and keep working. You deal with the list during your break. This stops small urges from breaking your focus while honoring that they mattered.`,
    try: 'Keep a sticky note labelled "later" next to you while studying.',
  },
];

// Real stories — verifiable, from real life, film, and animation.
export const stories = [
  {
    id: 'jordan',
    title: 'Cut From the Team',
    source: 'Real life — Michael Jordan',
    body: `The player widely called the greatest in basketball history was cut from his high-school varsity team as a sophomore. He went home, cried, then used the rejection as fuel — practising relentlessly. He later said, "I have missed more than 9,000 shots in my career. I have lost almost 300 games... I have failed over and over and over again in my life. And that is why I succeed."`,
    lesson: 'Being cut isn\'t the end of the story. It can be the start of it.',
  },
  {
    id: 'rowling',
    title: 'Rejected Twelve Times',
    source: 'Real life — J.K. Rowling',
    body: `Before Harry Potter became one of the best-selling series ever, its manuscript was rejected by twelve publishers. At the time Rowling was broke and a single mother. The publisher who finally said yes warned her to get a day job — "there\'s no money in children\'s books." She kept going anyway.`,
    lesson: 'A "no" is one person\'s opinion, not a verdict on your worth.',
  },
  {
    id: 'edison',
    title: '10,000 Ways That Won\'t Work',
    source: 'Real life — Thomas Edison',
    body: `Edison ran through thousands of failed attempts before a working light bulb. Asked about all that failure, he reframed it entirely: "I have not failed. I've just found 10,000 ways that won't work." Each dead end narrowed the path to the answer.`,
    lesson: 'Every failed attempt is information, not defeat.',
  },
  {
    id: 'kungfu-panda',
    title: 'There Is No Secret Ingredient',
    source: 'Film — Kung Fu Panda',
    body: `Po searches the legendary Dragon Scroll for the secret to power — and finds only a blank, mirror-like surface. The lesson: there is no secret ingredient. What makes you special is simply believing that you are. The magic people look for outside is usually the effort and belief they already carry inside.`,
    lesson: 'You don\'t need a secret. You need to begin, and believe.',
  },
  {
    id: 'finding-nemo',
    title: 'Just Keep Swimming',
    source: 'Film — Finding Nemo',
    body: `When everything feels hopeless and the way forward is dark, Dory offers the simplest possible strategy: "Just keep swimming." Not solve everything. Not see the whole path. Just the next stroke, then the next. Big problems get smaller when you break them into the next small move.`,
    lesson: 'When overwhelmed, do the next small thing. Then the next.',
  },
  {
    id: 'ratatouille',
    title: 'Anyone Can Cook',
    source: 'Film — Ratatouille',
    body: `The chef\'s motto "Anyone can cook" is misunderstood for most of the film. Its real meaning: a great talent can come from anywhere — even a rat in a kitchen. Your background, your school, your starting point don\'t disqualify you. Greatness isn\'t reserved for the people who were "supposed" to have it.`,
    lesson: 'Where you start doesn\'t decide how far you go.',
  },
  {
    id: 'lincoln',
    title: 'The Man Who Kept Losing',
    source: 'Real life — Abraham Lincoln',
    body: `Before becoming one of the most respected presidents in history, Lincoln failed in business, lost several elections, and faced deep personal loss. He lost far more contests than he won. Yet he kept standing back up — and led his country through its hardest chapter.`,
    lesson: 'A long series of losses can still end in something historic.',
  },
  {
    id: 'jack-ma',
    title: 'Rejected by Everyone, Including KFC',
    source: 'Real life — Jack Ma',
    body: `Jack Ma failed his university entrance exam twice. He was rejected from dozens of jobs — reportedly even turned down by KFC, which hired 23 of 24 applicants and rejected only him. He went on to build one of the world\'s largest companies. Early rejection said nothing about his ceiling.`,
    lesson: 'The people who reject you rarely see your full potential. Neither should you judge yourself by their "no".',
  },
];

// Daily quote — deterministic rotation so everyone sees the same one each day,
// and it changes automatically at midnight (local).
const quotes = [
  { text: 'Success is not final, failure is not fatal: it is the courage to continue that counts.', author: 'Winston Churchill' },
  { text: 'It always seems impossible until it\'s done.', author: 'Nelson Mandela' },
  { text: 'The expert in anything was once a beginner.', author: 'Helen Hayes' },
  { text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt' },
  { text: 'Fall seven times, stand up eight.', author: 'Japanese Proverb' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'You don\'t have to be great to start, but you have to start to be great.', author: 'Zig Ziglar' },
  { text: 'Little by little, a little becomes a lot.', author: 'Tanzanian Proverb' },
  { text: 'Believe you can and you\'re halfway there.', author: 'Theodore Roosevelt' },
  { text: 'Failure is only a temporary change in direction to set you straight for your next success.', author: 'Denis Waitley' },
  { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
  { text: 'The only way to learn is by doing. And the only way to fail is by quitting.', author: 'Unknown' },
  { text: 'Hard work beats talent when talent doesn\'t work hard.', author: 'Tim Notke' },
  { text: 'A river cuts through rock not because of its power, but its persistence.', author: 'James N. Watkins' },
  { text: 'Don\'t watch the clock; do what it does. Keep going.', author: 'Sam Levenson' },
  { text: 'Your future is created by what you do today, not tomorrow.', author: 'Robert Kiyosaki' },
  { text: 'The mind is everything. What you think you become.', author: 'Buddha (attributed)' },
  { text: 'Push yourself, because no one else is going to do it for you.', author: 'Unknown' },
  { text: 'Great things never came from comfort zones.', author: 'Unknown' },
  { text: 'Dream it. Wish it. Do it.', author: 'Unknown' },
  { text: 'Study while others are sleeping; work while others are loafing.', author: 'William A. Ward' },
  { text: 'The difference between ordinary and extraordinary is that little extra.', author: 'Jimmy Johnson' },
  { text: 'You are capable of more than you know.', author: 'Unknown' },
  { text: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln (attributed)' },
  { text: 'Every accomplishment starts with the decision to try.', author: 'Unknown' },
  { text: 'The pain of studying is temporary. The regret of not studying lasts forever.', author: 'Unknown' },
  { text: 'Small steps every day add up to big results.', author: 'Unknown' },
  { text: 'Wake up with determination. Go to bed with satisfaction.', author: 'George Lorimer' },
  { text: 'If you get tired, learn to rest, not to quit.', author: 'Banksy' },
  { text: 'Nothing worth having comes easy.', author: 'Theodore Roosevelt' },
  { text: 'Focus on progress, not perfection.', author: 'Unknown' },
];

export function getDailyQuote(date = new Date()) {
  // Days since epoch -> stable index that advances once per day.
  const dayNumber = Math.floor(date.getTime() / 86400000);
  return quotes[dayNumber % quotes.length];
}
