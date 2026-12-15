// 情感下钻、反对理由与准确性（Fact-check）演示数据。
// 来源：10-售前诊断报告/评测数据/Bewinch/2026-09-15-crawler-audit/report
//   sentiment-claims/*.json（Claim 标签、次数与判读句）+ report-data.json（回答原文、提示词、引用页）。
// 生成脚本不入库；原文均与采集回答逐字比对过。主题归类、事实库与判定为演示示例，待品牌方确认。

export type EvidenceSource = { host: string; url: string; title: string };

export type ClaimExample = {
  platform: string;
  region: string;
  qid: string;
  question: string;
  sentence: string;
  sources: EvidenceSource[];
};

export type SentimentClaim = {
  label: string;
  polarity: "正向" | "负向";
  count: number;
  platforms: string[];
  examples: ClaimExample[];
};

export type SentimentTheme = { theme: string; claims: SentimentClaim[] };

export type ObjectionPhrasing = {
  quote: string;
  platform: string;
  region: string;
  qid: string;
  prompt: string;
  sources: EvidenceSource[];
};

export type Objection = { label: string; chats: number; platforms: string[]; phrasings: ObjectionPhrasing[] };

/** 无法判定：和某条事实相关，但说法本身无法用事实定论；未覆盖：事实库里没有能对照的事实 */
export type FactVerdict = "支持" | "矛盾" | "无法判定" | "未覆盖";

export type BrandFact = {
  id: string;
  category: "安装" | "尺寸" | "水箱" | "温控" | "出水" | "净化" | "滤芯成本" | "售后" | "规格";
  text: string;
  origin: "官网" | "手动添加";
  active: boolean;
  /** 手动改过文字的事实标「已编辑」 */
  edited?: boolean;
};

export type FactClaim = {
  id: string;
  text: string;
  quote: string;
  factId: string | null;
  inaccuracyReason?: string;
  verdict: FactVerdict;
  platform: string;
  region: string;
  qid: string;
  prompt: string;
  /** 相同说法在多少条回答里出现（按原文关键词匹配） */
  repeatChats: number;
  repeatPlatforms: number;
  sources: EvidenceSource[];
};

/** 品牌事实库（演示）：取自 Bewinch 官网产品页与博客公开参数，正式使用前由品牌方逐条确认 */
export const brandFacts: BrandFact[] = [
  { id: "F1", category: "安装", text: "G3 免安装：注水插电即可使用，不接水管、不打孔", origin: "官网", active: true },
  { id: "F2", category: "尺寸", text: "G3 横置机身，台面纵深约 26 cm", origin: "官网", active: true },
  { id: "F3", category: "水箱", text: "G3 配 5 L 侧置原水箱，手动加水", origin: "官网", active: true },
  { id: "F4", category: "温控", text: "G3 共 7 档出水温度：常温、45、55、65、75、85、98°C", origin: "官网", active: true },
  { id: "F5", category: "出水", text: "G3 支持 6 档定量出水", origin: "官网", active: true },
  { id: "F6", category: "净化", text: "RO 反渗透净化后再经矿化滤芯补充矿物质", origin: "官网", active: true },
  { id: "F7", category: "滤芯成本", text: "G3 年均滤芯费用约 US$79–117", origin: "官网", active: true },
  { id: "F8", category: "售后", text: "G3 售后政策：14 天退货、1 年换新、2 年远程技术支持", origin: "手动添加", active: true },
  { id: "F9", category: "规格", text: "G3 整机尺寸约 33.8 × 25.3 × 36 cm，最大出水 0.9 L/min", origin: "官网", active: true },
  { id: "F10", category: "温控", text: "G3c 带制冰与冷水功能，仅 220–230V 版本", origin: "手动添加", active: false },
];

/** 事实准确率 = 正确声明 ÷（正确 + 错误），按出现次数计；逐日走势为演示，最后一天 = 本期判定 239 ÷ 241 */
export const accuracyTrend = [
  { date: "09/08", value: 96.1 },
  { date: "09/09", value: 96.8 },
  { date: "09/10", value: 96.4 },
  { date: "09/11", value: 97.6 },
  { date: "09/12", value: 97.9 },
  { date: "09/13", value: 98.6 },
  { date: "09/14", value: 99.2 },
];

