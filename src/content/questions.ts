// Question banks. IDs are stored in the database, so never reuse or renumber an ID:
// add new questions with new IDs, and retire old ones by leaving them in place.

export interface Question {
  id: string
  text: string
  options: string[]
}

/** One a day; both answer for themselves, and you match if you pick the same thing. */
export const DAILY: Question[] = [
  { id: 'd001', text: 'Perfect Friday night?', options: ['Cozy night in', 'Out with friends', 'Date night, just us', 'Depends on the week'] },
  { id: 'd002', text: 'Best way to make up after an argument?', options: ['Talk it all out', 'A long hug', 'Give it some space first', 'Laugh it off'] },
  { id: 'd003', text: 'Dream holiday?', options: ['Beach and sun', 'City break', 'Mountains or cabin', 'Road trip'] },
  { id: 'd004', text: 'How do you most like to feel loved?', options: ['Words', 'Quality time', 'Touch', 'Acts of service'] },
  { id: 'd005', text: 'Sunday morning plan?', options: ['Sleep in', 'Brunch out', 'Workout', 'Church or quiet time'] },
  { id: 'd006', text: 'Best way to plan date night?', options: ['Take turns', 'Plan it together', 'Surprise each other', 'Keep it spontaneous'] },
  { id: 'd007', text: 'Best gift?', options: ['Something handmade', 'An experience', 'Something I mentioned once', 'A heartfelt note'] },
  { id: 'd008', text: 'If we won the lottery tomorrow, first move?', options: ['Buy a house', 'Travel the world', 'Invest it all', 'Look after family'] },
  { id: 'd009', text: 'Ideal number of texts during a workday?', options: ['Constant', 'A few check-ins', 'One good-morning is enough', 'Just call me'] },
  { id: 'd010', text: 'Movie night pick?', options: ['Comedy', 'Romance', 'Thriller or horror', 'Action'] },
  { id: 'd011', text: 'Where would we live in 10 years?', options: ['Big city', 'Quiet suburb', 'Countryside', 'Another country'] },
  { id: 'd012', text: 'Best kind of date?', options: ['Dinner somewhere new', 'Something active', 'Cook together at home', 'A little adventure'] },
  { id: 'd013', text: 'When stressed, I need…', options: ['To vent', 'Solutions', 'Distraction', 'Alone time'] },
  { id: 'd014', text: 'Pets?', options: ['Dog', 'Cat', 'Both!', 'No pets'] },
  { id: 'd015', text: 'Biggest green flag in a partner?', options: ['Kindness', 'Humour', 'Ambition', 'Loyalty'] },
  { id: 'd016', text: 'How should we split chores?', options: ['Strict rota', 'Whoever has time', 'Each has their own jobs', 'Do them together'] },
  { id: 'd017', text: 'Favourite season?', options: ['Spring', 'Summer', 'Autumn', 'Winter'] },
  { id: 'd018', text: 'Celebrating a big win?', options: ['Big party', 'Fancy dinner', 'Quiet night together', 'Treat ourselves'] },
  { id: 'd019', text: 'Morning person or night owl?', options: ['Morning person', 'Night owl', 'Neither, I’m always tired', 'Both somehow'] },
  { id: 'd020', text: 'Most important thing in a relationship?', options: ['Trust', 'Communication', 'Fun', 'Respect'] },
  { id: 'd021', text: 'PDA?', options: ['Love it', 'A little is fine', 'Keep it private', 'Depends where we are'] },
  { id: 'd022', text: 'Our next big adventure should be…', options: ['A trip abroad', 'Moving somewhere new', 'Learning something together', 'Starting a project'] },
  { id: 'd023', text: 'Best way to spend a rainy day?', options: ['Films and blankets', 'Board games', 'Cooking or baking', 'Nap'] },
  { id: 'd024', text: 'How often should we have a proper date?', options: ['Every week', 'Every two weeks', 'Monthly', 'Whenever it happens'] },
  { id: 'd025', text: 'Friends over or going out?', options: ['Host at ours', 'Go out', 'Small groups only', 'Just us is best'] },
  { id: 'd026', text: 'Best way to say sorry?', options: ['Say it straight away', 'Show it with actions', 'A thoughtful gesture', 'Talk once things cool down'] },
  { id: 'd027', text: 'Money style?', options: ['Saver', 'Spender', 'Balanced', 'Depends on the month'] },
  { id: 'd028', text: 'Holiday style?', options: ['Packed itinerary', 'Total relaxation', 'Mix of both', 'Wing it'] },
  { id: 'd029', text: 'Which song vibe are we?', options: ['Slow love song', 'Upbeat bop', 'Old school classic', 'Chaotic playlist'] },
  { id: 'd030', text: 'Anniversary plan?', options: ['Trip away', 'Recreate our first date', 'Dinner and gifts', 'Something totally new'] },
  { id: 'd031', text: 'Bigger dealbreaker?', options: ['Being late all the time', 'Bad texting', 'Messiness', 'Never planning anything'] },
  { id: 'd032', text: 'If we had a free day together tomorrow?', options: ['Stay in bed', 'Day trip', 'Get stuff done', 'See friends together'] },
  { id: 'd033', text: 'How should we say “I love you”?', options: ['Out loud, often', 'Little notes and texts', 'Through actions', 'Small surprises'] },
  { id: 'd034', text: 'Best compliment to receive?', options: ['You look amazing', 'You’re so smart', 'You make me laugh', 'I’m proud of you'] },
  { id: 'd035', text: 'Ideal wedding (ours or in general)?', options: ['Big celebration', 'Small and intimate', 'Destination', 'Just sign the papers'] },
]

