import { stripVTControlCharacters } from 'node:util'
import { defaults, type TurnOptions, type TurnKind } from '../shared/turns'

function classify(text: string): TurnKind | undefined {
  const line =
    text
      .trim()
      .split(/[\r\n]/)
      .at(-1)
      ?.trim() ?? ''
  if (
    /(?:\[[yn]\/[yn]\]|\([yn]\/[yn]\)|do you want to (?:allow|proceed|continue)|would you like to (?:run|allow|proceed)|approval required|permission required|需要批准|是否允许|是否继续|请确认)/i.test(
      line,
    )
  )
    return 'confirm'
  if (
    /^(?:[✗×❌!]\s*)?(?:(?:fatal |api |request |connection )?error[:： ]|failed to |请求失败|错误[:：]|执行失败|连接失败)/i.test(
      line,
    )
  )
    return 'error'
  if (
    /^(?:(?:agent turn|(?:AI )?response) (?:completed?|finished)|(?:AI *)?回复已完成)[.!。！]?$/i.test(
      line,
    )
  )
    return 'complete'
  if (
    /^(?:waiting for (?:user )?input|enter (?:your )?(?:prompt|message|query)|press enter to continue|等待(?:用户)?输入|请输入(?:消息|问题)|按回车继续)[. …:：。]*$/i.test(
      line,
    )
  )
    return 'input'
}
const esc = String.fromCharCode(27)
const bell = String.fromCharCode(7)
const oscEnd = esc + '\\'
const oscTerminator = new RegExp(bell + '|' + esc + '\\\\')
const shellPrompt = /(?:^|[\r\n])(?:PS )?[a-z]:\\[^\r\n>]*>\s*$/i

// Only the current tail is inspected. Never forward terminal content to the UI as alert text.
export class TurnDetector {
  private timer?: ReturnType<typeof setTimeout>
  private tail = ''
  private fragment = ''
  private armed = false
  private size = 0
  private started = 0
  private last?: TurnKind
  private version = 0
  get revision() {
    return this.version
  }
  constructor(
    private emit: (kind: TurnKind) => void,
    private seconds: number,
    private options: Pick<
      TurnOptions,
      'statusAlerts' | 'pauseAlerts'
    > = defaults,
  ) {}
  reset() {
    this.version++
    clearTimeout(this.timer)
    this.tail = this.fragment = ''
    this.size = 0
    this.last = undefined
    this.armed = false
  }
  input(value: string) {
    if (value.includes('\x03') || value.includes('\x04')) {
      this.reset()
      return
    }
    if (/[\r\n]/.test(value)) {
      this.reset()
      this.armed = true
      this.started = Date.now()
    } else if (!value.startsWith(esc) && value.trim()) {
      this.reset()
    }
  }
  signal(kind: TurnKind = 'complete') {
    clearTimeout(this.timer)
    this.armed = kind === 'paused'
    this.tail = this.fragment = ''
    if (this.last === kind) return
    this.version++
    this.last = kind
    this.emit(kind)
  }
  private extract(raw: string) {
    let data = this.fragment + raw
    this.fragment = ''
    let plain = ''
    let signal: TurnKind | undefined
    while (data.length) {
      const index = data.indexOf(esc + ']')
      if (index < 0) {
        if (data.endsWith(esc)) {
          this.fragment = esc
          data = data.slice(0, -1)
        }
        plain += data
        break
      }
      plain += data.slice(0, index)
      data = data.slice(index)
      const end = data.search(oscTerminator)
      if (end < 0) {
        this.fragment = data.slice(0, 2048)
        break
      }
      const payload = data.slice(2, Math.min(end, 2050))
      data = data.slice(end + (data[end] === bell ? 1 : oscEnd.length))
      if (/^(?:9;(?!\d+;)|777;notify;)/.test(payload)) {
        const message = payload.replace(/^(?:9;|777;notify;)/, '')
        const kind = classify(message.split(';', 1)[0])
        if (
          kind === 'complete' ||
          (kind && this.options.statusAlerts && signal !== 'complete')
        )
          signal = kind
      }
    }
    return { plain, signal }
  }
  output(raw: string) {
    if (
      !this.armed &&
      !this.fragment &&
      !raw.includes(esc + ']') &&
      !raw.endsWith(esc)
    )
      return
    const { plain, signal } = this.extract(raw)
    if (signal) {
      this.signal(signal)
      return
    }
    if (!this.armed) return
    const text = stripVTControlCharacters(plain.slice(-8192))
    if (!text) return
    const next = (this.tail + text).slice(-1024)
    if (shellPrompt.test(next)) {
      this.reset()
      return
    }
    this.tail = next
    const count = text.trim().length
    if (!count) return
    this.size += count
    clearTimeout(this.timer)
    const kind = classify(next)
    if (kind === 'complete' || (kind && this.options.statusAlerts)) {
      this.timer = setTimeout(() => this.signal(kind), 800)
    } else if (
      this.options.pauseAlerts &&
      !kind &&
      (this.size >= 160 ||
        (this.size >= 4 && Date.now() - this.started >= 1000))
    ) {
      if (this.last !== 'paused')
        this.timer = setTimeout(
          () => this.signal('paused'),
          this.seconds * 1000,
        )
    }
  }
}