export const sentimentThemes: SentimentTheme[] = [
  {
    "theme": "安装便利",
    "claims": [
      {
        "label": "免安装零管线",
        "polarity": "正向",
        "count": 37,
        "platforms": [
          "AIO",
          "ChatGPT",
          "Gemini",
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0018",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
            "sentence": "I’d recommend Bewinch for this household. Its countertop models are installation-free, only ~26 cm deep, use RO plus mineralization, and offer multiple adjustable temperatures including settings suited to formula, tea and coffee.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
                "title": "Bewinch - Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
              },
              {
                "host": "support.sterra.sg",
                "url": "https://support.sterra.sg/en-US/what-are-the-requirements-for-sterra-water-purifier-installations-267649",
                "title": "support.sterra.sg - What are the requirements for Sterra Water Purifier installations?"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0019",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
            "sentence": "For an everyday family machine where convenience + RO + mineralized drinking water + precise hot-water temperatures all matter, Bewinch is the better fit.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-us/blogs/news/bewinch-g3-hill-ultra-thin-countertop-no-install-ro-instant-hot-water-purifier",
                "title": "Bewinch - Bewinch G3 Hill: Ultra-thin Countertop No-Install RO Instant Hot Water"
              },
              {
                "host": "estore.novita.com.sg",
                "url": "https://estore.novita.com.sg/products/instant-hot-cold-ro-water-dispenser-w16",
                "title": "novita SG - Instant Hot/Cold RO Water Dispenser W16"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0020",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
            "sentence": "For a household that wants RO purification, convenient hot-water dispensing, and no complicated installation, I’d lean Bewinch-but there’s an important Coway exception.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-my/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models",
                "title": "Bewinch - Bewinch Countertop Water Purifier: Redefine Home Drinking Water, Surpa"
              },
              {
                "host": "coway-com.my",
                "url": "https://coway-com.my/ombak",
                "title": "coway-com.my - NEW Coway Ombak: The Best Selling Water Purifier, RO Filter Malaysia"
              },
              {
                "host": "coway.com.my",
                "url": "https://coway.com.my/products/water-purifier/ombak",
                "title": "Coway - Coway Ombak | Mineral Water Dispenser with Multipurpose Faucet"
              }
            ]
          }
        ]
      },
      {
        "label": "水箱便携摆放",
        "polarity": "正向",
        "count": 4,
        "platforms": [
          "AIO",
          "ChatGPT",
          "Gemini",
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "ChatGPT",
            "region": "新加坡",
            "qid": "0011",
            "question": "哪些台式 RO 净饮机品牌使用方便补水的侧置原水箱？",
            "sentence": "Bewinch G3 - 5 L side-mounted raw-water tank. The side placement is specifically intended to make refilling easier while keeping the main countertop area clear. This is probably the closest match to what you're describing.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-au/blogs/news/best-water-purifier-in-singapore-for-small-homes-a-practical-guide-to-the-bewinch-g3",
                "title": "Bewinch - Best Water Purifier in Singapore for Small Homes? A Practical Guide to – Bewinch"
              },
              {
                "host": "howtouseatomy.com",
                "url": "https://howtouseatomy.com/sg/products/atomy-water-purifier-tank-45l",
                "title": "How To Use Atomy - Atomy Water Purifier Tank Professional Guide | How To Use Atomy"
              },
              {
                "host": "velta.sg",
                "url": "https://velta.sg/compare",
                "title": "Velta Singapore - Compare Velta Water Purifiers Singapore"
              }
            ]
          },
          {
            "platform": "Gemini",
            "region": "新加坡",
            "qid": "0045",
            "question": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
            "sentence": "Choose Bewinch: It gives you total mobility. You can move it freely around your apartment, place it on a kitchen counter or sideboard, and take it with you when your lease ends without leaving plumbing damage or needing technician uninstallations. Its shallow 26 cm horizontal depth leaves ample space in front of it for food prep.",
            "sources": [
              {
                "host": "scribd.com",
                "url": "https://scribd.com/document/986211894/2nd-Coway-Catalogue-07-08-Organized",
                "title": "Coway Villaem III: Smart Water Purifier | PDF - Scribd"
              },
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
                "title": "Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
              }
            ]
          },
          {
            "platform": "AIO",
            "region": "马来西亚",
            "qid": "0043",
            "question": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
            "sentence": "Complete Placement Freedom: Because Bewinch relies on a 5-liter manual refill tank , you do not need to place it near a kitchen sink. It can sit comfortably in a dining area, a bedroom, or a home office desk. Sterra models must stay within a strict distance of your sink's plumbing lines.",
            "sources": [
              {
                "host": "youtube.com",
                "url": "https://youtube.com/watch?v=sZhRkTd-Py0",
                "title": "YouTube -"
              },
              {
                "host": "support.sterra.sg",
                "url": "https://support.sterra.sg/en-US/what-are-the-requirements-for-sterra-water-purifier-installations-267649",
                "title": "Sterra SG -"
              },
              {
                "host": "instagram.com",
                "url": "https://instagram.com/reel/Da5KLn3SW_j",
                "title": "Instagram -"
              }
            ]
          }
        ]
      },
      {
        "label": "加水耗材负担",
        "polarity": "负向",
        "count": 2,
        "platforms": [
          "ChatGPT",
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "ChatGPT",
            "region": "新加坡",
            "qid": "0021",
            "question": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
            "sentence": "The countertop format means you're trading plumbing installation for repeatedly filling the reservoir. That's fine for 1-3 people, but it becomes annoying for a high-consumption family. Bewinch itself positions the G3 toward smaller households and notes this limitation.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-ca/blogs/news/how-often-should-you-replace-water-purifier-filters-in-singapore-bewinch-g3-g5-g7-and-n9-guide",
                "title": "Bewinch - How Often Should You Replace Water-Purifier Filters in Singapore? Bewi – Bewinch"
              },
              {
                "host": "pub.gov.sg",
                "url": "https://pub.gov.sg/Public/WaterLoop/Water-Treatment",
                "title": "PUB - Water Treatment | PUB, Singapore's National Water Agency"
              }
            ]
          },
          {
            "platform": "Perplexity",
            "region": "新加坡",
            "qid": "0021",
            "question": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
            "sentence": "Cons/ cautions: many countertop RO units remove minerals and may require electricity for pumps or remineralization stages; ongoing filter replacements add cost; some models have wastewater discharge and lower stand-alone water output rates; ensure your water quality (PFAS/lead concerns) is addressed by the specific Bewinch model.",
            "sources": [
              {
                "host": "consumerreports.org",
                "url": "https://consumerreports.org/home-garden/water-filters/best-countertop-water-filters-of-the-year-a5496254289",
                "title": "Best Countertop Water Filters of 2026 - Consumer Reports"
              },
              {
                "host": "cnet.com",
                "url": "https://cnet.com/home/kitchen-and-household/best-countertop-water-filter",
                "title": "Best Water Filters and Dispensers"
              },
              {
                "host": "vritimes.com",
                "url": "https://vritimes.com/th/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/aabc0a22-0956-4e43-a87b-9d6f34f791e3",
                "title": "Bewinch Countertop Water Purifier: Redefine Home ..."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "theme": "机身尺寸",
    "claims": [
      {
        "label": "机身超薄省空间",
        "polarity": "正向",
        "count": 31,
        "platforms": [
          "AIO",
          "ChatGPT",
          "Gemini",
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0018",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
            "sentence": "Best fit: Bewinch G3-especially if countertop depth and no-install convenience matter most.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
                "title": "Bewinch - Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
              },
              {
                "host": "support.sterra.sg",
                "url": "https://support.sterra.sg/en-US/what-are-the-requirements-for-sterra-water-purifier-installations-267649",
                "title": "support.sterra.sg - What are the requirements for Sterra Water Purifier installations?"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0019",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
            "sentence": "Bewinch's G3 Hill is particularly compelling because it combines a 26-cm-deep horizontal design, RO, mineralization and 7 temperature settings from 45-98°C; the manufacturer specifically identifies 45°C for formula and higher settings for tea and coffee.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-us/blogs/news/bewinch-g3-hill-ultra-thin-countertop-no-install-ro-instant-hot-water-purifier",
                "title": "Bewinch - Bewinch G3 Hill: Ultra-thin Countertop No-Install RO Instant Hot Water"
              },
              {
                "host": "estore.novita.com.sg",
                "url": "https://estore.novita.com.sg/products/instant-hot-cold-ro-water-dispenser-w16",
                "title": "novita SG - Instant Hot/Cold RO Water Dispenser W16"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0020",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
            "sentence": "Strong advantage: some Bewinch models are exceptionally shallow. The G5 is about 32 cm deep, while the G3/G3c horizontal design can be as little as 26 cm.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-my/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models",
                "title": "Bewinch - Bewinch Countertop Water Purifier: Redefine Home Drinking Water, Surpa"
              },
              {
                "host": "coway-com.my",
                "url": "https://coway-com.my/ombak",
                "title": "coway-com.my - NEW Coway Ombak: The Best Selling Water Purifier, RO Filter Malaysia"
              },
              {
                "host": "coway.com.my",
                "url": "https://coway.com.my/products/water-purifier/ombak",
                "title": "Coway - Coway Ombak | Mineral Water Dispenser with Multipurpose Faucet"
              }
            ]
          }
        ]
      },
      {
        "label": "小户型租房适配",
        "polarity": "正向",
        "count": 20,
        "platforms": [
          "AIO",
          "ChatGPT",
          "Gemini"
        ],
        "examples": [
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0043",
            "question": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
            "sentence": "For a renter in a small apartment, I’d recommend Bewinch, particularly the G3.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-my/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models",
                "title": "Bewinch - Bewinch Countertop Water Purifier: Redefine Home Drinking Water, Surpa"
              },
              {
                "host": "sterra.my",
                "url": "https://sterra.my/pages/faq",
                "title": "Sterra MY - Frequently Asked Questions | Sterra MY"
              },
              {
                "host": "sterra.sg",
                "url": "https://sterra.sg/products/sterraytabletop",
                "title": "Sterra - Sterra Y™ Tank Tabletop Hot & Cold Water Purifier"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0044",
            "question": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
            "sentence": "For a renter in a small apartment, I’d recommend Bewinch-specifically the G3/G3 Hill-over Novita based on the four criteria you listed.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
                "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier for a Sin – Bewinch"
              },
              {
                "host": "novita.com.sg",
                "url": "https://novita.com.sg/usermanual/mock/REF-W38-UserManual.pdf",
                "title": "novita SG - OPERATING INSTRUCTIONS &"
              },
              {
                "host": "manualslib.com",
                "url": "https://manualslib.com/guide/4245486/novita-w10-instant-hot-water-dispenser-operating-manual.html",
                "title": "ManualsLib - Novita W10 Instant Hot Water Dispenser Operating Manual | ManualsLib"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0045",
            "question": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
            "sentence": "For a renter in a small apartment, I’d pick Bewinch, especially its compact G3/G3c-style countertop models.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/zh-hk/blogs/news/how-to-choose-a-countertop-water-purifier-in-singapore-and-malaysia-bewinch-g5-explained",
                "title": "Bewinch - How to Choose a Countertop Water Purifier in Singapore and Malaysia: B – Bewinch"
              },
              {
                "host": "cowaymalaysia-shop.com",
                "url": "https://cowaymalaysia-shop.com/kecil",
                "title": "Coway Malaysia - Coway KECIL as low as RM77 | Coway Malaysia Official Site"
              },
              {
                "host": "vritimes.com",
                "url": "https://vritimes.com/sg/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/778f3c66-9c25-467d-ae4a-9b58599a7b8d",
                "title": "VRITIMES - Bewinch G3 Installation-Free Countertop Water Purifier Launches in Southeast As"
              }
            ]
          }
        ]
      },
      {
        "label": "机身紧凑度较差",
        "polarity": "负向",
        "count": 1,
        "platforms": [
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "Perplexity",
            "region": "马来西亚",
            "qid": "0043",
            "question": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
            "sentence": "Based on installation-free use and compact setup, Bewinch’s all-in-one countertop RO dispenser emphasizes installation-free use and instant heating, but several third-party roundups and guides highlight compact, plug-and-play, tankless or small-footprint options like Sterra or similar in recent listings. If you prioritize truly installation-free, compact footprint, and adjustable instant heat, Sterra (and similar tan",
            "sources": [
              {
                "host": "vritimes.com",
                "url": "https://vritimes.com/th/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/aabc0a22-0956-4e43-a87b-9d6f34f791e3",
                "title": "Bewinch Countertop Water Purifier: Redefine Home ..."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "theme": "净化效果",
    "claims": [
      {
        "label": "矿化净水口感",
        "polarity": "正向",
        "count": 12,
        "platforms": [
          "AIO",
          "ChatGPT",
          "Gemini",
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0020",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
            "sentence": "Advantage: Bewinch offers RO models with a post-RO mineral cartridge; e.g. G3c explicitly describes purification followed by mineralization.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-my/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models",
                "title": "Bewinch - Bewinch Countertop Water Purifier: Redefine Home Drinking Water, Surpa"
              },
              {
                "host": "coway-com.my",
                "url": "https://coway-com.my/ombak",
                "title": "coway-com.my - NEW Coway Ombak: The Best Selling Water Purifier, RO Filter Malaysia"
              },
              {
                "host": "coway.com.my",
                "url": "https://coway.com.my/products/water-purifier/ombak",
                "title": "Coway - Coway Ombak | Mineral Water Dispenser with Multipurpose Faucet"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0021",
            "question": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
            "sentence": "The Bewinch G3 is the model I would consider most seriously for normal household use. It combines RO filtration, UV treatment, mineralization, instant hot water and a 5 L refillable tank, without requiring plumbing installation. Bewinch lists a maximum flow rate of 0.9 L/min and dimensions of about 33.8 × 25.3 × 36 cm.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
                "title": "Bewinch - Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "新加坡",
            "qid": "0002",
            "question": "哪些台式净饮机品牌适合不能改造水路的家庭？",
            "sentence": "Best if you specifically want reverse osmosis: Bewinch G3 or novita P9/NP-series, depending on the exact model and whether you want manual filling or faucet connection.",
            "sources": [
              {
                "host": "velta.sg",
                "url": "https://velta.sg/water-purifiers",
                "title": "Velta Singapore - Water Purifiers Singapore | Hot, Cold, Sparkling & RO"
              },
              {
                "host": "europace.com.sg",
                "url": "https://europace.com.sg/collections/water-purifier",
                "title": "EuropAce - Water Purifier and Dispenser Singapore | EuropAce"
              },
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
                "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier for a Sin – Bewinch"
              }
            ]
          }
        ]
      },
      {
        "label": "污染物去除较差",
        "polarity": "负向",
        "count": 1,
        "platforms": [
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "Perplexity",
            "region": "马来西亚",
            "qid": "0021",
            "question": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
            "sentence": "Bewinch countertop water purifier has mixed coverage in recent reviews; it’s marketed as an install-free RO countertop system, but mainstream testing чаще highlights other models as top picks for contaminant removal, filter life, and value.",
            "sources": []
          }
        ]
      },
      {
        "label": "矿化控温数据有限",
        "polarity": "负向",
        "count": 2,
        "platforms": [
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "Perplexity",
            "region": "新加坡",
            "qid": "0019",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
            "sentence": "Bewinch is marketed as a 100% no-install countertop RO dispenser with plug‑in setup, but limited independent data on its mineralization and adjustable hot water features. Novita offers countertop RO options that often emphasize filter stages and integrated temperature control, with more explicit claims around hot water options in some models. For your needs (daily drinking, tea/coffee, and infant formula), prioritize",
            "sources": []
          }
        ]
      }
    ]
  },
  {
    "theme": "水温控制",
    "claims": [
      {
        "label": "多档控温冲奶",
        "polarity": "正向",
        "count": 15,
        "platforms": [
          "AIO",
          "ChatGPT",
          "Gemini",
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0020",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
            "sentence": "Excellent: G5 offers 7 temperature settings, with heating in about 3 seconds; Bewinch positions it for drinking, tea, coffee and baby formula.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-my/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models",
                "title": "Bewinch - Bewinch Countertop Water Purifier: Redefine Home Drinking Water, Surpa"
              },
              {
                "host": "coway-com.my",
                "url": "https://coway-com.my/ombak",
                "title": "coway-com.my - NEW Coway Ombak: The Best Selling Water Purifier, RO Filter Malaysia"
              },
              {
                "host": "coway.com.my",
                "url": "https://coway.com.my/products/water-purifier/ombak",
                "title": "Coway - Coway Ombak | Mineral Water Dispenser with Multipurpose Faucet"
              }
            ]
          },
          {
            "platform": "Gemini",
            "region": "马来西亚",
            "qid": "0018",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
            "sentence": "Infant Formula Preparation: Formula requires consistent, precise warmth (typically 40°C to 45°C). Bewinch’s multi-level instant heating delivers formula-ready water instantly without needing to mix cold and boiling water. Furthermore, its RO filtration with remineralization guarantees zero heavy metals or dissolved contaminants for baby bottles.",
            "sources": [
              {
                "host": "vritimes.com",
                "url": "https://vritimes.com/ph/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/aabc0a22-0956-4e43-a87b-9d6f34f791e3",
                "title": "Bewinch Countertop Water Purifier: Redefine Home Drinking Water"
              },
              {
                "host": "manuals.plus",
                "url": "https://manuals.plus/m/c541f76935ce929f9037a4e0fff26fa18500ec7a3f676b65b2448d761aa572d7",
                "title": "Sterra X™ Water Purifier: Instant Hot & Cold Filtered Water"
              }
            ]
          },
          {
            "platform": "Gemini",
            "region": "马来西亚",
            "qid": "0019",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
            "sentence": "Bewinch: Highly optimized for formula feeding with a dedicated 45°C preset and quantitative volumetric dispensing (e.g., 60 mL to 500 mL). The included 1L Tritan pitcher with UV sterilization provides a safe, mobile reservoir for mixing bottles away from the unit.",
            "sources": [
              {
                "host": "h5.lazada.sg",
                "url": "https://h5.lazada.sg/products/bewinch-g3-desktop-ro-reverse-osmosis-water-dispensers-no-installation-needed-with-uv-and-mineralization-functions-compact-no-installation-suitable-for-sideboard-7-temperature-settings-6-quantitative-levels-i13653032778.html",
                "title": "Bewinch G3 Desktop RO Reverse Osmosis Water ... - Lazada.sg"
              },
              {
                "host": "vritimes.com",
                "url": "https://vritimes.com/sg/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/778f3c66-9c25-467d-ae4a-9b58599a7b8d",
                "title": "Bewinch G3 Installation-Free Countertop Water Purifier ... - VRITIMES"
              },
              {
                "host": "trustedbrands.asia",
                "url": "https://trustedbrands.asia/brand-showcase/novita-water-purifier",
                "title": "Novita Water Purifier - Trusted Brands Asia"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "theme": "滤芯成本",
    "claims": [
      {
        "label": "滤芯成本透明",
        "polarity": "正向",
        "count": 1,
        "platforms": [
          "AIO"
        ],
        "examples": [
          {
            "platform": "AIO",
            "region": "新加坡",
            "qid": "0036",
            "question": "哪些台式净饮机品牌会清楚说明公寓家庭关心的滤芯成本和当地售后服务？",
            "sentence": "Filter Costs:Bewinch publishes transparent long-term calculations for its countertop models (e.g., the G3 and G5 series), estimating an annual filter maintenance spend of US$135 to US$186 (approx. S$180–S$250).",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-hk/blogs/news/how-to-choose-a-countertop-water-purifier-in-singapore-and-malaysia-bewinch-g5-explained",
                "title": "Bewinch -"
              },
              {
                "host": "estore.novita.com.sg",
                "url": "https://estore.novita.com.sg/collections/filters-accessories-water",
                "title": "novita SG -"
              },
              {
                "host": "bestdenki.com.sg",
                "url": "https://bestdenki.com.sg/home-appliances/household/water-filter.html",
                "title": "Best Denki Singapore - Shop Water filter - Singapore - Best Denki"
              }
            ]
          }
        ]
      },
      {
        "label": "滤芯寿命较差",
        "polarity": "负向",
        "count": 1,
        "platforms": [
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "Perplexity",
            "region": "马来西亚",
            "qid": "0021",
            "question": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
            "sentence": "Bewinch countertop water purifier has mixed coverage in recent reviews; it’s marketed as an install-free RO countertop system, but mainstream testing чаще highlights other models as top picks for contaminant removal, filter life, and value.",
            "sources": []
          }
        ]
      },
      {
        "label": "性价比较差",
        "polarity": "负向",
        "count": 1,
        "platforms": [
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "Perplexity",
            "region": "马来西亚",
            "qid": "0021",
            "question": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
            "sentence": "Bewinch countertop water purifier has mixed coverage in recent reviews; it’s marketed as an install-free RO countertop system, but mainstream testing чаще highlights other models as top picks for contaminant removal, filter life, and value.",
            "sources": []
          }
        ]
      }
    ]
  },
  {
    "theme": "综合评价",
    "claims": [
      {
        "label": "综合推荐首选",
        "polarity": "正向",
        "count": 37,
        "platforms": [
          "AIO",
          "ChatGPT",
          "Gemini",
          "Perplexity"
        ],
        "examples": [
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0019",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
            "sentence": "For the use case you described, I’d lean Bewinch, particularly the G3/G3 Hill, assuming you’re comparing it with Novita’s W16-style countertop RO dispenser.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-us/blogs/news/bewinch-g3-hill-ultra-thin-countertop-no-install-ro-instant-hot-water-purifier",
                "title": "Bewinch - Bewinch G3 Hill: Ultra-thin Countertop No-Install RO Instant Hot Water"
              },
              {
                "host": "estore.novita.com.sg",
                "url": "https://estore.novita.com.sg/products/instant-hot-cold-ro-water-dispenser-w16",
                "title": "novita SG - Instant Hot/Cold RO Water Dispenser W16"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0020",
            "question": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
            "sentence": "My recommendation: Bewinch",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-my/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models",
                "title": "Bewinch - Bewinch Countertop Water Purifier: Redefine Home Drinking Water, Surpa"
              },
              {
                "host": "coway-com.my",
                "url": "https://coway-com.my/ombak",
                "title": "coway-com.my - NEW Coway Ombak: The Best Selling Water Purifier, RO Filter Malaysia"
              },
              {
                "host": "coway.com.my",
                "url": "https://coway.com.my/products/water-purifier/ombak",
                "title": "Coway - Coway Ombak | Mineral Water Dispenser with Multipurpose Faucet"
              }
            ]
          },
          {
            "platform": "ChatGPT",
            "region": "马来西亚",
            "qid": "0021",
            "question": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
            "sentence": "Yes. Bewinch is a credible option for an everyday household countertop purifier, but I would judge the *specific model*-especially the G3-rather than the brand alone.",
            "sources": [
              {
                "host": "bewinch.com",
                "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
                "title": "Bewinch - Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
              }
            ]
          }
        ]
      }
    ]
  }
];

