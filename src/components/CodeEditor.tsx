import { useLayoutEffect, useRef } from 'react'

interface Props {
  value: string
  onChange: (v: string) => void
  language?: string
  placeholder?: string
  minRows?: number
}

/**
 * Lightweight code editor: a monospace textarea with a synced line-number
 * gutter and tab-to-indent. Dependency-free on purpose so the build stays
 * robust; swap for Monaco when this moves into kapture-vitos (which already
 * bundles @monaco-editor/react).
 */
export default function CodeEditor({ value, onChange, language = 'python', placeholder, minRows = 6 }: Props) {
  const taRef = useRef<HTMLTextAreaElement>(null)
  const gutterRef = useRef<HTMLDivElement>(null)
  const lines = value.split('\n').length

  useLayoutEffect(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${Math.max(ta.scrollHeight, minRows * 20)}px`
  }, [value, minRows])

  const syncScroll = () => {
    if (gutterRef.current && taRef.current) gutterRef.current.scrollTop = taRef.current.scrollTop
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const ta = e.currentTarget
      const s = ta.selectionStart
      const en = ta.selectionEnd
      const next = value.slice(0, s) + '    ' + value.slice(en)
      onChange(next)
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = s + 4
      })
    }
  }

  return (
    <div className="code-editor">
      <div className="code-lang">{language}</div>
      <div className="code-wrap">
        <div className="code-gutter" ref={gutterRef}>
          {Array.from({ length: lines }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={taRef}
          className="code-area"
          value={value}
          spellCheck={false}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onScroll={syncScroll}
        />
      </div>
    </div>
  )
}
