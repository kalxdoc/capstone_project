import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { verifyAgency, checkMrz, analyzeVisaImage, type Result } from "./api";
import { VERIFIED_HELPLINES } from "./helplines";
import { buildSpeechText, useSpeak } from "./useSpeak";

type Screen =
  | "home"
  | "confirm"
  | "verified"
  | "notFound"
  | "warning"
  | "offer"
  | "report"
  | "reportDone"
  | "help"
  | "history"
  | "how"
  | "visa";

type IconName =
  | "home"
  | "search"
  | "report"
  | "help"
  | "building"
  | "document"
  | "shield"
  | "arrow"
  | "check"
  | "warning"
  | "close"
  | "speaker"
  | "share"
  | "phone"
  | "camera"
  | "clock"
  | "user"
  | "lock"
  | "chevron"
  | "edit"
  | "upload"
  | "spark"
  | "calendar"
  | "plus"
  | "minus"
  | "trash";

type Check = {
  result: Result;
  name: string;
  licence: string;
  country?: string;
  job?: string;
  visaType?: string;
} | null;

type HistoryEntry = {
  id: string;
  createdAt: string;
  kind: "agency" | "visa" | "offer";
  title: string;
  badgeEn: string;
  badgeBn: string;
  type: "good" | "careful" | "danger";
  target: Screen;
  savedCheck?: Check;
};

type StoredReport = {
  reportId: string;
  createdAt: string;
  name: string;
  phone: string;
  story: string;
  fileName: string | null;
  anonymous: boolean;
  syncStatus: "LOCAL_POC";
};

type SpeakController = ReturnType<typeof useSpeak>;

const HISTORY_KEY = "provash_shield_history_v1";
const REPORTS_KEY = "provash_shield_reports_v1";

const LABELS: Record<Screen, [string, string]> = {
  home: ["হোম", "Home"],
  confirm: ["এজেন্সি যাচাই", "Agency check"],
  verified: ["যাচাই ফলাফল", "Check result"],
  notFound: ["যাচাই ফলাফল", "Check result"],
  warning: ["সতর্কতা", "Warning"],
  offer: ["অফার পরীক্ষা", "Offer check"],
  report: ["প্রতারণার খবর দিন", "Report a scam"],
  reportDone: ["রিপোর্ট জমা হয়েছে", "Report submitted"],
  help: ["সাহায্য", "Help"],
  history: ["আগের যাচাই", "History"],
  how: ["কিভাবে কাজ করে", "How it works"],
  visa: ["ভিসা যাচাই", "Visa Check"],
};

const NAV_ITEMS: [Screen, IconName, string, string][] = [
  ["home", "home", "হোম", "Home"],
  ["confirm", "search", "যাচাই", "Check"],
  ["report", "report", "রিপোর্ট", "Report"],
  ["help", "help", "সাহায্য", "Help"],
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function generateReportId(): string {
  const year = new Date().getFullYear();
  const bytes = new Uint8Array(3);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 3; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `PS-${year}-${token}`;
}

async function shareTextSummary(
  text: string,
  title: string,
): Promise<"shared" | "copied" | "cancelled"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return "copied";
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
  return "copied";
}