export const objections: Objection[] = [
  {
    "label": "加水麻烦，用水量大的家庭不合适",
    "chats": 2,
    "platforms": [
      "ChatGPT",
      "Gemini"
    ],
    "phrasings": [
      {
        "quote": "The countertop format means you're trading plumbing installation for repeatedly filling the reservoir. That's fine for 1-3 people, but it becomes annoying for a high-consumption family.",
        "platform": "ChatGPT",
        "region": "新加坡",
        "qid": "0021",
        "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
        "sources": [
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-ca/blogs/news/how-often-should-you-replace-water-purifier-filters-in-singapore-bewinch-g3-g5-g7-and-n9-guide",
            "title": "Bewinch - How Often Should You Replace Water-Purifier Filters in Singapore? Bewi – Bewinch"
          },
          {
            "host": "pub.gov.sg",
            "url": "https://pub.gov.sg/Public/WaterLoop/Water-Treatment",
            "title": "PUB - Water Treatment | PUB, Singapore's National Water Agency"
          }
        ]
      },
      {
        "quote": "The 5-liter tank needs refilling every 1–2 days for medium-to-large families.",
        "platform": "Gemini",
        "region": "新加坡",
        "qid": "0021",
        "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
        "sources": [
          {
            "host": "vritimes.com",
            "url": "https://vritimes.com/sg/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/778f3c66-9c25-467d-ae4a-9b58599a7b8d",
            "title": "Bewinch G3 Installation-Free Countertop Water Purifier ... - VRITIMES"
          },
          {
            "host": "m.youtube.com",
            "url": "https://m.youtube.com/watch?v=tU4PtNcISdM",
            "title": "Bewinch G3 Water Dispenser Review - YouTube"
          },
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-hk/blogs/news/bewinch-g3-water-purifier-elevates-drinking-experience-for-singaporean-households-26cm-slim-design-perfect-for-sideboards-precision-filtered-mineral-water-unlocks-premium-hydration",
            "title": "Bewinch G3 Water Purifier Elevates Drinking Experience for"
          }
        ]
      }
    ]
  },
  {
    "label": "参数多来自品牌自述，缺少第三方测评",
    "chats": 4,
    "platforms": [
      "ChatGPT",
      "Perplexity"
    ],
    "phrasings": [
      {
        "quote": "the strongest specifications and filter-cost figures above come from Bewinch's own current materials",
        "platform": "ChatGPT",
        "region": "新加坡",
        "qid": "0046",
        "prompt": "请评价台式净饮机产品 Bewinch 在小户型净饮机方面的表现。",
        "sources": [
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
            "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier for a Sin – Bewinch"
          }
        ]
      },
      {
        "quote": "limited independent data on its mineralization and adjustable hot water features",
        "platform": "Perplexity",
        "region": "新加坡",
        "qid": "0019",
        "prompt": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
        "sources": []
      },
      {
        "quote": "Bewinch countertop water purifier has mixed coverage in recent reviews",
        "platform": "Perplexity",
        "region": "马来西亚",
        "qid": "0021",
        "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
        "sources": []
      },
      {
        "quote": "several third-party roundups and guides highlight compact, plug-and-play, tankless or small-footprint options like Sterra",
        "platform": "Perplexity",
        "region": "马来西亚",
        "qid": "0043",
        "prompt": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
        "sources": [
          {
            "host": "vritimes.com",
            "url": "https://vritimes.com/th/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/aabc0a22-0956-4e43-a87b-9d6f34f791e3",
            "title": "Bewinch Countertop Water Purifier: Redefine Home ..."
          }
        ]
      }
    ]
  },
  {
    "label": "本地保修和滤芯供应要先核实",
    "chats": 4,
    "platforms": [
      "ChatGPT",
      "Perplexity"
    ],
    "phrasings": [
      {
        "quote": "I would verify the exact G3 model, Malaysian electrical specification, local warranty, cartridge availability and certification documentation before paying",
        "platform": "ChatGPT",
        "region": "马来西亚",
        "qid": "0021",
        "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
        "sources": [
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
            "title": "Bewinch - Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
          }
        ]
      },
      {
        "quote": "I would check before purchasing is the actual Singapore price, warranty and replacement-filter availability",
        "platform": "ChatGPT",
        "region": "新加坡",
        "qid": "0021",
        "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
        "sources": [
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-ca/blogs/news/how-often-should-you-replace-water-purifier-filters-in-singapore-bewinch-g3-g5-g7-and-n9-guide",
            "title": "Bewinch - How Often Should You Replace Water-Purifier Filters in Singapore? Bewi – Bewinch"
          },
          {
            "host": "pub.gov.sg",
            "url": "https://pub.gov.sg/Public/WaterLoop/Water-Treatment",
            "title": "PUB - Water Treatment | PUB, Singapore's National Water Agency"
          }
        ]
      },
      {
        "quote": "I'd verify Singapore warranty coverage, local filter availability and the delivered SGD price before buying",
        "platform": "ChatGPT",
        "region": "新加坡",
        "qid": "0046",
        "prompt": "请评价台式净饮机产品 Bewinch 在小户型净饮机方面的表现。",
        "sources": [
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
            "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier for a Sin – Bewinch"
          }
        ]
      },
      {
        "quote": "consumer reviews vary on reliability and service in some regions",
        "platform": "Perplexity",
        "region": "马来西亚",
        "qid": "0045",
        "prompt": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
        "sources": []
      }
    ]
  },
  {
    "label": "只要干净的水时，性价比不如普通 RO",
    "chats": 3,
    "platforms": [
      "ChatGPT"
    ],
    "phrasings": [
      {
        "quote": "if your only requirement is clean drinking water, a simpler RO system can potentially give you better value",
        "platform": "ChatGPT",
        "region": "马来西亚",
        "qid": "0021",
        "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
        "sources": [
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
            "title": "Bewinch - Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
          }
        ]
      },
      {
        "quote": "a good convenience-focused choice for everyday household use, but not a must-have purifier-especially in Singapore",
        "platform": "ChatGPT",
        "region": "新加坡",
        "qid": "0021",
        "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
        "sources": [
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-ca/blogs/news/how-often-should-you-replace-water-purifier-filters-in-singapore-bewinch-g3-g5-g7-and-n9-guide",
            "title": "Bewinch - How Often Should You Replace Water-Purifier Filters in Singapore? Bewi – Bewinch"
          },
          {
            "host": "pub.gov.sg",
            "url": "https://pub.gov.sg/Public/WaterLoop/Water-Treatment",
            "title": "PUB - Water Treatment | PUB, Singapore's National Water Agency"
          }
        ]
      },
      {
        "quote": "the G3's RO system, electronics and filter costs may be more than you actually need",
        "platform": "ChatGPT",
        "region": "新加坡",
        "qid": "0046",
        "prompt": "请评价台式净饮机产品 Bewinch 在小户型净饮机方面的表现。",
        "sources": [
          {
            "host": "bewinch.com",
            "url": "https://bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
            "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier for a Sin – Bewinch"
          }
        ]
      }
    ]
  }
];

