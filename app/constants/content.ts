export const PALETTE = {
  night: "#111111",
  ocean: "#0b4a70",
  quiet: "#111214",
  cream: "#ece6d8",
  soft: "#c0bcb2",
  red: "#c8321f",
  brass: "#c99a4a",
  dawn: "#f0dfa4",
  fogBlue: "#9db3c3",
} as const;

export const SITE = {
  name: "Ekshvak Malladi",
  title: "Ekshvak Malladi — Full-Stack & AI Automation Developer",
  description:
    "Portfolio of Ekshvak Malladi, a final-year CSE (AI & ML) student and full-stack & AI automation developer building voice agents, web apps, and smart workflows.",
  email: "ekshvakmcsm@gmail.com",
  location: "Vijayawada, India",
  heroHeadline: "I Build Software That Picks Up.",
  heroSubline: "I'm Ekshvak Sai Malladi, Full-Stack & AI Automation Developer",
  sideProjectsTagline: "If it repeats, I automate it.",
  quote: "Chance favours only the prepared mind",
  quoteAuthor: "Louis Pasteur",
} as const;

export const TUNNEL_WALLS: readonly string[] = [
  "FULL STACK. AI AUTOMATION. CURIOUS.",
  "VOICE AGENTS. REST APIS. BUILDER.",
  "PYTHON. REACT. NODE. AGENTIC.",
  "OPEN SOURCE. PROBLEM SOLVER.",
];

export const CALL_DEMO_SCRIPT = [
  { speaker: "Agent", text: "Hello, thank you for calling. How can I help you today?" },
  { speaker: "Caller", text: "I'd like to book a visit." },
  { speaker: "Agent", text: "Of course. May I have your name and a good time to call back?" },
  { speaker: "Agent", text: "Thank you. I've noted that, and we'll follow up with you." },
] as const;

export interface TimelineStop {
  id: string;
  year: string;
  title: string;
  subtitle: string;
  side: "left" | "right";
  timeOfDay: "dawn" | "day" | "golden" | "night";
}

export const TIMELINE_STOPS: readonly TimelineStop[] = [
  {
    id: "school",
    year: "2020 - 2021",
    title: "Sri Chaitanya School",
    subtitle: "Secondary School (BSEAP), 99.3%",
    side: "right",
    timeOfDay: "dawn",
  },
  {
    id: "college",
    year: "2021 - 2023",
    title: "Sri Chaitanya College",
    subtitle: "Higher Secondary (BIEAP), 89.2%",
    side: "left",
    timeOfDay: "dawn",
  },
  {
    id: "nri",
    year: "2023",
    title: "NRI Institute of Technology",
    subtitle: "B.Tech CSE (AI & ML), CGPA 8.77",
    side: "right",
    timeOfDay: "day",
  },
  {
    id: "siteguru",
    year: "2025",
    title: "SiteGuru",
    subtitle: "Full Stack Developer Intern, Jan to May",
    side: "left",
    timeOfDay: "day",
  },
  {
    id: "pradeep-ent",
    year: "2026",
    title: "Pradeep ENT",
    subtitle: "Freelance AI Automation Developer",
    side: "right",
    timeOfDay: "golden",
  },
  {
    id: "sap",
    year: "2026",
    title: "SAP Certified",
    subtitle: "Back-End Developer, ABAP Cloud",
    side: "left",
    timeOfDay: "golden",
  },
  {
    id: "grad",
    year: "2027",
    title: "NRI Institute of Technology",
    subtitle: "B.Tech graduation",
    side: "right",
    timeOfDay: "night",
  },
  {
    id: "next",
    year: "Next",
    title: "?",
    subtitle: "Open to software development & AI roles",
    side: "left",
    timeOfDay: "night",
  },
];

export interface ProjectCard {
  id: string;
  title: string;
  tag: string;
  description: string;
  label?: string;
  buttonText?: string;
  href?: string;
}

