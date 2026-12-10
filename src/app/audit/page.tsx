import type { Metadata } from "next";
import { AuditApp } from "@/components/audit/audit-app";

export const metadata: Metadata = {
  title: "Channel Audit",
  description: "Audit a YouTube, Instagram, TikTok, Facebook, X or LinkedIn profile against the AEO & GEO rules, then fix every issue in one click.",
};

export default function AuditPage() {
  return <AuditApp />;
}
