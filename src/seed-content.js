// Curated original English learning content seeded once into D1 `content_items`
// Uses INSERT OR IGNORE so existing user/admin items are never overwritten.

export const SEED_ARTICLES = [
  {
    id: 'seed_art_deep_work',
    slug: 'deep-work-study-habits',
    title: 'Deep Work Habits for Focused Study',
    level: 'B2',
    category: 'Productivity',
    author: 'Article Platform',
    read_time: '4 min',
    excerpt: 'How uninterrupted 45-minute study blocks dramatically improve memory retention and exam readiness.',
    content: `Most students believe that studying longer automatically leads to better results. In reality, fragmented attention is the biggest barrier to learning. Checking messages every five minutes forces the brain to switch contexts repeatedly, leaving behind what researchers call attention residue.

Deep work means dedicating a protected block of time to a single demanding task with zero notifications. Start with a realistic 45-minute session. Put your phone in another room, close unnecessary browser tabs, and write down one clear objective before you begin—such as mastering two grammar structures or analyzing one reading passage.

Equally important is the recovery period that follows. Taking a short ten-minute walk without screens allows your brain to consolidate newly formed neural connections. Over the course of a week, two focused sessions a day produce deeper understanding than six hours of distracted scrolling.`
  },
  {
    id: 'seed_art_spaced_repetition',
    slug: 'memory-and-spaced-repetition',
    title: 'Why Spaced Repetition Beats Cramming',
    level: 'B1',
    category: 'Learning',
    author: 'Article Platform',
    read_time: '4 min',
    excerpt: 'Learn how reviewing vocabulary at expanding intervals transfers words from short-term to long-term memory.',
    content: `Cramming the night before an exam might help you recognize a few definitions the next morning, yet most of that information fades within a week. The human brain naturally forgets isolated facts unless it receives clear signals that those facts remain useful.

Spaced repetition solves this problem by scheduling reviews right before you are about to forget. A new word introduced today is reviewed tomorrow, then after three days, then a week, and finally a month later. Each successful recall strengthens the memory pathway and makes future retrieval faster.

To apply this method without heavy effort, keep your word list concise and always include a short example sentence. Context gives the brain multiple hooks to grab onto during real conversations and writing tasks.`
  },
  {
    id: 'seed_art_academic_transitions',
    slug: 'academic-writing-transitions',
    title: 'Mastering Transitions in Academic Essays',
    level: 'C1',
    category: 'IELTS Writing',
    author: 'Article Platform',
    read_time: '5 min',
    excerpt: 'Move beyond repetitive connectors like "also" and "but" to build cohesive Band 7+ paragraphs.',
    content: `Clear cohesion separates an average essay from a persuasive one. When every paragraph starts with "Firstly", "Secondly", or "In addition", the writing can feel mechanical. Skilled writers vary their transitions so each sentence grows naturally out of the one before it.

For contrast, consider pairing "while" or "whereas" inside a single sentence instead of starting a new sentence with "However" every time. For cause and effect, phrases such as "as a consequence", "which in turn", and "stemming from" keep arguments flowing smoothly.

Before finalizing any essay, read only the first sentence of each paragraph in order. If those sentences form a logical summary of your argument on their own, your structure and transitions are doing their job.`
  },
  {
    id: 'seed_art_climate_innovation',
    slug: 'cities-and-climate-innovation',
    title: 'How Modern Cities Are Cooling Down',
    level: 'B2',
    category: 'Environment',
    author: 'Article Platform',
    read_time: '5 min',
    excerpt: 'From reflective rooftops to urban tree corridors, practical designs are lowering summer city temperatures.',
    content: `Rapid urbanization creates heat islands where concrete and asphalt absorb sunlight during the day and release it slowly at night. As summer heatwaves grow longer, city planners are turning to surprisingly practical cooling solutions that require far less energy than air conditioning.

One widely adopted approach is painting flat rooftops white or installing vegetated green roofs. Reflective surfaces bounce a large share of solar radiation back into the sky, cutting indoor cooling costs significantly. Meanwhile, shaded tree corridors along sidewalks lower street-level temperatures while filtering air pollution.

Combined with permeable pavements that allow rainwater to cool the ground naturally, these strategies show how thoughtful design can make growing cities healthier and more comfortable for everyone.`
  },
  {
    id: 'seed_art_digital_minimalism',
    slug: 'digital-minimalism-for-learners',
    title: 'Digital Minimalism for Everyday Learners',
    level: 'B1',
    category: 'Lifestyle',
    author: 'Article Platform',
    read_time: '3 min',
    excerpt: 'Simple habits to keep your phone as a helpful learning tool instead of a constant distraction.',
    content: `Technology offers instant access to dictionaries, audio lessons, and thousands of reading materials. Yet the same device also competes for your attention with endless short videos and breaking alerts.

Digital minimalism does not mean abandoning your phone. Instead, it means being intentional about which apps deserve space on your home screen and when you check them. Turning off non-essential notifications is the fastest single improvement most learners can make.

Try dedicating the first thirty minutes of your morning to offline reading or vocabulary review before opening social feeds. Starting the day in active learning mode builds momentum that lasts well into the afternoon.`
  },
  {
    id: 'seed_art_critical_thinking',
    slug: 'building-critical-thinking-skills',
    title: 'Asking Better Questions to Think Critically',
    level: 'C1',
    category: 'Skills',
    author: 'Article Platform',
    read_time: '5 min',
    excerpt: 'Three practical questions that help you evaluate sources, spot weak arguments, and write stronger opinions.',
    content: `Critical thinking is often described as a talent, yet in practice it is simply a habit of slowing down before accepting a claim. In both academic reading and everyday news consumption, strong arguments rely on clear evidence rather than emotional language.

When reading an opinion piece, test it with three questions. First, what is the author's main claim, and is it stated clearly? Second, what specific evidence supports that claim—data, real examples, or only broad generalizations? Third, what strong counter-argument might a reasonable reader raise?

Practicing these steps regularly not only improves reading comprehension but also sharpens your own essays and speaking responses, because you learn to anticipate questions from your audience.`
  },
  {
    id: 'seed_art_ai_classrooms',
    slug: 'ai-tools-in-language-learning',
    title: 'Using Smart Tools Wisely in Language Study',
    level: 'B2',
    category: 'Technology',
    author: 'Article Platform',
    read_time: '4 min',
    excerpt: 'Digital assistants work best as feedback partners, not shortcuts that replace your own thinking.',
    content: `Interactive software has transformed how students practice foreign languages. Instant grammar feedback, vocabulary explanations, and speaking exercises are now available directly from a pocket device at any hour of the day.

However, how you use these tools determines whether your skills truly grow. Asking for a finished essay and copying it teaches very little. In contrast, writing your own draft first and then asking for targeted corrections highlights the exact patterns you need to improve.

Treat digital tools like a supportive tutor: attempt the answer independently, compare it with the feedback, and rewrite the improved version in your own words. That active loop turns passive convenience into lasting fluency.`
  },
  {
    id: 'seed_art_time_blocking',
    slug: 'weekly-time-blocking-guide',
    title: 'A Simple Time Blocking Guide for Busy Weeks',
    level: 'A2',
    category: 'Productivity',
    author: 'Article Platform',
    read_time: '3 min',
    excerpt: 'Plan your week in short visual blocks so reading, listening, and rest each get a real place.',
    content: `A long to-do list often feels stressful because it does not show how much time each task actually takes. Time blocking fixes this by giving every important activity a clear start and end time on your calendar.

You do not need a complex schedule. Begin with just three small blocks for your English practice: twenty minutes of reading in the morning, fifteen minutes of vocabulary on your commute, and twenty minutes of listening in the evening.

If an unexpected event interrupts one block, simply move it to the next open slot instead of giving up for the whole week. Small, steady blocks always beat rare marathon sessions.`
  },
  {
    id: 'seed_art_reading_strategies',
    slug: 'skimming-and-scanning-techniques',
    title: 'Skimming vs Scanning in Timed Reading Tests',
    level: 'B1',
    category: 'IELTS Reading',
    author: 'Article Platform',
    read_time: '4 min',
    excerpt: 'Know exactly when to read for the big picture and when to hunt for names, dates, and figures.',
    content: `Running out of time is the most common complaint in standardized reading exams. Reading every single word at the same slow pace leaves too little time for difficult inference questions near the end.

Skimming means moving your eyes quickly across the title, headings, and first sentences of each paragraph to grasp the main idea within two minutes. Scanning is different: you ignore unrelated sentences and search directly for a specific detail such as a year, percentage, city, or surname.

Start every passage by skimming for structure, then read the questions carefully and scan back to the exact paragraph where each answer lives. Only slow down once you have found the target sentence.`
  },
  {
    id: 'seed_art_urban_green',
    slug: 'importance-of-urban-green-spaces',
    title: 'Why Neighborhood Parks Matter More Than Ever',
    level: 'B2',
    category: 'Society',
    author: 'Article Platform',
    read_time: '4 min',
    excerpt: 'Public parks boost mental wellbeing, encourage daily movement, and connect diverse communities.',
    content: `In densely populated cities, public green spaces are often treated as a luxury. Yet research consistently shows that easy access to parks, gardens, and tree-lined walkways delivers measurable benefits for both physical and mental health.

A brisk twenty-minute walk under trees reduces stress hormones and improves concentration far more effectively than resting indoors. Parks also provide free, welcoming venues where children, students, and older residents share the same neighborhood space.

Investing in accessible green areas is therefore not just about aesthetics—it is an investment in calmer, healthier, and more resilient communities.`
  },
  {
    id: 'seed_art_cross_cultural',
    slug: 'cross-cultural-communication-basics',
    title: 'Clear Communication Across Cultures',
    level: 'B2',
    category: 'Communication',
    author: 'Article Platform',
    read_time: '4 min',
    excerpt: 'Practical habits for speaking clearly and respectfully in international teams and classrooms.',
    content: `English connects millions of speakers from completely different cultural backgrounds. Good international communication depends less on memorizing rare idioms and more on choosing clear, direct language that everyone can follow.

When speaking in a global group, avoid fast slang and explain local references briefly. Active listening matters just as much: paraphrasing key points after a discussion ensures that teammates leave with the exact same understanding of deadlines and responsibilities.

Respectful curiosity—asking clarifying questions rather than making assumptions—turns cultural differences into a strength for creative problem-solving.`
  },
  {
    id: 'seed_art_motivation',
    slug: 'psychology-of-consistent-motivation',
    title: 'Building Habits When Motivation Fades',
    level: 'A2',
    category: 'Mindset',
    author: 'Article Platform',
    read_time: '3 min',
    excerpt: 'Why reliable tiny routines carry you further than waiting for the perfect burst of inspiration.',
    content: `Motivation feels wonderful when it arrives, yet it is unreliable. Some days you feel excited to study for hours, while on other days even opening a notebook feels difficult.

Successful learners depend on small routines rather than strong moods. Set a minimum daily goal so easy that you cannot skip it—for example, reading one short paragraph or reviewing five flashcards. Most of the time, once you start, you naturally keep going.

Track your streak visibly and celebrate weekly consistency instead of perfection. Over several months, small honest steps build impressive fluency.`
  }
];

