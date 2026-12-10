import type { Metadata } from "next";
import { StudioApp } from "@/components/studio/studio-app";

export const metadata: Metadata = {
  title: "Script Studio",
  description: "Paste a video idea and get an AEO + GEO script, titles, description, tags and a publishing checklist.",
};

export default function StudioPage() {
  return <StudioApp />;
}