export const PROJECTS: readonly ProjectCard[] = [
  {
    id: "ai-voice-agent",
    title: "AI Voice Agent",
    tag: "JUN 2026",
    description:
      "An AI voice agent built in n8n that handles inbound hospital calls end to end for Pradeep ENT, Vijayawada: call routing, information collection and follow-ups.",
    label: "CLIENT WORK",
  },
  {
    id: "balsuraksha-ai",
    title: "BalSuraksha AI",
    tag: "JAN - FEB 2026",
    description:
      "A bilingual child-health screening prototype (ages 0 to 6), made for a college event. Dashboards for parents, workers and supervisors, with growth tracking, vaccine tracking and a hospital locator. Uses MobileNetV2 and a Groq LLM to flag possible risks from images.",
    buttonText: "GITHUB",
    href: "https://github.com/MESSK29/BalSuraksha-A-Smart-Safety-Sheilld-for-Every-Infant",
  },
  {
    id: "snap-attendance",
    title: "SnapAttendance",
    tag: "JUN - JUL 2025",
    description:
      "Face-recognition attendance with automatic Excel reports, built with Python, DeepFace, OpenCV and Flask. Improved model accuracy by 40% and cut manual effort by 60%.",
    buttonText: "GITHUB",
    href: "https://github.com/MESSK29/Image-Based-AI-automated-attendance-tracker",
  },
  {
    id: "siteguru-websites",
    title: "SiteGuru Websites",
    tag: "JAN - MAY 2025",
    description:
      "3+ full-stack websites built and deployed with React, Node.js and MongoDB during an internship. API response time cut by 25% through query optimisation and caching.",
    label: "INTERNSHIP",
  },
];

export interface SkillGroup {
  id: string;
  title: string;
  tag: string;
  items: readonly string[];
}

export const SKILLS: readonly SkillGroup[] = [
  {
    id: "languages",
    title: "Languages",
    tag: "CORE",
    items: ["Python", "JavaScript", "Java", "C"],
  },
  {
    id: "ai-automation",
    title: "AI & Automation",
    tag: "FOCUS",
    items: ["n8n", "Generative AI", "Agentic AI", "LLM Workflows"],
  },
  {
    id: "web-backend",
    title: "Web & Backend",
    tag: "STACK",
    items: ["HTML", "CSS", "React.js", "Node.js", "Express.js", "Flask", "REST APIs"],
  },
  {
    id: "data-cloud",
    title: "Data & Cloud",
    tag: "INFRA",
    items: ["MySQL", "MongoDB", "AWS"],
  },
  {
    id: "tools",
    title: "Tools",
    tag: "WORKFLOW",
    items: ["Git", "GitHub", "Postman"],
  },
];

export interface CertificateItem {
  id: string;
  title: string;
  tag: string;
  description: string;
  buttonText: string;
  href: string;
}

export const CERTIFICATES: readonly CertificateItem[] = [
  {
    id: "sap-abap-cloud",
    title: "SAP ABAP Cloud",
    tag: "SEP 2026",
    description: "SAP Certified, Back-End Developer, ABAP Cloud. Valid Sep 2026 to Sep 2027.",
    buttonText: "VIEW",
    href: "https://www.credly.com/badges/824fbe3c-ae63-4b14-9f08-d1aedafc1252",
  },
  {
    id: "oracle-genai",
    title: "Oracle Generative AI",
    tag: "ORACLE",
    description: "Oracle Certified Generative AI Professional.",
    buttonText: "VIEW",
    href: "https://drive.google.com/file/d/10O-FqO7gXHGBk6IB3MZbYDgmPTA0WQHJ/view",
  },
  {
    id: "ibm-ai-fundamentals",
    title: "AI Fundamentals",
    tag: "IBM",
    description: "Artificial Intelligence Fundamentals, IBM SkillsBuild.",
    buttonText: "VIEW",
    href: "https://drive.google.com/file/d/1_VDD9K8GcEz2NSvVlxsqwdAOfntJigqc/view",
  },
  {
    id: "oracle-autonomous-db",
    title: "Autonomous Database",
    tag: "ORACLE",
    description: "Autonomous Database Cloud Professional.",
    buttonText: "VIEW",
    href: "https://drive.google.com/file/d/1WBbSYrnRejm3pBcMyeV-TrBa90dbwilr/view",
  },
];

