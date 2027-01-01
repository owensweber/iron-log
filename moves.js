// Yoga poses and routines, daily core/posture/pelvic floor work, and starter physical therapy exercises.
// Wording and routines are written for this app. Each pose: name, picture (photo file or drawn figure), cue, easier option.
// two: done on both sides. sh: loads the shoulders, with a swap used while "easy on shoulders" is on.
export const POSES = {
  breath: { n: 'Easy breathing', fig: 'breathe', c: 'Lie on your back, knees bent. Breathe in through your nose and let your belly rise. Breathe out slowly.' },
  mountain: { n: 'Mountain', fig: 'mountain', c: 'Stand tall, feet under hips. Weight even on both feet, arms long, chin level.' },
  cat: { n: 'Cat', photo: 'cat', c: 'On hands and knees, breathe out and round your back up. Let your head hang.' },
  cow: { n: 'Cow', photo: 'cow', c: 'On hands and knees, breathe in, let your belly drop and lift your chest.' },
  child: { n: "Child's pose", photo: 'child', c: 'Knees wide, sit back toward your heels, rest your forehead down. Arms long or by your sides.', e: 'Put a pillow under your chest or hips.' },
  dog: { n: 'Downward dog', photo: 'dog', c: 'Hands shoulder width, hips up and back. Keep a small bend in your knees and a long spine.', e: 'Hands on a chair or a wall.', sh: 'puppy' },
  puppy: { n: 'Wall dog', fig: 'walldog', c: 'Hands on a wall or counter at hip height. Walk back until your back is flat. Push your hips away.' },
  fold: { n: 'Standing forward fold', photo: 'fold', c: 'Bend your knees and hang from your hips. Let your head and arms go heavy.', e: 'Rest your hands on your shins or a block.' },
  lowlunge: { n: 'Low lunge', photo: 'lowlunge', c: 'One foot forward, back knee down. Tuck your hips under and sink gently. Arms up or hands on your thigh.', two: 1, e: 'Fold a towel under your knee.' },
  tree: { n: 'Tree', photo: 'tree', c: 'Foot on your calf or inner thigh, never on the knee. Look at one fixed point.', two: 1, e: 'Keep your toes on the floor or hold a wall.' },
  chair: { n: 'Chair', photo: 'chair', c: 'Sit back as if into a chair. Weight in your heels, chest lifted, arms up or at your chest.' },
  warrior1: { n: 'Warrior 1', photo: 'warrior1', c: 'Long stance, front knee bent over the ankle, back heel down. Hips face forward, arms up.', two: 1, e: 'Shorten your stance, hands on hips.' },
  warrior2: { n: 'Warrior 2', fig: 'warrior2', c: 'Wide stance, front knee bent over the ankle. Arms long to each side, look over your front hand.', two: 1, e: 'Shorten your stance.' },
  warrior3: { n: 'Warrior 3', photo: 'warrior3', c: 'Balance on one leg and tip forward until your body and back leg are level. Hips square.', two: 1, e: 'Hands on a chair or a wall.' },
  triangle: { n: 'Triangle', photo: 'triangle', c: 'Wide stance, legs straight. Reach out over your front leg, then lower your hand to your shin. Open your chest.', two: 1, e: 'Hand on a block or chair.' },
  sideangle: { n: 'Side angle', photo: 'sideangle', c: 'From warrior 2, rest your forearm on your front thigh or your hand on the floor. Reach the top arm overhead.', two: 1, e: 'Forearm on your thigh.' },
  pyramid: { n: 'Pyramid', photo: 'pyramid', c: 'Short stance, both legs straight. Fold over your front leg with a long back.', two: 1, e: 'Hands on blocks or a chair.' },
  wide: { n: 'Wide-legged fold', photo: 'wide', c: 'Feet wide, hinge at your hips, hands to the floor. Let your head hang.', e: 'Hands on a chair.' },
  halfmoon: { n: 'Half moon', photo: 'halfmoon', c: 'Balance on one leg with your hand on the floor or a block. Lift the back leg level and open your chest.', two: 1, e: 'Stand with your back against a wall.' },
  revtriangle: { n: 'Revolved triangle', photo: 'revtriangle', c: 'Hips face your front leg. Lower the opposite hand and turn your chest open.', two: 1, e: 'Hand on a block, shorter stance.' },
  revchair: { n: 'Twisting chair', photo: 'revchair', c: 'From chair, bring your palms together and hook an elbow outside the opposite knee. Keep your knees level.', two: 1 },
  eagle: { n: 'Eagle', photo: 'eagle', c: 'Cross one thigh over the other and sit low. Wrap your arms in front and lift your elbows.', two: 1, e: 'Hug your shoulders instead of wrapping.' },
  dancer: { n: 'Dancer', photo: 'dancer', c: 'Stand on one leg, hold the other ankle and press it back. Reach forward and stay tall.', two: 1, e: 'Hold a wall, use a strap on your foot.', sh: 'tree' },
  squat: { n: 'Yoga squat', fig: 'squat', c: 'Feet a little wider than hips, sink low, elbows inside knees. Let your hips relax open.', e: 'Sit on a block or put a towel under your heels.' },
  plank: { n: 'High plank', fig: 'highplank', c: 'Hands under shoulders, body in one line. Push the floor away and keep breathing.', e: 'Knees down.', sh: 'fplank' },
  fplank: { n: 'Forearm plank', fig: 'plank', c: 'Elbows under shoulders, body in one line. Squeeze your glutes gently.', e: 'Knees down.' },
  chaturanga: { n: 'Low plank', fig: 'chaturanga', c: 'From plank, lower halfway with your elbows close to your ribs. Hold briefly, then lower. Repeat with control.', e: 'Knees down.', sh: 'fplank' },
  sideplank: { n: 'Side plank', photo: 'sideplank', c: 'Hand under your shoulder, hips high, feet stacked. Reach the top arm up.', two: 1, e: 'Bottom knee down.', sh: 'fplank' },
  cobra: { n: 'Cobra', photo: 'cobra', c: 'Lie face down, hands by your ribs. Lift your chest with your back, not your arms.', e: 'Stay lower, or rest on your forearms.' },
  sphinx: { n: 'Sphinx', photo: 'sphinx', c: 'Lie face down on your forearms, elbows under shoulders. Lift your chest and relax your glutes.' },
  updog: { n: 'Upward dog', fig: 'updog', c: 'Arms straight, chest up, thighs off the floor. Roll your shoulders back.', sh: 'cobra' },
  locust: { n: 'Locust', photo: 'locust', c: 'Face down, lift your chest, arms and legs together. Keep your neck long.', e: 'Lift only your chest, arms by your sides.' },
  bow: { n: 'Bow', photo: 'bow', c: 'Face down, hold your ankles and kick back into your hands to lift.', e: 'Use a strap, or do locust.', sh: 'locust' },
  camel: { n: 'Camel', photo: 'camel', c: 'Kneel tall, hands on your lower back or heels. Lift your chest up, not just back.', e: 'Keep your hands on your lower back.', sh: 'sphinx' },
  bridge: { n: 'Bridge', photo: 'bridge', c: 'On your back, feet flat. Press through your heels and lift your hips.' },
  wheel: { n: 'Wheel', photo: 'wheel', c: 'On your back, hands by your ears. Press up evenly through hands and feet. Skip it if your wrists or shoulders object.', e: 'Do bridge.', sh: 'bridge' },
  boat: { n: 'Boat', photo: 'boat', c: 'Balance on your sit bones, chest lifted, legs up. Keep your back long.', e: 'Bend your knees, hold your thighs.' },
  crow: { n: 'Crow', photo: 'crow', c: 'Knees high on your upper arms. Look forward, lean slowly until your feet feel light.', e: 'Keep your toes down, or put a pillow in front of you.', sh: 'squat' },
  pigeon: { n: 'Pigeon', photo: 'pigeon', c: 'Front shin across the mat, back leg long. Keep your hips level. You should feel your outer hip, not your knee.', two: 1, e: 'Do figure four on your back.' },
  figure4: { n: 'Figure four', fig: 'figure4', c: 'On your back, ankle over the opposite knee. Pull your legs in until your outer hip stretches.', two: 1 },
  butterfly: { n: 'Butterfly', photo: 'butterfly', c: 'Sit tall, soles of your feet together, knees out. Let your hips relax.', e: 'Sit on a folded blanket.' },
  cowface: { n: 'Cow face', photo: 'cowface', c: 'Stack your knees. One arm up, one behind your back, reach for your hands.', two: 1, e: 'Hold a strap, or only stack your knees.', sh: 'figure4' },
  headtoknee: { n: 'Head to knee', photo: 'headtoknee', c: 'One leg straight, other foot to your inner thigh. Fold forward from your hips.', two: 1, e: 'Bend your knee, use a strap.' },
  seatedfold: { n: 'Seated forward fold', photo: 'seatedfold', c: 'Legs straight, reach your chest toward your toes. Stop where your back wants to round hard.', e: 'Bend your knees, sit on a blanket.' },
  twist: { n: 'Seated twist', photo: 'twist', c: 'One foot over the other leg. Sit tall, then turn toward your bent knee.', two: 1 },
  splits: { n: 'Front splits', photo: 'splits', c: 'Slide your front heel forward slowly. Keep your hips level and your weight in your hands.', two: 1, e: 'Blocks under your hands, back knee down.' },
  kneeschest: { n: 'Knees to chest', photo: 'kneeschest', c: 'On your back, hug one or both knees in and rock gently.' },
  legswall: { n: 'Legs up the wall', fig: 'legswall', c: 'Lie with your legs resting up a wall. Arms out, breathe slowly.' },
  savasana: { n: 'Final rest', photo: 'savasana', c: 'Lie flat, feet apart, palms up. Let your whole body go heavy.' },
};
const r = (t, d, list) => ({ t, d, list: list.split(' ').map(x => { const [k, s] = x.split(':'); return [k, +s]; }) });
// Three routines a level, one for each yoga day. Numbers are seconds, for each side where there are two.
export const YOGA = {
  b: { name: 'Beginner', about: 'Learn the shapes. Short holds and lots of support.', days: [
    r('Hips and hamstrings', 'Eases legs and lower back after lifting.', 'breath:60 cat:25 cow:25 child:40 dog:30 lowlunge:30 fold:30 chair:20 pyramid:25 butterfly:45 headtoknee:35 figure4:40 kneeschest:30 savasana:120'),
    r('Spine and shoulders', 'Opens your chest and upper back.', 'breath:60 cat:25 cow:25 cat:25 cow:25 child:40 sphinx:40 cobra:20 child:30 mountain:30 warrior1:25 wide:40 bridge:30 twist:30 legswall:90 savasana:120'),
    r('Balance and strength', 'A full-body flow to finish the week.', 'breath:45 mountain:30 chair:25 fold:30 warrior1:25 warrior2:25 triangle:25 tree:30 dog:30 fplank:20 locust:20 child:30 bridge:30 boat:15 twist:30 savasana:120')] },
  i: { name: 'Intermediate', about: 'Longer holds, more standing work and balance.', days: [
    r('Hips and hamstrings', 'Deeper hip work for sore legs.', 'breath:60 cat:25 cow:25 dog:45 lowlunge:45 pyramid:40 warrior2:40 sideangle:40 wide:60 squat:45 pigeon:60 butterfly:60 headtoknee:45 seatedfold:60 figure4:45 savasana:180'),
    r('Spine and shoulders', 'Backbends, twists and upper back strength.', 'breath:60 cat:30 cow:30 dog:45 plank:30 cobra:30 locust:30 sphinx:60 child:40 revchair:25 eagle:30 triangle:40 camel:30 child:40 bridge:45 twist:45 legswall:120 savasana:180'),
    r('Flow and balance', 'Standing strength and steady balance.', 'breath:45 dog:45 plank:30 cobra:25 chair:40 warrior1:40 warrior2:40 sideangle:40 triangle:40 tree:45 warrior3:25 halfmoon:25 sideplank:20 boat:30 bridge:45 twist:40 savasana:180')] },
  a: { name: 'Advanced', about: 'Long holds, arm balances and deep stretches. Skip anything that does not feel right today.', days: [
    r('Deep hips and hamstrings', 'Long holds toward the splits.', 'breath:60 dog:60 lowlunge:60 pyramid:60 sideangle:60 wide:75 squat:60 revtriangle:45 pigeon:90 splits:45 cowface:60 butterfly:75 headtoknee:60 seatedfold:90 figure4:60 savasana:240'),
    r('Backbends and shoulders', 'Builds toward bow and wheel. Warm up well.', 'breath:60 cat:30 cow:30 dog:60 plank:45 chaturanga:20 updog:25 dog:45 locust:40 bow:30 child:45 eagle:45 revchair:40 camel:40 bridge:45 wheel:20 kneeschest:45 twist:60 legswall:120 savasana:240'),
    r('Power flow and balance', 'Strength, balance and arm balances.', 'breath:45 dog:60 plank:45 chaturanga:20 updog:20 chair:60 revchair:40 warrior1:60 warrior2:60 warrior3:40 halfmoon:40 dancer:30 sideplank:35 crow:20 child:40 boat:45 bridge:60 pigeon:60 twist:45 savasana:240')] },
};
export const YKEYS = ['b', 'i', 'a'];

