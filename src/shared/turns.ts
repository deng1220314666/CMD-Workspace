export const titles = {
  complete: ['AI response complete', 'AI 回复已完成'],
  confirm: ['Confirmation needed', '等待确认'],
  input: ['Waiting for input', '等待输入'],
  error: ['Terminal error detected', '检测到终端报错'],
  paused: ['Output paused', '输出已暂停'],
  attention: ['Terminal needs attention', '终端需要关注'],
  test: ['Test notification', '测试通知'],
}
export type TurnKind = keyof typeof titles
export const defaults = {
  enabled: true,
  desktop: true,
  inApp: true,
  sound: true,
  backgroundOnly: false,
  statusAlerts: false,
  pauseAlerts: false,
  seconds: 10,
}
export type TurnOptions = typeof defaults
export type TurnSettings = TurnOptions & {
  locale: 'zh' | 'en'
  projectId: string | null
}
export type TurnEvent = {
  id: string
  kind: TurnKind
  action: 'show' | 'open' | 'clear'
}
