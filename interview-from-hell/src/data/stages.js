export const CHAPTERS = [
  {
    id: 1,
    slug: 'arrival',
    code: 'CHAPTER I',
    title: 'The Arrival',
    location: 'Corporate Reception',
    durationEst: '2–3 min',
    briefing:
      'Enter Vantage Global Holdings, approach the marble reception desk, verify your identity with the receptionist, collect your visitor pass, and proceed to the waiting lounge.',
    objectives: [
      'Walk through the glass lobby doors into Reception.',
      'Approach the reception counter and check in with your photo ID.',
      'Collect your issued visitor badge before heading to the lounge.',
    ],
    controlsHint: 'WASD Move · RMB Look · LMB Interact · C Camera · ESC Pause',
    spawn: [0, 0, 17.6],
    spawnYaw: 0,
    cameraDefault: 'third',
  },
  {
    id: 2,
    slug: 'waiting',
    code: 'CHAPTER II',
    title: 'The Waiting Room',
    location: 'Executive Lounge',
    durationEst: '2 min',
    briefing:
      'Another candidate is inside. Use the minutes before your name is called wisely — reviewing your project notes improves your poise during the Pressure Test, while scrolling your phone spikes nervousness.',
    objectives: [
      'Observe the waiting lounge and listen for announcements.',
      'Choose how to spend your wait (Notes, Phone, or Breathing).',
      'Proceed into Boardroom 403 when called.',
    ],
    controlsHint: 'Click lounge choices · Review notes carefully · ESC Pause',
    spawn: [-1.8, 0, 14.3],
    spawnYaw: -0.9,
    cameraDefault: 'third',
  },
  {
    id: 3,
    slug: 'interview',
    code: 'CHAPTER III',
    title: 'The Interview',
    location: 'Boardroom 403',
    durationEst: '5 min',
    briefing:
      'Meet Mr. Sharma (Senior VP), Ms. Meera (HR Director), and Mr. Daniel (Engineering Lead). Your answers are remembered and shape follow-up questions across Introduction, Resume, Technical, Behavioral, Weaknesses, and Salary.',
    objectives: [
      'Maintain natural eye contact with the speaking interviewer.',
      'Answer all 6 interview rounds thoughtfully — avoid contradictions.',
      'Balance honesty, composure, and technical precision.',
    ],
    controlsHint: '1–3 or Click Reply · Move mouse to hold natural gaze · ESC Pause',
    spawn: [0, 0, 1.38],
    spawnYaw: 0,
    cameraDefault: 'third',
  },
  {
    id: 4,
    slug: 'pressure',
    code: 'CHAPTER IV',
    title: 'The Pressure Test',
    location: 'Boardroom 403',
    durationEst: '3 min',
    briefing:
      'The tone shifts. Expect interruptions, a surprise probe into a project detail, conflicting direction from Sharma and Meera, a practical outage triage decision, and an uncomfortable silence test.',
    objectives: [
      'Stay composed when interrupted or challenged directly.',
      'Navigate conflicting stakeholder requests diplomatically.',
      'Hold steady composure during the uncomfortable silence.',
    ],
    controlsHint: '1–3 or Click · Hold steady when prompted · ESC Pause',
    spawn: [0, 0, 1.38],
    spawnYaw: 0,
    cameraDefault: 'third',
  },
  {
    id: 5,
    slug: 'exit',
    code: 'CHAPTER V',
    title: 'The Final Impression',
    location: 'Boardroom → Reception',
    durationEst: '2 min',
    briefing:
      'The interview ends, yet evaluation continues until you leave the building. Exchange a composed final handshake, collect your portfolio, push your chair back, stand cleanly, exit Room 403, and return your visitor badge at Reception.',
    objectives: [
      'Complete closing remarks and final handshake cleanly.',
      'Push your chair back and stand up gracefully.',
      'Walk back to Reception and return your visitor badge.',
    ],
    controlsHint: 'WASD Move · SPACE Stand/Push Chair · LMB Interact · ESC Pause',
    spawn: [0, 0, 1.38],
    spawnYaw: 0,
    cameraDefault: 'third',
  },
];

// Backward-compatible alias used by older test/store helpers if referenced
export const STAGES = CHAPTERS;