// Daily work. pulse: [hold, relax, times].
export const DAILY = {
  chintuck: { g: 'posture', n: 'Chin tucks', fig: 'chintuck', c: 'Look straight ahead. Slide your chin straight back, like making a double chin. Do not tip your head.', pulse: [5, 3, 8], words: ['Tuck', 'Relax'] },
  hipflexor: { g: 'posture', n: 'Hip flexor stretch', fig: 'hipflexor', c: 'Half kneeling. Squeeze the glute of your back leg, then shift forward a little.', sec: 30, two: 1 },
  thoracic: { g: 'posture', n: 'Upper back extension', fig: 'thoracic', c: 'Roller or rolled towel under your upper back. Support your head and lean back gently. Move from the upper back, not the low back.', reps: '8 slow' },
  setting: { g: 'posture', n: 'Shoulder blade setting', fig: 'setting', c: 'Draw your shoulder blades gently back and down. Keep your neck loose.', pulse: [5, 3, 8], words: ['Set', 'Relax'] },
  deadbug: { g: 'core', n: 'Dead bug', fig: 'deadbug', c: 'Lower back gently pressed down. Reach one arm and the opposite leg away, then switch. Breathe out as you reach.', reps: '6 each side' },
  curlup: { g: 'core', n: 'Curl-up', fig: 'curlup', c: 'One knee bent, hands under your low back. Lift your head and shoulders only slightly, with your neck still. Keep breathing.', pulse: [8, 4, 4], two: 1, words: ['Hold', 'Rest'] },
  sideplank: { g: 'core', n: 'Side plank, knees down', fig: 'sideplank', c: 'Elbow under your shoulder, knees bent. Lift your hips into a straight line. Lie on the side that does not bother your shoulder, or skip it.', pulse: [8, 4, 3], two: 1, words: ['Hold', 'Rest'] },
  birddog: { g: 'core', n: 'Bird dog', fig: 'birddog', c: 'Reach one arm and the opposite leg. Keep your hips level and your back still.', pulse: [8, 4, 4], two: 1, words: ['Hold', 'Rest'] },
  breathe: { g: 'floor', n: 'Relax first', fig: 'breathe', c: 'Breathe in, let your belly and pelvic floor soften. Breathe out without pushing.', sec: 30 },
  slow: { g: 'floor', n: 'Slow squeezes', fig: 'kegel', c: 'Squeeze as if holding in wind and stopping urine, and lift up and in. Keep your stomach, buttocks and thighs loose, and keep breathing. Let go completely each time.', words: ['Squeeze and lift', 'Let go fully'] },
  fast: { g: 'floor', n: 'Quick squeezes', fig: 'kegel', c: 'Squeeze quickly, then let go completely before the next one.', words: ['Squeeze', 'Let go'] },
};
export const FLOOR = [{ n: 'Start', slow: [5, 5, 5], fast: [1, 2, 5] }, { n: 'Building', slow: [7, 6, 7], fast: [1, 2, 7] }, { n: 'Full', slow: [10, 8, 10], fast: [1, 2, 10] }];

