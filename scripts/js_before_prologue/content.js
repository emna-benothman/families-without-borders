// All visitor-facing story text lives here, so it can be edited without touching the 3D code.

// Replace with the real quiz address; the button and QR code then work automatically.
export const KAHOOT_LINK = '[KAHOOT_LINK]';

export const PANELS = {
  'Living far from home': 'It is Grandma’s birthday. The family wants to celebrate together, but one daughter lives abroad. They can call her, yet they cannot pull out a chair for her. And it is not only birthdays they miss: it is breakfast, small news and ordinary evenings.',
  '1.815 million abroad': 'Tunisians live abroad [SOURCE]. Behind a number like this are parents, sisters, brothers and grandparents who stay in touch across borders, often through a screen.',
  'A personal testimony': '“We can see someone’s face on a screen, hear their voice and tell them about our day, but when the call ends, they’re still far away.” Personal testimony, inspired by the real experience of having a sister living abroad.',
  'Together again': 'In this imagined 2050, the Virtual Family Home gives the absent daughter a place at her own family’s table. They can talk, celebrate and share activities. Each family’s space is private and protected by identity verification. AI never speaks on anyone’s behalf.',
  Cameras: 'In the imagined system, small cameras around each home capture a person from several sides, so relatives see posture and gestures and not just a face. Cameras should run only during a gathering, with a clear light and a switch anyone can use.',
  Microphones: 'Microphones pick up each person’s own voice, including the quiet side conversations that make a meal feel alive. Nothing is invented or completed by AI: if she does not say it, nobody hears it. Muting must always be one touch away.',
  Speakers: 'Speakers would place her voice where her chair is, so that everyone turns toward her naturally. Good sound matters as much as the picture: delay or echo quickly breaks the feeling of sharing one room.',
  'Projection system': 'The projector draws the visiting relative as a soft blue figure in their seat. This is the fictional part: today’s technology cannot form a full, free-standing image in open air. Headsets and special screens are the closest current alternatives.',
  "Grandma's table": 'Couscous is more than a dish: it gathers people. From abroad, she could follow Grandma’s recipe in her own kitchen, eat at the same hour and tell her day across the table. She would share the moment, though not the same plate.',
  Privacy: 'Cameras and microphones inside a home see very intimate moments. The family should decide when the system is on, who can join and whether anything is stored. A gathering should never be recorded, shared or used for advertising without clear consent.',
  'Identity verification': 'Before anyone appears at the table, the system checks who they are. This helps keep strangers and impersonators out of the family space. No check is perfect, so families need a simple way to end a session and report a problem.',
  Cost: 'Cameras, projectors and a fast connection cost money, both at home and abroad. If only some families can afford it, the technology could widen a gap. Shared community rooms or simpler versions might help. Real prices are unknown: [FIGURE + SOURCE].',
  'Internet dependency': 'The gathering depends on a fast, stable connection on both sides, and on electricity. A weak signal could freeze her mid-sentence or make voices lag. An ordinary phone or video call should always remain available as a backup.',
  'No touch, no taste': 'A hologram cannot hug Grandma, pass the bread or taste the couscous. It may make distance feel smaller, but it does not remove it. It should support visits and real time together, never replace them or make anyone feel they need not come home.',
  'Technical limits': 'Free-air holograms like the one in this house are not practical technology today. Light needs a surface or medium to form an image. This exhibition imagines 2050: it is a proposal to discuss, not a product that already exists.',
  'Take the quiz': 'What did you discover at the family table? Test yourself on distance, connection, technology and its limits. Scan the code with your phone, or click here to open the Kahoot quiz.',
  'QR code': 'Scan with your phone to join the quiz.',
};

// Short narration shown when the visitor arrives at each station.
export const CHAPTERS = [
  { tag: 'Chapter 1 · Distance', text: 'Tonight is Grandma’s birthday. Cake, tea, everyone she loves. Almost everyone: her granddaughter lives in another country. This suitcase is where the distance began.' },
  null,   // station 2 has its own arrival scene, below
  { tag: 'Chapter 3 · Technology', text: 'How could an empty chair become a place again? Look inside the idea: cameras that see, microphones that listen, speakers that place her voice, and a projector that draws her in light.' },
  { tag: 'Chapter 4 · Everyday life', text: 'A celebration is one evening. A family is every day. Grandma starts the couscous; far away, her granddaughter cooks along and asks, again, how much harissa.' },
  { tag: 'Chapter 5 · Limits', text: 'She looked almost close enough to touch. She was not. Before welcoming this into a home, a family should ask what it protects, what it costs and what it can never give.' },
  { tag: 'Epilogue · Your turn', text: 'The candles are out and the call has ended. Technology can set a place at the table; people still have to sit down. What would you keep, change or refuse?' },
];

// Station 2: [seconds after arriving, tag, text, stage of the hologram]
export const ARRIVAL = [
  [0, 'Chapter 2 · The empty chair', 'The table is set and the candles are lit. One chair is still waiting.', 'absent'],
  [5, 'Siwar narrates', '“Now imagine if, in 2050, this family could enter the same virtual home, sit around one table, talk, celebrate and share activities, even while living in different countries. This is the idea behind our Virtual Family Home.”', 'absent'],
  [15, 'Private family space', 'Verifying identity… Only invited family members can join this table.', 'verify'],
  [18, 'Identity confirmed ✓', 'Watch the projector. Light rises from the table toward her chair.', 'arrive'],
  [24, 'Together, from far away', 'Grandma sees her granddaughter across the candles. She speaks only for herself: AI never speaks on anyone’s behalf. She is not truly here, but tonight nobody sings without her.', 'here'],
];
