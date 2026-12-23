export type ExperienceEntry = {
  period: string;
  role: string;
  org: string;
  /** Employment type and working setup */
  orgNote?: string;
  href?: string;
  current?: boolean;
  summary: string;
  highlights?: string[];
  stack: string[];
};

/** Newest first. */
export const experience: ExperienceEntry[] = [
  {
    period: "Apr 2026 — Present",
    role: "Software Engineer",
    org: "The ABBA Initiative",
    orgNote: "Full-time · Remote",
    href: "https://www.yahshua.one/payroll",
    current: true,
    summary:
      "I work on YAHSHUA One Payroll and its host app, which handles sign-in, companies, and billing.",
    highlights: [
      "Built geotagging and geofencing, so clock-ins can be checked against a work location",
      "Extended the approval engine for leave, overtime, holiday work, and daily logs",
      "Repaired the Resend email webhooks in both apps",
      "Handle payroll deployments with Jenkins",
      "Fix production bugs in both the current platform and the older payroll system",
    ],
    stack: ["Next.js", "TypeScript", "Django", "PostgreSQL", "Jenkins"],
  },
  {
    period: "Mar 2026 — Aug 2026",
    role: "Software Engineer",
    org: "The Healthy Project by Chef MD",
    orgNote: "Freelance · Remote",
    href: "https://www.chefmdrx.com/",
    summary:
      "I was part of the team that launched an online nutrition consultation platform for clients and registered nutritionist-dietitians.",
    highlights: [
      "Built the food diary that RNDs use to follow their clients' daily intake",
      "Helped integrate the payment system, from fee updates to subscription pauses",
      "Connected consultation bookings to Google Meet",
      "Built the RND application flow, from document upload to emailed invitation",
    ],
    stack: ["Next.js", "NestJS", "TypeScript", "PostgreSQL"],
  },
  {
    period: "Dec 2025 — Apr 2026",
    role: "Web Developer",
    org: "CyTech International",
    orgNote: "Full-time · Cagayan de Oro City",
    summary:
      "I refactored older modules of a payroll system for more than 1,000 employees into microservices, so the code is easier to maintain.",
    stack: ["Next.js"],
  },
  {
    period: "Aug 2024 — Apr 2026",
    role: "Software Engineer",
    org: "Freelance",
    orgNote: "Freelance · Hybrid",
    summary:
      "I built ChartLink, a clinic workflow system for five staff roles, and handled the full stack: the real-time database, sign-in, and file storage. I worked directly with the client through to the MVP.",
    stack: ["Next.js", "TypeScript", "Supabase", "Tailwind CSS"],
  },
  {
    period: "Sep 2024 — Jun 2025",
    role: "Software Engineer",
    org: "The Silahis Publication",
    orgNote: "Contract · Iligan City, hybrid",
    summary:
      "I led a Laravel and React publishing platform for the student publication of MSU-IIT, from the Figma designs to the AWS deployment.",
    stack: ["Laravel", "React", "AWS", "MySQL"],
  },
  {
    period: "Jun 2024 — Aug 2024",
    role: "Full-Stack Developer Intern",
    org: "Brite Studio Design and Automation",
    orgNote: "Internship · Remote",
    summary: "I worked on full-stack web development during a three-month internship.",
    stack: ["Tailwind CSS"],
  },
  {
    period: "Feb 2024 — Nov 2024",
    role: "Software Engineer Intern",
    org: "OneQuantum Philippines",
    orgNote: "Internship · Remote",
    summary:
      "I contributed to backend development and deployment for a quantum computing community.",
    stack: ["Node.js", "Express", "Vercel"],
  },
];
