import { useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import { SECTION_META } from '../nodeTypes'
import type { SectionKey } from '../types'
import { Icon } from '../icons'

export default function Sidebar() {
  const providers = useStore((s) => s.providers)
  const selected = useStore((s) => s.selected)
  const select = useStore((s) => s.select)
  const config = useStore((s) => s.config)
  const catalog = useStore((s) => s.catalog)
  const addStep = useStore((s) => s.addStep)
  const addEvent = useStore((s) => s.addEvent)
  const ensureSection = useStore((s) => s.ensureSection)
  const selectNode = useStore((s) => s.selectNode)
  const [q, setQ] = useState('')

  const filtered = useMemo(
    () => providers.filter((p) => p.toLowerCase().includes(q.toLowerCase())),
    [providers, q],
  )

  const oc = config?.orchestrator_config ?? {}
  const haveSteps = new Set((oc.pipeline ?? []).map((s) => s.step))
  const haveEvents = new Set((oc.event_handlers ?? []).map((h) => h.handler))
  const addableSteps = (catalog?.setup_steps ?? []).filter((s) => !haveSteps.has(s.step))
  const addableEvents = (catalog?.media_handlers ?? []).filter((h) => !haveEvents.has(h))
  const missingSections = (Object.keys(SECTION_META) as SectionKey[]).filter(
    (k) => !(config as Record<string, unknown> | null)?.[k],
  )

  return (
    <aside className="sidebar">
      <div className="section-title">Providers</div>
      <input className="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="list providers">
        {filtered.map((p) => (
          <div key={p} className={`prov ${p === selected ? 'active' : ''} ${p.startsWith('_') ? 'reserved' : ''}`} onClick={() => select(p)}>
            <span className="dot" />{p}
          </div>
        ))}
        {!filtered.length && <div className="muted-note">No providers</div>}
      </div>

      {config && (
        <div className="palette">
          <Cat label="Integrations" icon="integrations">
            <PItem icon="custom-fn" label="Custom Function" hint="edit extract_ids code"
              onClick={() => { addStep('extract_ids'); selectNode('step:extract_ids') }} />
            <PItem icon="api-request" label="API Request" hint="outbound call REST"
              onClick={() => ensureSection('outbound_call_config')} />
          </Cat>

          <Cat label="Pipeline steps" icon="pipeline" count={addableSteps.length}>
            {addableSteps.map((s) => (
              <PItem key={s.step} icon="step" label={s.step} hint={s.description} onClick={() => addStep(s.step)} />
            ))}
            {!addableSteps.length && <div className="muted-note">all steps added</div>}
          </Cat>

          <Cat label="Media events" icon="events" count={addableEvents.length}>
            {addableEvents.map((h) => (
              <PItem key={h} icon="event" label={h} onClick={() => addEvent(h)} />
            ))}
            {!addableEvents.length && <div className="muted-note">all events added</div>}
          </Cat>

          <Cat label="Config sections" icon="sections" count={missingSections.length}>
            {missingSections.map((k) => (
              <PItem key={k} icon={SECTION_META[k].icon} label={SECTION_META[k].title} hint={SECTION_META[k].hint} onClick={() => ensureSection(k)} />
            ))}
            {!missingSections.length && <div className="muted-note">all sections present</div>}
          </Cat>
        </div>
      )}
    </aside>
  )
}

function Cat({ label, icon, count, children }: { label: string; icon: string; count?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="cat">
      <button className="cat-head" onClick={() => setOpen((o) => !o)}>
        <span className="cat-caret"><Icon name={open ? 'caret-down' : 'caret-right'} size={12} /></span>
        <span className="cat-ico"><Icon name={icon} size={14} /></span>
        <span className="cat-label">{label}</span>
        {count !== undefined && <span className="cat-count">{count}</span>}
      </button>
      {open && <div className="cat-body">{children}</div>}
    </div>
  )
}

function PItem({ icon, label, hint, onClick }: { icon: string; label: string; hint?: string; onClick: () => void }) {
  return (
    <button className="palette-item" title={hint} onClick={onClick}>
      <span className="pi-ico"><Icon name={icon} size={14} /></span>
      <span className="pi-label">{label}</span>
      <span className="pi-add"><Icon name="add" size={13} /></span>
    </button>
  )
}