/** Each partner answers about themself AND guesses what the other picked. */
export const QUIZ: Question[] = [
  { id: 'q001', text: 'Go-to comfort food?', options: ['Pizza', 'Something spicy', 'Sweet treats', 'Home cooking'] },
  { id: 'q002', text: 'Biggest pet peeve?', options: ['Loud chewing', 'Lateness', 'Mess', 'Slow walkers'] },
  { id: 'q003', text: 'Dream job if money didn’t matter?', options: ['Creative work', 'Travel the world', 'Helping people', 'Running my own business'] },
  { id: 'q004', text: 'First thing in the morning?', options: ['Check my phone', 'Coffee or tea', 'Shower', 'Snooze… again'] },
  { id: 'q005', text: 'Superpower of choice?', options: ['Teleport', 'Read minds', 'Fly', 'Stop time'] },
  { id: 'q006', text: 'How do I recharge?', options: ['Sleep', 'Time with people', 'Alone time', 'Exercise'] },
  { id: 'q007', text: 'Favourite way to spend money?', options: ['Food', 'Clothes', 'Experiences', 'Tech or gadgets'] },
  { id: 'q008', text: 'Biggest fear?', options: ['Heights', 'Spiders or bugs', 'Failure', 'Being alone'] },
  { id: 'q009', text: 'What would I grab in a fire?', options: ['Phone', 'Photos', 'Laptop', 'Nothing, just run'] },
  { id: 'q010', text: 'Ideal pizza topping?', options: ['Pepperoni', 'Pineapple', 'Veggie', 'Just cheese'] },
  { id: 'q011', text: 'Most likely to cry at…', options: ['A sad film', 'An advert', 'Good news', 'Never cry'] },
  { id: 'q012', text: 'Which chore do I hate most?', options: ['Dishes', 'Laundry', 'Cleaning the bathroom', 'Taking out the bin'] },
  { id: 'q013', text: 'My hidden talent?', options: ['Cooking', 'Singing or dancing', 'Remembering everything', 'Making people laugh'] },
  { id: 'q014', text: 'What do I do when I can’t sleep?', options: ['Scroll my phone', 'Watch something', 'Overthink', 'Get a snack'] },
  { id: 'q015', text: 'Favourite time of day?', options: ['Early morning', 'Afternoon', 'Evening', 'Late night'] },
  { id: 'q016', text: 'Drink order?', options: ['Coffee', 'Tea', 'Juice or soda', 'Water, honestly'] },
  { id: 'q017', text: 'Which would I rather give up?', options: ['Social media', 'Sweets', 'Music', 'Takeaways'] },
  { id: 'q018', text: 'How do I act when I’m hungry?', options: ['Grumpy', 'Quiet', 'Totally fine', 'Talk only about food'] },
  { id: 'q019', text: 'My favourite feature of yours?', options: ['Eyes', 'Smile', 'Laugh', 'Hands'] },
  { id: 'q020', text: 'Which era would I time travel to?', options: ['Ancient times', 'The 80s or 90s', 'The future', 'Stay right here'] },
  { id: 'q021', text: 'Weekend energy?', options: ['Busy plans', 'Total rest', 'Errands and chores', 'See how it goes'] },
  { id: 'q022', text: 'Best present I’ve ever been given was…', options: ['Something sentimental', 'Something expensive', 'A trip', 'A surprise'] },
  { id: 'q023', text: 'In a group chat I’m the…', options: ['Meme sender', 'Planner', 'Silent reader', 'Voice-note sender'] },
  { id: 'q024', text: 'Favourite cuisine?', options: ['Italian', 'Asian', 'African', 'Mexican'] },
  { id: 'q025', text: 'Would I rather…', options: ['Be famous', 'Be rich', 'Be wise', 'Be loved by everyone'] },
]