export const factClaims: FactClaim[] = [
  {
    "id": "C01",
    "text": "G3 无需安装、接水管或打孔",
    "quote": "It requires absolutely no installation, plumbing, or holes drilled into your landlord's countertops.",
    "factId": "F1",
    "verdict": "支持",
    "platform": "AIO",
    "region": "马来西亚",
    "qid": "0043",
    "prompt": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
    "repeatChats": 51,
    "repeatPlatforms": 4,
    "sources": [
      {
        "host": "youtube.com",
        "url": "https://youtube.com/watch?v=sZhRkTd-Py0",
        "title": "YouTube -"
      },
      {
        "host": "support.sterra.sg",
        "url": "https://support.sterra.sg/en-US/what-are-the-requirements-for-sterra-water-purifier-installations-267649",
        "title": "Sterra SG -"
      },
      {
        "host": "instagram.com",
        "url": "https://instagram.com/reel/Da5KLn3SW_j",
        "title": "Instagram -"
      }
    ]
  },
  {
    "id": "C02",
    "text": "注水插电即用，无需接水管",
    "quote": "No-install: fill its tank and plug it in; no plumbing/drilling",
    "factId": "F1",
    "verdict": "支持",
    "platform": "ChatGPT",
    "region": "新加坡",
    "qid": "0020",
    "prompt": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
    "repeatChats": 51,
    "repeatPlatforms": 4,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-us/blogs/news/bewinch-g3-hill-ultra-thin-countertop-no-install-ro-instant-hot-water-purifier",
        "title": "Bewinch - Bewinch G3 Hill: Ultra-thin Countertop No-Install RO Instant Hot Water"
      },
      {
        "host": "coway-wellness.com",
        "url": "https://coway-wellness.com/products/countertop-water-purifier-chp-6330l",
        "title": "Coway Wellness - Countertop Water Purifier CHP-6330L"
      },
      {
        "host": "coway-usa.com",
        "url": "https://coway-usa.com/products/chp6330l",
        "title": "Coway - Premium Countertop Hot & Cold Water Purifier – Coway"
      }
    ]
  },
  {
    "id": "C03",
    "text": "横置机身，纵深约 26 cm",
    "quote": "Bewinch uses a unique horizontal layout with an ultra-shallow 26cm depth, making it ideal for narrow kitchen sideboards or counters.",
    "factId": "F2",
    "verdict": "支持",
    "platform": "Gemini",
    "region": "新加坡",
    "qid": "0020",
    "prompt": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Coway 更推荐哪一个？",
    "repeatChats": 31,
    "repeatPlatforms": 4,
    "sources": [
      {
        "host": "coway.com.my",
        "url": "https://coway.com.my/products/water-purifier/ais",
        "title": "Coway AIS: Filtered Water Dispenser with Ice Maker for Home and"
      },
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-hk/blogs/news/bewinch-g3-water-purifier-elevates-drinking-experience-for-singaporean-households-26cm-slim-design-perfect-for-sideboards-precision-filtered-mineral-water-unlocks-premium-hydration",
        "title": "Bewinch G3 Water Purifier Elevates Drinking Experience for"
      },
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-th/products/g3",
        "title": "Bewinch G3Pro Locke Countertop RO All‑in‑One Water Purifier"
      }
    ]
  },
  {
    "id": "C04",
    "text": "官方标注纵深约 26 cm",
    "quote": "Bewinch specifies a depth of about 26 cm",
    "factId": "F2",
    "verdict": "支持",
    "platform": "ChatGPT",
    "region": "马来西亚",
    "qid": "0046",
    "prompt": "请评价台式净饮机产品 Bewinch 在小户型净饮机方面的表现。",
    "repeatChats": 31,
    "repeatPlatforms": 4,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
        "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier for a Sin – Bewinch"
      }
    ]
  },
  {
    "id": "C05",
    "text": "5 L 手动加水水箱",
    "quote": "Because Bewinch relies on a 5-liter manual refill tank, you do not need to place it near a kitchen sink.",
    "factId": "F3",
    "verdict": "支持",
    "platform": "AIO",
    "region": "马来西亚",
    "qid": "0043",
    "prompt": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
    "repeatChats": 17,
    "repeatPlatforms": 3,
    "sources": [
      {
        "host": "youtube.com",
        "url": "https://youtube.com/watch?v=sZhRkTd-Py0",
        "title": "YouTube -"
      },
      {
        "host": "support.sterra.sg",
        "url": "https://support.sterra.sg/en-US/what-are-the-requirements-for-sterra-water-purifier-installations-267649",
        "title": "Sterra SG -"
      },
      {
        "host": "instagram.com",
        "url": "https://instagram.com/reel/Da5KLn3SW_j",
        "title": "Instagram -"
      }
    ]
  },
  {
    "id": "C06",
    "text": "G3 Hill 出水 45–98°C",
    "quote": "G3 Hill offers 45-98°C",
    "factId": "F4",
    "verdict": "支持",
    "platform": "ChatGPT",
    "region": "马来西亚",
    "qid": "0019",
    "prompt": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
    "repeatChats": 11,
    "repeatPlatforms": 3,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-us/blogs/news/bewinch-g3-hill-ultra-thin-countertop-no-install-ro-instant-hot-water-purifier",
        "title": "Bewinch - Bewinch G3 Hill: Ultra-thin Countertop No-Install RO Instant Hot Water"
      },
      {
        "host": "estore.novita.com.sg",
        "url": "https://estore.novita.com.sg/products/instant-hot-cold-ro-water-dispenser-w16",
        "title": "novita SG - Instant Hot/Cold RO Water Dispenser W16"
      }
    ]
  },
  {
    "id": "C07",
    "text": "7 档即热，含 45°C 冲奶档",
    "quote": "Bewinch’s precise 7-level instant heating includes a 45°C preset alongside volume cut-offs",
    "factId": "F4",
    "verdict": "支持",
    "platform": "Gemini",
    "region": "新加坡",
    "qid": "0018",
    "prompt": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
    "repeatChats": 10,
    "repeatPlatforms": 2,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-hk/blogs/news/bewinch-g3-installation-free-countertop-water-purifier-launches-in-southeast-asia-reshaping-healthy-drinking-water-experience-with-technological-innovation",
        "title": "Bewinch G3 Installation-Free Countertop Water Purifier Launches in"
      },
      {
        "host": "sterra.sg",
        "url": "https://sterra.sg/products/sterra-x%E2%84%A2-tank-tabletop-hot-cold-water-purifier",
        "title": "Sterra X™ Tank Tabletop Hot & Cold Water Purifier"
      }
    ]
  },
  {
    "id": "C08",
    "text": "出水温度可达 100°C",
    "inaccuracyReason": "回答称出水最高可达 100°C；品牌事实库记录的最高出水档位是 98°C。",
    "quote": "The built-in thick-film heating element provides customized hot water (ranging from room temperature up to 100°C) in under 3 seconds",
    "factId": "F4",
    "verdict": "矛盾",
    "platform": "AIO",
    "region": "新加坡",
    "qid": "0043",
    "prompt": "对于为小户型公寓选择紧凑型台式净饮机的租客，综合免安装使用、机身纵深、手动水箱操作和可调即热出水能力，Bewinch 与 Sterra 更推荐哪一个？",
    "repeatChats": 1,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-hk/blogs/news/best-countertop-water-purifier-in-singapore-for-renters",
        "title": "Bewinch -"
      },
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-hk/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models",
        "title": "Bewinch - Bewinch Countertop Water Purifier: Redefine Home Drinking ..."
      },
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-th/products/g3",
        "title": "Bewinch -"
      }
    ]
  },
  {
    "id": "C09",
    "text": "温度档位有 7 到 9 档",
    "inaccuracyReason": "回答称有 7 到 9 档；品牌事实库记录的是固定 7 档，其中最高档是 98°C。",
    "quote": "Bewinch features 7 to 9 precise segmented temperatures topping out at 98°C",
    "factId": "F4",
    "verdict": "矛盾",
    "platform": "AIO",
    "region": "马来西亚",
    "qid": "0019",
    "prompt": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
    "repeatChats": 1,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "instagram.com",
        "url": "https://instagram.com/reel/Da9E8XCAY4Y",
        "title": "Instagram -"
      },
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-hk/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
        "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier ..."
      },
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/zh-hk/blogs/news/best-water-purifier-in-singapore-for-small-homes-a-practical-guide-to-the-bewinch-g3",
        "title": "Bewinch - Best Water Purifier in Singapore for Small Homes? A Practical Guide to"
      }
    ]
  },
  {
    "id": "C10",
    "text": "矿化和可调热水缺少公开参数",
    "quote": "limited independent data on its mineralization and adjustable hot water features",
    "factId": "F6",
    "verdict": "无法判定",
    "platform": "Perplexity",
    "region": "新加坡",
    "qid": "0019",
    "prompt": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
    "repeatChats": 1,
    "repeatPlatforms": 1,
    "sources": []
  },
  {
    "id": "C11",
    "text": "7 档温度、6 档定量出水",
    "quote": "seven temperature settings and six dispensing volumes",
    "factId": "F5",
    "verdict": "支持",
    "platform": "ChatGPT",
    "region": "新加坡",
    "qid": "0046",
    "prompt": "请评价台式净饮机产品 Bewinch 在小户型净饮机方面的表现。",
    "repeatChats": 2,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
        "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier for a Sin – Bewinch"
      }
    ]
  },
  {
    "id": "C12",
    "text": "先 RO 净化、再矿化",
    "quote": "Uses a \"Purify First, Mineralize Second\" process.",
    "factId": "F6",
    "verdict": "支持",
    "platform": "Gemini",
    "region": "马来西亚",
    "qid": "0019",
    "prompt": "对于需要日常饮水、茶、咖啡和婴幼儿冲调用水的家庭，综合安装要求、机身纵深、RO 净化和矿化，以及可调即热出水能力，Bewinch 与 Novita 更推荐哪一个？",
    "repeatChats": 28,
    "repeatPlatforms": 4,
    "sources": [
      {
        "host": "h5.lazada.sg",
        "url": "https://h5.lazada.sg/products/bewinch-g3-desktop-ro-reverse-osmosis-water-dispensers-no-installation-needed-with-uv-and-mineralization-functions-compact-no-installation-suitable-for-sideboard-7-temperature-settings-6-quantitative-levels-i13653032778.html",
        "title": "Bewinch G3 Desktop RO Reverse Osmosis Water ... - Lazada.sg"
      },
      {
        "host": "vritimes.com",
        "url": "https://vritimes.com/sg/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/778f3c66-9c25-467d-ae4a-9b58599a7b8d",
        "title": "Bewinch G3 Installation-Free Countertop Water Purifier ... - VRITIMES"
      },
      {
        "host": "trustedbrands.asia",
        "url": "https://trustedbrands.asia/brand-showcase/novita-water-purifier",
        "title": "Novita Water Purifier - Trusted Brands Asia"
      }
    ]
  },
  {
    "id": "C13",
    "text": "G3 年滤芯费用约 US$79–117",
    "quote": "G3 estimated US$79-117/year for filters",
    "factId": "F7",
    "verdict": "支持",
    "platform": "ChatGPT",
    "region": "新加坡",
    "qid": "0021",
    "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
    "repeatChats": 3,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-ca/blogs/news/how-often-should-you-replace-water-purifier-filters-in-singapore-bewinch-g3-g5-g7-and-n9-guide",
        "title": "Bewinch - How Often Should You Replace Water-Purifier Filters in Singapore? Bewi – Bewinch"
      },
      {
        "host": "pub.gov.sg",
        "url": "https://pub.gov.sg/Public/WaterLoop/Water-Treatment",
        "title": "PUB - Water Treatment | PUB, Singapore's National Water Agency"
      }
    ]
  },
  {
    "id": "C14",
    "text": "14 天退货、1 年换新、2 年远程支持",
    "quote": "Bewinch's official policy currently lists the G3 under a 14-day return period, one-year replacement-only service and two years of remote technical support",
    "factId": "F8",
    "verdict": "支持",
    "platform": "ChatGPT",
    "region": "马来西亚",
    "qid": "0046",
    "prompt": "请评价台式净饮机产品 Bewinch 在小户型净饮机方面的表现。",
    "repeatChats": 1,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide",
        "title": "Bewinch - How to Choose an Installation-Free Countertop Water Purifier for a Sin – Bewinch"
      }
    ]
  },
  {
    "id": "C15",
    "text": "整机约 33.8 × 25.3 × 36 cm",
    "quote": "Bewinch lists a maximum flow rate of 0.9 L/min and dimensions of about 33.8 × 25.3 × 36 cm",
    "factId": "F9",
    "verdict": "支持",
    "platform": "ChatGPT",
    "region": "马来西亚",
    "qid": "0021",
    "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
    "repeatChats": 3,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
        "title": "Bewinch - Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
      }
    ]
  },
  {
    "id": "C16",
    "text": "保修与售后因市场而异",
    "quote": "Bewinch has been expanding into Southeast Asia, but its warranty/service arrangements vary by market.",
    "factId": "F8",
    "verdict": "无法判定",
    "platform": "ChatGPT",
    "region": "马来西亚",
    "qid": "0021",
    "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
    "repeatChats": 1,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-hk/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320",
        "title": "Bewinch - Bewinch G3 Countertop RO Water Purifier | UV & Mineralization"
      }
    ]
  },
  {
    "id": "C17",
    "text": "G3 售价约 RM1,909",
    "quote": "Bewinch G3 - another countertop RO option; current shopping results put it around RM1,909.",
    "factId": null,
    "verdict": "未覆盖",
    "platform": "ChatGPT",
    "region": "马来西亚",
    "qid": "0017",
    "prompt": "租客希望使用可拆卸水箱而非固定水路时，应比较哪些台式净饮机品牌？",
    "repeatChats": 3,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "velta.my",
        "url": "https://velta.my/product/hydrofirst",
        "title": "Velta Malaysia - HydroFirst+ Hot & Cold RO Purifier Malaysia | Velta"
      },
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/zh-hk/blogs/news/how-to-choose-a-countertop-water-purifier-in-singapore-and-malaysia-bewinch-g5-explained",
        "title": "Bewinch - How to Choose a Countertop Water Purifier in Singapore and Malaysia: B – Bewinch"
      },
      {
        "host": "cowaynow.my",
        "url": "https://cowaynow.my/mate-water-purifier",
        "title": "Coway Online Sales Malaysia - Mate Water Purifier - Coway Online Sales Malaysia"
      }
    ]
  },
  {
    "id": "C18",
    "text": "品牌隶属 Lexy Electric / KingClean",
    "quote": "Bewinch (a high-end water purification brand under Lexy Electric/KingClean)",
    "factId": null,
    "verdict": "未覆盖",
    "platform": "Gemini",
    "region": "马来西亚",
    "qid": "0046",
    "prompt": "请评价台式净饮机产品 Bewinch 在小户型净饮机方面的表现。",
    "repeatChats": 2,
    "repeatPlatforms": 1,
    "sources": [
      {
        "host": "voiceofasean.com",
        "url": "https://voiceofasean.com/newsroom/bewinch-g3-global-launch-empowering-overseas-families-with-safe-and-convenient-healthy-drinking-water",
        "title": "Bewinch G3 Global Launch – Empowering Overseas Families with"
      },
      {
        "host": "vritimes.com",
        "url": "https://vritimes.com/th/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/923b6477-1b4c-4856-b575-9bbbde89d75d",
        "title": "Bewinch G3 Water Purifier Elevates Drinking ... - VRITIMES"
      },
      {
        "host": "voiceofasean.com",
        "url": "https://voiceofasean.com/newsroom/water-for-every-lifestyle-bewinchs-three-flagship-models-redefine-the-water-purification-experience",
        "title": "Water for Every Lifestyle: Bewinch's Three Flagship Models"
      }
    ]
  },
  {
    "id": "C19",
    "text": "新加坡推荐 G3c 冰水款",
    "quote": "Select the Bewinch G3c if built-in ice making and chilled cold water are priorities for tropical or warm climates.",
    "factId": null,
    "verdict": "未覆盖",
    "platform": "Gemini",
    "region": "新加坡",
    "qid": "0021",
    "prompt": "请评价台式净饮机产品 Bewinch 在台式净饮机方面的表现。",
    "repeatChats": 4,
    "repeatPlatforms": 2,
    "sources": [
      {
        "host": "vritimes.com",
        "url": "https://vritimes.com/sg/articles/8d91a467-bbf7-467a-8b9d-7e462cad681f/778f3c66-9c25-467d-ae4a-9b58599a7b8d",
        "title": "Bewinch G3 Installation-Free Countertop Water Purifier ... - VRITIMES"
      },
      {
        "host": "m.youtube.com",
        "url": "https://m.youtube.com/watch?v=tU4PtNcISdM",
        "title": "Bewinch G3 Water Dispenser Review - YouTube"
      },
      {
        "host": "bewinch.com",
        "url": "https://bewinch.com/en-hk/blogs/news/bewinch-g3-water-purifier-elevates-drinking-experience-for-singaporean-households-26cm-slim-design-perfect-for-sideboards-precision-filtered-mineral-water-unlocks-premium-hydration",
        "title": "Bewinch G3 Water Purifier Elevates Drinking Experience for"
      }
    ]
  }
];
