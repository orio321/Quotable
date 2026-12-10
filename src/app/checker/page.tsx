import type { Metadata } from "next";
import { CheckerApp } from "@/components/checker/checker-app";

export const metadata: Metadata = {
  title: "Script Checker",
  description: "Score any video script against the 8 AEO & GEO script rules and fix each problem in one click.",
};

export default function CheckerPage() {
  return <CheckerApp />;
}
