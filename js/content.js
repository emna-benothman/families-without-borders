// All visitor-facing story text lives here, so it can be edited without touching the 3D code.

export const PANELS = {
  'Living far from home': 'Many young Tunisians leave to study or work abroad. Their families stay behind. Birthdays, shared meals and everyday moments go on without them.',
  'A personal testimony': '“We can see someone’s face on a screen, hear their voice and tell them about our day. But when the call ends, they’re still far away.”',
  'Together again': 'This is our idea for 2050: a virtual family home, where people in different countries can talk, celebrate and do things together.',
  'How it works': 'One small device sits on the table. It scans your movements and records your voice, sends them live and encrypted, and shows you in your relative’s home as a life-size hologram. Nothing is saved unless you agree.',
  "Grandma's table": 'Couscous day. From France, she cooks along with Grandma, asks how much harissa to add, and tells her about her week.',
  Benefits: 'Relatives abroad can share daily life: a dinner, a birthday, or homework with a child. It can reduce loneliness and make family bonds stronger.',
  Risks: 'The system collects voices, images and private moments. People could depend too much on virtual visits. It needs fast internet, may be expensive, and cannot give a real hug.',
  'Our answers': 'Encrypted conversations, a clear stop button, no recording without permission, and a low-cost phone version. It should support real visits, never replace them.',
  'Take the quiz': 'Now it is your turn. You live abroad and it is Grandma’s birthday: what would you do? Click to play.',
};

// Short narration shown when the visitor arrives at each station.
export const CHAPTERS = [
  { tag: 'Chapter 1 · Distance', text: 'This suitcase is where the distance began. Look around: her story is not the only one like it.' },
  null,   // station 2 has its own arrival scene, below
  { tag: 'Chapter 3 · Technology', text: 'How can someone far away take a seat at the table? Here is the idea behind it.' },
  { tag: 'Chapter 4 · Everyday life', text: 'A few days later, an ordinary afternoon in Grandma’s kitchen.' },
  { tag: 'Chapter 5 · Limits', text: 'Before bringing this into our homes, let’s look at both sides.' },
  { tag: 'Your turn', text: 'You have seen how it could work. Now decide what you would do.' },
];

// Station 2: [seconds after arriving, tag, text, stage of the hologram]
export const ARRIVAL = [
  [0, 'Chapter 2 · The empty chair', 'Now the evening begins. Everyone takes their place around the table.', 'absent'],
  [8, 'Private family space', 'The system checks who is joining, so only invited family members can enter.', 'verify'],
  [13, 'Identity confirmed ✓', 'Watch her empty chair.', 'arrive'],
  [17.5, 'Together, from far away', 'She appears in her own seat. She cannot touch them, but tonight they can sing together.', 'here'],
];
