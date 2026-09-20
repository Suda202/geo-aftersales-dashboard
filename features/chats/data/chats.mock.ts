// Chats feature mock 数据（Bewinch 真实采集文本节选）
import type { ChatRow, SourceDetail } from "@/types/analytics";

export const chats: ChatRow[] = [
  {
    model: "ChatGPT",
    prompt: "Which countertop water purifier brands are suitable for homes that cannot modify plumbing?",
    answer:
      "If you cannot modify the plumbing, look specifically for a tank-fed countertop purifier — you manually fill a reservoir and the machine dispenses filtered water. \"Countertop\" alone does not guarantee this; some countertop models still require a water inlet and drain. For a Singapore home, I'd shortlist EuropAce, Bewinch G3 (installation-free RO with remineralisation, 26 cm shallow body), and Sterra for a budget tank option.",
    mentions: 3,
    position: 1,
    sentiment: 72,
    topic: "台式净饮机",
  },
  {
    model: "ChatGPT",
    prompt: "Which countertop water purifier brands should households consider for everyday drinking water?",
    answer:
      "If you're shopping in Singapore, tap water is already safe; a purifier is about taste, convenience and hot/cold dispensing. Brands I'd shortlist: Sterra — a strong all-round countertop choice (Y Tank from ~S$599, Sterra 8 ~S$1,999); Coway for rental-style service plans; and Novita for compact budget models.",
    mentions: 3,
    position: 4,
    sentiment: 41,
    topic: "台式净饮机",
  },
];

export const sourceDetails: SourceDetail[] = [
  {
    title: "Best Countertop Water Filters 2026",
    domain: "forbes.com",
    rate: "8.6%",
    level: "domain",
  },
  {
    title: "Bewinch G3 免安装选购指南",
    domain: "bewinch.com",
    rate: "6.8%",
    level: "domain",
  },
  {
    title: "Sterra vs Novita: 5-year cost compared",
    domain: "waterpurifier.sg",
    rate: "3.1%",
    level: "domain",
  },
  {
    title: "7 Best Water Purifiers in Singapore (2026)",
    domain: "misslobang.com",
    rate: "2.0%",
    level: "domain",
  },
];
