// All visitor-facing story text lives here, so it can be edited without touching the 3D code.

export const PANELS = {
  'Living far from home': 'Many young Tunisians move to another country to study or work. Their families stay at home. They miss birthdays, meals and normal days together.',
  'A personal story': '“We can see their face on a screen, hear their voice and tell them about our day. But when the call ends, they are still far away.”',
  'Together again': 'Our idea for 2050 is a family home you can share from anywhere. People in different countries can talk, have fun and do things together.',
  'How it works': 'A small device sits on the table. It sees how you move and hears your voice. It sends them safely, live, and shows you at your family’s table, life size. Nothing is saved unless you agree.',
  "Grandma's table": 'From France, she can cook with Grandma, ask her questions and tell her about her week.',
  Benefits: 'Family far away can share daily life: a dinner, cooking, a birthday or homework. People feel less alone and stay close.',
  Risks: 'The system takes voices and pictures from your home. People could use it too much. It needs fast internet, it can be expensive, and you cannot hug.',
  'Our answers': 'Messages are locked and safe. There is a clear stop button. Nothing is recorded without a yes. A cheap phone version is possible. It does not replace real visits.',
  'Take the quiz': 'Now it is your turn. You live in another country and it is Grandma’s birthday. What would you do? Click to play.',
};

// Short narration shown when the visitor arrives at each station.
export const CHAPTERS = [
  { tag: 'Chapter 1 · Distance', text: 'She is not the only one. Many Tunisian families have someone who moved far away to study or work.' },
  null,   // station 2 has its own arrival scene, below
  { tag: 'Chapter 3 · Technology', text: 'You have seen it happen. Here is the idea behind it.' },
  { tag: 'Everyday life', text: 'It is not only for birthdays.' },
  { tag: 'Chapter 4 · Good and bad', text: 'Before we bring this home, let’s look at the good and the bad.' },
  { tag: 'Your turn', text: 'You have seen how it could work. Now decide what you would do.' },
];

// Station 2: [seconds after arriving, tag, text, stage of the hologram]
export const ARRIVAL = [
  [0, 'Chapter 2 · The empty chair', 'Back in Tunisia, the family is waiting. One chair is still empty.', 'absent'],
  [6, 'Private family space', 'The system checks who is joining. Only family can come in.', 'verify'],
  [12, 'It is her ✓', 'The connection is open. Watch the empty chair.', 'arrive'],
  [16.5, 'Together, from far away', 'She is here. They cannot touch her, but they can see her, hear her and have fun together.', 'here'],
];
