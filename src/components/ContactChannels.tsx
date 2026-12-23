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

/** How long the button says "Copied" */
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
      {/* Same shape as the rows below: label over value. The address takes the
          full width under the label, so it fits next to the copy button. */}
      <div className="flex items-center gap-4 border-b border-hairline px-5 py-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/5 text-ink">
          <FiMail size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-semibold">Email</p>
            {/* The ::before makes the tap area larger than the text */}
            <button
              type="button"
              onClick={copyEmail}
              aria-label="Copy email address"
              className={`relative flex shrink-0 items-center gap-1.5 text-sm font-medium transition-opacity before:absolute before:-inset-x-3 before:-bottom-1.5 before:-top-4 ${
                copied ? "" : "hover:opacity-60"
              }`}
            >
              {copied ? <FiCheck size={15} /> : <FiCopy size={15} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <a
            href={`mailto:${site.email}`}
            className="block text-sm text-muted transition-colors hover:text-ink"
          >
            {emailName}
            <wbr />@{emailDomain}
          </a>
          <span role="status" className="sr-only">
            {copied ? "Email address copied" : ""}
          </span>
        </div>
      </div>

      {CHANNELS.map(({ label, value, href, Icon }, i) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ink/5 ${
            i < CHANNELS.length - 1 ? "border-b border-hairline" : ""
          }`}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/5 text-ink">
            <Icon size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{label}</p>
            <p className="truncate text-sm text-muted">{value}</p>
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
