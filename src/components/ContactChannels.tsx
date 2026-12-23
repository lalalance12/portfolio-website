"use client";

import { useEffect, useRef, useState } from "react";
import {
  FiMail,
  FiLinkedin,
  FiGithub,
  FiFileText,
  FiCopy,
  FiCheck,
  FiArrowUpRight,
} from "react-icons/fi";
import { site } from "@/data/site";

const CHANNELS = [
  {
    label: "LinkedIn",
    value: "in/xerxes-lompon",
    href: site.socials.linkedin,
    Icon: FiLinkedin,
  },
  {
    label: "GitHub",
    value: "@lalalance12",
    href: site.socials.github,
    Icon: FiGithub,
  },
  {
    label: "Resume",
    value: "PDF, one page",
    href: site.resume,
    Icon: FiFileText,
  },
];

/** How long the row says "Email copied" */
const COPIED_MS = 5000;

const [emailName, emailDomain] = site.email.split("@");

export default function ContactChannels() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      // Clipboard unavailable — mailto link below still works
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-paper shadow-xl shadow-ink/5">
      {/* Same shape as the rows below, with a copy icon in place of the arrow */}
      <div className="flex items-center gap-3 border-b border-hairline px-4 py-4 sm:px-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/5 text-ink">
          <FiMail size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p role="status" className="text-sm font-semibold">
            {copied ? "Email copied" : "Email"}
          </p>
          <a
            href={`mailto:${site.email}`}
            className="block text-[0.8125rem] leading-5 tracking-[-0.015em] text-muted transition-colors [overflow-wrap:anywhere] hover:text-ink"
          >
            {emailName}
            <wbr />@{emailDomain}
          </a>
        </div>
        {/* The ::before makes the tap area larger than the icon */}
        <button
          type="button"
          onClick={copyEmail}
          aria-label="Copy email address"
          title="Copy email address"
          className={`relative shrink-0 transition-colors before:absolute before:-inset-3.5 ${
            copied ? "text-ink" : "text-ink/60 hover:text-ink"
          }`}
        >
          {copied ? <FiCheck size={17} /> : <FiCopy size={17} />}
        </button>
      </div>

      {CHANNELS.map(({ label, value, href, Icon }, i) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`group flex items-center gap-3 px-4 py-4 transition-colors sm:px-5 hover:bg-ink/5 ${
            i < CHANNELS.length - 1 ? "border-b border-hairline" : ""
          }`}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/5 text-ink">
            <Icon size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{label}</p>
            <p className="truncate text-[0.8125rem] leading-5 text-muted">{value}</p>
          </span>
          <FiArrowUpRight
            size={17}
            className="shrink-0 text-ink/60 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
          />
        </a>
      ))}
    </div>
  );
}
