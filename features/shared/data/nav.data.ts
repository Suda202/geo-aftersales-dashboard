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
    label: "提示词",
    icon: "🧠",
    description: "监测主题分组、回答记录与提示词管理",
    href: "/prompts",
    priority: "P0",
    group: "general"
  },
  {
    id: "attribution",
    label: "AI 来源转化",
    icon: "🎯",
    description: "汇总 GA4、电商、GSC 与 Bing 数据，按平台和落地页看 AI 带来的访问、咨询与下单",
    href: "/attribution",
    priority: "P1",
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
    id: "facts",
    label: "品牌事实",
    icon: "✅",
    description: "品牌自己声明的可核查事实，概览「准确性」拿 AI 说法逐条比对",
    href: "/facts",
    priority: "P1",
    group: "setting"
  },
  {
    id: "settings",
    label: "品牌与项目",
    icon: "⚙️",
    description: "品牌信息与项目设置（产品线、竞品、AI 平台）",
    href: "/settings",
    priority: "P1",
    group: "setting"
  }
];
