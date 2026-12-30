/*
 * writing.js – the content for Writing for a Purpose.
 *
 * PLANS: one for each type of writing. Each has a few parts (paragraphs), and
 * each part is [title, question to help planning, [sentence starters], example].
 * The examples, read in order, make one complete model text.
 * YEARS: which plans each year group uses.
 * TOOLKIT: the grammar to use, by purpose and year, with the Sentence Builder
 * unit that teaches it.
 *
 * Works in the browser (window.Writing) and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Writing = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PURPOSES = {
    entertain: { name: 'To entertain', does: 'Tell a story or paint a picture with words.', icon: 'castle', colour: '#862E9C', soft: '#F8F0FC' },
    inform: { name: 'To inform', does: 'Tell the reader facts, or what happened.', icon: 'info', colour: '#1864AB', soft: '#E7F5FF' },
    persuade: { name: 'To persuade', does: 'Make the reader agree with you or do something.', icon: 'megaphone', colour: '#B3470B', soft: '#FFF4E6' },
    discuss: { name: 'To discuss', does: 'Share opinions and give reasons.', icon: 'scale', colour: '#237032', soft: '#EBFBEE' },
  };

  // name, purpose, toolkit, icon, who it is for, title of the example, parts. shape: how the plan is laid out. note: shown under the example's title.
  const plan = (name, purpose, kit, icon, reader, title, parts, more) => Object.assign({ name, purpose, kit, icon, reader, title,
    parts: parts.map(([t, ask, starters, model]) => ({ title: t, ask, starters, model })) }, more);

  const PLANS = {
    // ------------------------------------------------------------ Years 1 and 2
    story1: plan('A story', 'entertain', 'entertain', 'castle', 'Children who like stories', 'The Lost Mitten', [
      ['Beginning', 'Who is in your story? Where are they?', ['Once upon a time, there was', 'One day,'], 'Once upon a time, there was a little bear. He lived in a snowy wood.'],
      ['Middle', 'What goes wrong?', ['But then', 'Oh no!'], 'One day, he lost his red mitten. His paw was very cold.'],
      ['End', 'How does it end?', ['At last,', 'In the end,'], 'At last, he looked in a tree. A bird was asleep in the mitten! The bear let the bird keep it.'],
    ]),
    story2: plan('A story', 'entertain', 'entertain', 'castle', 'Children who like stories', 'The Dragon Who Could Not Roar', [
      ['Beginning', 'Who is your main character? What is the place like?', ['Once upon a time,', 'Long ago, in a', 'There was once a'], 'Once upon a time, a small green dragon called Ember lived in a deep, dark cave.'],
      ['Build-up', 'What does your character want? What are they like?', ['Every day,', 'More than anything,', 'The trouble was,'], 'Every dragon could roar, but Ember could only squeak. The other dragons were always laughing at her.'],
      ['Problem', 'What goes wrong?', ['Suddenly,', 'That night,', 'Just then,'], 'Suddenly, a giant stomped into the valley. All the big dragons hid because they were scared.'],
      ['Ending', 'How is the problem solved? How does everyone feel?', ['In the end,', 'After that,', 'From that day on,'], 'Ember flew up and squeaked in the giant’s ear. “That tickles!” he giggled, and he ran away. After that, nobody laughed at Ember’s squeak.'],
    ]),
    poemA: plan('A rhyming poem', 'entertain', 'poem', 'feather', 'Friends who like rhymes', 'Rain', [
      ['First two lines', 'What is your poem about? End both lines with words that rhyme.', ['I can see', 'Look at the', 'Up in the sky'], 'Pitter, patter on my hat,\nPuddles on the front door mat.'],
      ['Next two lines', 'What can you hear or feel? Choose two new rhyming words.', ['I can hear', 'I can feel', 'Splish and splash'], 'Splish and splash along the street,\nWater tickling both my feet.'],
      ['Last two lines', 'How does your poem finish?', ['Now the', 'And then', 'Last of all'], 'Now the sun is shining through,\nLook, the sky is turning blue!'],
    ], { lines: true }),
    recount1: plan('A recount: what I did', 'inform', 'recount', 'calendar', 'Your family or your class', 'Our Trip to the Farm', [
      ['First', 'Where did you go? Who went with you?', ['On Monday, I', 'I went to', 'My class went'], 'On Friday, I went to the farm with my class.'],
      ['Next', 'What did you do? What did you see?', ['First, we', 'Then we', 'I saw'], 'First, we fed the lambs. Then we saw a big pig and six piglets.'],
      ['Last', 'How did it end? How did you feel?', ['At the end,', 'I felt', 'I liked'], 'At the end, we had a picnic. I felt happy and tired.'],
    ], { shape: 'chain' }),
    recount2: plan('A recount: what happened', 'inform', 'recount', 'calendar', 'Someone who was not there', 'A Day at the Beach', [
      ['Opening', 'Where did you go, when, and who with?', ['Last week,', 'On Saturday,', 'In the holidays,'], 'Last week, our class went to the beach. We were all very excited.'],
      ['First', 'What happened first?', ['First, we', 'When we arrived,', 'As soon as we'], 'First, we looked in the rock pools. I was holding the net when a tiny crab ran over my shoe.'],
      ['Then', 'What happened after that? Add interesting details.', ['After lunch,', 'Next,', 'Later that day,'], 'After lunch, we built a huge, sandy castle. We had to stop because the sea was coming in.'],
      ['Ending', 'How did it end? What did you think of it?', ['When we got home,', 'Finally,', 'The best part was'], 'When we got back to school, there was sand in everyone’s socks. It was the best trip ever.'],
    ], { shape: 'chain' }),
    instructionsA: plan('Instructions: how to…', 'inform', 'instruct', 'list-ordered', 'Someone who wants to make it', 'How to Make a Fruit Cup', [
      ['What you will make', 'What are you telling the reader how to do?', ['How to make', 'How to play', 'How to grow'], 'How to make a fruit cup'],
      ['What you need', 'What does the reader need? Write a list.', ['You will need', 'Find', 'Get'], 'You will need a banana, some strawberries, a cup and a spoon.'],
      ['What to do', 'What are the steps? Start with an imperative verb, such as wash or mix.', ['First,', 'Next,', 'Then'], 'First, wash the strawberries. Next, ask a grown-up to cut up the fruit. Then put it in the cup.'],
      ['The end', 'What happens when it is finished?', ['Last of all,', 'Now you can', 'Finally,'], 'Last of all, mix it with a spoon. Now you can eat it.'],
    ], { shape: 'chain' }),
    info1: plan('An information page', 'inform', 'report', 'info', 'Someone who wants to find out more', 'Penguins', [
      ['Title and first fact', 'What is your page about? What is it?', ['A', 'This is a', 'All about'], 'Penguins\nA penguin is a bird, but it cannot fly.'],
      ['What it looks like', 'What colour, shape or size is it?', ['It has', 'It is', 'They are'], 'Penguins are black and white. They have two flippers.'],
      ['What it does', 'What does it eat? Where does it live?', ['It eats', 'It lives', 'It can'], 'Penguins eat fish. They dive into the sea to catch them.'],
      ['Labels for your picture', 'Draw a picture. Which words will you put on it?', ['beak', 'feet', 'wing'], 'Labels: beak, flipper, tail, feet'],
    ], { shape: 'web' }),
    info2: plan('An information text', 'inform', 'report', 'info', 'Someone who wants to find out more', 'All About Foxes', [
      ['Introduction', 'What is your text about? Tell the reader what it is.', ['A fox is', 'There are many', 'Most people know'], 'All About Foxes\nFoxes are wild animals. Some live in the countryside and some live in towns.'],
      ['What does it look like?', 'Describe it. Use a question as your heading.', ['It has', 'Most of them have', 'You can spot one by'], 'What do foxes look like?\nRed foxes have orange fur, pointed ears and a long, bushy tail.'],
      ['What does it do?', 'What does it eat? Where does it live?', ['They eat', 'They live', 'At night,'], 'What do foxes eat?\nFoxes often hunt at night. They eat mice, birds, insects and fruit.'],
      ['Did you know?', 'What is the most surprising fact?', ['Did you know that', 'The biggest', 'A baby'], 'Did you know?\nA baby fox is called a cub. Cubs are born in a den.'],
      ['Glossary', 'Which tricky words should you explain?', ['This word means', 'This is a kind of', 'This is another name for'], 'Glossary\nden: the home of a wild animal'],
    ], { shape: 'web' }),
    explainA: plan('An explanation: how it works', 'inform', 'explain', 'lightbulb', 'Someone who asks “How?” or “Why?”', 'How Does a Bean Plant Grow?', [
      ['Question', 'What are you explaining? Use a question as your title.', ['How does', 'Why do', 'How do'], 'How does a bean plant grow?\nA bean plant starts life as a seed.'],
      ['First', 'What happens first? Why?', ['First,', 'To begin with,', 'This happens because'], 'First, the seed is planted in soil. It needs water because it cannot grow when it is dry.'],
      ['Next', 'What happens after that?', ['Next,', 'After that,', 'When'], 'Next, a root grows down and a green shoot pushes up. The leaves open so the plant can use the sunlight.'],
      ['Finally', 'How does it finish?', ['Finally,', 'In the end,', 'Then'], 'Finally, the flowers turn into pods full of new beans. Then it can all start again.'],
    ], { shape: 'chain' }),
    poster1: plan('A poster', 'persuade', 'persuade', 'megaphone', 'Anyone who walks past', 'Come to the School Fair!', [
      ['Big title', 'What do you want people to do?', ['Come to', 'Look at', 'Help us'], 'Come to the School Fair!'],
      ['What is it?', 'What will they see or do there?', ['There will be', 'You can', 'We have'], 'There will be games, music and yummy cakes.'],
      ['When and where', 'When is it? Where is it?', ['Come on', 'It is at', 'See you'], 'Come to the school hall on Saturday.'],
    ]),
    poster2: plan('A poster or advert', 'persuade', 'persuade', 'megaphone', 'Anyone who walks past', 'Do You Love Cake?', [
      ['Question', 'Which question will make people stop and read?', ['Do you love', 'Are you ready for', 'Would you like'], 'Do you love cake? Then come to our school fair!'],
      ['What is on offer?', 'What makes it exciting? Use strong adjectives.', ['There will be', 'You can try', 'We have'], 'There will be delicious cakes, exciting games and a giant slide.'],
      ['Why come?', 'Give a reason. Use because.', ['You will love it because', 'Everyone will', 'Bring your'], 'Bring your family because there is something for everyone.'],
      ['When and where', 'What do they need to know?', ['Come to', 'It starts at', 'Don’t miss'], 'Come to the school field on Saturday at two o’clock. Don’t miss it!'],
    ]),
    opinionA: plan('My opinion', 'discuss', 'discuss', 'message-circle', 'Your teacher or your class', 'We Need a Longer Playtime', [
      ['What I think', 'What do you think?', ['I think', 'I believe', 'We should'], 'I think we should have a longer playtime.'],
      ['My first reason', 'Why do you think so?', ['This is because', 'One reason is', 'First,'], 'This is because running around keeps us healthy.'],
      ['Another reason', 'What else could you say?', ['Also,', 'Another reason is', 'If we'], 'Another reason is that we listen better when we have had some fresh air.'],
      ['The other side', 'What might someone else say? What is your answer?', ['Some people think', 'You may think', 'That is why'], 'Some people think we need more lessons, but a rest helps us to learn. That is why playtime should be longer.'],
    ]),

    // ------------------------------------------------------------ Years 3 and 4
    storyB: plan('An adventure story', 'entertain', 'entertain', 'castle', 'Readers who enjoy excitement', 'The Light in Whistling Cave', [
      ['Opening', 'Where are we? Who are the characters?', ['Early one morning,', 'High above the', 'Nobody had ever'], 'Mia and Omar lived beside the sea, but they had never dared to explore Whistling Cave. Dark, dripping rocks guarded the entrance.'],
      ['Build-up', 'What makes the characters curious or worried?', ['Slowly and carefully,', 'In the distance,', 'Without a sound,'], 'Late one evening, a pale light flickered deep inside. “Did you see that?” whispered Omar. Slowly and carefully, they climbed over the slippery stones.'],
      ['Problem', 'What goes wrong? Make it sound dangerous.', ['Suddenly,', 'Before they could', 'Without warning,'], 'Suddenly, the tide rushed in behind them. Cold water swirled around their ankles, and they couldn’t see the way out.'],
      ['Solution', 'How do they get out of trouble?', ['At that moment,', 'Quick as a flash,', 'Just when'], 'At the back of the cave, a lantern hung beside some steps. “Follow me!” shouted Mia. They climbed until they felt fresh air on their faces.'],
      ['Ending', 'What has changed? Leave the reader with a picture or a surprise.', ['When they looked back,', 'From that day on,', 'As the sun set,'], 'When they looked back, the light had gone out. On the top step lay a tiny note. It said, “You were brave. Come again.”'],
    ]),
    storyDilemma: plan('A story with a dilemma', 'entertain', 'entertain', 'castle', 'Readers who wonder what they would do', 'The Broken Greenhouse', [
      ['Opening', 'Start with action. What has just happened?', ['A second later,', 'It all began when', 'Nobody meant to'], 'The ball left Idris’s foot, curved over the fence and vanished. A second later came the sound of breaking glass.'],
      ['Build-up', 'How do the other characters react?', ['Without thinking,', 'All around him,', 'Before anyone could speak,'], '“Run!” hissed Dev. The other boys scattered like startled pigeons, but Idris’s feet would not move.'],
      ['Dilemma', 'What difficult choice does your character have?', ['If he told the truth,', 'Part of her wanted to', 'Nobody would ever know if'], 'Behind the fence, Mr Lowe was staring at his broken greenhouse. “It must have been those older boys,” he muttered. Idris felt his cheeks burn. He could walk away, and nobody would ever know.'],
      ['Decision', 'What does your character decide? Why?', ['Finally,', 'Taking a deep breath,', 'He thought about'], 'He thought about the older boys. Then he took a deep breath and pushed open the gate. “It wasn’t them, Mr Lowe,” he said quietly. “It was me.”'],
      ['Ending', 'What has the character learned?', ['That Saturday,', 'Later that week,', 'Looking back,'], 'That Saturday, Idris swept up the last of the glass while Mr Lowe made lemonade. “Same time next week?” asked the old man. “You can help me to plant the tomatoes.”'],
    ]),
    descriptionB: plan('A setting description', 'entertain', 'entertain', 'map', 'A reader who has never been there', 'The Forgotten Fairground', [
      ['First glance', 'What would you see from far away?', ['At the edge of', 'Beyond the', 'High on the hill,'], 'At the edge of the town stood an old fairground with rusty gates.'],
      ['Look closer', 'Choose one or two things to describe in detail.', ['In the centre,', 'Beside the', 'Covered in'], 'In the centre, a broken carousel leaned to one side. Its painted horses had lost their smiles.'],
      ['Sounds and smells', 'What can you hear, smell or feel?', ['The air smelled of', 'Somewhere nearby,', 'The only sound was'], 'The wind whistled through the empty stalls, and the air smelled of damp wood and burnt sugar.'],
      ['The feeling', 'How does this place make you feel?', ['It was as if', 'Nobody had', 'Even so,'], 'Nobody had laughed here for years. Even so, one coloured bulb still blinked, as if it was waiting for someone.'],
    ], { shape: 'web' }),
    limerickB: plan('A limerick', 'entertain', 'poem', 'feather', 'Anyone who needs a laugh', 'The Giraffe Called Lee', [
      ['Lines 1 and 2', 'Who is it about? End both lines with the same rhyme.', ['There once was a', 'There was a young', 'A creature called'], 'There once was a giraffe called Lee,\nWho got his neck stuck in a tree.'],
      ['Lines 3 and 4', 'What happened? These lines are shorter and have a new rhyme.', ['He', 'She', 'They'], 'He wriggled and wiggled,\nThe monkeys all giggled,'],
      ['Line 5', 'How does it end? Go back to the first rhyme.', ['Until', 'So', 'And'], 'Until a kind bird set him free.'],
    ], { lines: true }),
    poemB: plan('A poem with an image', 'entertain', 'poem', 'feather', 'A reader with imagination', 'The Sea', [
      ['The image', 'What will you compare your subject to? An animal? A person?', ['The sea is a', 'The wind is like', 'Night is a'], 'The sea is a sleepy cat,\nStretching its paws along the sand.'],
      ['Sounds and movement', 'How does it move? What sounds does it make?', ['It creeps', 'It whispers', 'It purrs'], 'It purrs against the harbour wall\nAnd hisses at the rocks.'],
      ['A change', 'What is it like on a different day?', ['When winter comes,', 'But at night,', 'If you wake it,'], 'When winter comes, it arches its back\nAnd spits at the passing ships.'],
      ['Last lines', 'Finish with a quiet picture or a surprise.', ['But', 'And then', 'Until'], 'But on a summer evening,\nIt curls up, calm and silver.'],
    ], { lines: true }),
    playscriptB: plan('A playscript', 'entertain', 'play', 'drama', 'Actors and an audience', 'Who Ate the Porridge?', [
      ['Title and characters', 'Who is in your play?', ['Characters:', 'NARRATOR:', 'Title:'], 'Who Ate the Porridge?\nCharacters: FATHER BEAR, MOTHER BEAR, BABY BEAR, GOLDILOCKS'],
      ['Scene', 'Where are we? What is on the stage?', ['Scene 1:', 'The stage is', 'On the table,'], 'Scene 1: The bears’ kitchen. Three empty bowls are on the table.'],
      ['What they say', 'Write the name, a colon, then the words. Add stage directions in brackets.', ['(whispering)', '(pointing)', '(to the audience)'], 'FATHER BEAR: (angrily) Who has been eating my porridge?\nMOTHER BEAR: (looking into her bowl) Mine has gone too!\nBABY BEAR: (pointing upstairs) I can hear somebody snoring.'],
      ['How the scene ends', 'What happens at the end? Leave the audience wanting more.', ['(The lights', '(There is a loud', '(Everyone'], '(The three bears tiptoe up the stairs. There is a loud crash.)\nGOLDILOCKS: (jumping out of bed) I can explain everything!'],
    ]),
    recountB: plan('A recount of an event', 'inform', 'recount', 'calendar', 'Someone who was not there', 'Our Visit to Stonebridge Castle', [
      ['Opening', 'Who, what, where and when?', ['Last Thursday,', 'At the start of term,', 'It was a'], 'Last Thursday, our class visited Stonebridge Castle. It stands on a steep hill above the river.'],
      ['First event', 'What happened first? Who did you meet?', ['As soon as we arrived,', 'To begin with,', 'First of all,'], 'As soon as we arrived, a guide dressed as a knight met us at the gate. “Welcome to my castle!” he boomed. He led us to the great hall, where feasts were once held.'],
      ['Next event', 'What was the most exciting or funny moment?', ['After lunch,', 'While we were', 'Meanwhile,'], 'After lunch, we climbed ninety-nine steps to the top of the tower. The wind was so strong that my hat blew into the moat.'],
      ['Ending', 'How did it end? What did you think or learn?', ['Finally,', 'On the way home,', 'I will never forget'], 'Finally, we returned to the coach, tired but happy. I had never seen a real suit of armour before, so that was my favourite part.'],
    ], { shape: 'chain' }),
    diaryB: plan('A diary entry', 'inform', 'recount', 'notebook-pen', 'Yourself, or your diary', 'The Relay Team', [
      ['Opening', 'What sort of day was it?', ['Dear Diary,', 'What a day!', 'You will never guess'], 'Dear Diary,\nWhat a day! I still can’t believe what happened at swimming.'],
      ['What happened', 'Tell the main event, in order.', ['At two o’clock,', 'Before I knew it,', 'I was just about to'], 'At two o’clock, Miss Reed called out the names for the relay team. I was staring at my feet when I heard mine. Me! I have only been swimming for a year.'],
      ['Thoughts and feelings', 'What were you thinking and feeling?', ['Part of me', 'I couldn’t help', 'What if'], 'Part of me wanted to cheer, but my stomach was full of butterflies. What if I let everyone down?'],
      ['Looking ahead', 'What will happen tomorrow?', ['Tomorrow,', 'I hope', 'Wish me'], 'Tomorrow, I am going to practise my dive. Wish me luck!\nZara'],
    ], { shape: 'chain' }),
    newspaperB: plan('A newspaper report', 'inform', 'recount', 'newspaper', 'People who read the local news', 'Goat Stops Traffic on High Street', [
      ['Headline', 'Sum up the story in a few words.', ['Local hero', 'Mystery of the', 'Shock as'], 'Goat Stops Traffic on High Street'],
      ['Opening', 'Answer who, what, where and when in one or two sentences.', ['Yesterday morning,', 'Residents of', 'A local'], 'A runaway goat brought the centre of Millbrook to a standstill yesterday morning.'],
      ['The full story', 'Give more details, in order.', ['It all began when', 'At around eight o’clock,', 'Shortly afterwards,'], 'The goat escaped through an open gate at around eight o’clock. It trotted past the bakery, ate a bunch of tulips and sat down in the middle of the road.'],
      ['What people said', 'Use speech marks for the exact words of a witness.', ['“I couldn’t believe my eyes,” said', 'One witness told us,', 'A police officer said,'], '“I have never seen anything like it,” said the baker, Mrs Costa. “It looked very pleased with itself.”'],
      ['What happens now?', 'How has it ended? What will happen next?', ['Since then,', 'The animal has', 'Visitors are asked to'], 'The goat was led home with the help of a bag of carrots. The gate has now been repaired.'],
    ]),
    instructionsB: plan('Instructions', 'inform', 'instruct', 'list-ordered', 'Someone who has never done it before', 'How to Make a Bird Feeder', [
      ['Title and aim', 'What will the reader be able to do?', ['How to make', 'Have you ever wanted to', 'Follow these steps to'], 'How to Make a Bird Feeder\nWould you like more birds in your garden? Follow these simple steps.'],
      ['You will need', 'List everything. Use bullet points.', ['You will need:', '• a', '• some'], 'You will need:\n• a pine cone\n• some vegetable fat\n• bird seed\n• a piece of string'],
      ['Steps', 'Number the steps. Start each one with a command verb.', ['1. Carefully', '2. After that,', '3. Next,'], '1. Tie the string tightly around the top of the pine cone.\n2. Spread the fat over the cone with a spoon.\n3. Roll the cone in the bird seed until it is covered.\n4. Hang it from a branch, away from cats.'],
      ['Final tip', 'What should happen now? Is there a warning or a tip?', ['Remember to', 'After a few days,', 'Be careful not to'], 'After a few days, birds will start to visit. Remember to wash your hands when you have finished.'],
    ], { shape: 'chain' }),
    infoB: plan('An information text', 'inform', 'report', 'info', 'Someone who is curious', 'Volcanoes', [
      ['Introduction', 'What is it? Give a general statement.', ['There are many types of', 'A volcano is', 'Although many people think'], 'Volcanoes\nA volcano is an opening in the Earth’s surface. Some are active, although others have been quiet for thousands of years.'],
      ['First section', 'Choose a heading. Which facts belong together?', ['When', 'This is called', 'One of the main'], 'What happens in an eruption?\nHot, melted rock called magma rises from deep underground. When it reaches the surface, it is called lava.'],
      ['Second section', 'Choose a new heading for new information.', ['They are found', 'Most of them', 'Unlike'], 'Where are volcanoes found?\nMany volcanoes are found around the edge of the Pacific Ocean. This area is called the Ring of Fire.'],
      ['Did you know?', 'Finish with an amazing fact.', ['Did you know that', 'Surprisingly,', 'The largest'], 'Did you know?\nThere are volcanoes under the sea as well as on land.'],
    ], { shape: 'web' }),
    explainB: plan('An explanation', 'inform', 'explain', 'lightbulb', 'Someone who asks “How?” or “Why?”', 'How Is Honey Made?', [
      ['Introduction', 'What are you explaining? Why does it matter?', ['Have you ever wondered', 'Every year,', 'Most people know that'], 'How Is Honey Made?\nHoney is a sweet food made by bees. They make it so that they have something to eat in winter.'],
      ['First stage', 'What happens first?', ['The process begins when', 'To begin with,', 'During the summer,'], 'To begin with, worker bees fly from flower to flower and collect a sugary liquid called nectar. They store it in a special stomach.'],
      ['Next stage', 'What happens after that? Why?', ['Once this has happened,', 'As a result,', 'This makes'], 'Back at the hive, the bees pass the nectar to each other, which makes it thicker. Next, they put it into small wax cells and fan it with their wings to dry it out.'],
      ['Conclusion', 'How does it finish? What is the result?', ['Finally,', 'This means that', 'In this way,'], 'Finally, the insects seal each cell with wax. This means that the honey stays fresh for a long time.'],
    ], { shape: 'chain' }),
    advertB: plan('A travel brochure', 'persuade', 'persuade', 'megaphone', 'Families planning a holiday', 'Escape to Coral Island', [
      ['Catchy opening', 'Which question or slogan will grab the reader?', ['Are you dreaming of', 'Imagine', 'Tired of'], 'Are you dreaming of an adventure? Escape to Coral Island!'],
      ['What you can do', 'What is there to see and do? Use expanded noun phrases.', ['Explore', 'Discover', 'Whether you love'], 'Explore golden beaches, hidden caves and a rainforest full of colourful birds. Our friendly guides know every secret path.'],
      ['Why it is the best', 'Give reasons, or say what visitors have told you.', ['Families have said that', 'Unlike other places,', 'You will never want to'], 'Families have said that it is the best holiday they have ever had. After a busy day, relax under the stars with a cool coconut drink.'],
      ['Call to action', 'What should the reader do now?', ['Book', 'Don’t miss', 'Visit'], 'Book today and children stay free. Don’t just dream about Coral Island. Come and see it!'],
    ]),
    letterB: plan('A formal letter', 'persuade', 'persuade', 'mail', 'Someone who can help, such as a head teacher', 'Please Open the Library', [
      ['Greeting and reason', 'Who are you writing to? What do you want?', ['Dear', 'I am writing to ask', 'I would like to suggest'], 'Dear Mrs Grant,\nI am writing to ask you to open the school library at lunchtime.'],
      ['First reason', 'What is your strongest reason?', ['Firstly,', 'The main reason is', 'As you know,'], 'Firstly, many children enjoy reading, but they do not have a quiet place to sit. The playground is noisy, so it is hard to concentrate.'],
      ['Second reason', 'What else could persuade them?', ['Secondly,', 'In addition,', 'We have also'], 'Secondly, our class has offered to help. We could tidy the shelves and look after the books.'],
      ['Ending', 'Say thank you. Finish politely.', ['Thank you for', 'I hope that you will', 'Yours sincerely,'], 'Thank you for reading my letter. I hope that you will think about my idea.\nYours sincerely,\nSam Patel'],
    ]),
    viewpointB: plan('A viewpoint', 'discuss', 'discuss', 'message-circle', 'People who may not agree with you', 'Every Child Should Learn to Cook', [
      ['My view', 'What is your opinion? Say it clearly.', ['I believe that', 'In my opinion,', 'I feel strongly that'], 'I believe that every child should learn to cook.'],
      ['First reason', 'Give a reason and an example.', ['Firstly,', 'For example,', 'This matters because'], 'Firstly, cooking is a useful skill. If you can make a simple meal, you can help at home.'],
      ['Second reason', 'Give a different reason.', ['Secondly,', 'Another reason is that', 'It is also true that'], 'Another reason is that cooking brings families together. On Sundays, my brother and I wash the vegetables while Dad tells us stories.'],
      ['The other side', 'What might other people say? How would you answer?', ['Some people might say that', 'Although', 'However,'], 'Some people might say that kitchens are dangerous. However, an adult can help with anything hot or sharp.'],
      ['Conclusion', 'Sum up your view in one strong sentence.', ['For these reasons,', 'This is why', 'To sum up,'], 'For these reasons, I think that cooking should be part of every child’s week.'],
    ]),

    // ------------------------------------------------------------ Years 5 and 6
    fableC: plan('A fable', 'entertain', 'entertain', 'castle', 'Readers of all ages', 'The Heron and the Tortoise', [
      ['Characters and setting', 'Which two animals are very different? Where do they live?', ['Beside a wide lake,', 'In a land where', 'There once lived'], 'Beside a wide, reedy lake lived a heron who believed that she was the cleverest creature in the land. Her neighbour, a quiet old tortoise, rarely spoke.'],
      ['A weakness', 'How does one animal show pride, greed or laziness?', ['Every day,', 'Not once did', 'Whenever'], '“You could never cross this lake as quickly as I can,” the heron boasted. The tortoise (who had lived there for eighty years) simply smiled. “Perhaps not,” he replied.'],
      ['A problem', 'What goes wrong because of it?', ['Then, one summer,', 'It was not long before', 'Little by little,'], 'Then, one summer, the rain stopped. The lake shrank to a puddle, the fish vanished, and the heron grew weak.'],
      ['The turning point', 'How does the other animal help or teach a lesson?', ['Years before,', 'To her surprise,', 'Without a word,'], '“Follow me,” said the tortoise. Years before, he had found a hidden spring beyond the hills. Slowly, step by step, he led her there.'],
      ['Ending and moral', 'What has been learned? Finish with the moral.', ['From that day on,', 'I should have', 'Moral:'], 'The heron drank deeply and lowered her head. “I should have listened to you long ago,” she said.\nMoral: Those who say the least may know the most.'],
    ]),
    flashbackC: plan('A story with a flashback', 'entertain', 'entertain', 'castle', 'Readers who enjoy a mystery', 'The Clock on the Landing', [
      ['Now', 'Start in the present. Which object or place holds a memory?', ['For the first time in years,', 'Nobody had touched', 'The old'], 'The clock on the landing had not ticked for sixty years. Elsie stood in front of it, the key trembling in her hand.'],
      ['The trigger', 'What takes your character back in time? A smell, a sound, an object?', ['As she lifted the', 'All at once,', 'The smell of'], 'As she lifted the key, a faint smell of lavender drifted up from the drawer. She closed her eyes…'],
      ['The flashback', 'What had happened? Use the past perfect to begin.', ['Sixty years earlier,', 'Long before', 'He had promised'], 'Sixty years earlier, her brother Jack had stood on this very step with a suitcase in his hand. “I’ll wind it when I come home,” he had promised. Jack had never broken a promise before.'],
      ['Back to now', 'What brings your character back? What happens next?', ['A knock at the door', 'When she opened her eyes,', 'Now,'], 'A knock at the door pulled her back to the present. Outside stood a young man with Jack’s crooked smile. “My grandfather asked me to find you,” he said.'],
      ['Ending', 'Link back to your opening. What has changed?', ['Together, they', 'At last,', 'For the first time'], 'Together, they climbed the stairs. Elsie placed the key in his palm and, for the first time in sixty years, the clock on the landing began to tick.'],
    ]),
    descriptionC: plan('A description with atmosphere', 'entertain', 'entertain', 'map', 'A reader who wants to step inside', 'The Night Market', [
      ['Set the scene', 'Give the reader a wide view, like the start of a film.', ['Above the', 'As darkness fell,', 'From the hilltop,'], 'Lanterns swung above the crooked streets like a hundred tiny moons. The night market had begun.'],
      ['Zoom in', 'Choose precise details. Use hyphenated adjectives.', ['On every side,', 'Stacked in', 'Among the'], 'On every side, stalls overflowed with saffron-yellow silk, hand-painted bowls and sugar-dusted pastries that glistened in the lamplight.'],
      ['Use the senses', 'What can be heard, smelled, tasted or felt?', ['The air was thick with', 'Somewhere,', 'Beneath the noise,'], 'Drums throbbed. Spices prickled the air. Somewhere, a flute wound its way between the voices.'],
      ['A character', 'Who is there? Show what they are like. Don’t just tell.', ['At the very last stall', 'A figure whose', 'Nobody noticed'], 'At the very last stall sat a woman whose silver hair reached the floor. She was selling nothing but empty jars.'],
      ['Final image', 'Leave the reader with a question or a strong picture.', ['As if', 'And then', 'All that remained'], '“They aren’t empty,” she murmured, as if she had heard my thoughts. “Listen.”'],
    ], { shape: 'web' }),
    poemC: plan('A free verse poem', 'entertain', 'poem', 'feather', 'A reader who likes to think', 'Winter Arrives', [
      ['Opening image', 'What is your theme? Can you make it act like a person?', ['Winter comes', 'Silence is', 'The city'], 'Winter comes without knocking,\nshaking the frost from her coat.'],
      ['Develop it', 'What does it do? Choose powerful verbs.', ['She breathes', 'It steals', 'He gathers'], 'She breathes on the windows,\nwrites her name in silver,\nand steals the last leaf from the oak.'],
      ['Change the pace', 'Try short lines or repetition.', ['Even the', 'The river', 'Nothing'], 'The river holds its breath.\nThe streetlights shiver.\nEven the wind forgets its song.'],
      ['Final thought', 'What do you want the reader to feel at the end?', ['But', 'Still,', 'Under the'], 'But under the iron ground\na single bulb is waiting,\ncounting the days in the dark.'],
    ], { lines: true }),
    playscriptC: plan('A playscript with production notes', 'entertain', 'play', 'drama', 'Actors, a director and an audience', 'The Missing Crown', [
      ['Title and characters', 'Who is in the scene? Add a few words about each one.', ['Characters:', 'an anxious', 'a loyal'], 'The Missing Crown\nCharacters:\nQUEEN MARA, a nervous ruler\nFINN, her loyal messenger\nLADY THORNE, her adviser'],
      ['Production notes', 'What should the lights, sound and set be like?', ['The stage is', 'A single spotlight', 'Throughout the scene,'], 'Production notes: The stage is dim, with one spotlight on an empty velvet cushion. A clock ticks throughout the scene.'],
      ['Opening lines', 'How does the scene begin? Use stage directions to show feelings.', ['(entering)', '(out of breath)', '(without looking up)'], 'SCENE 1: The throne room, just before dawn.\n(QUEEN MARA paces. FINN enters, out of breath.)\nFINN: (bowing) Your Majesty, the gates are locked. Nobody has left the palace.\nQUEEN MARA: (stopping suddenly) Then the thief is still here.'],
      ['Tension', 'What does the audience find out? Try an aside.', ['(aside)', '(stepping forward)', '(to the audience)'], 'LADY THORNE: (stepping from the shadows) What a terrible shame. And on the day of the parade, too.\nFINN: (aside, to the audience) I never told her what was missing.'],
      ['Closing the scene', 'What do we see and hear last?', ['(The lights', '(Silence.', '(The clock'], '(The clock stops. The lights fade slowly to black.)'],
    ]),
    newspaperC: plan('A newspaper report', 'inform', 'recount', 'newspaper', 'People who read the news', 'Pupils Save 400-Year-Old Oak', [
      ['Headline', 'Sum up the story. Leave out small words.', ['Pupils save', 'Council forced to', 'Village celebrates'], 'Pupils Save 400-Year-Old Oak'],
      ['Lead paragraph', 'Who, what, where, when and why, in one or two sentences.', ['Residents were', 'A campaign', 'Following weeks of'], 'An ancient oak tree has been saved after pupils at Hillside Primary School collected more than 2,000 signatures.'],
      ['Background', 'What led to this? Use the passive voice to sound formal.', ['The tree, which', 'Plans were', 'Earlier this year,'], 'The tree, which stands beside the school gates, was due to be cut down to make room for a car park. The plans were announced in March, but they were met with immediate protest.'],
      ['Quotes', 'Use one direct quote and one piece of reported speech.', ['“We couldn’t just', 'A spokesperson said that', 'She added that'], '“We couldn’t just watch it disappear,” said Amina Yusuf, aged ten. The leader of the council admitted that he had been surprised by the strength of feeling.'],
      ['What happens next?', 'Bring the story up to date.', ['Meanwhile,', 'It is hoped that', 'The council will now'], 'The car park will now be built behind the station. Meanwhile, the pupils are planning a birthday party for the tree.'],
    ]),
    biographyC: plan('A biography', 'inform', 'recount', 'user', 'Someone who wants to know about this person', 'Mary Anning, Fossil Hunter', [
      ['Introduction', 'Who is it, and why are they remembered?', ['is best known for', 'was a', 'Few people have'], 'Mary Anning was a fossil hunter whose discoveries changed the way people thought about the history of the Earth.'],
      ['Early life', 'When and where were they born? What was their childhood like?', ['Born in', 'As a child,', 'Growing up in'], 'She was born in 1799 in Lyme Regis, a town on the south coast of England. Her family was poor, so Mary and her brother collected fossils to sell to visitors.'],
      ['Achievements', 'What did they do? Put events in time order.', ['In', 'By the time', 'Soon afterwards,'], 'When Mary was about twelve, they uncovered the skeleton of an ichthyosaur, a huge reptile that had lived in the sea. In 1823, she found the first complete skeleton of a plesiosaur.'],
      ['Challenges', 'What made life difficult? How did they respond?', ['Although', 'Despite', 'At that time,'], 'Although scientists bought her fossils, her name was often left out of their reports. At that time, women were not allowed to join the Geological Society of London.'],
      ['Legacy', 'Why do they still matter today?', ['Today,', 'Her work', 'is remembered as'], 'Mary Anning died in 1847. Today, her discoveries can be seen in museums, and she is remembered as one of the greatest fossil hunters who ever lived.'],
    ], { shape: 'chain' }),
    explainC: plan('An explanation', 'inform', 'explain', 'lightbulb', 'Someone who wants to understand how it works', 'The Water Cycle', [
      ['Introduction', 'What are you explaining? Define it.', ['is the process by which', 'Have you ever considered', 'In simple terms,'], 'The Water Cycle\nThe water on our planet is always moving. The water cycle is the journey it takes between the sea, the sky and the land.'],
      ['First stage', 'What happens first? Explain technical words.', ['The process begins when', 'which means that', 'As a result of'], 'The process begins when the Sun heats the water in seas, lakes and rivers. Some of it evaporates, which means that it turns into an invisible gas called water vapour.'],
      ['Next stage', 'What does this lead to? Use cause and effect.', ['Consequently,', 'As it', 'This causes'], 'As the vapour rises, it cools. Consequently, it condenses (changes back into tiny drops of liquid water) and forms clouds.'],
      ['Final stage', 'What happens at the end of the process?', ['Once', 'Eventually,', 'The rest'], 'Eventually, the drops become too heavy and fall as rain, snow or hail. Some of the water may soak into the ground. The rest flows into rivers and back to the sea.'],
      ['Conclusion', 'Sum up, or leave the reader with something to think about.', ['In this way,', 'Without this process,', 'The next time you'], 'Then the cycle begins again. The next time you fill a glass, remember that the water might once have been part of an ancient ocean.'],
    ], { shape: 'chain' }),
    letterC: plan('A persuasive letter', 'persuade', 'persuade', 'mail', 'Someone with the power to change things', 'Riverside Park Needs Our Help', [
      ['Greeting and purpose', 'Who are you writing to, and why?', ['I am writing to express', 'I wish to draw your attention to', 'Dear'], 'Dear Councillor Shah,\nI am writing to express my concern about the litter in Riverside Park, which is becoming worse every week.'],
      ['First point', 'Give your strongest point, with evidence.', ['Firstly,', 'Surely we can all agree that', 'Only last month,'], 'Firstly, the litter is dangerous. Last month, a swan was injured by a plastic bag that had been left beside the pond. Surely we can all agree that this has to stop.'],
      ['Second point', 'Offer a solution.', ['Furthermore,', 'If more', 'This could easily be'], 'Furthermore, the problem could easily be solved. If more bins were to be provided, visitors would have no excuse. Our school would gladly design some posters.'],
      ['Answer their doubts', 'What might they say? How will you reply?', ['You may feel that', 'While I understand that', 'Nevertheless,'], 'You may feel that bins are expensive. Nevertheless, they would cost far less than cleaning the park every weekend.'],
      ['Ending', 'Say what you would like to happen. Finish formally.', ['I would be grateful if', 'I look forward to', 'Yours sincerely,'], 'I would be grateful if you would consider these suggestions. I look forward to your reply.\nYours sincerely,\nLeo Martins'],
    ]),
    leafletC: plan('A campaign leaflet', 'persuade', 'persuade', 'megaphone', 'People who are busy and need convincing', 'One Hour. No Screens.', [
      ['Slogan', 'Sum up your message. Try a pattern of three.', ['One', 'Think.', 'Together, we'], 'One hour. No screens. Big smiles.'],
      ['Hook', 'Speak directly to the reader. Ask a question.', ['When did you last', 'You might be surprised', 'What if'], 'When did you last spend a whole hour without looking at a screen? You might be surprised by the answer.'],
      ['Benefits', 'What will the reader gain?', ['Imagine', 'Not only', 'You could'], 'Imagine what you could do instead: build a den, bake a cake or beat your grandad at chess.'],
      ['Proof', 'Add a quote, a fact or an example.', ['“It changed', 'Families who', 'According to'], '“We were bored for five minutes,” says Priya, aged eleven. “Then we invented the best game ever.”'],
      ['Call to action', 'Tell the reader exactly what to do. Use short sentences.', ['Join', 'Start', 'Don’t wait'], 'Join our screen-free hour this Friday at six o’clock. Switch off. Look up. Have fun.'],
    ]),
    viewpointC: plan('A viewpoint article', 'discuss', 'discuss', 'message-circle', 'Readers who may not agree with you', 'A Classroom Without Walls', [
      ['Introduction', 'State your viewpoint clearly.', ['In my view,', 'It is time that', 'There is no doubt that'], 'In my view, every school should have its own garden. It would be a classroom without walls.'],
      ['Main reason', 'Give your strongest reason and explain it.', ['The most important reason is that', 'It is clear that', 'Evidence of this can be'], 'The most important reason is that gardens teach us where our food comes from. Pupils who grow their own vegetables may be more willing to try them.'],
      ['Another reason', 'Add a new point. Link it to the last one.', ['Furthermore,', 'In addition to this,', 'Equally important is'], 'Furthermore, spending time outdoors can help us to feel calm. After a difficult lesson, ten minutes of digging might be exactly what a class needs.'],
      ['Another viewpoint', 'What do others think? Show respect, then answer.', ['Some people argue that', 'While this is understandable,', 'Nevertheless,'], 'Some people argue that gardens take up too much time and space. While this is understandable, even a few pots on a windowsill would be a start.'],
      ['Conclusion', 'Return to your viewpoint. End with a strong line.', ['For all these reasons,', 'I am convinced that', 'Ultimately,'], 'For all these reasons, I am convinced that a school garden is worth the effort. Who knows what might grow?'],
    ]),
    argumentC: plan('A balanced argument', 'discuss', 'discuss', 'scale', 'Readers who want to make up their own mind', 'Should Pupils Wear a School Uniform?', [
      ['Introduction', 'What is the question? Don’t give your own opinion yet.', ['The question of whether', 'There has been much debate about', 'This text considers'], 'The question of whether pupils should wear a uniform has been discussed for many years. This text considers both sides of the argument.'],
      ['For', 'What do people who agree say? Give reasons and examples.', ['Supporters believe that', 'It could be argued that', 'Furthermore,'], 'Supporters of uniform believe that it saves time. If every pupil is dressed in the same way, nobody needs to worry about fashion. Furthermore, it could be argued that a uniform helps pupils to feel part of a team.'],
      ['Against', 'What do people who disagree say? Give reasons and examples.', ['On the other hand,', 'Opponents claim that', 'In addition,'], 'On the other hand, many people claim that uniforms prevent pupils from expressing themselves. In addition, they can be uncomfortable: stiff collars and heavy blazers are not ideal on a hot day.'],
      ['Weigh it up', 'Which points are strongest? Is there a middle way?', ['Having considered both views,', 'While there is some truth in', 'A possible compromise'], 'Having considered both views, it is clear that there are strong points on each side. A possible compromise would be a simple uniform with comfortable shoes.'],
      ['Conclusion', 'Now give a fair recommendation.', ['In conclusion,', 'On balance,', 'It would seem that'], 'In conclusion, a uniform may be useful, provided that it is affordable and practical. If pupils were to help design it, perhaps everyone would be satisfied.'],
    ], { shape: 'columns' }),
    // ------------------------------------------------------------ more genres and poems
    fairytaleB: plan('A traditional tale', 'entertain', 'entertain', 'castle', 'Younger children who love stories', 'The Three Wishes', [
      ['Opening', 'Introduce the character and the place. Use story language.', ['Once upon a time,', 'Long ago,', 'In a tiny cottage'], 'Once upon a time, a kind woodcutter lived at the edge of a deep, dark forest. He had very little, but he shared all of it.'],
      ['The helper', 'Who does the character meet? What do they ask for or give?', ['One frosty morning,', 'Beside the path,', 'An old'], 'One frosty morning, he found a small bird caught in the brambles. He gently set it free. “Thank you,” sang the bird. “You may have three wishes.”'],
      ['Three things', 'Traditional tales often use the number three. What happens each time?', ['First,', 'Next,', 'The third time,'], 'First, he wished for a warm coat for his neighbour. Next, he wished for bread for the whole village. That left just one wish.'],
      ['The problem', 'Who or what causes trouble?', ['But', 'When the greedy', 'That night,'], 'But a greedy merchant had been listening. That night, he crept into the cottage and shouted, “I wish for all the gold in the world!”'],
      ['Ending', 'Is the problem solved? What does the reader learn?', ['From that day on,', 'At last,', 'Everyone'], 'Gold fell from the roof until the merchant couldn’t move. He begged for help, and the woodcutter dug him out. From that day on, the merchant shared everything he had.'],
    ], { shape: 'chain' }),
    acrosticB: plan('An acrostic poem', 'entertain', 'poem', 'feather', 'Someone who likes puzzles', 'Storm', [
      ['Choose your word', 'Write your topic down the page, one letter on each line. What will each line describe?', ['S', 'T', 'O'], 'Streetlights flicker in the wind,'],
      ['The next lines', 'Begin each line with the next letter. Use strong verbs.', ['Trees', 'Over', 'Outside'], 'Trees bend and groan,\nOver the rooftops, thunder growls,'],
      ['The last lines', 'How will the poem end?', ['Rain', 'Morning', 'My'], 'Rain hammers on the glass,\nMorning tiptoes in and hushes it all.'],
    ], { lines: true }),
    fantasyB: plan('A fantasy story', 'entertain', 'entertain', 'castle', 'Readers who enjoy magic and new worlds', 'The Door in the Library', [
      ['The ordinary world', 'Where does your character begin? Make it feel real.', ['It was an ordinary', 'Every Tuesday,', 'At the back of the'], 'Every Tuesday, Zara helped to tidy the school library. At the back of the room, behind the dusty atlases, was a door that nobody ever used.'],
      ['The way in', 'How does your character reach the other world?', ['With a soft click,', 'Behind it,', 'As she stepped'], 'With a soft click, the handle turned by itself. As she stepped through, the carpet became moss and the ceiling became a purple sky.'],
      ['The other world', 'What is strange about it? Who lives there?', ['All around her,', 'High above,', 'A tiny'], 'All around her, books flapped from tree to tree like birds. A tiny man with a paper hat ran towards her. “The stories are escaping!” he cried.'],
      ['The quest', 'What must your character do? What stands in the way?', ['If', 'Without wasting a second,', 'Suddenly,'], 'If the last book flew away, no one would ever read again. Without wasting a second, Zara opened her arms and began to read aloud. One by one, the books fluttered down to listen.'],
      ['The return', 'How does your character get home? What proves that it was real?', ['When the bell rang,', 'Back in the', 'On her shoulder'], 'When the bell rang, she was back in the library. The door had gone. On her shoulder lay one small, purple feather.'],
    ]),
    historicalB: plan('A story set in the past', 'entertain', 'entertain', 'hourglass', 'Readers who like history', 'The Flint Seeker', [
      ['Time and place', 'When is it? Show the reader with details, not just a date.', ['Smoke curled from', 'Long before', 'As the sun rose,'], 'Smoke curled from the roof of the shelter as Arn pulled on his deerskin boots. The ice had melted, and it was time to find new flint.'],
      ['Daily life', 'What does your character do, wear, eat or use?', ['Every spring,', 'In his hand,', 'His mother'], 'Every spring, the tribe walked to the white cliffs to collect stone for their tools. In his hand, Arn carried the bone hammer that his grandfather had carved.'],
      ['Problem', 'What could go wrong at that time in history?', ['Without warning,', 'From deep in the forest,', 'Before he could'], 'Without warning, the path crumbled beneath him. He slid down the bank and landed in front of a dark, narrow cave.'],
      ['Solution', 'How does the character solve it, using things from that time?', ['By the light of', 'Using his', 'He remembered'], 'He remembered what his grandfather had taught him. Using his hammer, he cut steps in the chalk and climbed back, one step at a time.'],
      ['Ending', 'What has your character learned or found?', ['That evening,', 'When he', 'Around the fire,'], 'That evening, Arn opened his bag beside the fire. Inside was the finest flint that the tribe had ever seen.'],
    ]),
    haikuB: plan('A haiku', 'entertain', 'poem', 'feather', 'A reader who enjoys nature', 'Frosty Morning', [
      ['Line 1: five syllables', 'What do you see? Count the syllables on your fingers.', ['Silver', 'Early', 'On the'], 'Silver, silent grass'],
      ['Line 2: seven syllables', 'What is happening? Add a detail.', ['crunches', 'a single', 'tiny'], 'crunches under tiny paws'],
      ['Line 3: five syllables', 'Finish with a small surprise or a feeling.', ['then', 'the', 'and'], 'then the fox is gone'],
    ], { lines: true, note: 'A haiku is a short Japanese poem, usually about nature. In English, it often has 5, 7 and 5 syllables.' }),
    mysteryC: plan('A mystery story', 'entertain', 'entertain', 'search', 'Readers who like to solve puzzles', 'The Silent Bell', [
      ['The puzzle', 'What has happened? What can’t anyone explain?', ['Nobody could explain', 'For the first time in', 'On the morning of'], 'For the first time in two hundred years, the bell of Saint Mark’s did not ring. When the caretaker climbed the tower, he found only an empty hook.'],
      ['The detective', 'Who will solve it? What makes them good at noticing?', ['who had', 'While everyone else', 'There was one person'], 'While everyone else argued in the square, Noor, who never missed a detail, was looking at the ground.'],
      ['Clues', 'Give the reader two or three clues. Hide one of them.', ['At the foot of the', 'Strangely,', 'It was only then that'], 'At the foot of the tower were two deep lines in the mud. Strangely, they led towards the river and not towards the road. A baker stood nearby, brushing the flour from his sleeves.'],
      ['A false trail', 'Who seems guilty but isn’t?', ['Everyone suspected', 'It must have been', 'However,'], 'Everyone suspected the baker, who had always complained about the noise. However, his cart had only one wheel, and the tracks had been made by two.'],
      ['The answer', 'How do the clues fit together?', ['“You see,”', 'All along,', 'Suddenly, it made sense:'], 'Suddenly, it made sense: the bell had been taken by boat. The bell-maker, embarrassed by a crack that only he had noticed, had carried it off in secret to mend it before the festival.'],
    ]),
    scifiC: plan('A science fiction story', 'entertain', 'entertain', 'rocket', 'Readers who wonder about the future', 'Station Nine', [
      ['The setting', 'When and where are we? How is life different?', ['In the year', 'Far below,', 'On Station'], 'In the year 2190, nobody on Station Nine had ever felt rain. Water arrived in silver tanks, and the sky was a painted ceiling.'],
      ['The character', 'Who are they? What do they want?', ['who had been', 'Every night,', 'More than anything,'], 'Every night, Kito, who had been born on the station, pressed his face to the only real window. More than anything, he wanted to see a tree.'],
      ['The discovery', 'What new invention, signal or being changes everything?', ['One evening,', 'The screen flickered:', 'It was a'], 'One evening, a message flickered across his screen: “We are growing. Please help.” It had come from Deck Zero, which had been locked for fifty years.'],
      ['The danger', 'What could go wrong? Use some technical words.', ['Alarms', 'The oxygen', 'If the'], 'Alarms wailed as he forced the door. The oxygen level was falling (only nine minutes remained), but something green was glowing in the darkness.'],
      ['The ending', 'What has changed? Leave the reader with a question about the future.', ['Perhaps', 'By morning,', 'What if'], 'By morning, leaves were spreading along every corridor. Perhaps the station had never been a ship at all. Perhaps it had always been a seed.'],
    ]),
    retellC: plan('The same story, told by someone else', 'entertain', 'entertain', 'users', 'Readers who know the original story', 'The Wolf’s Side of the Story', [
      ['Choose a new voice', 'Which story will you retell? Whose side has never been heard?', ['You think you know', 'Nobody ever asked', 'Let me tell you'], 'You think you know what happened to those three little pigs. Nobody ever asked me. I’m the wolf, and I had a terrible cold.'],
      ['What they saw', 'Tell the first event. What does this character notice, think and feel?', ['All I wanted was', 'From where I stood,', 'As far as I could tell,'], 'All I wanted was to borrow a cup of sugar. From where I stood, the straw house looked rather wobbly already.'],
      ['The same event, a new reason', 'Keep the event the same, but change the reason for it.', ['It wasn’t my fault that', 'What they didn’t see was', 'I had only'], 'It wasn’t my fault that the straw made me sneeze. What they didn’t see was how sorry I felt as I stood there, covered in dust.'],
      ['A new scene', 'Add a scene that isn’t in the original. Where was your character before or after?', ['That afternoon,', 'What the story never tells you is', 'Meanwhile,'], 'What the story never tells you is that I went home and baked an apology cake. I carried it all the way to the brick house in the rain.'],
      ['Ending', 'How does this character feel now? Will the reader change their mind?', ['So, the next time', 'Even now,', 'They will never'], 'They wouldn’t open the door. So, the next time you hear that story, spare a thought for the wolf, the sneeze and the soggy cake.'],
    ], { note: 'You can use this planner for any story you know well.' }),
    kenningC: plan('A kenning poem', 'entertain', 'poem', 'feather', 'Someone who enjoys riddles', 'Who Am I?', [
      ['Plan your kennings', 'A kenning names something with two words, often a noun and a verb ending in -er. What does your subject do?', ['Mouse-', 'Sun-', 'Night-'], 'Mouse-chaser,\nSun-seeker,'],
      ['Sounds and movement', 'How does it move? What sounds does it make?', ['-pouncer', '-leaper', '-singer'], 'Fence-walker,\nSoft-purrer,'],
      ['Habits', 'What is it like at home? Add something funny.', ['-stealer', '-scratcher', '-ignorer'], 'Chair-stealer,\nName-ignorer,'],
      ['The last line', 'Give the reader one more clue, or the answer.', ['Night-', 'Best', 'My'], 'Lap-warmer:\nMy cat.'],
    ], { lines: true, note: 'Kennings were used in Old English and Viking poetry. For example, a ship could be a ‘wave-horse’.' }),
    suspenseC: plan('A suspense story', 'entertain', 'entertain', 'eye', 'Readers who enjoy a shiver', 'The Last Bus', [
      ['An ordinary start', 'Begin calmly. Hide one small thing that isn’t quite right.', ['The last', 'It was just after', 'Nothing seemed'], 'The last bus was always empty by the time it reached the harbour. Tonight, there was one other passenger, sitting very still at the back.'],
      ['Something is wrong', 'Use sounds and shadows. Don’t show everything.', ['Somewhere behind her,', 'The lights', 'A slow'], 'The lights flickered. Somewhere behind her, a wet footstep slapped on the floor. Then another.'],
      ['Slow it down', 'Make the reader wait. Mix long sentences with very short ones.', ['She counted', 'Slowly,', 'Nothing.'], 'She kept her eyes on the window, where her own pale face looked back, and tried to remember how many stops were left. Three. The footsteps stopped. Nothing.'],
      ['The peak', 'What is the most frightening moment? Use an ellipsis if it helps.', ['A shadow', 'All at once,', 'She turned…'], 'A shadow fell across her seat. All at once, the engine died. She turned…'],
      ['The release', 'Is it a relief, a surprise or a new question?', ['“You dropped', 'She laughed,', 'But when'], '“You dropped your glove,” said the old man, dripping with rainwater. She laughed and took it. But when the doors opened, both of her gloves were already in her pocket.'],
    ]),
    chaptersC: plan('A story in chapters', 'entertain', 'entertain', 'book-marked', 'Readers who want a longer story', 'The Map in the Attic', [
      ['Plan your chapters', 'Give each chapter a title. What is the main event in each one? Which chapter goes back in time?', ['Chapter 1:', 'Chapter 2:', 'Chapter 3:'], 'The Map in the Attic\nChapter 1: The Loose Floorboard\nChapter 2: Seventy Years Earlier\nChapter 3: Low Tide\nChapter 4: What Rosa Left Behind'],
      ['Chapter 1', 'Introduce the character and the mystery. End with a question or a surprise.', ['Chapter 1', 'It had rained', 'Under the'], 'Chapter 1: The Loose Floorboard\nIt had rained all week, and Leo had explored every room except the attic. Under the loose floorboard lay a map, folded into a tiny square. Across the top, someone had written: “For whoever is brave enough.”'],
      ['Chapter 2', 'Use a new chapter to move to a different time or place. Tell the reader when it is.', ['Chapter 2', 'Seventy years earlier,', 'Nobody knew that'], 'Chapter 2: Seventy Years Earlier\nRosa had waited until the house was asleep. By candlelight, she drew the last line of the map, blew on the ink and lifted the floorboard. Tomorrow, her family would leave the island for good.'],
      ['Chapter 3', 'Return to the main story. Make things harder for your character.', ['Chapter 3', 'By the time', 'According to the map,'], 'Chapter 3: Low Tide\nAccording to the map, the cave could be reached only at low tide. By the time Leo found the entrance, the waves were already licking at his heels.'],
      ['Final chapter', 'Join the two stories. Link back to the first chapter.', ['Chapter 4', 'At last,', 'Inside the'], 'Chapter 4: What Rosa Left Behind\nInside the tin was a photograph of a girl on the attic steps, and a note: “Now it is your turn.” That night, Leo took out a pencil, a clean sheet of paper and the loose floorboard.'],
    ], { shape: 'chain', note: 'Each part of this example is the opening of a chapter. Yours can be as long as you like.' }),
    actionC: plan('An action scene', 'entertain', 'entertain', 'zap', 'Readers who like to be on the edge of their seats', 'Across the Rope Bridge', [
      ['Setting', 'Show the danger through the setting. What can your character see, hear and feel?', ['Far below,', 'The wind', 'Ahead of them,'], 'Far below, the river roared over the rocks. The rope bridge swayed in the wind, and half of its planks were missing.'],
      ['Character', 'Show how your character feels by what they do. Don’t name the feeling.', ['Her knuckles', 'He swallowed', 'Without looking down,'], 'Ama’s knuckles turned white around the rope. She swallowed, fixed her eyes on the far side and slid one foot forward.'],
      ['Action', 'Use strong verbs and short sentences. One thing happens after another.', ['Crack!', 'She lunged', 'The rope'], 'Crack! The plank snapped. She lunged, grabbed the rope and swung. Her boot found wood. Behind her, Theo yelled.'],
      ['Slow motion', 'Stretch the most important moment. Add details.', ['For a second,', 'Inch by inch,', 'Everything'], 'For a second, everything was silent. His hat tumbled past her, spinning, growing smaller and smaller until the white water swallowed it.'],
      ['After the action', 'Let the reader breathe. What do the characters say or do?', ['On the other side,', 'Neither of them', 'At last,'], 'She stretched out her hand, and he took it. On the other side, neither of them spoke for a long time. “I liked that hat,” said Theo at last.'],
    ], { shape: 'chain' }),
    balladC: plan('A narrative poem', 'entertain', 'poem', 'feather', 'Listeners as well as readers', 'The Lighthouse Keeper’s Daughter', [
      ['Verse 1: the beginning', 'Set the scene. Lines 2 and 4 rhyme.', ['The wind was', 'There lived a', 'The night was'], 'The wind was high, the lamp was out,\nThe waves were black as coal,\nAnd somewhere past the harbour wall\nA ship began to roll.'],
      ['Verse 2: the problem', 'What goes wrong? Keep the same rhythm.', ['Her father', 'The captain', 'No light'], 'Her father lay with fever deep;\nHe could not climb the stair.\nSo Grace took up the heavy flame\nAnd held it in the air.'],
      ['Verse 3: the action', 'What does your character do? Try repeating a line.', ['All night', 'She', 'And still'], 'All night she stood, all night it shone,\nAll night the wild wind blew,\nTill, one by one, the frightened men\nCame home, the captain too.'],
      ['Verse 4: the ending', 'How is your character remembered?', ['And if you', 'Now', 'They say'], 'And if you pass that way tonight,\nLook up before you go:\nThey say a small and steady light\nStill guides the ships below.'],
    ], { note: 'Leave a line between your verses.' }),

    // ------------------------------------------------------------ reviews, science, instructions, reports and discussions
    reviewA: plan('A book review', 'discuss', 'review', 'star', 'A friend who is choosing a book', 'The Three Little Pigs', [
      ['The book', 'What is the book called? What is it about?', ['This book is called', 'It is about', 'The story is about'], 'This book is called The Three Little Pigs. It is about three pigs who build their own houses.'],
      ['What I liked', 'Which part did you like best? Why?', ['I liked', 'My favourite part is', 'It is funny when'], 'My favourite part is when the wolf huffs and puffs but the brick house does not fall down. I liked it because the third pig is clever.'],
      ['Who should read it?', 'Who would enjoy this book?', ['You will like it if', 'I think', 'Read this book because'], 'You will like it if you enjoy funny, noisy stories. Do you want to know what happens to the wolf? Then read the book!'],
    ]),
    reviewB: plan('A book review', 'discuss', 'review', 'star', 'Someone who is choosing a book', 'Jack and the Beanstalk', [
      ['Introduction', 'What is the title? What kind of story is it?', ['If you like', 'This is a', 'The story is about'], 'If you like giants and magic, Jack and the Beanstalk is the book for you. It is a traditional tale that has been told for hundreds of years.'],
      ['What happens?', 'Tell the start of the story. Don’t give away the ending.', ['At the beginning,', 'The main character is', 'Soon,'], 'At the beginning, Jack swaps his cow for some beans. During the night, they grow into an enormous beanstalk, so Jack decides to climb it.'],
      ['My opinion', 'What did you like? Was there anything you didn’t like?', ['The best part is', 'I enjoyed', 'Although'], 'The best part is when Jack hides from the giant, because you never know if he will be found. Although I enjoyed the story, I felt a little sorry for the giant.'],
      ['Who should read it?', 'Who would like it? How many stars would you give it?', ['I would recommend', 'It is perfect for', 'I give it'], 'I would recommend this book to anyone who likes exciting stories. I give it four stars out of five.'],
    ]),
    filmB: plan('A film review', 'discuss', 'review', 'clapperboard', 'Someone deciding what to watch', 'The Clockwork Whale', [
      ['Introduction', 'What is the film called? What kind of film is it?', ['If you enjoy', 'This week I watched', 'Set in'], 'If you enjoy mysteries, you will love The Clockwork Whale. It is an animated film for all the family.'],
      ['What is it about?', 'Tell the start of the story. Keep the ending a secret.', ['The film begins when', 'The main character,', 'Before long,'], 'The film begins when a girl called Ines finds a golden key on the beach. Before long, she discovers a mechanical whale beneath the harbour.'],
      ['What worked well?', 'Think about the characters, music, setting and jokes.', ['The most exciting scene', 'Throughout the film,', 'What makes it special is'], 'Throughout the film, the music is gentle and mysterious. The most exciting scene is the storm, when Ines has to steer the whale through giant waves.'],
      ['What could be better?', 'Be fair. Give a reason.', ['However,', 'At times,', 'Some people might feel that'], 'However, the middle of the film is rather slow. Some people might feel that there are too many songs.'],
      ['Verdict', 'Would you recommend it? Who is it for?', ['Overall,', 'I would recommend it to', 'Don’t miss'], 'Overall, it is a beautiful film with a brave main character. I would recommend it to anyone over the age of six.'],
    ], { note: 'This film is made up.' }),
    reviewC: plan('A book review', 'discuss', 'review', 'star', 'Readers of a school magazine', 'The Secret Garden', [
      ['Introduction', 'Give the title, the author and your first impression.', ['Written by', 'Few books', 'From the very first page,'], 'Written by Frances Hodgson Burnett more than a hundred years ago, The Secret Garden is a story that still feels fresh today.'],
      ['The story so far', 'Sum up the beginning. Don’t give away the ending.', ['The story follows', 'who', 'Everything changes when'], 'The story follows Mary Lennox, a lonely and bad-tempered girl who is sent to live in her uncle’s huge house in Yorkshire. Everything changes when she finds the key to a garden that has been locked for ten years.'],
      ['Characters and style', 'How does the author make it interesting? Give an example.', ['The author', 'One of the strengths is', 'For example,'], 'One of the book’s strengths is the way that Mary changes. At first, she might seem difficult to like; by the middle of the book, you will be on her side.'],
      ['A balanced opinion', 'What might some readers find difficult?', ['Some readers may', 'Nevertheless,', 'Admittedly,'], 'Some readers may find the old-fashioned language tricky, and some of the characters speak in a strong Yorkshire dialect. Nevertheless, it is worth taking your time.'],
      ['Recommendation', 'Who would enjoy it, and why?', ['I would highly recommend', 'This is a book for', 'Perhaps the greatest'], 'I would highly recommend this book to anyone who loves nature, friendship or secrets. Perhaps, like Mary, you will want to plant something of your own.'],
    ]),

    scienceB: plan('A science write-up', 'inform', 'science', 'flask-conical', 'Someone who wants to try the same test', 'Which Paper Soaks Up the Most Water?', [
      ['Question', 'What did you want to find out? What did you predict?', ['We wanted to find out', 'I predicted that', 'Our question was'], 'We wanted to find out which paper soaks up the most water. I predicted that the kitchen paper would be best because it is thick and soft.'],
      ['Equipment', 'What did you use? Write a list.', ['We used:', '• a', '• some'], 'We used:\n• kitchen paper, writing paper and tissue paper\n• three bowls of water\n• a measuring jug'],
      ['Method', 'What did you do, in order? How did you make it a fair test?', ['First,', 'After that,', 'To make it a fair test,'], 'First, we cut each type of paper to the same size. After that, we dipped each piece into 100 ml of water for ten seconds. To make it a fair test, we used the same amount of water each time.'],
      ['Results', 'What happened? What did you measure or see?', ['We found that', 'The most', 'The least'], 'We found that the kitchen paper soaked up the most water. The writing paper soaked up the least.'],
      ['Conclusion', 'What did you learn? Why do you think it happened?', ['This shows that', 'My prediction was', 'I think this happened because'], 'My prediction was correct. I think this happened because kitchen paper has lots of tiny spaces that hold the water.'],
    ], { shape: 'chain' }),
    scienceC: plan('A science write-up', 'inform', 'science', 'flask-conical', 'Another scientist, who may repeat the test', 'Which Material Is the Best Insulator?', [
      ['Aim and prediction', 'What was being investigated? What did you predict, and why?', ['The aim of this investigation was', 'It was predicted that', 'The question was'], 'The aim of this investigation was to find out which material keeps water warm for longest. It was predicted that wool would be the best insulator because it traps air.'],
      ['Equipment', 'List what was needed, with amounts.', ['The following equipment was used:', '• four', '• a'], 'The following equipment was used:\n• four identical cups with lids\n• wool, foil and paper\n• a thermometer and a timer\n• 800 ml of warm water'],
      ['Method', 'Explain each step. Which variables were kept the same?', ['Each', 'The temperature was', 'In order to make the test fair,'], 'Three cups were wrapped in different materials, and one was left uncovered. Each cup was filled with 200 ml of warm water. The temperature was measured every five minutes for half an hour. In order to make the test fair, the water was the same temperature at the start.'],
      ['Results', 'What do the results show? Describe any pattern.', ['The results show that', 'In contrast,', 'After thirty minutes,'], 'After thirty minutes, the water in the wool-covered cup was the warmest. In contrast, the water in the uncovered cup had cooled the most.'],
      ['Conclusion', 'Was the prediction right? How could the test be improved?', ['It can be concluded that', 'The prediction was supported by', 'The test could be improved by'], 'It can be concluded that wool was the best insulator of the materials tested. The test could be improved by repeating it, so that the results are more reliable.'],
    ], { shape: 'chain' }),

    explain3: plan('A question and answer page', 'inform', 'explain', 'circle-help', 'Someone who asks “How?” or “Why?”', 'Day and Night', [
      ['Title and introduction', 'What are you explaining?', ['Have you ever wondered', 'This page explains', 'Every day,'], 'Day and Night\nHave you ever wondered where the Sun goes at night? This page answers your questions.'],
      ['First question', 'Write a question as a subheading. Then answer it.', ['Why do', 'This happens because', 'When'], 'Why do we have day and night?\nThe Earth is always spinning. When our side of the Earth faces the Sun, it is day. When our side faces away, it is night.'],
      ['Next question', 'What might your reader ask next?', ['How long', 'It takes', 'After'], 'How long does it take?\nThe Earth takes about 24 hours to spin around once. That is why a day has 24 hours.'],
      ['Last question', 'Finish with a surprising question.', ['Does', 'Although', 'So,'], 'Does the Sun move across the sky?\nAlthough the Sun seems to move, it is really the Earth that is turning. So, when you go to bed, it is morning somewhere else.'],
    ], { shape: 'web' }),
    explain6: plan('An explanation', 'inform', 'explain', 'lightbulb', 'Readers of a science magazine', 'How Does the Heart Work?', [
      ['Introduction', 'What are you explaining? Start with a general statement.', ['is one of the most', 'In order to', 'Although it is only'], 'How Does the Heart Work?\nAlthough it is only about the size of a fist, the heart is one of the hardest-working muscles in the body.'],
      ['First stage', 'What happens first? Use technical words and explain them.', ['The process begins when', 'is carried', 'known as'], 'The heart has two sides, which work together. Blood that needs oxygen (a gas found in the air) is pumped from the right side of the heart to the lungs.'],
      ['Next stage', 'What happens next? Try the passive voice.', ['Here,', 'is then', 'As a result,'], 'Here, oxygen is picked up by the blood. The blood is then returned to the left side of the heart, where it is pumped to the rest of the body.'],
      ['Final stage', 'What does this lead to?', ['Consequently,', 'Once', 'During exercise,'], 'Once the oxygen has been used by the muscles and organs, the blood travels back to the heart. During exercise, the muscles need more oxygen; consequently, the heart beats faster.'],
      ['Conclusion', 'Sum up why it matters.', ['In short,', 'Without', 'This remarkable'], 'In short, the heart never takes a day off. Without this remarkable pump, no other part of the body could do its job.'],
    ], { shape: 'chain' }),

    instructions4: plan('Rules for a game', 'inform', 'instruct', 'list-ordered', 'Children who have never played it', 'How to Play Shadow Tag', [
      ['Title and aim', 'What is the game? How do you win?', ['How to play', 'The aim of the game is', 'This game is for'], 'How to Play Shadow Tag\nThe aim of the game is to keep your shadow safe. It is for four or more players.'],
      ['You will need', 'What do the players need? Use bullet points.', ['You will need:', '• a', '• at least'], 'You will need:\n• a sunny day\n• a large, open space\n• at least four players'],
      ['How to play', 'Number the steps. Use pronouns so you don’t repeat nouns.', ['1. First,', '2. When', '3. As soon as'], '1. Choose one player to be the catcher.\n2. When the catcher shouts “Go!”, everyone else runs away.\n3. The catcher tries to step on a shadow. If they succeed, the owner of the shadow joins them.\n4. As soon as only one shadow is left, the game is over.'],
      ['Other ways to play', 'What could the players change? Start with If.', ['If you would like', 'For a harder game,', 'If there are'], 'If you would like a harder game, you could play in a smaller space. If there are lots of players, choose two catchers.'],
      ['Final words', 'End with a reminder or an encouraging sentence.', ['Remember to', 'Now', 'Always'], 'Remember to look where you are running. Now go outside and enjoy the sunshine!'],
    ], { shape: 'chain' }),
    instructions5: plan('A recipe', 'inform', 'instruct', 'list-ordered', 'Someone your age who likes cooking', 'Rainbow Fruit Lollies', [
      ['Title and introduction', 'What are you making? Why will the reader want to try it?', ['These', 'Perfect for', 'If you are looking for'], 'Rainbow Fruit Lollies\nPerfect for a hot afternoon, these colourful lollies are easy to make.'],
      ['Ingredients and equipment', 'List everything, with amounts.', ['Ingredients:', '• 200 g of', 'Equipment:'], 'Ingredients:\n• 200 g of strawberries\n• two kiwi fruits\n• 300 ml of orange juice\nEquipment:\n• six lolly moulds and sticks'],
      ['Method', 'Number the steps. Add advice in brackets and use relative clauses.', ['1. Carefully', '2. Add the', '3. Pour'], '1. Wash the strawberries and peel the kiwi fruits.\n2. Slice the fruit thinly (ask an adult to help with the knife).\n3. Drop the slices into the moulds, which should be clean and dry.\n4. Pour in the juice and add the sticks.\n5. Freeze the lollies for at least six hours.'],
      ['Tips', 'What might the reader want to change? Use modal verbs.', ['You could', 'You might want to', 'If the'], 'You might want to use different fruit, such as blueberries or mango. If the lollies are stuck, you should hold the moulds under warm water for a few seconds.'],
      ['Final words', 'End with a sentence about the finished result.', ['Serve', 'Now', 'Finally,'], 'Serve them straight from the freezer. Now sit back, relax and enjoy your rainbow.'],
    ], { shape: 'chain' }),
    instructions6: plan('A user manual', 'inform', 'instruct', 'wrench', 'Someone who has just bought the machine', 'TidyBot: User Manual', [
      ['Introduction', 'What is the product? What does it do?', ['Thank you for choosing', 'This manual explains', 'is designed to'], 'TidyBot: User Manual\nThank you for choosing TidyBot, the robot that is designed to tidy even the messiest bedroom. Please read this manual before use.'],
      ['Parts', 'Name the parts. Use a colon and bullet points.', ['Your box should contain:', '• one', '• two'], 'Your box should contain:\n• one TidyBot\n• two collecting arms\n• one charging cable'],
      ['Setting up', 'Number the steps. Keep the language formal and exact.', ['1. Ensure that', '2. Attach', '3. Once'], '1. Ensure that the robot is switched off.\n2. Attach the collecting arms, which click into place.\n3. Connect the charging cable; a green light will appear.\n4. Once the robot is fully charged, press the start button.'],
      ['Safety', 'What must the user do, or never do?', ['Do not', 'must be kept', 'Under no circumstances'], 'Do not use TidyBot near water. Small objects must be kept out of its path. Under no circumstances should it be asked to tidy a pet.'],
      ['Solving problems', 'What could go wrong? What should the user do?', ['Should', 'If the', 'If this were to'], 'If the red light flashes, the collecting tray is full. Should the robot start to tidy your homework into the bin, press the stop button at once.'],
    ], { shape: 'chain', note: 'This robot is made up. You could invent your own machine.' }),

    report4: plan('A magazine article', 'inform', 'report', 'newspaper', 'Readers of a wildlife magazine', 'Eight Arms and Three Hearts', [
      ['Headline and introduction', 'What is it? Say which group it belongs to.', ['Meet the', 'is a kind of', 'Found in'], 'Eight Arms and Three Hearts\nMeet the octopus, one of the cleverest animals in the sea. It belongs to the same group as squid and cuttlefish.'],
      ['Appearance', 'What does it look like? Use exact noun phrases.', ['This creature has', 'Its', 'Along each'], 'What does it look like?\nThis soft-bodied creature has eight bendy arms and no bones at all. Along each arm are rows of powerful suckers.'],
      ['Habitat and food', 'Where does it live? What does it eat?', ['Most of them live', 'At night,', 'During the day,'], 'Where does it live?\nMany octopuses live in dens on the sea floor. At night, these skilful hunters search for crabs, shellfish and small fish.'],
      ['Staying safe', 'How does it protect itself?', ['When it is', 'To escape,', 'In a few seconds,'], 'How does it stay safe?\nWhen it is frightened, the animal can change colour to match the rocks. It can also squirt a cloud of dark ink and swim away.'],
      ['Amazing fact', 'Finish with a fact your reader will want to share.', ['Did you know', 'Even more surprisingly,', 'Believe it or not,'], 'Did you know?\nAn octopus has three hearts, and its blood is blue.'],
    ], { shape: 'web' }),
    report5: plan('A report comparing two places', 'inform', 'report', 'map', 'Someone who is studying geography', 'Deserts and Rainforests', [
      ['Introduction', 'What are you comparing? Give a general statement about each.', ['are very different', 'Both', 'This report compares'], 'Deserts and Rainforests\nThis report compares two of the most extreme places on Earth: hot deserts and tropical rainforests.'],
      ['Climate', 'What is the weather like in each place?', ['In contrast,', 'whereas', 'On average,'], 'Climate\nA desert usually has less than 250 mm of rain in a year, whereas a tropical rainforest may have more than 2,000 mm. In deserts, the days can be scorching; the nights are often cold.'],
      ['Plants and animals', 'What lives there? How has it adapted?', ['such as', 'which', 'Similarly,'], 'Plants and animals\nDesert plants, such as cacti, store water in their thick stems. In contrast, rainforest trees (some of which grow taller than 50 metres) compete for sunlight.'],
      ['People', 'How do people live there?', ['Many people', 'For thousands of years,', 'Although'], 'People\nFor thousands of years, some desert peoples have moved from place to place to find water. Although life can be hard, both deserts and rainforests are home to millions of people.'],
      ['Conclusion', 'What is the most important similarity or difference?', ['In conclusion,', 'Despite', 'Both'], 'Conclusion\nDespite their differences, both places are full of living things that have adapted to survive. Both need to be protected.'],
    ]),
    guide5: plan('A tourist guidebook page', 'inform', 'report', 'map-pin', 'Visitors who have never been there', 'A Day in York', [
      ['Introduction', 'Where is it? What is it known for?', ['Situated in', 'Visitors to', 'is famous for'], 'A Day in York\nSituated in the north of England, York is a historic city that is famous for its Roman, Viking and medieval past.'],
      ['Must-see sight', 'What is the main attraction? Add extra facts in brackets.', ['No visit is complete without', 'which', 'Built'], 'York Minster\nNo visit is complete without a trip to York Minster, which is one of the largest medieval cathedrals in northern Europe. It took about 250 years to build!'],
      ['Things to do', 'What else can visitors see or do?', ['Why not', 'If you', 'Nearby,'], 'Things to do\nIf you enjoy a walk with a view, follow the old city walls. Nearby, you could explore the Shambles: a narrow, crooked street where butchers once hung their meat outside.'],
      ['Useful tips', 'What should visitors know before they go?', ['Remember to', 'The best time to', 'You should'], 'Useful tips\n• You should wear comfortable shoes, as many streets are cobbled.\n• The best time to visit is early in the morning, when it might be quieter.'],
    ]),
    report6: plan('An encyclopaedia entry', 'inform', 'report', 'library', 'Someone who needs exact facts', 'Sea Turtles', [
      ['Definition', 'Say exactly what it is. Give its classification.', ['are reptiles that', 'belong to', 'There are'], 'Sea Turtles\nSea turtles are reptiles that spend almost all of their lives in the ocean. There are seven species.'],
      ['Description', 'Describe the parts and what they do.', ['Unlike', 'are protected by', 'Their'], 'Description\nTheir bodies are protected by a hard shell. Unlike most tortoises, they cannot pull their heads inside it. Long front flippers are used for swimming.'],
      ['Habitat and diet', 'Where can it be found? What does it eat?', ['can be found in', 'is eaten by', 'The diet of'], 'Habitat and diet\nSea turtles can be found in warm and mild seas around the world. Their diet depends on the species: green turtles mostly eat seagrass, while leatherbacks feed on jellyfish.'],
      ['Life cycle', 'What happens from birth to adulthood?', ['Eggs are', 'Once', 'It is thought that'], 'Life cycle\nEggs are buried in sand by the female. Once they have hatched, the young turtles crawl towards the sea. Many females return to nest in the area where they were born.'],
      ['Threats', 'Why is it in danger? What is being done?', ['are threatened by', 'As a result,', 'have been'], 'Threats\nTurtles are threatened by plastic waste, fishing nets and the loss of nesting beaches. As a result, protected areas have been created in many countries.'],
    ], { shape: 'web' }),

    discussion4: plan('A balanced discussion', 'discuss', 'discuss', 'scale', 'Readers who haven’t decided yet', 'Should Every Class Have a Pet?', [
      ['Introduction', 'What is the question? Say that people have different opinions.', ['Some people have argued that', 'People have different opinions about', 'This is a question that'], 'Should every class have a pet? Some people have argued that animals make school happier. However, not everyone agrees.'],
      ['For', 'Why do some people say yes? Give reasons.', ['Firstly,', 'In addition,', 'For example,'], 'Firstly, looking after an animal teaches children to be responsible. For example, they have to feed it and clean its home every day. In addition, a pet can help shy children to feel calm.'],
      ['Against', 'Why do some people say no? Give reasons.', ['However,', 'On the other hand,', 'Another problem is that'], 'On the other hand, a noisy classroom might frighten a small animal. Some children have allergies. Another problem is that somebody has to look after the pet in the holidays.'],
      ['Conclusion', 'Sum up both sides. What do you recommend?', ['To sum up,', 'After thinking about both sides,', 'Therefore,'], 'To sum up, there are good reasons on both sides. Therefore, a class should only have a pet if it can be cared for properly all year round.'],
    ], { shape: 'columns' }),
    discussion5: plan('A balanced discussion', 'discuss', 'discuss', 'scale', 'Readers who want to hear both sides', 'Should Homework Be Banned?', [
      ['Introduction', 'What is the issue? Preview both sides.', ['Homework, which', 'has been discussed by', 'This article looks at'], 'Homework, which is given in many schools around the world, often causes arguments. This article looks at both sides of the question.'],
      ['For', 'What do supporters of the idea say? Give evidence or examples.', ['It could be argued that', 'Furthermore,', 'Those who agree say that'], 'Those who would like to ban homework say that children need time to rest and play. Furthermore, it could be argued that homework is unfair, because some pupils don’t have a quiet place to work.'],
      ['Against', 'What do people on the other side say?', ['In opposition,', 'However,', 'It may also be true that'], 'In opposition to this, many teachers believe that a little practice helps pupils to remember what they have learned. It may also be true that homework teaches pupils to organise their time.'],
      ['Conclusion', 'Which side is stronger? What would be a sensible answer?', ['In conclusion,', 'Perhaps', 'A sensible answer might be'], 'In conclusion, both sides have strong points. Perhaps a sensible answer might be to keep homework short, useful and enjoyable.'],
    ], { shape: 'columns' }),
    job6: plan('A job application', 'persuade', 'job', 'mail', 'The person who will choose', 'Applying to Be Head Librarian', [
      ['Greeting and purpose', 'Which job do you want? Where did you hear about it?', ['I am writing to apply for', 'I was delighted to see', 'Dear'], 'Dear Miss Okafor,\nI am writing to apply for the position of Head Librarian, which was announced in assembly on Monday.'],
      ['Experience', 'What have you done that shows you can do it?', ['For the past year, I have', 'This has taught me', 'I have also been'], 'For the past year, I have helped in the library every Tuesday. This has taught me how to sort books, solve problems and stay calm at busy times.'],
      ['Skills and qualities', 'What are you like? Give proof.', ['I am a', 'My teachers would say', 'For example,'], 'I am a careful, well-organised person. For example, I was chosen to look after the timetable for our class play; not one rehearsal was missed.'],
      ['Ideas', 'What would you do if you were chosen?', ['If I were chosen,', 'I would', 'This would'], 'If I were chosen, I would start a lunchtime story club for younger children. This would help them to discover books that they might never have picked up.'],
      ['Ending', 'Thank the reader. Finish formally.', ['Thank you for considering', 'I would welcome the chance to', 'Yours sincerely,'], 'Thank you for considering my application. I would welcome the chance to discuss it with you.\nYours sincerely,\nHana Lewis'],
    ]),
  };

  const YEARS = {
    y1: ['story1', 'poemA', 'recount1', 'instructionsA', 'info1', 'poster1'],
    y2: ['story2', 'poemA', 'recount2', 'instructionsA', 'info2', 'explainA', 'poster2', 'opinionA', 'reviewA'],
    y3: ['storyB', 'fairytaleB', 'descriptionB', 'limerickB', 'acrosticB', 'playscriptB', 'recountB', 'instructionsB', 'infoB', 'letterB', 'viewpointB', 'explain3', 'scienceB', 'reviewB'],
    y4: ['storyDilemma', 'fantasyB', 'historicalB', 'descriptionB', 'poemB', 'haikuB', 'playscriptB', 'diaryB', 'newspaperB', 'explainB', 'advertB', 'letterB', 'viewpointB', 'instructions4', 'report4', 'scienceB', 'filmB', 'discussion4'],
    y5: ['fableC', 'mysteryC', 'scifiC', 'retellC', 'descriptionC', 'poemC', 'kenningC', 'playscriptC', 'newspaperC', 'biographyC', 'explainC', 'letterC', 'leafletC', 'viewpointC', 'instructions5', 'report5', 'guide5', 'scienceC', 'reviewC', 'discussion5'],
    y6: ['flashbackC', 'suspenseC', 'chaptersC', 'actionC', 'descriptionC', 'poemC', 'balladC', 'playscriptC', 'newspaperC', 'biographyC', 'letterC', 'leafletC', 'argumentC', 'explain6', 'instructions6', 'report6', 'scienceC', 'job6', 'reviewC'],
  };

  // [what to use, example, the Sentence Builder unit in that year]
  const TOOLKIT = {
    entertain: {
      y1: [['Capital letters and full stops', 'The bear sat down.', 'sentences1'], ['Story words', 'Once upon a time, …', 'storylang1'], ['The conjunction and', 'He was cold and wet.', 'and1'], ['Exclamation marks', 'Oh no!', 'endmarks1']],
      y2: [['Noun phrases', 'a deep, dark cave', 'enp'], ['Time openers', 'Suddenly, …', 'timeopeners2'], ['Conjunctions', 'They hid because they were scared.', 'subord'], ['Apostrophe and s', 'the giant’s ear', 'possession2']],
      y3: [['Sentence openers', 'Slowly and carefully, …', 'openers3'], ['Speech marks', '“Follow me!” shouted Mia.', 'speech3'], ['Joining clauses', 'They climbed until they felt fresh air.', 'joining3'], ['Noun phrases', 'dark, dripping rocks', 'nounphrases3']],
      y4: [['Fronted adverbials', 'At the edge of the town, …', 'openings'], ['Expanded noun phrases', 'an old fairground with rusty gates', 'nounphrases4'], ['Speech punctuation', '“Run!” hissed Dev.', 'speech'], ['Pronouns', 'Idris stopped. He turned back.', 'pronouns4']],
      y5: [['Past perfect', 'He had found a hidden spring.', 'pastperfect5'], ['Relative clauses', 'a heron who believed she was clever', 'relative5'], ['Brackets, dashes and commas', 'the tortoise (who was eighty)', 'parenthesis5'], ['Hyphenated adjectives', 'sugar-dusted pastries', 'advnp']],
      y6: [['Sentences for effect', 'The river holds its breath.', 'effect'], ['Past perfect for flashbacks', 'He had promised.', 'flashback'], ['Ellipsis', 'She closed her eyes…', 'ellipsis'], ['Formal and informal voices', 'narrator and characters sound different', 'formal6']],
    },
    poem: {
      y1: [['Rhyming words', 'hat and mat', 'rhyme1'], ['The conjunction and', 'Splish and splash', 'and1'], ['Exclamation marks', 'the sky is turning blue!', 'endmarks1']],
      y2: [['Noun phrases', 'the front door mat', 'enp'], ['Verbs with -ing', 'Water is tickling my feet.', 'progressive'], ['The conjunction and', 'Splish and splash', 'coord']],
      y3: [['Strong synonyms', 'wriggled is stronger than moved', 'synonyms3'], ['Sound effects', 'Pop! Crash! Whoosh!', 'sounds3'], ['Keep the same tense', 'He wriggled and they giggled.', 'tense3']],
      y4: [['Expanded noun phrases', 'the passing ships', 'nounphrases4'], ['Fronted adverbials', 'When winter comes, …', 'openings'], ['Pronouns', 'The sea sleeps. It purrs.', 'pronouns4']],
      y5: [['Sentences for effect', 'The streetlights shiver.', 'effect'], ['Commas in a poem', 'counting the days, waiting for spring', 'commas5'], ['Precise noun phrases', 'the last leaf from the oak', 'advnp']],
      y6: [['Sentences for effect', 'The river holds its breath.', 'effect'], ['Ellipsis and dashes for a pause', 'And then… nothing.', 'ellipsis'], ['Precise noun phrases', 'the last leaf from the oak', 'advnp']],
    },
    play: {
      y3: [['Playscript layout', 'MIA: (whispering) Who is there?', 'playscript'], ['No speech marks', 'Use a colon after the name.', 'playscript'], ['Different sentence types', 'Who ate it? Look over there!', 'types3']],
      y4: [['Playscript layout', 'MIA: (whispering) Who is there?', 'playscript'], ['No speech marks', 'Use a colon after the name.', 'playscript'], ['Show what characters think', 'I believe it was you!', 'opinions']],
      y5: [['Stage directions in brackets', '(stepping from the shadows)', 'parenthesis5'], ['Modal verbs', 'It must have been the thief.', 'modals'], ['Short sentences for tension', 'Nobody has left the palace.', 'effect']],
      y6: [['Colons after names', 'FINN: Your Majesty!', 'colons'], ['Formal and informal voices', 'A queen and a messenger sound different.', 'formal6'], ['Stage directions in brackets', '(aside, to the audience)', 'parenthesis']],
    },
    recount: {
      y1: [['Capital letter for I and names', 'I went with Ben.', 'capitals1'], ['Words for order', 'First, then, last', 'sequence1'], ['Verbs with -ed', 'We jumped and played.', 'endings1'], ['The conjunction and', 'I felt happy and tired.', 'and1']],
      y2: [['Past tense', 'We looked in the rock pools.', 'tense'], ['Was and were with -ing', 'I was holding the net.', 'progressive'], ['Conjunctions', 'We stopped because the sea came in.', 'subord'], ['Noun phrases', 'a huge, sandy castle', 'enp']],
      y3: [['Time openers', 'After lunch, …', 'openers3'], ['Keep the same tense', 'We climbed and we looked.', 'tense3'], ['Speech marks', '“Welcome!” he boomed.', 'speech3'], ['Joining clauses', 'the great hall, where feasts were held', 'joining3']],
      y4: [['Fronted adverbials', 'At around eight o’clock, …', 'openings'], ['Different verb forms', 'The gate has now been repaired.', 'verbforms'], ['Speech punctuation', '“It looked pleased,” said Mrs Costa.', 'speech'], ['Pronouns', 'The goat escaped. It ate some tulips.', 'pronouns4']],
      y5: [['Past perfect', 'a reptile that had lived in the sea', 'pastperfect5'], ['Direct and reported speech', 'He admitted that he was surprised.', 'speech'], ['Relative clauses', 'The tree, which stands by the gates, …', 'relative5'], ['Links between paragraphs', 'Meanwhile, …', 'cohesion']],
      y6: [['Passive voice', 'The plans were announced in March.', 'voice'], ['Reported speech', 'He admitted that he had been surprised.', 'reported'], ['Formal language', 'immediate protest', 'formal6'], ['Links between paragraphs', 'Meanwhile, …', 'connectives']],
    },
    instruct: {
      y1: [['Capital letters and full stops', 'Wash the fruit.', 'sentences1'], ['Words for order', 'First, next, last', 'sequence1'], ['The conjunction and', 'a cup and a spoon', 'and1']],
      y2: [['Commands', 'Put it in the cup.', 'types'], ['Commas in a list', 'a banana, a cup and a spoon', 'list'], ['Words for order', 'First, next, then', 'timeopeners2']],
      y3: [['Commands', 'Tie the string tightly.', 'types3'], ['Bullet points and numbers', '1. Tie the string.', 'lists4'], ['Prepositions', 'around the top, over the cone', 'prepositions3'], ['Joining clauses', 'Roll it until it is covered.', 'joining3']],
      y4: [['Pronouns', 'Choose a catcher. They shout “Go!”', 'pronouns4'], ['Openers with if', 'If you would like a harder game, …', 'openings'], ['Bullet points and numbers', '1. Choose one player.', 'lists4']],
      y5: [['Brackets for advice', '(ask an adult to help)', 'parenthesis5'], ['Relative clauses', 'the moulds, which should be clean', 'relative5'], ['Modal verbs', 'You might want to use mango.', 'modals'], ['Bullet points and numbers', '• 200 g of strawberries', 'lists5']],
      y6: [['Formal language', 'Ensure that it is switched off.', 'formal6'], ['Passive voice', 'Small objects must be kept away.', 'voice'], ['Colons and bullet points', 'Your box should contain: …', 'lists'], ['Semi-colons', 'Connect the cable; a light will appear.', 'colons']],
    },
    report: {
      y1: [['Capital letters and full stops', 'Penguins eat fish.', 'sentences1'], ['More than one', 'two flippers', 'plurals1'], ['a, an and the', 'a penguin, an egg', 'articles1']],
      y2: [['Questions as headings', 'What do foxes eat?', 'types'], ['Present tense', 'They eat mice.', 'tense'], ['Commas in a list', 'mice, birds, insects and fruit', 'list'], ['Comparing', 'the biggest, faster than', 'compare2']],
      y3: [['Joining with although', 'Some are active, although others are quiet.', 'although3'], ['Prepositions', 'around the edge, under the sea', 'prepositions3'], ['Noun phrases', 'hot, melted rock', 'nounphrases3'], ['Lists', 'Use bullet points for short facts.', 'lists4']],
      y4: [['Different names for the same thing', 'the octopus, this creature, it', 'pronouns4'], ['Fronted adverbials', 'At night, …', 'openings'], ['Precise noun phrases', 'rows of powerful suckers', 'nounphrases4'], ['The verb to be', 'It is clever. They are clever.', 'tobe']],
      y5: [['Brackets, dashes and commas', 'trees (some taller than 50 metres)', 'parenthesis5'], ['Relative clauses', 'a city that is famous for its past', 'relative5'], ['Comparing', 'larger, hotter, the most extreme', 'compare'], ['Linking words', 'In contrast, … Similarly, …', 'cohesion']],
      y6: [['Passive voice', 'Eggs are buried in sand.', 'voice'], ['Colons', 'It depends on the species: some eat seagrass.', 'colons'], ['Formal language', 'Their diet depends on the species.', 'formal6'], ['Linking connectives', 'As a result, …', 'connectives']],
    },
    explain: {
      y2: [['Present tense', 'A root grows down.', 'tense'], ['Words for order', 'First, next, finally', 'timeopeners2'], ['Conjunctions', 'It grows because it has water.', 'subord'], ['Questions as titles', 'How does a plant grow?', 'types']],
      y3: [['Questions as headings', 'Why do we have day and night?', 'types3'], ['Joining clauses', 'When our side faces the Sun, it is day.', 'joining3'], ['Joining with although', 'Although the Sun seems to move, …', 'although3'], ['Prepositions', 'around the Earth, across the sky', 'prepositions3']],
      y4: [['Fronted adverbials', 'During the summer, …', 'openings'], ['Different names for the same thing', 'the bees, the insects, they', 'pronouns4'], ['Multi-clause sentences', 'They fan it so that it dries out.', 'effect'], ['Precise noun phrases', 'small wax cells', 'nounphrases4']],
      y5: [['Relative clauses', 'It evaporates, which means that…', 'relative5'], ['Brackets for definitions', 'condenses (turns into liquid)', 'parenthesis5'], ['Cause and effect links', 'Consequently, …', 'cohesion'], ['Modal verbs', 'Some water may soak away.', 'modals']],
      y6: [['Passive voice', 'Blood is pumped to the lungs.', 'voice'], ['Brackets for definitions', 'oxygen (a gas found in the air)', 'parenthesis'], ['Semi-colons', 'The muscles need oxygen; the heart beats faster.', 'colons'], ['Linking connectives', 'Consequently, … As a result, …', 'connectives']],
    },
    science: {
      y3: [['Keep to the past tense', 'We cut the paper and we dipped it.', 'tense3'], ['Words for order', 'First, … After that, …', 'openers3'], ['Reasons', 'It was best because it is thick.', 'joining3'], ['Bullet points', '• a measuring jug', 'lists4']],
      y4: [['Fronted adverbials', 'To make it a fair test, …', 'openings'], ['Different verb forms', 'We found that… This shows that…', 'verbforms'], ['Bullet points', '• a measuring jug', 'lists4'], ['How many or how much', 'the most water, the least water', 'quantifiers']],
      y5: [['Comparing', 'the warmest, warmer than', 'compare'], ['Past perfect', 'The water had cooled the most.', 'pastperfect5'], ['Linking words', 'In contrast, …', 'cohesion'], ['Bullet points', '• a thermometer', 'lists5']],
      y6: [['Passive voice', 'The temperature was measured.', 'voice'], ['Formal language', 'It can be concluded that…', 'formal6'], ['Colons and bullet points', 'The following equipment was used: …', 'lists'], ['Hyphens', 'the wool-covered cup', 'hyphens6']],
    },
    review: {
      y2: [['Reasons with because', 'I liked it because it is funny.', 'subord'], ['Noun phrases', 'funny, noisy stories', 'enp'], ['Questions', 'Do you want to know more?', 'types']],
      y3: [['Reasons', 'It is exciting because Jack might be found.', 'joining3'], ['Joining with although', 'Although I enjoyed it, …', 'although3'], ['Present perfect', 'It has been told for hundreds of years.', 'perfect3'], ['Noun phrases', 'an enormous beanstalk', 'nounphrases3']],
      y4: [['Opinions', 'I would recommend it.', 'opinions'], ['Expanded noun phrases', 'a beautiful film with a brave main character', 'nounphrases4'], ['Fronted adverbials', 'Throughout the film, …', 'openings'], ['Pronouns', 'Ines finds a key. She keeps it.', 'pronouns4']],
      y5: [['Relative clauses', 'a girl who is sent to Yorkshire', 'relative5'], ['Modal verbs', 'Some readers may find it tricky.', 'modals'], ['Linking words', 'Nevertheless, …', 'cohesion'], ['Precise noun phrases', 'a lonely, bad-tempered girl', 'advnp']],
      y6: [['Semi-colons', 'At first she is difficult; later you will like her.', 'colons'], ['Linking connectives', 'Nevertheless, … Admittedly, …', 'connectives'], ['Extra information', 'The author, who loved gardens, …', 'relative'], ['Formal language', 'I would highly recommend this book.', 'formal6']],
    },
    job: {
      y6: [['Formal language', 'I am writing to apply for…', 'formal6'], ['The subjunctive', 'If I were chosen, …', 'subjunctive6'], ['Relative clauses', 'the position, which was announced on Monday', 'relative'], ['Semi-colons', 'I made the timetable; nothing was missed.', 'colons']],
    },
    persuade: {
      y1: [['Exclamation marks', 'Come to the fair!', 'endmarks1'], ['The conjunction and', 'games and cakes', 'and1'], ['Capital letters for days', 'on Saturday', 'capitals1']],
      y2: [['Questions', 'Do you love cake?', 'types'], ['Noun phrases', 'delicious cakes', 'enp'], ['Commas in a list', 'cakes, games and a slide', 'list'], ['Reasons', 'Come because it is fun.', 'subord']],
      y3: [['Reasons', 'The playground is noisy, so it is hard to read.', 'joining3'], ['Present perfect', 'Our class has offered to help.', 'perfect3'], ['Sentence openers', 'Firstly, …', 'openers3'], ['Commands', 'Think about my idea.', 'types3']],
      y4: [['Expanded noun phrases', 'a rainforest full of colourful birds', 'nounphrases4'], ['Fronted adverbials', 'After a busy day, …', 'openings'], ['Short and long sentences', 'Come and see it!', 'effect'], ['Pronouns', 'We could help. It would be ours.', 'pronouns4']],
      y5: [['Modal verbs', 'You might be surprised.', 'modals'], ['Relative clauses', 'the litter, which is getting worse', 'relative5'], ['Links that show certainty', 'Surely, …', 'cohesion'], ['Short sentences for emphasis', 'This has to stop.', 'effect']],
      y6: [['The subjunctive', 'If more bins were to be provided, …', 'subjunctive6'], ['Passive voice', 'The problem could be solved.', 'voice'], ['Formal language', 'I would be grateful if…', 'formal6'], ['Colons', 'Imagine what you could do: build a den.', 'colons']],
    },
    discuss: {
      y2: [['Reasons with because', 'This is because it keeps us healthy.', 'subord'], ['Joining with but', 'Some people disagree, but…', 'coord'], ['Clear statements', 'We should play outside.', 'types']],
      y3: [['Reasons', 'I think this because…', 'joining3'], ['Joining with although', 'Although some people disagree, …', 'although3'], ['Sentence openers', 'Firstly, … For example, …', 'openers3']],
      y4: [['Opinion phrases', 'I believe that…', 'opinions'], ['Fronted adverbials', 'On Sundays, …', 'openings'], ['Multi-clause sentences', 'If you can cook, you can help.', 'effect'], ['Pronouns', 'Avoid repeating the same noun.', 'pronouns4']],
      y5: [['Modal verbs', 'It might be exactly what we need.', 'modals'], ['Links between points', 'Furthermore, … Nevertheless, …', 'cohesion'], ['Relative clauses', 'Pupils who grow vegetables…', 'relative5'], ['Commas for clear meaning', 'While this is true, …', 'commas5']],
      y6: [['Linking both sides', 'On the other hand, …', 'connectives'], ['The subjunctive', 'If pupils were to help, …', 'subjunctive6'], ['Passive voice', 'It could be argued that…', 'voice'], ['Colons and semi-colons', 'They can be uncomfortable: collars are stiff.', 'colons']],
    },
  };

  // Cambridge Primary English (0058) codes
  const PURPOSE_CODES = { y1: '1Wc.04', y2: '2Wc.04', y3: '3Wc.05 · 3Wc.06', y4: '4Wc.08 · 4Wc.09', y5: '5Wc.06 · 5Wc.07', y6: '6Wc.06 · 6Wc.07' };
  const EXTRA_CODES = {
    'y5/retellC': '5Wc.03', 'y6/chaptersC': '6Wc.02 · 6Ws.02', 'y6/actionC': '6Wc.03',
    'y1/info1': '1Wc.05 · 1Ws.02', 'y2/info2': '2Wc.05 · 2Ws.02 · 2Ws.03', 'y3/infoB': '3Ws.02 · 3Ws.04', 'y3/instructionsB': '3Ws.04',
    'y3/playscriptB': '3Wc.04', 'y4/playscriptB': '4Wc.07', 'y5/playscriptC': '5Wc.05', 'y6/playscriptC': '6Wc.05',
    'y3/descriptionB': '3Wc.03', 'y4/descriptionB': '4Wc.04', 'y5/descriptionC': '5Wv.03', 'y6/descriptionC': '6Wc.03',
    'y4/instructions4': '4Ws.04', 'y5/instructions5': '5Ws.03', 'y6/instructions6': '6Ws.04', 'y4/report4': '4Ws.02', 'y5/report5': '5Ws.02', 'y6/report6': '6Ws.02',
    'y4/filmB': '4Wc.10', 'y5/reviewC': '5Wc.08', 'y4/discussion4': '4Wc.10', 'y5/discussion5': '5Wc.08', 'y3/scienceB': '3Ws.04', 'y4/scienceB': '4Ws.04', 'y5/scienceC': '5Ws.03', 'y6/scienceC': '6Ws.04',
    'y4/viewpointB': '4Wc.10', 'y5/viewpointC': '5Wc.08', 'y6/argumentC': '6Wc.08', 'y6/flashbackC': '6Wc.04 · 6Ws.01',
  };
  function codes(yearId, planId) {
    const p = PLANS[planId];
    const own = EXTRA_CODES[`${yearId}/${planId}`];
    const base = p.purpose === 'entertain' ? `${yearId[1]}Wc.01` : PURPOSE_CODES[yearId];
    if (p.purpose === 'entertain' && own && /Wc|Wv/.test(own)) return own.includes('6Wc.04') ? `${base} · ${own}` : own;
    return own ? `${base} · ${own}` : base;
  }

  const list = (yearId, purpose) => (YEARS[yearId] || []).filter((id) => PLANS[id].purpose === purpose);
  const toolkit = (yearId, planId) => (TOOLKIT[PLANS[planId].kit] || {})[yearId] || [];
  /** the finished piece: the parts joined together (poems keep their lines close) */
  const join = (planId, texts) => texts.map((t) => String(t || '').trim()).filter(Boolean).join(PLANS[planId].lines ? '\n' : '\n\n');
  /** the last things to check, for every piece of writing */
  const FINAL = {
    entertain: 'My reader can picture the people and the place.',
    inform: 'My reader will understand it, even if it is new to them.',
    persuade: 'My reader will want to agree with me.',
    discuss: 'I have given reasons for what I say.',
  };

  return { PURPOSES, PLANS, YEARS, TOOLKIT, codes, list, toolkit, join, FINAL };
});
