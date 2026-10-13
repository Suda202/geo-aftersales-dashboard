// 用户画像（Persona）：描述一类目标买家，加入监测问题后，按该画像的口吻向 AI 提问。
// 三个画像与「公司信息 → 受众分布」一致；当前监测问题都还没挂画像，所以监测问题数为 0。

export type Persona = {
  id: string;
  name: string;
  /** 人群特征：年龄、家庭结构等 */
  demographics: string;
  /** 职业 / 家庭角色 */
  occupation: string;
  /** 行为与偏好 */
  behavior: string;
  promptCount: number;
  lastEdited: string;
};

export const personas: Persona[] = [
  {
    id: "persona-small-apartment",
    name: "小户型公寓住户",
    demographics: "25–40 岁 · 独居或二人户",
    occupation: "城市白领",
    behavior: "台面空间有限 · 偏好浅机身、免安装",
    promptCount: 0,
    lastEdited: "2026-09-14",
  },
  {
    id: "persona-renter-family",
    name: "租房家庭",
    demographics: "28–45 岁 · 有孩家庭",
    occupation: "双职工家庭",
    behavior: "不能改水路 · 搬家要能带走",
    promptCount: 0,
    lastEdited: "2026-09-14",
  },
  {
    id: "persona-infant-elderly",
    name: "婴幼儿/老人家庭",
    demographics: "30–55 岁 · 三代同堂",
    occupation: "家庭采购决策人",
    behavior: "关注多档水温 · 取水安全",
    promptCount: 0,
    lastEdited: "2026-09-14",
  },
];

/** 筛选里代表「监测问题没有挂画像」的选项值 */
export const NO_PERSONA_VALUE = "no-persona";
