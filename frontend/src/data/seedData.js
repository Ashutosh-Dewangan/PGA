import { daysAgoISO, getTodayISO } from '../utils/dateUtils';

export const MOOD_OPTIONS = [
  { id: 'calm', label: 'Calm', score: 80, color: '#C3C7F4', emoji: '🌿' },
  { id: 'focused', label: 'Focused', score: 88, color: '#C8A8E9', emoji: '✨' },
  { id: 'grateful', label: 'Grateful', score: 85, color: '#E3AADD', emoji: '🌸' },
  { id: 'neutral', label: 'Neutral', score: 60, color: '#F2DDDC', emoji: '☁️' },
  { id: 'tired', label: 'Tired', score: 42, color: '#F6BCBA', emoji: '🌙' },
  { id: 'stressed', label: 'Stressed', score: 30, color: '#E89997', emoji: '🌊' },
];

export const INITIAL_TASKS = [
  { id: 't1', text: 'Complete daily journal', done: false },
  { id: 't2', text: 'Practice mindfulness', done: false },
  { id: 't3', text: 'Read for 20 minutes', done: true },
];

export const GOAL_CATEGORIES = [
  'Academic',
  'Career',
  'Personal',
  'Fitness',
  'Mental Well-being',
  'Other',
];

export const INITIAL_GOALS = [
  {
    id: 'g1',
    title: 'Complete DSA & System Design revision plan',
    description: 'Solve 3 focused problems daily and review core architecture notes.',
    category: 'Career',
    priority: 'High',
    deadline: daysAgoISO(-14),
    progress: 65,
    completed: false,
    createdAt: daysAgoISO(10),
  },
  {
    id: 'g2',
    title: 'Consistent 15-minute evening reflection habit',
    description: 'Write gratitude + daily check-in in My Space before sleep.',
    category: 'Mental Well-being',
    priority: 'Medium',
    deadline: daysAgoISO(-7),
    progress: 80,
    completed: false,
    createdAt: daysAgoISO(12),
  },
  {
    id: 'g3',
    title: 'Morning 30-minute brisk walk or yoga',
    description: 'Stay active at least 5 mornings a week without screen time.',
    category: 'Fitness',
    priority: 'Medium',
    deadline: daysAgoISO(-20),
    progress: 100,
    completed: true,
    createdAt: daysAgoISO(21),
  },
  {
    id: 'g4',
    title: 'Finish semester research paper draft',
    description: 'Finalize literature summary and proofread citations.',
    category: 'Academic',
    priority: 'High',
    deadline: daysAgoISO(-5),
    progress: 45,
    completed: false,
    createdAt: daysAgoISO(8),
  },
];

export const INITIAL_MOODS = [
  { id: 'm1', date: daysAgoISO(6), mood: 'Neutral', score: 58, note: 'Quiet start to the week, easing into tasks.' },
  { id: 'm2', date: daysAgoISO(5), mood: 'Focused', score: 78, note: 'Finished two deep work blocks cleanly.' },
  { id: 'm3', date: daysAgoISO(4), mood: 'Tired', score: 45, note: 'Slept late; took a short afternoon break.' },
  { id: 'm4', date: daysAgoISO(3), mood: 'Calm', score: 80, note: 'Morning walk helped clear my head.' },
  { id: 'm5', date: daysAgoISO(2), mood: 'Grateful', score: 85, note: 'Good catch-up call with family.' },
  { id: 'm6', date: daysAgoISO(1), mood: 'Focused', score: 84, note: 'Steady energy through most of the day.' },
  { id: 'm7', date: getTodayISO(), mood: 'Calm', score: 76, note: 'Checking in for today.' },
];

