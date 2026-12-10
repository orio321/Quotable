import type { SVGProps } from "react";
import type { PlatformId } from "@/lib/platforms";

/**
 * Simple line glyphs for each network, drawn to match the lucide icon set
 * (24px grid, currentColor stroke). They indicate the platform. They're
 * not official logos.
 */
type IconProps = SVGProps<SVGSVGElement>;

const common = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function YouTubeGlyph(props: IconProps) {
  return (
    <svg {...common} {...props}>
      <rect x="2.5" y="5" width="19" height="14" rx="4.5" />
      <path d="m10 9.2 5 2.8-5 2.8V9.2Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function InstagramGlyph(props: IconProps) {
  return (
    <svg {...common} {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function TikTokGlyph(props: IconProps) {
  return (
    <svg {...common} {...props}>
      <path d="M13.5 3v11.6a3.9 3.9 0 1 1-3.9-3.9" />
      <path d="M13.5 3c.4 2.6 2.3 4.6 5 4.9" />
    </svg>
  );
}

export function FacebookGlyph(props: IconProps) {
  return (
    <svg {...common} {...props}>
      <circle cx="12" cy="12" r="9.2" />
      <path d="M13.2 21.1v-8.6h2.4M13.2 12.5V10c0-1.4.8-2.1 2.1-2.1h.9M10.6 12.5h2.6" />
    </svg>
  );
}

export function XGlyph(props: IconProps) {
  return (
    <svg {...common} {...props}>
      <path d="M4.5 4.5h3.8l11.2 15h-3.8z" />
      <path d="M19.2 4.5 13.4 10.8M10.6 13.2l-5.8 6.3" />
    </svg>
  );
}

export function LinkedInGlyph(props: IconProps) {
  return (
    <svg {...common} {...props}>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M8 10.5v6M8 7.6v.01M11.8 16.5v-3.6a2.1 2.1 0 0 1 4.2 0v3.6M11.8 10.5v6" />
    </svg>
  );
}

export function PlatformGlyph({ platform, ...props }: IconProps & { platform: PlatformId }) {
  switch (platform) {
    case "youtube":
      return <YouTubeGlyph {...props} />;
    case "instagram":
      return <InstagramGlyph {...props} />;
    case "tiktok":
      return <TikTokGlyph {...props} />;
    case "facebook":
      return <FacebookGlyph {...props} />;
    case "x":
      return <XGlyph {...props} />;
    case "linkedin":
      return <LinkedInGlyph {...props} />;
  }
}
