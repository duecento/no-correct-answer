// Runs the game against a canned stand-in for Gemini: no key, no network.
import { createServer } from 'node:http';

const STOCK = `
# opinion
Name something you'd take to a desert island|Knife 217, Water 183, Boat 112, Phone 74, Matches 58, Tent 43, Book 31, Hammock 12
Name the best thing about a rainy day|Staying in bed 231, The sound 168, Reading 92, Watching films 87, Hot drinks 61, The smell 55, Puddles 29, No gardening 11
Name an excuse for being late|Traffic 389, Overslept 172, Missed the bus 96, Train delay 71, Car trouble 44, Lost keys 32, The kids 26, Forgot 8
Name a superpower you would actually use|Flying 287, Invisibility 194, Teleporting 153, Time travel 91, Mind reading 68, Super strength 34, Healing 23, Talking to animals 13
Name a sound that instantly annoys you|Alarm clock 214, Chewing 187, Car horns 109, Snoring 94, Barking 73, Drilling 52, Crying baby 41, Dripping tap 18
Name something you always lose|Keys 341, Phone 148, Socks 117, Glasses 83, Pens 64, Patience 27, Umbrella 24, Hair ties 13
Name the first thing you'd buy after winning the lottery|House 402, Car 163, Holiday 128, Boat 31, Clothes 28, Watch 19, Island 12, Champagne 7
Name a smell that makes you happy|Fresh bread 223, Coffee 191, Cut grass 126, Flowers 72, Rain 61, Vanilla 38, Petrol 21, Old books 14
Name a job you'd be terrible at|Surgeon 198, Teacher 103, Accountant 97, Pilot 84, Chef 66, Salesperson 47, Police officer 36, Dentist 22
Name a small thing that ruins a morning|No coffee 186, Rain 114, Stubbed toe 103, Loud alarm 91, No milk 76, Cold shower 63, Traffic 58, Wet socks 34
Name something people pretend to enjoy|Work 173, Opera 91, Kale 84, Small talk 79, Running 72, Parties 61, Modern art 43, Networking 29
Name a food you could eat every day|Pizza 242, Rice 128, Chocolate 113, Pasta 107, Bread 71, Cheese 62, Eggs 44, Noodles 27
Name something you'd save from a flooded house|Pets 298, Photos 163, Phone 104, Passport 87, Laptop 74, Jewellery 31, Money 29, Guitar 9
Name a reason to leave a party early|Tired 311, Bored 187, Work tomorrow 121, Headache 64, Babysitter 48, Last train 37, Bad music 33, An ex 16
Name something worth paying extra for|Shoes 147, Mattress 139, Food 128, Holidays 83, Coffee 61, Tools 34, Headphones 28, Toilet paper 23
Name a skill you wish you'd learned as a child|Piano 196, Another language 188, Swimming 97, Cooking 74, Guitar 69, Coding 57, Drawing 48, Dancing 31
Name the worst thing to step on barefoot|Lego 437, Glass 173, Nail 98, Plug 62, Dog mess 51, Slug 27, Hedgehog 13, Cat toy 6
What can you bring to school?|Books 243, Lunch 167, Pencil case 148, Phone 93, Laptop 72, Water bottle 58, Calculator 26, Football 17
Name a household chore you secretly like|Cooking 164, Vacuuming 132, Laundry 118, Washing up 97, Ironing 54, Gardening 52, Dusting 21, Folding 19
Name what a ghost does all day|Haunt people 268, Sleep 127, Float around 112, Move furniture 73, Moan 56, Watch people 53, Get bored 36, Slam doors 24
# category
Name a country in Africa|Egypt 204, South Africa 191, Nigeria 143, Kenya 117, Morocco 82, Ghana 41, Ethiopia 33, Tanzania 19
Name a pizza topping|Pepperoni 362, Cheese 148, Mushroom 121, Ham 73, Pineapple 64, Olives 37, Onion 22, Anchovies 14
Name a musical instrument|Guitar 313, Piano 266, Drums 104, Violin 88, Flute 42, Trumpet 35, Saxophone 21, Harp 9
Name an animal you might see on safari|Lion 341, Elephant 238, Giraffe 127, Zebra 78, Rhino 39, Hippo 24, Cheetah 17, Warthog 6
Name a green vegetable|Broccoli 274, Spinach 133, Cucumber 118, Lettuce 107, Peas 86, Cabbage 57, Green beans 41, Kale 28
Name an Olympic sport|Swimming 203, Athletics 171, Gymnastics 134, Football 87, Boxing 52, Tennis 48, Fencing 31, Archery 22
Name a European capital city|Paris 291, London 223, Rome 109, Berlin 97, Madrid 82, Lisbon 31, Vienna 27, Athens 23
Name a breed of dog|Labrador 218, Poodle 124, German shepherd 121, Bulldog 93, Golden retriever 86, Chihuahua 58, Beagle 37, Dalmatian 18
Name a planet or moon|Mars 263, Earth 174, Saturn 137, Jupiter 128, Venus 74, Pluto 47, The Moon 43, Titan 8
Name a type of hat|Baseball cap 253, Top hat 146, Beanie 118, Cowboy hat 97, Fedora 68, Sun hat 52, Beret 38, Bowler 21
Name a board game|Monopoly 376, Chess 187, Scrabble 98, Cluedo 53, Ludo 44, Risk 27, Catan 26, Draughts 19
Name an ice cream flavour|Vanilla 287, Chocolate 254, Strawberry 126, Mint choc chip 81, Pistachio 43, Coffee 23, Mango 22, Coconut 11
Name a job in a hospital|Doctor 312, Nurse 294, Surgeon 87, Cleaner 41, Receptionist 36, Porter 24, Pharmacist 21, Radiographer 13
Name a creature that lives in the sea|Shark 246, Whale 163, Dolphin 134, Octopus 91, Crab 47, Jellyfish 43, Turtle 34, Seahorse 12
Name a fairy tale character|Cinderella 228, Snow White 189, Red Riding Hood 114, Rapunzel 61, Sleeping Beauty 58, Pinocchio 39, Hansel 24, Rumpelstiltskin 14
Name something with wheels|Car 372, Bicycle 194, Bus 63, Skateboard 58, Train 47, Lorry 38, Suitcase 26, Shopping trolley 17
Name a spice or herb|Pepper 173, Cinnamon 121, Basil 118, Turmeric 82, Cumin 76, Paprika 63, Oregano 47, Saffron 24
Name a famous painter|Picasso 257, Van Gogh 221, Leonardo da Vinci 187, Monet 79, Michelangelo 54, Frida Kahlo 33, Rembrandt 28, Dali 26
Name a kind of bird|Eagle 176, Parrot 118, Sparrow 104, Pigeon 97, Robin 61, Owl 58, Penguin 47, Crow 42
Name a tool in a toolbox|Hammer 387, Screwdriver 268, Spanner 87, Pliers 46, Saw 32, Tape measure 27, Drill 26, Spirit level 9
`;

