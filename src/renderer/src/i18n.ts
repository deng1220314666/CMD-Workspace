const labels: Record<string, string> = {
  'Paste multiple lines? This may run several commands immediately.':
    '粘贴多行文本可能立即执行多条命令，确定继续吗？',
  'Collapse conversation history': '收起对话节点',
  'Expand conversation history': '展开对话节点',
  'Conversation history': '对话节点',
  'Go to message': '跳转到提问',
  'Back to latest output': '回到最新输出',
  'Original line no longer visible': '原始行已被刷新，以下是提交时的摘要',
  Notifications: '通知',
  'Detect terminal activity': '自动检测终端状态',
  'By default, only clear signs of a completed reply trigger alerts. Some tools do not report completion.':
    '默认仅在识别到明确的回复完成信号时提醒。部分工具不会发送完成信号。',
  'In-app alerts': '应用内提醒',
  'Windows notifications in the background': '窗口在后台时发送 Windows 通知',
  'Play a sound': '播放提示音',
  'Other projects only': '仅提醒其他项目',
  'Confirmation, input and error prompts': '确认、输入请求和报错提醒',
  'Output pauses (any program)': '输出暂停提醒（所有程序）',
  'Pause after (seconds)': '静默时间（秒）',
  'Test notification': '测试通知',
  'Could not configure notifications.': '通知配置失败，请重启应用后重试。',
  Settings: '设置',
  'Back to workspace': '返回工作区',
  'Display language': '界面语言',
  'Changes are saved automatically.': '更改会自动保存。',
  Language: '语言',
  'Choose the language for menus, buttons and dialogs.':
    '选择菜单、按钮和对话框使用的语言。',
  'Could not save language.': '语言设置保存失败。',
  Dismiss: '关闭',
  'LOADING WORKSPACE': '正在加载工作区',
  'Reading local workspace…': '正在读取本地工作区…',
  'Local workspace unavailable': '本地工作区不可用',
  'Check the workspace files and restart CMD Workspace Next.':
    '请检查工作区文件并重启 CMD Workspace Next。',
  'NO PROJECT ATTACHED': '尚未选择项目',
  'Bring a local project into focus.': '导入本地项目',
  'Projects and terminal profiles persist across app restarts. Live processes do not.':
    '项目和终端配置会自动保存，退出应用后进程会停止。',
  'Import project': '导入项目',
  'LOCAL PROJECT': '本地项目',
  'AI Settings': 'AI 设置',
  Process: '进程',
  Status: '状态',
  'Open idle shells without running saved commands':
    '只打开空闲终端，不执行保存的命令',
  'Start idle (': '启动空闲 (',
  'live (': '运行中 (',
  'live terminals?': '个运行中的终端？',
  'Saved profiles will stay. Force termination ends process trees and may lose unsaved work.':
    '保留终端配置。强制终止会结束整个进程树，未保存的工作可能丢失。',
  Cancel: '取消',
  Stop: '停止',
  'Stop gracefully': '正常停止',
  Force: '强制',
  'PROCESS CONFIRMATION': '进程操作确认',
  'is still running.': '仍在运行。',
  'Closing also removes its saved profile.':
    '关闭会同时移除终端配置和关联任务。',
  'Restarting creates a new run record and PID.':
    '重启将创建新的运行记录和进程 ID。',
  'Stop &amp; keep': '停止并保留配置',
  'Force close': '强制关闭',
  'Restart terminal': '重启终端',
  'REMOVE FROM WORKSPACE': '从工作区移除',
  Remove: '移除',
  'This removes the project and its saved terminal configuration from CMD Workspace Next. It will not delete or modify any folder or file on disk.':
    '将从工作区移除项目及终端配置，磁盘上的项目文件不受影响。',
  'terminal process(es) are running and must be stopped before removal.':
    '个终端仍在运行，移除前需先停止。',
  'Stop gracefully and remove': '正常停止并移除',
  'Force stop and remove': '强制停止并移除',
  'Remove from workspace': '从工作区移除',
  'PROJECT NOTES': '项目设置',
  'Project details': '项目详情',
  Group: '分组',
  'Optional group': '可选分组',
  'Pin to top': '置顶',
  'Remark name': '备注名称',
  'e.g. Payment API': '例如：支付接口',
  'What is this project for?': '项目用途',
  'A short description shown in the project list': '在项目列表中显示简短说明',
  'Save notes': '保存',
  'Interactive terminal': '交互式终端',
  'Copy selected text (Ctrl+Shift+C)': '复制选中文本 (Ctrl+Shift+C)',
  'Select terminal text to copy': '请选择终端文本以复制',
  Copied: '已复制',
  Copy: '复制',
  SETTINGS: '设置',
  'AI Providers': 'AI 服务商',
  Close: '关闭',
  'AI providers': 'AI 服务商',
  '+ New provider': '+ 新增服务商',
  Name: '名称',
  Provider: '服务商',
  'OpenAI Compatible': '兼容 OpenAI',
  'Base URL': '接口地址',
  Model: '模型',
  'Model identifier': '模型标识',
  'API key': 'API 密钥',
  '(configured)': '（已配置）',
  'Leave blank to keep current key': '留空保留原密钥',
  'Enter API key': '输入 API 密钥',
  'Timeout (seconds)': '超时（秒）',
  'Requests go to': '请求发送至',
  'Delete key': '删除密钥',
  'Test Connection': '测试连接',
  'Delete provider': '删除服务商',
  'Working…': '处理中…',
  'Save provider': '保存服务商',
  'Local terminals': '本地终端',
  'Find project or path': '搜索项目或路径',
  'Search projects': '搜索项目',
  'Running only': '仅运行中',
  'Sort projects': '项目排序',
  Added: '导入顺序',
  'Imported projects': '已导入项目',
  'No local projects yet': '尚未导入项目',
  'No matches · Clear filters': '无匹配项 · 清除筛选',
  '★ Pinned · ': '★ 置顶 · ',
  Projects: '项目',
  'Terminal pane': '终端窗格',
  'Invalid task directory': '工作目录无效',
  'Invalid project directory': '项目目录无效',
  'Could not start program': '无法启动程序',
  'Save tasks before running': '请先保存任务',
  'Task run changed': '任务运行状态已改变',
  'Terminal PID changed; review the current process before trying again':
    '进程已改变，请检查后重试',
  'Terminal did not stop gracefully; confirm force close to terminate its process tree':
    '终端未能正常停止，可确认后强制结束进程树',
  'Edit project info': '编辑项目',
  'Windows / ConPTY / Local files': 'Windows / ConPTY / 本地文件',
  'Close terminal': '关闭终端',
  'Process not running': '进程未运行',
  Start: '启动',
  'Terminal name': '终端名称',
  'Move terminal left': '终端左移',
  'Move terminal right': '终端右移',
  'New terminal': '新建终端',
  'Choose shell for new terminal': '选择新终端类型',
  'Choose PowerShell or Command Prompt': '选择 PowerShell 或命令提示符',
  'No terminal selected': '未选择终端',
  'Find in terminal': '在终端中查找',
  Find: '查找',
  'No results': '无结果',
  'Previous match': '上一个匹配项',
  'Next match': '下一个匹配项',
  'Close terminal search': '关闭终端搜索',
  'Close search': '关闭搜索',
  'Find (Ctrl+F)': '查找 (Ctrl+F)',
  'Copy terminal selection': '复制所选文本',
  'Copy selection (Ctrl+Shift+C)': '复制所选文本 (Ctrl+Shift+C)',
  'Paste into terminal': '粘贴到终端',
  'Paste (Ctrl+V)': '粘贴 (Ctrl+V)',
  'Clear terminal': '清屏',
  'Clear terminal (Ctrl+Shift+K)': '清屏 (Ctrl+Shift+K)',
  'Rename terminal': '重命名终端',
  'Rename terminal (F2)': '重命名终端 (F2)',
  'Split terminal horizontally': '水平分屏',
  'Split horizontally (Ctrl+Shift+H)': '水平分屏 (Ctrl+Shift+H)',
  'Split terminal vertically': '垂直分屏',
  'Split vertically (Ctrl+Shift+J)': '垂直分屏 (Ctrl+Shift+J)',
  Restart: '重启',
  'No terminal in this project': '当前项目暂无终端',
  'Create a terminal profile in': '新建终端配置于',
  'CTRL+F FIND · CTRL+SHIFT+C/V COPY/PASTE':
    'CTRL+F 查找 · CTRL+SHIFT+C/V 复制/粘贴',
  'CTRL+SHIFT+H/J SPLIT · CTRL+PGUP/PGDN SWITCH':
    'CTRL+SHIFT+H/J 分屏 · CTRL+PGUP/PGDN 切换',
  'Resize project sidebar': '调整项目栏宽度',
  Starting: '启动中',
  Running: '运行中',
  Stopping: '停止中',
  Exited: '已退出',
  Failed: '失败',
  Idle: '空闲',
  pending: '等待依赖',
  starting: '启动中',
  ready: '已就绪',
  retrying: '重试中',
  waiting: '等待就绪',
  succeeded: '已成功',
  failed: '失败',
  blocked: '已阻止',
  stopped: '已停止',
  stopping: '停止中',
  'Dependency failed or timed out': '依赖失败或等待超时',
  'Readiness timed out': '等待就绪超时',
  'Exited before readiness': '就绪前已退出',
  'Task dependencies contain a cycle': '任务存在循环依赖',
  'Stop project tasks first': '请先停止项目任务',
  'Remove task dependencies first': '请先解除相关任务依赖',
  'Invalid task settings': '任务配置无效，请检查参数和数值范围',
  'Executable not found. Use a full executable path.':
    '找不到可执行文件，请填写完整路径。',
  'Run a program directly instead of a shell':
    '请直接运行程序，不要使用命令解释器',
  'Use a program name or absolute path': '请填写程序名或绝对路径',
}
export type Language = 'zh' | 'en'
const key = 'workspace.language'
export function language(): Language {
  return current
}
const saved = localStorage.getItem(key)
let current: Language = initial()
function initial(): Language {
  return saved === 'en' || saved === 'zh'
    ? saved
    : navigator.language.startsWith('zh')
      ? 'zh'
      : 'en'
}
export function setLanguage(value: Language) {
  localStorage.setItem(key, value)
  current = value
  document.documentElement.lang = value === 'zh' ? 'zh-CN' : 'en'
}
export function tr(text: string) {
  return language() === 'zh'
    ? (labels[text] ?? text)
    : text.replace('&amp;', '&')
}
export function message(error: unknown) {
  const value = String(error).split('Error: ').pop() ?? ''
  return tr(value)
}
document.documentElement.lang = language() === 'zh' ? 'zh-CN' : 'en'
