import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import CodeEditor from './CodeEditor'
import { CheckField, JsonField, KeyValueEditor, PrecallPayloadEditor, SelectField, TextField } from './fields'
import { ResponseConfigEditor } from './ResponseEditor'
import type { ApiConfig, OrchestratorConfig, ResponseConfig, SectionKey } from '../types'
import { SECTION_META } from '../nodeTypes'
import { Icon } from '../icons'

export default function Inspector() {
  const config = useStore((s) => s.config)
  const selected = useStore((s) => s.selected)
  const selectedNodeId = useStore((s) => s.selectedNodeId)
  const validation = useStore((s) => s.validation)
  const [tab, setTab] = useState<'node' | 'json'>('node')

  if (!selected || !config) {
    return <aside className="inspector"><div className="empty">No provider selected</div></aside>
  }

  return (
    <aside className="inspector">
      <div className="tabs">
        <button className={`tab ${tab === 'node' ? 'active' : ''}`} onClick={() => setTab('node')}>Inspector</button>
        <button className={`tab ${tab === 'json' ? 'active' : ''}`} onClick={() => setTab('json')}>Full JSON</button>
      </div>

      <div className="inspector-body">
        {tab === 'node' ? <NodePanel nodeId={selectedNodeId} /> : <FullJson />}
      </div>

      {validation && (
        <div className="validation">
          {validation.valid && !validation.warnings.length && <div className="vline ok">✓ valid</div>}
          {validation.errors.map((e, i) => <div className="vline err" key={`e${i}`}>✕ {e}</div>)}
          {validation.warnings.map((w, i) => <div className="vline warn" key={`w${i}`}>▲ {w}</div>)}
        </div>
      )}
    </aside>
  )
}

function NodePanel({ nodeId }: { nodeId: string | null }) {
  if (!nodeId) return <div className="empty small">Select a node to edit it</div>
  if (nodeId === 'trigger') return <TriggerForm />
  if (nodeId.startsWith('step:')) return <StepForm step={nodeId.slice(5)} />
  if (nodeId.startsWith('event:')) return <EventForm handler={nodeId.slice(6)} />
  if (nodeId.startsWith('api:')) return <ApiForm sectionKey={nodeId.slice(4) as SectionKey} />
  if (nodeId.startsWith('section:')) return <SectionForm sectionKey={nodeId.slice(8) as SectionKey} />
  return <div className="empty small">Nothing to edit</div>
}

function Title({ icon, name, sub }: { icon: string; name: string; sub?: string }) {
  return (
    <div className="insp-title">
      <span className="insp-ico"><Icon name={icon} size={18} /></span>
      <div><div className="insp-name">{name}</div>{sub && <div className="insp-sub">{sub}</div>}</div>
    </div>
  )
}

// ---------------------------------------------------------------- Trigger
function TriggerForm() {
  const config = useStore((s) => s.config)!
  const catalog = useStore((s) => s.catalog)
  const set = useStore((s) => s.setOrchestrator)
  const oc = config.orchestrator_config ?? {}
  const v = (k: keyof OrchestratorConfig) => (oc[k] ?? '') as string

  return (
    <>
      <Title icon="trigger" name="Trigger / Provider" sub="inbound detection + media defaults" />
      <TextField label="name" value={v('name')} onChange={(x) => set('name', x)} />
      <SelectField label="audio_format" value={v('audio_format')} options={catalog?.audio_formats ?? []} onChange={(x) => set('audio_format', x)} />
      <SelectField label="transcriber_audio_transform" value={v('transcriber_audio_transform')} options={catalog?.audio_transforms ?? []} onChange={(x) => set('transcriber_audio_transform', x)} />
      <SelectField label="recording_audio_format" value={v('recording_audio_format')} options={catalog?.recording_audio_formats ?? []} onChange={(x) => set('recording_audio_format', x)} />
      <CheckField label="has_start_frame" checked={oc.has_start_frame !== false} onChange={(b) => set('has_start_frame', b)} />
      <CheckField label="fill_silence_gaps" checked={!!oc.fill_silence_gaps} onChange={(b) => set('fill_silence_gaps', b)} />
      <div className="fld-grid">
        <TextField label="start_event" value={v('start_event')} onChange={(x) => set('start_event', x)} mono />
        <TextField label="media_event" value={v('media_event')} onChange={(x) => set('media_event', x)} mono />
        <TextField label="stop_event" value={v('stop_event')} onChange={(x) => set('stop_event', x)} mono />
        <TextField label="mark_event" value={v('mark_event')} onChange={(x) => set('mark_event', x)} mono />
      </div>
      <div className="fld">
        <span className="fld-label">detect_condition <em className="code-tag">expression</em></span>
        <CodeEditor language="expr" value={v('detect_condition')} onChange={(x) => set('detect_condition', x)}
          placeholder="'call_sid' in data.get('start', {})" minRows={3} />
      </div>
    </>
  )
}