const questions = [];
let kind;
for (const line of STOCK.trim().split('\n')) {
  if (line.startsWith('#')) { kind = line.slice(2); continue; }
  const [question, answers] = line.split('|');
  const survey = answers.split(', ').map((item) => {
    const [, answer, people] = item.match(/^(.+) (\d+)$/);
    return { answer, people: Number(people) };
  });
  questions.push({ kind, question, survey });
}

// Four of each kind, skipping the already-asked questions listed in the prompt.
function pick(prompt) {
  const asked = new Set(prompt.split('\n').map((line) => line.replace(/^- /, '')));
  const fresh = questions.filter((q) => !asked.has(q.question)).sort(() => Math.random() - 0.5);
  return ['opinion', 'category'].flatMap((k) => fresh.filter((q) => q.kind === k).slice(0, 4));
}

// A crude stand-in for judgement: "ostrich" never fits unless listed, and category
// questions reject anything that is a listed answer to some other question.
function isNonsense(question, said) {
  if (said === 'ostrich') return true;
  return questions.find((q) => q.question === question)?.kind === 'category'
    && questions.some((q) => q.survey.some((row) => row.answer.toLowerCase() === said));
}

const fake = createServer(async (req, res) => {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  let output;
  if (body.response_format.schema.properties.questions) {
    output = { questions: pick(body.input) };
  } else {
    const { question, survey, player_answer: said } = JSON.parse(body.input);
    const hit = survey.find((row) => row.answer.toLowerCase() === said.toLowerCase());
    output = {
      is_answer: /[aeiouy]/i.test(said),
      fits: Boolean(hit) || !isNonsense(question, said.toLowerCase()),
      match: hit?.number ?? 0,
      people: hit?.people ?? said.length % 12,
      label: said[0].toUpperCase() + said.slice(1),
      comment: hit ? 'A comfortable choice, and you will have company.' : 'You have wandered off the path and seem quite happy there.',
    };
  }
  setTimeout(() => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(output) }] }] }));
  }, 500);
});

fake.listen(0, '127.0.0.1', async () => {
  process.env.GEMINI_BASE_URL = `http://127.0.0.1:${fake.address().port}`;
  process.env.GEMINI_API_KEY = 'demo';
  process.env.NCA_DEMO = '1';
  process.env.NCA_DEMO_STOCK = String(questions.length);
  process.env.PORT ??= '3001';
  await import('../server.js');
});