export const INITIAL_JOURNAL = [
  {
    id: 'j1',
    title: 'Slowing down mid-week',
    content:
      'Noticed that rushing between tasks makes everything feel twice as urgent as it really is. When I spent 10 minutes writing out only my top two priorities, the rest of the day felt much lighter.',
    mood: 'Calm',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'j2',
    title: 'Handling expectations with patience',
    content:
      'Had a long conversation about career timelines today. Reminded myself that steady weekly progress matters more than comparing milestones with everyone else.',
    mood: 'Grateful',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export const INITIAL_NOTES = [
  {
    id: 'n1',
    title: 'Weekly Focus Blueprint',
    content:
      '• Keep mornings screen-light for the first 25 minutes\n• Tackle hardest study/work block before 1 PM\n• Close the day with 3 wins in Daily Reflection',
    category: 'Productivity',
    pinned: true,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'n2',
    title: 'Books & Talks to Explore',
    content:
      '1. Deep Work notes on distraction-free scheduling\n2. Nonviolent Communication — observation vs. evaluation\n3. Practical mindfulness for busy schedules',
    category: 'Learning',
    pinned: false,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export const INITIAL_REFLECTIONS = [
  {
    id: 'r1',
    date: daysAgoISO(1),
    gratitude: 'Warm chai in the evening and a supportive friend checking in.',
    wentWell: 'Stayed consistent with my 25-minute focus sprint without checking notifications.',
    couldImprove: 'Take a 5-minute stretch break instead of scrolling between study sessions.',
    feelingToday: 'Grounded, hopeful, and ready for steady progress.',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export const INITIAL_CONVERSATIONS = [
  {
    id: 'conv-default',
    title: 'Morning Check-in & Clarity',
    mode: 'guidance',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
    messages: [
      {
        id: 'msg-1',
        sender: 'ai',
        text: "Hey! What's on your mind today? Choose a mode above or tell me what you'd like clarity on.",
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        isMock: true,
      },
    ],
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Daily Reflection Reminder',
    description: 'Take 3 minutes in My Space to note what went well today.',
    time: 'Today, 9:00 AM',
    read: false,
    route: '/space',
  },
  {
    id: 'notif-2',
    title: 'Goal Milestone Approaching',
    description: 'Your Academic goal "Finish semester research paper draft" is due in 5 days.',
    time: 'Yesterday',
    read: false,
    route: '/goals',
  },
  {
    id: 'notif-3',
    title: 'Take a Mindful Pause',
    description: 'Try a 2-minute box breathing session between deep work blocks.',
    time: '2 days ago',
    read: true,
    route: '/break',
  },
];

export const LEARNING_CATEGORIES = [
  'Emotional Well-being',
  'Productivity',
  'Self-awareness',
  'Communication',
  'Personal Development',
  'Academic Growth',
];

export const LEARNING_ARTICLES = [
  {
    id: 'art-1',
    title: 'The 5-Minute Rule for Overcoming Task Friction',
    category: 'Productivity',
    readingTime: '4 min read',
    tags: ['Focus', 'Procrastination', 'Habits'],
    summary:
      'Why starting feels harder than continuing, and how shrinking the entry barrier restores momentum without forcing motivation.',
    content: [
      'When a task feels large or ambiguous, your brain treats it as uncomfortable effort and nudges you toward quick distractions. Waiting to "feel motivated" rarely works because motivation usually follows action, not the other way around.',
      'The 5-Minute Rule is simple: commit to working on just the opening step for five minutes with full permission to stop afterward. Open the document, write three rough bullet points, or solve one warm-up question.',
      'Once you cross the initial friction threshold, ambiguity drops and momentum naturally takes over. Pair this with a single 25-minute Focus Timer block and keep your phone in another room.',
    ],
    takeaways: [
      'Shrink the first step until it feels almost effortless.',
      'Separate drafting from editing so perfectionism does not stall you.',
      'End each session by writing the exact next step for tomorrow.',
    ],
  },
  {
    id: 'art-2',
    title: 'Naming Emotions Without Judging Them',
    category: 'Emotional Well-being',
    readingTime: '5 min read',
    tags: ['Emotional Clarity', 'Mindfulness', 'Journaling'],
    summary:
      'Putting specific words to what you feel helps create helpful distance between an emotion and your next choice.',
    content: [
      'Often we bundle very different experiences under vague labels like "stressed" or "bad day." Yet feeling overwhelmed by a deadline is different from feeling physically exhausted or lonely — and each calls for a different response.',
      'Taking 60 seconds to name what is present ("I notice tightness in my shoulders and worry about tomorrow’s presentation") shifts you from reacting automatically to observing clearly.',
      'In My Space, try pairing a brief mood check-in with one practical sentence: "Right now, what would support me most in the next hour?"',
    ],
    takeaways: [
      'Replace broad labels with specific, gentle descriptions.',
      'Treat emotions as useful signals rather than permanent verdicts.',
      'Follow awareness with one small, supportive action.',
    ],
  },
  {
    id: 'art-3',
    title: 'Setting Kind, Clear Boundaries at Home and Work',
    category: 'Communication',
    readingTime: '6 min read',
    tags: ['Relationships', 'Boundaries', 'Assertiveness'],
    summary:
      'How to communicate your limits respectfully in close-knit Indian family, campus, and workplace environments.',
    content: [
      'In close-knit communities and fast-paced workplaces, saying "no" can feel uncomfortable or disrespectful. Yet silently overcommitting often leads to quiet resentment and burnout.',
      'A helpful framework is Appreciation + Clear Limit + Offer of Alternative: "I really appreciate you thinking of me for this. I have a tight deadline until Thursday evening, so I cannot take it on today, but I can review it on Friday morning."',
      'Boundaries are most effective when delivered calmly, early, and without over-apologizing.',
    ],
    takeaways: [
      'Acknowledge the relationship before stating your time or energy limit.',
      'Offer a realistic alternative when appropriate, instead of a vague "maybe."',
      'Keep explanations concise and respectful.',
    ],
  },
  {
    id: 'art-4',
    title: 'Active Recall & Spaced Review for High-Retention Study',
    category: 'Academic Growth',
    readingTime: '5 min read',
    tags: ['Exams', 'Memory', 'Study Skills'],
    summary:
      'Swap passive re-reading for active self-testing so revision time produces deeper, calmer confidence.',
    content: [
      'Re-reading highlighted textbooks feels productive because the material looks familiar, yet familiarity during reading does not always translate into recall during exams or interviews.',
      'After studying a topic for 20 minutes, close the book and write down everything you remember on a blank sheet, or explain the concept aloud in plain language. Check what you missed and revisit only those gaps.',
      'Spacing brief 15-minute reviews across Day 1, Day 3, and Day 7 helps keep information accessible without last-minute all-nighters.',
    ],
    takeaways: [
      'Test yourself before you feel "ready" — retrieval strengthens recall.',
      'Use short 25/5 focus intervals to prevent mental fatigue.',
      'Keep a small "mistake & insight" note for recurring weak spots.',
    ],
  },
  {
    id: 'art-5',
    title: 'Weekly Energy Audits: What Fuels vs. Drains You',
    category: 'Self-awareness',
    readingTime: '4 min read',
    tags: ['Reflection', 'Energy', 'Balance'],
    summary:
      'Time management only works when paired with energy awareness. Learn a 10-minute Sunday check-in routine.',
    content: [
      'Two hours spent on energizing, meaningful work leaves you feeling very different from two hours of fragmented multitasking. Looking only at your calendar misses half the picture.',
      'Once a week, review your calendar and ask two questions: Which three activities left me calmer or prouder afterward? Which recurring habits quietly drained my focus?',
      'Over a few weeks, patterns emerge — helping you schedule demanding work during your natural peak hours and protect recovery windows.',
    ],
    takeaways: [
      'Notice which habits give energy back vs. which deplete it.',
      'Protect at least one unscheduled recovery block every few days.',
      'Use My Progress trends as gentle curiosity, never harsh self-criticism.',
    ],
  },
  {
    id: 'art-6',
    title: 'Designing Goals You Can Sustain on Low-Energy Days',
    category: 'Personal Development',
    readingTime: '5 min read',
    tags: ['Goals', 'Consistency', 'Mindset'],
    summary:
      'Why flexible "floor and ceiling" targets prevent the all-or-nothing trap when life gets busy.',
    content: [
      'Many goals fail not because the goal was wrong, but because it was designed only for your highest-energy days. Missing one day then triggers the "I already broke my streak" drop-off.',
      'For every goal in My Goals, define both a Ceiling (e.g., 45 minutes of coding or workout on good days) and a Floor (e.g., 10 minutes of review or a 10-minute walk on hectic days).',
      'Honoring the floor keeps your identity and rhythm intact through exams, travel, and busy family weeks.',
    ],
    takeaways: [
      'Pair every ambitious goal with a realistic minimum floor.',
      'Measure consistency across weeks rather than perfection on a single day.',
      'Review and adjust deadlines without guilt as priorities evolve.',
    ],
  },
];

export const INDIAN_SUPPORT_RESOURCES = {
  emergency: [
    {
      id: 'sup-112',
      name: 'National Emergency Number (India)',
      number: '112',
      availability: '24/7 — Immediate Emergency Response',
      languages: 'Pan-India multi-language emergency dispatch',
      type: 'Emergency',
      description:
        'Unified Government of India emergency helpline for immediate life-safety, medical, or acute crisis situations requiring urgent local assistance.',
      website: 'https://112.gov.in/',
    },
    {
      id: 'sup-telemanas',
      name: 'Tele-MANAS (Ministry of Health & Family Welfare)',
      number: '14416 / 1-800-891-4416',
      availability: '24/7 — Free & Confidential',
      languages: 'English & 20 Indian regional languages',
      type: '24/7 Mental Health Crisis & Support',
      description:
        'Government of India national tele-mental health service offering free, confidential counselling and escalation to district mental health professionals.',
      website: 'https://telemanas.mohfw.gov.in/',
    },
  ],
  counselling: [
    {
      id: 'sup-kiran',
      name: 'KIRAN Mental Health Helpline (Govt. of India)',
      number: '1800-599-0019',
      availability: '24/7 Toll-Free',
      languages: '13 Indian languages',
      type: 'Non-Emergency & Psychological Support',
      description:
        'Ministry of Social Justice and Empowerment helpline offering early screening, first-aid counselling, and guidance for anxiety, stress, and emotional distress.',
    },
    {
      id: 'sup-icall',
      name: 'iCall Psychosocial Helpline (TISS Mumbai)',
      number: '022-25521111',
      availability: 'Mon – Sat, 10:00 AM – 8:00 PM IST',
      languages: 'English, Hindi, Marathi & regional languages',
      type: 'Counselling Support',
      description:
        'Free, confidential telephone and email psychosocial counselling run by trained professionals at Tata Institute of Social Sciences (TISS).',
      website: 'https://icallhelpline.org/',
    },
    {
      id: 'sup-vandrevala',
      name: 'Vandrevala Foundation Helpline',
      number: '+91 9999 666 555',
      availability: '24/7 — Call & WhatsApp',
      languages: 'English, Hindi & multiple regional languages',
      type: 'Crisis & Emotional Counselling',
      description:
        'Free, confidential counselling and emotional crisis intervention accessible via phone call and WhatsApp across India.',
      website: 'https://www.vandrevalafoundation.com/',
    },
    {
      id: 'sup-aasra',
      name: 'AASRA',
      number: '+91 9820466726',
      availability: '24/7 — Confidential Support',
      languages: 'English & Hindi',
      type: 'Crisis Intervention',
      description:
        'Voluntary, confidential emotional support and crisis helpline for individuals experiencing severe distress.',
      website: 'http://www.aasra.info/',
    },
  ],
};
