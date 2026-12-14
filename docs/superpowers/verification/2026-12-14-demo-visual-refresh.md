# Demo 视觉更新验收

- `npm run build`：通过，12 个静态页面；Browserslist 仅提示数据版本较旧。
- Chrome + Playwright：18 组视口与路由检查通过。1440px、390px 各检查概览、助手、提示词、知识库、用户画像、品牌事实、品牌与项目、样式预览；1024px 和 768px 检查概览。
- 交互覆盖：概览四个 tab、项目菜单与新建弹窗、品牌编辑、事实添加、画像新建、知识库详情与文件导入入口、提示词主题展开及详情抽屉、助手输入。准确性检查了无法判定筛选及核对依据无需横向滚动。
- 调整记录：768px 起显示左导航文字；更窄时保留有无障碍名称的左侧图标栏。准确性按 Profound 的阅读顺序采用三个主指标，未覆盖和无法判定移为补充数字；移动端证据纵向排布。引用页只标实际回答引用；尚无法定位页面中直接导致错误的段落。
- 已知限制：窄屏使用自定义对比日期时，旧版弹层仍可能越过视口，未在本次修改。

## 复跑

运行 `npm run build` 后，用支持 clean URL 的本地静态服务器服务 `out/`（`/overview` 等映射到对应 `.html`），或使用开发服务。环境需已有 Playwright 和 Chromium；无需给 Demo 新增依赖。

```bash
DEMO_URL=http://localhost:3000 \
PLAYWRIGHT_PATH=/path/to/node_modules/playwright \
BROWSER_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
SHOTS=/tmp/demo-visual-shots \
node scripts/verify-demo-visual.cjs
```

`BROWSER_PATH` 可省略，此时 Playwright 使用其自带浏览器；`SHOTS` 可省略。预期 18 行 `PASS`，退出码 0。
