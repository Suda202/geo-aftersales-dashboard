// 导航配置数据
// 后续可迁移到 API 或配置文件

import type { NavItem } from "@/types";

export const navItems: NavItem[] = [
  {
    id: "assistant",
    label: "助手",
    icon: "🤖",
    description: "与 agent 对话，快速生成分析任务",
    href: "/assistant",
    priority: "P0",
    group: "assistant"
  },
  {
    id: "overview",
    label: "概览分析",
    icon: "📊",
    description: "可见性、份额、排名与行动入口",
    href: "/overview",
    priority: "P0",
    group: "general"
  },
  {
    id: "prompts",
    label: "监测问题",
    icon: "🧠",
    description: "监测主题分组、回答记录与监测问题管理",
    href: "/prompts",
    priority: "P0",
    group: "general"
  },
  {
    id: "knowledge",
    label: "知识库",
    icon: "📚",
    description: "多来源导入入口与后续结构扩展",
    href: "/knowledge",
    priority: "P2",
    group: "general"
  },
  {
    id: "brands",
    label: "品牌",
    icon: "🏷️",
    description: "品牌名称、域名与追踪范围管理",
    href: "/brands",
    priority: "P0",
    group: "setting"
  },
  {
    id: "personas",
    label: "用户画像",
    icon: "👥",
    description: "目标买家画像，加入监测问题后按画像口吻提问",
    href: "/personas",
    priority: "P1",
    group: "setting"
  },
  {
    id: "settings",
    label: "公司信息",
    icon: "⚙️",
    description: "品牌简介、目标市场、受众分布",
    href: "/settings",
    priority: "P1",
    group: "setting"
  }
];