function formatDate(iso: string, en: boolean): string {
  try {
    return new Date(iso).toLocaleDateString(en ? "en-GB" : "bn-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function Icon({
  name,
  size = 24,
  stroke = 2,
}: {
  name: IconName;
  size?: number;
  stroke?: number;
}) {
  const paths: Record<IconName, ReactNode> = {
    home: (
      <>
        <path d="m3 11 9-8 9 8" />
        <path d="M5 10v10h14V10M9 20v-6h6v6" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    report: (
      <>
        <path d="M5 3h11l3 3v15H5z" />
        <path d="M9 9h6M9 13h6M9 17h3" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.8 9a2.3 2.3 0 1 1 3 2.2c-.8.3-.8 1-.8 1.8M12 17h.01" />
      </>
    ),
    building: (
      <>
        <path d="M4 21V7l8-4 8 4v14M2 21h20" />
        <path d="M8 9h2M14 9h2M8 13h2M14 13h2M10 21v-4h4v4" />
      </>
    ),
    document: (
      <>
        <path d="M6 2h8l4 4v16H6z" />
        <path d="M14 2v5h5M9 12h6M9 16h6" />
      </>
    ),
    shield: (
      <>
        <path d="M12 2 4.5 5v6c0 5 3.2 9 7.5 11 4.3-2 7.5-6 7.5-11V5z" />
        <path d="m8.5 12 2.2 2.2 4.8-5" />
      </>
    ),
    arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
    check: <path d="m5 12 4 4L19 6" />,
    warning: (
      <>
        <path d="M12 3 2.5 20h19z" />
        <path d="M12 9v5M12 17h.01" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    speaker: (
      <>
        <path d="M5 10v4h4l5 4V6l-5 4z" />
        <path d="M17 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />
      </>
    ),
    share: (
      <>
        <circle cx="18" cy="5" r="2.5" />
        <circle cx="6" cy="12" r="2.5" />
        <circle cx="18" cy="19" r="2.5" />
        <path d="m8.2 10.8 7.5-4.5M8.2 13.2l7.5 4.5" />
      </>
    ),
    phone: (
      <path d="M6.5 3 10 7 8 9.5a15 15 0 0 0 6.5 6.5l2.5-2 4 3.5-2 3c-.8 1-2 1.4-3.2 1C9 19.8 4.2 15 2.5 8.7c-.3-1.2 0-2.4 1-3.2z" />
    ),
    camera: (
      <>
        <path d="M3 7h4l2-3h6l2 3h4v13H3z" />
        <circle cx="12" cy="13" r="4" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    chevron: <path d="m9 6 6 6-6 6" />,
    edit: <path d="m4 16-1 5 5-1L19 9l-4-4zM13 7l4 4" />,
    upload: (
      <>
        <path d="M12 16V4M7 9l5-5 5 5" />
        <path d="M4 15v6h16v-6" />
      </>
    ),
    spark: (
      <>
        <path d="m12 2 1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5z" />
        <path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4M16 3v4M3 10h18M8 14h2M14 14h2M8 17h2" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    trash: <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />,
  };
  return (
    <svg
      aria-hidden="true"
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function Button({
  children,
  onClick,
  variant = "primary",
  icon,
  disabled,
  type = "button",
  ariaPressed,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost" | "amber";
  icon?: IconName;
  disabled?: boolean;
  type?: "button" | "submit";
  ariaPressed?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={ariaPressed}
      className={`button button-${variant}`}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

function isNavActive(target: Screen, screen: Screen) {
  if (screen === target) return true;
  if (target === "confirm") {
    return ["verified", "notFound", "warning", "offer", "visa"].includes(screen);
  }
  return target === "report" && screen === "reportDone";
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 768px)").matches
      : false,
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

function Header({
  title,
  en,
  toggle,
  screen,
  go,
  isDesktop,
}: {
  title: string;
  en: boolean;
  toggle: () => void;
  screen: Screen;
  go: (s: Screen) => void;
  isDesktop: boolean;
}) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button type="button" className="mini-brand" onClick={() => go("home")}>
          <span className="brand-mark">
            <Icon name="shield" size={22} />
          </span>
          <span className="brand-text">
            {isDesktop ? (en ? "Provash Shield" : "প্রবাস শিল্ড") : title}
          </span>
        </button>
        {isDesktop && (
          <nav className="top-nav" aria-label="Main navigation">
            {NAV_ITEMS.map(([target, icon, bn, eng]) => (
              <button
                key={target}
                type="button"
                onClick={() => go(target)}
                className={isNavActive(target, screen) ? "active" : ""}
              >
                <Icon name={icon} size={18} />
                <span>{en ? eng : bn}</span>
              </button>
            ))}
          </nav>
        )}
        <button
          type="button"
          className="language-toggle"
          onClick={toggle}
          aria-label="Change language"
        >
          <span className={!en ? "active" : ""}>বাং</span>
          <span className={en ? "active" : ""}>EN</span>
        </button>
      </div>
    </header>
  );
}

function BottomNav({
  screen,
  go,
  en,
}: {
  screen: Screen;
  go: (s: Screen) => void;
  en: boolean;
}) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {NAV_ITEMS.map(([target, icon, bn, eng]) => (
        <button
          key={target}
          type="button"
          onClick={() => go(target)}
          className={isNavActive(target, screen) ? "active" : ""}
        >
          <Icon name={icon} size={22} />
          <span>{en ? eng : bn}</span>
        </button>
      ))}
    </nav>
  );
}

function Page({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <main className={`page ${className}`}>{children}</main>;
}

function StatusIcon({
  type,
  small = false,
}: {
  type: "good" | "careful" | "danger";
  small?: boolean;
}) {
  return (
    <span className={`status-icon status-${type} ${small ? "small" : ""}`}>
      <Icon
        name={type === "good" ? "check" : type === "careful" ? "warning" : "close"}
        size={small ? 20 : 42}
        stroke={small ? 2.5 : 3}
      />
    </span>
  );
}

function Badge({
  type,
  children,
}: {
  type: "good" | "careful" | "danger";
  children: ReactNode;
}) {
  return (
    <span className={`badge badge-${type}`}>
      <StatusIcon type={type} small />
      {children}
    </span>
  );
}

function InputField({
  label,
  value,
  onChange,
  en,
  placeholder,
  multiline = false,
  inputType = "text",
  tts,
  speakId,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  en: boolean;
  placeholder?: string;
  multiline?: boolean;
  inputType?: "text" | "number" | "tel";
  tts?: SpeakController;
  speakId?: string;
}) {
  const id = speakId ?? `field-${label}`;
  const active = tts?.speakingId === id;
  const handleRead = () => {
    if (!tts) return;
    const text = buildSpeechText([label, value]);
    tts.speak(text, { lang: en ? "en-US" : "bn-BD", id });
  };
  return (
    <label className="field">
      <span>{label}</span>
      <span className="input-wrap">
        {multiline ? (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={4}
          />
        ) : (
          <input
            type={inputType}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
          />
        )}
        {!multiline && tts?.supported && (
          <button
            type="button"
            onClick={handleRead}
            aria-pressed={active}
            aria-label={
              active
                ? en
                  ? "Stop reading"
                  : "পড়া থামান"
                : en
                  ? "Read aloud"
                  : "শুনুন"
            }
            className={`field-speaker ${active ? "speaking" : ""}`}
          >
            <Icon name="speaker" size={21} />
          </button>
        )}
      </span>
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<[string, string]>;
  placeholder: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="input-wrap">
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{placeholder}</option>
          {options.map(([val, text]) => (
            <option key={val} value={val}>
              {text}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}

function ResultActions({
  en,
  go,
  speechText,
  shareText,
  tts,
  onCheckAnother,
}: {
  en: boolean;
  go: (s: Screen) => void;
  speechText: string;
  shareText: string;
  tts: SpeakController;
  onCheckAnother?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const listening = tts.speakingId === "result-summary";

  const onListen = () => {
    tts.speak(speechText, {
      lang: en ? "en-US" : "bn-BD",
      id: "result-summary",
    });
  };

  const onShare = async () => {
    const outcome = await shareTextSummary(
      shareText,
      en ? "Provash Shield Check Result" : "প্রবাস শিল্ড যাচাই ফলাফল",
    );
    if (outcome === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="result-actions">
      <div className="action-pair">
        <Button
          variant="secondary"
          icon="speaker"
          disabled={!tts.supported}
          ariaPressed={listening}
          onClick={onListen}
        >
          {listening
            ? en
              ? "Stop"
              : "থামান"
            : en
              ? "Listen"
              : "ফলাফল শুনুন"}
        </Button>
        <Button variant="secondary" icon="share" onClick={onShare}>
          {copied
            ? en
              ? "Copied!"
              : "কপি হয়েছে!"
            : en
              ? "Share"
              : "শেয়ার করুন"}
        </Button>
      </div>
      <Button onClick={onCheckAnother ?? (() => go("confirm"))} icon="search">
        {en ? "Check another" : "আরেকটি যাচাই করুন"}
      </Button>
    </div>
  );
}

function ResultFooter({ en }: { en: boolean }) {
  return (
    <p className="tiny-note">
      <Icon name="shield" size={15} />
      {en
        ? "Provash Shield helps you decide. Always confirm before paying."
        : "প্রবাস শিল্ড আপনাকে সিদ্ধান্ত নিতে সাহায্য করে। টাকা দেওয়ার আগে নিশ্চিত হোন।"}
    </p>
  );
}

function Home({
  en,
  go,
  historyCount,
}: {
  en: boolean;
  go: (s: Screen) => void;
  historyCount: number;
}) {
  const action = (
    icon: IconName,
    title: string,
    sub: string,
    target: Screen,
    tone = "",
  ) => (
    <button
      type="button"
      className={`home-action ${tone}`}
      onClick={() => go(target)}
    >
      <span className="home-action-icon">
        <Icon name={icon} size={30} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{sub}</small>
      </span>
      <Icon name="chevron" />
    </button>
  );

  return (
    <Page className="home-page">
      <div className="home-grid">
        <section className="hero">
          <div className="logo-lockup">
            <span className="logo">
              <Icon name="shield" size={37} stroke={2.4} />
            </span>
            <div>
              <h1>{en ? "Provash Shield" : "প্রবাস শিল্ড"}</h1>
              <p>{en ? "Safe steps abroad" : "নিরাপদ প্রবাসের সঙ্গী"}</p>
            </div>
          </div>
          <div className="promise">
            <span className="promise-dot">
              <Icon name="check" size={18} />
            </span>
            <h2>{en ? "Check before you pay" : "টাকা দেওয়ার আগে যাচাই করুন"}</h2>
            <p>
              {en
                ? "Check an agency, visa sticker, or job offer in simple steps."
                : "সহজে এজেন্সি, ভিসা স্টিকার বা চাকরির অফার পরীক্ষা করুন।"}
            </p>
          </div>
        </section>
        <section className="home-actions">
          {action(
            "building",
            en ? "Check an agency" : "এজেন্সি যাচাই করুন",
            en ? "Name or licence number" : "নাম বা লাইসেন্স নম্বর",
            "confirm",
          )}
          {action(
            "document",
            en ? "Check a visa" : "ভিসা যাচাই করুন",
            en ? "Sticker and agent warning signs" : "স্টিকার ও এজেন্টের ঝুঁকি দেখুন",
            "visa",
          )}
          {action(
            "document",
            en ? "Check a job offer" : "অফার পরীক্ষা করুন",
            en ? "Find warning signs" : "ঝুঁকির লক্ষণ দেখুন",
            "offer",
            "amber-action",
          )}
          {action(
            "report",
            en ? "Report a scam" : "প্রতারণার খবর দিন",
            en ? "Your name can stay private" : "আপনার নাম গোপন থাকবে",
            "report",
          )}
        </section>
      </div>
      <div className="home-links">
        <button type="button" className="text-link" onClick={() => go("how")}>
          {en ? "How it works" : "কিভাবে কাজ করে"} <Icon name="arrow" size={18} />
        </button>
        <button type="button" className="text-link" onClick={() => go("history")}>
          <Icon name="clock" size={18} />
          {en
            ? `Past checks${historyCount ? ` (${historyCount})` : ""}`
            : `আগের যাচাই${historyCount ? ` (${historyCount})` : ""}`}
        </button>
      </div>
    </Page>
  );
}

function Confirm({
  en,
  go,
  onChecked,
  tts,
}: {
  en: boolean;
  go: (s: Screen) => void;
  onChecked: (c: NonNullable<Check>) => void;
  tts: SpeakController;
}) {
  const [agency, setAgency] = useState("");
  const [licence, setLicence] = useState("");
  const [showOptional, setShowOptional] = useState(false);
  const [country, setCountry] = useState("");
  const [job, setJob] = useState("");
  const [visaType, setVisaType] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const countryOptions: Array<[string, string]> = [
    ["Italy", en ? "Italy" : "ইতালি"],
    ["Poland", en ? "Poland" : "পোল্যান্ড"],
    ["Romania", en ? "Romania" : "রোমানিয়া"],
    ["Malta", en ? "Malta" : "মাল্টা"],
    ["Portugal", en ? "Portugal" : "পর্তুগাল"],
    ["Saudi Arabia", en ? "Saudi Arabia" : "সৌদি আরব"],
    ["UAE", en ? "United Arab Emirates" : "সংযুক্ত আরব আমিরাত"],
    ["Malaysia", en ? "Malaysia" : "মালয়েশিয়া"],
    ["Other", en ? "Other country" : "অন্যান্য দেশ"],
  ];

  const jobOptions: Array<[string, string]> = [
    ["Construction", en ? "Construction" : "নির্মাণ কাজ"],
    ["Agriculture", en ? "Agriculture / Farming" : "কৃষি কাজ"],
    ["Factory", en ? "Factory / Warehouse" : "কারখানা / গুদাম"],
    ["Hospitality", en ? "Hotel / Restaurant" : "হোটেল / রেস্তোরাঁ"],
    ["Driving", en ? "Driving / Delivery" : "ড্রাইভিং / ডেলিভারি"],
    ["Cleaning", en ? "Cleaning / Maintenance" : "পরিচ্ছন্নতা / রক্ষণাবেক্ষণ"],
    ["Other", en ? "Other job" : "অন্যান্য কাজ"],
  ];

  const visaOptions: Array<[string, string]> = [
    ["Work Visa (Type D)", en ? "Work Visa (Long-stay Type D)" : "ওয়ার্ক ভিসা (দীর্ঘমেয়াদি Type D)"],
    ["Seasonal Work", en ? "Seasonal Work Visa" : "মৌসুমি কাজের ভিসা"],
    ["Schengen (Type C)", en ? "Schengen Short-stay (Type C)" : "শেঙ্গেন স্বল্পমেয়াদি ভিসা (Type C)"],
    ["Visit / Tourist", en ? "Visit / Tourist Visa" : "ভিজিট / ট্যুরিস্ট ভিসা"],
    ["Not Sure", en ? "Not sure" : "নিশ্চিত নই"],
  ];

  const check = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await verifyAgency(agency, licence);
      const nextCheck: NonNullable<Check> = {
        result,
        name: agency.trim(),
        licence: licence.trim().toUpperCase(),
        country: country || undefined,
        job: job || undefined,
        visaType: visaType || undefined,
      };
      onChecked(nextCheck);
      go(
        result.status === "verified"
          ? "verified"
          : result.status === "not_found"
            ? "notFound"
            : "warning",
      );
    } catch {
      setError(
        en
          ? "Could not reach the server. Please try again."
          : "সার্ভারে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <div className="page-intro">
        <span className="step-pill">{en ? "Step 1" : "ধাপ ১"}</span>
        <h2>{en ? "Enter agency details" : "এজেন্সির তথ্য দিন"}</h2>
        <p>
          {en
            ? "Agency name and licence number are enough to check the official list."
            : "সরকারি তালিকায় যাচাই করতে এজেন্সির নাম ও লাইসেন্স নম্বরই যথেষ্ট।"}
        </p>
      </div>

      <div className="fields-card">
        <InputField
          en={en}
          label={en ? "Agency name" : "এজেন্সির নাম"}
          value={agency}
          onChange={setAgency}
          placeholder={en ? "e.g. Shapla Overseas Ltd." : "যেমন: শাপলা ওভারসিজ লিমিটেড"}
          tts={tts}
          speakId="confirm-agency"
        />
        <InputField
          en={en}
          label={en ? "Licence number" : "লাইসেন্স নম্বর"}
          value={licence}
          onChange={setLicence}
          placeholder="RL1234"
          tts={tts}
          speakId="confirm-licence"
        />

        <div className="optional-section">
          <button
            type="button"
            className="optional-toggle"
            aria-expanded={showOptional}
            onClick={() => setShowOptional((prev) => !prev)}
          >
            <span className="optional-plus">
              <Icon name={showOptional ? "minus" : "plus"} size={18} stroke={2.5} />
            </span>
            <span>
              <strong>
                {en ? "Add optional details" : "অতিরিক্ত তথ্য যোগ করুন (ঐচ্ছিক)"}
              </strong>
              <small>
                {en
                  ? "Destination country, job type, visa type"
                  : "গন্তব্য দেশ, কাজের ধরন, ভিসার ধরন"}
              </small>
            </span>
          </button>

          {showOptional && (
            <div className="optional-panel">
              <SelectField
                label={en ? "Destination country (optional)" : "কোন দেশে যাবেন (ঐচ্ছিক)"}
                value={country}
                onChange={setCountry}
                options={countryOptions}
                placeholder={en ? "Select a country" : "দেশ বেছে নিন"}
              />
              <SelectField
                label={en ? "Job type (optional)" : "কাজের ধরন (ঐচ্ছিক)"}
                value={job}
                onChange={setJob}
                options={jobOptions}
                placeholder={en ? "Select job type" : "কাজের ধরন বেছে নিন"}
              />
              <SelectField
                label={en ? "Visa type (optional)" : "ভিসার ধরন (ঐচ্ছিক)"}
                value={visaType}
                onChange={setVisaType}
                options={visaOptions}
                placeholder={en ? "Select visa type" : "ভিসার ধরন বেছে নিন"}
              />
            </div>
          )}
        </div>
      </div>

      <p className="demo-hint">
        <Icon name="help" size={18} />
        {en
          ? "Test numbers: RL9001 (active), RL9002 (cancelled), RL9003 (expired)."
          : "পরীক্ষার নম্বর: RL9001 (চালু), RL9002 (বাতিল), RL9003 (মেয়াদ শেষ)।"}
      </p>
      {error && (
        <p role="alert" className="demo-hint">
          {error}
        </p>
      )}
      <Button
        onClick={check}
        icon="search"
        disabled={busy || !licence.trim()}
      >
        {busy
          ? en
            ? "Checking…"
            : "যাচাই হচ্ছে…"
          : en
            ? "Check agency now"
            : "এজেন্সি যাচাই করুন"}
      </Button>
    </Page>
  );
}

function ResultShell({
  en,
  go,
  type,
  title,
  subtitle,
  speechText,
  shareText,
  tts,
  onCheckAnother,
  children,
}: {
  en: boolean;
  go: (s: Screen) => void;
  type: "good" | "careful" | "danger";
  title: string;
  subtitle: string;
  speechText: string;
  shareText: string;
  tts: SpeakController;
  onCheckAnother?: () => void;
  children: ReactNode;
}) {
  return (
    <Page className="result-page">
      <section className={`result-hero result-${type}`}>
        <StatusIcon type={type} />
        <span className="eyebrow">
          {type === "good"
            ? en
              ? "VERIFIED"
              : "যাচাই হয়েছে"
            : type === "careful"
              ? en
                ? "BE CAREFUL"
                : "সাবধান"
              : en
                ? "WARNING"
                : "সতর্কতা"}
        </span>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </section>
      {children}
      <ResultActions
        en={en}
        go={go}
        speechText={speechText}
        shareText={shareText}
        tts={tts}
        onCheckAnother={onCheckAnother}
      />
      <ResultFooter en={en} />
    </Page>
  );
}

function Verified({
  en,
  go,
  check,
  tts,
}: {
  en: boolean;
  go: (s: Screen) => void;
  check: Check;
  tts: SpeakController;
}) {
  const a = check?.result.agency;
  const agencyName = a?.name ?? check?.name ?? (en ? "Unknown Agency" : "অজানা এজেন্সি");
  const licNo = a?.license_no ?? check?.licence ?? "-";
  const source = check?.result.source ?? null;

  const title = en ? "Listed as active" : "তালিকায় সক্রিয় হিসেবে পাওয়া গেছে";
  const subtitle = en
    ? "The name and licence number match."
    : "নাম ও লাইসেন্স নম্বর মিলেছে।";
  const remember = en
    ? "This is not a guarantee. Confirm with BMET before paying."
    : "এটি নিশ্চয়তা নয়। টাকা দেওয়ার আগে BMET-এর সাথে নিশ্চিত হোন।";

  const speechText = buildSpeechText([
    title,
    subtitle,
    `${en ? "Agency" : "এজেন্সি"}: ${agencyName}`,
    `${en ? "Licence number" : "লাইসেন্স নম্বর"}: ${licNo}`,
    remember,
  ]);
  const shareText = `${en ? "Provash Shield — Agency Check" : "প্রবাস শিল্ড — এজেন্সি যাচাই"}\n${title}\n${en ? "Agency" : "এজেন্সি"}: ${agencyName} (${licNo})\n${remember}\n${en ? "Probash Bondhu Helpline: 16135" : "প্রবাসবন্ধু হেল্পলাইন: ১৬১৩৫"}`;

  return (
    <ResultShell
      en={en}
      go={go}
      type="good"
      title={title}
      subtitle={subtitle}
      speechText={speechText}
      shareText={shareText}
      tts={tts}
    >
      <section className="result-card">
        <div className="agency-heading">
          <span className="square-icon">
            <Icon name="building" />
          </span>
          <div>
            <small>{en ? "Agency" : "এজেন্সি"}</small>
            <h3>{agencyName}</h3>
          </div>
        </div>
        <dl>
          <div>
            <dt>{en ? "Licence number" : "লাইসেন্স নম্বর"}</dt>
            <dd>{licNo}</dd>
          </div>
          <div>
            <dt>{en ? "Status" : "অবস্থা"}</dt>
            <dd>
              <Badge type="good">{en ? "Active" : "চালু"}</Badge>
            </dd>
          </div>
        </dl>
        <p className="source">
          <Icon name="clock" size={17} />
          {source
            ? en
              ? `Source: ${source}`
              : `সূত্র: ${source}`
            : en
              ? "Source: Official public registry snapshot"
              : "সূত্র: সরকারি উন্মুক্ত তালিকা"}
        </p>
      </section>
      <div className="notice">
        <Icon name="help" />
        <p>
          <strong>{en ? "Remember" : "মনে রাখুন"}</strong>
          {remember}
        </p>
      </div>
    </ResultShell>
  );
}

function NotFound({
  en,
  go,
  check,
  tts,
}: {
  en: boolean;
  go: (s: Screen) => void;
  check: Check;
  tts: SpeakController;
}) {
  const title = en ? "Not found in the list" : "তালিকায় পাওয়া যায়নি";
  const subtitle = en
    ? "Do not pay until you know why."
    : "কারণ না জানা পর্যন্ত টাকা দেবেন না।";
  const r1 = en
    ? "The agency name may be spelled differently."
    : "এজেন্সির নামের বানান আলাদা হতে পারে।";
  const r2 = en
    ? "The licence number may be wrong."
    : "লাইসেন্স নম্বর ভুল হতে পারে।";
  const r3 = en
    ? "They may not have a valid licence."
    : "তাদের বৈধ লাইসেন্স নাও থাকতে পারে।";

  const speechText = buildSpeechText([title, subtitle, r1, r2, r3]);
  const shareText = `${en ? "Provash Shield — Agency Check" : "প্রবাস শিল্ড — এজেন্সি যাচাই"}\n${title}\n${check?.licence ? `${en ? "Checked licence" : "যাচাইকৃত লাইসেন্স"}: ${check.licence}\n` : ""}${subtitle}\n${en ? "Probash Bondhu Helpline: 16135" : "প্রবাসবন্ধু হেল্পলাইন: ১৬১৩৫"}`;

  return (
    <ResultShell
      en={en}
      go={go}
      type="careful"
      title={title}
      subtitle={subtitle}
      speechText={speechText}
      shareText={shareText}
      tts={tts}
    >
      <section className="result-card explanation-card">
        <h3>{en ? "Why might this happen?" : "এমন কেন হতে পারে?"}</h3>
        <p>
          <span>১</span>
          {r1}
        </p>
        <p>
          <span>২</span>
          {r2}
        </p>
        <p>
          <span>৩</span>
          {r3}
        </p>
      </section>
      <div className="action-pair">
        <Button variant="amber" icon="edit" onClick={() => go("confirm")}>
          {en ? "Try again" : "আবার চেষ্টা করুন"}
        </Button>
        <Button variant="secondary" icon="phone" onClick={() => go("help")}>
          {en ? "Call helpline" : "হেল্পলাইনে কল"}
        </Button>
      </div>
    </ResultShell>
  );
}

function Warning({
  en,
  go,
  check,
  tts,
}: {
  en: boolean;
  go: (s: Screen) => void;
  check: Check;
  tts: SpeakController;
}) {
  const r = check?.result;
  const flag = r?.flags[0];
  const mismatch = !r || r.status === "mismatch";
  const title = flag
    ? en
      ? flag.title_en
      : flag.title_bn
    : en
      ? "Name and licence don't match"
      : "নাম ও লাইসেন্স নম্বর মিলছে না";
  const subtitle = flag
    ? en
      ? flag.reason_en
      : flag.reason_bn
    : en
      ? "The official record shows a different agency."
      : "সরকারি তথ্যে অন্য এজেন্সির নাম আছে।";
  const enteredName = check?.name || (en ? "Not provided" : "দেওয়া হয়নি");
  const enteredLic = check?.licence || "-";
  const recName = r?.agency?.name ?? "-";
  const recLic = r?.agency?.license_no ?? enteredLic;
  const advice = en
    ? "Do not pay yet. Call a verified helpline first."
    : "এখন টাকা দেবেন না। আগে যাচাই করা হেল্পলাইনে কথা বলুন।";

  const speechText = buildSpeechText([
    title,
    subtitle,
    `${en ? "Official record" : "সরকারি তালিকা"}: ${recName}, ${recLic}`,
    advice,
  ]);
  const shareText = `${en ? "Provash Shield — WARNING" : "প্রবাস শিল্ড — সতর্কতা"}\n${title}\n${subtitle}\n${en ? "Record" : "তালিকায় আছে"}: ${recName} (${recLic})\n${advice}\n${en ? "Probash Bondhu Helpline: 16135" : "প্রবাসবন্ধু হেল্পলাইন: ১৬১৩৫"}`;

  return (
    <ResultShell
      en={en}
      go={go}
      type="danger"
      title={title}
      subtitle={subtitle}
      speechText={speechText}
      shareText={shareText}
      tts={tts}
    >
      {mismatch ? (
        <section className="comparison">
          <div>
            <span>{en ? "YOU ENTERED" : "আপনি দিয়েছেন"}</span>
            <h3>{enteredName}</h3>
            <p>{enteredLic}</p>
          </div>
          <div>
            <span>{en ? "RECORD SHOWS" : "তালিকায় আছে"}</span>
            <h3>{recName}</h3>
            <p>{recLic}</p>
          </div>
        </section>
      ) : (
        <section className="result-card">
          <div className="agency-heading">
            <span className="square-icon">
              <Icon name="building" />
            </span>
            <div>
              <small>{en ? "Agency" : "এজেন্সি"}</small>
              <h3>{recName}</h3>
            </div>
          </div>
          <dl>
            <div>
              <dt>{en ? "Licence number" : "লাইসেন্স নম্বর"}</dt>
              <dd>{recLic}</dd>
            </div>
            <div>
              <dt>{en ? "Status" : "অবস্থা"}</dt>
              <dd>
                <Badge type="danger">{r?.agency?.status ?? "-"}</Badge>
              </dd>
            </div>
          </dl>
          {r?.source && (
            <p className="source">
              <Icon name="clock" size={17} />
              {en ? `Source: ${r.source}` : `সূত্র: ${r.source}`}
            </p>
          )}
        </section>
      )}
      <div className="danger-advice">
        <Icon name="warning" size={30} />
        <div>
          <h3>{en ? "Do not pay yet" : "এখন টাকা দেবেন না"}</h3>
          <p>
            {en
              ? "Call a verified helpline first."
              : "আগে যাচাই করা হেল্পলাইনে কথা বলুন।"}
          </p>
        </div>
      </div>
      <div className="action-pair">
        <Button variant="danger" icon="report" onClick={() => go("report")}>
          {en ? "Report agency" : "এজেন্সির রিপোর্ট দিন"}
        </Button>
        <Button variant="secondary" icon="phone" onClick={() => go("help")}>
          {en ? "Get help" : "সাহায্য নিন"}
        </Button>
      </div>
    </ResultShell>
  );
}

type Answer = "yes" | "no" | "unsure" | null;

function ChoiceButtons({
  value,
  onChange,
  en,
}: {
  value: Answer;
  onChange: (answer: Answer) => void;
  en: boolean;
}) {
  return (
    <div className="choice-buttons">
      <button
        type="button"
        className={value === "yes" ? "selected yes" : ""}
        onClick={() => onChange("yes")}
      >
        <Icon name="check" size={18} />
        {en ? "Yes" : "হ্যাঁ"}
      </button>
      <button
        type="button"
        className={value === "no" ? "selected no" : ""}
        onClick={() => onChange("no")}
      >
        <Icon name="close" size={18} />
        {en ? "No" : "না"}
      </button>
      <button
        type="button"
        className={value === "unsure" ? "selected unsure" : ""}
        onClick={() => onChange("unsure")}
      >
        <Icon name="help" size={18} />
        {en ? "Not sure" : "জানি না"}
      </button>
    </div>
  );
}

function Offer({
  en,
  go,
  tts,
  onSaveHistory,
}: {
  en: boolean;
  go: (s: Screen) => void;
  tts: SpeakController;
  onSaveHistory: (entry: HistoryEntry) => void;
}) {
  const [stage, setStage] = useState<"form" | "result">("form");
  const [country, setCountry] = useState("");
  const [feeAsked, setFeeAsked] = useState("");
  const [salaryClear, setSalaryClear] = useState<Answer>(null);
  const [employerListed, setEmployerListed] = useState<Answer>(null);
  const [writtenContract, setWrittenContract] = useState<Answer>(null);

  const feeNumber = Number(feeAsked.replace(/[^0-9.]/g, ""));
  const reasons: Array<[IconName, string, string, string]> = [];

  if (feeNumber > 165000) {
    reasons.push([
      "warning",
      en ? "Fee looks higher than public guidance" : "খরচ সরকারি সীমার চেয়ে বেশি মনে হচ্ছে",
      en
        ? `Asked BDT ${feeNumber.toLocaleString()}. Confirm the official migration cost before paying.`
        : `${feeNumber.toLocaleString()} টাকা চাওয়া হয়েছে। টাকা দেওয়ার আগে সরকারি খরচ যাচাই করুন।`,
      en ? "Fee rule" : "খরচের নিয়ম",
    ]);
  }
  if (salaryClear !== "yes") {
    reasons.push([
      "document",
      en ? "Salary is not written clearly" : "বেতন পরিষ্কারভাবে লেখা নেই",
      en
        ? "A safe job offer should clearly state your monthly pay and currency."
        : "নিরাপদ অফারে মাসিক বেতন ও মুদ্রা পরিষ্কারভাবে লেখা থাকা উচিত।",
      en ? "Contract rule" : "চুক্তির নিয়ম",
    ]);
  }
  if (employerListed !== "yes") {
    reasons.push([
      "building",
      en ? "Employer details are missing" : "নিয়োগদাতার তথ্য নেই",
      en
        ? "The foreign employer's company name and address should appear on the offer."
        : "অফারে বিদেশি কোম্পানির নাম ও ঠিকানা থাকা উচিত।",
      en ? "Offer rule" : "অফারের নিয়ম",
    ]);
  }
  if (writtenContract !== "yes") {
    reasons.push([
      "shield",
      en ? "No written contract provided" : "লিখিত চুক্তিপত্র দেওয়া হয়নি",
      en
        ? "Always ask for a signed written contract you can read before paying any fee."
        : "টাকা দেওয়ার আগে স্বাক্ষরিত লিখিত চুক্তিপত্র চেয়ে নিন।",
      en ? "Safety rule" : "নিরাপত্তা নিয়ম",
    ]);
  }

  const resultType: "good" | "careful" | "danger" =
    reasons.length >= 2 ? "danger" : reasons.length === 1 ? "careful" : "good";

  const title =
    resultType === "danger"
      ? en
        ? "This offer has warning signs"
        : "এই অফারে ঝুঁকির লক্ষণ আছে"
      : resultType === "careful"
        ? en
          ? "Check one detail before paying"
          : "টাকা দেওয়ার আগে একটি বিষয় যাচাই করুন"
        : en
          ? "No common red flags found"
          : "পরিচিত কোনো ঝুঁকি পাওয়া যায়নি";

  const subtitle =
    reasons.length > 0
      ? en
        ? `We found ${reasons.length} thing${reasons.length > 1 ? "s" : ""} to check before you pay.`
        : `টাকা দেওয়ার আগে ${reasons.length}টি বিষয় যাচাই করুন।`
      : en
        ? "Still verify the recruiting agency and contract with BMET."
        : "তবুও এজেন্সি ও চুক্তিপত্র BMET-এর সাথে যাচাই করুন।";

  const canEvaluate =
    salaryClear !== null && employerListed !== null && writtenContract !== null;

  const evaluate = () => {
    onSaveHistory({
      id: `offer-${Date.now()}`,
      createdAt: new Date().toISOString(),
      kind: "offer",
      title: country
        ? en
          ? `Job offer (${country})`
          : `চাকরির অফার (${country})`
        : en
          ? "Job offer check"
          : "চাকরির অফার যাচাই",
      badgeEn:
        resultType === "danger"
          ? "Warning"
          : resultType === "careful"
            ? "Be careful"
            : "No flags",
      badgeBn:
        resultType === "danger"
          ? "সতর্কতা"
          : resultType === "careful"
            ? "সাবধান"
            : "ঝুঁকি নেই",
      type: resultType,
      target: "offer",
    });
    setStage("result");
  };

  if (stage === "form") {
    return (
      <Page>
        <div className="page-intro">
          <span className="step-pill">{en ? "Offer check" : "অফার পরীক্ষা"}</span>
          <h2>{en ? "Check your job offer" : "চাকরির অফার যাচাই করুন"}</h2>
          <p>
            {en
              ? "Answer a few quick questions to spot common recruitment red flags."
              : "সাধারণ প্রতারণার লক্ষণ ধরতে কয়েকটি সহজ প্রশ্নের উত্তর দিন।"}
          </p>
        </div>

        <div className="fields-card">
          <InputField
            en={en}
            label={en ? "Destination country (optional)" : "গন্তব্য দেশ (ঐচ্ছিক)"}
            value={country}
            onChange={setCountry}
            placeholder={en ? "e.g. Italy, Saudi Arabia" : "যেমন: ইতালি, সৌদি আরব"}
            tts={tts}
            speakId="offer-country"
          />
          <InputField
            en={en}
            label={en ? "Total fee asked (BDT)" : "মোট কত টাকা চেয়েছে (টাকা)"}
            value={feeAsked}
            onChange={setFeeAsked}
            inputType="number"
            placeholder="e.g. 250000"
            tts={tts}
            speakId="offer-fee"
          />

          <div className="offer-question">
            <span>
              {en
                ? "Is the monthly salary clearly written on the offer?"
                : "অফারে কি মাসিক বেতন পরিষ্কার লেখা আছে?"}
            </span>
            <ChoiceButtons en={en} value={salaryClear} onChange={setSalaryClear} />
          </div>

          <div className="offer-question">
            <span>
              {en
                ? "Are the employer's name and address included?"
                : "নিয়োগদাতা কোম্পানির নাম ও ঠিকানা কি দেওয়া আছে?"}
            </span>
            <ChoiceButtons
              en={en}
              value={employerListed}
              onChange={setEmployerListed}
            />
          </div>

          <div className="offer-question">
            <span>
              {en
                ? "Did they give you a written contract to review?"
                : "তারা কি আপনাকে পড়ার জন্য লিখিত চুক্তিপত্র দিয়েছে?"}
            </span>
            <ChoiceButtons
              en={en}
              value={writtenContract}
              onChange={setWrittenContract}
            />
          </div>
        </div>

        <Button onClick={evaluate} icon="search" disabled={!canEvaluate}>
          {en ? "Check offer for red flags" : "অফারের ঝুঁকি দেখুন"}
        </Button>
      </Page>
    );
  }

  const speechText = buildSpeechText([
    title,
    subtitle,
    ...reasons.map(([, rTitle, rDesc]) => `${rTitle}. ${rDesc}`),
  ]);
  const shareText = `${en ? "Provash Shield — Offer Check" : "প্রবাস শিল্ড — অফার পরীক্ষা"}\n${title}\n${subtitle}\n${reasons.map(([, rTitle]) => `- ${rTitle}`).join("\n")}\n${en ? "Probash Bondhu Helpline: 16135" : "প্রবাসবন্ধু হেল্পলাইন: ১৬১৩৫"}`;

  return (
    <ResultShell
      en={en}
      go={go}
      type={resultType}
      title={title}
      subtitle={subtitle}
      speechText={speechText}
      shareText={shareText}
      tts={tts}
      onCheckAnother={() => {
        setStage("form");
        setSalaryClear(null);
        setEmployerListed(null);
        setWrittenContract(null);
        setFeeAsked("");
      }}
    >
      {reasons.length > 0 ? (
        <div className="reason-list">
          <h3>{en ? "Why we flagged it" : "কেন সতর্ক করা হয়েছে"}</h3>
          {reasons.map(([icon, rTitle, desc, rule]) => (
            <article className="reason-card" key={rTitle}>
              <span>
                <Icon name={icon} />
              </span>
              <div>
                <h4>{rTitle}</h4>
                <p>{desc}</p>
                <small>{rule}</small>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="result-card no-flags">
          <Icon name="check" />
          <div>
            <h3>
              {en
                ? "Basic offer items are present"
                : "অফারের মৌলিক তথ্যগুলো দেওয়া আছে"}
            </h3>
            <p>
              {en
                ? "Always confirm the agency licence and visa before paying."
                : "টাকা দেওয়ার আগে অবশ্যই এজেন্সির লাইসেন্স ও ভিসা যাচাই করুন।"}
            </p>
          </div>
        </section>
      )}
      {reasons.length > 0 && (
        <div className="danger-advice">
          <Icon name="warning" size={30} />
          <div>
            <h3>{en ? "Pause before paying" : "এখনই টাকা দেবেন না"}</h3>
            <p>
              {en
                ? "Ask for a corrected written offer and call 16135 if unsure."
                : "সঠিক তথ্যসহ লিখিত অফার চান এবং সন্দেহ হলে ১৬১৩৫ নম্বরে কল করুন।"}
            </p>
          </div>
        </div>
      )}
    </ResultShell>
  );
}

function StepIndicator({ step, en }: { step: number; en: boolean }) {
  return (
    <div className="steps">
      {[1, 2, 3].map((n) => (
        <div key={n} className={n <= step ? "active" : ""}>
          <span>{n < step ? <Icon name="check" size={16} /> : n}</span>
          <small>
            {en
              ? ["Who", "What", "Proof"][n - 1]
              : ["কার কথা", "কি হয়েছে", "প্রমাণ"][n - 1]}
          </small>
        </div>
      ))}
    </div>
  );
}

function Report({
  en,
  go,
  tts,
  onSubmitted,
}: {
  en: boolean;
  go: (s: Screen) => void;
  tts: SpeakController;
  onSubmitted: (report: StoredReport) => void;
}) {
  const [step, setStep] = useState(1);
  const [anonymous, setAnonymous] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [story, setStory] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const proofRef = useRef<HTMLInputElement>(null);

  const handleProofSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (file) setProofFile(file);
  };

  const handleSubmit = () => {
    const record: StoredReport = {
      reportId: generateReportId(),
      createdAt: new Date().toISOString(),
      name: name.trim() || (en ? "Not specified" : "উল্লেখ করা হয়নি"),
      phone: phone.trim(),
      story: story.trim(),
      fileName: proofFile?.name ?? null,
      anonymous,
      syncStatus: "LOCAL_POC",
    };
    const existing = loadStorage<StoredReport[]>(REPORTS_KEY, []);
    saveStorage(REPORTS_KEY, [record, ...existing].slice(0, 20));
    onSubmitted(record);
    go("reportDone");
  };

  return (
    <Page className="report-page">
      <div className="page-intro">
        <span className="step-pill">
          {en ? "Private report" : "গোপন রিপোর্ট"}
        </span>
        <h2>
          {en ? "Tell us what happened" : "কি হয়েছে আমাদের জানান"}
        </h2>
        <p>{en ? "This takes about 2 minutes." : "সময় লাগবে প্রায় ২ মিনিট।"}</p>
      </div>
      <StepIndicator step={step} en={en} />
      <section className="form-card">
        {step === 1 && (
          <>
            <h3>
              {en ? "Who contacted you?" : "কে আপনার সাথে যোগাযোগ করেছে?"}
            </h3>
            <InputField
              en={en}
              label={en ? "Agency or person's name" : "এজেন্সি বা ব্যক্তির নাম"}
              value={name}
              onChange={setName}
              placeholder={en ? "Write a name" : "নাম লিখুন"}
              tts={tts}
              speakId="report-name"
            />
            <InputField
              en={en}
              label={en ? "Phone number" : "ফোন নম্বর"}
              value={phone}
              onChange={setPhone}
              inputType="tel"
              placeholder="01XXXXXXXXX"
              tts={tts}
              speakId="report-phone"
            />
          </>
        )}
        {step === 2 && (
          <>
            <h3>{en ? "What happened?" : "কি হয়েছিল?"}</h3>
            <InputField
              en={en}
              label={en ? "Tell us in your own words" : "সহজ ভাষায় লিখুন"}
              value={story}
              onChange={setStory}
              multiline
              placeholder={
                en
                  ? "For example: They asked for money…"
                  : "যেমন: তারা আমার কাছে টাকা চেয়েছে…"
              }
            />
          </>
        )}
        {step === 3 && (
          <>
            <h3>
              {en ? "Add proof (optional)" : "প্রমাণ যোগ করুন (ইচ্ছা হলে)"}
            </h3>
            <input
              ref={proofRef}
              type="file"
              accept="image/*,.pdf"
              hidden
              onChange={handleProofSelect}
            />
            <button
              type="button"
              className="upload-box"
              onClick={() => proofRef.current?.click()}
            >
              <span>
                <Icon name={proofFile ? "check" : "camera"} size={32} />
              </span>
              <strong>
                {proofFile
                  ? proofFile.name
                  : en
                    ? "Photo of receipt or offer letter"
                    : "রসিদ বা অফার লেটারের ছবি"}
              </strong>
              <small>
                {proofFile
                  ? `${Math.max(1, Math.round(proofFile.size / 1024))} KB · ${en ? "Tap to change file" : "ফাইল বদলাতে চাপ দিন"}`
                  : en
                    ? "Take a photo or choose a file (JPG, PNG, PDF)"
                    : "ছবি তুলুন বা ফাইল বেছে নিন (JPG, PNG, PDF)"}
              </small>
            </button>
            {proofFile && (
              <button
                type="button"
                className="remove-file-btn"
                onClick={() => setProofFile(null)}
              >
                <Icon name="close" size={16} />
                {en ? "Remove attached file" : "ফাইলটি সরান"}
              </button>
            )}
            <div className="privacy-row">
              <Icon name="lock" />
              <div>
                <strong>
                  {en ? "Your name stays private" : "আপনার নাম গোপন থাকবে"}
                </strong>
                <small>
                  {en
                    ? "Report without sharing your identity"
                    : "পরিচয় না জানিয়ে রিপোর্ট করুন"}
                </small>
              </div>
              <button
                type="button"
                aria-label="Anonymous reporting"
                aria-pressed={anonymous}
                onClick={() => setAnonymous(!anonymous)}
                className={`switch ${anonymous ? "on" : ""}`}
              >
                <i />
              </button>
            </div>
          </>
        )}
      </section>
      <div className="form-actions">
        {step > 1 && (
          <Button variant="ghost" onClick={() => setStep(step - 1)}>
            {en ? "Back" : "পেছনে"}
          </Button>
        )}
        <Button
          icon={step === 3 ? "shield" : "arrow"}
          onClick={() => (step === 3 ? handleSubmit() : setStep(step + 1))}
        >
          {step === 3
            ? en
              ? "Send report"
              : "রিপোর্ট জমা দিন"
            : en
              ? "Continue"
              : "পরের ধাপ"}
        </Button>
      </div>
    </Page>
  );
}

function ReportDone({
  en,
  go,
  report,
}: {
  en: boolean;
  go: (s: Screen) => void;
  report: StoredReport | null;
}) {
  const refId = report?.reportId ?? generateReportId();
  return (
    <Page className="center-page">
      <StatusIcon type="good" />
      <span className="eyebrow">
        {en ? "REPORT RECEIVED" : "রিপোর্ট পেয়েছি"}
      </span>
      <h2>{en ? "Thank you" : "ধন্যবাদ"}</h2>
      <p>
        {en
          ? `Your report has been saved locally (PoC). Reference ID: ${refId}.`
          : `আপনার রিপোর্ট সংরক্ষণ করা হয়েছে। আপনার রেফারেন্স নম্বর: ${refId}।`}
      </p>
      {report?.fileName && (
        <p className="report-meta">
          {en ? `Attached file: ${report.fileName}` : `সংযুক্ত ফাইল: ${report.fileName}`}
        </p>
      )}
      <div className="notice">
        <Icon name="lock" />
        <p>
          <strong>
            {en ? "Your identity is safe" : "আপনার পরিচয় নিরাপদ"}
          </strong>
          {en
            ? "We will not share your name. For urgent cases, call Probash Bondhu at 16135."
            : "আমরা আপনার নাম প্রকাশ করব না। জরুরি সাহায্যের জন্য প্রবাসবন্ধু ১৬১৩৫ নম্বরে কল করুন।"}
        </p>
      </div>
      <div className="stack-actions">
        <Button onClick={() => go("help")} variant="secondary" icon="phone">
          {en ? "Call official helpline" : "সরকারি হেল্পলাইনে কল করুন"}
        </Button>
        <Button onClick={() => go("home")} icon="home">
          {en ? "Back to home" : "হোমে ফিরুন"}
        </Button>
      </div>
    </Page>
  );
}

function Help({ en }: { en: boolean }) {
  return (
    <Page>
      <div className="page-intro">
        <span className="step-pill">
          {en ? "Verified helplines" : "যাচাইকৃত হেল্পলাইন"}
        </span>
        <h2>{en ? "Help and contacts" : "সাহায্য ও যোগাযোগ"}</h2>
        <p>
          {en
            ? "Tap any verified government helpline below to open your phone dialer."
            : "সরাসরি কল করতে নিচের যেকোনো সরকারি হেল্পলাইন কার্ডে চাপ দিন।"}
        </p>
      </div>
      <div className="contact-list">
        {VERIFIED_HELPLINES.map((item) => (
          <article className="contact-card-wrap" key={item.id}>
            <a className="contact-card" href={`tel:${item.phone}`}>
              <span>
                <Icon name="phone" />
              </span>
              <div>
                <div className="contact-header">
                  <h3>{en ? item.nameEn : item.nameBn}</h3>
                  <span className="helpline-badge">
                    {en ? item.badgeEn : item.badgeBn}
                  </span>
                </div>
                <p>{en ? item.descEn : item.descBn}</p>
                <small>
                  {en
                    ? `Tap to call ${item.displayPhone}`
                    : `কল করতে চাপ দিন: ${item.displayPhone}`}
                </small>
              </div>
              <Icon name="chevron" />
            </a>
            {item.abroadPhone && (
              <a
                className="abroad-call-link"
                href={`tel:${item.abroadPhone}`}
              >
                <Icon name="phone" size={16} />
                {en
                  ? `Calling from abroad? Call ${item.abroadPhone}`
                  : `বিদেশ থেকে কল করছেন? কল করুন ${item.abroadPhone}`}
              </a>
            )}
          </article>
        ))}
      </div>
      <div className="notice">
        <Icon name="shield" />
        <p>
          <strong>
            {en ? "Official Bangladesh helplines" : "সরকারি হেল্পলাইন নম্বর"}
          </strong>
          {en
            ? "Shortcodes (16135, 999, 16430, 106, 333) work directly from Bangladesh SIM cards."
            : "শর্টকোড নম্বরগুলো (১৬১৩৫, ৯৯৯, ১৬৪৩০, ১০৬, ৩৩৩) বাংলাদেশের সিম থেকে সরাসরি কাজ করে।"}
        </p>
      </div>
    </Page>
  );
}

function History({
  en,
  go,
  entries,
  onSelectCheck,
  onClear,
}: {
  en: boolean;
  go: (s: Screen) => void;
  entries: HistoryEntry[];
  onSelectCheck: (c: Check, target: Screen) => void;
  onClear: () => void;
}) {
  return (
    <Page>
      <div className="page-intro">
        <span className="step-pill">
          {en ? "Saved on this device only" : "শুধু আপনার ফোনে সংরক্ষিত"}
        </span>
        <h2>{en ? "Past checks" : "আগের যাচাই"}</h2>
        <p>
          {en
            ? "Your recent agency, visa, and job offer checks appear here."
            : "আপনার সাম্প্রতিক এজেন্সি, ভিসা ও অফার যাচাইয়ের তালিকা এখানে দেখা যাবে।"}
        </p>
      </div>

      {entries.length === 0 ? (
        <section className="result-card empty-history">
          <Icon name="clock" size={34} />
          <h3>{en ? "No checks saved yet" : "এখনো কোনো যাচাই সংরক্ষিত নেই"}</h3>
          <p>
            {en
              ? "When you verify an agency, visa, or offer, it will show up here for easy reference."
              : "আপনি এজেন্সি, ভিসা বা অফার যাচাই করলে সেটি এখানে সংরক্ষিত থাকবে।"}
          </p>
          <Button onClick={() => go("confirm")} icon="search">
            {en ? "Start a check" : "যাচাই শুরু করুন"}
          </Button>
        </section>
      ) : (
        <>
          <div className="history-list">
            {entries.map((entry) => (
              <button
                type="button"
                key={entry.id}
                onClick={() => {
                  if (entry.savedCheck) {
                    onSelectCheck(entry.savedCheck, entry.target);
                  } else {
                    go(entry.target);
                  }
                }}
                className="history-card"
              >
                <StatusIcon type={entry.type} small />
                <div>
                  <small>{formatDate(entry.createdAt, en)}</small>
                  <h3>{entry.title}</h3>
                  <Badge type={entry.type}>
                    {en ? entry.badgeEn : entry.badgeBn}
                  </Badge>
                </div>
                <Icon name="chevron" />
              </button>
            ))}
          </div>
          <div className="history-clear">
            <Button variant="ghost" icon="trash" onClick={onClear}>
              {en ? "Clear history" : "ইতিহাস মুছে ফেলুন"}
            </Button>
          </div>
        </>
      )}
    </Page>
  );
}

function How({ en, go }: { en: boolean; go: (s: Screen) => void }) {
  const steps: [IconName, string, string][] = [
    [
      "edit",
      en ? "Enter details" : "তথ্য লিখুন",
      en
        ? "Give us the agency name and licence number."
        : "এজেন্সির নাম ও লাইসেন্স নম্বর দিন।",
    ],
    [
      "search",
      en ? "We check records" : "আমরা তালিকা দেখি",
      en
        ? "We compare it with official public records."
        : "সরকারি উন্মুক্ত তথ্যের সাথে মিলিয়ে দেখি।",
    ],
    [
      "shield",
      en ? "Get a clear answer" : "সহজ উত্তর পান",
      en
        ? "See the result and the reasons in plain words."
        : "ফলাফল ও কারণ সহজ ভাষায় দেখুন।",
    ],
  ];
  return (
    <Page>
      <div className="page-intro">
        <span className="step-pill">
          {en ? "Simple and clear" : "সহজ ও পরিষ্কার"}
        </span>
        <h2>{en ? "How it works" : "কিভাবে কাজ করে"}</h2>
        <p>
          {en
            ? "Three steps before you pay."
            : "টাকা দেওয়ার আগে মাত্র তিন ধাপ।"}
        </p>
      </div>
      <div className="how-steps">
        {steps.map(([icon, title, desc], i) => (
          <article key={title}>
            <span className="number">{i + 1}</span>
            <span className="how-icon">
              <Icon name={icon} size={31} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="notice">
        <Icon name="help" />
        <p>
          <strong>{en ? "An honest note" : "সত্য কথা"}</strong>
          {en
            ? "We use official public records. Results are help, not a guarantee."
            : "আমরা সরকারি উন্মুক্ত তথ্য ব্যবহার করি। ফলাফল সাহায্য করে, নিশ্চয়তা দেয় না।"}
        </p>
      </div>
      <Button onClick={() => go("confirm")} icon="search">
        {en ? "Start a check" : "যাচাই শুরু করুন"}
      </Button>
    </Page>
  );
}

type VisaStage =
  | "intro"
  | "sticker"
  | "confirm"
  | "physical"
  | "behavior"
  | "result";

function PrivacyNote({ en }: { en: boolean }) {
  return (
    <div className="privacy-note">
      <Icon name="lock" size={19} />
      <span>
        {en
          ? "Your passport details are not saved."
          : "আপনার পাসপোর্টের তথ্য সংরক্ষণ করা হয় না।"}
      </span>
    </div>
  );
}

function VisaCheck({
  en,
  go,
  tts,
  onSaveHistory,
}: {
  en: boolean;
  go: (s: Screen) => void;
  tts: SpeakController;
  onSaveHistory: (entry: HistoryEntry) => void;
}) {
  const [stage, setStage] = useState<VisaStage>("intro");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [matches, setMatches] = useState([true, true, true, true]);
  const [physical, setPhysical] = useState<Answer[]>([null, null, null, null]);
  const [behavior, setBehavior] = useState<Answer[]>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const [question, setQuestion] = useState(0);
  const [resultSource, setResultSource] = useState<"sticker" | "behavior">(
    "sticker",
  );
  const [mrz, setMrz] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [visaError, setVisaError] = useState("");
  const [copied, setCopied] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  const physicalChecks = [
    [
      en ? "Hologram changes when tilted" : "কাত করলে হলোগ্রাম বদলায়",
      en
        ? "Slowly tilt the sticker under a light."
        : "আলোর নিচে স্টিকারটি ধীরে কাত করুন।",
      "spark",
    ],
    [
      en ? "Letters and ink look sharp" : "লেখা ও কালি পরিষ্কার",
      en
        ? "Look for fuzzy edges or uneven printing."
        : "লেখার ধার ঝাপসা বা কালি অসমান কি না দেখুন।",
      "ink",
    ],
    [
      en ? "Fine background pattern is visible" : "পেছনের সূক্ষ্ম নকশা দেখা যায়",
      en
        ? "The pattern should be clear, not like a flat copy."
        : "নকশা পরিষ্কার হওয়া উচিত, ফটোকপির মতো নয়।",
      "pattern",
    ],
    [
      en ? "The dates make sense together" : "তারিখগুলো একে অন্যের সাথে মেলে",
      en
        ? "Issue, entry and expiry dates should be in a sensible order."
        : "ইস্যু, প্রবেশ ও মেয়াদ শেষের তারিখ ঠিক ক্রমে থাকা উচিত।",
      "calendar",
    ],
  ];

  const behaviorQuestions = [
    [
      en
        ? "Did the agent say biometrics are not needed?"
        : "এজেন্ট কি বলেছে বায়োমেট্রিক লাগবে না?",
      en
        ? "Most visa processes require you to attend biometrics."
        : "বেশিরভাগ ভিসার জন্য নিজে গিয়ে বায়োমেট্রিক দিতে হয়।",
    ],
    [
      en
        ? "Did they refuse to give an appointment receipt?"
        : "তারা কি অ্যাপয়েন্টমেন্টের রসিদ দেয়নি?",
      en
        ? "You should normally receive written appointment proof."
        : "সাধারণত অ্যাপয়েন্টমেন্টের লিখিত প্রমাণ পাওয়ার কথা।",
    ],
    [
      en
        ? "Did they refuse access to the tracking login?"
        : "তারা কি ট্র্যাকিং লগইন দিতে অস্বীকার করেছে?",
      en
        ? "You should be able to follow your own application."
        : "নিজের আবেদন আপনি নিজেই দেখতে পারা উচিত।",
    ],
    [
      en
        ? "Did they ask for cash or payment to an unknown account?"
        : "তারা কি নগদ বা অচেনা হিসাবে টাকা চেয়েছে?",
      en
        ? "Untraceable payments are hard to recover."
        : "যে টাকা খুঁজে বের করা যায় না, তা ফেরত পাওয়া কঠিন।",
    ],
    [
      en
        ? "Did they claim to have an “inside man”?"
        : "তারা কি ‘ভেতরের লোক’ থাকার কথা বলেছে?",
      en
        ? "Embassy decisions cannot be guaranteed by an agent."
        : "কোনো এজেন্ট দূতাবাসের সিদ্ধান্ত নিশ্চিত করতে পারে না।",
    ],
  ];

  const netError = en
    ? "Could not reach the server. Please try again."
    : "সার্ভারে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।";

  const readLines = async () => {
    setBusy(true);
    setVisaError("");
    try {
      setMrz(await checkMrz(line1, line2));
      setStage("confirm");
    } catch {
      setVisaError(netError);
    } finally {
      setBusy(false);
    }
  };

  const scanPhoto = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setVisaError("");
    try {
      const r = await analyzeVisaImage(file);
      if (r.extracted) {
        setLine1(r.extracted.line1);
        setLine2(r.extracted.line2);
      } else {
        setVisaError(
          en
            ? "We could not read the code lines. Retake the photo or type them."
            : "কোড লাইন পড়া যায়নি। আবার ছবি তুলুন বা নিজে লিখুন।",
        );
      }
    } catch {
      setVisaError(netError);
    } finally {
      setBusy(false);
    }
  };

  const updatePhysical = (index: number, answer: Answer) =>
    setPhysical(physical.map((item, i) => (i === index ? answer : item)));

  const computeResultType = (
    source: "sticker" | "behavior",
    nextBehavior: Answer[] = behavior,
  ): "good" | "careful" | "danger" => {
    const pFlags = physical.filter((a) => a === "no").length;
    const pUnsure = physical.filter((a) => a === "unsure").length;
    const bFlags = nextBehavior.filter((a) => a === "yes").length;
    const mFlags = matches.filter((m) => !m).length;
    const sFlags = source === "sticker" && mrz ? mrz.flags : [];
    const sWarn = sFlags.filter((f) => f.severity === "warning").length;
    const sCaution = sFlags.length - sWarn;
    const flags = source === "behavior" ? bFlags : pFlags + mFlags + sWarn;
    const unsure = source === "behavior" ? 0 : pUnsure + sCaution;
    return sWarn > 0 || flags >= 2
      ? "danger"
      : flags === 1 || unsure > 0
        ? "careful"
        : "good";
  };

  const logVisaHistory = (
    source: "sticker" | "behavior",
    type: "good" | "careful" | "danger",
  ) => {
    onSaveHistory({
      id: `visa-${Date.now()}`,
      createdAt: new Date().toISOString(),
      kind: "visa",
      title:
        source === "sticker"
          ? en
            ? "Visa sticker check"
            : "ভিসা স্টিকার যাচাই"
          : en
            ? "Agent behavior check"
            : "এজেন্টের আচরণ যাচাই",
      badgeEn:
        type === "danger"
          ? "Warning"
          : type === "careful"
            ? "Be careful"
            : "No problems",
      badgeBn:
        type === "danger"
          ? "সতর্কতা"
          : type === "careful"
            ? "সাবধান"
            : "সমস্যা নেই",
      type,
      target: "visa",
    });
  };

  const chooseBehavior = (answer: Answer) => {
    tts.stop();
    const next = behavior.map((item, i) => (i === question ? answer : item));
    setBehavior(next);
    if (question < behaviorQuestions.length - 1) {
      setQuestion(question + 1);
    } else {
      const rType = computeResultType("behavior", next);
      logVisaHistory("behavior", rType);
      setResultSource("behavior");
      setStage("result");
    }
  };

  const serverFlags = resultSource === "sticker" && mrz ? mrz.flags : [];
  const mismatchFlags = matches.filter((match) => !match).length;
  const resultType = computeResultType(resultSource);
  const resultTitle =
    resultType === "danger"
      ? en
        ? "Warning signs found"
        : "ঝুঁকির লক্ষণ পাওয়া গেছে"
      : resultType === "careful"
        ? en
          ? "Be careful"
          : "সাবধান থাকুন"
        : en
          ? "No problems found"
          : "কোনো সমস্যা পাওয়া যায়নি";

  if (stage === "intro") {
    return (
      <Page className="visa-page">
        <section className="visa-intro">
          <span className="visa-shield">
            <Icon name="document" size={38} />
          </span>
          <span className="eyebrow">{en ? "VISA CHECK" : "ভিসা যাচাই"}</span>
          <h2>{en ? "Look for warning signs" : "ঝুঁকির লক্ষণ খুঁজুন"}</h2>
          <p>
            {en
              ? "We can help you inspect a visa sticker and the agent's behavior."
              : "ভিসার স্টিকার ও এজেন্টের আচরণে ঝুঁকির লক্ষণ আছে কি না দেখুন।"}
          </p>
        </section>
        <div className="honest-warning">
          <Icon name="warning" size={27} />
          <p>
            <strong>
              {en
                ? "Not proof of validity"
                : "এটি ভিসার বৈধতার প্রমাণ নয়"}
            </strong>
            {en
              ? "Confirm with the embassy or official visa center."
              : "শুধু দূতাবাস বা সরকারি ভিসা কেন্দ্র এটি নিশ্চিত করতে পারে।"}
          </p>
        </div>
        <div className="visa-routes">
          <button type="button" onClick={() => setStage("sticker")}>
            <span>
              <Icon name="search" size={30} />
            </span>
            <div>
              <strong>{en ? "Check the sticker" : "স্টিকার যাচাই করুন"}</strong>
              <small>
                {en
                  ? "Read the code and inspect the print"
                  : "কোড পড়ুন ও ছাপা দেখুন"}
              </small>
            </div>
            <Icon name="chevron" />
          </button>
          <button
            type="button"
            onClick={() => {
              setQuestion(0);
              setStage("behavior");
            }}
          >
            <span>
              <Icon name="user" size={30} />
            </span>
            <div>
              <strong>
                {en
                  ? "Check the agent's behavior"
                  : "এজেন্টের আচরণ যাচাই করুন"}
              </strong>
              <small>
                {en
                  ? "Answer 5 simple questions"
                  : "৫টি সহজ প্রশ্নের উত্তর দিন"}
              </small>
            </div>
            <Icon name="chevron" />
          </button>
        </div>
        <PrivacyNote en={en} />
      </Page>
    );
  }

  if (stage === "sticker") {
    const updateLine = (setter: (value: string) => void) => (value: string) =>
      setter(value.toUpperCase().replace(/[^A-Z0-9<]/g, "").slice(0, 44));
    const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      scanPhoto(file);
    };
    return (
      <Page className="visa-page">
        <div className="page-intro">
          <span className="step-pill">
            {en ? "Sticker · Step 1 of 3" : "স্টিকার · ৩টির মধ্যে ধাপ ১"}
          </span>
          <h2>
            {en
              ? "Enter the two code lines"
              : "নিচের দুইটি কোড লাইন লিখুন"}
          </h2>
          <p>
            {en
              ? "Find them at the bottom of the visa sticker."
              : "ভিসা স্টিকারের একদম নিচে লাইন দুইটি পাবেন।"}
          </p>
        </div>
        <button
          type="button"
          className="scan-card"
          onClick={() => cameraRef.current?.click()}
          disabled={busy}
        >
          <span>
            <Icon name="camera" size={30} />
          </span>
          <div>
            <strong>
              {busy
                ? en
                  ? "Scanning photo…"
                  : "ছবি স্ক্যান হচ্ছে…"
                : en
                  ? "Scan with camera"
                  : "ক্যামেরা দিয়ে স্ক্যান করুন"}
            </strong>
            <small>
              {en
                ? "Take a clear photo of the bottom two lines"
                : "নিচের দুইটি লাইনের পরিষ্কার ছবি তুলুন"}
            </small>
          </div>
          <Icon name="chevron" />
        </button>
        <button
          type="button"
          className="scan-card"
          onClick={() => uploadRef.current?.click()}
          disabled={busy}
        >
          <span>
            <Icon name="upload" size={30} />
          </span>
          <div>
            <strong>{en ? "Upload photo" : "ছবি আপলোড করুন"}</strong>
            <small>
              {en
                ? "Choose a saved visa photo from gallery"
                : "গ্যালারি থেকে ভিসার ছবি বেছে নিন"}
            </small>
          </div>
          <Icon name="chevron" />
        </button>
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={handleFileSelect}
        />
        <input
          ref={uploadRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleFileSelect}
        />
        <div className="or-divider">
          <span>{en ? "or type below" : "অথবা নিচে লিখুন"}</span>
        </div>
        <section className="mrz-card">
          <label>
            <span>
              {en ? "Line 1" : "লাইন ১"} <b>{line1.length}/44</b>
            </span>
            <textarea
              value={line1}
              onChange={(event) => updateLine(setLine1)(event.target.value)}
              rows={2}
              spellCheck={false}
            />
          </label>
          <label>
            <span>
              {en ? "Line 2" : "লাইন ২"} <b>{line2.length}/44</b>
            </span>
            <textarea
              value={line2}
              onChange={(event) => updateLine(setLine2)(event.target.value)}
              rows={2}
              spellCheck={false}
            />
          </label>
          <p>
            <Icon name="help" size={17} />
            {en
              ? "Use the < symbol where you see it."
              : "যেখানে < চিহ্ন আছে, সেটিও লিখুন।"}
          </p>
        </section>
        <PrivacyNote en={en} />
        {visaError && (
          <p role="alert" className="demo-hint">
            {visaError}
          </p>
        )}
        <Button
          onClick={readLines}
          icon="arrow"
          disabled={!line1 || !line2 || busy}
        >
          {en ? "Read these lines" : "লাইন দুইটি পড়ুন"}
        </Button>
      </Page>
    );
  }

  if (stage === "confirm") {
    const clean = (t: string) =>
      t.replace(/</g, " ").trim().replace(/ +/g, " ");
    const fmt = (t: string) =>
      /^[0-9]{6}$/.test(t)
        ? `${t.slice(4, 6)}/${t.slice(2, 4)}/${t.slice(0, 2)}`
        : t;
    const fields = [
      [
        en ? "Visa number" : "ভিসা নম্বর",
        line2.slice(0, 9).replace(/</g, "") || "-",
      ],
      [en ? "Name" : "নাম", clean(line1.slice(5)) || "-"],
      [
        en ? "Date of birth (DD/MM/YY)" : "জন্মতারিখ (দিন/মাস/বছর)",
        fmt(line2.slice(13, 19)),
      ],
      [
        en ? "Visa expiry (DD/MM/YY)" : "ভিসার মেয়াদ (দিন/মাস/বছর)",
        fmt(line2.slice(21, 27)),
      ],
    ];
    return (
      <Page className="visa-page">
        <div className="page-intro">
          <span className="step-pill">
            {en ? "Sticker · Step 2 of 3" : "স্টিকার · ৩টির মধ্যে ধাপ ২"}
          </span>
          <h2>{en ? "Does this match?" : "তথ্যগুলো কি মিলে?"}</h2>
          <p>
            {en
              ? "Compare each item with your passport and sticker."
              : "পাসপোর্ট ও স্টিকারের সাথে প্রতিটি তথ্য মিলিয়ে দেখুন।"}
          </p>
        </div>
        <div className="match-list">
          {fields.map(([label, value], index) => (
            <article key={label}>
              <div>
                <small>{label}</small>
                <strong>{value}</strong>
              </div>
              <button
                type="button"
                className={matches[index] ? "match-toggle on" : "match-toggle"}
                onClick={() =>
                  setMatches(
                    matches.map((item, i) => (i === index ? !item : item)),
                  )
                }
              >
                <span>
                  {matches[index]
                    ? en
                      ? "Matches"
                      : "মিলেছে"
                    : en
                      ? "Doesn't match"
                      : "মেলেনি"}
                </span>
                <i>
                  <Icon
                    name={matches[index] ? "check" : "close"}
                    size={17}
                  />
                </i>
              </button>
            </article>
          ))}
        </div>
        <PrivacyNote en={en} />
        <div className="stack-actions">
          <Button onClick={() => setStage("physical")} icon="arrow">
            {en ? "Next: inspect sticker" : "পরের ধাপ: স্টিকার দেখুন"}
          </Button>
          <Button onClick={() => setStage("sticker")} variant="ghost">
            {en ? "Edit code lines" : "কোড লাইন বদলান"}
          </Button>
        </div>
      </Page>
    );
  }

  if (stage === "physical") {
    return (
      <Page className="visa-page">
        <div className="page-intro">
          <span className="step-pill">
            {en ? "Sticker · Step 3 of 3" : "স্টিকার · ৩টির মধ্যে ধাপ ৩"}
          </span>
          <h2>
            {en
              ? "Look closely at the sticker"
              : "স্টিকারটি ভালো করে দেখুন"}
          </h2>
          <p>
            {en
              ? "Answer what you can. “Not sure” is okay."
              : "যা বুঝতে পারেন উত্তর দিন। ‘জানি না’ বলাও ঠিক আছে।"}
          </p>
        </div>
        <div className="physical-list">
          {physicalChecks.map(([title, desc, art], index) => (
            <article key={title}>
              <div className={`check-illustration art-${art}`}>
                <Icon
                  name={
                    index === 0
                      ? "spark"
                      : index === 3
                        ? "calendar"
                        : "document"
                  }
                  size={34}
                />
                <i />
                <i />
              </div>
              <div className="physical-copy">
                <span>{index + 1}/4</span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
              <ChoiceButtons
                en={en}
                value={physical[index]}
                onChange={(answer) => updatePhysical(index, answer)}
              />
            </article>
          ))}
        </div>
        <PrivacyNote en={en} />
        <Button
          disabled={physical.some((answer) => answer === null)}
          onClick={() => {
            const rType = computeResultType("sticker");
            logVisaHistory("sticker", rType);
            setResultSource("sticker");
            setStage("result");
          }}
          icon="shield"
        >
          {en ? "See result" : "ফলাফল দেখুন"}
        </Button>
      </Page>
    );
  }

  if (stage === "behavior") {
    const [qTitle, qDesc] = behaviorQuestions[question];
    const qSpeakId = `behavior-q-${question}`;
    const qSpeaking = tts.speakingId === qSpeakId;
    return (
      <Page className="visa-page behavior-page">
        <div className="quiz-progress">
          <span
            style={{
              width: `${((question + 1) / behaviorQuestions.length) * 100}%`,
            }}
          />
        </div>
        <div className="quiz-count">
          {en
            ? `Question ${question + 1} of 5`
            : `৫টির মধ্যে প্রশ্ন ${question + 1}`}
        </div>
        <section className="quiz-card">
          <span className="quiz-icon">
            <Icon name="user" size={35} />
          </span>
          <h2>{qTitle}</h2>
          <p>{qDesc}</p>
          {tts.supported && (
            <button
              type="button"
              className={`read-question ${qSpeaking ? "speaking" : ""}`}
              aria-pressed={qSpeaking}
              onClick={() =>
                tts.speak(buildSpeechText([qTitle, qDesc]), {
                  lang: en ? "en-US" : "bn-BD",
                  id: qSpeakId,
                })
              }
            >
              <Icon name="speaker" />
              {qSpeaking
                ? en
                  ? "Stop reading"
                  : "থামান"
                : en
                  ? "Read this aloud"
                  : "প্রশ্নটি শুনুন"}
            </button>
          )}
        </section>
        <div className="quiz-answers">
          <button
            type="button"
            onClick={() => chooseBehavior("yes")}
            className="answer-yes"
          >
            <Icon name="check" />
            <span>
              <strong>{en ? "Yes" : "হ্যাঁ"}</strong>
              <small>{en ? "This happened" : "এটি হয়েছে"}</small>
            </span>
          </button>
          <button type="button" onClick={() => chooseBehavior("no")}>
            <Icon name="close" />
            <span>
              <strong>{en ? "No" : "না"}</strong>
              <small>{en ? "This did not happen" : "এটি হয়নি"}</small>
            </span>
          </button>
        </div>
        {question > 0 && (
          <Button
            variant="ghost"
            onClick={() => {
              tts.stop();
              setQuestion(question - 1);
            }}
          >
            {en ? "Previous question" : "আগের প্রশ্ন"}
          </Button>
        )}
        <PrivacyNote en={en} />
      </Page>
    );
  }

  const reasons =
    resultSource === "behavior"
      ? (behaviorQuestions
          .map((item, index) => (behavior[index] === "yes" ? item : null))
          .filter(Boolean) as string[][])
      : [
          ...(physicalChecks
            .map((item, index) =>
              physical[index] === "no"
                ? [item[0], item[1]]
                : physical[index] === "unsure"
                  ? [
                      en
                        ? `Could not confirm: ${item[0]}`
                        : `নিশ্চিত নয়: ${item[0]}`,
                      en
                        ? "Ask the visa center to check this feature."
                        : "ভিসা কেন্দ্রকে এই বিষয়টি পরীক্ষা করতে বলুন।",
                    ]
                  : null,
            )
            .filter(Boolean) as string[][]),
          ...serverFlags.map((f) => [
            en ? f.title_en : f.title_bn,
            en ? f.reason_en : f.reason_bn,
          ]),
          ...(mismatchFlags > 0
            ? [
                [
                  en ? "Some details do not match" : "কিছু তথ্য মেলেনি",
                  en
                    ? "The sticker code and passport details should be the same."
                    : "স্টিকারের কোড ও পাসপোর্টের তথ্য একই হওয়া উচিত।",
                ],
              ]
            : []),
        ];

  const subtitle = en
    ? "This check looks for common warning signs only."
    : "এই যাচাই শুধু পরিচিত ঝুঁকির লক্ষণ খোঁজে।";
  const notProof = en
    ? "Not proof. Confirm with the embassy or visa center."
    : "এটি প্রমাণ নয়। দূতাবাস বা ভিসা কেন্দ্র থেকে নিশ্চিত হোন।";

  const speechText = buildSpeechText([
    resultTitle,
    subtitle,
    ...reasons.map(([rTitle, rDesc]) => `${rTitle}. ${rDesc}`),
    notProof,
  ]);

  const shareText = `${en ? "Provash Shield — Visa Check" : "প্রবাস শিল্ড — ভিসা যাচাই"}\n${resultTitle}\n${subtitle}\n${reasons.map(([rTitle]) => `- ${rTitle}`).join("\n")}\n${notProof}\n${en ? "Probash Bondhu Helpline: 16135" : "প্রবাসবন্ধু হেল্পলাইন: ১৬১৩৫"}`;

  const listening = tts.speakingId === "visa-result";

  return (
    <Page className="result-page visa-result">
      <section className={`result-hero result-${resultType}`}>
        <StatusIcon type={resultType} />
        <span className="eyebrow">
          {resultType === "danger"
            ? en
              ? "WARNING"
              : "সতর্কতা"
            : resultType === "careful"
              ? en
                ? "BE CAREFUL"
                : "সাবধান"
              : en
                ? "NO PROBLEMS FOUND"
                : "সমস্যা পাওয়া যায়নি"}
        </span>
        <h2>{resultTitle}</h2>
        <p>{subtitle}</p>
      </section>
      {reasons.length > 0 ? (
        <div className="reason-list">
          <h3>
            {en ? "What needs attention" : "যে বিষয়গুলো খেয়াল করবেন"}
          </h3>
          {reasons.map(([rTitle, desc], index) => (
            <article className="reason-card" key={`${rTitle}-${index}`}>
              <span>
                <Icon name={resultType === "danger" ? "warning" : "help"} />
              </span>
              <div>
                <h4>{rTitle}</h4>
                <p>{desc}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="result-card no-flags">
          <Icon name="check" />
          <div>
            <h3>
              {en
                ? "Your answers did not show a common warning sign"
                : "আপনার উত্তরে পরিচিত কোনো ঝুঁকি ধরা পড়েনি"}
            </h3>
            <p>{notProof}</p>
          </div>
        </section>
      )}
      <div className="honest-warning">
        <Icon name="warning" size={27} />
        <p>
          <strong>{en ? "Not proof" : "এটি প্রমাণ নয়"}</strong>
          {en
            ? "Confirm with the embassy or visa center."
            : "দূতাবাস বা ভিসা কেন্দ্র থেকে নিশ্চিত হোন।"}
        </p>
      </div>
      <PrivacyNote en={en} />
      <div className="visa-result-actions">
        <Button
          variant="secondary"
          icon="speaker"
          disabled={!tts.supported}
          ariaPressed={listening}
          onClick={() =>
            tts.speak(speechText, {
              lang: en ? "en-US" : "bn-BD",
              id: "visa-result",
            })
          }
        >
          {listening ? (en ? "Stop" : "থামান") : en ? "Listen" : "শুনুন"}
        </Button>
        <Button
          variant="secondary"
          icon="share"
          onClick={async () => {
            const outcome = await shareTextSummary(
              shareText,
              en ? "Provash Shield Visa Check" : "প্রবাস শিল্ড ভিসা যাচাই",
            );
            if (outcome === "copied") {
              setCopied(true);
              setTimeout(() => setCopied(false), 2500);
            }
          }}
        >
          {copied ? (en ? "Copied!" : "কপি হয়েছে!") : en ? "Share" : "শেয়ার"}
        </Button>
        <Button variant="danger" icon="report" onClick={() => go("report")}>
          {en ? "Report" : "রিপোর্ট দিন"}
        </Button>
        <Button variant="secondary" icon="phone" onClick={() => go("help")}>
          {en ? "Get help" : "সাহায্য নিন"}
        </Button>
      </div>
      <Button
        variant="ghost"
        onClick={() => {
          tts.stop();
          setStage("intro");
          setMrz(null);
          setLine1("");
          setLine2("");
          setPhysical([null, null, null, null]);
          setBehavior([null, null, null, null, null]);
          setMatches([true, true, true, true]);
        }}
      >
        {en ? "Check another visa" : "আরেকটি ভিসা যাচাই করুন"}
      </Button>
      <ResultFooter en={en} />
    </Page>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [en, setEn] = useState(false);
  const [check, setCheck] = useState<Check>(null);
  const [lastReport, setLastReport] = useState<StoredReport | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    loadStorage<HistoryEntry[]>(HISTORY_KEY, []),
  );
  const isDesktop = useIsDesktop();
  const tts = useSpeak();

  useEffect(() => {
    document.documentElement.lang = en ? "en" : "bn";
    tts.stop();
  }, [en, tts.stop]);

  const addHistory = (entry: HistoryEntry) => {
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      saveStorage(HISTORY_KEY, next);
      return next;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    saveStorage(HISTORY_KEY, []);
  };

  const go = (next: Screen) => {
    tts.stop();
    setScreen(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAgencyChecked = (nextCheck: NonNullable<Check>) => {
    setCheck(nextCheck);
    const status = nextCheck.result.status;
    const type: "good" | "careful" | "danger" =
      status === "verified"
        ? "good"
        : status === "not_found"
          ? "careful"
          : "danger";
    const target: Screen =
      status === "verified"
        ? "verified"
        : status === "not_found"
          ? "notFound"
          : "warning";

    addHistory({
      id: `agency-${Date.now()}`,
      createdAt: new Date().toISOString(),
      kind: "agency",
      title:
        nextCheck.result.agency?.name ||
        nextCheck.name ||
        nextCheck.licence,
      badgeEn:
        status === "verified"
          ? "Verified"
          : status === "not_found"
            ? "Not found"
            : "Warning",
      badgeBn:
        status === "verified"
          ? "যাচাই হয়েছে"
          : status === "not_found"
            ? "পাওয়া যায়নি"
            : "সতর্কতা",
      type,
      target,
      savedCheck: nextCheck,
    });
  };

  const screens: Record<Screen, ReactNode> = {
    home: <Home en={en} go={go} historyCount={history.length} />,
    confirm: (
      <Confirm
        en={en}
        go={go}
        onChecked={handleAgencyChecked}
        tts={tts}
      />
    ),
    verified: <Verified en={en} go={go} check={check} tts={tts} />,
    notFound: <NotFound en={en} go={go} check={check} tts={tts} />,
    warning: <Warning en={en} go={go} check={check} tts={tts} />,
    offer: <Offer en={en} go={go} tts={tts} onSaveHistory={addHistory} />,
    report: (
      <Report
        en={en}
        go={go}
        tts={tts}
        onSubmitted={setLastReport}
      />
    ),
    reportDone: <ReportDone en={en} go={go} report={lastReport} />,
    help: <Help en={en} />,
    history: (
      <History
        en={en}
        go={go}
        entries={history}
        onSelectCheck={(saved, target) => {
          setCheck(saved);
          go(target);
        }}
        onClear={clearHistory}
      />
    ),
    how: <How en={en} go={go} />,
    visa: <VisaCheck en={en} go={go} tts={tts} onSaveHistory={addHistory} />,
  };

  return (
    <div className="app-shell">
      <Header
        title={en ? LABELS[screen][1] : LABELS[screen][0]}
        en={en}
        toggle={() => setEn(!en)}
        screen={screen}
        go={go}
        isDesktop={isDesktop}
      />
      <div className="app-content">{screens[screen]}</div>
      {!isDesktop && <BottomNav screen={screen} go={go} en={en} />}
    </div>
  );
}