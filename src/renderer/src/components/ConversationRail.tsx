import { useEffect, useRef, useState } from 'react'
import type { ConversationPoint } from '../conversation-index'
import { tr } from '../i18n'

export function ConversationRail({
  points,
  selected,
  onJump,
  onLatest,
}: {
  points: ConversationPoint[]
  selected: number | null
  onJump: (point: ConversationPoint) => void
  onLatest: () => void
}) {
  const list = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<{
    point: ConversationPoint
    top: number
  } | null>(null)
  const latest = points.at(-1)?.number
  useEffect(() => {
    const node = list.current
    if (!node) return
    if (!selected) node.scrollTop = node.scrollHeight
    else
      node.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [latest, selected])
  function show(point: ConversationPoint, el: HTMLElement) {
    const rail = el.closest('nav')!
    const top =
      el.getBoundingClientRect().top - rail.getBoundingClientRect().top
    setHover({
      point,
      top: Math.max(0, Math.min(rail.clientHeight - 80, top - 8)),
    })
  }
  return (
    <nav
      className="conversation-rail"
      aria-label={tr('Conversation history')}
      onContextMenu={(e) => e.stopPropagation()}
    >
      <div
        className="conversation-list"
        ref={list}
        onScroll={() => setHover(null)}
      >
        {points.map((point) => (
          <button
            key={point.number}
            type="button"
            className="conversation-point"
            aria-current={selected === point.number ? 'location' : undefined}
            aria-label={
              tr('Go to message') + ' ' + point.number + ' · ' + point.preview
            }
            onMouseEnter={(e) => show(point, e.currentTarget)}
            onMouseLeave={() => setHover(null)}
            onFocus={(e) => show(point, e.currentTarget)}
            onBlur={() => setHover(null)}
            onClick={() => {
              setHover(null)
              onJump(point)
            }}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      <button
        type="button"
        className="conversation-latest"
        title={tr('Back to latest output')}
        aria-label={tr('Back to latest output')}
        onClick={onLatest}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M8 2v9m-4-4 4 4 4-4M3 14h10" />
        </svg>
      </button>
      {hover && points.includes(hover.point) && (
        <div
          className="conversation-tip"
          role="tooltip"
          style={{ top: hover.top }}
        >
          {hover.point.preview}
        </div>
      )}
    </nav>
  )
}