// Physical therapy starters. Amounts are the published AAOS (OrthoInfo) conditioning program's. Nothing is on until added.
// kind: strength or stretch; match: names in lifting workouts that already cover it.
export const PTLIB = [
  { n: 'Pendulum', fig: 'pendulum', kind: 'stretch', sets: 2, reps: 10, hold: 0, two: 1, days: 'most', c: 'Lean on a table and let the sore arm hang. Swing it gently forward and back, side to side, then in circles.' },
  { n: 'Crossover arm stretch', fig: 'crossarm', kind: 'stretch', sets: 1, reps: 4, hold: 30, two: 1, days: 'most', c: 'Pull your arm gently across your chest. Hold above or below the elbow, not on it.' },
  { n: 'Sleeper stretch', fig: 'sleeper', kind: 'stretch', sets: 1, reps: 4, hold: 30, two: 1, days: 'every', c: 'Lie on the sore side, elbow bent in front of you. Gently press your forearm toward the floor.' },
  { n: 'Shoulder blade setting', fig: 'setting', kind: 'strength', sets: 1, reps: 10, hold: 10, days: 'lift', c: 'Draw your shoulder blades together and down. Keep your neck loose.' },
  { n: 'Band row', fig: 'row', kind: 'strength', sets: 3, reps: 8, hold: 0, days: 'lift', match: 'seated cable row', c: 'Elbow bent at your side. Pull straight back and squeeze your shoulder blades together.' },
  { n: 'Band external rotation', fig: 'extrot', kind: 'strength', sets: 3, reps: 8, hold: 0, two: 1, days: 'lift', match: 'external rotation', c: 'Elbow bent and tucked at your side. Rotate your hand outward slowly, then return slowly.' },
  { n: 'Band internal rotation', fig: 'introt', kind: 'strength', sets: 3, reps: 8, hold: 0, two: 1, days: 'lift', match: 'internal rotation', c: 'Elbow bent and tucked at your side. Rotate your hand across your body slowly, then return slowly.' },
  { n: 'Band pull-apart', fig: 'pullapart', kind: 'strength', sets: 2, reps: 10, hold: 0, days: 'lift', match: 'pull ?aparts?', c: 'Arms in front at chest height. Pull the band apart and squeeze your shoulder blades. A common choice, not part of the AAOS list.' },
];
