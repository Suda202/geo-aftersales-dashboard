/**
 * 组织层级：总部 → 区域 → 国家。子品牌/产品线用「项目」承载，不在组织里。
 * 每个身份挂一个组织节点，能看到的国家 = 该节点下的全部国家；项目只要有一个国家在范围内就可见。
 * 原型不做真登录：侧栏「当前身份」切换演示三种视角。
 */
export type OrgLevel = "总部" | "区域" | "国家";

export type OrgRegion = {
  id: string;
  name: string;
  /** 下属国家（与 projects.ts 的 marketOptions 同名） */
  countries: string[];
};

export const orgRegions: OrgRegion[] = [
  { id: "sea", name: "东南亚", countries: ["新加坡", "马来西亚", "泰国"] },
  { id: "eu", name: "欧洲", countries: ["英国"] },
  { id: "na", name: "北美", countries: ["美国"] },
  { id: "ea", name: "东亚", countries: ["日本"] },
];

export const allCountries = orgRegions.flatMap((region) => region.countries);

export type Identity = {
  id: string;
  /** 成员姓名（演示） */
  member: string;
  title: string;
  level: OrgLevel;
  /** 区域 id 或国家名；总部为空 */
  scope?: string;
};

export const identities: Identity[] = [
  { id: "hq", member: "陈总部", title: "总部 GEO 负责人", level: "总部" },
  { id: "sea", member: "Lim", title: "东南亚区域负责人", level: "区域", scope: "sea" },
  { id: "eu", member: "Oliver", title: "欧洲区域负责人", level: "区域", scope: "eu" },
  { id: "sg", member: "Tan", title: "新加坡国家团队", level: "国家", scope: "新加坡" },
  { id: "my", member: "Aisyah", title: "马来西亚国家团队", level: "国家", scope: "马来西亚" },
  { id: "gb", member: "Emma", title: "英国国家团队", level: "国家", scope: "英国" },
];

/** 身份能看到的国家 */
export function countriesOf(identity: Identity): string[] {
  if (identity.level === "总部") return allCountries;
  if (identity.level === "区域") return orgRegions.find((region) => region.id === identity.scope)?.countries ?? [];
  return identity.scope ? [identity.scope] : [];
}

/** 各级权限：总部管品牌信息与全部项目；区域管本区项目；国家只改项目内属于本国市场的提示词 */
export function permissionsOf(identity: Identity) {
  return {
    editBrand: identity.level === "总部",
    editProjects: identity.level !== "国家",
    viewGlobal: identity.level !== "国家",
  };
}
