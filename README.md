# dsh-worklog — DSH 工作记录

把每天做过的事记下来，再用月历回看。现在的主视角是 **工作日志**，不再默认打开一张「未完成」清单。

- 服务端：Cordis 插件 + 宿主 `webServer` 路由 + 4 个 Agent 工具
- 浏览器端：`window.__ModuleLoader__` 客户端插件，React 薄壳 + 原生 DOM，无构建步骤
- 数据：仍然只存在本机的一个 JSON 文件，不联网、不需要账号
- **升级兼容 v0.3 的数据**：`tasks.json` 的字段、任务 id、日期含义全部保留，不需要迁移

## 市场收录

> 本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
>
> This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

- 分类：Workflow & Automation
- 兼容：DeepSeek Harness 0.3.x（开发环境 `0.3.0-rc.4`）
- 许可证：MIT
- NPM 包：`@eastchilde/dsh-worklog`
- 当前安装方式：NPM

  ```powershell
  dsh plugin --profile web add @eastchilde/dsh-worklog
  ```

- 权限与外部服务：数据只写本机 `tasks.json`；不联网、不收集遥测、不需要账号；Agent 工具按对话指令读写本机数据。
- 本项目是社区插件，非 DeepSeek 官方项目。

> 以下截图中的项目、任务、日期和数量均为**虚构示例数据**，不对应任何真实记录。

![今天](docs/today.png)

## v0.4 的新界面

### 今天（默认）

- **快速记录**：标题必填；默认「已做」，也可以切「待办」
  - 记住上次使用的项目，也可以选择「＋ 新建项目…」
  - 「详情」可顺手填写优先级和备注；优先级与备注紧凑并排
  - Enter 或「记下」保存；保存期间按钮禁用；完成后输入框保持焦点，可以连续录入
  - 保存失败保留输入；刚记下的内容可撤销
- **要推进的**：今天及更早仍未完成的任务，按「进行中 → 已阻塞 → 待开始」分组排序；延期会标出天数
- **今天完成**：按完成时间倒序，不使用删除线；刚完成的历史任务也会出现在这里
- **接下来**：未来待办；宽屏在右栏，窄容器在列表下方
- **本周节奏**：本周完成数、每天完成柱状图、记录天数、连续记录天数

### 回顾

- 月历：每格显示状态圆点和当天总条数，支持上下月、今天、点击日期查看当天
- 月度小结：本月完成、记录天数、涉及项目
- 选中日期后可查看当天任务；「补记到这一天」会切回快速记录并预填日期
- **生成周报**：本周 / 上周 / 本月；按项目汇总已完成事项；可复制 Markdown

![回顾](docs/review.png)

### 项目

- 项目卡片：进度条、完成百分比、待推进数量、最近活动
- 进入项目详情：未完成与已完成分组，或从项目直接「记一条」
- **管理项目**：改名（改成已有名称即合并）、删除（任务退回未归类，不删任务）

![项目](docs/projects.png)

### 全局

- **搜索与筛选**：标题 / 备注 / 项目关键词，叠加状态、项目、优先级、日期范围
  - 搜索结果超过 30 条可继续「显示更多」
  - 从搜索结果打开详情后关闭，会回到原来的搜索词、筛选条件和结果
- **任务详情**：宽容器右侧抽屉，窄容器底部抽屉；可改状态、归属日期、项目（可输入新项目）、优先级、备注
  - 关闭有未保存修改的详情会先确认
  - 保存、改状态、删除都可撤销；删除延迟 7 秒提交，撤销时不会发删除请求
- **多入口同步**：侧栏、会话头部抽屉、设置页共享同一份 store。在一个入口改完，其他已打开的入口立即更新
- **自动刷新 / 跨日**：每 10 秒轻量检查一次；窗口重新聚焦、返回面板或切换视图时立即刷新。Agent 工具等其他入口写入的任务会自动出现；跨过零点时日期与快速记录日期会切到新的「今天」。弹层打开、正在输入或保存中时不会强制刷新
- **响应式**：容器查询控制宽版 / 侧栏排版；弹层、遮罩、toast 限制在插件自己的区域内
- **主题**：使用宿主 `--dsw-*` 主题 token；浅色 / 深色自动跟随
- **键盘**：Esc 关闭当前弹层；Tab 在弹层内循环；`/` 或 `Ctrl/⌘ + K` 在入口聚焦时打开搜索；Enter 提交快速记录

