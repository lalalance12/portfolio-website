export type Tool = {
  /** Also the key for its icon in components/techIcons.tsx */
  name: string;
  /** Small second line on the tile */
  detail?: string;
};

export type SkillGroup = {
  id: string;
  title: string;
  /** Order here is the order on the page */
  tools: Tool[];
};

export const skillGroups: SkillGroup[] = [
  {
    id: "app",
    title: "Full-Stack Development",
    tools: [
      { name: "TypeScript" },
      { name: "JavaScript" },
      { name: "C++" },
      { name: "React" },
      { name: "Next.js" },
      { name: "Vite" },
      { name: "Tailwind CSS" },
      { name: "Python" },
      { name: "Django" },
      { name: "Node.js" },
      { name: "NestJS" },
      { name: "Express" },
      { name: "PHP" },
      { name: "Laravel" },
    ],
  },
  {
    id: "data",
    title: "Data, Cloud & DevOps",
    tools: [
      { name: "PostgreSQL" },
      { name: "Neon" },
      { name: "Supabase" },
      { name: "MySQL" },
      { name: "MongoDB" },
      { name: "Prisma" },
      { name: "Redis" },
      { name: "Celery" },
      { name: "BullMQ" },
      { name: "Docker" },
      { name: "Jenkins" },
      { name: "AWS", detail: "EC2, S3, Route 53" },
      { name: "Vercel" },
      { name: "Railway" },
      { name: "Resend" },
      { name: "Playwright" },
      { name: "Vitest" },
      { name: "Jest" },
    ],
  },
  {
    id: "ai",
    title: "AI Tools & Models",
    tools: [
      { name: "Claude", detail: "Frontier model" },
      { name: "ChatGPT", detail: "Frontier model" },
      { name: "Gemini", detail: "Frontier model" },
      { name: "Grok", detail: "Frontier model" },
      { name: "Llama 3", detail: "Open model" },
      { name: "Codex", detail: "Coding agent" },
      { name: "Cursor", detail: "Code editor" },
      { name: "T3 Code", detail: "Agent app" },
      { name: "Grok Bot", detail: "Work agent" },
      { name: "Ollama", detail: "Local models" },
      { name: "LangChain" },
      { name: "AI SDK" },
      { name: "pgvector" },
      { name: "TensorFlow" },
      { name: "scikit-learn" },
    ],
  },
];