export const SEED_GRAMMAR = [
  {
    id: 'seed_gram_present_perfect',
    title: 'Present Perfect vs Past Simple',
    level: 'B1',
    summary: 'Choose between finished past times and experiences connected to the present.',
    content: `Use **Past Simple** for completed actions with a specific finished time in the past: yesterday, last week, in 2022, two hours ago.
Example: I finished the report yesterday.

Use **Present Perfect** (have/has + V3) when the exact time is not stated, or when the result still matters right now.
Example: I have finished the report, so we can review it now.

Common mistake:
Incorrect: I have seen him yesterday.
Correct: I saw him yesterday.

Quick test: If you can point to a finished point on a calendar, choose Past Simple.`
  },
  {
    id: 'seed_gram_cond_1_2',
    title: 'First & Second Conditionals',
    level: 'B1',
    summary: 'Talk about real future possibilities versus imaginary present situations.',
    content: `**First Conditional** (real/likely future):
If + Present Simple, will + base verb.
Example: If it rains tomorrow, we will study indoors.

**Second Conditional** (imaginary/unlikely now):
If + Past Simple, would + base verb.
Example: If I had more free time, I would learn a third language.

Notice: In formal English, use "were" after if with I/he/she/it:
Example: If I were you, I would start early.`
  },
  {
    id: 'seed_gram_cond_3',
    title: 'Third & Mixed Conditionals',
    level: 'C1',
    summary: 'Express past regrets and hypothetical results that reach into today.',
    content: `**Third Conditional** (imaginary past):
If + had + V3, would have + V3.
Example: If she had reviewed the notes, she would have passed easily.

**Mixed Conditional** (past cause → present result):
If + had + V3, would + base verb.
Example: If I had saved money last year, I would be traveling now.

Keep tense pairs tight so the timeline stays unmistakable for the reader.`
  },
  {
    id: 'seed_gram_passive',
    title: 'Passive Voice Essentials',
    level: 'B2',
    summary: 'Shift focus from who did the action to what happened—ideal for academic writing.',
    content: `Structure: **be + past participle (V3)**.

Active: Scientists tested the new battery.
Passive: The new battery was tested by scientists.

When to use Passive Voice:
1. When the action matters more than the person (The bridge was built in 1998).
2. When the actor is unknown or obvious (English is spoken worldwide).
3. In formal process descriptions and IELTS Task 1 reports (First, the beans are dried).`
  },
  {
    id: 'seed_gram_relative',
    title: 'Defining & Non-Defining Relative Clauses',
    level: 'B2',
    summary: 'Connect ideas cleanly with who, which, that, where, and whose.',
    content: `**Defining clause** (essential information, NO commas):
The book that you lent me was brilliant.

**Non-defining clause** (extra information, WITH commas, never use "that"):
My laptop, which I bought last spring, still runs smoothly.

Use **whose** for possession:
I met a writer whose essays appear in global journals.`
  },
  {
    id: 'seed_gram_reported',
    title: 'Reported Speech Backshift',
    level: 'B2',
    summary: 'Report what someone said accurately without quotation marks.',
    content: `When the reporting verb is in the past (said, told, explained), tenses usually shift one step back:
- Present Simple → Past Simple ("I live here" → She said she lived there.)
- Present Continuous → Past Continuous ("I am reading" → He said he was reading.)
- Will → Would ("I will call" → They promised they would call.)

Note the verb difference:
**say** (no person object required) vs **tell** (requires a person object: told me, told us).`
  },
  {
    id: 'seed_gram_modals_deduction',
    title: 'Modal Verbs of Deduction',
    level: 'B2',
    summary: 'Express certainty, possibility, and logical conclusions with must, might, and cannot.',
    content: `For present situations:
- **must be** (almost certain true): She studied all night; she must be exhausted.
- **might / could be** (possible): He is not answering; he might be in a meeting.
- **cannot be** (almost certain false): That cannot be right—let us check the math.

For past situations, add **have + V3**:
Example: They must have left early because the lights are off.`
  },
  {
    id: 'seed_gram_articles',
    title: 'Articles: A, An, The, and Zero Article',
    level: 'A2',
    summary: 'Stop second-guessing when to include or drop English articles.',
    content: `Use **a / an** for one non-specific singular countable noun (an hour, a university—sound matters, not spelling!).

Use **the** when both speaker and listener know which exact thing is meant, for unique things (the sun), and for superlatives (the best).

Use **zero article** (no article) for plural or uncountable nouns spoken about in general:
Example: Books open new worlds. Water is essential for life.`
  },
  {
    id: 'seed_gram_gerund_inf',
    title: 'Gerund (-ing) vs Infinitive (to + V)',
    level: 'B1',
    summary: 'Learn the key verb patterns and meaning shifts between doing and to do.',
    content: `Always followed by **-ing**: enjoy, avoid, finish, mind, suggest, practice.
Example: She enjoys reading before sleep.

Always followed by **to + V**: decide, hope, plan, promise, refuse, manage.
Example: They decided to travel by train.

Meaning change with **remember**:
- remember **locking** the door (past memory).
- remember **to lock** the door (task you must do).`
  },
  {
    id: 'seed_gram_linking',
    title: 'Linking Words for Band 7+ Writing',
    level: 'C1',
    summary: 'Organize contrast, addition, cause, and result with precise academic connectors.',
    content: `**Contrast:** although, whereas, nevertheless, despite + noun/gerund.
Example: Despite the heavy traffic, everyone arrived on time.

**Result:** consequently, therefore, as a result.
Example: Costs fell sharply; consequently, demand doubled.

**Emphasis:** notably, in particular, above all.
Tip: Never put "despite" directly before a full subject + verb clause; use "although" instead.`
  },
  {
    id: 'seed_gram_inversion',
    title: 'Inversion for Emphasis',
    level: 'C1',
    summary: 'Add dramatic formality to essays using Never, Rarely, and Not only at the start.',
    content: `When a negative or limiting adverb begins a sentence, invert the auxiliary verb and subject (question word order):

Normal: I have never seen such dedication.
Inverted: **Never have I seen** such dedication.

Normal: He not only wrote the code, but he also designed the UI.
Inverted: **Not only did he write** the code, but he also designed the UI.

Use sparingly—one well-placed inversion adds real polish.`
  },
  {
    id: 'seed_gram_parallel',
    title: 'Parallel Structure in Sentences',
    level: 'B2',
    summary: 'Keep lists and comparisons grammatically balanced for effortless readability.',
    content: `Items joined by **and**, **or**, or **not only... but also** must share the same grammatical form.

Unbalanced: She likes reading, to swim, and running.
Parallel: She likes **reading, swimming, and running**.

Unbalanced: The app is fast, reliable, and helps users learn.
Parallel: The app is **fast, reliable, and helpful** for learners.

Parallel rhythm makes both speaking and writing sound confident and clear.`
  }
];

