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
