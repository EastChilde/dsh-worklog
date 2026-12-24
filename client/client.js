/**
 * dsh-worklog —— 浏览器端（v0.4）
 *
 * 仍然走 DSH 的官方客户端插件约定：宿主用 window.__ModuleLoader__.load({ id, factory })
 * 加载本文件；工厂返回 { name, inject, apply }。
 *
 * 结构：
 *   · 一个模块级 store：所有入口（侧栏、头部抽屉、设置页）共享同一份任务状态
 *   · 每个入口一个 shadow root：样式与宿主隔离，主题 token 自动继承
 *   · 视图：今天 / 回顾 / 项目，另有全局搜索、任务详情、项目管理和周报
 *   · 所有写操作仍只走 /dsh-worklog/task 等 HTTP 接口；数据文件形状不变
 */
window.__ModuleLoader__.load({
  id: '@eastchilde/dsh-worklog',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')

    const KEY = 'dsh-worklog'
    const API = '/dsh-worklog'
    const CSS = "\n/* dsh-worklog · production styles (embedded inside the plugin shadow root) */\n.wl-root {\n  --canvas: var(--dsw-alias-bg-base, #f7f8fb);\n  --surface: var(--dsw-alias-bg-layer-1, #ffffff);\n  --surface-2: var(--dsw-alias-bg-layer-2, #f1f3f8);\n  --surface-3: color-mix(in srgb, var(--ink) 8%, var(--surface-2));\n  --ink: var(--dsw-alias-label-primary, #1c2230);\n  --ink-2: color-mix(in srgb, var(--ink) 78%, transparent);\n  --muted: color-mix(in srgb, var(--dsw-alias-label-secondary, #7a8498) 84%, var(--dsw-alias-label-primary, #1c2230));\n  --line: var(--dsw-alias-border-l1, #e4e8f0);\n  --line-2: var(--dsw-alias-border-l2, #d8deea);\n  --brand: var(--dsw-alias-brand-primary, #5465f5);\n  --brand-2: color-mix(in srgb, var(--brand) 84%, var(--ink));\n  --brand-soft: color-mix(in srgb, var(--brand) 13%, transparent);\n  --done: var(--dsw-alias-state-success-primary, #1c9a71);\n  --done-soft: color-mix(in srgb, var(--done) 13%, transparent);\n  --doing: var(--dsw-alias-state-warn-primary, #b77718);\n  --doing-soft: color-mix(in srgb, var(--doing) 13%, transparent);\n  --blocked: var(--dsw-alias-state-error-primary, #ce4f4b);\n  --blocked-soft: color-mix(in srgb, var(--blocked) 12%, transparent);\n  --todo: var(--dsw-alias-state-idle-primary, #728096);\n  --todo-soft: color-mix(in srgb, var(--todo) 12%, transparent);\n  --on-brand: #fff;\n  --on-done: #fff;\n  --shadow: 0 18px 48px rgba(20,28,48,.13);\n  --shadow-soft: 0 3px 14px rgba(20,28,48,.055);\n  --overlay: rgba(20,28,48,.38);\n  position: relative;\n  box-sizing: border-box;\n  height: 100%;\n  overflow-x: hidden;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  container-type: inline-size;\n  container-name: wl;\n  background: var(--canvas);\n  color: var(--ink);\n  font-family: \"Segoe UI Variable\", \"Segoe UI\", \"Microsoft YaHei UI\", \"Microsoft YaHei\", sans-serif;\n  font-size: 13px;\n  line-height: 1.45;\n  -webkit-font-smoothing: antialiased;\n  text-rendering: optimizeLegibility;\n}\n.wl-root *, .wl-root *::before, .wl-root *::after { box-sizing: border-box; }\n.wl-root button, .wl-root input, .wl-root textarea, .wl-root select { font: inherit; color: inherit; }\n.wl-root button { cursor: pointer; }\n.wl-root button:focus-visible, .wl-root input:focus-visible, .wl-root textarea:focus-visible, .wl-root select:focus-visible,\n.wl-root [role=\"button\"]:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }\n.wl-root .search-top input:focus-visible, .wl-root .quick-main input:focus-visible,\n.wl-root .quick-detail input:focus-visible, .wl-root .quick-detail select:focus-visible,\n.wl-root .manage-edit:focus-visible, .wl-root .field input:focus-visible,\n.wl-root .field select:focus-visible, .wl-root .field textarea:focus-visible { outline: none; }\n.wl-root svg { display: block; flex: none; }\n.wl-root .hidden { display: none !important; }\n.wl-root .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }\n.wl-root .flex-spacer { flex: 1 1 auto; }\n.wl-root .app { display: flex; flex-direction: column; min-height: 100%; position: relative; background: var(--canvas); }\n.wl-root .topbar { position: sticky; top: 0; z-index: 15; background: var(--canvas); padding-bottom: 14px; }\n.wl-root select { color-scheme: inherit; }\n.wl-root select option { background-color: var(--surface); color: var(--ink); }\n.wl-root .primary-btn { color: var(--on-brand); }\n.wl-root .check.is-done { color: var(--on-done); }\n.wl-root .cal-cell.is-today .cal-num { color: var(--on-brand); }\n.wl-root .cal-cell.is-today.is-selected .cal-num { color: var(--on-brand); }\n.wl-root.has-overlay { overflow: hidden; }\n.wl-root .wl-error-banner {\n  display: flex; align-items: center; gap: 10px; margin: 0 28px 12px; padding: 10px 12px; border-radius: 11px;\n  background: var(--blocked-soft); color: var(--blocked); font-size: 12px;\n}\n.wl-root .wl-error-banner button { border: 0; background: transparent; color: inherit; text-decoration: underline; font-weight: 600; padding: 4px; }\n@keyframes wl-pulse { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }\n.wl-root .wl-loading { display: grid; place-items: center; min-height: 180px; color: var(--muted); font-size: 12.5px; }\n.wl-root .wl-loading span { animation: wl-pulse 1.3s ease-in-out infinite; }\n.wl-root .wl-skeleton { padding: 26px 28px; display: flex; flex-direction: column; gap: 10px; }\n.wl-root .wl-skeleton i { display: block; height: 12px; border-radius: 999px; background: var(--surface-2); animation: wl-pulse 1.3s ease-in-out infinite; }\n.wl-root .wl-skeleton i:nth-child(1) { width: 42%; height: 30px; margin-bottom: 8px; }\n.wl-root .wl-skeleton i:nth-child(2) { width: 100%; height: 82px; border-radius: 15px; }\n.wl-root .wl-skeleton i:nth-child(3) { width: 82%; }\n.wl-root .wl-skeleton i:nth-child(4) { width: 68%; }\n.wl-root .status-pill { position: relative; cursor: pointer; padding-right: 19px; }\n.wl-root .status-pill select {\n  position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: 0; margin: 0; padding: 0;\n  appearance: none; -webkit-appearance: none;\n}\n.wl-root .status-pill:focus-within { outline: 2px solid var(--brand); outline-offset: 2px; }\n.wl-root .status-pill .pill-chevron { position: absolute; right: 5px; top: 50%; transform: translateY(-50%); pointer-events: none; opacity: .75; }\n.wl-root .task-row.is-pending { opacity: .72; }\n.wl-root .task-row.is-pending .check { pointer-events: none; }\n.wl-root .quick-main input:disabled { opacity: .7; }\n.wl-root .drawer-save:disabled, .wl-root .primary-btn:disabled { opacity: .55; cursor: default; }\n.wl-root .wl-manage-modal { width: min(650px, calc(100vw - 32px)); }\n.wl-root .manage-head { display: flex; align-items: flex-start; gap: 11px; padding: 17px 18px 12px; }\n.wl-root .manage-head h3 { margin: 1px 0 0; font-size: 16px; font-weight: 650; }\n.wl-root .manage-head p { margin: 4px 0 0; color: var(--muted); font-size: 11.5px; }\n.wl-root .manage-body { padding: 0 18px 14px; }\n.wl-root .manage-row { display: flex; align-items: center; gap: 9px; min-height: 44px; padding: 7px 0; border-top: 1px solid var(--line); font-size: 12px; }\n.wl-root .manage-row:first-child { border-top: 0; }\n.wl-root .manage-row .manage-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 550; }\n.wl-root .manage-row .manage-count { flex: none; color: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; }\n.wl-root .manage-row .manage-edit { flex: 1; min-width: 0; height: 30px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-2); padding: 0 8px; font-size: 12px; }\n.wl-root .manage-row .manage-edit:focus { outline: 0; border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-soft); }\n.wl-root .manage-row .wl-mini { height: 28px; padding: 0 9px; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--muted); font-size: 11px; }\n.wl-root .manage-row .wl-mini:hover { background: var(--surface-2); color: var(--ink); }\n.wl-root .manage-row .wl-mini.danger { color: var(--blocked); }\n.wl-root .manage-row .wl-mini.danger:hover { background: var(--blocked-soft); border-color: color-mix(in srgb, var(--blocked) 40%, var(--line)); }\n.wl-root .manage-row .wl-mini.primary-lite { background: var(--brand-soft); border-color: color-mix(in srgb, var(--brand) 30%, var(--line)); color: var(--brand); font-weight: 600; }\n.wl-root .manage-hint { color: var(--muted); font-size: 10.5px; line-height: 1.55; padding-top: 9px; border-top: 1px solid var(--line); }\n.wl-root .manage-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 10px; border-top: 1px solid var(--line); }\n.wl-root .manage-actions .wl-mini { height: 30px; padding: 0 10px; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--muted); font-size: 11px; }\n.wl-root .manage-actions .wl-mini:hover { background: var(--surface-2); color: var(--ink); }\n.wl-root .manage-empty { padding: 20px 0; color: var(--muted); font-size: 12px; }\n.wl-root .wl-foot { padding: 4px 28px 26px; color: var(--muted); font-size: 10px; overflow-wrap: anywhere; opacity: .75; }\n.wl-root .project-back { display: inline-flex; align-items: center; gap: 5px; border: 0; background: transparent; color: var(--muted); font-size: 12px; padding: 4px 0; margin-bottom: 4px; }\n.wl-root .project-back:hover { color: var(--ink); }\n.wl-root .project-hero { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }\n.wl-root .project-hero .proj-mark { width: 44px; height: 44px; border-radius: 14px; font-size: 16px; }\n.wl-root .project-hero h2 { margin: 0; font-size: 21px; line-height: 1.2; letter-spacing: -.02em; }\n.wl-root .project-hero p { margin: 4px 0 0; color: var(--muted); font-size: 11.5px; }\n.wl-root .project-hero .project-hero-actions { margin-left: auto; display: flex; gap: 7px; flex-wrap: wrap; }\n.wl-root .wl-detail-error { margin: 0 0 10px; padding: 8px 10px; border-radius: 8px; background: var(--blocked-soft); color: var(--blocked); font-size: 11.5px; line-height: 1.5; }\n.wl-root .wl-unsaved { margin: 0 0 12px; padding: 9px 11px; border-radius: 9px; background: var(--doing-soft); color: var(--doing); font-size: 11.5px; }\n.wl-root .wl-unsaved p { margin: 0 0 7px; }\n.wl-root .wl-unsaved-btns { display: flex; gap: 6px; flex-wrap: wrap; }\n.wl-root .wl-unsaved-btns button { height: 26px; padding: 0 9px; border: 1px solid color-mix(in srgb, var(--doing) 35%, transparent); border-radius: 7px; background: transparent; color: inherit; font-size: 11px; }\n.wl-root .wl-unsaved-btns button:first-child { font-weight: 650; }\n.wl-root .report-tabs { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: 9px; background: var(--surface-2); margin-right: auto; }\n.wl-root .report-tab { height: 25px; border: 0; background: transparent; border-radius: 7px; padding: 0 9px; color: var(--muted); font-size: 11px; }\n.wl-root .report-tab.is-on { background: var(--surface); color: var(--ink); font-weight: 600; box-shadow: 0 1px 3px rgba(20,28,48,.08); }\n.wl-root .report-actions { flex-wrap: wrap; }\n.wl-root .report-empty { padding: 28px 12px; text-align: center; color: var(--muted); font-size: 12px; line-height: 1.7; }\n.wl-root .wl-load-error { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 44px 20px; color: var(--muted); font-size: 12.5px; text-align: center; }\n.wl-root .wl-load-error b { color: var(--ink-2); font-size: 14px; }\n.wl-root .wl-load-error .ghost-btn { border: 1px solid var(--line); }\n.wl-root .glance-item b { font-variant-numeric: tabular-nums; }\n.wl-root .wl-report-scope { color: var(--muted); font-size: 11px; }\n.wl-root .qchip.project-select.is-editing { padding-right: 3px; gap: 4px; }\n.wl-root .qchip.project-select.is-editing input {\n  width: 86px; min-width: 0; border: 0; outline: 0; background: transparent; color: inherit;\n  font-size: 11.5px; padding: 0 2px;\n}\n.wl-root .qchip.project-select.is-editing button {\n  width: 22px; height: 22px; border: 0; border-radius: 6px; background: transparent; color: var(--muted);\n  display: grid; place-items: center; padding: 0;\n}\n.wl-root .qchip.project-select.is-editing button:hover { background: var(--surface-2); color: var(--ink); }\n.wl-root .proj-title .proj-name { display: block; margin: 0; font-size: 13.5px; font-weight: 650; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.wl-root .proj-title .proj-sub { display: block; margin: 2px 0 0; color: var(--muted); font-size: 11px; }\n.wl-root .proj-bar { display: block; }\n.wl-root .manage-head .report-icon { width: 36px; height: 36px; border-radius: 11px; background: var(--brand-soft); color: var(--brand); display: grid; place-items: center; flex: none; }\n.wl-root .report-modal:focus, .wl-root .search-panel:focus, .wl-root .drawer:focus { outline: 0; }\n.wl-root .wl-empty-search { color: var(--muted); font-size: 12px; }\n.wl-root .search-active-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 10px 2px; color: var(--muted); font-size: 11px; line-height: 1.5; }\n.wl-root .search-active-row .text-btn { flex: none; color: var(--brand); }\n/* Overlays live inside the plugin's own area, not across the whole Harness window. */\n.wl-root .scrim {\n  top: var(--wl-top); left: var(--wl-left); right: auto; bottom: auto;\n  width: var(--wl-width); height: var(--wl-height);\n}\n.wl-root .search-panel {\n  left: var(--wl-center-x); top: var(--wl-dialog-top);\n  width: min(610px, calc(var(--wl-width) - 24px)); max-height: var(--wl-dialog-max);\n}\n.wl-root .report-modal {\n  left: var(--wl-center-x); top: var(--wl-dialog-top);\n  width: min(690px, calc(var(--wl-width) - 24px)); max-height: var(--wl-dialog-max);\n}\n.wl-root .report-modal.wl-manage-modal { width: min(650px, calc(var(--wl-width) - 24px)); }\n.wl-root .drawer {\n  top: var(--wl-top); right: var(--wl-right);\n  width: min(414px, var(--wl-width)); height: var(--wl-height);\n}\n.wl-root .toast { left: var(--wl-center-x); bottom: calc(var(--wl-bottom) + 22px); max-width: calc(var(--wl-width) - 24px); }\n.wl-root .toast .toast-text { max-width: calc(var(--wl-width) - 112px); }\n\n.topbar {\n  padding: 22px 28px 0;\n  display: grid;\n  grid-template-columns: minmax(0,1fr) auto minmax(0,1fr);\n  grid-template-areas: \"brand tabs actions\";\n  align-items: center;\n  gap: 16px;\n}\n.brand { grid-area: brand; display: flex; align-items: center; gap: 11px; min-width: 0; }\n.brandmark {\n  width: 38px; height: 38px; border-radius: 12px; flex: none;\n  display: grid; place-items: center; color: var(--brand); background: var(--brand-soft);\n  box-shadow: inset 0 0 0 1px rgba(84,101,245,.10);\n}\n.brand h1 { margin: 0; font-size: 16px; line-height: 1.2; font-weight: 650; letter-spacing: .01em; white-space: nowrap; }\n.brand p { margin: 4px 0 0; font-size: 12px; line-height: 1.2; color: var(--muted); white-space: nowrap; }\n.tabs {\n  grid-area: tabs; display: inline-flex; align-items: center; gap: 2px; padding: 3px;\n  border-radius: 12px; background: var(--surface-2);\n}\n.tab-btn {\n  flex: 1 1 0; height: 32px; padding: 0 16px; border: 0; border-radius: 9px;\n  background: transparent; color: var(--muted); white-space: nowrap;\n  font-size: 13px; line-height: 1; font-weight: 550;\n  display: inline-flex; align-items: center; justify-content: center; gap: 6px;\n  transition: background .15s, color .15s, box-shadow .15s;\n}\n.tab-btn:hover { color: var(--ink); }\n.tab-btn.active { background: var(--surface); color: var(--ink); font-weight: 650; box-shadow: 0 1px 4px rgba(20,28,48,.09); }\n.top-actions { grid-area: actions; justify-self: end; display: flex; align-items: center; gap: 6px; }\n.search-trigger {\n  height: 34px; min-width: 208px; padding: 0 8px 0 11px;\n  display: inline-flex; align-items: center; gap: 8px;\n  border: 1px solid var(--line); border-radius: 11px; background: var(--surface);\n  color: var(--muted); font-size: 12px; text-align: left;\n  transition: border-color .15s, box-shadow .15s;\n}\n.search-trigger:hover { border-color: var(--line-2); color: var(--ink-2); box-shadow: var(--shadow-soft); }\n.search-trigger .grow { flex: 1 1 auto; }\n.search-trigger kbd, .search-panel kbd {\n  font-family: inherit; font-size: 10.5px; line-height: 1; color: var(--muted);\n  border: 1px solid var(--line); border-radius: 5px; padding: 3px 5px; background: var(--surface-2);\n}\n.icon-btn {\n  width: 34px; height: 34px; display: grid; place-items: center; border: 1px solid transparent;\n  border-radius: 10px; background: transparent; color: var(--muted); flex: none;\n}\n.icon-btn:hover { background: var(--surface-2); color: var(--ink); }\n.page { display: none; padding: 20px 28px 34px; }\n.page.active { display: block; }\n.icon { width: 18px; height: 18px; }\n.icon-sm { width: 15px; height: 15px; }\n.icon-xs { width: 13px; height: 13px; }\n.pdot { width: 7px; height: 7px; border-radius: 50%; flex: none; display: inline-block; background: var(--pc, var(--muted)); }\n.sdot { width: 6px; height: 6px; border-radius: 50%; flex: none; display: inline-block; background: var(--muted); }\n.sdot.done { background: var(--done); }\n.sdot.doing { background: var(--doing); }\n.sdot.blocked { background: var(--blocked); }\n.sdot.todo { background: var(--todo); }\n.primary-btn {\n  height: 32px; padding: 0 14px; border: 0; border-radius: 10px;\n  background: var(--brand); color: #fff; font-size: 12.5px; font-weight: 650;\n  display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap;\n  box-shadow: 0 2px 7px rgba(84,101,245,.22);\n  transition: transform .12s, background .15s;\n}\n.primary-btn:hover { background: var(--brand-2); }\n.primary-btn:active { transform: translateY(1px); }\n.ghost-btn {\n  height: 32px; padding: 0 12px; display: inline-flex; align-items: center; gap: 6px;\n  border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--ink-2); font-size: 12px;\n}\n.ghost-btn:hover { border-color: var(--line-2); color: var(--ink); box-shadow: var(--shadow-soft); }\n.text-btn { border: 0; background: transparent; color: var(--muted); padding: 3px 4px; border-radius: 5px; font-size: 11.5px; }\n.text-btn:hover { color: var(--ink); background: var(--surface-2); }\n.glance { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; color: var(--ink-2); font-size: 12px; margin: 0 0 13px; }\n.glance-item { display: inline-flex; align-items: center; gap: 6px; }\n.glance-item b { color: var(--ink); font-weight: 650; font-variant-numeric: tabular-nums; }\n.glance .divider { width: 1px; height: 11px; background: var(--line-2); }\n.quick-card {\n  background: var(--surface); border: 1px solid var(--line); border-radius: 16px;\n  padding: 14px 14px 12px; box-shadow: var(--shadow-soft);\n  transition: border-color .15s, box-shadow .15s;\n}\n.quick-card:focus-within { border-color: color-mix(in srgb, var(--brand) 52%, var(--line)); box-shadow: 0 0 0 3px var(--brand-soft), var(--shadow-soft); }\n.quick-main { display: flex; align-items: center; gap: 10px; }\n.quick-plus { width: 24px; height: 24px; flex: none; display: grid; place-items: center; border-radius: 8px; background: var(--brand-soft); color: var(--brand); }\n.quick-main input {\n  flex: 1; min-width: 0; border: 0; outline: 0; padding: 4px 0; background: transparent;\n  font-size: 14px; line-height: 1.45; font-weight: 500;\n}\n.quick-main input::placeholder { color: var(--muted); font-weight: 400; opacity: .9; }\n.quick-main input.invalid { color: var(--blocked); }\n.quick-enter { flex: none; font-size: 10.5px; color: var(--muted); border: 1px solid var(--line); border-radius: 5px; padding: 3px 5px; }\n.quick-foot { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 12px; }\n.mini-seg { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: 9px; background: var(--surface-2); }\n.mini-seg button {\n  height: 26px; padding: 0 8px; border: 0; border-radius: 7px; background: transparent;\n  color: var(--muted); font-size: 11.5px; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;\n}\n.mini-seg button.active { background: var(--surface); color: var(--ink); font-weight: 600; box-shadow: 0 1px 3px rgba(20,28,48,.08); }\n.mini-seg button.active[data-mode=\"done\"] { color: var(--done); }\n.mini-seg button.active[data-mode=\"todo\"] { color: var(--brand); }\n.qchip {\n  height: 30px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;\n  padding: 0 8px; border: 1px solid var(--line); border-radius: 9px; background: transparent;\n  color: var(--ink-2); font-size: 11.5px;\n}\n.qchip:hover { background: var(--surface-2); color: var(--ink); }\n.qchip .qchip-label { max-width: 96px; overflow: hidden; text-overflow: ellipsis; }\n.project-select { position: relative; }\n.project-select select { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; }\n.quick-foot .primary-btn { margin-left: auto; }\n.quick-detail { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--line); }\n.quick-detail select, .quick-detail input {\n  height: 30px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-2); padding: 0 8px; font-size: 12px; color: var(--ink-2);\n}\n.quick-detail input { flex: 1; min-width: 140px; }\n.today-grid { display: grid; grid-template-columns: minmax(0,1fr) 292px; gap: 24px; align-items: start; }\n.section { margin-top: 22px; }\n.section:first-child { margin-top: 0; }\n.section-head { display: flex; align-items: center; gap: 8px; margin-bottom: 9px; }\n.section-title { display: flex; align-items: center; gap: 7px; min-width: 0; }\n.section-head h2 { margin: 0; font-size: 13px; font-weight: 650; letter-spacing: .005em; }\n.section-count { color: var(--muted); font-size: 11.5px; font-variant-numeric: tabular-nums; background: var(--surface-2); border-radius: 999px; padding: 2px 7px; }\n.task-card { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; box-shadow: var(--shadow-soft); }\n.task-row { display: flex; align-items: flex-start; gap: 9px; padding: 12px 10px 12px 12px; transition: background .13s; }\n.task-row + .task-row { border-top: 1px solid var(--line); }\n.task-row:hover { background: var(--surface-2); }\n.check {\n  width: 22px; height: 22px; flex: none; margin-top: 0; padding: 0; border-radius: 50%;\n  border: 1.7px solid var(--line-2); background: transparent; color: transparent;\n  display: grid; place-items: center; transition: border-color .15s, background .15s, color .15s;\n}\n.check:hover { border-color: var(--done); background: var(--done-soft); }\n.check.status-doing { border-color: color-mix(in srgb, var(--doing) 70%, var(--line)); }\n.check.status-blocked { border-color: color-mix(in srgb, var(--blocked) 70%, var(--line)); }\n.check.status-blocked:hover { border-color: var(--blocked); background: var(--blocked-soft); }\n.check.is-done { background: var(--done); border-color: var(--done); color: #fff; }\n.task-body { flex: 1 1 auto; min-width: 0; padding-top: 0; cursor: pointer; border: 0; outline: 0; }\n.task-title { font-size: 13.5px; line-height: 1.45; font-weight: 550; color: var(--ink); overflow-wrap: anywhere; }\n.task-row.is-done .task-title { color: var(--ink-2); font-weight: 450; }\n.task-row.is-done .check.is-done { box-shadow: 0 0 0 4px var(--done-soft); }\n.task-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 5px; color: var(--muted); font-size: 11.5px; line-height: 1.3; }\n.meta-item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }\n.meta-date.is-overdue { color: var(--blocked); font-weight: 550; }\n.meta-dot { width: 2px; height: 2px; border-radius: 50%; background: var(--line-2); flex: none; }\n.status-pill {\n  height: 20px; padding: 0 7px; border-radius: 999px; display: inline-flex; align-items: center; gap: 4px;\n  font-size: 10.5px; font-weight: 550; white-space: nowrap;\n}\n.status-pill.todo { background: var(--todo-soft); color: var(--todo); }\n.status-pill.doing { background: var(--doing-soft); color: var(--doing); }\n.status-pill.done { background: var(--done-soft); color: var(--done); }\n.status-pill.blocked { background: var(--blocked-soft); color: var(--blocked); }\n.priority-tag { display: inline-flex; align-items: center; gap: 3px; font-size: 11px; color: var(--muted); white-space: nowrap; }\n.priority-tag.high { color: var(--blocked); font-weight: 600; }\n.meta-done-time { color: var(--done); }\n.task-note {\n  margin-top: 5px; color: var(--muted); font-size: 11.5px; line-height: 1.5;\n  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;\n}\n.row-more {\n  flex: none; width: 26px; height: 26px; margin-top: -2px; padding: 0; display: grid; place-items: center;\n  border: 0; border-radius: 7px; background: transparent; color: var(--muted); opacity: .55;\n}\n.task-row:hover .row-more, .row-more:focus-visible { opacity: 1; }\n.row-more:hover { background: var(--surface-3); color: var(--ink); }\n.task-row.is-new { animation: wl-arrive .9s ease-out both; }\n@keyframes wl-arrive { from { background: var(--done-soft); } to { background: transparent; } }\n.empty-card {\n  background: var(--surface); border: 1px dashed var(--line-2); border-radius: 14px; padding: 18px 16px;\n  display: flex; align-items: center; gap: 11px; color: var(--muted); font-size: 12px; line-height: 1.55;\n}\n.empty-card .empty-icon { width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; background: var(--surface-2); color: var(--muted); flex: none; }\n.rail { display: flex; flex-direction: column; gap: 12px; }\n.panel { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 14px; box-shadow: var(--shadow-soft); }\n.panel-kicker { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px; font-weight: 600; color: var(--muted); letter-spacing: .02em; }\n.panel-kicker .spacer { flex: 1; }\n.week-total { display: flex; align-items: baseline; gap: 6px; margin-top: 8px; }\n.week-total b { font-size: 28px; line-height: 1; font-weight: 700; letter-spacing: -.03em; color: var(--ink); font-variant-numeric: tabular-nums; }\n.week-total span { color: var(--muted); font-size: 11.5px; }\n.week-chart { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; align-items: end; margin-top: 14px; height: 74px; }\n.bar-col { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 5px; height: 100%; min-width: 0; }\n.bar-track { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; height: 52px; width: 100%; }\n.bar-count { font-size: 10px; color: var(--muted); line-height: 1; font-variant-numeric: tabular-nums; min-height: 10px; }\n.bar { width: 100%; max-width: 18px; border-radius: 5px 5px 3px 3px; background: color-mix(in srgb, var(--done) 28%, var(--surface-2)); min-height: 3px; }\n.bar-col.is-today .bar { background: var(--done); }\n.bar-col.is-today .bar-count { color: var(--done); font-weight: 650; }\n.bar-day { font-size: 10px; color: var(--muted); line-height: 1; }\n.bar-col.is-today .bar-day { color: var(--ink); font-weight: 650; }\n.week-foot { margin-top: 11px; padding-top: 10px; border-top: 1px solid var(--line); display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 11px; }\n.week-foot b { color: var(--ink-2); font-weight: 600; }\n.next-list { margin-top: 9px; display: flex; flex-direction: column; }\n.next-item { display: flex; align-items: flex-start; gap: 10px; padding: 9px 0; border-top: 1px solid var(--line); border: 0; background: transparent; text-align: left; width: 100%; }\n.next-item:first-child { border-top: 0; padding-top: 2px; }\n.next-item:hover .next-title { color: var(--brand); }\n.next-date { flex: none; width: 36px; text-align: center; border-radius: 8px; background: var(--surface-2); padding: 5px 0 4px; }\n.next-date b { display: block; font-size: 14px; line-height: 1.1; font-weight: 650; font-variant-numeric: tabular-nums; color: var(--ink); }\n.next-date span { display: block; margin-top: 2px; font-size: 9.5px; color: var(--muted); }\n.next-copy { min-width: 0; flex: 1; }\n.next-title { font-size: 12px; line-height: 1.4; color: var(--ink); font-weight: 550; overflow-wrap: anywhere; }\n.next-meta { display: flex; align-items: center; gap: 5px; margin-top: 3px; font-size: 10.5px; color: var(--muted); flex-wrap: wrap; }\n.report-cta {\n  display: flex; align-items: center; gap: 12px; width: 100%; padding: 14px 14px 14px 14px; text-align: left;\n  border: 1px solid color-mix(in srgb, var(--brand) 18%, var(--line)); border-radius: 14px;\n  background: linear-gradient(135deg, var(--brand-soft), var(--surface) 72%);\n  color: var(--ink); box-shadow: var(--shadow-soft);\n}\n.report-cta:hover { border-color: color-mix(in srgb, var(--brand) 45%, var(--line)); }\n.report-cta-icon { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; background: var(--surface); color: var(--brand); flex: none; box-shadow: var(--shadow-soft); }\n.report-cta-copy { flex: 1; min-width: 0; }\n.report-cta-copy b { display: block; font-size: 12.5px; font-weight: 650; }\n.report-cta-copy span { display: block; margin-top: 3px; color: var(--muted); font-size: 11px; line-height: 1.5; }\n.report-cta > .icon { color: var(--brand); }\n.mobile-upcoming { display: none; }\n.view-head { display: flex; align-items: flex-end; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }\n.view-head h2 { margin: 0; font-size: 21px; line-height: 1.2; letter-spacing: -.02em; font-weight: 700; }\n.view-head p { margin: 5px 0 0; color: var(--muted); font-size: 12px; }\n.view-head .view-actions { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }\n.metric-row { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 10px; margin-bottom: 14px; }\n.metric-card { background: var(--surface); border: 1px solid var(--line); border-radius: 13px; padding: 12px 13px; display: flex; align-items: center; gap: 10px; min-width: 0; box-shadow: var(--shadow-soft); }\n.metric-icon { width: 30px; height: 30px; border-radius: 9px; flex: none; display: grid; place-items: center; background: var(--surface-2); color: var(--muted); }\n.metric-icon.done { background: var(--done-soft); color: var(--done); }\n.metric-icon.brand { background: var(--brand-soft); color: var(--brand); }\n.metric-copy { min-width: 0; }\n.metric-value { display: block; font-size: 21px; line-height: 1; font-weight: 700; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }\n.metric-label { display: block; margin-top: 4px; color: var(--muted); font-size: 10.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.review-grid { display: grid; grid-template-columns: minmax(0,1fr) 350px; gap: 14px; align-items: start; }\n.cal-panel { padding: 15px 16px 14px; }\n.cal-head { display: flex; align-items: center; gap: 4px; margin-bottom: 12px; }\n.cal-head h3 { margin: 0 2px; font-size: 14px; font-weight: 650; letter-spacing: .01em; white-space: nowrap; }\n.cal-nav { width: 28px; height: 28px; border: 0; border-radius: 8px; background: transparent; display: grid; place-items: center; color: var(--muted); }\n.cal-nav:hover { background: var(--surface-2); color: var(--ink); }\n.cal-head .today-link { margin-left: auto; border: 0; background: transparent; color: var(--brand); font-size: 11.5px; font-weight: 600; padding: 4px 5px; border-radius: 6px; }\n.cal-head .today-link:hover { background: var(--brand-soft); }\n.weekdays, .calendar { display: grid; grid-template-columns: repeat(7, minmax(0,1fr)); gap: 3px; }\n.weekdays { margin-bottom: 4px; }\n.weekdays span { text-align: center; font-size: 10.5px; color: var(--muted); line-height: 22px; }\n.cal-cell {\n  position: relative; min-height: 64px; padding: 5px 6px 6px; border: 1px solid transparent; border-radius: 10px;\n  background: transparent; text-align: left; display: flex; flex-direction: column; justify-content: space-between; min-width: 0;\n  transition: background .12s, border-color .12s;\n}\n.cal-cell:hover { background: var(--surface-2); }\n.cal-cell.is-out { opacity: .35; }\n.cal-cell.is-selected { background: var(--brand-soft); border-color: color-mix(in srgb, var(--brand) 40%, transparent); }\n.cal-cell.is-today .cal-num { color: #fff; background: var(--brand); }\n.cal-num { width: 23px; height: 23px; display: inline-grid; place-items: center; border-radius: 50%; font-size: 11.5px; line-height: 1; font-weight: 550; font-variant-numeric: tabular-nums; color: var(--ink-2); }\n.cal-foot { display: flex; align-items: center; justify-content: space-between; gap: 2px; min-height: 12px; }\n.cal-dots { display: flex; align-items: center; gap: 2px; }\n.cal-dot { width: 4px; height: 4px; border-radius: 50%; display: block; background: var(--muted); }\n.cal-dot.done { background: var(--done); }\n.cal-dot.doing { background: var(--doing); }\n.cal-dot.blocked { background: var(--blocked); }\n.cal-dot.todo { background: var(--todo); }\n.cal-total { font-size: 10px; line-height: 1; color: var(--muted); font-variant-numeric: tabular-nums; }\n.day-panel { padding: 16px 16px 14px; }\n.day-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding-bottom: 11px; border-bottom: 1px solid var(--line); }\n.day-eyebrow { color: var(--muted); font-size: 10.5px; font-weight: 600; letter-spacing: .05em; }\n.day-head h3 { margin: 4px 0 0; font-size: 17px; font-weight: 700; line-height: 1.2; letter-spacing: -.01em; }\n.day-head h3 small { font-size: 11.5px; font-weight: 450; color: var(--muted); margin-left: 5px; letter-spacing: 0; }\n.day-summary { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; margin: 10px 0 4px; font-size: 11.5px; color: var(--muted); }\n.day-summary .strong { color: var(--ink-2); font-weight: 600; }\n.day-list .task-row { padding-left: 2px; padding-right: 2px; }\n.day-list .task-row:hover { background: transparent; }\n.day-list .task-row:first-child { margin-top: 3px; }\n.day-panel .empty-card { margin-top: 12px; padding: 15px 12px; background: transparent; }\n.backfill-btn {\n  width: 100%; height: 34px; margin-top: 11px; border: 1px dashed var(--line-2); border-radius: 10px;\n  background: transparent; color: var(--muted); font-size: 12px; display: inline-flex; align-items: center; justify-content: center; gap: 5px;\n}\n.backfill-btn:hover { background: var(--surface-2); color: var(--ink); border-color: var(--line-2); }\n.project-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 12px; }\n.project-card {\n  display: block; width: 100%; text-align: left; background: var(--surface); border: 1px solid var(--line); border-radius: 15px;\n  padding: 15px 15px 13px; box-shadow: var(--shadow-soft); transition: border-color .15s, transform .15s, box-shadow .15s;\n}\n.project-card:hover { border-color: color-mix(in srgb, var(--brand) 34%, var(--line)); transform: translateY(-1px); box-shadow: 0 7px 20px rgba(34,42,70,.08); }\n.proj-head { display: flex; align-items: center; gap: 10px; }\n.proj-mark { width: 34px; height: 34px; border-radius: 11px; flex: none; display: grid; place-items: center; font-size: 13px; font-weight: 700; color: var(--pc); background: color-mix(in srgb, var(--pc) 14%, var(--surface)); }\n.proj-title { flex: 1; min-width: 0; }\n.proj-title h3 { margin: 0; font-size: 13.5px; font-weight: 650; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.proj-title p { margin: 2px 0 0; color: var(--muted); font-size: 11px; }\n.proj-percent { font-size: 12px; font-weight: 650; color: var(--ink-2); font-variant-numeric: tabular-nums; flex: none; }\n.proj-bar { height: 5px; background: var(--surface-2); border-radius: 999px; overflow: hidden; margin-top: 14px; }\n.proj-bar i { display: block; height: 100%; border-radius: inherit; background: var(--pc); }\n.proj-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 10px; color: var(--muted); font-size: 11px; }\n.proj-foot span { display: inline-flex; align-items: center; gap: 5px; }\n.proj-foot .needs { color: var(--ink-2); }\n.proj-foot .needs.zero { color: var(--muted); }\n.scrim { position: fixed; inset: 0; z-index: 40; background: var(--overlay); backdrop-filter: blur(2px); animation: fade-in .16s ease-out; }\n@keyframes fade-in { from { opacity: .0; } to { opacity: 1; } }\n.search-panel {\n  position: fixed; z-index: 41; left: 50%; top: 12vh; transform: translateX(-50%);\n  width: min(610px, calc(100vw - 32px)); max-height: 72vh; overflow: auto;\n  background: var(--surface); border: 1px solid var(--line-2); border-radius: 17px; box-shadow: 0 24px 64px rgba(20,28,48,.28);\n  animation: pop-in .16s ease-out;\n}\n@keyframes pop-in { from { opacity: 0; transform: translateX(-50%) translateY(-5px) scale(.99); } to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); } }\n.search-top { display: flex; align-items: center; gap: 9px; padding: 13px 15px; border-bottom: 1px solid var(--line); color: var(--muted); }\n.search-top input { flex: 1; min-width: 0; border: 0; background: transparent; outline: 0; font-size: 14px; color: var(--ink); padding: 2px 0; }\n.search-top input::placeholder { color: var(--muted); font-weight: 400; }\n.search-filters { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; padding: 10px 15px; border-bottom: 1px solid var(--line); }\n.filter-chips { display: inline-flex; align-items: center; gap: 3px; padding: 2px; border-radius: 9px; background: var(--surface-2); }\n.filter-chip { height: 25px; padding: 0 8px; border: 0; border-radius: 7px; background: transparent; color: var(--muted); font-size: 11px; white-space: nowrap; }\n.filter-chip:hover { color: var(--ink); }\n.filter-chip.active { background: var(--surface); color: var(--ink); font-weight: 600; box-shadow: 0 1px 3px rgba(20,28,48,.08); }\n.filter-select { height: 29px; max-width: 128px; padding: 0 23px 0 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); color: var(--ink-2); font-size: 11px; -webkit-appearance: none; appearance: none; background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%237a8498' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\"); background-repeat: no-repeat; background-position: right 8px center; }\n.search-results { padding: 7px 7px 9px; }\n.search-result { width: 100%; display: flex; align-items: flex-start; gap: 9px; padding: 9px 9px; border: 0; border-radius: 9px; background: transparent; text-align: left; }\n.search-result:hover, .search-result:focus-visible { background: var(--surface-2); }\n.search-result .sr-body { min-width: 0; flex: 1; }\n.search-result .sr-title { font-size: 12.5px; line-height: 1.4; font-weight: 550; color: var(--ink); overflow-wrap: anywhere; }\n.search-result .sr-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 4px; font-size: 10.5px; color: var(--muted); }\n.search-empty { padding: 28px 14px 32px; text-align: center; color: var(--muted); font-size: 12px; }\n.search-empty b { display: block; color: var(--ink-2); font-size: 13px; margin-bottom: 5px; }\n.search-section-label { padding: 7px 9px 4px; font-size: 10.5px; color: var(--muted); font-weight: 600; letter-spacing: .03em; }\n.drawer { position: fixed; z-index: 51; top: 0; right: 0; width: min(414px, 100vw); height: 100%; overflow: auto; background: var(--canvas); border-left: 1px solid var(--line-2); box-shadow: -20px 0 55px rgba(20,28,48,.20); padding: 20px 20px 22px; }\n.drawer-scrim { z-index: 50; }\n.drawer-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }\n.drawer-head .eyebrow { color: var(--muted); font-size: 11px; font-weight: 650; letter-spacing: .06em; }\n.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }\n.field > span, .field-label { color: var(--muted); font-size: 11px; font-weight: 600; }\n.field input, .field select, .field textarea, .quick-detail select, .quick-detail input {\n  width: 100%; min-width: 0; border: 1px solid var(--line); border-radius: 9px; background: var(--surface); color: var(--ink); font-size: 12.5px; line-height: 1.5; padding: 8px 9px;\n}\n.field input, .field select { height: 36px; padding-top: 0; padding-bottom: 0; }\n.field textarea { min-height: 104px; resize: vertical; }\n.field input:focus, .field select:focus, .field textarea:focus { outline: 0; border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-soft); }\n.field-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 0 10px; }\n.detail-times { margin: 4px 0 16px; color: var(--muted); font-size: 10.5px; line-height: 1.6; }\n.drawer-actions { display: flex; align-items: center; gap: 7px; padding-top: 13px; border-top: 1px solid var(--line); }\n.danger-link { height: 32px; padding: 0 6px; border: 0; background: transparent; color: var(--blocked); font-size: 12px; border-radius: 7px; }\n.danger-link:hover { background: var(--blocked-soft); }\n.drawer-actions .ghost-btn { background: transparent; }\n.report-modal { position: fixed; z-index: 41; left: 50%; top: 8vh; transform: translateX(-50%); width: min(690px, calc(100vw - 32px)); max-height: 84vh; overflow: auto; background: var(--surface); border: 1px solid var(--line-2); border-radius: 18px; box-shadow: 0 24px 64px rgba(20,28,48,.28); animation: pop-in-modal .16s ease-out; }\n@keyframes pop-in-modal { from { opacity: 0; transform: translateX(-50%) translateY(-5px) scale(.99); } to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); } }\n.report-head { display: flex; align-items: flex-start; gap: 11px; padding: 17px 18px 13px; }\n.report-head .report-icon { width: 36px; height: 36px; border-radius: 11px; background: var(--brand-soft); color: var(--brand); display: grid; place-items: center; flex: none; }\n.report-head h3 { margin: 1px 0 0; font-size: 16px; font-weight: 650; }\n.report-head p { margin: 4px 0 0; color: var(--muted); font-size: 11.5px; }\n.report-preview { margin: 0 18px 16px; padding: 16px 17px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface-2); max-height: 45vh; overflow: auto; }\n.report-preview h4 { margin: 0 0 4px; font-size: 15px; line-height: 1.35; font-weight: 700; }\n.report-preview .rp-sub { color: var(--muted); font-size: 11px; margin-bottom: 14px; }\n.rp-group + .rp-group { margin-top: 13px; }\n.rp-group h5 { display: flex; align-items: center; gap: 6px; margin: 0 0 6px; font-size: 12.5px; font-weight: 650; color: var(--ink); }\n.rp-group ul { margin: 0; padding-left: 18px; color: var(--ink-2); font-size: 12px; line-height: 1.8; }\n.rp-group li::marker { color: var(--muted); }\n.report-actions { display: flex; align-items: center; justify-content: flex-end; gap: 7px; padding: 13px 18px 16px; border-top: 1px solid var(--line); }\n.report-actions .ghost-btn { background: transparent; }\n.toast { position: fixed; z-index: 80; left: 50%; bottom: 26px; transform: translateX(-50%); min-width: 150px; max-width: calc(100vw - 32px); display: flex; align-items: center; gap: 10px; padding: 10px 11px 10px 13px; background: #202737; color: #f3f5fa; border-radius: 11px; box-shadow: 0 12px 36px rgba(14,22,40,.28); font-size: 12px; animation: toast-in .2s ease-out; }\n@keyframes toast-in { from { opacity: 0; transform: translateX(-50%) translateY(7px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }\n.toast .toast-ok { color: #69d4a6; }\n.toast .toast-undo { border: 0; background: transparent; color: #aeb9ff; font-weight: 600; padding: 3px 5px; border-radius: 5px; white-space: nowrap; }\n.toast .toast-undo:hover { background: rgba(255,255,255,.1); }\n.toast .toast-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 52vw; }\n@container wl (max-width: 760px) {\n.topbar {\n  padding: 18px 16px 0;\n  grid-template-columns: minmax(0,1fr) auto;\n  grid-template-areas: \"brand actions\" \"tabs tabs\";\n  gap: 14px 8px;\n}\n.brandmark { width: 34px; height: 34px; border-radius: 11px; }\n.brand h1 { font-size: 15px; }\n.brand p { font-size: 11.5px; }\n.tabs { width: 100%; }\n.search-trigger { width: 34px; min-width: 34px; padding: 0; justify-content: center; border-color: transparent; background: transparent; }\n.search-trigger .grow { display: none; }\n.search-trigger kbd { display: none; }\n.page { padding: 16px 16px 26px; }\n.glance { gap: 9px; font-size: 11.5px; margin-bottom: 11px; }\n.quick-enter { display: none; }\n.quick-foot { gap: 5px; }\n.quick-card { padding: 12px 12px 11px; border-radius: 14px; }\n.qchip { padding: 0 7px; }\n.qchip.optional .qchip-label { display: none; }\n.today-grid { grid-template-columns: minmax(0,1fr); gap: 0; }\n.today-rail { display: none; }\n.row-more { opacity: .75; }\n.mobile-upcoming { display: block; margin-top: 20px; }\n.view-head { align-items: center; }\n.view-head h2 { font-size: 18px; }\n.view-head p { display: none; }\n.metric-row { gap: 7px; }\n.metric-card { padding: 10px 9px; gap: 7px; border-radius: 11px; }\n.metric-icon { display: none; }\n.metric-value { font-size: 19px; }\n.metric-label { font-size: 10px; }\n.review-grid { grid-template-columns: minmax(0,1fr); gap: 12px; }\n.cal-panel { padding: 12px 10px 11px; }\n.cal-cell { min-height: 47px; padding: 4px 4px 5px; border-radius: 8px; }\n.cal-num { width: 21px; height: 21px; font-size: 11px; }\n.weekdays span { font-size: 10px; line-height: 20px; }\n.cal-head h3 { font-size: 13px; }\n.day-panel { padding: 14px 12px 12px; }\n.project-grid { grid-template-columns: minmax(0,1fr); gap: 9px; }\n.project-card { padding: 13px 13px 11px; border-radius: 13px; }\n.proj-bar { margin-top: 11px; }\n.drawer { top: auto; bottom: 0; right: 0; left: 0; width: 100%; max-height: 89vh; border-left: 0; border-top: 1px solid var(--line-2); border-radius: 20px 20px 0 0; box-shadow: 0 -20px 55px rgba(20,28,48,.24); padding: 17px 16px 20px; }\n.drawer-head { margin-bottom: 12px; }\n}\n@container wl (max-width: 760px) {\n.wl-root .wl-foot { padding-left: 16px; padding-right: 16px; }\n.wl-root .wl-error-banner { margin-left: 16px; margin-right: 16px; }\n.wl-root .manage-row { flex-wrap: wrap; }\n.wl-root .drawer { top: auto; bottom: var(--wl-bottom); left: var(--wl-left); right: auto; width: var(--wl-width); max-height: calc(var(--wl-height) * 0.89); }\n.wl-root .search-panel { top: var(--wl-dialog-top); max-height: var(--wl-dialog-max); }\n}\n\n/* 可读性与触达：评审后收紧的最小字号、对比和命中区域 */\n.wl-root .task-meta, .wl-root .task-note { font-size: 12px; }\n.wl-root .status-pill { font-size: 11px; height: 22px; }\n.wl-root .next-date span, .wl-root .bar-count, .wl-root .bar-day { font-size: 11px; }\n.wl-root .proj-title .proj-sub { font-size: 11.5px; }\n.wl-root .search-section-label, .wl-root .search-active-row { font-size: 11px; }\n.wl-root .manage-hint { font-size: 11px; }\n.wl-root .week-foot { font-size: 11.5px; }\n.wl-root .metric-label { font-size: 11px; }\n/* The broad .field rules intentionally keep width:100%; quick capture needs compact controls instead. */\n.wl-root .quick-detail select, .wl-root .quick-detail input {\n  height: 30px; width: auto; min-width: 0; box-sizing: border-box;\n  padding: 0 8px; line-height: 1.3; border-radius: 8px; background: var(--surface-2); color: var(--ink);\n}\n.wl-root .quick-detail select { flex: 0 0 auto; min-width: 104px; max-width: 190px; }\n.wl-root .quick-detail input { flex: 1 1 140px; min-width: 140px; }\n.wl-root .check, .wl-root .row-more, .wl-root .cal-nav { position: relative; }\n.wl-root .check::before { content: ''; position: absolute; inset: -5px; border-radius: 50%; }\n.wl-root .row-more::before { content: ''; position: absolute; inset: -3px; border-radius: 7px; }\n.wl-root .cal-nav::before { content: ''; position: absolute; inset: -2px; border-radius: 8px; }\n\n@media (prefers-reduced-motion: reduce) { .wl-root *, .wl-root *::before, .wl-root *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; } }\n"

    const STATUS = {
      todo: { label: '待开始', order: 0 },
      doing: { label: '进行中', order: 1 },
      blocked: { label: '已阻塞', order: 2 },
      done: { label: '已完成', order: 3 },
    }
    const STATUS_ORDER = ['todo', 'doing', 'blocked', 'done']
    const PRIORITY = {
      high: { label: '高', order: 0 },
      normal: { label: '中', order: 1 },
      low: { label: '低', order: 2 },
    }
    const PRIORITY_ORDER = ['high', 'normal', 'low']
    const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']
    const PROJECT_PALETTE = ['#6376ff', '#9a7bff', '#c99132', '#22a58d', '#4b8fcf', '#dd755b', '#a37de8', '#63a56d', '#cf7aa5', '#5b9aa8']

    const ICON_PATHS = {
      search: '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.2-3.2"></path>',
      check: '<path d="m5 12 4 4 10-10"></path>',
      checkCircle: '<circle cx="12" cy="12" r="9"></circle><path d="m8 12 2.6 2.6L16 9"></path>',
      chevronDown: '<path d="m6 9 6 6 6-6"></path>',
      chevronLeft: '<path d="m15 18-6-6 6-6"></path>',
      chevronRight: '<path d="m9 18 6-6-6-6"></path>',
      plus: '<path d="M12 5v14M5 12h14"></path>',
      flag: '<path d="M5 21V4m0 0h10l-2 4 2 4H5"></path>',
      sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"></path><circle cx="16" cy="7" r="2"></circle><circle cx="8" cy="17" r="2"></circle>',
      more: '<circle cx="5" cy="12" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle>',
      arrowRight: '<path d="M4 12h15m-6-6 6 6-6 6"></path>',
      arrowLeft: '<path d="M20 12H5m6-6-6 6 6 6"></path>',
      close: '<path d="m6 6 12 12M18 6 6 18"></path>',
      calendar: '<rect x="4" y="5" width="16" height="15" rx="4"></rect><path d="M8 3v4M16 3v4M4 10h16"></path>',
      folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"></path>',
      report: '<path d="M7 3h8l4 4v14H7z"></path><path d="M15 3v5h5M10 12h6M10 16h6M10 8h1"></path>',
      inbox: '<path d="M4 5h16v14H4z"></path><path d="M4 14h5l1.5 2h3L15 14h5"></path>',
      worklog: '<rect x="4" y="5" width="16" height="15" rx="4"></rect><path d="M8 3v4M16 3v4M4 10h16m-11.5 5 2.7 2.7L15.7 13"></path>',
      copy: '<rect x="8" y="8" width="11" height="12" rx="2"></rect><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"></path>',
    }

    function icon(name, cls) {
      const paths = ICON_PATHS[name] || ''
      return '<svg class="' + (cls || 'icon') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>'
    }

    function esc(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
      })
    }

    function pad2(n) { return String(n).padStart(2, '0') }
    function ymd(date) { return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) }
    function todayLocal() { return ymd(new Date()) }
    function parseYmd(value) {
      const parts = String(value || '').split('-').map(Number)
      return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1)
    }
    function addDays(value, n) {
      const d = parseYmd(value); d.setDate(d.getDate() + n); return ymd(d)
    }
    function diffDays(a, b) {
      return Math.round((parseYmd(a).getTime() - parseYmd(b).getTime()) / 86400000)
    }
    function fmtDay(value) {
      if (!value) return ''
      return parseInt(String(value).slice(5, 7), 10) + '月' + parseInt(String(value).slice(8, 10), 10) + '日'
    }
    function weekday(value) { return '周' + WEEKDAYS[parseYmd(value).getDay()] }
    function weekdayShort(value) { return WEEKDAYS[parseYmd(value).getDay()] }
    function toLocalDate(iso) {
      if (!iso) return ''
      const date = new Date(iso)
      return isNaN(date.getTime()) ? String(iso).slice(0, 10) : ymd(date)
    }
    function timeOf(iso) {
      if (!iso) return ''
      const date = new Date(iso)
      return isNaN(date.getTime()) ? String(iso).slice(11, 16) : pad2(date.getHours()) + ':' + pad2(date.getMinutes())
    }
    function stamp(iso) {
      if (!iso) return '—'
      const date = new Date(iso)
      if (isNaN(date.getTime())) return String(iso).slice(0, 16).replace('T', ' ')
      return fmtDay(ymd(date)) + ' ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes())
    }
    function completionDate(task) {
      return (task && task.status === 'done') ? (toLocalDate(task.doneAt) || task.date) : ''
    }
    function startOfWeek(value) {
      const d = parseYmd(value); const offset = (d.getDay() + 6) % 7
      d.setDate(d.getDate() - offset); return ymd(d)
    }
    function startOfMonth(value) { return String(value).slice(0, 7) + '-01' }
    function endOfMonth(value) {
      const parts = String(value).split('-').map(Number)
      return ymd(new Date(parts[0], parts[1], 0))
    }
    function isoDay(iso) { return iso ? String(iso).slice(0, 10) : '' }

    function safeStorageGet(key) {
      try { return window.localStorage.getItem(key) || '' } catch (err) { return '' }
    }
    function safeStorageSet(key, value) {
      try { window.localStorage.setItem(key, String(value == null ? '' : value)) } catch (err) {}
    }

    function projectColor(name) {
      const text = String(name || '')
      if (!text) return '#8994a8'
      let hash = 0
      for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
      return PROJECT_PALETTE[hash % PROJECT_PALETTE.length]
    }
    function projectDisplay(name) { return name || '未归类' }
    function normalizePriority(value) { return PRIORITY[value] ? value : 'normal' }
    function normalizeStatus(value) { return STATUS[value] ? value : 'todo' }

    function sortStatus(a, b) { return STATUS[a.status].order - STATUS[b.status].order }
    function sortPriority(a, b) { return PRIORITY[normalizePriority(a.priority)].order - PRIORITY[normalizePriority(b.priority)].order }
    function compareFocus(a, b) {
      const rank = function (t) { return t.status === 'doing' ? 0 : (t.status === 'blocked' ? 1 : 2) }
      const ra = rank(a), rb = rank(b)
      if (ra !== rb) return ra - rb
      const priority = sortPriority(a, b); if (priority) return priority
      if (a.date !== b.date) return a.date < b.date ? -1 : 1
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
    }
    function compareUpcoming(a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1
      const priority = sortPriority(a, b); if (priority) return priority
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
    }
    function compareDone(a, b) {
      const ta = a.doneAt ? new Date(a.doneAt).getTime() : 0
      const tb = b.doneAt ? new Date(b.doneAt).getTime() : 0
      if (ta !== tb) return tb - ta
      if (a.date !== b.date) return a.date < b.date ? 1 : -1
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
    }

    // ---------------------------------------------------------------------
    // 数据层：共享 store + API
    // ---------------------------------------------------------------------
    let snapshot = {
      tasks: [],
      loaded: false,
      loading: true,
      error: '',
      file: '',
      today: todayLocal(),
      pendingIds: new Set(),
    }
    const listeners = new Set()
    const pendingDeletes = new Map()
    let loadEpoch = 0
    let initialLoad = null
    let coreReloadAttempted = false

    async function api(path, body) {
      const init = body === undefined
        ? { cache: 'no-store' }
        : {
            method: 'POST',
            cache: 'no-store',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          }
      const res = await fetch(API + path, init)
      let data = {}
      try { data = await res.json() } catch (err) {}
      if (!res.ok || data.ok === false) throw new Error(data.error || ('请求失败 HTTP ' + res.status))
      return data
    }

    function normalizeTask(task) {
      if (!task || typeof task !== 'object' || typeof task.id !== 'string') return null
      return Object.assign({}, task, {
        title: String(task.title || ''),
        note: typeof task.note === 'string' ? task.note : '',
        project: typeof task.project === 'string' ? task.project : '',
        priority: normalizePriority(task.priority),
        status: normalizeStatus(task.status),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(task.date || '')) ? task.date : todayLocal(),
      })
    }
    function cleanTaskList(input) {
      return (Array.isArray(input) ? input : []).map(normalizeTask).filter(Boolean)
    }
    function visibleTasksForLoad(input) {
      return cleanTaskList(input).filter(function (task) { return !pendingDeletes.has(task.id) })
    }
    function publish(patch) {
      snapshot = Object.assign({}, snapshot, patch)
      for (const listener of Array.from(listeners)) {
        try { listener() } catch (err) { console.error('[dsh-worklog] 界面刷新失败', err) }
      }
    }
    function subscribe(listener) {
      listeners.add(listener)
      return function () { listeners.delete(listener) }
    }
    async function loadState(opts) {
      const quiet = !!(opts && opts.quiet)
      const epoch = ++loadEpoch
      if (!quiet) publish({ loading: true })
      try {
        let data = await api('/state')
        if (data.apiVersion !== 2 && !coreReloadAttempted) {
          coreReloadAttempted = true
          try {
            const reloaded = await fetch(API + '/reload', { method: 'POST', cache: 'no-store' })
            if (reloaded && reloaded.ok) data = await api('/state')
          } catch (err) {}
        }
        if (epoch !== loadEpoch) return false
        const nextTasks = visibleTasksForLoad(data.tasks)
        const nextToday = data.today || todayLocal()
        const nextFile = data.file || ''
        // Background polling must not rebuild the view when nothing changed.
        const unchanged = snapshot.loaded && !snapshot.loading && !snapshot.error
          && snapshot.today === nextToday && snapshot.file === nextFile
          && JSON.stringify(snapshot.tasks) === JSON.stringify(nextTasks)
        if (!unchanged) {
          publish({
            tasks: nextTasks,
            today: nextToday,
            file: nextFile,
            loaded: true,
            loading: false,
            error: '',
          })
        }
        return true
      } catch (err) {
        if (epoch !== loadEpoch) return false
        publish({ loaded: true, loading: false, error: String((err && err.message) || err) })
        return false
      }
    }
    function ensureLoaded() {
      if (snapshot.loaded) return
      if (!initialLoad) {
        initialLoad = loadState().finally(function () { initialLoad = null })
      }
    }
    function setPending(id, on) {
      const next = new Set(snapshot.pendingIds)
      if (on) next.add(id); else next.delete(id)
      publish({ pendingIds: next })
    }
    function optimisticTask(prev, patch) {
      const next = Object.assign({}, prev, patch)
      next.updatedAt = new Date().toISOString()
      next.status = normalizeStatus(next.status)
      next.priority = normalizePriority(next.priority)
      if (patch.doneAt !== undefined && next.status === 'done' && typeof patch.doneAt === 'string') {
        const parsed = new Date(patch.doneAt)
        if (!Number.isNaN(parsed.getTime())) next.doneAt = parsed.toISOString()
      }
      if (patch.status !== undefined) {
        if (next.status === 'done') {
          if (!next.doneAt || (prev.status !== 'done' && patch.doneAt === undefined)) next.doneAt = new Date().toISOString()
        } else {
          next.doneAt = null
        }
      }
      if (typeof next.title === 'string') next.title = next.title.replace(/\s+/g, ' ').trim().slice(0, 200)
      if (typeof next.project === 'string') next.project = next.project.replace(/\s+/g, ' ').trim().slice(0, 40)
      if (typeof next.note === 'string') next.note = next.note.slice(0, 4000)
      return next
    }
    async function createTask(fields) {
      const data = await api('/task', fields)
      if (!data.task) throw new Error('服务端没有返回新任务')
      const task = normalizeTask(data.task)
      const list = snapshot.tasks.slice()
      const index = list.findIndex(function (t) { return t.id === task.id })
      if (index >= 0) list[index] = task; else list.push(task)
      publish({ tasks: list })
      return task
    }
    async function updateTask(id, patch) {
      if (snapshot.pendingIds.has(id)) throw new Error('这条记录正在保存，请稍候')
      const prev = snapshot.tasks.find(function (t) { return t.id === id })
      if (!prev) throw new Error('找不到这条任务')
      const optimistic = optimisticTask(prev, patch)
      setPending(id, true)
      publish({ tasks: snapshot.tasks.map(function (t) { return t.id === id ? optimistic : t }) })
      try {
        const data = await api('/task', Object.assign({ id: id }, patch))
        if (!data.task) throw new Error('服务端没有返回任务')
        const saved = normalizeTask(data.task)
        publish({ tasks: snapshot.tasks.map(function (t) { return t.id === id ? saved : t }) })
        return saved
      } catch (err) {
        publish({ tasks: snapshot.tasks.map(function (t) { return t.id === id ? prev : t }) })
        throw err
      } finally {
        setPending(id, false)
      }
    }
    async function deleteTaskExact(id) {
      const prev = snapshot.tasks.find(function (t) { return t.id === id }) || null
      const hadTask = snapshot.tasks.some(function (t) { return t.id === id })
      if (prev) publish({ tasks: snapshot.tasks.filter(function (t) { return t.id !== id }) })
      try {
        await api('/task/delete', { id: id })
      } catch (err) {
        if (prev) {
          const list = snapshot.tasks.slice()
          if (!list.some(function (t) { return t.id === id })) list.push(prev)
          publish({ tasks: list })
        }
        throw err
      }
      return hadTask
    }
    function deleteTaskWithUndo(task, notify) {
      if (!task || snapshot.pendingIds.has(task.id)) return null
      const id = task.id
      const entry = { task: task, timer: 0 }
      publish({ tasks: snapshot.tasks.filter(function (t) { return t.id !== id }) })
      entry.timer = window.setTimeout(async function () {
        try {
          await api('/task/delete', { id: id })
          if (pendingDeletes.get(id) === entry) pendingDeletes.delete(id)
        } catch (err) {
          if (pendingDeletes.get(id) === entry) {
            pendingDeletes.delete(id)
            const list = snapshot.tasks.slice()
            if (!list.some(function (t) { return t.id === id })) list.push(task)
            publish({ tasks: list })
          }
          console.warn('[dsh-worklog] 删除任务失败：' + String((err && err.message) || err))
          if (typeof notify === 'function') {
            try { notify('删除失败，已恢复「' + task.title + '」') } catch (notifyErr) {}
          }
        }
      }, 7000)
      pendingDeletes.set(id, entry)
      return {
        undo: function () {
          if (pendingDeletes.get(id) !== entry) return false
          window.clearTimeout(entry.timer)
          pendingDeletes.delete(id)
          if (!snapshot.tasks.some(function (t) { return t.id === id })) {
            publish({ tasks: snapshot.tasks.concat([task]) })
          }
          return true
        },
      }
    }
    async function renameProject(from, to) {
      const data = await api('/project/rename', { from: from, to: to })
      publish({
        tasks: snapshot.tasks.map(function (t) { return t.project === from ? Object.assign({}, t, { project: to }) : t }),
      })
      await loadState({ quiet: true })
      return data
    }
    async function deleteProject(name) {
      const data = await api('/project/delete', { name: name })
      publish({
        tasks: snapshot.tasks.map(function (t) { return t.project === name ? Object.assign({}, t, { project: '' }) : t }),
      })
      await loadState({ quiet: true })
      return data
    }
    function ensureFreshLoad() {
      if (snapshot.loaded) return loadState({ quiet: true })
      ensureLoaded()
      return Promise.resolve()
    }

    const refreshGuards = new Set()
    let refreshTimer = 0
    let refreshInFlight = false

    // Auto-refresh only when every visible worklog view is idle (no dialog, typing
    // or in-flight save). Hidden views are ignored; one successful load updates all.
    function autoRefreshTick() {
      if (refreshInFlight || !refreshGuards.size) return
      if (document.visibilityState === 'hidden') return
      let idle = false
      for (const guard of Array.from(refreshGuards)) {
        const state = guard()
        if (state === 'busy') return
        if (state === 'idle') idle = true
      }
      if (!idle) return
      refreshInFlight = true
      Promise.resolve(ensureFreshLoad()).finally(function () { refreshInFlight = false })
    }

    function registerRefreshGuard(guard) {
      refreshGuards.add(guard)
      if (!refreshTimer) refreshTimer = window.setInterval(autoRefreshTick, 10000)
      return function unregisterRefreshGuard() {
        refreshGuards.delete(guard)
        if (!refreshGuards.size && refreshTimer) {
          window.clearInterval(refreshTimer)
          refreshTimer = 0
        }
      }
    }

    // ---------------------------------------------------------------------
    // 视图辅助
    // ---------------------------------------------------------------------
    function projectsOf(tasks) {
      const map = new Map()
      for (const task of tasks) {
        const name = task && task.project ? String(task.project) : ''
        if (!name) continue
        map.set(name, (map.get(name) || 0) + 1)
      }
      return Array.from(map.entries()).sort(function (a, b) { return (b[1] - a[1]) || a[0].localeCompare(b[0]) })
    }
    function projectStats(tasks) {
      const map = new Map()
      for (const task of tasks) {
        const name = task.project || ''
        if (!name) continue
        let bucket = map.get(name)
        if (!bucket) {
          bucket = { name: name, total: 0, done: 0, open: 0, lastDate: '' }
          map.set(name, bucket)
        }
        bucket.total += 1
        if (task.status === 'done') bucket.done += 1; else bucket.open += 1
        if (String(task.date) > bucket.lastDate) bucket.lastDate = String(task.date)
      }
      return Array.from(map.values()).map(function (p) {
        p.percent = p.total ? Math.round(p.done / p.total * 100) : 0
        return p
      }).sort(function (a, b) { return b.total - a.total || a.name.localeCompare(b.name) })
    }
    function getWeekStats(tasks, todayValue) {
      const start = startOfWeek(todayValue)
      const days = []
      for (let i = 0; i < 7; i++) {
        const date = addDays(start, i)
        let done = 0
        for (const t of tasks) if (completionDate(t) === date) done += 1
        days.push({ date: date, label: ['一', '二', '三', '四', '五', '六', '日'][i], done: done })
      }
      const total = days.reduce(function (sum, day) { return sum + day.done }, 0)
      const activeDays = days.filter(function (day) { return day.done > 0 }).length
      let streak = 0
      const doneDays = new Set(tasks.filter(function (t) { return completionDate(t) && completionDate(t) <= todayValue }).map(completionDate))
      let latest = ''
      for (const value of doneDays) if (value > latest) latest = value
      if (latest) {
        let cursor = latest
        while (doneDays.has(cursor) && streak < 3650) { streak += 1; cursor = addDays(cursor, -1) }
      }
      return { days: days, total: total, activeDays: activeDays, streak: streak }
    }
    function monthCalendar(year, month) {
      const first = new Date(year, month, 1)
      const offset = (first.getDay() + 6) % 7
      const cells = []
      for (let i = 0; i < 42; i++) {
        const date = new Date(year, month, 1 - offset + i)
        cells.push({ date: date, key: ymd(date), inMonth: date.getMonth() === month })
      }
      return cells
    }
    function reportRangeData(kind, todayValue) {
      const weekStart = startOfWeek(todayValue)
      if (kind === 'lastWeek') {
        const from = addDays(weekStart, -7); const to = addDays(from, 6)
        return { from: from, to: to, heading: '上周工作小结', docTitle: '工作周报', period: fmtDay(from) + ' – ' + fmtDay(to), title: '工作周报（' + from.replace(/-/g, '.') + '–' + to.slice(5).replace('-', '.') + '）' }
      }
      if (kind === 'month') {
        const from = startOfMonth(todayValue); const to = endOfMonth(todayValue)
        return { from: from, to: to, heading: '本月工作小结', docTitle: '工作月报', period: todayValue.slice(0, 4) + '年' + parseInt(todayValue.slice(5, 7), 10) + '月', title: '工作月报（' + todayValue.slice(0, 7).replace('-', '.') + '）' }
      }
      const to = addDays(weekStart, 6)
      return { from: weekStart, to: to, heading: '本周工作小结', docTitle: '工作周报', period: fmtDay(weekStart) + ' – ' + fmtDay(to), title: '工作周报（' + weekStart.replace(/-/g, '.') + '–' + to.slice(5).replace('-', '.') + '）' }
    }
    function reportGroups(tasks, range) {
      const done = tasks.filter(function (t) {
        const doneOn = completionDate(t)
        return t.status === 'done' && doneOn >= range.from && doneOn <= range.to
      })
      const map = new Map()
      for (const task of done) {
        const name = task.project || '未归类'
        if (!map.has(name)) map.set(name, [])
        map.get(name).push(task)
      }
      return { done: done, groups: Array.from(map.entries()) }
    }

    // ---------------------------------------------------------------------
    // 单个入口：shadow root 内的 DOM 应用
    // ---------------------------------------------------------------------
    function shellHtml() {
      return '<div class="app">'
        + '<header class="topbar">'
        + '<div class="brand"><span class="brandmark" id="brandmark"></span><div><h1>工作记录</h1><p id="brandDate"></p></div></div>'
        + '<nav class="tabs" aria-label="工作记录视图">'
        + '<button type="button" class="tab-btn" data-action="set-view" data-view="today">今天</button>'
        + '<button type="button" class="tab-btn" data-action="set-view" data-view="review">回顾</button>'
        + '<button type="button" class="tab-btn" data-action="set-view" data-view="projects">项目</button>'
        + '</nav>'
        + '<div class="top-actions"><button type="button" class="search-trigger" data-action="open-search" aria-label="搜索工作记录">'
        + '<span id="search-trigger-icon"></span><span class="grow">搜索标题、备注或项目…</span><kbd>/</kbd>'
        + '</button></div>'
        + '</header>'
        + '<div id="page-banner"></div>'
        + '<section class="page active" id="page-today" aria-label="今天"></section>'
        + '<section class="page" id="page-review" aria-label="回顾"></section>'
        + '<section class="page" id="page-projects" aria-label="项目"></section>'
        + '</div>'
        + '<div class="scrim hidden" id="searchScrim" data-action="close-search"></div>'
        + '<section class="search-panel hidden" id="searchPanel" role="dialog" aria-modal="true" aria-label="搜索工作记录">'
        + '<div class="search-top"><span id="search-icon"></span><input id="searchInput" type="search" placeholder="搜索标题、备注或项目…" autocomplete="off"><kbd>esc</kbd></div>'
        + '<div class="search-filters" id="searchFilters"></div>'
        + '<div class="search-results" id="searchResults"></div>'
        + '</section>'
        + '<div class="scrim drawer-scrim hidden" id="drawerScrim" data-action="close-drawer"></div>'
        + '<aside class="drawer hidden" id="drawer" role="dialog" aria-modal="true" aria-label="任务详情" tabindex="-1"></aside>'
        + '<div class="scrim hidden" id="reportScrim" data-action="close-report"></div>'
        + '<section class="report-modal hidden" id="reportModal" role="dialog" aria-modal="true" aria-label="生成周报" tabindex="-1"></section>'
        + '<div class="scrim hidden" id="manageScrim" data-action="close-manage"></div>'
        + '<section class="report-modal wl-manage-modal hidden" id="manageModal" role="dialog" aria-modal="true" aria-label="管理项目" tabindex="-1"></section>'
        + '<div class="toast hidden" id="toast" role="status" aria-live="polite">'
        + '<span class="toast-ok" id="toastIcon"></span><span class="toast-text" id="toastText"></span>'
        + '<button type="button" class="toast-undo hidden" id="toastUndo" data-action="toast-undo">撤销</button>'
        + '</div>'
    }

    function createWorklogMount(host, options) {
      const overlayMode = !!(options && options.overlay)
      const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' })
      shadow.innerHTML = '<style>' + CSS + '</style><div class="wl-root">' + shellHtml() + '</div>'
      const root = shadow.querySelector('.wl-root')
      function byId(id) { return shadow.getElementById(id) || shadow.querySelector('#' + id) }
      function q(selector) { return shadow.querySelector(selector) }
      function qa(selector) { return Array.from(shadow.querySelectorAll(selector)) }
      function findTask(id) { return snapshot.tasks.find(function (t) { return t.id === id }) || null }
      let disposed = false
      let toastTimer = 0

      const initialToday = snapshot.today || todayLocal()
      const initialParts = initialToday.split('-').map(Number)
      const ui = {
        view: 'today',
        lastToday: initialToday,
        projectDetail: '',
        calYear: initialParts[0],
        calMonth: initialParts[1] - 1,
        selectedDate: initialToday,
        quickMode: 'done',
        quickText: '',
        quickProject: safeStorageGet('dsh-worklog.last-project'),
        quickCreatingProject: false,
        quickNewProjectText: '',
        quickDate: initialToday,
        quickDetail: false,
        quickPriority: 'normal',
        quickNote: '',
        quickBusy: false,
        searchOpen: false,
        searchQuery: '',
        searchStatus: '',
        searchProject: '',
        searchPriority: '',
        searchDate: 'any',
        searchLimit: 30,
        searchScrollTop: 0,
        detail: null,
        detailSaving: false,
        detailError: '',
        detailCloseConfirm: false,
        detailReturnSearch: false,
        reportOpen: false,
        reportRange: 'thisWeek',
        reportMarkdown: '',
        manageOpen: false,
        manageEditing: '',
        manageDraft: '',
        manageDelete: '',
        manageBusy: false,
        toast: null,
      }

      function today() { return snapshot.today || todayLocal() }

      function syncDateRollover() {
        const next = snapshot.today || todayLocal()
        if (!ui.lastToday) { ui.lastToday = next; return }
        if (ui.lastToday === next) return
        const prev = ui.lastToday
        ui.lastToday = next
        if (ui.quickDate === prev) ui.quickDate = next
        if (ui.searchDate === prev) ui.searchDate = next
        if (ui.selectedDate === prev) {
          ui.selectedDate = next
          const parts = next.split('-').map(Number)
          ui.calYear = parts[0]
          ui.calMonth = parts[1] - 1
        }
      }

      // -------------------------------------------------------------------
      // 图标、顶栏与页面壳
      // -------------------------------------------------------------------
      function initIcons() {
        const brand = byId('brandmark'); if (brand) brand.innerHTML = icon('worklog', 'icon')
        const searchIcon = byId('search-trigger-icon'); if (searchIcon) searchIcon.innerHTML = icon('search', 'icon icon-sm')
        const modalSearchIcon = byId('search-icon'); if (modalSearchIcon) modalSearchIcon.innerHTML = icon('search', 'icon icon-sm')
      }

      function renderTopbar() {
        const date = byId('brandDate')
        if (date) date.textContent = fmtDay(today()) + ' · ' + weekday(today())
        qa('.tab-btn').forEach(function (btn) {
          const on = btn.getAttribute('data-view') === ui.view
          btn.classList.toggle('active', on)
          btn.setAttribute('aria-pressed', on ? 'true' : 'false')
        })
      }

      function setView(view) {
        if (['today', 'review', 'projects'].indexOf(view) < 0) return
        ui.view = view
        if (view === 'projects') ui.projectDetail = ''
        renderAll()
        try { root.scrollTo(0, 0) } catch (err) {}
        autoRefreshTick()
      }

      function focusSelectorFor(el) {
        if (!el) return ''
        if (el.id) return '#' + escapeSelectorValue(el.id)
        const attrs = ['data-action', 'data-id', 'data-task-status', 'data-status', 'data-range', 'data-view', 'data-project', 'data-date', 'data-mode', 'data-focus-key']
        let selector = ''
        for (const attr of attrs) {
          const value = el.getAttribute(attr)
          if (value != null) selector += '[' + attr + '="' + escapeSelectorValue(value) + '"]'
        }
        return selector
      }
      function escapeSelectorValue(value) {
        if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(String(value))
        return String(value).replace(/["\\]/g, '\\$&')
      }
      function captureFocusState() {
        const active = shadow.activeElement
        if (!active) return null
        const selector = focusSelectorFor(active)
        if (!selector) return null
        const state = { selector: selector }
        try {
          if (typeof active.selectionStart === 'number') {
            state.start = active.selectionStart; state.end = active.selectionEnd
          }
        } catch (err) {}
        if (active.matches && active.matches('.task-status-select')) {
          const taskId = active.getAttribute('data-id')
          if (taskId) state.fallbackSelector = 'button[data-action="toggle-done"][data-id="' + escapeSelectorValue(taskId) + '"]'
        }
        return state
      }
      function restoreFocusState(state) {
        if (!state || !state.selector) return
        let el = shadow.querySelector(state.selector)
        if ((!el || el.disabled) && state.fallbackSelector) el = shadow.querySelector(state.fallbackSelector)
        if (!el || el.disabled) return
        try {
          el.focus({ preventScroll: true })
          if (typeof state.start === 'number' && typeof el.setSelectionRange === 'function') el.setSelectionRange(state.start, state.end)
        } catch (err) {}
      }
      function renderAllKeepFocus() {
        const focusState = captureFocusState()
        renderAll()
        restoreFocusState(focusState)
      }
      function relativeLuminance(color) {
        const channels = String(color || '').match(/[\d.]+/g)
        if (!channels || channels.length < 3) return 0.5
        const rgb = channels.slice(0, 3).map(function (value) {
          const v = Number(value) / 255
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
        })
        return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
      }
      function contrastRatio(a, b) {
        const high = Math.max(a, b), low = Math.min(a, b)
        return (high + 0.05) / (low + 0.05)
      }
      function readableOn(color) {
        const luminance = relativeLuminance(color)
        const white = contrastRatio(luminance, 1)
        const dark = contrastRatio(luminance, relativeLuminance('rgb(11,18,32)'))
        return white >= dark ? '#ffffff' : '#0b1220'
      }
      function resolveColor(expression) {
        const probe = document.createElement('span')
        probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;color:' + expression
        root.appendChild(probe)
        let resolved = ''
        try { resolved = window.getComputedStyle(probe).color } catch (err) {}
        probe.remove()
        return resolved
      }
      function refreshContrastTokens() {
        if (disposed) return
        const brand = resolveColor('var(--dsw-alias-brand-primary, #5465f5)')
        const done = resolveColor('var(--dsw-alias-state-success-primary, #1c9a71)')
        root.style.setProperty('--on-brand', readableOn(brand))
        root.style.setProperty('--on-done', readableOn(done))
      }
      function updateOverlayGeometry() {
        if (disposed) return
        const rect = root.getBoundingClientRect()
        const vw = window.innerWidth
        const vh = window.innerHeight
        const left = Math.max(0, Math.min(vw, rect.left))
        const right = Math.max(left, Math.min(vw, rect.right))
        const top = Math.max(0, Math.min(vh, rect.top))
        const bottom = Math.max(top, Math.min(vh, rect.bottom))
        const width = right - left
        const height = bottom - top
        const inset = Math.min(96, Math.max(12, height * 0.08))
        root.style.setProperty('--wl-left', left + 'px')
        root.style.setProperty('--wl-top', top + 'px')
        root.style.setProperty('--wl-right', (vw - right) + 'px')
        root.style.setProperty('--wl-bottom', (vh - bottom) + 'px')
        root.style.setProperty('--wl-width', width + 'px')
        root.style.setProperty('--wl-height', height + 'px')
        root.style.setProperty('--wl-center-x', (left + width / 2) + 'px')
        root.style.setProperty('--wl-dialog-top', (top + inset) + 'px')
        root.style.setProperty('--wl-dialog-max', Math.max(160, height - inset - 16) + 'px')
      }
      function renderAll() {
        if (disposed) return
        syncDateRollover()
        updateOverlayGeometry()
        refreshContrastTokens()
        syncViewVisibility()
        renderTopbar()
        renderBanner()
        renderActivePage()
        syncOverlays()
        renderDrawer()
        if (ui.searchOpen) { renderSearchFilters(); renderSearchResults() }
        renderReport()
        renderManage()
        renderToast()
      }

      function syncViewVisibility() {
        const ids = { today: 'page-today', review: 'page-review', projects: 'page-projects' }
        Object.keys(ids).forEach(function (key) {
          const el = byId(ids[key]); if (el) el.classList.toggle('active', key === ui.view)
        })
      }
      function renderActivePage() {
        const page = byId('page-' + ui.view)
        if (!page) return
        if (!snapshot.loaded && snapshot.loading) {
          page.innerHTML = '<div class="wl-skeleton" aria-busy="true"><i></i><i></i><i></i><i></i><span class="sr-only">正在读取工作记录…</span></div>'
          return
        }
        if (snapshot.error && snapshot.tasks.length === 0) {
          page.innerHTML = '<div class="wl-load-error"><b>读取失败</b><span>' + esc(snapshot.error) + '</span><button type="button" class="ghost-btn" data-action="reload">重试</button></div>'
          return
        }
        if (ui.view === 'today') renderToday()
        else if (ui.view === 'review') renderReview()
        else renderProjects()
      }
      function renderBanner() {
        const host = byId('page-banner'); if (!host) return
        if (snapshot.error && snapshot.tasks.length) {
          host.innerHTML = '<div class="wl-error-banner"><span>刷新失败：' + esc(snapshot.error) + '</span><span class="flex-spacer"></span><button type="button" data-action="reload">重试</button></div>'
        } else {
          host.innerHTML = ''
        }
      }

      // -------------------------------------------------------------------
      // 任务行与快速记录
      // -------------------------------------------------------------------
      function statusPill(task) {
        const pending = snapshot.pendingIds.has(task.id)
        const options = STATUS_ORDER.map(function (value) {
          return '<option value="' + value + '"' + (value === task.status ? ' selected' : '') + '>' + STATUS[value].label + '</option>'
        }).join('')
        return '<label class="status-pill ' + task.status + '" data-wl-stop="1" title="更改状态">'
          + esc(STATUS[task.status] ? STATUS[task.status].label : '待开始')
          + '<span class="pill-chevron">' + icon('chevronDown', 'icon icon-xs') + '</span>'
          + '<select class="task-status-select" data-task-status="1" data-id="' + esc(task.id) + '" aria-label="更改「' + esc(task.title) + '」的状态" ' + (pending ? 'aria-disabled="true"' : '') + '>' + options + '</select>'
          + '</label>'
      }

      function renderTaskRow(task, opts) {
        opts = opts || {}
        const done = task.status === 'done'
        const pending = snapshot.pendingIds.has(task.id)
        const overdue = !done && task.date < today()
        const showDate = opts.showDate !== false && task.date !== today()
        const showNote = opts.showNote !== false
        const statusMode = opts.statusMode || 'nonDoneOnly'
        const showStatus = statusMode === 'all' || (statusMode === 'nonDoneOnly' && !done)
        const project = projectDisplay(task.project)
        const color = projectColor(task.project)
        const meta = []

        meta.push('<span class="meta-item"><i class="pdot" style="--pc:' + color + '"></i>' + esc(project) + '</span>')
        if (showStatus) meta.push(statusPill(task))
        if (task.priority === 'high') meta.push('<span class="priority-tag high">' + icon('flag', 'icon icon-xs') + '高</span>')
        if (overdue) {
          meta.push('<span class="meta-dot"></span><span class="meta-item meta-date is-overdue">' + fmtDay(task.date) + ' · 已延期 ' + diffDays(today(), task.date) + ' 天</span>')
        } else if (showDate) {
          meta.push('<span class="meta-dot"></span><span class="meta-item meta-date">' + fmtDay(task.date) + '</span>')
        }
        if (done && opts.showDoneTime) {
          const tm = timeOf(task.doneAt)
          const finishedOn = completionDate(task)
          const donePrefix = finishedOn === today() ? '今天 ' : (finishedOn && finishedOn !== task.date ? fmtDay(finishedOn) + ' ' : '')
          if (tm) meta.push('<span class="meta-dot"></span><span class="meta-item meta-done-time">' + donePrefix + tm + ' 完成</span>')
        }
        const note = showNote && task.note ? '<div class="task-note">' + esc(task.note) + '</div>' : ''
        const cls = ['task-row', done ? 'is-done' : '', pending ? 'is-pending' : '', opts.newId === task.id ? 'is-new' : ''].join(' ').trim()
        const checkCls = ('check ' + (done ? 'is-done ' : '') + (task.status === 'doing' ? 'status-doing ' : '') + (task.status === 'blocked' ? 'status-blocked' : '')).trim()
        return '<div class="' + cls + '" data-task-row="' + esc(task.id) + '">'
          + '<button type="button" class="' + checkCls + '" data-action="toggle-done" data-id="' + esc(task.id) + '" aria-label="' + (done ? '标记为未完成' : '标记为已完成') + '" title="' + (done ? '标记为未完成' : '标记完成') + '" ' + (pending ? 'aria-disabled="true"' : '') + '>' + (done ? icon('check', 'icon icon-xs') : '') + '</button>'
          + '<div class="task-body" data-action="open-task" data-id="' + esc(task.id) + '">'
          + '<div class="task-title">' + esc(task.title) + '</div>'
          + '<div class="task-meta">' + meta.join('') + '</div>'
          + note
          + '</div>'
          + '<button type="button" class="row-more" data-action="open-task" data-id="' + esc(task.id) + '" aria-label="打开任务详情：' + esc(task.title) + '" title="打开详情">' + icon('more', 'icon icon-sm') + '</button>'
          + '</div>'
      }

      function taskCardHtml(list, opts, emptyText) {
        if (!list.length) {
          return '<div class="empty-card"><span class="empty-icon">' + icon('inbox', 'icon icon-sm') + '</span><span>' + esc(emptyText || '这里还没有记录。') + '</span></div>'
        }
        return '<div class="task-card">' + list.map(function (task) { return renderTaskRow(task, opts) }).join('') + '</div>'
      }

      function quickCardHtml() {
        const todayVal = today()
        const names = projectsOf(snapshot.tasks).map(function (entry) { return entry[0] })
        if (ui.quickProject && names.indexOf(ui.quickProject) < 0) names.unshift(ui.quickProject)
        const choices = [''].concat(names)
        const isBackfill = ui.quickDate !== todayVal
        const placeholder = ui.quickMode === 'done'
          ? (isBackfill ? '补记 ' + fmtDay(ui.quickDate) + ' 完成的事…' : '刚刚完成了什么？')
          : (isBackfill ? '补记 ' + fmtDay(ui.quickDate) + ' 要做的事…' : '接下来要做什么？')
        const projectOptions = choices.map(function (value) {
          return '<option value="' + esc(value) + '"' + (value === ui.quickProject ? ' selected' : '') + '>' + (value ? esc(value) : '未归类') + '</option>'
        }).join('') + '<option value="__new__">＋ 新建项目…</option>'
        const priorityOptions = PRIORITY_ORDER.map(function (p) {
          return '<option value="' + p + '"' + (p === ui.quickPriority ? ' selected' : '') + '>' + PRIORITY[p].label + '优先级</option>'
        }).join('')
        const modeDone = ui.quickMode === 'done'
        const projectField = ui.quickCreatingProject
          ? '<span class="qchip project-select is-editing">'
            + '<i class="pdot" style="--pc:' + projectColor(ui.quickProject) + '"></i>'
            + '<input id="quickNewProjectInput" type="text" maxlength="40" placeholder="新项目名" value="' + esc(ui.quickNewProjectText) + '" aria-label="新项目名" autocomplete="off">'
            + '<button type="button" data-action="quick-project-confirm" aria-label="确认项目名" title="确认">' + icon('check', 'icon icon-xs') + '</button>'
            + '<button type="button" data-action="quick-project-cancel" aria-label="取消新项目" title="取消">' + icon('close', 'icon icon-xs') + '</button>'
            + '</span>'
          : '<label class="qchip project-select" title="选择项目">'
            + '<i class="pdot" id="quickProjectDot" style="--pc:' + projectColor(ui.quickProject) + '"></i>'
            + '<span class="qchip-label" id="quickProjectLabel">' + esc(projectDisplay(ui.quickProject)) + '</span>'
            + '<select id="quickProjectSelect" aria-label="项目">' + projectOptions + '</select>'
            + icon('chevronDown', 'icon icon-xs')
            + '</label>'
        return '<section class="quick-card" aria-label="快速记录">'
          + '<div class="quick-main">'
          + '<span class="quick-plus">' + icon('plus', 'icon icon-sm') + '</span>'
          + '<input id="quickInput" type="text" value="' + esc(ui.quickText) + '" placeholder="' + esc(placeholder) + '" aria-label="快速记录标题" autocomplete="off" maxlength="200" ' + (ui.quickBusy ? 'disabled' : '') + '>'
          + '<span class="quick-enter">Enter</span>'
          + '</div>'
          + '<div class="quick-foot">'
          + '<span class="mini-seg" role="group" aria-label="记录类型">'
          + '<button type="button" class="' + (modeDone ? 'active' : '') + '" data-action="quick-mode" data-mode="done" aria-pressed="' + (modeDone ? 'true' : 'false') + '">' + icon('check', 'icon icon-xs') + '已做</button>'
          + '<button type="button" class="' + (!modeDone ? 'active' : '') + '" data-action="quick-mode" data-mode="todo" aria-pressed="' + (!modeDone ? 'true' : 'false') + '">待办</button>'
          + '</span>'
          + projectField
          + '<button type="button" class="qchip optional" data-action="quick-detail" aria-label="详情：添加优先级或备注" title="添加优先级或备注" aria-expanded="' + (ui.quickDetail ? 'true' : 'false') + '">' + icon('sliders', 'icon icon-xs') + '<span class="qchip-label">详情</span></button>'
          + (isBackfill ? '<button type="button" class="qchip date-chip" data-action="clear-quick-date" title="取消补记日期">' + fmtDay(ui.quickDate) + ' ×</button>' : '')
          + '<button type="button" class="primary-btn quick-submit" data-action="quick-submit" ' + (ui.quickBusy ? 'disabled' : '') + '>' + (ui.quickBusy ? '保存中…' : '记下') + '</button>'
          + '</div>'
          + (ui.quickDetail ? '<div class="quick-detail">'
            + '<select id="quickPrioritySelect" aria-label="优先级">' + priorityOptions + '</select>'
            + '<input id="quickNoteInput" type="text" value="' + esc(ui.quickNote) + '" placeholder="备注（可选）" aria-label="备注" autocomplete="off" maxlength="4000">'
            + '</div>' : '')
          + '</section>'
      }

      function upcomingItemHtml(task) {
        return '<button type="button" class="next-item" data-action="open-task" data-id="' + esc(task.id) + '">'
          + '<span class="next-date"><b>' + parseInt(task.date.slice(8, 10), 10) + '</b><span>' + weekday(task.date) + '</span></span>'
          + '<span class="next-copy"><span class="next-title">' + esc(task.title) + '</span>'
          + '<span class="next-meta"><i class="pdot" style="--pc:' + projectColor(task.project) + '"></i>' + esc(projectDisplay(task.project)) + (task.priority === 'high' ? ' · 高优先级' : '') + '</span></span>'
          + '</button>'
      }

      function renderToday() {
        const tasks = snapshot.tasks
        const todayVal = today()
        const openTasks = tasks.filter(function (t) { return t.status !== 'done' && t.date <= todayVal }).sort(compareFocus)
        const doneToday = tasks.filter(function (t) { return t.status === 'done' && completionDate(t) === todayVal }).sort(compareDone)
        const upcoming = tasks.filter(function (t) { return t.status !== 'done' && t.date > todayVal }).sort(compareUpcoming)
        const week = getWeekStats(tasks, todayVal)
        const maxBar = Math.max.apply(null, week.days.map(function (d) { return d.done }).concat([1]))
        const bars = week.days.map(function (d) {
          const height = d.done ? Math.max(7, Math.round(d.done / maxBar * 44)) : 3
          return '<div class="bar-col' + (d.date === todayVal ? ' is-today' : '') + '" title="' + fmtDay(d.date) + ' ' + weekday(d.date) + ' · 完成 ' + d.done + ' 条">'
            + '<div class="bar-track"><span class="bar-count">' + (d.done ? d.done : '') + '</span><span class="bar" style="height:' + height + 'px"></span></div>'
            + '<span class="bar-day">' + d.label + '</span>'
            + '</div>'
        }).join('')
        const upcomingItems = upcoming.slice(0, 3).map(upcomingItemHtml).join('')
        const weekStart = startOfWeek(todayVal)
        const rail = '<aside class="today-rail" aria-label="本周概览">'
          + '<section class="panel">'
          + '<div class="panel-kicker"><span>本周节奏</span><span>' + fmtDay(weekStart).replace('月', '.').replace('日', '') + ' – ' + fmtDay(addDays(weekStart, 6)).replace('月', '.').replace('日', '') + '</span></div>'
          + '<div class="week-total"><b>' + week.total + '</b><span>条完成</span></div>'
          + '<div class="week-chart">' + bars + '</div>'
          + '<div class="week-foot">' + icon('checkCircle', 'icon icon-xs') + '<span>本周记录了 <b>' + week.activeDays + '</b> 天</span><span>·</span><span>连续 <b>' + week.streak + '</b> 天</span></div>'
          + '</section>'
          + '<section class="panel">'
          + '<div class="panel-kicker"><span>接下来</span><span>未来 7 天</span></div>'
          + (upcoming.length ? '<div class="next-list">' + upcomingItems + '</div>' : '<div class="next-meta" style="margin-top:10px">未来一周没有安排。</div>')
          + '</section>'
          + '<button type="button" class="report-cta" data-action="open-report">'
          + '<span class="report-cta-icon">' + icon('report', 'icon icon-sm') + '</span>'
          + '<span class="report-cta-copy"><b>把本周写成小结</b><span>按项目汇总已完成事项，复制给团队。</span></span>'
          + icon('arrowRight', 'icon icon-sm')
          + '</button>'
          + '</aside>'
        const openHtml = taskCardHtml(openTasks, { showDate: true, statusMode: 'nonDoneOnly', showDoneTime: false, showNote: true }, '今天没有需要推进的事，留一点空白也很好。')
        const doneHtml = taskCardHtml(doneToday, { showDate: true, statusMode: 'none', showDoneTime: true, showNote: true }, '今天还没有完成的记录，从上面的快速记录开始。')
        const mobileUpcoming = upcoming.length ? '<div class="section mobile-upcoming">'
          + '<div class="section-head"><div class="section-title"><h2>接下来</h2><span class="section-count">' + upcoming.length + '</span></div></div>'
          + '<div class="panel" style="padding:8px 12px"><div class="next-list">' + upcomingItems + '</div></div>'
          + '</div>' : ''
        const page = byId('page-today')
        if (!page) return
        page.innerHTML = ''
          + '<div class="glance">'
          + '<span class="glance-item"><i class="sdot done"></i>今天完成 <b>' + doneToday.length + '</b></span>'
          + '<span class="divider"></span>'
          + '<span class="glance-item"><i class="sdot doing"></i>待推进 <b>' + openTasks.length + '</b></span>'
          + '<span class="divider"></span>'
          + '<span class="glance-item">本周完成 <b>' + week.total + '</b></span>'
          + '</div>'
          + '<div class="today-grid">'
          + '<div class="today-main">'
          + quickCardHtml()
          + '<section class="section"><div class="section-head"><div class="section-title"><h2>要推进的</h2><span class="section-count">' + openTasks.length + '</span></div></div>' + openHtml + '</section>'
          + '<section class="section"><div class="section-head"><div class="section-title"><i class="sdot done"></i><h2>今天完成</h2><span class="section-count">' + doneToday.length + '</span></div></div>' + doneHtml + '</section>'
          + mobileUpcoming
          + '</div>'
          + rail
          + '</div>'
      }

      // -------------------------------------------------------------------
      // 回顾 / 月历 / 当日记录
      // -------------------------------------------------------------------
      function renderReview() {
        const tasks = snapshot.tasks
        const todayVal = today()
        const prefix = ui.calYear + '-' + pad2(ui.calMonth + 1)
        const monthTasks = tasks.filter(function (t) { return String(t.date).indexOf(prefix) === 0 })
        const monthDone = tasks.filter(function (t) { return completionDate(t).indexOf(prefix) === 0 }).length
        const activeDays = new Set(monthTasks.map(function (t) { return t.date })).size
        const projectCount = new Set(monthTasks.map(function (t) { return t.project || '未归类' })).size
        const calendar = monthCalendar(ui.calYear, ui.calMonth)
        const countsByDate = new Map()
        for (const task of tasks) {
          if (!countsByDate.has(task.date)) countsByDate.set(task.date, [])
          countsByDate.get(task.date).push(task)
        }
        const cellsHtml = calendar.map(function (cell) {
          const list = (countsByDate.get(cell.key) || []).slice().sort(sortStatus)
          const dots = list.slice(0, 3).map(function (task) { return '<i class="cal-dot ' + task.status + '"></i>' }).join('')
          const cls = ['cal-cell', cell.inMonth ? '' : 'is-out', cell.key === todayVal ? 'is-today' : '', cell.key === ui.selectedDate ? 'is-selected' : ''].join(' ').trim()
          const statusCounts = { todo: 0, doing: 0, blocked: 0, done: 0 }
          for (const task of list) statusCounts[task.status] += 1
          const countParts = []
          if (statusCounts.done) countParts.push('已完成 ' + statusCounts.done)
          if (statusCounts.doing) countParts.push('进行中 ' + statusCounts.doing)
          if (statusCounts.blocked) countParts.push('已阻塞 ' + statusCounts.blocked)
          if (statusCounts.todo) countParts.push('待开始 ' + statusCounts.todo)
          const datePrefix = fmtDay(cell.key) + (cell.inMonth ? '' : '（非本月）') + (cell.key === todayVal ? '（今天）' : '') + (cell.key === ui.selectedDate ? '（已选中）' : '')
          const ariaLabel = list.length ? datePrefix + '，' + list.length + ' 条记录：' + countParts.join('，') : datePrefix + '，没有记录'
          return '<button type="button" class="' + cls + '" data-action="pick-day" data-date="' + cell.key + '" aria-label="' + esc(ariaLabel) + '" aria-pressed="' + (cell.key === ui.selectedDate ? 'true' : 'false') + '" title="' + esc(ariaLabel) + '">'
            + '<span class="cal-num">' + cell.date.getDate() + '</span>'
            + '<span class="cal-foot"><span class="cal-dots">' + dots + '</span>' + (list.length ? '<span class="cal-total">' + list.length + '</span>' : '') + '</span>'
            + '</button>'
        }).join('')
        let selectedTasks = []
        let dayTitle = '选一个日期'
        let daySub = '点日历上的某一天，回看当天的记录。'
        if (ui.selectedDate) {
          selectedTasks = tasks.filter(function (t) { return t.date === ui.selectedDate }).sort(sortStatus)
          dayTitle = fmtDay(ui.selectedDate)
          daySub = weekday(ui.selectedDate) + (ui.selectedDate === todayVal ? ' · 今天' : '')
        }
        const doneCount = selectedTasks.filter(function (t) { return t.status === 'done' }).length
        const openCount = selectedTasks.length - doneCount
        const dayList = selectedTasks.length
          ? '<div class="day-list">' + selectedTasks.map(function (task) { return renderTaskRow(task, { showDate: false, statusMode: 'all', showDoneTime: false, showNote: true }) }).join('') + '</div>'
          : '<div class="empty-card"><span class="empty-icon">' + icon('calendar', 'icon icon-sm') + '</span><span>这一天还没有记录。</span></div>'
        const page = byId('page-review')
        if (!page) return
        page.innerHTML = ''
          + '<div class="view-head">'
          + '<div><h2>回顾</h2><p>按时间找回你做过的事</p></div>'
          + '<div class="view-actions"><button type="button" class="ghost-btn" data-action="open-report">' + icon('report', 'icon icon-sm') + '生成周报</button></div>'
          + '</div>'
          + '<div class="metric-row">'
          + '<div class="metric-card"><span class="metric-icon done">' + icon('check', 'icon icon-sm') + '</span><div class="metric-copy"><span class="metric-value">' + monthDone + '</span><span class="metric-label">本月完成</span></div></div>'
          + '<div class="metric-card"><span class="metric-icon brand">' + icon('calendar', 'icon icon-sm') + '</span><div class="metric-copy"><span class="metric-value">' + activeDays + '</span><span class="metric-label">记录天数</span></div></div>'
          + '<div class="metric-card"><span class="metric-icon">' + icon('folder', 'icon icon-sm') + '</span><div class="metric-copy"><span class="metric-value">' + projectCount + '</span><span class="metric-label">涉及项目</span></div></div>'
          + '</div>'
          + '<div class="review-grid">'
          + '<section class="panel cal-panel">'
          + '<div class="cal-head">'
          + '<button type="button" class="cal-nav" data-action="cal-prev" aria-label="上个月">' + icon('chevronLeft', 'icon icon-sm') + '</button>'
          + '<h3>' + ui.calYear + ' 年 ' + (ui.calMonth + 1) + ' 月</h3>'
          + '<button type="button" class="cal-nav" data-action="cal-next" aria-label="下个月">' + icon('chevronRight', 'icon icon-sm') + '</button>'
          + '<button type="button" class="today-link" data-action="cal-today">今天</button>'
          + '</div>'
          + '<div class="weekdays"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>'
          + '<div class="calendar">' + cellsHtml + '</div>'
          + '</section>'
          + '<section class="panel day-panel">'
          + '<div class="day-head"><div><div class="day-eyebrow">' + (ui.selectedDate ? '当天记录' : '日期') + '</div><h3>' + dayTitle + (ui.selectedDate ? '<small>' + daySub + '</small>' : '') + '</h3></div></div>'
          + (ui.selectedDate
            ? '<div class="day-summary"><span class="strong">' + selectedTasks.length + ' 条记录</span>' + (selectedTasks.length ? '<span>·</span><span class="strong">已完成 ' + doneCount + '</span>' + (openCount ? '<span>·</span><span>待推进 ' + openCount + '</span>' : '') : '') + '</div>'
            : '<div class="day-summary"><span>' + daySub + '</span></div>')
          + dayList
          + (ui.selectedDate ? '<button type="button" class="backfill-btn" data-action="backfill">' + icon('plus', 'icon icon-xs') + '补记到这一天</button>' : '')
          + '</section>'
          + '</div>'
      }

      // -------------------------------------------------------------------
      // 项目
      // -------------------------------------------------------------------
      function renderProjects() {
        const tasks = snapshot.tasks
        const todayVal = today()
        const stats = projectStats(tasks)
        const page = byId('page-projects')
        if (!page) return
        if (ui.projectDetail) {
          const current = stats.find(function (p) { return p.name === ui.projectDetail })
          if (!current) { ui.projectDetail = '' }
          else {
            const projectTasks = tasks.filter(function (t) { return (t.project || '') === ui.projectDetail })
            const openTasks = projectTasks.filter(function (t) { return t.status !== 'done' }).sort(compareFocus)
            const doneTasks = projectTasks.filter(function (t) { return t.status === 'done' }).sort(compareDone)
            page.innerHTML = ''
              + '<button type="button" class="project-back" data-action="project-back">' + icon('arrowLeft', 'icon icon-xs') + '所有项目</button>'
              + '<div class="project-hero">'
              + '<span class="proj-mark" style="--pc:' + projectColor(current.name) + '">' + esc(String(current.name).trim().charAt(0).toUpperCase()) + '</span>'
              + '<div><h2>' + esc(current.name) + '</h2><p>' + current.total + ' 条记录 · 已完成 ' + current.done + ' · 待推进 ' + current.open + '</p></div>'
              + '<div class="project-hero-actions"><button type="button" class="ghost-btn" data-action="project-quick-add" data-project="' + esc(current.name) + '">' + icon('plus', 'icon icon-sm') + '记一条</button></div>'
              + '</div>'
              + '<section class="section" style="margin-top:0"><div class="section-head"><div class="section-title"><h2>要推进的</h2><span class="section-count">' + openTasks.length + '</span></div></div>'
              + taskCardHtml(openTasks, { showDate: true, statusMode: 'nonDoneOnly', showDoneTime: false, showNote: true }, '这个项目没有待推进的事。') + '</section>'
              + '<section class="section"><div class="section-head"><div class="section-title"><i class="sdot done"></i><h2>已完成</h2><span class="section-count">' + doneTasks.length + '</span></div></div>'
              + taskCardHtml(doneTasks, { showDate: true, statusMode: 'none', showDoneTime: true, showNote: true }, '这个项目还没有已完成的记录。') + '</section>'
            return
          }
        }
        const monthPrefix = todayVal.slice(0, 7)
        const monthDone = tasks.filter(function (t) { return completionDate(t).indexOf(monthPrefix) === 0 }).length
        const cards = stats.map(function (p) {
          const color = projectColor(p.name)
          return '<button type="button" class="project-card" data-action="open-project" data-project="' + esc(p.name) + '">'
            + '<span class="proj-head">'
            + '<span class="proj-mark" style="--pc:' + color + '">' + esc(String(p.name).trim().charAt(0).toUpperCase()) + '</span>'
            + '<span class="proj-title"><span class="proj-name">' + esc(p.name) + '</span><span class="proj-sub">' + p.total + ' 条记录</span></span>'
            + '<span class="proj-percent">' + p.percent + '%</span>'
            + '</span>'
            + '<span class="proj-bar"><i style="width:' + p.percent + '%; background:' + color + '"></i></span>'
            + '<span class="proj-foot"><span class="needs' + (p.open ? '' : ' zero') + '">' + (p.open ? '<i class="sdot doing"></i>' + p.open + ' 项待推进' : '全部完成') + '</span><span>最近 ' + fmtDay(p.lastDate) + '</span></span>'
            + '</button>'
        }).join('')
        page.innerHTML = ''
          + '<div class="view-head">'
          + '<div><h2>项目</h2><p>' + stats.length + ' 个项目 · 本月完成 ' + monthDone + ' 条 · 把精力放在重要的地方</p></div>'
          + '<div class="view-actions"><button type="button" class="ghost-btn" data-action="manage-projects">' + icon('sliders', 'icon icon-sm') + '管理项目</button></div>'
          + '</div>'
          + (stats.length ? '<div class="project-grid">' + cards + '</div>' : '<div class="empty-card"><span class="empty-icon">' + icon('folder', 'icon icon-sm') + '</span><span>还没有项目。在任务里填写项目名，它就会出现在这里。</span></div>')
          + (snapshot.file ? '<div class="wl-foot">本地数据：' + esc(snapshot.file) + '</div>' : '')
      }

      // -------------------------------------------------------------------
      // 搜索与筛选
      // -------------------------------------------------------------------
      function openSearch() {
        if (ui.detail || ui.reportOpen || ui.manageOpen) return
        ui.searchOpen = true
        ui.searchQuery = ''
        ui.searchStatus = ''
        ui.searchProject = ''
        ui.searchPriority = ''
        ui.searchDate = 'any'
        ui.searchLimit = 30
        const input = byId('searchInput')
        if (input) input.value = ''
        renderSearchFilters()
        renderSearchResults()
        syncOverlays()
        window.setTimeout(function () {
          if (disposed) return
          const field = byId('searchInput')
          if (field) { field.focus(); try { field.select() } catch (err) {} }
        }, 30)
      }
      function closeSearch(focusBack) {
        ui.searchOpen = false
        syncOverlays()
        if (focusBack) {
          const trigger = q('[data-action="open-search"]')
          if (trigger) trigger.focus()
        }
      }
      function renderSearchFilters() {
        const host = byId('searchFilters'); if (!host) return
        const statusChips = ['', 'todo', 'doing', 'done', 'blocked'].map(function (value) {
          return '<button type="button" class="filter-chip' + (ui.searchStatus === value ? ' active' : '') + '" data-action="search-status" data-status="' + value + '" aria-pressed="' + (ui.searchStatus === value ? 'true' : 'false') + '">' + (value ? STATUS[value].label : '全部') + '</button>'
        }).join('')
        const names = projectsOf(snapshot.tasks).map(function (entry) { return entry[0] })
        if (ui.searchProject && names.indexOf(ui.searchProject) < 0) names.push(ui.searchProject)
        const projectOptions = '<option value="">全部项目</option>' + names.map(function (name) {
          return '<option value="' + esc(name) + '"' + (ui.searchProject === name ? ' selected' : '') + '>' + esc(name) + '</option>'
        }).join('')
        const priorityOptions = '<option value="">全部优先级</option>' + PRIORITY_ORDER.map(function (p) {
          return '<option value="' + p + '"' + (ui.searchPriority === p ? ' selected' : '') + '>' + PRIORITY[p].label + '优先级</option>'
        }).join('')
        const dateOptions = [['any', '全部日期'], ['today', '今天'], ['week', '本周'], ['month', '本月']].map(function (entry) {
          return '<option value="' + entry[0] + '"' + (ui.searchDate === entry[0] ? ' selected' : '') + '>' + entry[1] + '</option>'
        }).join('')
        host.innerHTML = ''
          + '<span class="filter-chips" role="group" aria-label="按状态筛选">' + statusChips + '</span>'
          + '<select id="searchProject" class="filter-select" aria-label="按项目筛选">' + projectOptions + '</select>'
          + '<select id="searchPriority" class="filter-select" aria-label="按优先级筛选">' + priorityOptions + '</select>'
          + '<select id="searchDate" class="filter-select" aria-label="按日期筛选">' + dateOptions + '</select>'
      }
      function searchMatches() {
        const query = ui.searchQuery.trim().toLowerCase()
        const todayVal = today()
        const weekStart = startOfWeek(todayVal)
        const weekEnd = addDays(weekStart, 6)
        let list = snapshot.tasks.filter(function (task) {
          if (ui.searchStatus && task.status !== ui.searchStatus) return false
          if (ui.searchProject && (task.project || '') !== ui.searchProject) return false
          if (ui.searchPriority && normalizePriority(task.priority) !== ui.searchPriority) return false
          if (ui.searchDate === 'today' && task.date !== todayVal) return false
          if (ui.searchDate === 'week' && (task.date < weekStart || task.date > weekEnd)) return false
          if (ui.searchDate === 'month' && task.date.slice(0, 7) !== todayVal.slice(0, 7)) return false
          if (!query) return true
          const hay = [task.title, task.note || '', task.project || ''].join(' ').toLowerCase()
          return hay.indexOf(query) >= 0
        })
        return list.slice().sort(function (a, b) {
          if (a.date !== b.date) return a.date < b.date ? 1 : -1
          if (a.status !== b.status) return sortStatus(a, b)
          return String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
        })
      }
      function renderSearchResults() {
        const host = byId('searchResults'); if (!host) return
        const hasFilter = !!(ui.searchStatus || ui.searchProject || ui.searchPriority || ui.searchDate !== 'any')
        const hasQuery = !!ui.searchQuery.trim()
        const list = searchMatches()
        const limit = Math.max(5, Number(ui.searchLimit) || 30)
        const shown = list.slice(0, limit)
        const label = hasQuery || hasFilter ? '找到 ' + list.length + ' 条记录' : '最近记录'
        if (!shown.length) {
          host.innerHTML = '<div class="search-empty"><b>没有找到匹配的记录</b>换一个关键词，或者清空筛选条件。'
            + '<div style="margin-top:10px"><button type="button" class="text-btn" data-action="search-clear">清空搜索与筛选</button></div></div>'
          return
        }
        let summary = ''
        if (hasQuery || hasFilter) {
          const parts = []
          if (ui.searchStatus) parts.push(STATUS[ui.searchStatus].label)
          if (ui.searchProject) parts.push(ui.searchProject)
          if (ui.searchPriority) parts.push(PRIORITY[ui.searchPriority].label + '优先级')
          if (ui.searchDate === 'today') parts.push('今天'); else if (ui.searchDate === 'week') parts.push('本周'); else if (ui.searchDate === 'month') parts.push('本月')
          if (hasQuery) parts.unshift('关键词「' + ui.searchQuery.trim() + '」')
          summary = '<div class="search-active-row"><span>已筛选：' + esc(parts.join(' · ')) + '</span><button type="button" class="text-btn" data-action="search-clear">清空全部</button></div>'
        }
        const more = list.length > shown.length
          ? '<div style="padding:10px 8px 4px;text-align:center"><button type="button" class="text-btn" data-action="search-more">显示更多（已显示 ' + shown.length + ' / ' + list.length + '）</button></div>'
          : ''
        host.innerHTML = summary + '<div class="search-section-label">' + label + (list.length > shown.length ? ' · 已显示 ' + shown.length + ' 条' : '') + '</div>' + shown.map(function (task) {
          return '<button type="button" class="search-result" data-action="open-search-result" data-id="' + esc(task.id) + '">'
            + '<i class="sdot ' + task.status + '" style="margin-top:6px"></i>'
            + '<span class="sr-body"><span class="sr-title">' + esc(task.title) + '</span>'
            + '<span class="sr-meta"><span class="status-pill ' + task.status + '">' + STATUS[task.status].label + '</span>'
            + '<span><i class="pdot" style="--pc:' + projectColor(task.project) + '"></i> ' + esc(projectDisplay(task.project)) + '</span>'
            + '<span>' + fmtDay(task.date) + '</span>'
            + (task.priority === 'high' ? '<span class="priority-tag high">' + icon('flag', 'icon icon-xs') + '高</span>' : '')
            + '</span></span></button>'
        }).join('') + more
      }

      // -------------------------------------------------------------------
      // Toast（每个入口各一个；位置 fixed，不干扰宿主布局）
      // -------------------------------------------------------------------
      function showToast(message, undo, duration) {
        if (disposed) return
        const ms = Math.max(1800, Number(duration) || 5600)
        ui.toast = { text: String(message || ''), undo: typeof undo === 'function' ? undo : null }
        renderToast()
        window.clearTimeout(toastTimer)
        toastTimer = window.setTimeout(function () {
          if (disposed) return
          ui.toast = null
          renderToast()
        }, ms)
      }
      function renderToast() {
        const host = byId('toast'); if (!host) return
        if (!ui.toast) { host.classList.add('hidden'); return }
        host.classList.remove('hidden')
        const text = byId('toastText'); if (text) text.textContent = ui.toast.text
        const undo = byId('toastUndo'); if (undo) undo.classList.toggle('hidden', !ui.toast.undo)
        const ok = byId('toastIcon'); if (ok) ok.innerHTML = icon('checkCircle', 'icon icon-sm')
      }
      function runToastUndo() {
        const current = ui.toast
        if (!current || !current.undo) return
        const undo = current.undo
        ui.toast = null
        window.clearTimeout(toastTimer)
        renderToast()
        Promise.resolve().then(function () { return undo() }).catch(function (err) {
          showToast('撤销失败：' + String((err && err.message) || err))
        })
      }

      // -------------------------------------------------------------------
      // 任务详情：宽屏右侧抽屉，窄容器底部抽屉
      // -------------------------------------------------------------------
      function detailFields(task) {
        return {
          title: task.title || '',
          status: normalizeStatus(task.status),
          priority: normalizePriority(task.priority),
          date: task.date || today(),
          project: task.project || '',
          note: task.note || '',
        }
      }
      function detailDirty() {
        if (!ui.detail) return false
        const task = findTask(ui.detail.id)
        if (!task) return false
        const base = detailFields(task)
        return ['title', 'status', 'priority', 'date', 'project', 'note'].some(function (key) {
          return String(ui.detail[key] == null ? '' : ui.detail[key]) !== String(base[key] == null ? '' : base[key])
        })
      }
      function openDetail(id) {
        const task = findTask(id)
        if (!task) return
        const fromSearch = !!ui.searchOpen
        if (fromSearch) {
          const panel = byId('searchPanel')
          ui.searchScrollTop = panel ? panel.scrollTop : 0
        }
        ui.detail = Object.assign({ id: id }, detailFields(task))
        ui.detailSaving = false
        ui.detailError = ''
        ui.detailCloseConfirm = false
        ui.detailReturnSearch = fromSearch
        ui.searchOpen = false
        ui.reportOpen = false
        ui.manageOpen = false
        renderAll()
        window.setTimeout(function () {
          if (disposed) return
          const drawer = byId('drawer')
          if (drawer) { try { drawer.focus({ preventScroll: true }) } catch (err) {} }
        }, 30)
      }
      function closeDetailNow() {
        ui.detail = null
        ui.detailSaving = false
        ui.detailError = ''
        ui.detailCloseConfirm = false
      }
      function finishDetailClose(focusBack) {
        const id = ui.detail ? ui.detail.id : ''
        const returnToSearch = ui.detailReturnSearch
        const scrollTop = ui.searchScrollTop || 0
        closeDetailNow()
        ui.detailReturnSearch = false
        if (returnToSearch) {
          ui.searchOpen = true
          renderAll()
          const panel = byId('searchPanel')
          if (panel) panel.scrollTop = scrollTop
          window.setTimeout(function () {
            if (disposed) return
            const result = qa('[data-action="open-search-result"]').find(function (el) { return el.getAttribute('data-id') === id })
            if (result) result.focus()
            else { const field = byId('searchInput'); if (field) field.focus() }
          }, 30)
        } else {
          renderAll()
          if (focusBack && id) window.setTimeout(function () { if (!disposed) focusVisibleTask(id) }, 30)
        }
      }
      function attemptCloseDetail(focusBack) {
        if (!ui.detail) return
        if (detailDirty()) {
          ui.detailCloseConfirm = true
          renderDrawer()
          return
        }
        finishDetailClose(focusBack)
      }
      function syncDetailFromDom() {
        if (!ui.detail) return
        const fields = { title: 'detailTitle', status: 'detailStatus', date: 'detailDate', project: 'detailProject', priority: 'detailPriority', note: 'detailNote' }
        Object.keys(fields).forEach(function (key) {
          const el = byId(fields[key])
          if (el) ui.detail[key] = el.value
        })
      }
      function renderDrawer() {
        const drawer = byId('drawer')
        if (!drawer) return
        if (!ui.detail) { drawer.innerHTML = ''; return }
        const task = findTask(ui.detail.id)
        if (!task) { closeDetailNow(); drawer.innerHTML = ''; syncOverlays(); return }
        const names = projectsOf(snapshot.tasks).map(function (entry) { return entry[0] })
        if (ui.detail.project && names.indexOf(ui.detail.project) < 0) names.unshift(ui.detail.project)
        const projectList = names.map(function (name) {
          return '<option value="' + esc(name) + '"></option>'
        }).join('')
        const statusOptions = STATUS_ORDER.map(function (value) {
          return '<option value="' + value + '"' + (value === ui.detail.status ? ' selected' : '') + '>' + STATUS[value].label + '</option>'
        }).join('')
        const priorityOptions = PRIORITY_ORDER.map(function (value) {
          return '<option value="' + value + '"' + (value === ui.detail.priority ? ' selected' : '') + '>' + PRIORITY[value].label + '</option>'
        }).join('')
        drawer.innerHTML = ''
          + '<div class="drawer-head"><span class="eyebrow">任务详情</span>' + closeIconButton('close-drawer', '关闭详情') + '</div>'
          + (ui.detailError ? '<div class="wl-detail-error" role="alert">' + esc(ui.detailError) + '</div>' : '')
          + '<label class="field"><span>标题</span><input id="detailTitle" data-detail="title" type="text" maxlength="200" value="' + esc(ui.detail.title) + '" ' + (ui.detailSaving ? 'disabled' : '') + '></label>'
          + '<div class="field-grid">'
          + '<label class="field"><span>状态</span><select id="detailStatus" data-detail="status" ' + (ui.detailSaving ? 'disabled' : '') + '>' + statusOptions + '</select></label>'
          + '<label class="field"><span>归属日期</span><input id="detailDate" data-detail="date" type="date" value="' + esc(ui.detail.date) + '" ' + (ui.detailSaving ? 'disabled' : '') + '></label>'
          + '<label class="field"><span>项目</span><input id="detailProject" data-detail="project" type="text" maxlength="40" value="' + esc(ui.detail.project) + '" list="detailProjectList" placeholder="未归类，可输入新项目名" autocomplete="off" ' + (ui.detailSaving ? 'disabled' : '') + '><datalist id="detailProjectList">' + projectList + '</datalist></label>'
          + '<label class="field"><span>优先级</span><select id="detailPriority" data-detail="priority" ' + (ui.detailSaving ? 'disabled' : '') + '>' + priorityOptions + '</select></label>'
          + '</div>'
          + '<label class="field"><span>备注</span><textarea id="detailNote" data-detail="note" maxlength="4000" placeholder="补充背景、结果或下一步…" ' + (ui.detailSaving ? 'disabled' : '') + '>' + esc(ui.detail.note) + '</textarea></label>'
          + '<div class="detail-times">创建于 ' + stamp(task.createdAt) + ' · 更新于 ' + stamp(task.updatedAt) + (task.doneAt ? '<br>完成于 ' + stamp(task.doneAt) : '') + '</div>'
          + (ui.detailCloseConfirm ? '<div class="wl-unsaved"><p>有未保存的修改，确定要放弃吗？</p><div class="wl-unsaved-btns"><button type="button" data-action="cancel-close-confirm">继续编辑</button><button type="button" data-action="discard-close">放弃修改</button></div></div>' : '')
          + '<div class="drawer-actions">'
          + '<button type="button" class="danger-link" data-action="delete-task" ' + (ui.detailSaving ? 'disabled' : '') + '>删除</button>'
          + '<span class="flex-spacer"></span>'
          + '<button type="button" class="ghost-btn" data-action="close-drawer">取消</button>'
          + '<button type="button" class="primary-btn drawer-save" data-action="save-task" ' + (ui.detailSaving ? 'disabled' : '') + '>' + (ui.detailSaving ? '保存中…' : '保存') + '</button>'
          + '</div>'
      }
      function closeIconButton(action, label) {
        return '<button type="button" class="icon-btn" data-action="' + action + '" aria-label="' + esc(label) + '">' + icon('close', 'icon icon-sm') + '</button>'
      }

      function changeTaskStatus(task, nextStatus, notify) {
        if (!task || task.status === nextStatus) return Promise.resolve(false)
        if (snapshot.pendingIds.has(task.id)) return Promise.resolve(false)
        const prev = task.status
        const prevDoneAt = task.doneAt || null
        return updateTask(task.id, { status: nextStatus }).then(function () {
          if (notify !== false) {
            const msg = nextStatus === 'done' ? '已完成「' + task.title + '」' : '已改为「' + STATUS[nextStatus].label + '」'
            showToast(msg, function () {
              return updateTask(task.id, { status: prev, doneAt: prevDoneAt }).catch(function (err) {
                showToast('撤销失败：' + String((err && err.message) || err))
                throw err
              })
            })
          }
          return true
        }).catch(function (err) {
          showToast('保存失败：' + String((err && err.message) || err))
          return false
        })
      }
      function saveDetail() {
        if (!ui.detail || ui.detailSaving) return
        syncDetailFromDom()
        const title = String(ui.detail.title || '').trim()
        if (!title) {
          ui.detailError = '标题不能为空'
          renderDrawer()
          const field = byId('detailTitle'); if (field) field.focus()
          return
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ui.detail.date || ''))) {
          ui.detailError = '请选择有效的归属日期'
          renderDrawer()
          return
        }
        const original = findTask(ui.detail.id)
        if (!original) { finishDetailClose(false); return }
        if (!detailDirty()) { finishDetailClose(true); return }
        const id = original.id
        const previous = Object.assign(detailFields(original), { doneAt: original.doneAt || null })
        const patch = {
          title: title,
          date: ui.detail.date,
          project: ui.detail.project || '',
          priority: normalizePriority(ui.detail.priority),
          status: normalizeStatus(ui.detail.status),
          note: ui.detail.note || '',
        }
        ui.detailSaving = true
        ui.detailError = ''
        ui.detailCloseConfirm = false
        renderDrawer()
        updateTask(id, patch).then(function () {
          ui.detailSaving = false
          finishDetailClose(true)
          showToast('已保存', function () {
            return updateTask(id, previous).catch(function (err) {
              showToast('撤销失败：' + String((err && err.message) || err))
              throw err
            })
          })
        }).catch(function (err) {
          ui.detailSaving = false
          ui.detailError = String((err && err.message) || err)
          renderDrawer()
        })
      }
      function deleteDetailTask() {
        if (!ui.detail || ui.detailSaving) return
        const task = findTask(ui.detail.id)
        if (!task) { finishDetailClose(false); return }
        const handle = deleteTaskWithUndo(task, showToast)
        if (!handle) { showToast('这条记录正在保存，请稍后再删除'); return }
        const returnToSearch = ui.detailReturnSearch
        const scrollTop = ui.searchScrollTop || 0
        ui.detailReturnSearch = returnToSearch
        ui.searchScrollTop = scrollTop
        finishDetailClose(false)
        showToast('已删除「' + task.title + '」', handle.undo, 7000)
      }

      // -------------------------------------------------------------------
      // 周报
      // -------------------------------------------------------------------
      function openReport() {
        if (ui.detail || ui.searchOpen || ui.manageOpen) return
        ui.reportOpen = true
        ui.reportRange = 'thisWeek'
        renderAll()
        window.setTimeout(function () { if (!disposed) { const modal = byId('reportModal'); if (modal) modal.focus({ preventScroll: true }) } }, 30)
      }
      function closeReport() {
        ui.reportOpen = false
        renderReport()
        syncOverlays()
      }
      function sortedReportGroups(groups) {
        return groups.slice().sort(function (a, b) { return b[1].length - a[1].length || a[0].localeCompare(b[0]) })
      }
      function reportMarkdown(range, groups) {
        const lines = ['# ' + range.title, '', range.period + '完成 ' + groups.done.length + ' 项工作，覆盖 ' + groups.groups.length + ' 个项目。', '']
        const ordered = sortedReportGroups(groups.groups)
        for (const entry of ordered) {
          lines.push('## ' + entry[0])
          for (const task of entry[1]) lines.push('- ' + task.title)
          lines.push('')
        }
        return lines.join('\n').trim() + '\n'
      }
      function renderReport() {
        const modal = byId('reportModal'); if (!modal) return
        if (!ui.reportOpen) { modal.innerHTML = ''; return }
        const range = reportRangeData(ui.reportRange, today())
        const groups = reportGroups(snapshot.tasks, range)
        ui.reportMarkdown = reportMarkdown(range, groups)
        const ordered = sortedReportGroups(groups.groups)
        const groupHtml = ordered.map(function (entry) {
          const name = entry[0], list = entry[1]
          return '<div class="rp-group"><h5><i class="pdot" style="--pc:' + projectColor(name === '未归类' ? '' : name) + '"></i>' + esc(name) + '</h5><ul>' + list.slice().sort(compareDone).map(function (task) { return '<li>' + esc(task.title) + '</li>' }).join('') + '</ul></div>'
        }).join('')
        const short = ui.reportRange === 'lastWeek' ? '上周' : (ui.reportRange === 'month' ? '本月' : '本周')
        const ranges = [['thisWeek', '本周'], ['lastWeek', '上周'], ['month', '本月']].map(function (entry) {
          return '<button type="button" class="report-tab' + (ui.reportRange === entry[0] ? ' is-on' : '') + '" data-action="report-range" data-range="' + entry[0] + '" aria-pressed="' + (ui.reportRange === entry[0] ? 'true' : 'false') + '">' + entry[1] + '</button>'
        }).join('')
        modal.innerHTML = ''
          + '<div class="report-head"><span class="report-icon">' + icon('report', 'icon') + '</span><div><h3>' + range.heading + '</h3><p>' + range.period + ' · 已完成 ' + groups.done.length + ' 项 · 覆盖 ' + groups.groups.length + ' 个项目</p></div><span class="flex-spacer"></span>' + closeIconButton('close-report', '关闭周报') + '</div>'
          + '<div style="padding:0 18px 10px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;"><div class="report-tabs" role="group" aria-label="周报范围">' + ranges + '</div><span class="wl-report-scope">按项目汇总已完成事项</span></div>'
          + '<div class="report-preview">' + (groups.done.length
            ? '<h4>' + short + '完成 ' + groups.done.length + ' 项工作</h4><div class="rp-sub">按项目分组 · 可直接复制到周报 / 飞书 / 企业微信</div>' + groupHtml
            : '<div class="report-empty">这个时间范围还没有已完成记录。<br>选定范围后，只要记录里状态为「已完成」，就会自动出现在这里。</div>') + '</div>'
          + '<div class="report-actions"><button type="button" class="ghost-btn" data-action="close-report">关闭</button><button type="button" class="primary-btn" data-action="copy-report" ' + (groups.done.length ? '' : 'disabled') + '>' + icon('copy', 'icon icon-xs') + '复制 Markdown</button></div>'
      }
      function copyReport() {
        const text = ui.reportMarkdown || ''
        if (!text) return
        const done = function () { showToast('已复制周报 Markdown') }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done) })
        } else {
          fallbackCopy(text, done)
        }
      }
      function fallbackCopy(text, done) {
        try {
          const area = document.createElement('textarea')
          area.value = text
          area.style.position = 'fixed'; area.style.left = '-9999px'; area.style.top = '0'
          document.body.appendChild(area)
          area.select()
          document.execCommand('copy')
          area.remove()
          done()
        } catch (err) {
          showToast('复制失败，请重试')
        }
      }

      // -------------------------------------------------------------------
      // 项目管理
      // -------------------------------------------------------------------
      function openManage() {
        if (ui.detail || ui.searchOpen || ui.reportOpen) return
        ui.manageOpen = true
        ui.manageEditing = ''
        ui.manageDraft = ''
        ui.manageDelete = ''
        ui.manageBusy = false
        renderAll()
        window.setTimeout(function () { if (!disposed) { const modal = byId('manageModal'); if (modal) modal.focus({ preventScroll: true }) } }, 30)
      }
      function closeManage() {
        ui.manageOpen = false
        ui.manageEditing = ''
        ui.manageDraft = ''
        ui.manageDelete = ''
        renderManage()
        syncOverlays()
      }
      function renderManage() {
        const modal = byId('manageModal'); if (!modal) return
        if (!ui.manageOpen) { modal.innerHTML = ''; return }
        const stats = projectStats(snapshot.tasks)
        const rows = stats.map(function (p) {
          const color = projectColor(p.name)
          const busy = ui.manageBusy ? ' disabled' : ''
          if (ui.manageEditing === p.name) {
            return '<div class="manage-row">'
              + '<i class="pdot" style="--pc:' + color + '"></i>'
              + '<input class="manage-edit" id="manageEditInput" type="text" maxlength="40" autocomplete="off" value="' + esc(ui.manageDraft) + '" aria-label="新项目名"' + busy + '>'
              + '<button type="button" class="wl-mini primary-lite" data-action="manage-save"' + busy + '>保存</button>'
              + '<button type="button" class="wl-mini" data-action="manage-cancel"' + busy + '>取消</button>'
              + '</div>'
          }
          if (ui.manageDelete === p.name) {
            return '<div class="manage-row">'
              + '<i class="pdot" style="--pc:' + color + '"></i>'
              + '<span class="manage-name">' + esc(p.name) + '</span>'
              + '<span class="manage-count">' + p.total + ' 条</span>'
              + '<button type="button" class="wl-mini danger" data-action="manage-delete-confirm"' + busy + '>确认删除</button>'
              + '<button type="button" class="wl-mini" data-action="manage-delete-cancel"' + busy + '>取消</button>'
              + '</div>'
          }
          return '<div class="manage-row">'
            + '<i class="pdot" style="--pc:' + color + '"></i>'
            + '<span class="manage-name">' + esc(p.name) + '</span>'
            + '<span class="manage-count">' + p.total + ' 条 · 待推进 ' + p.open + '</span>'
            + '<button type="button" class="wl-mini" data-action="manage-edit" data-project="' + esc(p.name) + '"' + busy + '>改名</button>'
            + '<button type="button" class="wl-mini danger" data-action="manage-delete" data-project="' + esc(p.name) + '"' + busy + '>删除</button>'
            + '</div>'
        }).join('')
        modal.innerHTML = ''
          + '<div class="manage-head"><span class="report-icon">' + icon('sliders', 'icon') + '</span><div><h3>管理项目</h3><p>改名会一并更新该项目的所有任务；改成已有名称等于合并。</p></div><span class="flex-spacer"></span>' + closeIconButton('close-manage', '关闭项目管理') + '</div>'
          + '<div class="manage-body">'
          + (stats.length ? rows : '<div class="manage-empty">还没有项目。在任务里填写项目名，它就会出现在这里。</div>')
          + '<div class="manage-hint">删除只把任务退回「未归类」，不会删除任务。</div>'
          + '<div class="manage-actions"><span class="manage-count">共 ' + stats.length + ' 个项目</span><button type="button" class="wl-mini" data-action="close-manage">完成</button></div>'
          + '</div>'
      }
      function saveManageRename() {
        const from = ui.manageEditing
        const field = byId('manageEditInput'); if (field) ui.manageDraft = field.value
        const to = String(ui.manageDraft || '').replace(/\s+/g, ' ').trim().slice(0, 40)
        if (!from) return
        if (!to) { showToast('项目名不能为空'); return }
        if (to === from) { ui.manageEditing = ''; ui.manageDraft = ''; renderManage(); return }
        if (ui.manageBusy) return
        ui.manageBusy = true
        renderManage()
        renameProject(from, to).then(function (data) {
          ui.manageBusy = false
          ui.manageEditing = ''
          ui.manageDraft = ''
          if (ui.quickProject === from) { ui.quickProject = to; safeStorageSet('dsh-worklog.last-project', to) }
          if (ui.projectDetail === from) ui.projectDetail = to
          if (ui.searchProject === from) ui.searchProject = to
          renderAll()
          showToast(to === from ? '项目名未变化' : '已改名：' + from + ' → ' + to + '（' + data.moved + ' 条任务）')
        }).catch(function (err) {
          ui.manageBusy = false
          renderManage()
          showToast('改名失败：' + String((err && err.message) || err))
        })
      }
      function confirmManageDelete() {
        const name = ui.manageDelete
        if (!name || ui.manageBusy) return
        ui.manageBusy = true
        renderManage()
        deleteProject(name).then(function (data) {
          ui.manageBusy = false
          ui.manageDelete = ''
          if (ui.quickProject === name) { ui.quickProject = ''; safeStorageSet('dsh-worklog.last-project', '') }
          if (ui.projectDetail === name) ui.projectDetail = ''
          if (ui.searchProject === name) ui.searchProject = ''
          renderAll()
          showToast('已删除项目「' + name + '」，' + data.moved + ' 条任务退回未归类')
        }).catch(function (err) {
          ui.manageBusy = false
          renderManage()
          showToast('删除失败：' + String((err && err.message) || err))
        })
      }
      function syncOverlays() {
        const map = [
          ['searchScrim', ui.searchOpen], ['searchPanel', ui.searchOpen],
          ['drawerScrim', !!ui.detail], ['drawer', !!ui.detail],
          ['reportScrim', ui.reportOpen], ['reportModal', ui.reportOpen],
          ['manageScrim', ui.manageOpen], ['manageModal', ui.manageOpen],
        ]
        map.forEach(function (entry) {
          const el = byId(entry[0]); if (el) el.classList.toggle('hidden', !entry[1])
        })
        root.classList.toggle('has-overlay', !!(ui.searchOpen || ui.detail || ui.reportOpen || ui.manageOpen))
      }

      // -------------------------------------------------------------------
      // 快速记录动作
      // -------------------------------------------------------------------
      function syncQuickFieldsFromDom() {
        const title = byId('quickInput'); if (title) ui.quickText = title.value
        const note = byId('quickNoteInput'); if (note) ui.quickNote = note.value
        const priority = byId('quickPrioritySelect'); if (priority) ui.quickPriority = normalizePriority(priority.value)
        const createInput = byId('quickNewProjectInput'); if (createInput) ui.quickNewProjectText = createInput.value
      }
      function submitQuick() {
        if (ui.quickBusy) return
        syncQuickFieldsFromDom()
        const title = String(ui.quickText || '').trim()
        if (ui.quickCreatingProject) {
          showToast('请先确认或取消新项目名')
          const field = byId('quickNewProjectInput'); if (field) field.focus()
          return
        }
        if (!title) {
          const field = byId('quickInput')
          if (field) { field.focus(); field.classList.add('invalid') }
          showToast('先写一句做了什么')
          return
        }
        const done = ui.quickMode === 'done'
        const dateBefore = ui.quickDate
        const payload = {
          date: dateBefore,
          title: title,
          project: ui.quickProject || '',
          status: done ? 'done' : 'todo',
          priority: ui.quickDetail ? normalizePriority(ui.quickPriority) : 'normal',
          note: ui.quickDetail ? String(ui.quickNote || '').trim() : '',
        }
        ui.quickBusy = true
        const submit = q('[data-action="quick-submit"]')
        if (submit) { submit.disabled = true; submit.textContent = '保存中…' }
        const field = byId('quickInput'); if (field) field.disabled = true
        createTask(payload).then(function (task) {
          ui.quickBusy = false
          ui.quickText = ''
          ui.quickNote = ''
          ui.quickDetail = false
          ui.quickPriority = 'normal'
          ui.quickDate = today()
          if (ui.quickProject) safeStorageSet('dsh-worklog.last-project', ui.quickProject)
          renderAll()
          const next = byId('quickInput')
          if (next) next.focus()
          const msg = dateBefore !== today()
            ? '已记下 · 已补记到 ' + fmtDay(dateBefore)
            : (done ? '已记下 · 今天又完成一件事' : '已记下这条待办')
          showToast(msg, function () { return deleteTaskExact(task.id) })
        }).catch(function (err) {
          ui.quickBusy = false
          renderAll()
          const next = byId('quickInput')
          if (next) { next.focus(); try { next.setSelectionRange(next.value.length, next.value.length) } catch (e) {} }
          showToast('保存失败：' + String((err && err.message) || err))
        })
      }
      function commitQuickProject() {
        const inputEl = byId('quickNewProjectInput'); if (inputEl) ui.quickNewProjectText = inputEl.value
        const name = String(ui.quickNewProjectText || '').replace(/\s+/g, ' ').trim().slice(0, 40)
        if (!name) {
          showToast('请输入项目名')
          if (inputEl) inputEl.focus()
          return
        }
        ui.quickProject = name
        safeStorageSet('dsh-worklog.last-project', name)
        ui.quickCreatingProject = false
        ui.quickNewProjectText = ''
        renderAll()
        const next = byId('quickInput'); if (next) next.focus()
      }
      function cancelQuickProject() {
        ui.quickCreatingProject = false
        ui.quickNewProjectText = ''
        renderAll()
        const field = byId('quickInput'); if (field) field.focus()
      }
      function backfillSelected() {
        if (!ui.selectedDate) return
        const date = ui.selectedDate
        ui.quickDate = date
        ui.quickMode = 'done'
        ui.view = 'today'
        renderAll()
        try { root.scrollTo(0, 0) } catch (err) {}
        window.setTimeout(function () { if (!disposed) { const field = byId('quickInput'); if (field) field.focus() } }, 30)
      }
      function shiftCalendar(delta) {
        let month = ui.calMonth + delta
        let year = ui.calYear
        if (month < 0) { month = 11; year -= 1 }
        else if (month > 11) { month = 0; year += 1 }
        ui.calYear = year
        ui.calMonth = month
        ui.selectedDate = ''
        renderAllKeepFocus()
      }
      function openProject(name) {
        ui.projectDetail = name
        ui.view = 'projects'
        renderAll()
        try { root.scrollTo(0, 0) } catch (err) {}
      }
      function projectQuickAdd(name) {
        ui.quickProject = name
        safeStorageSet('dsh-worklog.last-project', name)
        ui.quickDate = today()
        ui.view = 'today'
        ui.projectDetail = ''
        renderAll()
        try { root.scrollTo(0, 0) } catch (err) {}
        window.setTimeout(function () { if (!disposed) { const field = byId('quickInput'); if (field) field.focus() } }, 30)
      }
      function reloadData() {
        loadState().then(function (ok) {
          if (ok) showToast('已刷新')
          else showToast('刷新失败：' + (snapshot.error || '请稍后再试'))
        })
      }
      function focusVisibleTask(id) {
        const buttons = qa('button[data-action="open-task"]').filter(function (el) { return el.getAttribute('data-id') === id && el.getClientRects().length > 0 })
        if (buttons.length) buttons[0].focus()
      }
      function focusFirstVisibleAction(action) {
        const nodes = qa('[data-action="' + action + '"]').filter(function (el) { return el.getClientRects().length > 0 })
        if (nodes.length) nodes[0].focus()
      }

      // -------------------------------------------------------------------
      // 事件：全部委托在 shadow root 内
      // -------------------------------------------------------------------
      function handleClick(event) {
        if (disposed) return
        const origin = event.target instanceof Element ? event.target : null
        if (!origin) return
        if (origin.closest('[data-wl-stop]')) return
        const el = origin.closest('[data-action]')
        if (!el) return
        const action = el.getAttribute('data-action')
        const id = el.getAttribute('data-id') || ''
        if (action === 'set-view') { setView(el.getAttribute('data-view')); return }
        if (action === 'toast-undo') { runToastUndo(); return }
        if (action === 'toggle-done') {
          const task = findTask(id)
          if (task) changeTaskStatus(task, task.status === 'done' ? 'todo' : 'done', true)
          return
        }
        if (action === 'open-task' || action === 'open-search-result') { openDetail(id); return }
        if (action === 'quick-mode') {
          syncQuickFieldsFromDom()
          ui.quickMode = el.getAttribute('data-mode') === 'todo' ? 'todo' : 'done'
          renderAll()
          const field = byId('quickInput'); if (field) field.focus()
          return
        }
        if (action === 'quick-detail') {
          syncQuickFieldsFromDom()
          ui.quickDetail = !ui.quickDetail
          renderAll()
          const target = ui.quickDetail ? byId('quickNoteInput') : byId('quickInput')
          if (target) target.focus()
          return
        }
        if (action === 'quick-submit') { submitQuick(); return }
        if (action === 'clear-quick-date') { syncQuickFieldsFromDom(); ui.quickDate = today(); renderAll(); const field = byId('quickInput'); if (field) field.focus(); return }
        if (action === 'quick-project-confirm') { commitQuickProject(); return }
        if (action === 'quick-project-cancel') { cancelQuickProject(); return }
        if (action === 'open-search') { openSearch(); return }
        if (action === 'close-search') { closeSearch(true); return }
        if (action === 'search-status') {
          ui.searchStatus = el.getAttribute('data-status') || ''
          ui.searchLimit = 30
          renderSearchFilters(); renderSearchResults()
          const chip = q('[data-action="search-status"][data-status="' + ui.searchStatus + '"]')
          if (chip) chip.focus()
          return
        }
        if (action === 'search-more') {
          ui.searchLimit = (Number(ui.searchLimit) || 30) + 30
          renderSearchResults()
          const more = q('[data-action="search-more"]')
          if (more) more.focus()
          return
        }
        if (action === 'search-clear') {
          ui.searchQuery = ''; ui.searchStatus = ''; ui.searchProject = ''; ui.searchPriority = ''; ui.searchDate = 'any'; ui.searchLimit = 30
          const field = byId('searchInput'); if (field) { field.value = ''; field.focus() }
          renderSearchFilters(); renderSearchResults()
          return
        }
        if (action === 'open-report') { openReport(); return }
        if (action === 'close-report') { closeReport(); window.setTimeout(function () { if (!disposed) focusFirstVisibleAction('open-report') }, 30); return }
        if (action === 'report-range') { ui.reportRange = el.getAttribute('data-range') || 'thisWeek'; renderReport(); return }
        if (action === 'copy-report') { copyReport(); return }
        if (action === 'close-drawer') { attemptCloseDetail(true); return }
        if (action === 'discard-close') { finishDetailClose(true); return }
        if (action === 'cancel-close-confirm') { ui.detailCloseConfirm = false; renderDrawer(); return }
        if (action === 'save-task') { saveDetail(); return }
        if (action === 'delete-task') { deleteDetailTask(); return }
        if (action === 'cal-prev') { shiftCalendar(-1); return }
        if (action === 'cal-next') { shiftCalendar(1); return }
        if (action === 'cal-today') { const value = today(); const parts = value.split('-').map(Number); ui.calYear = parts[0]; ui.calMonth = parts[1] - 1; ui.selectedDate = value; renderAllKeepFocus(); return }
        if (action === 'pick-day') {
          const date = el.getAttribute('data-date') || ''
          if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return
          const parts = date.split('-').map(Number)
          ui.calYear = parts[0]; ui.calMonth = parts[1] - 1; ui.selectedDate = date
          renderAllKeepFocus()
          return
        }
        if (action === 'backfill') { backfillSelected(); return }
        if (action === 'open-project') { openProject(el.getAttribute('data-project') || ''); return }
        if (action === 'project-back') { ui.projectDetail = ''; renderAll(); try { root.scrollTo(0, 0) } catch (err) {} return }
        if (action === 'project-quick-add') { projectQuickAdd(el.getAttribute('data-project') || ''); return }
        if (action === 'manage-projects') { openManage(); return }
        if (action === 'close-manage') { closeManage(); window.setTimeout(function () { if (!disposed) focusFirstVisibleAction('manage-projects') }, 30); return }
        if (action === 'manage-edit') {
          const name = el.getAttribute('data-project') || ''
          ui.manageEditing = name; ui.manageDraft = name; ui.manageDelete = ''
          renderManage()
          const field = byId('manageEditInput'); if (field) { field.focus(); try { field.select() } catch (err) {} }
          return
        }
        if (action === 'manage-cancel') { ui.manageEditing = ''; ui.manageDraft = ''; renderManage(); return }
        if (action === 'manage-save') { saveManageRename(); return }
        if (action === 'manage-delete') { ui.manageDelete = el.getAttribute('data-project') || ''; ui.manageEditing = ''; renderManage(); return }
        if (action === 'manage-delete-cancel') { ui.manageDelete = ''; renderManage(); return }
        if (action === 'manage-delete-confirm') { confirmManageDelete(); return }
        if (action === 'reload') { reloadData(); return }
      }

      function handleChange(event) {
        const el = event.target
        if (!(el instanceof Element)) return
        if (el.hasAttribute && el.hasAttribute('data-detail') && ui.detail) {
          ui.detail[el.getAttribute('data-detail')] = el.value
          return
        }
        if (el.classList.contains('task-status-select')) {
          const task = findTask(el.getAttribute('data-id') || '')
          if (task) changeTaskStatus(task, normalizeStatus(el.value), true)
          return
        }
        if (el.id === 'quickProjectSelect') {
          if (el.value === '__new__') {
            ui.quickCreatingProject = true
            ui.quickNewProjectText = ''
            renderAll()
            window.setTimeout(function () { if (!disposed) { const field = byId('quickNewProjectInput'); if (field) field.focus() } }, 30)
            return
          }
          ui.quickProject = el.value || ''
          safeStorageSet('dsh-worklog.last-project', ui.quickProject)
          const label = byId('quickProjectLabel'); if (label) label.textContent = projectDisplay(ui.quickProject)
          const dot = byId('quickProjectDot'); if (dot) dot.style.setProperty('--pc', projectColor(ui.quickProject))
          return
        }
        if (el.id === 'quickPrioritySelect') { ui.quickPriority = normalizePriority(el.value); return }
        if (el.id === 'searchProject') { ui.searchProject = el.value || ''; ui.searchLimit = 30; renderSearchResults(); return }
        if (el.id === 'searchPriority') { ui.searchPriority = el.value || ''; ui.searchLimit = 30; renderSearchResults(); return }
        if (el.id === 'searchDate') { ui.searchDate = el.value || 'any'; ui.searchLimit = 30; renderSearchResults(); return }
        if (el.id === 'detailStatus' || el.id === 'detailPriority' || el.id === 'detailDate' || el.id === 'detailProject') {
          if (ui.detail) ui.detail[el.getAttribute('data-detail')] = el.value
          return
        }
      }

      function handleInput(event) {
        const el = event.target
        if (!(el instanceof Element)) return
        if (el.id === 'quickInput') { ui.quickText = el.value; el.classList.remove('invalid'); return }
        if (el.id === 'quickNoteInput') { ui.quickNote = el.value; return }
        if (el.id === 'quickNewProjectInput') { ui.quickNewProjectText = el.value; return }
        if (el.id === 'manageEditInput') { ui.manageDraft = el.value; return }
        if (el.id === 'searchInput') { ui.searchQuery = el.value; ui.searchLimit = 30; renderSearchResults(); return }
        if (el.hasAttribute && el.hasAttribute('data-detail') && ui.detail) {
          ui.detail[el.getAttribute('data-detail')] = el.value
        }
      }

      function focusableIn(container) {
        return Array.from(container.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(function (el) {
          if (el.getClientRects().length === 0) return false
          const style = window.getComputedStyle(el)
          return style.visibility !== 'hidden' && style.display !== 'none'
        })
      }
      function currentOverlay() {
        if (ui.detail) return byId('drawer')
        if (ui.searchOpen) return byId('searchPanel')
        if (ui.reportOpen) return byId('reportModal')
        if (ui.manageOpen) return byId('manageModal')
        if (overlayMode) return root
        return null
      }
      function trapTab(event) {
        const overlay = currentOverlay()
        if (!overlay) return
        const list = focusableIn(overlay)
        if (!list.length) { event.preventDefault(); return }
        const first = list[0], last = list[list.length - 1]
        const active = shadow.activeElement
        const index = list.indexOf(active)
        if (index < 0) { event.preventDefault(); (event.shiftKey ? last : first).focus(); return }
        if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); return }
        if (!event.shiftKey && active === last) { event.preventDefault(); first.focus() }
      }

      function handleKeydown(event) {
        if (disposed) return
        if (event.isComposing || event.keyCode === 229) return
        const target = event.target
        const tag = target && target.tagName ? target.tagName.toLowerCase() : ''
        const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || !!(target && target.isContentEditable)
        if (target && target.id === 'quickNewProjectInput' && event.key === 'Escape') {
          event.preventDefault(); cancelQuickProject(); return
        }
        if (target && target.id === 'quickNewProjectInput' && event.key === 'Enter') {
          event.preventDefault(); commitQuickProject(); return
        }
        if (target && target.id === 'manageEditInput' && event.key === 'Escape') {
          event.preventDefault(); ui.manageEditing = ''; ui.manageDraft = ''; renderManage(); return
        }
        if (target && target.id === 'manageEditInput' && event.key === 'Enter') {
          event.preventDefault(); saveManageRename(); return
        }
        if (event.key === 'Escape') {
          if (ui.manageOpen) { event.preventDefault(); closeManage(); window.setTimeout(function () { if (!disposed) focusFirstVisibleAction('manage-projects') }, 30); return }
          if (ui.detail) { event.preventDefault(); attemptCloseDetail(true); return }
          if (ui.reportOpen) { event.preventDefault(); closeReport(); window.setTimeout(function () { if (!disposed) focusFirstVisibleAction('open-report') }, 30); return }
          if (ui.searchOpen) { event.preventDefault(); closeSearch(true); return }
        }
        if (event.key === 'Tab') { trapTab(event); return }
        if (target && target.id === 'quickInput' && event.key === 'Enter') { event.preventDefault(); submitQuick(); return }
        if (target && target.id === 'quickNoteInput' && event.key === 'Enter') { event.preventDefault(); submitQuick(); return }
        if (target && target.id === 'searchInput' && event.key === 'Enter') {
          const first = q('#searchResults .search-result')
          if (first) { event.preventDefault(); first.click() }
          return
        }
        if (target && target.id === 'detailTitle' && event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault(); saveDetail(); return
        }
        if (!typing && !ui.searchOpen && !ui.detail && !ui.reportOpen && !ui.manageOpen) {
          if (event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
            event.preventDefault(); openSearch(); return
          }
        }
      }

      function autoRefreshState() {
        if (disposed) return 'hidden'
        if (document.visibilityState === 'hidden') return 'hidden'
        if (!root.isConnected || root.getClientRects().length === 0) return 'hidden'
        if (ui.detail || ui.searchOpen || ui.reportOpen || ui.manageOpen) return 'busy'
        if (snapshot.pendingIds.size > 0 || ui.quickBusy || ui.detailSaving || ui.manageBusy) return 'busy'
        const active = shadow.activeElement
        if (active) {
          const tag = active.tagName ? active.tagName.toLowerCase() : ''
          if (tag === 'input' || tag === 'textarea' || tag === 'select' || active.isContentEditable) return 'busy'
        }
        return 'idle'
      }

      function init() {
        initIcons()
        root.addEventListener('click', handleClick)
        root.addEventListener('change', handleChange)
        root.addEventListener('input', handleInput)
        root.addEventListener('keydown', handleKeydown)
        const unsubscribe = subscribe(renderAllKeepFocus)
        const unregisterRefreshGuard = registerRefreshGuard(autoRefreshState)
        let themeObserver = null
        let overlayObserver = null
        let visibilityObserver = null
        let overlayFrame = 0
        function scheduleOverlayGeometry() {
          if (overlayFrame) return
          overlayFrame = window.requestAnimationFrame(function () {
            overlayFrame = 0
            updateOverlayGeometry()
          })
        }
        try {
          themeObserver = new MutationObserver(function () { refreshContrastTokens() })
          themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-color-scheme'] })
          themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-color-scheme'], subtree: true })
        } catch (err) {}
        try {
          if (typeof ResizeObserver === 'function') {
            overlayObserver = new ResizeObserver(scheduleOverlayGeometry)
            overlayObserver.observe(root)
          }
        } catch (err) {}
        window.addEventListener('resize', scheduleOverlayGeometry, { passive: true })
        window.addEventListener('scroll', scheduleOverlayGeometry, true)
        const onWindowFocus = function () { autoRefreshTick() }
        const onVisibilityChange = function () { if (document.visibilityState !== 'hidden') autoRefreshTick() }
        window.addEventListener('focus', onWindowFocus)
        document.addEventListener('visibilitychange', onVisibilityChange)
        try {
          if (typeof IntersectionObserver === 'function') {
            visibilityObserver = new IntersectionObserver(function (entries) {
              if (entries.some(function (entry) { return entry.isIntersecting })) autoRefreshTick()
            }, { threshold: 0.01 })
            visibilityObserver.observe(root)
          }
        } catch (err) {}
        ensureLoaded()
        autoRefreshTick()
        renderAll()
        if (overlayMode) {
          window.setTimeout(function () {
            if (disposed) return
            const first = focusableIn(root).filter(function (el) { return el.closest && el.closest('.app') })[0]
            if (first) first.focus()
          }, 50)
        }
        return function dispose() {
          if (disposed) return
          disposed = true
          window.clearTimeout(toastTimer)
          try { unregisterRefreshGuard() } catch (err) {}
          try { if (themeObserver) themeObserver.disconnect() } catch (err) {}
          try { if (overlayObserver) overlayObserver.disconnect() } catch (err) {}
          try { if (visibilityObserver) visibilityObserver.disconnect() } catch (err) {}
          if (overlayFrame) { try { window.cancelAnimationFrame(overlayFrame) } catch (err) {} }
          window.removeEventListener('focus', onWindowFocus)
          document.removeEventListener('visibilitychange', onVisibilityChange)
          window.removeEventListener('resize', scheduleOverlayGeometry)
          window.removeEventListener('scroll', scheduleOverlayGeometry, true)
          try { unsubscribe() } catch (err) {}
          try { root.remove() } catch (err) {}
          try { shadow.innerHTML = '' } catch (err) {}
        }
      }

      return init()
    }

    // ---------------------------------------------------------------------
    // React 薄壳：只负责挂载与宿主槽位
    // ---------------------------------------------------------------------
    function WorklogMount(props) {
      const ref = React.useRef(null)
      const overlay = !!(props && props.overlay)
      React.useEffect(function () {
        const host = ref.current
        if (!host) return undefined
        return createWorklogMount(host, { overlay: overlay })
      }, [overlay])
      return React.createElement('div', {
        ref: ref,
        style: { width: '100%', height: '100%', minHeight: 0 },
      })
    }

    function WorklogPane() {
      return React.createElement(WorklogMount, null)
    }

    function WorklogTabTitle() {
      return React.createElement('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 4 } }, '◷ 工作记录')
    }

    function WorklogOverlay(props) {
      const cardRef = React.useRef(null)
      function hasInnerOverlay() {
        try {
          const host = cardRef.current && cardRef.current.firstElementChild
          const root = host && host.shadowRoot && host.shadowRoot.querySelector('.wl-root')
          return !!(root && root.classList.contains('has-overlay'))
        } catch (err) { return false }
      }
      React.useEffect(function () {
        const onKey = function (event) {
          if (event.key === 'Escape' && !event.defaultPrevented && !hasInnerOverlay()) props.onClose()
        }
        window.addEventListener('keydown', onKey)
        return function () { window.removeEventListener('keydown', onKey) }
      }, [])
      return React.createElement('div', {
        className: 'wl-overlay',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': '工作记录',
        onClick: function (event) {
          if (event.target === event.currentTarget && !hasInnerOverlay()) props.onClose()
        },
        style: {
          position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(10,16,28,.38)',
          display: 'flex', alignItems: 'stretch', justifyContent: 'flex-end',
        },
      }, React.createElement('div', {
        ref: cardRef,
        style: {
          width: 'min(480px, 94vw)', height: '100%', overflow: 'hidden',
          background: 'var(--dsw-alias-bg-base, #f7f8fb)',
          boxShadow: '-18px 0 48px rgba(0,0,0,.24)',
          borderLeft: '1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.24))',
        },
      }, React.createElement(WorklogMount, { overlay: true })))
    }

    function WorklogHeaderButton() {
      const [open, setOpen] = React.useState(false)
      const [hover, setHover] = React.useState(false)
      return React.createElement(
        React.Fragment,
        null,
        React.createElement('button', {
          type: 'button',
          className: 'wl-hbtn',
          title: '工作记录（今天 / 回顾 / 项目）',
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          onClick: function () { setOpen(function (value) { return !value }) },
          onMouseEnter: function () { setHover(true) },
          onMouseLeave: function () { setHover(false) },
          style: {
            font: 'inherit', fontSize: 12, lineHeight: 1, padding: '5px 8px', borderRadius: 7,
            border: '1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.28))',
            background: hover ? 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.14))' : 'transparent',
            color: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
          },
        }, '◷ 记录'),
        open ? React.createElement(WorklogOverlay, { onClose: function () { setOpen(false) } }) : null,
      )
    }

    // ---------------------------------------------------------------------
    // 插件入口：与原版相同的三个入口，不改宿主槽位
    // ---------------------------------------------------------------------
    function apply(ctx) {
      try { const old = document.getElementById('dsh-worklog-style'); if (old) old.remove() } catch (err) {}
      const disposers = []
      const release = function () {
        for (const dispose of disposers.splice(0)) {
          try { dispose() } catch (err) {}
        }
      }
      try { ctx.effect(function () { return release }) } catch (err) {}

      const register = function (fn) {
        try {
          const dispose = fn()
          if (typeof dispose === 'function') disposers.push(dispose)
        } catch (err) {
          console.warn('[dsh-worklog] 槽位注册失败：' + String((err && err.message) || err))
        }
      }

      register(function () {
        return ctx.slots.inject('sidebar.right.pane.tab', function () {
          return ctx.slots.register({ name: 'sidebar.right.pane.tab', key: KEY, inject: function () { return {} } }, WorklogPane)
        })
      })
      register(function () {
        return ctx.slots.inject('sidebar.right.pane.tab.title', function () {
          return ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: KEY, inject: function () { return {} } }, WorklogTabTitle)
        })
      })
      register(function () {
        return ctx.slots.inject('conversation.session.header.utilities', function () {
          return ctx.slots.register({ name: 'conversation.session.header.utilities', id: KEY + ':header', order: 20, registrant: KEY }, WorklogHeaderButton)
        })
      })
      register(function () {
        return ctx.slots.inject('settings.section', function () {
          return ctx.slots.register({ name: 'settings.section', id: KEY, order: 80, label: function () { return '工作记录' }, inject: function () { return {} } }, WorklogPane)
        })
      })
    }

    exports.name = KEY
    exports.inject = ['slots']
    exports.apply = apply
    return module.exports
  },
})
