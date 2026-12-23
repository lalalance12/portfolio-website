export const site = {
  name: "Xerxes Lance Laurenz A. Lompon",
  shortName: "Xerxes Lompon",
  initials: "XL",
  role: "Software Engineer",
  location: "Cagayan de Oro City, Philippines",
  email: "lompon.xerxeslancelaurenz@gmail.com",
  url: "https://www.xerxeslompon.com",
  resume: "/Xerxes_Lompon_SoftwareEngineer.pdf",
  socials: {
    github: "https://github.com/lalalance12",
    linkedin: "https://linkedin.com/in/xerxes-lompon",
  },
  availability: "Available for work",
  hero: {
    headline: ["Building useful", "software,", "end to end."],
    intro:
      "I build web products from the database to the deployment. Right now I work on YAHSHUA One Payroll, used by businesses in the Philippines.",
  },
  stats: [
    { value: 3, suffix: "+", label: "Years building production software" },
    { value: 7, label: "Teams and clients worked with" },
    { value: 50, prefix: "Top ", label: "Of about 1,550 entries, WCHL 2025 Global Finale" },
  ],
  about: {
    kicker:
      "Full-stack software engineer, from the first database table to the final deployment.",
    paragraphs: [
      "At The ABBA Initiative, I build features for YAHSHUA One Payroll and its host app, and I handle payroll deployments with Jenkins.",
      "Before that, I built a clinic system used by five kinds of staff, a publishing platform for a student newspaper, and parts of an online nutrition service.",
      "I work mostly in TypeScript and Python. I take a feature from planning through release, test it, and fix what comes up after.",
    ],
  },
} as const;