// ---------------------------------------------------------------- Step
function StepForm({ step }: { step: string }) {
  const config = useStore((s) => s.config)!
  const setField = useStore((s) => s.setStepField)
  const setOrc = useStore((s) => s.setOrchestrator)
  const toggle = useStore((s) => s.toggleStepEnabled)
  const oc = config.orchestrator_config ?? {}
  const entry = (oc.pipeline ?? []).find((s) => s.step === step)
  if (!entry) return <div className="empty small">Step not found</div>

  return (
    <>
      <Title icon="step" name={step} sub={entry.core ? 'core setup step (locked)' : 'optional setup step'} />
      <div className="badges">
        {entry.core ? <span className="badge core">core</span> : <span className="badge opt">opt</span>}
        <span className={`badge ${entry.enabled === false ? 'off' : 'on'}`}>{entry.enabled === false ? 'disabled' : 'enabled'}</span>
      </div>
      {!entry.core && (
        <CheckField label="enabled" checked={entry.enabled !== false} onChange={() => toggle(step)} />
      )}
      <TextField label="after (run after step)" value={(entry.after as string) ?? ''} onChange={(x) => setField(step, 'after', x)} mono />
      {step === 'extract_ids' && (
        <div className="fld">
          <span className="fld-label">extract_ids_code <em className="code-tag">python</em></span>
          <CodeEditor language="python" value={(oc.extract_ids_code ?? '') as string}
            onChange={(x) => setOrc('extract_ids_code', x)} placeholder="start_data = data.get('start', {})" />
        </div>
      )}
      <JsonField label="params" value={entry.params ?? {}} onChange={(v) => setField(step, 'params', v)} rows={5} />
    </>
  )
}

// ---------------------------------------------------------------- Event
function EventForm({ handler }: { handler: string }) {
  const config = useStore((s) => s.config)!
  const setOrc = useStore((s) => s.setOrchestrator)
  const setField = useStore((s) => s.setEventField)
  const toggle = useStore((s) => s.toggleEventEnabled)
  const oc = config.orchestrator_config ?? {}
  const entry = (oc.event_handlers ?? []).find((h) => h.handler === handler)
  if (!entry) return <div className="empty small">Event not found</div>

  return (
    <>
      <Title icon="event" name={handler} sub={entry.core ? 'core media event (locked)' : 'optional media event'} />
      <div className="badges">
        {entry.core ? <span className="badge core">core</span> : <span className="badge opt">opt</span>}
      </div>
      {!entry.core && <CheckField label="enabled" checked={entry.enabled !== false} onChange={() => toggle(handler)} />}
      {handler === 'media' && (
        <div className="fld">
          <span className="fld-label">get_media_payload_code <em className="code-tag">expression</em></span>
          <CodeEditor language="expr" value={(oc.get_media_payload_code ?? '') as string}
            onChange={(x) => setOrc('get_media_payload_code', x)} placeholder="data.get('media', {}).get('payload')" minRows={3} />
        </div>
      )}
      <JsonField label="handler params" value={entry.params ?? {}} onChange={(v) => setField(handler, 'params', v)} rows={5} />
    </>
  )
}

// ---------------------------------------------------------------- Sections
function SectionForm({ sectionKey }: { sectionKey: SectionKey }) {
  const config = useStore((s) => s.config)!
  const setSection = useStore((s) => s.setSection)
  const catalog = useStore((s) => s.catalog)
  const meta = SECTION_META[sectionKey]
  const data = ((config as Record<string, unknown>)[sectionKey] ?? {}) as Record<string, unknown>
  const patch = (p: Record<string, unknown>) => setSection(sectionKey, { ...data, ...p })

  const isResponse = sectionKey === 'inbound_response_config' || sectionKey === 'outbound_response_config'

  return (
    <>
      <Title icon={meta.icon} name={meta.title} sub={meta.hint} />
      {isResponse && (
        <ResponseConfigEditor value={data as ResponseConfig} typeOptions={catalog?.inbound_response_types}
          onChange={(v) => setSection(sectionKey, v as Record<string, unknown>)} />
      )}
      {sectionKey === 'precall_payload_config' && (
        <PrecallPayloadEditor value={data} onChange={(v) => setSection(sectionKey, v as Record<string, unknown>)} />
      )}
      {sectionKey === 'callback_config' && (
        <>
          <CheckField label="requires_conversation_id" checked={!!data.requires_conversation_id} onChange={(b) => patch({ requires_conversation_id: b })} />
          <CheckField label="send_dashboard" checked={!!data.send_dashboard} onChange={(b) => patch({ send_dashboard: b })} />
          <CheckField label="cleanup_queue" checked={!!data.cleanup_queue} onChange={(b) => patch({ cleanup_queue: b })} />
          <JsonField label="field_mapping" value={data.field_mapping ?? {}} onChange={(v) => patch({ field_mapping: v })} rows={6} />
          <JsonField label="db_fields" value={data.db_fields ?? {}} onChange={(v) => patch({ db_fields: v })} rows={5} />
        </>
      )}
      <details className="raw-slice">
        <summary>raw section JSON</summary>
        <JsonField label="" value={data} onChange={(v) => setSection(sectionKey, v as Record<string, unknown>)} rows={10} />
      </details>
    </>
  )
}

