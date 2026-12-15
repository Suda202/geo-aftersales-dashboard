// GA4 连接流程用的账号、媒体资源和事件。未调用 Google 接口。

export const ga4Scope = "https://www.googleapis.com/auth/analytics.readonly";

export const ga4Account = { name: "Bewinch Marketing", email: "analytics@bewinch.com" };

export type Ga4Property = {
  id: string;
  account: string;
  name: string;
  /** 没有网站数据流的资源不能连接 */
  stream?: { name: string; measurementId: string };
};

export const ga4Properties: Ga4Property[] = [
  { id: "412387905", account: "Bewinch", name: "Bewinch Online Store", stream: { name: "bewinch.com", measurementId: "G-7KQ2M9X4PL" } },
  { id: "398554120", account: "Bewinch", name: "Bewinch App" },
];

export const ga4Events = [
  { name: "purchase", label: "购买", keyEvent: true, revenue: true },
  { name: "generate_lead", label: "提交询盘", keyEvent: true, revenue: false },
  { name: "add_to_cart", label: "加入购物车", keyEvent: false, revenue: false },
];

export type Ga4Connection = {
  propertyId: string;
  propertyName: string;
  streamName: string;
  measurementId: string;
  accountEmail: string;
  connectedAt: string;
  /** null 表示首次导入还没完成 */
  syncedAt: string | null;
};
