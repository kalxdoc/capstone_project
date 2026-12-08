export type HomeTileId = "agency" | "visa" | "offer" | "report";

export function HomeDoodle({ kind }: { kind: HomeTileId }) {
  if (kind === "agency") {
    return (
      <svg
        aria-hidden="true"
        className="home-doodle doodle-agency"
        viewBox="0 0 180 112"
        fill="none"
      >
        {/* Registry card */}
        <rect
          x="18"
          y="16"
          width="112"
          height="80"
          rx="12"
          fill="#ffffff"
          stroke="#0f3d3e"
          strokeWidth="2.5"
        />
        <rect x="30" y="29" width="44" height="8" rx="4" fill="#dcebe6" />
        {/* Licence number pill */}
        <rect
          x="30"
          y="46"
          width="84"
          height="22"
          rx="6"
          fill="#edf6f2"
          stroke="#0f3d3e"
          strokeWidth="1.8"
          strokeDasharray="3 2"
        />
        <text
          x="39"
          y="61"
          fill="#0a2b2c"
          fontSize="11.5"
          fontWeight="800"
          fontFamily="ui-monospace, monospace"
        >
          RL-9001
        </text>
        <rect x="30" y="76" width="54" height="6" rx="3" fill="#d9e1dc" />
        {/* Verified check pop */}
        <g className="doodle-pop">
          <circle cx="128" cy="24" r="14" fill="#0f3d3e" />
          <path
            d="M122 24.5l4 4 8.5-9"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        {/* Magnifying glass scanning RL number */}
        <g className="doodle-scan-glass">
          <circle
            cx="104"
            cy="62"
            r="17"
            fill="#fff8eb"
            fillOpacity="0.65"
            stroke="#c66e12"
            strokeWidth="3"
          />
          <path
            d="M117 75l16 15"
            stroke="#c66e12"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M97 56c2-3 5-4 8-4"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  if (kind === "visa") {
    return (
      <svg
        aria-hidden="true"
        className="home-doodle doodle-visa"
        viewBox="0 0 180 112"
        fill="none"
      >
        {/* Passport visa sticker */}
        <rect
          x="16"
          y="20"
          width="106"
          height="74"
          rx="10"
          fill="#fff8eb"
          stroke="#0f3d3e"
          strokeWidth="2.5"
        />
        <rect x="26" y="30" width="24" height="28" rx="5" fill="#dcebe6" />
        <circle cx="38" cy="40" r="5" fill="#165253" />
        <path
          d="M31 53c1.5-4 12.5-4 14 0"
          stroke="#165253"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <rect x="57" y="32" width="52" height="6" rx="3" fill="#c66e12" fillOpacity="0.35" />
        <rect x="57" y="43" width="38" height="5" rx="2.5" fill="#d9e1dc" />
        {/* MRZ bottom code lines */}
        <rect x="24" y="67" width="90" height="18" rx="4" fill="#0a2b2c" />
        <text
          x="29"
          y="75"
          fill="#f2a33a"
          fontSize="6.5"
          fontWeight="700"
          fontFamily="ui-monospace, monospace"
        >
          V&lt;BGD&lt;&lt;SCHENGEN&lt;&lt;
        </text>
        <text
          x="29"
          y="82"
          fill="#ffffff"
          fontSize="6.5"
          fontFamily="ui-monospace, monospace"
        >
          9048215&lt;4BGD95031
        </text>
        {/* Phone taking photo */}
        <g className="doodle-camera">
          <rect
            x="104"
            y="14"
            width="58"
            height="84"
            rx="12"
            fill="#0f3d3e"
            stroke="#0a2b2c"
            strokeWidth="2.5"
          />
          <rect x="111" y="25" width="44" height="56" rx="6" fill="#edf6f2" />
          {/* Viewfinder corners */}
          <path
            d="M117 37v-6h6M149 37v-6h-6M117 69v6h6M149 69v6h-6"
            stroke="#0f3d3e"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Animated scan beam */}
          <line
            className="doodle-scan-line"
            x1="115"
            y1="52"
            x2="151"
            y2="52"
            stroke="#f2a33a"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="133" cy="89" r="3.5" fill="#ffffff" />
        </g>
        {/* Camera flash sparkle */}
        <path
          className="doodle-flash"
          d="M94 22l2.5 6.5L103 31l-6.5 2.5L94 40l-2.5-6.5L85 31l6.5-2.5z"
          fill="#f2a33a"
        />
      </svg>
    );
  }

  if (kind === "offer") {
    return (
      <svg
        aria-hidden="true"
        className="home-doodle doodle-offer"
        viewBox="0 0 180 112"
        fill="none"
      >
        {/* Job offer sheet */}
        <rect
          x="32"
          y="14"
          width="88"
          height="84"
          rx="11"
          fill="#ffffff"
          stroke="#0f3d3e"
          strokeWidth="2.5"
        />
        <rect x="44" y="27" width="46" height="7" rx="3.5" fill="#dcebe6" />
        <rect x="44" y="42" width="64" height="6" rx="3" fill="#d9e1dc" />
        {/* Highlighted high fee line */}
        <rect x="42" y="55" width="68" height="17" rx="5" fill="#ffedd0" />
        <text
          x="48"
          y="67"
          fill="#8f1822"
          fontSize="10.5"
          fontWeight="800"
        >
          ৳ 4,50,000?
        </text>
        <rect x="44" y="80" width="50" height="6" rx="3" fill="#d9e1dc" />
        {/* Floating warning badge */}
        <g className="doodle-bob">
          <path
            d="M138 22l20 35h-40z"
            fill="#f2a33a"
            stroke="#0a2b2c"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M138 35v10M138 50h.01"
            stroke="#0a2b2c"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className="home-doodle doodle-report"
      viewBox="0 0 180 112"
      fill="none"
    >
      {/* Private report envelope */}
      <rect
        x="22"
        y="30"
        width="104"
        height="64"
        rx="12"
        fill="#ffffff"
        stroke="#0f3d3e"
        strokeWidth="2.5"
      />
      <path
        d="M26 36l48 32 48-32"
        stroke="#0f3d3e"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Shield + lock badge */}
      <g className="doodle-bob">
        <path
          d="M136 16l24 9v18c0 16-10 28-24 34-14-6-24-18-24-34V25z"
          fill="#0f3d3e"
          stroke="#0a2b2c"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="128" y="42" width="16" height="13" rx="3" fill="#f2a33a" />
        <path
          d="M132 42v-4a4 4 0 0 1 8 0v4"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
      {/* Case ID tag */}
      <rect x="34" y="72" width="58" height="13" rx="6.5" fill="#edf6f2" />
      <text
        x="41"
        y="81"
        fill="#0f3d3e"
        fontSize="7.5"
        fontWeight="800"
        fontFamily="ui-monospace, monospace"
      >
        PS-2026-ID
      </text>
    </svg>
  );
}