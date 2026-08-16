// Monochromatyczne ikony SVG dziedziczące kolor (currentColor).
// Kolor ustawiasz klasą tekstu, np. text-brand (różowy) / text-white.
type IconName =
  | "heart"
  | "close"
  | "chat"
  | "location"
  | "camera"
  | "send"
  | "inbox"
  | "alert"
  | "clock"
  | "search"
  | "spark"
  | "mask";

export default function Icon({
  name,
  size = 20,
  className = "",
  filled = false,
}: {
  name: IconName;
  size?: number;
  className?: string;
  filled?: boolean;
}) {
  const s = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (name) {
    case "heart":
      return (
        <svg {...s} fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"}>
          <path d="M20.8 5.6a5.4 5.4 0 0 0-7.7 0L12 6.7l-1.1-1.1a5.4 5.4 0 1 0-7.7 7.7L12 22l8.8-8.7a5.4 5.4 0 0 0 0-7.7z" />
        </svg>
      );
    case "close":
      return (
        <svg {...s}>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      );
    case "chat":
      return (
        <svg {...s}>
          <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z" />
        </svg>
      );
    case "location":
      return (
        <svg {...s}>
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
          <circle cx="12" cy="10" r="2.6" />
        </svg>
      );
    case "camera":
      return (
        <svg {...s}>
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3l2-3h6l2 3h3a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="3.6" />
        </svg>
      );
    case "send":
      return (
        <svg {...s}>
          <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
        </svg>
      );
    case "inbox":
      return (
        <svg {...s}>
          <path d="M22 12h-6l-2 3h-4l-2-3H2" />
          <path d="M5.5 5.5 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.5A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.5z" />
        </svg>
      );
    case "alert":
      return (
        <svg {...s}>
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
      );
    case "clock":
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "search":
      return (
        <svg {...s}>
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      );
    case "spark":
      return (
        <svg {...s} fill={filled ? "currentColor" : "none"}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
        </svg>
      );
    case "mask":
      return (
        <svg {...s}>
          <path d="M3 5s2-1 9-1 9 1 9 1v6a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" />
          <path d="M8 10h.01M16 10h.01M9 14c1 1 5 1 6 0" />
        </svg>
      );
  }
}
