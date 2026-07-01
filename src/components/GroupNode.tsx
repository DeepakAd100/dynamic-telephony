import { useState } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { StudioNodeData } from '../lib/graph'
import { useStore } from '../store/useStore'
import { SECTION_META, type GroupKind } from '../nodeTypes'
import type { SectionKey } from '../types'
import { Icon } from '../icons'

// Which "add" actions a lane offers + the items it can add.
function useAddables(groupKind: GroupKind) {
  const config = useStore((s) => s.config)
  const catalog = useStore((s) => s.catalog)
  const oc = config?.orchestrator_config ?? {}

  if (groupKind === 'pipeline') {
    const have = new Set((oc.pipeline ?? []).map((s) => s.step))
    return {
      label: 'step',
      items: (catalog?.setup_steps ?? [])
        .filter((s) => !have.has(s.step))
        .map((s) => ({ id: s.step, label: s.step, hint: s.description })),
    }
  }
  if (groupKind === 'events') {
    const have = new Set((oc.event_handlers ?? []).map((h) => h.handler))
    return {
      label: 'event',
      items: (catalog?.media_handlers ?? [])
        .filter((h) => !have.has(h))
        .map((h) => ({ id: h, label: h, hint: 'media-loop event handler' })),
    }
  }
  // section lanes
  const sectionKeys = (Object.keys(SECTION_META) as SectionKey[]).filter(
    (k) => SECTION_META[k].lane === groupKind,
  )
  return {
    label: 'section',
    items: sectionKeys
      .filter((k) => !(config as Record<string, unknown> | null)?.[k])
      .map((k) => ({ id: k, label: SECTION_META[k].title, hint: SECTION_META[k].hint })),
  }
}

export default function GroupNode({ data }: NodeProps) {
  const d = data as StudioNodeData
  const groupKind = d.groupKind as GroupKind
  const [open, setOpen] = useState(false)
  const addStep = useStore((s) => s.addStep)
  const addEvent = useStore((s) => s.addEvent)
  const ensureSection = useStore((s) => s.ensureSection)
  const { label: addLabel, items } = useAddables(groupKind)

  const onAdd = (id: string) => {
    if (addLabel === 'step') addStep(id)
    else if (addLabel === 'event') addEvent(id)
    else ensureSection(id as SectionKey)
    setOpen(false)
  }

  return (
    <div className={`group-lane lane-${groupKind}`} style={{ ['--accent' as string]: d.accent }}>
      <Handle type="target" position={Position.Top} className="lane-handle" />
      <div className="lane-header">
        <span className="lane-ico"><Icon name={groupKind} size={17} /></span>
        <span className="lane-title">{d.label}</span>
        <span className="lane-count">{d.count ?? 0}</span>
        <span className="lane-hint">{d.description}</span>
        <div className="lane-add-wrap">
          <button
            className="lane-add"
            disabled={!items.length}
            title={items.length ? `Add ${addLabel}` : `No more ${addLabel}s to add`}
            onClick={(e) => {
              e.stopPropagation()
              setOpen((o) => !o)
            }}
          >
            <Icon name="add" size={13} /> {addLabel}
          </button>
          {open && (
            <div className="lane-pop" onMouseLeave={() => setOpen(false)}>
              {items.map((it) => (
                <button key={it.id} className="lane-pop-item" title={it.hint} onClick={() => onAdd(it.id)}>
                  <span>{it.label}</span>
                  {it.hint && <em>{it.hint}</em>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {!d.count && <div className="lane-empty">empty — click ＋ {addLabel} to add</div>}
      <Handle type="source" position={Position.Bottom} className="lane-handle" />
    </div>
  )
}
