import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Rubric from '../models/Rubric.js';
import Project from '../models/Project.js';
import Review from '../models/Review.js';

export async function seedDatabase() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return;
  }

  const [studentPass, viewerPass, adminPass] = await Promise.all([
    bcrypt.hash('student@123', 10),
    bcrypt.hash('veiwer@123', 10),
    bcrypt.hash('admin@123', 10),
  ]);

  const [studentOne, studentTwo, reviewerOne, reviewerTwo, adminUser] = await User.create([
    {
      name: 'Aarav Mehta',
      username: 'student',
      email: 'student@kletech.ac.in',
      passwordHash: studentPass,
      role: 'student',
      department: 'Computer Science & Engineering · KLE Dr. MSSCET',
      expertise: ['React', 'Accessibility', 'Edge AI'],
      avatarColor: '#2563eb',
    },
    {
      name: 'Priya Nair',
      username: 'priya',
      email: 'priya@kletech.ac.in',
      passwordHash: studentPass,
      role: 'student',
      department: 'Electronics & Communication · KLE Dr. MSSCET',
      expertise: ['Node.js', 'IoT', 'Open Hardware'],
      avatarColor: '#0d9488',
    },
    {
      name: 'Dr. Elena Vance',
      username: 'viewer',
      email: 'viewer@kletech.ac.in',
      passwordHash: viewerPass,
      role: 'reviewer',
      department: 'Software Engineering · KLE Technological University',
      expertise: ['Distributed Systems', 'EdTech', 'QA Automation'],
      avatarColor: '#7c3aed',
    },
    {
      name: 'Prof. Marcus Chen',
      username: 'marcus',
      email: 'marcus@kletech.ac.in',
      passwordHash: viewerPass,
      role: 'reviewer',
      department: 'Human-Centered Computing · KLE Technological University',
      expertise: ['Accessibility', 'SDG 4 Policy', 'UX Evaluation'],
      avatarColor: '#db2777',
    },
    {
      name: 'Dr. Kavita Rao',
      username: 'admin',
      email: 'admin@kletech.ac.in',
      passwordHash: adminPass,
      role: 'admin',
      department: 'Academic Innovation Cell · KLE Dr. M. S. Sheshgiri Campus',
      expertise: ['Curriculum Governance', 'Peer Assessment', 'SDG 4 & 9'],
      avatarColor: '#d97706',
    },
  ]);

  const defaultRubric = await Rubric.create({
    title: 'KLE SDG 4 & SDG 9 Engineering Capstone Rubric',
    description:
      'Standardized peer-review rubric evaluating educational/infrastructure impact, technical rigor, testing, and documentation.',
    isDefault: true,
    createdBy: adminUser._id,
    criteria: [
      {
        key: 'sdg_impact',
        label: 'SDG 4 / SDG 9 Alignment & Impact',
        description:
          'Clarity of problem statement and measurable contribution toward inclusive quality education or resilient innovation.',
        weight: 25,
        maxScore: 5,
      },
      {
        key: 'technical_architecture',
        label: 'Technical Architecture & Scalability',
        description:
          'Soundness of data models, API design, modularity, and appropriateness of chosen engineering stack.',
        weight: 30,
        maxScore: 5,
      },
      {
        key: 'usability_accessibility',
        label: 'Usability, UX & Inclusivity',
        description:
          'Intuitive workflow, responsive design, and accessible interaction patterns for diverse learners.',
        weight: 25,
        maxScore: 5,
      },
      {
        key: 'verification_docs',
        label: 'Testing, Verification & Documentation',
        description:
          'Presence of automated checks, reproducible setup instructions, and clear architectural artifacts.',
        weight: 20,
        maxScore: 5,
      },
    ],
  });

  const projects = await Project.create([
    {
      projectUuid: 'kle-2026-signbridge-001',
      title: 'SignBridge AI — Real-Time Lecture Sign Translator',
      tagline: 'Browser-based ASL captioning overlay for inclusive university classrooms.',
      abstract:
        'SignBridge AI captures classroom webcam feeds locally using WebRTC and lightweight landmark inference to generate live sign-language glosses and synced transcripts for deaf and hard-of-hearing students.',
      problemStatement:
        'STEM lectures frequently lack real-time sign interpretation, creating comprehension gaps for hearing-impaired learners.',
      sdgTags: ['SDG 4', 'SDG 9'],
      sdgImpactNote:
        'Directly advances SDG 4.5 (equal access to all levels of education) using low-latency browser infrastructure (SDG 9).',
      category: 'EdTech & Inclusive Learning',
      techStack: ['React', 'Node.js', 'MongoDB', 'WebRTC', 'TensorFlow.js'],
      teamMembers: ['Aarav Mehta', 'Sanya Kapoor'],
      repoUrl: 'https://github.com/kle-msscet/signbridge-ai',
      demoUrl: 'https://signbridge.kletech.ac.in',
      author: studentOne._id,
      rubric: defaultRubric._id,
      assignedReviewers: [reviewerOne._id, reviewerTwo._id],
      status: 'Approved',
      currentVersion: 2,
      averageScore: 93,
      reviewCount: 2,
      featured: true,
      revisions: [
        {
          version: 1,
          summary: 'Initial Capstone Submission',
          changesMade: 'Core landmark detector, Express transcript API, and MongoDB session storage.',
          repoUrl: 'https://github.com/kle-msscet/signbridge-ai',
          demoUrl: 'https://signbridge.kletech.ac.in',
          submittedBy: studentOne._id,
        },
        {
          version: 2,
          summary: 'Added Offline Caption Export & High-Contrast Mode',
          changesMade:
            'Addressed reviewer feedback by adding WCAG AAA contrast toggle and SRT/VTT lecture transcript download.',
          repoUrl: 'https://github.com/kle-msscet/signbridge-ai/tree/v2',
          demoUrl: 'https://signbridge.kletech.ac.in',
          submittedBy: studentOne._id,
        },
      ],
      timeline: [
        {
          action: 'Submitted',
          actorName: studentOne.name,
          actorRole: 'student',
          note: 'Submitted version 1 for SDG 4 & 9 peer evaluation.',
        },
        {
          action: 'Reviewer Assigned',
          actorName: adminUser.name,
          actorRole: 'admin',
          note: 'Assigned Dr. Elena Vance and Prof. Marcus Chen.',
        },
        {
          action: 'Approved',
          actorName: reviewerOne.name,
          actorRole: 'reviewer',
          note: 'Approved for public showcase after v2 accessibility enhancements.',
        },
      ],
    },
    {
      projectUuid: 'kle-2026-rurallab-002',
      title: 'RuralLab Mesh — Offline-First Virtual Science Kits',
      tagline: 'Peer-to-peer local hotspot sync for STEM simulations in low-connectivity schools.',
      abstract:
        'RuralLab Mesh packages interactive physics and chemistry labs into a local Node.js edge node so rural schools can run synchronized classroom experiments without continuous internet access.',
      problemStatement:
        'Over 40% of rural secondary schools lack reliable broadband or physical lab equipment.',
      sdgTags: ['SDG 4', 'SDG 9'],
      sdgImpactNote:
        'Bridges educational infrastructure gaps (SDG 9.c) while enabling hands-on STEM mastery (SDG 4.1).',
      category: 'Accessible Infrastructure',
      techStack: ['React', 'Node.js', 'MongoDB', 'Service Workers', 'WebSockets'],
      teamMembers: ['Priya Nair', 'Rohan Verma'],
      repoUrl: 'https://github.com/kle-msscet/rurallab-mesh',
      demoUrl: 'https://rurallab.kletech.ac.in',
      author: studentTwo._id,
      rubric: defaultRubric._id,
      assignedReviewers: [reviewerTwo._id],
      status: 'Approved',
      currentVersion: 1,
      averageScore: 89,
      reviewCount: 1,
      featured: true,
      revisions: [
        {
          version: 1,
          summary: 'Initial Capstone Submission',
          changesMade: 'Offline sync engine, 6 interactive STEM simulations, and teacher progress ledger.',
          repoUrl: 'https://github.com/kle-msscet/rurallab-mesh',
          demoUrl: 'https://rurallab.kletech.ac.in',
          submittedBy: studentTwo._id,
        },
      ],
      timeline: [
        {
          action: 'Submitted',
          actorName: studentTwo.name,
          actorRole: 'student',
          note: 'Initial submission uploaded.',
        },
        {
          action: 'Approved',
          actorName: reviewerTwo.name,
          actorRole: 'reviewer',
          note: 'Strong resilient architecture and measurable classroom utility.',
        },
      ],
    },
    {
      projectUuid: 'kle-2026-brailleforge-003',
      title: 'BrailleForge — Tactile STEM Diagram Generator',
      tagline: 'Converts SVG circuit and math graphs into embosser-ready tactile Braille layouts.',
      abstract:
        'BrailleForge parses mathematical plots and logic circuit schematics into simplified tactile geometry paired with Grade-2 Braille labels ready for 3D printing or embossing.',
      problemStatement:
        'Visually impaired engineering students lack fast, automated tooling to convert lecture diagrams into tactile formats.',
      sdgTags: ['SDG 4'],
      sdgImpactNote: 'Empowers visually impaired learners in STEM higher education (SDG 4.a).',
      category: 'Open Research & Labs',
      techStack: ['React', 'Node.js', 'MongoDB', 'SVG Parser', 'STL Exporter'],
      teamMembers: ['Aarav Mehta'],
      repoUrl: 'https://github.com/kle-msscet/braille-forge',
      demoUrl: 'https://brailleforge.kletech.ac.in',
      author: studentOne._id,
      rubric: defaultRubric._id,
      assignedReviewers: [reviewerOne._id],
      status: 'Under Review',
      currentVersion: 1,
      averageScore: null,
      reviewCount: 0,
      featured: false,
      revisions: [
        {
          version: 1,
          summary: 'Initial Submission',
          changesMade: 'SVG-to-Braille parser and interactive tactile preview canvas.',
          repoUrl: 'https://github.com/kle-msscet/braille-forge',
          demoUrl: 'https://brailleforge.kletech.ac.in',
          submittedBy: studentOne._id,
        },
      ],
      timeline: [
        {
          action: 'Submitted',
          actorName: studentOne.name,
          actorRole: 'student',
          note: 'Submitted for peer review.',
        },
        {
          action: 'Reviewer Assigned',
          actorName: adminUser.name,
          actorRole: 'admin',
          note: 'Assigned Dr. Elena Vance for technical rubric review.',
        },
      ],
    },
    {
      projectUuid: 'kle-2026-campusgrid-004',
      title: 'CampusGrid Telemetry — Smart Microgrid Learning Twin',
      tagline: 'Live campus solar telemetry dashboard integrated into undergraduate power-systems labs.',
      abstract:
        'Streams inverter metrics into a digital twin sandbox where students simulate load shedding, battery sizing, and renewable dispatch.',
      problemStatement:
        'Students rarely get hands-on experience with real telemetry when studying sustainable infrastructure.',
      sdgTags: ['SDG 9', 'SDG 4'],
      sdgImpactNote: 'Connects resilient campus infrastructure (SDG 9) with experiential engineering education (SDG 4).',
      category: 'Sustainable Campus Tech',
      techStack: ['React', 'Node.js', 'MongoDB', 'MQTT', 'Recharts'],
      teamMembers: ['Priya Nair'],
      repoUrl: 'https://github.com/kle-msscet/campusgrid-twin',
      demoUrl: 'https://campusgrid.kletech.ac.in',
      author: studentTwo._id,
      rubric: defaultRubric._id,
      assignedReviewers: [],
      status: 'Submitted',
      currentVersion: 1,
      averageScore: null,
      reviewCount: 0,
      featured: false,
      revisions: [
        {
          version: 1,
          summary: 'Initial Submission',
          changesMade: 'MQTT collector, MongoDB time-series schema, and simulation sandbox.',
          repoUrl: 'https://github.com/kle-msscet/campusgrid-twin',
          demoUrl: 'https://campusgrid.kletech.ac.in',
          submittedBy: studentTwo._id,
        },
      ],
      timeline: [
        {
          action: 'Submitted',
          actorName: studentTwo.name,
          actorRole: 'student',
          note: 'Awaiting admin reviewer assignment.',
        },
      ],
    },
  ]);

  await Review.create([
    {
      project: projects[0]._id,
      projectVersion: 2,
      reviewer: reviewerOne._id,
      rubric: defaultRubric._id,
      scores: [
        {
          criterionKey: 'sdg_impact',
          criterionLabel: 'SDG 4 / SDG 9 Alignment & Impact',
          weight: 25,
          maxScore: 5,
          score: 5,
          comment: 'Clear, measurable classroom accessibility outcome.',
        },
        {
          criterionKey: 'technical_architecture',
          criterionLabel: 'Technical Architecture & Scalability',
          weight: 30,
          maxScore: 5,
          score: 5,
          comment: 'Smart on-device inference avoids server video bottlenecks.',
        },
        {
          criterionKey: 'usability_accessibility',
          criterionLabel: 'Usability, UX & Inclusivity',
          weight: 25,
          maxScore: 5,
          score: 4,
          comment: 'WCAG AAA toggle in v2 resolved contrast concerns.',
        },
        {
          criterionKey: 'verification_docs',
          criterionLabel: 'Testing, Verification & Documentation',
          weight: 20,
          maxScore: 5,
          score: 5,
          comment: 'Well-documented latency benchmarks and test fixtures.',
        },
      ],
      weightedTotal: 95,
      overallFeedback:
        'Exemplary engineering project combining inclusive education with clean browser-first architecture.',
      strengths: 'Zero-upload privacy model, crisp caption sync, responsive revision turnaround.',
      actionableImprovements: 'Consider adding multi-language gloss dictionaries in future releases.',
      decision: 'Approve',
    },
    {
      project: projects[0]._id,
      projectVersion: 2,
      reviewer: reviewerTwo._id,
      rubric: defaultRubric._id,
      scores: [
        {
          criterionKey: 'sdg_impact',
          criterionLabel: 'SDG 4 / SDG 9 Alignment & Impact',
          weight: 25,
          maxScore: 5,
          score: 5,
          comment: 'Strong alignment with SDG 4 inclusive classrooms.',
        },
        {
          criterionKey: 'technical_architecture',
          criterionLabel: 'Technical Architecture & Scalability',
          weight: 30,
          maxScore: 5,
          score: 4,
          comment: 'Clean API layer and well-structured state sync.',
        },
        {
          criterionKey: 'usability_accessibility',
          criterionLabel: 'Usability, UX & Inclusivity',
          weight: 25,
          maxScore: 5,
          score: 5,
          comment: 'Keyboard shortcuts and transcript export are intuitive.',
        },
        {
          criterionKey: 'verification_docs',
          criterionLabel: 'Testing, Verification & Documentation',
          weight: 20,
          maxScore: 5,
          score: 4,
          comment: 'Good README and test coverage.',
        },
      ],
      weightedTotal: 91,
      overallFeedback: 'Ready for public showcase. Revision v2 addressed all accessibility criteria.',
      strengths: 'Accessible UI, low-latency pipeline.',
      actionableImprovements: 'Add automated E2E tests for SRT export edge cases.',
      decision: 'Approve',
    },
    {
      project: projects[1]._id,
      projectVersion: 1,
      reviewer: reviewerTwo._id,
      rubric: defaultRubric._id,
      scores: [
        {
          criterionKey: 'sdg_impact',
          criterionLabel: 'SDG 4 / SDG 9 Alignment & Impact',
          weight: 25,
          maxScore: 5,
          score: 5,
          comment: 'Addresses real rural connectivity barriers.',
        },
        {
          criterionKey: 'technical_architecture',
          criterionLabel: 'Technical Architecture & Scalability',
          weight: 30,
          maxScore: 5,
          score: 4,
          comment: 'Resilient offline-first sync protocol.',
        },
        {
          criterionKey: 'usability_accessibility',
          criterionLabel: 'Usability, UX & Inclusivity',
          weight: 25,
          maxScore: 5,
          score: 5,
          comment: 'Works smoothly on low-end tablets.',
        },
        {
          criterionKey: 'verification_docs',
          criterionLabel: 'Testing, Verification & Documentation',
          weight: 20,
          maxScore: 5,
          score: 4,
          comment: 'Clear deployment guide for Raspberry Pi edge nodes.',
        },
      ],
      weightedTotal: 89,
      overallFeedback: 'Strong infrastructure innovation for underserved STEM classrooms.',
      strengths: 'Lightweight edge runtime and clean teacher sync.',
      actionableImprovements: 'Include conflict resolution telemetry for multi-teacher sessions.',
      decision: 'Approve',
    },
  ]);
}