/** Rapid-fire pairs; you're in sync when you pick the same side. */
export const THIS_OR_THAT: Question[] = [
  { id: 't001', text: '', options: ['Beach', 'Mountains'] },
  { id: 't002', text: '', options: ['Sweet', 'Savoury'] },
  { id: 't003', text: '', options: ['Call', 'Text'] },
  { id: 't004', text: '', options: ['Cats', 'Dogs'] },
  { id: 't005', text: '', options: ['Early bird', 'Night owl'] },
  { id: 't006', text: '', options: ['Netflix', 'Night out'] },
  { id: 't007', text: '', options: ['Summer', 'Winter'] },
  { id: 't008', text: '', options: ['Coffee', 'Tea'] },
  { id: 't009', text: '', options: ['Plan it', 'Wing it'] },
  { id: 't010', text: '', options: ['Books', 'Films'] },
  { id: 't011', text: '', options: ['City', 'Countryside'] },
  { id: 't012', text: '', options: ['Breakfast', 'Dinner'] },
  { id: 't013', text: '', options: ['Big party', 'Small hangout'] },
  { id: 't014', text: '', options: ['Hot shower', 'Cold shower'] },
  { id: 't015', text: '', options: ['Fries', 'Rice'] },
  { id: 't016', text: '', options: ['Save', 'Splurge'] },
  { id: 't017', text: '', options: ['Hugs', 'Kisses'] },
  { id: 't018', text: '', options: ['Sunrise', 'Sunset'] },
  { id: 't019', text: '', options: ['Road trip', 'Flight'] },
  { id: 't020', text: '', options: ['Chocolate', 'Ice cream'] },
  { id: 't021', text: '', options: ['Spontaneous', 'Routine'] },
  { id: 't022', text: '', options: ['Board games', 'Video games'] },
  { id: 't023', text: '', options: ['Cook at home', 'Order in'] },
  { id: 't024', text: '', options: ['Sneakers', 'Heels or boots'] },
  { id: 't025', text: '', options: ['Rom-com', 'Horror'] },
  { id: 't026', text: '', options: ['Morning workout', 'Evening workout'] },
  { id: 't027', text: '', options: ['Window seat', 'Aisle seat'] },
  { id: 't028', text: '', options: ['Texting first', 'Waiting for them'] },
  { id: 't029', text: '', options: ['Messy bed', 'Made bed'] },
  { id: 't030', text: '', options: ['Pancakes', 'Waffles'] },
  { id: 't031', text: '', options: ['Live music', 'Comedy show'] },
  { id: 't032', text: '', options: ['Handwritten letter', 'Voice note'] },
  { id: 't033', text: '', options: ['Big wedding', 'Elope'] },
  { id: 't034', text: '', options: ['Pool', 'Ocean'] },
  { id: 't035', text: '', options: ['Spicy', 'Mild'] },
  { id: 't036', text: '', options: ['Matching outfits', 'Never'] },
]

export const QUIZ_LENGTH = 6
export const TOT_LENGTH = 10

const byId = new Map([...DAILY, ...QUIZ, ...THIS_OR_THAT].map((q) => [q.id, q]))
export const questionById = (id: string) => byId.get(id)

export function pick(bank: Question[], n: number): string[] {
  const ids = bank.map((q) => q.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids.slice(0, n)
}

/** Local calendar date, e.g. 2026-12-08. */
export function todayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** The same daily question for everyone on a given date; cycles through the bank. */
export function dailyQuestionFor(key: string): Question {
  const [y, m, d] = key.split('-').map(Number)
  const day = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)
  return DAILY[day % DAILY.length]
}
