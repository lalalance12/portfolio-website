import type { IconType } from "react-icons";
import {
  SiTypescript,
  SiJavascript,
  SiPython,
  SiPhp,
  SiCplusplus,
  SiReact,
  SiNextdotjs,
  SiVite,
  SiTailwindcss,
  SiNestjs,
  SiLaravel,
  SiDjango,
  SiNodedotjs,
  SiExpress,
  SiPrisma,
  SiSupabase,
  SiPostgresql,
  SiMysql,
  SiMongodb,
  SiRedis,
  SiTensorflow,
  SiScikitlearn,
  SiLangchain,
  SiDocker,
  SiRailway,
  SiVercel,
  SiVitest,
  SiJest,
  SiResend,
  SiJenkins,
  SiMeta,
  SiOllama,
  SiCelery,
  SiNeon,
  SiClaude,
} from "react-icons/si";
import {
  RiCursorAiFill,
  RiGeminiFill,
  RiGrokAiFill,
  RiOpenaiFill,
} from "react-icons/ri";
import { FaAws } from "react-icons/fa6";

// color omitted → icon inherits currentColor (for near-black brand marks
// that would vanish on the dark theme)
export type TechIcon = {
  Icon: IconType;
  /** Brand color, deepened where the original is too pale on white */
  color?: string;
  /** Used on the dark theme when `color` is too dark on near-black */
  darkColor?: string;
};

// Tools without an icon in react-icons/si get their initials in a tile that
// matches the weight of the brand marks.
function monogram(letters: string): IconType {
  return function Monogram({ size = 24, className }) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        className={className}
        aria-hidden
      >
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M6 1h12a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V6a5 5 0 0 1 5-5Zm0 1.75A3.25 3.25 0 0 0 2.75 6v12A3.25 3.25 0 0 0 6 21.25h12A3.25 3.25 0 0 0 21.25 18V6A3.25 3.25 0 0 0 18 2.75H6Z"
        />
        <text
          x="12"
          y="15.9"
          textAnchor="middle"
          fill="currentColor"
          fontSize="10.5"
          fontWeight="700"
          letterSpacing="-0.3"
        >
          {letters}
        </text>
      </svg>
    );
  };
}

// Brand icon + color per tool name (keys match the tools in src/data/skills.ts)
export const techIcons: Record<string, TechIcon> = {
  TypeScript: { Icon: SiTypescript, color: "#3178C6", darkColor: "#5A9BE0" },
  JavaScript: { Icon: SiJavascript, color: "#A38A00", darkColor: "#F7DF1E" },
  Python: { Icon: SiPython, color: "#3776AB", darkColor: "#5E9FD4" },
  PHP: { Icon: SiPhp, color: "#777BB4", darkColor: "#9A9ED0" },
  "C++": { Icon: SiCplusplus, color: "#00599C", darkColor: "#5C9BD6" },
  React: { Icon: SiReact, color: "#087EA4", darkColor: "#61DAFB" },
  "Next.js": { Icon: SiNextdotjs },
  Vite: { Icon: SiVite, color: "#646CFF", darkColor: "#8B92FF" },
  "Tailwind CSS": { Icon: SiTailwindcss, color: "#0891B2", darkColor: "#22C3E0" },
  NestJS: { Icon: SiNestjs, color: "#E0234E", darkColor: "#F04A6E" },
  Laravel: { Icon: SiLaravel, color: "#FF2D20" },
  Django: { Icon: SiDjango },
  "Node.js": { Icon: SiNodedotjs, color: "#339933", darkColor: "#5FB85F" },
  Express: { Icon: SiExpress },
  Prisma: { Icon: SiPrisma },
  Supabase: { Icon: SiSupabase, color: "#1F9D66", darkColor: "#3ECF8E" },
  PostgreSQL: { Icon: SiPostgresql, color: "#336791", darkColor: "#6FA3D0" },
  MySQL: { Icon: SiMysql, color: "#4479A1", darkColor: "#6FA8CF" },
  MongoDB: { Icon: SiMongodb, color: "#3F9142", darkColor: "#5DBB5F" },
  Redis: { Icon: SiRedis, color: "#D93A2B", darkColor: "#FF5A4D" },
  TensorFlow: { Icon: SiTensorflow, color: "#E86500", darkColor: "#FF8A33" },
  "scikit-learn": { Icon: SiScikitlearn, color: "#CC7000", darkColor: "#F7931E" },
  LangChain: { Icon: SiLangchain },
  Docker: { Icon: SiDocker, color: "#1D7FD0", darkColor: "#4AA8F2" },
  AWS: { Icon: FaAws, color: "#C76A00", darkColor: "#FF9900" },
  Neon: { Icon: SiNeon, color: "#00875F", darkColor: "#00E599" },
  Celery: { Icon: SiCelery, color: "#37814A", darkColor: "#6CC07E" },
  Railway: { Icon: SiRailway },
  Vercel: { Icon: SiVercel },
  Jenkins: { Icon: SiJenkins, color: "#C8372D", darkColor: "#F0675C" },
  Playwright: { Icon: monogram("Pw"), color: "#2B8A3E", darkColor: "#5CC46F" },
  BullMQ: { Icon: monogram("Bq"), color: "#B4232C", darkColor: "#F0727A" },
  pgvector: { Icon: monogram("pv"), color: "#336791", darkColor: "#6FA3D0" },
  Claude: { Icon: SiClaude, color: "#C15F3C", darkColor: "#E08A6B" },
  ChatGPT: { Icon: RiOpenaiFill },
  Codex: { Icon: monogram("Cx") },
  Gemini: { Icon: RiGeminiFill, color: "#3B78E7", darkColor: "#7BAAF7" },
  Grok: { Icon: RiGrokAiFill },
  "Grok Bot": { Icon: RiGrokAiFill },
  Cursor: { Icon: RiCursorAiFill },
  "T3 Code": { Icon: monogram("T3") },
  "AI SDK": { Icon: monogram("AI") },
  "Llama 3": { Icon: SiMeta, color: "#0668E1", darkColor: "#4D9BFF" },
  Ollama: { Icon: SiOllama },
  Vitest: { Icon: SiVitest, color: "#5B8A12", darkColor: "#8FC43A" },
  Jest: { Icon: SiJest, color: "#C21325", darkColor: "#E8677A" },
  Resend: { Icon: SiResend },
};
