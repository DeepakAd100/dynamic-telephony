import CodeEditor from './CodeEditor'
import { CsvInput, SelectField, TextField } from './fields'
import type {
  ContextRule,
  ResponseCondition,
  ResponseConfig,
  ResponseRule,
} from '../types'

// ---- option lists (backend-driven where possible, with safe fallbacks) ----
const RESPONSE_TYPES = ['xml_raw', 'xml_raw_conditional', 'json_redirect']
const CONTEXT_SOURCES = ['env', 'payload', 'query', 'raw_body', 'dynamic_url', 'dynamic_outbound_url', 'function']
const CONDITION_SOURCES = ['payload', 'query', 'body_json', 'raw_body']
const FUNCTION_NAMES = ['call_back_url_generator']
const MATCH_KINDS = ['equals', 'is empty', 'is null'] as const

const withCurrent = (opts: string[], cur: string) => (opts.includes(cur) || !cur ? opts : [cur, ...opts])

// XML template editor with a label, kept as a code editor since it is real XML.
function XmlField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="fld">
      <span className="fld-label">{label} <em className="code-tag">xml · {'{{ ctx }}'} placeholders</em></span>
      <CodeEditor language="xml" value={value} onChange={onChange} minRows={4} />
    </div>
  )
}

// -------------------------------------------------------- context variables
// context: { <name>: { from, key? | name?+args? } }
function ContextEditor({
  value, onChange,
}: { value: Record<string, ContextRule>; onChange: (v: Record<string, ContextRule>) => void }) {
  const entries = Object.entries(value ?? {})
  const commit = (rows: [string, ContextRule][]) => {
    const obj: Record<string, ContextRule> = {}
    rows.forEach(([k, r]) => { if (k) obj[k] = r })
    onChange(obj)
  }
  const setRow = (i: number, mut: (e: [string, ContextRule]) => [string, ContextRule]) =>
    commit(entries.map((e, j) => (j === i ? mut([e[0], e[1]]) : e)))

  return (
    <div className="fld">
      <span className="fld-label">context variables <em className="code-tag">{'{{ name }}'} → source</em></span>
      <div className="payload-editor">
        {entries.map(([name, rule], i) => (
          <div className="payload-field" key={i}>
            <div className="payload-field-head">
              <input className="fld-input mono" value={name} placeholder="variable (e.g. ws_url)"
                onChange={(e) => setRow(i, ([, r]) => [e.target.value, r])} />
              <button className="kv-del" title="remove variable" onClick={() => commit(entries.filter((_, j) => j !== i))}>×</button>
            </div>
            <div className="ctx-row">
              <select className="fld-input" value={rule.from ?? ''}
                onChange={(e) => setRow(i, ([n]) => [n, { from: e.target.value }])}>
                <option value="">— from —</option>
                {withCurrent(CONTEXT_SOURCES, rule.from ?? '').map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {(rule.from === 'env' || rule.from === 'payload' || rule.from === 'query') && (
                <input className="fld-input mono" value={String(rule.key ?? '')} placeholder={rule.from === 'env' ? 'ENV_VAR' : 'key'}
                  onChange={(e) => setRow(i, ([n, r]) => [n, { ...r, key: e.target.value }])} />
              )}
            </div>
            {rule.from === 'function' && (
              <div className="ctx-row">
                <select className="fld-input" value={String(rule.name ?? '')}
                  onChange={(e) => setRow(i, ([n, r]) => [n, { ...r, name: e.target.value }])}>
                  <option value="">— function —</option>
                  {withCurrent(FUNCTION_NAMES, String(rule.name ?? '')).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <CsvInput value={(rule.args ?? []).map(String)} placeholder="args (comma separated)"
                  onChange={(args) => setRow(i, ([n, r]) => [n, { ...r, args }])} />
              </div>
            )}
          </div>
        ))}
        <button className="kv-add" onClick={() => commit([...entries, ['', { from: 'dynamic_url' }]])}>＋ add variable</button>
      </div>
    </div>
  )
}

// -------------------------------------------------------- conditions (if block)
function matchKind(c: ResponseCondition): typeof MATCH_KINDS[number] {
  if (c.equals === null) return 'is null'
  if (c.equals === '') return 'is empty'
  return 'equals'
}
function applyMatch(c: ResponseCondition, kind: string, text: string): ResponseCondition {
  if (kind === 'is null') return { ...c, equals: null }
  if (kind === 'is empty') return { ...c, equals: '' }
  return { ...c, equals: text }
}

function ConditionGroup({
  value, onChange,
}: { value: ResponseRule['if']; onChange: (v: ResponseRule['if']) => void }) {
  const combinator: 'any' | 'all' = value && 'all' in value ? 'all' : 'any'
  const conditions: ResponseCondition[] = value?.[combinator] ?? []
  const commit = (combo: 'any' | 'all', list: ResponseCondition[]) => onChange({ [combo]: list })
  const setCond = (i: number, c: ResponseCondition) => commit(combinator, conditions.map((x, j) => (j === i ? c : x)))

  return (
    <div className="cond-group">
      <div className="cond-head">
        <span className="cond-label">match</span>
        <select className="fld-input slim" value={combinator} onChange={(e) => commit(e.target.value as 'any' | 'all', conditions)}>
          <option value="any">any (OR)</option>
          <option value="all">all (AND)</option>
        </select>
        <span className="cond-label">of:</span>
      </div>
      {conditions.map((c, i) => (
        <div className="cond-row" key={i}>
          <select className="fld-input" value={c.source ?? ''} onChange={(e) => setCond(i, { ...c, source: e.target.value })}>
            <option value="">— source —</option>
            {withCurrent(CONDITION_SOURCES, c.source ?? '').map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input className="fld-input mono" value={c.key ?? ''} placeholder="key"
            onChange={(e) => setCond(i, { ...c, key: e.target.value })} />
          <select className="fld-input" value={matchKind(c)} onChange={(e) => setCond(i, applyMatch(c, e.target.value, ''))}>
            {MATCH_KINDS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          {matchKind(c) === 'equals' && (
            <input className="fld-input mono" value={String(c.equals ?? '')} placeholder="value"
              onChange={(e) => setCond(i, { ...c, equals: e.target.value })} />
          )}
          <button className="kv-del" title="remove condition" onClick={() => commit(combinator, conditions.filter((_, j) => j !== i))}>×</button>
        </div>
      ))}
      <button className="kv-add" onClick={() => commit(combinator, [...conditions, { source: 'payload', key: '', equals: '' }])}>＋ add condition</button>
    </div>
  )
}

// -------------------------------------------------------- conditional templates
function ConditionalTemplates({
  value, onChange,
}: { value: NonNullable<ResponseConfig['templates']>; onChange: (v: NonNullable<ResponseConfig['templates']>) => void }) {
  const rules = value.rules ?? []
  const setRules = (r: ResponseRule[]) => onChange({ ...value, rules: r })
  const setRule = (i: number, mut: (r: ResponseRule) => ResponseRule) => setRules(rules.map((r, j) => (j === i ? mut(r) : r)))

  return (
    <>
      {rules.map((rule, i) => (
        <div className="rule-card" key={i}>
          <div className="rule-head">
            <span className="rule-title">rule {i + 1}</span>
            <button className="kv-del" title="remove rule" onClick={() => setRules(rules.filter((_, j) => j !== i))}>×</button>
          </div>
          <ConditionGroup value={rule.if} onChange={(iff) => setRule(i, (r) => ({ ...r, if: iff }))} />
          <XmlField label="xml (when matched)" value={rule.xml ?? ''} onChange={(x) => setRule(i, (r) => ({ ...r, xml: x }))} />
        </div>
      ))}
      <button className="kv-add" onClick={() => setRules([...rules, { if: { any: [{ source: 'payload', key: '', equals: '' }] }, xml: '' }])}>
        ＋ add rule
      </button>
      <XmlField label="default xml (no rule matched)" value={value.default ?? ''} onChange={(x) => onChange({ ...value, default: x })} />
    </>
  )
}

// -------------------------------------------------------- top-level editor
export function ResponseConfigEditor({
  value, onChange, typeOptions,
}: { value: ResponseConfig; onChange: (v: ResponseConfig) => void; typeOptions?: string[] }) {
  const cfg = value ?? {}
  const type = cfg.type ?? ''
  const patch = (p: Partial<ResponseConfig>) => onChange({ ...cfg, ...p })
  const isXml = type === 'xml_raw' || type === 'xml_raw_conditional'

  return (
    <>
      <SelectField label="type" value={type} options={withCurrent(typeOptions?.length ? typeOptions : RESPONSE_TYPES, type)}
        onChange={(t) => patch({ type: t })} />

      {isXml && (
        <TextField label="media_type" value={cfg.media_type ?? 'application/xml'} onChange={(x) => patch({ media_type: x })} mono />
      )}

      {type === 'xml_raw' && (
        <XmlField label="xml (template)" value={cfg.xml ?? ''} onChange={(x) => patch({ xml: x })} />
      )}

      {type === 'xml_raw_conditional' && (
        <ConditionalTemplates value={cfg.templates ?? {}} onChange={(t) => patch({ templates: t })} />
      )}

      {type === 'json_redirect' && (
        <p className="hint-note">Returns <code>{'{ url }'}</code> resolved from the <code>url</code> context variable below.</p>
      )}

      <ContextEditor value={cfg.context ?? {}} onChange={(c) => patch({ context: c })} />
    </>
  )
}
