import { isTerminalReply } from './terminal-replies'
import { ConversationIndex, type ConversationPoint } from './conversation-index'
import { ConversationRail } from './components/ConversationRail'
import { MouseClipboardGesture, mousePasteText } from './terminal-clipboard'
import { tr } from './i18n'
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { FitAddon } from '@xterm/addon-fit'
import { SearchAddon } from '@xterm/addon-search'
import { Terminal } from '@xterm/xterm'
import {
  terminalShortcutAction,
  type TerminalShortcutAction,
} from './terminal-shortcuts'

const CURSOR_SETTLE_DELAY_MS = 48

interface TerminalViewProps {
  drawerOpen: boolean
  terminalId: string
  active: boolean
  onError: (message: string) => void
  onShortcut: (action: TerminalShortcutAction) => void
}

export interface TerminalViewHandle {
  focus(): void
  copy(): Promise<boolean>
  paste(): Promise<void>
  clear(): void
  findNext(query: string): boolean
  findPrevious(query: string): boolean
  clearSearch(): void
}

export const TerminalView = forwardRef<TerminalViewHandle, TerminalViewProps>(
  function TerminalView(
    { terminalId, drawerOpen, active, onError, onShortcut },
    ref,
  ) {
    const indexRef = useRef<ConversationIndex | null>(null)
    const [points, setPoints] = useState<ConversationPoint[]>([])
    const [selected, select] = useState<number | null>(null)
    const [excerpt, setExcerpt] = useState('')
    const highlight = useRef<HTMLDivElement>(null)
    const target = useRef<{ point: ConversationPoint; offset: number } | null>(
      null,
    )
    const paintTarget = useCallback(() => {
      const t = terminalRef.current
      const bar = highlight.current
      if (!bar || !t) return
      const current = target.current
      if (!current) {
        if (!bar.hidden) bar.hidden = true
        return
      }
      const screen =
        hostRef.current?.querySelector<HTMLElement>('.xterm-screen')
      if (!screen) return
      bar.hidden = true
      if (
        current.point.marker.isDisposed ||
        current.point.buffer !== t.buffer.active.type
      )
        return
      const row =
        current.point.marker.line + current.offset - t.buffer.active.viewportY
      if (row < 0 || row >= t.rows) return
      const height = screen.clientHeight / t.rows
      bar.style.top = row * height + 'px'
      bar.style.height = height + 'px'
      bar.hidden = false
    }, [])
    const resetTarget = useCallback(() => {
      if (target.current) {
        target.current = null
        select(null)
        paintTarget()
      }
      setExcerpt('')
    }, [paintTarget])
    const latest = () => {
      resetTarget()
      followOutputRef.current = true
      terminalRef.current?.scrollToBottom()
      terminalRef.current?.focus()
    }
    const jump = (point: ConversationPoint) => {
      const t = terminalRef.current
      if (!t) return
      resetTarget()
      const row = indexRef.current?.locate(point) ?? -1
      if (row < 0) {
        setExcerpt(point.preview)
        return
      }
      followOutputRef.current = false
      target.current = { point, offset: row - point.marker.line }
      select(point.number)
      t.scrollToLine(row)
      paintTarget()
      t.focus()
    }
    const clearHistory = useCallback(() => {
      indexRef.current?.clear()
      resetTarget()
      followOutputRef.current = true
      terminalRef.current?.clear()
    }, [resetTarget])
    const [gesture] = useState(() => new MouseClipboardGesture())
    const hostRef = useRef<HTMLDivElement>(null)
    const terminalRef = useRef<Terminal | null>(null)
    const fitRef = useRef<FitAddon | null>(null)
    const activeRef = useRef(active)
    const followOutputRef = useRef(true)
    const searchRef = useRef<SearchAddon | null>(null)
    const onShortcutRef = useRef(onShortcut)
    const feedbackTimerRef = useRef<number | null>(null)
    const [copyFeedback, setCopyFeedback] = useState<'idle' | 'copied'>('idle')

    useEffect(() => {
      onShortcutRef.current = onShortcut
    }, [onShortcut])

    const activateTerminal = useCallback(() => {
      const terminal = terminalRef.current
      if (!terminal) return
      fitRef.current?.fit()
      if (followOutputRef.current) terminal.scrollToBottom()
      terminal.refresh(0, terminal.rows - 1)
      terminal.focus()

      window.requestAnimationFrame(() => {
        if (!activeRef.current || terminalRef.current !== terminal) return
        fitRef.current?.fit()
        if (followOutputRef.current) terminal.scrollToBottom()
        terminal.refresh(0, terminal.rows - 1)
        terminal.focus()
      })
    }, [])

    const setCompositionActive = useCallback((composing: boolean) => {
      hostRef.current?.classList.toggle('ime-composing', composing)
    }, [])

    useLayoutEffect(() => {
      activeRef.current = active
      if (!active) {
        setCompositionActive(false)
        terminalRef.current?.blur()
        return
      }
      const frame = window.requestAnimationFrame(activateTerminal)
      return () => window.cancelAnimationFrame(frame)
    }, [activateTerminal, active, setCompositionActive])

    const copySelection = useCallback(
      async (mouse = false): Promise<boolean> => {
        const terminal = terminalRef.current
        const selection = terminal?.getSelection() ?? ''
        if (!selection) return false
        try {
          await window.cmdWorkspace.clipboard.writeText(selection)
          if (!terminal || terminalRef.current !== terminal) return true
          if (mouse && terminal.getSelection() === selection)
            terminal.clearSelection()
          setCopyFeedback('copied')
          terminalRef.current?.focus()
          if (feedbackTimerRef.current !== null)
            window.clearTimeout(feedbackTimerRef.current)
          feedbackTimerRef.current = window.setTimeout(
            () => setCopyFeedback('idle'),
            1400,
          )
          return true
        } catch (error) {
          onError(
            `Copy failed: ${error instanceof Error ? error.message : String(error)}`,
          )
          return false
        }
      },
      [onError],
    )

    const pasteClipboard = useCallback(
      async (mouse = false) => {
        const terminal = terminalRef.current
        if (!terminal) return
        try {
          const raw = await window.cmdWorkspace.clipboard.readText()
          if (terminalRef.current !== terminal) return
          const text = mouse
            ? mousePasteText(raw, terminal.modes.bracketedPasteMode, () =>
                window.confirm(
                  tr(
                    'Paste multiple lines? This may run several commands immediately.',
                  ),
                ),
              )
            : raw
          if (text) terminal.paste(text)
          terminal.focus()
        } catch (error) {
          onError(
            `Paste failed: ${error instanceof Error ? error.message : String(error)}`,
          )
        }
      },
      [onError],
    )

    useImperativeHandle(
      ref,
      () => ({
        focus: () => terminalRef.current?.focus(),
        copy: () => copySelection(true),
        paste: () => {
          gesture.reset()
          gesture.claim(performance.now())
          return pasteClipboard(true)
        },
        clear: () => {
          clearHistory()
          terminalRef.current?.focus()
        },
        findNext: (query) => {
          if (query) followOutputRef.current = false
          return Boolean(
            query &&
              searchRef.current?.findNext(query, {
                incremental: true,
                decorations: {
                  matchBackground: '#5b461f',
                  matchOverviewRuler: '#f0ad3d',
                  activeMatchBackground: '#a46616',
                  activeMatchColorOverviewRuler: '#ffffff',
                },
              }),
          )
        },
        findPrevious: (query) => {
          if (query) followOutputRef.current = false
          return Boolean(query && searchRef.current?.findPrevious(query))
        },
        clearSearch: () => searchRef.current?.clearDecorations(),
      }),
      [clearHistory, copySelection, pasteClipboard, gesture],
    )

    useEffect(() => {
      const host = hostRef.current
      if (!host) return
      const terminal = new Terminal({
        cursorBlink: false,
        cursorStyle: 'bar',
        cursorInactiveStyle: 'none',
        fontFamily: 'Cascadia Mono, Consolas, monospace',
        fontSize: 14,
        lineHeight: 1.25,
        scrollback: 5000,
        theme: {
          background: '#0b1118',
          foreground: '#d7e0e7',
          cursor: '#e7a93b',
          selectionBackground: '#31506b88',
          black: '#15212d',
          brightBlack: '#536675',
          red: '#ef6b73',
          green: '#7ec699',
          yellow: '#e7bb66',
          blue: '#72a7d8',
          magenta: '#b19cd9',
          cyan: '#63c5c8',
          white: '#d7e0e7',
        },
      })
      const fitAddon = new FitAddon()
      const searchAddon = new SearchAddon()
      terminal.loadAddon(fitAddon)
      terminal.loadAddon(searchAddon)
      terminal.open(host)
      terminalRef.current = terminal
      const index = new ConversationIndex(terminal, (items) => {
        setPoints(items)
        const current = target.current
        if (current && !items.includes(current.point)) resetTarget()
      })
      indexRef.current = index
      const render = terminal.onRender(paintTarget)
      fitRef.current = fitAddon
      searchRef.current = searchAddon
      if (activeRef.current) requestAnimationFrame(activateTerminal)

      const textarea = terminal.textarea
      const onCompositionStart = () => setCompositionActive(true)
      const onCompositionEnd = () => setCompositionActive(false)
      const onTextareaBlur = () => setCompositionActive(false)
      textarea?.addEventListener('compositionstart', onCompositionStart)
      textarea?.addEventListener('compositionend', onCompositionEnd)
      textarea?.addEventListener('blur', onTextareaBlur)

      terminal.attachCustomKeyEventHandler((event) => {
        const action = terminalShortcutAction(event, terminal.hasSelection())
        if (!action) return true
        // Returning false only skips xterm handling; cancel native clipboard actions too.
        event.preventDefault()
        if (event.type === 'keydown') {
          if (action === 'copy') void copySelection()
          else if (action === 'paste') void pasteClipboard()
          else if (action === 'clear') clearHistory()
          else onShortcutRef.current(action)
        }
        return false
      })

      let lastSequence = 0
      let snapshotLoaded = false
      const pendingEvents: Array<{ sequence: number; data: string }> = []
      let queuedOutput = ''
      let outputFrame: number | null = null
      let cursorSettleTimer: number | null = null
      let writesInFlight = 0
      let fitting = false
      let disposed = false

      const followOutput = () => {
        if (!disposed && activeRef.current && followOutputRef.current)
          terminal.scrollToBottom()
      }
      const fitTerminal = () => {
        if (disposed || host.clientWidth === 0 || host.clientHeight === 0)
          return
        fitting = true
        try {
          fitAddon.fit()
          followOutput()
        } finally {
          fitting = false
        }
      }
      const scroll = terminal.onScroll(() => {
        // Parsing output and reflow can move the viewport without user intent.
        if (
          followOutputRef.current ||
          target.current ||
          fitting ||
          writesInFlight > 0 ||
          queuedOutput.length > 0
        )
          return
        followOutputRef.current =
          terminal.buffer.active.viewportY >= terminal.buffer.active.baseY
      })
      const onWheel = (event: WheelEvent) => {
        if (event.deltaY && target.current) resetTarget()
        if (event.deltaY < 0) followOutputRef.current = false
        else if (event.deltaY > 0)
          requestAnimationFrame(() => {
            if (!disposed && activeRef.current)
              followOutputRef.current =
                terminal.buffer.active.viewportY >= terminal.buffer.active.baseY
          })
      }
      const onPointerDown = (event: PointerEvent) => {
        const viewport = host.querySelector<HTMLElement>('.xterm-viewport')
        if (!viewport || event.target !== viewport) return
        const bounds = viewport.getBoundingClientRect()
        if (event.clientX >= bounds.left + viewport.clientWidth) {
          resetTarget()
          followOutputRef.current = false
        }
      }
      const onHistoryKey = (event: KeyboardEvent) => {
        if (event.shiftKey && ['PageUp', 'PageDown'].includes(event.key)) {
          resetTarget()
          followOutputRef.current = false
        }
      }
      host.addEventListener('wheel', onWheel, { passive: true })
      host.addEventListener('pointerdown', onPointerDown)
      host.addEventListener('keydown', onHistoryKey, true)

      const revealSettledCursor = () => {
        if (cursorSettleTimer !== null) window.clearTimeout(cursorSettleTimer)
        cursorSettleTimer = window.setTimeout(() => {
          cursorSettleTimer = null
          host.classList.remove('output-updating')
        }, CURSOR_SETTLE_DELAY_MS)
      }
      const flushOutput = () => {
        outputFrame = null
        const data = queuedOutput
        queuedOutput = ''
        if (!data) return
        writesInFlight += 1
        terminal.write(data, () => {
          if (disposed) return
          followOutput()
          writesInFlight -= 1
          if (
            writesInFlight === 0 &&
            outputFrame === null &&
            queuedOutput.length === 0
          )
            revealSettledCursor()
        })
      }
      const enqueueOutput = (data: string) => {
        if (!data) return
        queuedOutput += data
        host.classList.add('output-updating')
        if (cursorSettleTimer !== null) {
          window.clearTimeout(cursorSettleTimer)
          cursorSettleTimer = null
        }
        if (outputFrame === null)
          outputFrame = window.requestAnimationFrame(flushOutput)
      }

      const acceptOutput = (event: { sequence: number; data: string }) => {
        if (event.sequence <= lastSequence) return
        lastSequence = event.sequence
        enqueueOutput(event.data)
      }
      const finishSnapshot = () => {
        snapshotLoaded = true
        for (const event of pendingEvents) acceptOutput(event)
        pendingEvents.length = 0
        requestAnimationFrame(fitTerminal)
      }
      const unsubscribe = window.cmdWorkspace.terminal.onData((event) => {
        if (disposed || event.terminalId !== terminalId) return
        if (!snapshotLoaded) pendingEvents.push(event)
        else acceptOutput(event)
      })
      void window.cmdWorkspace.terminal.snapshot({ terminalId }).then(
        (snapshot) => {
          if (disposed) return
          enqueueOutput(snapshot.output)
          lastSequence = snapshot.lastSequence
          finishSnapshot()
        },
        (error: unknown) => {
          if (disposed) return
          finishSnapshot()
          onError(error instanceof Error ? error.message : String(error))
        },
      )
      const input = terminal.onData((data) => {
        if (!isTerminalReply(data)) {
          index.input(data)
          resetTarget()
          followOutputRef.current = true
          followOutput()
        }
        void window.cmdWorkspace.terminal
          .write({ terminalId, data })
          .catch((error: unknown) =>
            onError(error instanceof Error ? error.message : String(error)),
          )
      })
      let sentSize = ''
      const syncSize = () => {
        if (disposed || !host.clientWidth || !host.clientHeight) return
        const { cols, rows } = terminal
        const size = cols + 'x' + rows
        if (size === sentSize) return
        sentSize = size
        void window.cmdWorkspace.terminal
          .resize({ terminalId, cols, rows })
          .catch(() => {
            if (sentSize === size) sentSize = ''
          })
      }
      const resize = terminal.onResize(syncSize)
      const observer = new ResizeObserver(() => {
        fitTerminal()
        syncSize()
      })
      observer.observe(host)
      return () => {
        disposed = true
        if (feedbackTimerRef.current !== null)
          window.clearTimeout(feedbackTimerRef.current)
        unsubscribe()
        index.dispose()
        indexRef.current = null
        render.dispose()
        input.dispose()
        scroll.dispose()
        host.removeEventListener('wheel', onWheel)
        host.removeEventListener('pointerdown', onPointerDown)
        host.removeEventListener('keydown', onHistoryKey, true)
        resize.dispose()
        observer.disconnect()
        if (outputFrame !== null) window.cancelAnimationFrame(outputFrame)
        if (cursorSettleTimer !== null) window.clearTimeout(cursorSettleTimer)
        host.classList.remove('output-updating')
        textarea?.removeEventListener('compositionstart', onCompositionStart)
        textarea?.removeEventListener('compositionend', onCompositionEnd)
        textarea?.removeEventListener('blur', onTextareaBlur)
        setCompositionActive(false)
        terminalRef.current = null
        fitRef.current = null
        searchRef.current = null
        terminal.dispose()
      }
    }, [
      activateTerminal,
      clearHistory,
      paintTarget,
      resetTarget,
      copySelection,
      onError,
      pasteClipboard,
      setCompositionActive,
      terminalId,
    ])

    return (
      <div
        className="terminal-frame"
        onPointerDownCapture={() => gesture.reset()}
        onKeyDownCapture={() => gesture.reset()}
        onContextMenuCapture={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (!gesture.claim(performance.now())) return
          if (terminalRef.current?.hasSelection()) void copySelection(true)
          else void pasteClipboard(true)
        }}
        onPasteCapture={(event) => {
          if (!gesture.handled(performance.now())) return
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        <div
          className="terminal-host"
          ref={hostRef}
          aria-label={tr('Interactive terminal')}
        />
        <div hidden ref={highlight} className="conversation-highlight" />
        {drawerOpen && (
          <ConversationRail
            points={points}
            selected={selected}
            onJump={jump}
            onLatest={latest}
          />
        )}
        {excerpt && (
          <div className="conversation-excerpt" role="status">
            <strong>{tr('Original line no longer visible')}</strong>
            <p>{excerpt}</p>
            <button
              type="button"
              aria-label={tr('Dismiss')}
              onClick={() => setExcerpt('')}
            >
              ×
            </button>
          </div>
        )}
        {copyFeedback === 'copied' && (
          <span role="status" className="copy-notice">
            ✓ {tr('Copied')}
          </span>
        )}
      </div>
    )
  },
)