## 安装 / 更新

### 从 NPM 安装（推荐）

```powershell
dsh plugin --profile web add @eastchilde/dsh-worklog
```

桌面端把 `web` 换成 `desktop` 即可。

### 从 GitHub 源码安装

```powershell
dsh plugin --profile web add github:EastChilde/dsh-worklog
```

### 从 Gitee 安装

```powershell
git clone https://gitee.com/EastChilde/dsh-worklog.git "$env:USERPROFILE\dsh-worklog"
dsh plugin --profile web add "link:$env:USERPROFILE/dsh-worklog"
```

### 本地开发时安装

```powershell
dsh plugin --profile web add "link:D:/path/to/dsh-worklog"
```

装完重启 DSH。更新客户端后刷新页面即可；`lib/core.js` 改动可调用 `POST /dsh-worklog/reload` 热重载（新版客户端读到旧版 core 时会自动调用一次）。

卸载：`dsh plugin --profile web remove @eastchilde/dsh-worklog`。卸载不会删除数据文件。

## 在对话里用

装了 4 个 Agent 工具后，不用打开面板也能记。它们和面板共用 `lib/core.js` 的同一份数据：

| 工具 | 什么时候用 |
| --- | --- |
| `worklog_add` | 记一条新任务；默认今天、待开始（界面快速记录的默认值是「已做」） |
| `worklog_update` | 改状态 / 挪日期 / 改标题、项目、优先级、备注 |
| `worklog_list` | 按日期区间 / 项目 / 状态 / 优先级 / 关键词查询 |
| `worklog_projects` | 看各项目的任务数与完成情况 |

## 入口

| 入口 | 位置 |
| --- | --- |
| 会话头部「◷ 记录」 | 打开右侧抽屉 |
| 右侧栏「◷ 工作记录」标签 | 侧栏工作台 |
| 设置 → 工作记录 | 整页工作台 |

## 数据在哪

```text
%USERPROFILE%\.dsh\dsh-worklog\tasks.json
```

如果设置了 `DSH_HOME`，路径是 `$DSH_HOME\dsh-worklog\tasks.json`。切到项目页，底部会显示实际路径。

- 备份：复制这个 JSON 文件即可。
- 写入是临时文件 + 原子改名。
- `version` 仍为 1；v0.3 保存的任务无需迁移。
- **日期口径**：`date` 仍是归属日期；「今天完成」「本周节奏」「本月完成」及周报按完成时间 `doneAt` 的本地日期计算（缺失时回退 `date`）；月历和当天列表按归属日期 `date` 归组。所有时间戳按浏览器本地时区显示。

数据结构：

```json
{
  "version": 1,
  "tasks": [
    {
      "id": "t_lq3k9x1a",
      "date": "2026-10-20",
      "title": "跟完供应商合同",
      "status": "done",
      "priority": "normal",
      "note": "",
      "project": "供应链改造",
      "createdAt": "2026-10-20T02:15:00.000Z",
      "updatedAt": "2026-10-20T08:40:00.000Z",
      "doneAt": "2026-10-20T08:40:00.000Z"
    }
  ]
}
```

## 开发 / 验证

```powershell
node scripts/smoke.mjs
```

冒烟测试使用临时 `DSH_HOME` 和临时 HTTP 服务，覆盖服务端路由、数据结构、Agent 工具，以及客户端模块加载和槽位注册。`lib/core.js` 的撤销快照会还原原 `doneAt`；`/state` 带 `apiVersion: 2`。

## 从 v0.3 升级

- 界面升级为 **今天 / 回顾 / 项目** + 搜索；原来的「未完成 / 全部」不再是顶层视图，未完成项归入「要推进的」，历史记录归入回顾和项目。
- 数据文件不变；`tasks.json` 的字段、id、版本全部保留。
- `lib/core.js` 新增两项向后兼容能力：撤销时接受快照中的 `doneAt`，`/state` 返回 `apiVersion: 2`。
- 多入口共享 store；弹层使用 shadow root 隔离样式，主题跟随宿主。

## License

MIT
