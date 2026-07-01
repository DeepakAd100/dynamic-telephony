import { useEffect, useState } from 'react'
import type { PayloadRule, PrecallPayloadConfig } from '../types'

// ---- Text / select / checkbox primitives ----
export function TextField({
  label, value, onChange, placeholder, mono,
}: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean }) {
  return (
    <label className="fld">
      <span className="fld-label">{label}</span>
      <input className={`fld-input ${mono ? 'mono' : ''}`} value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function SelectField({
  label, value, options, onChange, allowEmpty = true,
}: { label: string; value: string; options: string[]; onChange: (v: string) => void; allowEmpty?: boolean }) {
  const opts = options.includes(value) || !value ? options : [value, ...options]
  return (
    <label className="fld">
      <span className="fld-label">{label}</span>
      <select className="fld-input" value={value} onChange={(e) => onChange(e.target.value)}>
        {allowEmpty && <option value="">—</option>}
        {opts.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  )
}

export function CheckField({
  label, checked, onChange,
}: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="fld-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  )
}

// ---- Key/value map editor (headers, simple payload maps) ----
export function KeyValueEditor({
  label, value, onChange,
}: { label: string; value: Record<string, unknown>; onChange: (v: Record<string, string>) => void }) {
  const entries = Object.entries(value ?? {}).map(
    ([k, v]) => [k, typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v)] as [string, string],
  )
  const update = (rows: [string, string][]) => {
    const obj: Record<string, string> = {}
    rows.forEach(([k, v]) => { if (k) obj[k] = v })
    onChange(obj)
  }
  return (
    <div className="fld">
      <span className="fld-label">{label}</span>
      <div className="kv-editor">
        {entries.map((row, i) => (
          <div className="kv-row" key={i}>
            <input className="fld-input mono" value={row[0]} placeholder="key"
              onChange={(e) => { const r = [...entries]; r[i] = [e.target.value, row[1]]; update(r) }} />
            <input className="fld-input mono" value={row[1]} placeholder="value"
              onChange={(e) => { const r = [...entries]; r[i] = [row[0], e.target.value]; update(r) }} />
            <button className="kv-del" title="remove" onClick={() => update(entries.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <button className="kv-add" onClick={() => update([...entries, ['', '']])}>＋ add row</button>
      </div>
    </div>
  )
}

// ---- Precall payload mapping editor (field → [{ source, keys }]) ----
const PAYLOAD_SOURCES = ['query', 'body_json', 'body', 'headers', 'path', 'form']

// Comma-separated keys input that keeps raw text locally so multi-key entry
// (trailing commas/spaces) doesn't get clobbered mid-typing.
export function CsvInput({
  value, onChange, placeholder = 'comma separated',
}: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState(value.join(', '))
  useEffect(() => { setText(value.join(', ')) }, [value.join('')]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input className="fld-input mono" value={text} placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value)
        onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))
      }} />
  )
}

function sourceOptions(current: string) {
  return PAYLOAD_SOURCES.includes(current) || !current ? PAYLOAD_SOURCES : [current, ...PAYLOAD_SOURCES]
}

export function PrecallPayloadEditor({
  value, onChange,
}: { value: Record<string, unknown>; onChange: (v: PrecallPayloadConfig) => void }) {
  // Normalize incoming data (tolerate legacy/partial shapes) to [name, rules][].
  const fields: [string, PayloadRule[]][] = Object.entries(value ?? {}).map(([k, v]) => {
    const rules = Array.isArray(v) ? v : []
    return [k, rules.map((r) => ({
      source: (r && typeof r === 'object' ? (r as PayloadRule).source : '') ?? '',
      keys: Array.isArray((r as PayloadRule)?.keys) ? (r as PayloadRule).keys : [],
    }))]
  })

  const commit = (next: [string, PayloadRule[]][]) => {
    const obj: PrecallPayloadConfig = {}
    next.forEach(([k, rules]) => { if (k) obj[k] = rules })
    onChange(obj)
  }
  const setField = (i: number, mut: (f: [string, PayloadRule[]]) => [string, PayloadRule[]]) =>
    commit(fields.map((f, j) => (j === i ? mut([f[0], f[1]]) : f)))
  const setRule = (i: number, ri: number, p: Partial<PayloadRule>) =>
    setField(i, ([n, r]) => [n, r.map((x, k) => (k === ri ? { ...x, ...p } : x))])

  return (
    <div className="fld">
      <span className="fld-label">precall payload mapping <em className="code-tag">field → source · keys</em></span>
      <div className="payload-editor">
        {fields.map(([name, rules], i) => (
          <div className="payload-field" key={i}>
            <div className="payload-field-head">
              <input className="fld-input mono" value={name} placeholder="field (e.g. call_sid)"
                onChange={(e) => setField(i, ([, r]) => [e.target.value, r])} />
              <button className="kv-del" title="remove field" onClick={() => commit(fields.filter((_, j) => j !== i))}>×</button>
            </div>
            {rules.map((rule, ri) => (
              <div className="payload-rule" key={ri}>
                <select className="fld-input" value={rule.source} onChange={(e) => setRule(i, ri, { source: e.target.value })}>
                  <option value="">—</option>
                  {sourceOptions(rule.source).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <CsvInput value={rule.keys} onChange={(keys) => setRule(i, ri, { keys })} placeholder="keys (comma separated)" />
                <button className="kv-del" title="remove mapping"
                  onClick={() => setField(i, ([n, r]) => [n, r.filter((_, k) => k !== ri)])}>×</button>
              </div>
            ))}
            <button className="kv-add" onClick={() => setField(i, ([n, r]) => [n, [...r, { source: 'query', keys: [] }]])}>＋ add mapping</button>
          </div>
        ))}
        <button className="kv-add" onClick={() => commit([...fields, ['', [{ source: 'query', keys: [] }]]])}>＋ add field</button>
      </div>
    </div>
  )
}

// ---- JSON object editor with inline validation ----
export function JsonField({
  label, value, onChange, rows = 8,
}: { label: string; value: unknown; onChange: (v: unknown) => void; rows?: number }) {
  const [text, setText] = useState(() => JSON.stringify(value ?? {}, null, 2))
  const [err, setErr] = useState<string | null>(null)

  // Re-sync when the underlying value identity changes from outside.
  useEffect(() => {
    setText(JSON.stringify(value ?? {}, null, 2))
    setErr(null)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fld">
      <span className="fld-label">{label}</span>
      <textarea
        className="json-mini" rows={rows} spellCheck={false} value={text}
        onChange={(e) => {
          setText(e.target.value)
          try { onChange(JSON.parse(e.target.value)); setErr(null) }
          catch (x) { setErr((x as Error).message) }
        }}
      />
      {err && <div className="vline err">⚠ {err}</div>}
    </div>
  )
}
