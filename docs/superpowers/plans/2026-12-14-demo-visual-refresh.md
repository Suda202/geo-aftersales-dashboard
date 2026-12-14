# Demo 全站视觉更新 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按参考图统一 Demo 全部页面的视觉风格，保留左侧导航和现有功能。

**Architecture:** 在全局 CSS 中定义工作区背景及基础色彩，在 AppShell 中统一布局宽度和左导航。共用卡片、按钮和筛选样式后，再调整各页面的主要操作、数据容器和窄屏布局，避免给每页维护一套样式。

**Tech Stack:** Next.js、React、TypeScript、Tailwind CSS、ECharts；沿用既有依赖。

**Spec:** `docs/superpowers/specs/2026-12-14-demo-visual-refresh-design.md`

## Global Constraints

- 正文居中，同一内容宽度上限 1280px，桌面保持稳定侧边距。
- 现有产品导航留在左侧，保持菜单、顺序及项目切换。
- 保留现有数据、口径、模块、筛选、弹窗、抽屉及交互。图表只改样式，保留数据、单位和交互含义。
- 主要卡片使用 8px 圆角、细边框，弱化装饰性阴影，弹出层保留层级。
- 参考图仅用于视觉，不复制其品牌、数据、菜单与页脚。
- `/`、`/insights` 保持现有跳转。生产发布另行确认。

## Review Focus

- 390px：检查左导航仍在左侧，活动入口和项目切换可键盘访问。
- 1024px：检查概览的图表和排名在双栏空间不足时堆叠，不挤压坐标标签。
- 长表与窄屏：检查事实、提示词及引用表只在各自容器内滚动，页面没有横向溢出。
- 弹层：检查项目切换、事实弹窗、提示词抽屉不被导航或卡片裁切。
- 深色与样式预览：深色模式下正文和交互仍可读；`/style-preview` 的示例保有彼此不同的颜色。

### Task 1: 共用画布与左侧导航

**Files:** `app/globals.css`、`components/layout/AppShell/AppShell.tsx`、`components/layout/AppShell/ProjectSwitcher.tsx`、`ui/Card/Card.tsx`、`ui/Button/Button.tsx`。

**Interfaces:** 保留 `AppShell({ children })`、现有 `Card` / `Button` 调用及路由；提供 `.dashboard-workspace` 和 `.dashboard-content` 供共用容器使用。

- [ ] 记录 `/overview`、`/facts` 的 1440px 与 390px 基线：导航位置、工作区底色、窗口与正文宽度。
- [ ] 添加浅蓝工作区及轻微顶部渐变；主题 token 保持白卡、蓝色强调与暗色覆写。使用 8px 主要卡片圆角、浅边框。`AppShell` 正文居中限宽 1280px。桌面菜单留在左侧，窄屏缩为图标列，给菜单和项目切换保留可访问名称；检查浮层不裁切。
- [ ] 复查上述路由：`main` 与左栏不重叠，选择器能开关，正文不超过 1280px，暗色下仍可读。

### Task 2: 概览四个 tab

**Files:** `app/(dashboard)/overview/page.tsx`、`features/shared/components/GlobalFilters.tsx`、`features/overview/components/{OverviewPage,AccuracyContent,SentimentDrilldown,DimensionMatrix}.tsx`、`features/shared/components/charts/MultiLineTrendChart.tsx`。

**Interfaces:** 沿用 `OverviewPage`、`GlobalFilters` 和既有图表 props；不修改 mock、过滤维度、判定或计算。

- [ ] 统一白色筛选工具栏、蓝色选中线、紧凑白卡和表格分隔线。趋势卡与排名卡宽屏顶对齐，内容宽度不足时上下排列；保留图表图例、颜色语义、数值、日期和缩放行为。
- [ ] 检查四个 tab 在 1440px、1024px、390px 均可切换。分别检查日期过滤、引用矩阵和衰减顺序、情感主题展开、准确性筛选及到事实库的链接。宽表独立横向滚动，折线起止点及坐标单位与原版一致。

### Task 3: 工作台与管理页

**Files:** `features/{assistant,facts,knowledge,personas,prompts,settings}/components/*Page.tsx`、`app/style-preview/page.tsx`。

**Interfaces:** 使用 Task 1 的画布、宽度、卡片与按钮；原页面状态、事件、URL 和示例主题数据保持不变。

- [ ] 助手：标题、对话与建议区统一成白卡；窄屏建议区下移。提示词：统一工具条、主题列表和回答详情抽屉。知识库：对齐列表与详情的标题、卡片和导入操作。
- [ ] 用户画像、品牌事实、品牌与项目：统一标题/操作对齐和表格边框，宽表有独立滚动容器。编辑弹层保留原功能。样式预览仅更新外框与返回按钮，保留四种样式示例。
- [ ] 检查每个页面与主要状态：助手输入、提示词抽屉、知识库列表/详情、画像弹窗、事实添加弹窗、品牌编辑与项目弹窗。390px 下打开弹层并关闭，页面不横溢；样式预览的四种示例颜色保留。

### Task 4: 构建与交付验证

**Files:** 新建 `docs/superpowers/verification/2026-12-14-demo-visual-refresh.md` 记录端到端验收步骤和结果；仅按验收结果修补前述文件。

- [ ] `npm run build`：退出码 0，输出包含全部产品静态路由。构建产物与原有 `tsconfig.tsbuildinfo` 不纳入提交。
- [ ] 同一构建用 1440px 和 390px 逐页检查，附关键截图路径及复跑步骤；记录 1024px 概览检查结果。复核 `/` 与 `/insights` 仍导向 `/overview`。
- [ ] 审查最终差异，明确本地验证、提交和部署各自状态；不发布生产。
