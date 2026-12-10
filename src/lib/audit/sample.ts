import type { ChannelSnapshot } from "./types";

/**
 * A fictional channel with typical mistakes, so anyone can try the audit
 * and the click-to-fix flow without API keys.
 */
export function buildSampleSnapshot(now = new Date()): ChannelSnapshot {
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
  return {
    platform: "youtube",
    source: "sample",
    url: "https://www.youtube.com/@chaiandcharts",
    id: "UC_sample_chai_and_charts",
    handle: "@chaiandcharts",
    name: "Chai & Charts",
    description: "Money talks over chai ☕ New videos every week!",
    keywords: "",
    country: "",
    defaultLanguage: "",
    hasTrailer: false,
    stats: { subscribers: 18400, views: 1320000, posts: 142 },
    fetchedAt: now.toISOString(),
    notes: ["This is a sample channel with common mistakes. Paste your own link to audit your channel."],
    posts: [
      {
        id: "s1",
        title: "My honest thoughts on SIPs after 5 years 🤯",
        description:
          "Subscribe for more!! 🔔 Follow me on instagram @chaiandcharts\n\nIn this video I talk about my SIP journey.\n\n#sip #mutualfunds #investing #money #finance #stockmarket #sensex #nifty #personalfinance #wealth #rich #india #trading #shares #savings #budget #paisa",
        tags: [],
        publishedAt: daysAgo(52),
        durationSec: 724,
        hasCaptions: false,
        views: 48200,
        url: "https://www.youtube.com/watch?v=sample1",
      },
      {
        id: "s2",
        title: "How much should you invest in a SIP every month in India?",
        description:
          "How much should you invest in a SIP every month in India?\nShort answer: start with 20% of your take-home pay, and step it up 10% every year.\n\nWe use SEBI's investor education material and AMFI data to explain why.\n\nChapters\n0:00 How much to invest\n0:40 The 20% rule vs the 50-30-20 rule\n2:10 What stepping up does\n3:30 Quick FAQ\n\nFAQ\nQ: Can I start a SIP with ₹500? A: Yes, many funds allow it.\n\nChai & Charts · chaiandcharts.in\n#sip #personalfinance #india",
        tags: ["how much to invest in sip", "sip amount per month", "sip india", "step up sip", "chai and charts"],
        publishedAt: daysAgo(60),
        durationSec: 268,
        hasCaptions: true,
        views: 91300,
        url: "https://www.youtube.com/watch?v=sample2",
      },
      {
        id: "s3",
        title: "STOP DOING THIS WITH YOUR SALARY!!! (SHOCKING MISTAKE)",
        description: "Watch till the end 😱",
        tags: ["salary", "money", "finance", "india", "mistake", "shocking", "viral", "trending"],
        publishedAt: daysAgo(81),
        durationSec: 512,
        hasCaptions: false,
        views: 22100,
        url: "https://www.youtube.com/watch?v=sample3",
      },
      {
        id: "s4",
        title: "Pune flat or SIP? 🏠📈",
        description: "#shorts #pune #realestate",
        tags: [],
        publishedAt: daysAgo(95),
        durationSec: 48,
        hasCaptions: false,
        views: 130500,
        url: "https://www.youtube.com/shorts/sample4",
      },
      {
        id: "s5",
        title: "Vlog: a day in my life as a finance creator in Pune, editing, shooting and answering your comments",
        description:
          "Today's vlog! Hope you enjoy it. Gear I use: camera, mic, lights (affiliate links below). Business enquiries: hello@example.com",
        tags: ["vlog", "day in my life", "pune", "creator"],
        publishedAt: daysAgo(110),
        durationSec: 905,
        hasCaptions: false,
        views: 9800,
        url: "https://www.youtube.com/watch?v=sample5",
      },
      {
        id: "s6",
        title: "Emergency fund explained",
        description:
          "An emergency fund is money you keep aside for job loss or medical bills. Most planners suggest six months of expenses in a liquid fund or savings account. In this video we look at where to keep it and how to build it step by step without stopping your SIPs.",
        tags: ["emergency fund", "emergency fund india", "how much emergency fund", "liquid fund"],
        publishedAt: daysAgo(124),
        durationSec: 386,
        hasCaptions: true,
        views: 35400,
        url: "https://www.youtube.com/watch?v=sample6",
      },
    ],
  };
}