export interface SocialLink {
  label: string;
  hoverLabel: string;
  href: string;
  external: boolean;
}

export const SOCIAL_LINKS: readonly SocialLink[] = [
  {
    label: "LinkedIn",
    hoverLabel: "Connect with me",
    href: "https://www.linkedin.com/in/ekshvaksaim/",
    external: true,
  },
  {
    label: "GitHub",
    hoverLabel: "See my code",
    href: "https://github.com/MESSK29",
    external: true,
  },
  {
    label: "LeetCode",
    hoverLabel: "Watch me solve",
    href: "https://leetcode.com/u/ekshvaksaim/",
    external: true,
  },
  {
    label: "G-Mail",
    hoverLabel: "Send me a mail",
    href: "mailto:ekshvakmcsm@gmail.com",
    external: false,
  },
  {
    label: "Resume",
    hoverLabel: "Download",
    href: "https://drive.google.com/file/d/1msq_uysE64tA_QPOzP7vrIrmDU11s-Yx/view?usp=drive_link",
    external: true,
  },
];

export const QUIET_VIEW = {
  heroTitle: "i build software that picks up.",
  heroSignature: "ekshvak, full-stack & ai automation",
  road: [
    { year: "next", title: "?", note: "open to software development & ai roles." },
    { year: "2026", title: "sap certified", note: "back-end developer, abap cloud." },
    { year: "2026", title: "pradeep ent", note: "freelance. an ai voice agent that answers hospital calls." },
    { year: "2025", title: "siteguru", note: "full stack intern. 3+ sites shipped, 25% faster apis." },
    {
      year: "2023",
      title: "nri institute of technology",
      note: "b.tech, cse (ai & ml). cgpa 8.77, graduating 2027.",
    },
    { year: "2021 - 2023", title: "sri chaitanya college", note: "higher secondary, 89.2%." },
  ],
  bioParagraphs: [
    "hi, you found the quiet version.",
    "i'm ekshvak, a final-year computer science (ai & ml) student at nri institute of technology, class of 2027. i live in vijayawada, india.",
    "i like building things that take repeated work off people's hands: a phone that answers itself, an attendance sheet that fills itself in.",
  ],
  lately: [
    "— in june, i built an ai voice agent in n8n that handles calls for a hospital in vijayawada.",
    "— in september, i became sap certified in abap cloud.",
  ],
  bioClosing:
    "i'm open to entry-level software development and ai roles. the fastest way to reach me is a short email.",
  marginNotes: [
    "it answers the phone, so the staff don't have to",
    "yes, it does the follow-ups too",
  ],
  works: [
    {
      title: "ai voice agent",
      line: "answers, routes and follows up on hospital calls.",
      label: "client work",
    },
    {
      title: "balsuraksha ai",
      line: "early health screening for children, in two languages.",
      linkText: "github ↗",
      href: "https://github.com/MESSK29/BalSuraksha-A-Smart-Safety-Sheilld-for-Every-Infant",
    },
    {
      title: "snapattendance",
      line: "takes attendance from a photo and writes the excel sheet.",
      linkText: "github ↗",
      href: "https://github.com/MESSK29/Image-Based-AI-automated-attendance-tracker",
    },
    {
      title: "siteguru websites",
      line: "3+ full-stack sites, built and deployed.",
      label: "internship",
    },
  ],
  worksNote: "this one picks up the phone",
  extras: [
    "open-source contributor: python and javascript projects on github",
    "competitive programmer: leetcode and codechef",
  ],
  mediaFeature: {
    text: "featured on etv yuva, interviewed about software for colleges",
    linkText: "watch ↗",
    href: "https://drive.google.com/file/d/1F2dpEMHG5PJr_lGwrmOYxzg_HZ70zQ64/view",
  },
  closingNote: "still picking up the phone",
} as const;
