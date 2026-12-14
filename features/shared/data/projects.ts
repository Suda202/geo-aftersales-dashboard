/**
 * 项目 = 一条产品线或一个子品牌（对应 Profound 的 Category）：竞品、国家、语言、AI 平台在项目里配置；
 * 主题和提示词不在项目里配，在「提示词」页管理，每条提示词关联一个项目。
 * 竞品存在品牌列表里（BrandRow.projectId），「品牌与项目」页的项目设置与提示词详情读写同一份。
 * dataReady=false 的项目是界面里新建的，还没有采集数据。
 */
export type Project = {
  id: string;
  /** 项目名称：产品线名称 */
  name: string;
  /** 国家（监测市场） */
  markets: string[];
  /** 监测语言 */
  languages: string[];
  /** 监测的 AI 平台 */
  platforms: string[];
  dataReady: boolean;
};

/** 可选国家；新加坡、马来西亚与回答记录里的 region 一致，其余国家暂无采集数据 */
export const marketOptions = ["新加坡", "马来西亚", "美国", "英国", "泰国", "日本"];

/** 国家 → 采集数据里的地区代码 */
export const marketCode: Record<string, string> = {
  新加坡: "SG",
  马来西亚: "MY",
  美国: "US",
  英国: "GB",
  泰国: "TH",
  日本: "JP",
};

export const languageOptions = ["英语", "中文", "马来语", "泰语", "日语"];

export const aiPlatformOptions = ["ChatGPT", "AIO", "AI Mode", "Gemini", "Perplexity"];

export const initialProjects: Project[] = [
  {
    id: "countertop",
    name: "台式净饮机",
    markets: ["新加坡", "马来西亚"],
    languages: ["英语"],
    platforms: ["ChatGPT", "AIO", "AI Mode", "Gemini", "Perplexity"],
    dataReady: true,
  },
  // 演示：欧美市场的第二条产品线，尚未采集，用来演示按组织层级看到的项目范围
  {
    id: "refrigerator",
    name: "冰箱",
    markets: ["英国", "美国"],
    languages: ["英语"],
    platforms: ["ChatGPT", "AIO", "Gemini", "Perplexity"],
    dataReady: false,
  },
];

/** 企业品牌信息：所有项目共用 */
export type BrandProfile = {
  companyName: string;
  brandName: string;
  domains: string[];
  aliases: string[];
};

export const initialBrandProfile: BrandProfile = {
  companyName: "Lexy Electrical",
  brandName: "Bewinch",
  domains: ["bewinch.com"],
  aliases: ["碧云泉"],
};