export const SEED_LISTENING = [
  {
    id: 'seed_lis_hotel_booking',
    title: 'Section 1: Hotel & Course Registration',
    level: 'A2–B1',
    category: 'Everyday',
    duration: '3 min',
    description: 'Practice catching spelling, room rates, dates, and polite self-corrections in a booking dialogue.',
    audio_url: '',
    transcript: `Receptionist: Good morning, Greenfield Language Centre. How can I help you?
Caller: Hi, I would like to reserve a study room and accommodation for the summer course.
Receptionist: Of course. Could I take your full name first?
Caller: Yes, it is Azizbek Karimov. That is K-A-R-I-M-O-V.
Receptionist: Thank you. And when are you planning to arrive?
Caller: On the twelfth of July—oh sorry, I meant the fourteenth of July, because my flight arrives on Monday evening.
Receptionist: Got it, arriving July 14th. Would you prefer a single room with breakfast included?
Caller: Yes, please. How much is that per week?
Receptionist: A single room with breakfast is £195 per week, and there is a refundable deposit of £50.
Caller: That sounds fair. Does the price include Wi-Fi and library access?
Receptionist: Yes, both are completely free for registered students.`,
    questions: [
      { q: 'When will the caller actually arrive?', options: ['July 12th', 'July 14th', 'July 20th'], answer: 1 },
      { q: 'What is the weekly price for a single room with breakfast?', options: ['£150', '£195', '£245'], answer: 1 },
      { q: 'Which extras are included for free?', options: ['Airport pickup and lunch', 'Wi-Fi and library access', 'Private tutoring and bus pass'], answer: 1 }
    ]
  },
  {
    id: 'seed_lis_campus_tour',
    title: 'Section 2: University Campus Tour',
    level: 'B1',
    category: 'Education',
    duration: '4 min',
    description: 'Follow directions across a campus and identify opening hours of key student facilities.',
    audio_url: '',
    transcript: `Guide: Welcome everyone to our orientation walk. We are starting right here at the Main Gate. Directly ahead is the Clock Tower, and just to the left of it is the Central Library, which stays open until 11 PM on weekdays and 8 PM on weekends.
Behind the library you will find the Student Union building. The ground floor has a quiet cafe, while the second floor houses the Career Advice Centre—you will need to book appointments online before visiting.
If you turn right at the Clock Tower and walk past the sports field, you will reach the Science Annex. Remember that first-year workshops begin at 9 AM sharp on Monday in Room 204.`,
    questions: [
      { q: 'Where is the Central Library located?', options: ['Right of the Main Gate', 'Left of the Clock Tower', 'Behind the Science Annex'], answer: 1 },
      { q: 'How late does the library stay open on weekends?', options: ['6 PM', '8 PM', '11 PM'], answer: 1 },
      { q: 'What is on the second floor of the Student Union?', options: ['A quiet cafe', 'Room 204', 'Career Advice Centre'], answer: 2 }
    ]
  },
  {
    id: 'seed_lis_job_interview',
    title: 'Section 1: Junior Designer Interview',
    level: 'B1–B2',
    category: 'Career',
    duration: '4 min',
    description: 'Listen for how candidates explain strengths, handle deadlines, and ask thoughtful follow-up questions.',
    audio_url: '',
    transcript: `Interviewer: Thanks for coming in, Madina. Could you tell me about a recent project you are proud of?
Madina: Sure. Last semester I redesigned a local library website for mobile users. Many visitors struggled to search for books on their phones, so I simplified the navigation to three main tabs and improved text contrast.
Interviewer: How did you measure whether the redesign worked?
Madina: I tested the prototype with twelve students. Average search time dropped from almost two minutes to thirty-five seconds.
Interviewer: Impressive. Do you have any questions about our team?
Madina: Yes, how do designers and developers typically collaborate during a sprint here?
Interviewer: We hold a short review every Tuesday and pair up early so feedback happens before coding starts.`,
    questions: [
      { q: 'What problem did Madina fix on the library website?', options: ['Slow server speeds', 'Difficult mobile navigation', 'Missing payment gateway'], answer: 1 },
      { q: 'How fast did students find books after the redesign?', options: ['35 seconds', '1 minute', '2 minutes'], answer: 0 },
      { q: 'When does the team hold its short review?', options: ['Every Monday', 'Every Tuesday', 'Every Friday'], answer: 1 }
    ]
  },
  {
    id: 'seed_lis_sleep_lecture',
    title: 'Section 4: Sleep & Memory Consolidation',
    level: 'B2–C1',
    category: 'Academic',
    duration: '5 min',
    description: 'Track academic signpost phrases in a lecture explaining why sleep boosts exam retention.',
    audio_url: '',
    transcript: `Lecturer: Today we are examining the link between sleep and long-term memory. Firstly, it is a common myth that the brain simply switches off at night. In fact, during deep sleep, the brain actively replays patterns learned earlier in the day.
However, not all sleep stages perform the same role. Deep slow-wave sleep stabilizes factual information—such as vocabulary lists or historical dates. In contrast, REM sleep helps connect new ideas with older memories, which supports creative problem solving.
The key takeaway for students is clear: pulling an all-nighter may keep notes fresh for an hour, but getting seven to eight hours of rest dramatically outperforms late-night cramming over a full exam week.`,
    questions: [
      { q: 'Which sleep stage stabilizes factual information like vocabulary?', options: ['Light nap sleep', 'Deep slow-wave sleep', 'REM sleep'], answer: 1 },
      { q: 'What does REM sleep mainly support?', options: ['Muscle repair only', 'Creative problem solving', 'Forgetting old memories'], answer: 1 },
      { q: 'What does the lecturer recommend for exam week?', options: ['Late-night cramming', '7 to 8 hours of rest', 'Studying only in the morning'], answer: 1 }
    ]
  },
  {
    id: 'seed_lis_coffee_smalltalk',
    title: 'Everyday English: Coffee Shop Catch-Up',
    level: 'A2–B1',
    category: 'Everyday',
    duration: '2 min',
    description: 'Recognize natural contractions, friendly phrasing, and weekend plans in casual speech.',
    audio_url: '',
    transcript: `Sam: Hey, long time no see! What are you grabbing?
Dina: Just an iced latte. I have been working on my presentation all morning and really needed a break.
Sam: Same here. Are you free on Saturday? A few of us are heading to the new book market downtown.
Dina: That sounds great! What time are you meeting?
Sam: Around eleven, right outside the metro station. I will message you the exact spot tonight.`,
    questions: [
      { q: 'Why did Dina come to the coffee shop?', options: ['To meet a client', 'She needed a break from her presentation', 'To buy a book'], answer: 1 },
      { q: 'Where are Sam and his friends going on Saturday?', options: ['The cinema', 'The new book market', 'A park'], answer: 1 },
      { q: 'Where will they meet?', options: ['Outside the metro station', 'Inside the library', 'At the cafe'], answer: 0 }
    ]
  },
  {
    id: 'seed_lis_climate_cities',
    title: 'Section 3: Green Urban Architecture',
    level: 'B2',
    category: 'Science',
    duration: '4 min',
    description: 'Two students debate rooftop gardens, shaded streets, and cooling costs in growing cities.',
    audio_url: '',
    transcript: `Nora: For our seminar paper, should we focus on solar panels or green rooftops?
Tim: Rooftop gardens are more interesting because they reduce both heat inside buildings and rainwater runoff during storms.
Nora: True, though maintenance can be expensive unless the building uses drought-resistant plants.
Tim: Exactly. Cities that planted native grasses and added shaded bus stops lowered street temperatures by up to three degrees during peak summer afternoons.
Nora: Let us compare installation cost against five-year cooling savings. That will give our conclusion strong numbers.`,
    questions: [
      { q: 'What are two benefits of green rooftops mentioned by Tim?', options: ['Lower heat and reduced rainwater runoff', 'Free electricity and parking', 'Faster internet and quiet roads'], answer: 0 },
      { q: 'How can buildings lower rooftop garden maintenance costs?', options: ['Hiring more staff', 'Using drought-resistant plants', 'Watering twice a day'], answer: 1 },
      { q: 'How much did street temperatures drop in the example cities?', options: ['Up to 1 degree', 'Up to 3 degrees', 'Up to 10 degrees'], answer: 1 }
    ]
  },
  {
    id: 'seed_lis_library_card',
    title: 'Section 1: Renewing a Library Membership',
    level: 'A2',
    category: 'Everyday',
    duration: '2 min',
    description: 'Listen for membership numbers, renewal fees, and borrowing limits.',
    audio_url: '',
    transcript: `Librarian: Hello, how can I assist you today?
Member: Hi, my library card expired last week and I would like to renew it.
Librarian: Certainly. May I have your card number?
Member: It is L-4-8-2-9.
Librarian: Great, I have your account here. Renewal is free for students, and you can borrow up to six books for three weeks at a time.
Member: Can I renew them online if I need extra time?
Librarian: Yes, as long as nobody else has reserved the book.`,
    questions: [
      { q: 'How much does student renewal cost?', options: ['Free', '$5', '$10'], answer: 0 },
      { q: 'How many books can a member borrow at once?', options: ['Three', 'Six', 'Ten'], answer: 1 },
      { q: 'When can you renew a book online?', options: ['Only on Sundays', 'If nobody else reserved it', 'Never'], answer: 1 }
    ]
  },
  {
    id: 'seed_lis_tech_ethics',
    title: 'Section 4: Digital Minimalism & Focus',
    level: 'B2–C1',
    category: 'Technology',
    duration: '5 min',
    description: 'Follow a structured talk on notification design, attention span, and intentional phone habits.',
    audio_url: '',
    transcript: `Speaker: Most modern apps are engineered to keep users checking their screens repeatedly. Every red badge and buzz triggers a small spike of curiosity, pulling your attention away from meaningful work.
In contrast, digital minimalism asks a simple question before installing any tool: does this genuinely serve something I value deeply?
Research suggests that simply silencing non-human notifications—such as promo alerts and autoplay recommendations—recovers nearly an hour of focused mental energy each day. You do not need to quit technology; you only need to decide when and why you open it.`,
    questions: [
      { q: 'What is the core question of digital minimalism?', options: ['Is this app free?', 'Does this serve something I value deeply?', 'Do my friends use this app?'], answer: 1 },
      { q: 'Which notifications should be silenced first according to the talk?', options: ['Calls from family', 'Non-human alerts like promos and autoplay', 'Calendar alarms'], answer: 1 },
      { q: 'What does the speaker conclude?', options: ['Quit all technology', 'Use technology intentionally', 'Check email every ten minutes'], answer: 1 }
    ]
  }
];

