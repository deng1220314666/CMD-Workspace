# CMD Workspace

[English](README.md) | [简体中文](README.zh-CN.md)

CMD Workspace 是一款 Windows 优先的桌面应用，用于集中管理本地项目及其交互式终端。每个项目可以保留多个正在运行的 PowerShell 或命令提示符会话，切换项目不会终止对应的 PTY 进程。

> 当前版本为 1.0.3，免安装包请解压到项目仓库之外。切换版本前先退出旧版，保留原来的工作区目录。

## 1.0.3 版本说明（`v-1.0.3`）

- 相比 `v-1.0.2`，日常使用无需 PostgreSQL。使用安装版可原位升级 CMD Workspace 0.1.0。请先保存工作并退出旧版。原应用目录下的 workspace-v1 会复制升级，独立 Next 目录不会自动合并。仅在旧数据库中的数据须先导出，详见[本地存储和升级](#本地存储和升级)。
- 在设置页切换中英文、管理通知、清理缓存和查看配置路径。
- 通过终端右侧的圆点回到提问位置。启动多个服务时，可按依赖顺序运行并检查服务是否就绪。

## 功能亮点

- 导入本地项目目录，并通过紧凑、可调整宽度的侧边栏快速切换。
- 为项目添加备注名和用途说明，同时保留真实目录名与路径。
- 为每个项目创建多个独立的 PowerShell 或命令提示符终端。
- 支持终端工作区水平或垂直分屏，并可拖动调整窗格尺寸。
- 支持重命名、排序、启动、重启、切换和关闭终端配置。
- 切换项目、标签或窗格时，保持实时 PTY 和稳定的运行时 ID 不变。
- 支持搜索终端输出、复制选区、粘贴文本和清屏。
- 明确显示 `starting`、`running`、`exited` 和 `failed` 进程状态。
- 关闭或重启仍有活动进程的终端前要求确认。
- 使用本地文件持久化项目、终端配置、应用选择状态和运行摘要。
- 应用重启后恢复配置，但不会把历史 PID 当作仍在运行的进程。

## 技术栈

- Electron、React、TypeScript 和 Vite
- xterm.js、node-pty 和 Windows ConPTY
- JSON、JSONL 和 Zod
- Vitest、ESLint 和 Prettier
- pnpm

## 架构

```text
React Renderer
  |-- 项目导航和终端布局
  |-- 稳定的 xterm.js 视图注册表
  |-- 仅存在于 Renderer 的选择和分屏状态
  |
  +-- 窄接口、强类型的 contextBridge API
        |
Electron 主进程
  |-- 经过校验的 IPC handlers
  |-- TerminalManager
  |     +-- node-pty / Windows ConPTY
  |     +-- 有界内存输出缓冲区
  |
  +-- PersistenceRepository
        +-- JSON / JSONL
```

应用保持以下安全和生命周期边界：

- Renderer 不生成进程、不直接写入工作区文件，也不获取原始 Node.js 权限。
- 保持 `contextIsolation` 开启、`nodeIntegration` 关闭。
- IPC 输入在使用前必须经过运行时校验。
- Shell 选择使用受限标识符，并映射到固定的可执行文件和参数数组。
- 实时终端输出保存在主进程的有界内存中。
- PTY 实例归主进程所有，并由稳定的运行时 ID 标识。
- 项目和标签切换只会挂载、隐藏终端视图，不会停止 PTY。

## 系统要求

- Windows 10 或 Windows 11，x64
- Node.js 22 LTS 或更高版本
- pnpm 10；仓库声明版本为 `pnpm@10.15.0`
- 开发和打包需要 .NET Framework 4.x 的 C# 编译器

`node-pty` 通常会使用预编译原生模块。如果本机需要从源码编译，请安装以下 Visual Studio Build Tools 组件：

- Desktop development with C++
- 对应的 MSVC 工具集和 Windows SDK
- 与工具集及架构匹配的 Spectre-mitigated libraries

## 快速开始

### 1. 安装依赖

```powershell
corepack enable
pnpm install --frozen-lockfile
```

### 2. 启动桌面应用

```powershell
pnpm dev
```

## 使用工作区

1. 点击 **Import project**，选择一个本地项目目录。
2. 使用项目操作按钮添加备注名或用途说明。
3. 点击 **+**，使用当前默认 Shell 创建终端。
4. 点击 **+** 旁边的箭头，明确选择 PowerShell 或命令提示符。
5. 使用分屏按钮或快捷键创建水平、垂直终端窗格。
6. 双击终端标签，或按 `F2`，可以重命名终端。
7. 可以自由切换项目和标签；后台 PTY 会继续运行，缓冲输出仍然保留。
8. 应用重启后，恢复的终端配置处于空闲状态；点击 **Start** 才会创建新的 PTY 和 PID。

## 对话节点

每个终端右侧的抽屉默认展开，点击终端工具栏中「重启」左侧的按钮可收起或展开。悬停在小圆点上可预览提问，点击圆点跳转并高亮起始行。点击底部箭头回到最新输出。每个终端独立保留最近 120 个节点，普通命令也会生成节点。摘要取自终端显示的文字，最多 200 个字符，仅保存在内存中。清屏或重启终端会清空节点。滚动缓冲区淘汰的内容无法恢复，全屏工具重绘后可能只能看到摘要。

## 终端通知

在交互式终端内照常使用原命令和参数。在「设置 → 通知」里测试通知、控制应用内提醒、后台 Windows 通知和提示音，也可选择仅提醒其他项目。静默时间默认 10 秒，可设为 3 至 120 秒。

默认仅在收到显式完成事件或识别到明确的回复完成提示时提醒。忽略未知终端消息。确认、输入请求和报错提醒以及输出暂停提醒可分别开启，开启后普通命令也可能触发。未发送可识别完成信号的工具可能漏报。通知仅显示项目和终端名，系统可能屏蔽横幅。也可选用 `cw-codex` 和 `cw-claude`，用于显式完成事件。

## 语言与启动任务

点击窗口右上角、最小化按钮左侧的齿轮，进入「设置」选择简体中文或 English。按 Esc 或点击「返回工作区」退出设置。首次运行跟随系统语言，之后记住手动选择。切换语言不重启终端。

1. 新建终端，点击右上角的「启动任务」。每个终端配置可以关联一条命令，任务进程与交互式 Shell 独立。
2. 填写可执行文件名或完整路径，例如 node.exe。参数每行一个，例如第一行 server.js，第二行 --port，第三行 3000。不要输入整段 Shell 命令或密钥，参数明文保存在工作区中。工作目录留空时使用项目根目录。
3. 长驻服务选择进程启动、延时、本机 TCP 或 HTTP 就绪，构建等一次性任务选择成功退出。HTTP 检查使用 127.0.0.1 和 2xx 响应，不跟随重定向。
4. 勾选依赖，设置等待超时和重启策略，最多重试五次。保存后运行所选及依赖，或运行全部。确认后才启动，独立分支并行运行。就绪后退出不会自动停止已启动的下游任务。
5. 在任务面板查看最近输出、状态和尝试次数。关闭面板或切换项目会保留任务。在面板中停止单项或全部任务，终止前会要求确认。

## 缓存和文件位置

进入右上角的设置页，确认后可以清理当前应用的 HTTP 与代码缓存。显示的大小仅统计 HTTP 缓存。清理不会重置工作区、分屏布局、凭证和运行历史。文件位置区域列出当前版本的实际安装或解压目录、启动程序、配置和当前项目目录，可复制路径或在资源管理器中查看。尚未生成的文件会标为不可用。

## 键盘快捷键

| 快捷键                                     | 功能                           |
| ------------------------------------------ | ------------------------------ |
| `Ctrl+Shift+N`                             | 创建终端                       |
| `Ctrl+Shift+H`                             | 水平分屏                       |
| `Ctrl+Shift+J`                             | 垂直分屏                       |
| `Ctrl+PageUp` / `Ctrl+PageDown`            | 选择上一个或下一个终端标签     |
| `F2`                                       | 重命名当前终端                 |
| `Ctrl+Shift+W`                             | 关闭当前终端                   |
| `Ctrl+F`                                   | 搜索终端输出                   |
| `Ctrl+Shift+C` 或 `Ctrl+Insert`            | 复制选中的终端文本             |
| `Ctrl+V`、`Ctrl+Shift+V` 或 `Shift+Insert` | 将外部剪贴板文本粘贴到当前终端 |
| `Ctrl+Shift+K`                             | 清空终端视口                   |

终端存在文本选区时，`Ctrl+C` 会复制选区；没有选区时，普通 `Ctrl+C` 会发送给正在运行的 PTY，使交互式命令仍能收到中断信号。
右键复制后会取消选区，再次右键即可粘贴。未开启括号粘贴模式时，鼠标粘贴单条命令会去掉末尾换行，多行内容会先要求确认。键盘快捷键保持原有行为。

## 本地存储和升级

应用无需数据库。启动时，如果缺少 `workspace-v2` 且已有 `workspace-v1`，应用会复制并升级工作区，保留原目录。实际路径请查看「设置 → 文件位置」。新旧版本之后的变更各自独立。主进程原子更新 workspace.json，保留最近五份备份。projects 存放按内容哈希标识的项目配置，session.json 单独记录选择，active-runs.json 记录未结束的运行。history 按终端和月份存放 JSONL 摘要。分屏布局仍在渲染端本地保存，凭证仍使用系统加密。

在项目列表搜索名称、目录、备注或分组。按 Enter 选中第一项。点击项目旁的「…」编辑、置顶或移除项目。多终端项目可从「批量操作」启动空闲终端、停止或重启运行中的终端。单个终端使用工具栏和标签页操作。AI 设置在右上角的齿轮页中。

**从旧版本迁移**

1. 退出旧版应用。已有 `.local-migration/workspace-import.json` 快照时直接进入下一步。否则在开发环境用环境变量或项目根目录的 `.env` 指定旧库 `DATABASE_URL`，运行 `pnpm migrate:local`。该命令只读旧库，拒绝覆盖已有快照。如需重新导出，先安全移走之前的快照。
2. 在仓库运行 `pnpm dev`，首次启动选择 **Import**。使用安装版时，先把整个 `.local-migration` 文件夹放到应用的 userData 目录。仅在 workspace-v1 和 workspace-v2 都不存在时提供导入。选择 **Start empty** 会创建空工作区。已存在的本地数据不会合并或被覆盖。
3. 核对项目和终端后，妥善保管或清理导出文件。文件可能含有本机路径、命令和运行摘要，请勿提交或分享。运行中的进程不会迁移。

## 常用命令

| 命令                     | 用途                                            |
| ------------------------ | ----------------------------------------------- |
| `pnpm dev`               | 启动 Vite、Electron TypeScript watch 和桌面应用 |
| `pnpm build`             | 检查 Electron 类型并生成生产 Renderer 资源      |
| `pnpm package`           | 生成 Windows 解压版应用                         |
| `pnpm package:installer` | 生成可安装的 Windows NSIS 安装包                |
| `pnpm test`              | 运行 Vitest 单元测试                            |
| `pnpm lint`              | 运行 ESLint                                     |
| `pnpm typecheck`         | 检查 Renderer、主进程和 Preload 类型            |
| `pnpm format:check`      | 检查 Prettier 格式                              |

建议的里程碑验证命令：

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
```

## Windows 打包

`pnpm build` 和以下打包命令会清空 `dist` 和 `release/windows`。请先将需要保留的构建产物移到其他目录。

生成用于本地测试的 Windows 解压版：

```powershell
pnpm package
```

解压版应用位于：

```text
release/windows/CMD-Workspace-portable/CMD Workspace.exe
```

请复制或压缩整个 `CMD-Workspace-portable` 文件夹。双击外层启动器，保留旁边的 `runtime` 目录。构建启动器使用 Windows 自带的 .NET Framework 4.x 编译器。

若程序启动早期出现 `0x80000003`，启动器会询问是否仅本次使用兼容模式。建议先保存工作并重启 Windows。兼容模式关闭 Chromium 进程沙箱，安全性降低，仅适用于可信的本地环境。下次启动仍优先使用正常模式。

生成可以直接发送给其他 Windows 用户的安装包：

```powershell
pnpm package:installer
```

NSIS 安装包将生成到类似以下路径：

```text
release/windows/CMD Workspace Setup 1.0.3.exe
```

目前尚未配置代码签名，接收方运行安装包时，Windows SmartScreen 可能提示“未知发布者”。只有在确认安装包来源可信时，才应选择 **更多信息 → 仍要运行**。正式公开分发前建议购买并配置可信的代码签名证书。

## 项目结构

```text
src/
|-- main/       Electron 主进程、IPC、PTY 管理和运行记录
|-- preload/    受限且强类型的 contextBridge API
|-- renderer/   React 工作区、布局和 xterm.js 视图
|-- storage/    JSON / JSONL
+-- shared/     跨进程共享的数据契约与校验
drizzle/        Legacy SQL (archive)
tests/          Vitest
```

## 故障排查

### `MSB8040: 需要 Spectre-mitigated libraries`

打开 Visual Studio Installer，为当前 MSVC 工具集和 x64 架构安装 Spectre-mitigated libraries，然后重新执行 `pnpm install`。

### Local workspace unavailable

退出应用，备份整个 `workspace-v2` 目录，检查文件权限和磁盘空间。主配置损坏时会尝试恢复最近的有效备份并保留损坏文件。遇到更高版本的配置请使用兼容版本打开。

### `Recreating node_modules` 长时间没有变化

首次安装和 `node-pty` 原生模块配置可能需要一些时间。确认没有其他 `pnpm dev` 或 Electron 进程锁定 `node_modules`，然后重试安装。

### 切换项目会停止终端吗？

不会。项目选择只是 Renderer 状态。切换项目不会调用 stop、kill、restart 或 close，也不会替换正在运行的 PTY。

## 路线图

- [x] M0：Electron、React 和 TypeScript 工程基础
- [x] M1：交互式 Windows ConPTY 终端
- [x] M2：项目导航和多终端管理
- [x] M3：本地文件持久化和运行摘要
- [x] UI 第一阶段：紧凑项目侧边栏、终端标签和主布局
- [x] UI 第二阶段：终端分屏、Shell 选择、工具和快捷键
- [x] M4：任务编排、依赖、readiness 检查和重试策略
- [ ] M5：代码签名、日志和生产恢复流程

详细里程碑和验收检查见 [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md)。

## 参与贡献

开始修改前请阅读 [`AGENTS.md`](AGENTS.md)，尤其需要遵守以下约束：

1. 不要从 Renderer 生成进程或连接数据库。
2. 不要把高频 PTY 输出写入配置文件。
3. 所有新增 IPC 都必须具有明确类型和运行时校验。
4. 保持迁移为增量、可审查，并保护已有用户数据。
5. 提交前运行与改动范围对应的检查和 smoke tests。

## License

仓库目前尚未包含开源许可证。在添加合适的 `LICENSE` 文件前，默认版权限制仍然适用。