// ---------------------------------------------------------------- Outbound API
function ApiForm({ sectionKey }: { sectionKey: SectionKey }) {
  const config = useStore((s) => s.config)!
  const setSection = useStore((s) => s.setSection)
  const catalog = useStore((s) => s.catalog)
  const data = ((config as Record<string, unknown>)[sectionKey] ?? {}) as Record<string, unknown>
  const apiCfg = (data.api_config ?? {}) as ApiConfig
  const auth = (apiCfg.auth ?? {}) as Record<string, unknown>

  const patchApi = (p: Partial<ApiConfig>) => setSection(sectionKey, { ...data, api_config: { ...apiCfg, ...p } })
  const patchAuth = (p: Record<string, unknown>) => patchApi({ auth: { ...auth, ...p } })

  return (
    <>
      <Title icon="api" name="Outbound Call API" sub="REST request that places the call" />
      <TextField label="url" value={String(apiCfg.url ?? '')} onChange={(x) => patchApi({ url: x })} mono placeholder="https://… or {template}" />
      <SelectField label="method" value={String(apiCfg.method ?? 'POST')} options={['GET', 'POST', 'PUT', 'PATCH', 'DELETE']} onChange={(x) => patchApi({ method: x })} allowEmpty={false} />
      <TextField label="retries" value={String(apiCfg.retries ?? '')} onChange={(x) => patchApi({ retries: x ? Number(x) : undefined })} mono />
      <KeyValueEditor label="headers" value={(apiCfg.headers ?? {}) as Record<string, unknown>} onChange={(v) => patchApi({ headers: v })} />

      <div className="insp-section-h">Auth</div>
      <SelectField label="auth.type" value={String(auth.type ?? '')} options={catalog?.auth_types ?? []} onChange={(x) => patchAuth({ type: x })} />
      {(auth.type === 'basic') && (
        <div className="fld-grid">
          <TextField label="username" value={String(auth.username ?? '')} onChange={(x) => patchAuth({ username: x })} mono />
          <TextField label="password" value={String(auth.password ?? '')} onChange={(x) => patchAuth({ password: x })} mono />
        </div>
      )}
      {auth.type === 'bearer' && (
        <TextField label="token" value={String(auth.token ?? '')} onChange={(x) => patchAuth({ token: x })} mono />
      )}
      {auth.type === 'function' && (
        <SelectField label="function" value={String(auth.function ?? '')} options={catalog?.audio_transforms ?? []} onChange={(x) => patchAuth({ function: x })} />
      )}
      {auth.type === 'api' && (
        <JsonField label="auth.request + token_path + cache" value={auth} onChange={(v) => patchApi({ auth: v as ApiConfig['auth'] })} rows={10} />
      )}

      <div className="insp-section-h">Body</div>
      <JsonField label="body" value={apiCfg.body ?? {}} onChange={(v) => patchApi({ body: v as Record<string, unknown> })} rows={7} />

      <details className="raw-slice">
        <summary>full outbound_call_config (config_cls, args_mapping, required_keys…)</summary>
        <JsonField label="" value={data} onChange={(v) => setSection(sectionKey, v as Record<string, unknown>)} rows={14} />
      </details>
    </>
  )
}

// ---------------------------------------------------------------- Full JSON
function FullJson() {
  const config = useStore((s) => s.config)!
  const setConfig = useStore((s) => s.setConfig)
  const [text, setText] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const selected = useStore((s) => s.selected)

  useEffect(() => { setText(JSON.stringify(config, null, 2)); setErr(null) }, [selected]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setText(JSON.stringify(config, null, 2)) }, [config])

  return (
    <>
      {err && <div className="vline err" style={{ marginBottom: 8 }}>⚠ {err}</div>}
      <textarea className="json-editor" value={text} spellCheck={false}
        onChange={(e) => {
          setText(e.target.value)
          try { setConfig(JSON.parse(e.target.value)); setErr(null) } catch (x) { setErr((x as Error).message) }
        }} />
    </>
  )
}
