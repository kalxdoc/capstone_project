import { useEffect, useRef, useState } from "react";
import { HomeDoodle, type HomeTileId } from "./HomeDoodles";

export type HomeTileTarget = "confirm" | "visa" | "offer" | "report";

type TileConfig = {
  id: HomeTileId;
  target: HomeTileTarget;
  tone?: "amber" | "danger";
  titleEn: string;
  titleBn: string;
  subEn: string;
  subBn: string;
  captionEn: string;
  captionBn: string;
  ctaEn: string;
  ctaBn: string;
};

const TILES: TileConfig[] = [
  {
    id: "agency",
    target: "confirm",
    titleEn: "Check an agency",
    titleBn: "এজেন্সি যাচাই করুন",
    subEn: "Name or licence number",
    subBn: "নাম বা লাইসেন্স নম্বর",
    captionEn: "Match the RL licence number against official public records.",
    captionBn: "সরকারি তালিকার সাথে এজেন্সির লাইসেন্স নম্বর মিলিয়ে দেখুন।",
    ctaEn: "Start",
    ctaBn: "শুরু করুন",
  },
  {
    id: "visa",
    target: "visa",
    titleEn: "Check a visa",
    titleBn: "ভিসা যাচাই করুন",
    subEn: "Sticker and agent warning signs",
    subBn: "স্টিকার ও এজেন্টের ঝুঁকি দেখুন",
    captionEn: "Snap a photo of the visa sticker code lines or check agent conduct.",
    captionBn: "ভিসা স্টিকারের কোড লাইনের ছবি তুলুন বা এজেন্টের আচরণ যাচাই করুন।",
    ctaEn: "Start",
    ctaBn: "শুরু করুন",
  },
  {
    id: "offer",
    target: "offer",
    tone: "amber",
    titleEn: "Check a job offer",
    titleBn: "অফার পরীক্ষা করুন",
    subEn: "Find warning signs",
    subBn: "ঝুঁকির লক্ষণ দেখুন",
    captionEn: "Spot excessive fees, missing employer details, or verbal promises.",
    captionBn: "অতিরিক্ত খরচ, নিয়োগদাতার তথ্যহীনতা বা চুক্তির ঝুঁকি ধরুন।",
    ctaEn: "Start",
    ctaBn: "শুরু করুন",
  },
  {
    id: "report",
    target: "report",
    tone: "danger",
    titleEn: "Report a scam",
    titleBn: "প্রতারণার খবর দিন",
    subEn: "Your name can stay private",
    subBn: "আপনার নাম গোপন থাকবে",
    captionEn: "File a private report with a tracking ID in under 2 minutes.",
    captionBn: "মাত্র ২ মিনিটে গোপনীয়ভাবে রিপোর্ট জমা দিন ও রেফারেন্স নম্বর পান।",
    ctaEn: "Start",
    ctaBn: "শুরু করুন",
  },
];

function TileIcon({ id }: { id: HomeTileId }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      width={28}
      height={28}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {id === "agency" && (
        <>
          <path d="M4 21V7l8-4 8 4v14M2 21h20" />
          <path d="M8 9h2M14 9h2M8 13h2M14 13h2M10 21v-4h4v4" />
        </>
      )}
      {id === "visa" && (
        <>
          <path d="M3 7h4l2-3h6l2 3h4v13H3z" />
          <circle cx="12" cy="13" r="4" />
        </>
      )}
      {id === "offer" && (
        <>
          <path d="M6 2h8l4 4v16H6z" />
          <path d="M14 2v5h5M9 12h6M9 16h6" />
        </>
      )}
      {id === "report" && (
        <>
          <path d="M5 3h11l3 3v15H5z" />
          <path d="M9 9h6M9 13h6M9 17h3" />
        </>
      )}
    </svg>
  );
}

export function InteractiveHomeTiles({
  en,
  go,
}: {
  en: boolean;
  go: (target: HomeTileTarget) => void;
}) {
  const [activeId, setActiveId] = useState<HomeTileId | null>(null);
  const deckRef = useRef<HTMLElement>(null);
  const lastPointerType = useRef<string>("mouse");

  const supportsHover = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    lastPointerType.current !== "touch";

  // Collapse any open tile when tapping outside the deck on mobile
  useEffect(() => {
    const handleOutside = (event: PointerEvent) => {
      if (deckRef.current && !deckRef.current.contains(event.target as Node)) {
        setActiveId(null);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, []);

  const handleTileClick = (tile: TileConfig) => {
    // On touch/mobile: 1st tap expands the tile; 2nd tap (or "Start →" button) opens it
    if (!supportsHover() && activeId !== tile.id) {
      setActiveId(tile.id);
      return;
    }
    go(tile.target);
  };

  return (
    <section
      ref={deckRef}
      className="home-deck"
      aria-label={en ? "Main actions" : "মূল কাজসমূহ"}
      onMouseLeave={() => {
        if (supportsHover()) setActiveId(null);
      }}
    >
      {TILES.map((tile) => {
        const expanded = activeId === tile.id;
        return (
          <div
            key={tile.id}
            role="button"
            tabIndex={0}
            aria-expanded={expanded}
            className={`deck-tile ${tile.tone ? `deck-${tile.tone}` : ""} ${expanded ? "is-expanded" : ""}`}
            onPointerDown={(e) => {
              lastPointerType.current = e.pointerType;
            }}
            onMouseEnter={() => {
              if (supportsHover()) setActiveId(tile.id);
            }}
            onClick={() => handleTileClick(tile)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!expanded) {
                  setActiveId(tile.id);
                } else {
                  go(tile.target);
                }
              }
            }}
          >
            <div className="deck-tile-head">
              <span className="home-action-icon">
                <TileIcon id={tile.id} />
              </span>
              <span className="deck-tile-copy">
                <strong>{en ? tile.titleEn : tile.titleBn}</strong>
                <small>{en ? tile.subEn : tile.subBn}</small>
              </span>
              <span className="deck-chevron" aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </span>
            </div>

            <div className="deck-tile-expand" aria-hidden={!expanded}>
              <div className="deck-tile-expand-inner">
                <div className="deck-doodle-stage">
                  <HomeDoodle kind={tile.id} />
                </div>
                <div className="deck-expand-footer">
                  <p>{en ? tile.captionEn : tile.captionBn}</p>
                  <button
                    type="button"
                    tabIndex={expanded ? 0 : -1}
                    className="deck-start-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      go(tile.target);
                    }}
                  >
                    <span>{en ? tile.ctaEn : tile.ctaBn}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}