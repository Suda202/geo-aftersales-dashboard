export type BrandRow = {
  id: string;
  projectId: string;
  /** 图表里区分品牌用，不在表格里单独展示 */
  color: string;
  /** 品牌名称：界面展示，也用来在回答里识别品牌（不区分大小写） */
  name: string;
  /** 识别名：固定等于 name，界面不再单独编辑 */
  trackedName: string;
  /** 别名：品牌名覆盖不到的写法（中文名、本地语言名、缩写、常见拼错）；含品牌名的型号名不用填 */
  aliases: string[];
  domains: string[];
  isCurrent?: boolean;
};

/**
 * 台式净饮机项目的品牌。竞品按项目（产品线）配置，项目内所有国家共用，上限 10 个（2026-11-12 定）。
 * 名称、别名、域名取售前报告的品牌对象（report-data.json meta.objects）；提及数在页面里按回答数据实时算。
 */
export const brandRows: BrandRow[] = [
  {
    id: "bewinch",
    projectId: "countertop",
    color: "#4bb62f",
    name: "Bewinch",
    trackedName: "Bewinch",
    aliases: ["碧云泉"],
    domains: ["bewinch.com"],
    isCurrent: true,
  },
  {
    id: "aquatru",
    projectId: "countertop",
    color: "#0f8f8f",
    name: "AquaTru",
    trackedName: "AquaTru",
    aliases: [],
    domains: ["aquatru.com", "aquatruwater.com", "tryaquatru.com"],
  },
  {
    id: "waterdrop",
    projectId: "countertop",
    color: "#2769d8",
    name: "Waterdrop",
    trackedName: "Waterdrop",
    aliases: [],
    domains: ["waterdropfilter.com", "sg.waterdropfilter.com", "waterdropfilter.my"],
  },
  {
    id: "coway",
    projectId: "countertop",
    color: "#884fe6",
    name: "Coway",
    trackedName: "Coway",
    aliases: ["코웨이"],
    domains: ["coway.com.my", "coway.com.sg"],
  },
];