export const SEED_SPEAKING = [
  {
    id: 'seed_spk_p1_hometown',
    part: 'Part 1',
    topic: 'Hometown',
    level: 'A2–B1',
    prompt: 'Describe your hometown and what makes it special for visitors.',
    bullets: ['Where it is located', 'What people usually visit there', 'How it has changed recently'],
    tip: 'Aim for 3–4 natural sentences per answer with one specific detail.'
  },
  {
    id: 'seed_spk_p1_routine',
    part: 'Part 1',
    topic: 'Daily Routine',
    level: 'B1',
    prompt: 'What part of your daily routine do you enjoy the most, and why?',
    bullets: ['Time of day', 'What you normally do', 'Why it helps your mood or focus'],
    tip: 'Use present simple for habits and add a short example.'
  },
  {
    id: 'seed_spk_p1_reading',
    part: 'Part 1',
    topic: 'Reading & Learning',
    level: 'B1–B2',
    prompt: 'Do you prefer reading printed books or digital articles? Why?',
    bullets: ['Your preference', 'One advantage over the other', 'When you choose each format'],
    tip: 'Balance your answer with phrases like "I tend to prefer..." or "It depends on..."'
  },
  {
    id: 'seed_spk_p2_article',
    part: 'Part 2',
    topic: 'A Memorable Article or Book',
    level: 'B2',
    prompt: 'Describe a book or article that changed the way you think.',
    bullets: ['What it was about', 'Where and when you read it', 'Why it mattered to you', 'How it influenced your habits'],
    tip: 'Speak steadily for 1.5 to 2 minutes. Move smoothly through each bullet point.'
  },
  {
    id: 'seed_spk_p2_skill',
    part: 'Part 2',
    topic: 'A Useful Skill You Learned',
    level: 'B1–B2',
    prompt: 'Describe a useful skill you learned recently outside of school.',
    bullets: ['What the skill is', 'How you learned it', 'What difficulties you faced', 'Why it is helpful today'],
    tip: 'Use past simple for the learning story and present perfect for your progress.'
  },
  {
    id: 'seed_spk_p2_place',
    part: 'Part 2',
    topic: 'A Quiet Place to Focus',
    level: 'B1–B2',
    prompt: 'Describe a quiet place where you like to study, read, or relax.',
    bullets: ['Where the place is', 'What it looks like', 'How often you go there', 'Why you enjoy spending time there'],
    tip: 'Add sensory adjectives (bright, calm, airy, cozy) to lift lexical resource.'
  },
  {
    id: 'seed_spk_p3_tech_lang',
    part: 'Part 3',
    topic: 'Technology & Language Learning',
    level: 'B2–C1',
    prompt: 'How has technology changed the way young people learn foreign languages?',
    bullets: ['Access to authentic media', 'Instant feedback vs deep practice', 'Risks of distraction'],
    tip: 'Structure your response: direct opinion → reason → short real-world example.'
  },
  {
    id: 'seed_spk_p3_focus',
    part: 'Part 3',
    topic: 'Attention & Modern Work',
    level: 'B2–C1',
    prompt: 'Why do many people find it harder to concentrate deeply today than in the past?',
    bullets: ['Role of notifications and short videos', 'Workplace multitasking', 'Possible solutions'],
    tip: 'Use contrast linkers such as "whereas", "while", and "on the other hand".'
  },
  {
    id: 'seed_spk_p3_education',
    part: 'Part 3',
    topic: 'Future of Education',
    level: 'B2–C1',
    prompt: 'Will self-directed online study eventually replace traditional classrooms?',
    bullets: ['Flexibility of online study', 'Value of mentors and peers', 'A balanced hybrid future'],
    tip: 'Avoid giving a one-word answer—explain both sides before stating your view.'
  }
];
