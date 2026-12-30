// Who says what. Phones are numbered in the order they scan the QR code.
import { PANELS } from './content.js';
export const TEAM = ['Emna', 'Farah', 'Yassine', 'Aziz', 'Nourhene', 'Siwar'];

// [screen, speaker (0–5), what to say]. In tour order, one entry for every press of Next.
// "scene: …" is the family scene shown just before a card; the card itself is read word for word.
const card = (title, speaker) => [title, speaker, PANELS[title]];

export const SCRIPT = [
  ['Meet Grandma', 0, 'Hello everyone! This is our expo, Families Without Borders, 2050. Meet Grandma. Tonight is her birthday in Tunisia.'],
  ['One empty chair', 1, 'But look, one chair is empty. Her granddaughter moved to France. Grandma still pours a glass for her.'],
  ['A memory · The airport', 2, 'This is the day she left. One bag, one plane, and a family trying to smile.'],
  ['station 0', 3, 'Our first room is about distance. She is not the only one who moved away.'],
  ['scene: Living far from home', 4, 'A birthday at home, with one chair left empty.'],
  card('Living far from home', 4),
  ['scene: A personal story', 5, 'This mother is on a video call with her daughter.'],
  card('A personal story', 5),
  ['Far from home', 0, 'So where is the granddaughter tonight? Let’s follow her.'],
  ['Tunisia → France', 0, 'We leave Tunisia, cross the sea, and arrive in Paris.'],
  ['One dinner, two homes', 1, 'It is 2050. She is alone in her flat, but her family is around her as holograms.'],
  ['1 · Scan', 2, 'How does it work? Step one: a small device sees how she moves.'],
  ['2 · Listen', 3, 'Step two: microphones hear her voice.'],
  ['3 · Send', 4, 'Step three: her picture and voice go safely to Tunisia, live.'],
  ['4 · Appear', 5, 'Step four: she appears at home, made of light.'],
  ['station 1', 5, 'Back in Tunisia, the system checks that it is really her. Now watch the empty chair.'],
  card('Together again', 1),
  ['table', 2, 'And here she is, sitting with them for Grandma’s birthday.'],
  ['station 2', 3, 'Now let’s open the device. Inside there are cameras, microphones, speakers, a light, a small computer and a battery.'],
  ['scene: How it works', 4, 'Her little brother tries it too, and she sits with him.'],
  card('How it works', 4),
  ['station 4', 5, 'Every new tool has a good side and a bad side. Let’s look at both.'],
  ['scene: Benefits', 0, 'Here she helps her brother with homework, from far away.'],
  card('Benefits', 0),
  ['scene: Risks', 1, 'Her mother reaches out, but she cannot hug a hologram.'],
  card('Risks', 1),
  ['scene: Our answers', 2, 'Her father has a clear stop button.'],
  card('Our answers', 2),
  ['station 5', 3, 'Now it is your turn. We want to hear what you would do.'],
  ['scene: Take the quiz', 4, 'The whole family is waiting for your answer.'],
  ['Take the quiz', 4, 'It is Grandma’s birthday and you live abroad. What would you do? Let’s play!'],
  ['thanks', 0, 'Thank you for listening! All six of us say: thank you!'],
];
