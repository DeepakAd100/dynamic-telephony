import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { StudioNodeData } from '../lib/graph'
import { useStore } from '../store/useStore'
import { Icon } from '../icons'

export default function StudioNode({ id, data, selected }: NodeProps) {
  const d = data as StudioNodeData
  const selectNode = useStore((s) => s.selectNode)
  const selectedNodeId = useStore((s) => s.selectedNodeId)
  const removeStep = useStore((s) => s.removeStep)
  const moveStep = useStore((s) => s.moveStep)
  const toggleStepEnabled = useStore((s) => s.toggleStepEnabled)
  const removeEvent = useStore((s) => s.removeEvent)
  const moveEvent = useStore((s) => s.moveEvent)
  const toggleEventEnabled = useStore((s) => s.toggleEventEnabled)
  const removeSection = useStore((s) => s.removeSection)

  const isStep = d.kind === 'step'
  const isEvent = d.kind === 'event'
  const isCore = !!d.core
  const disabled = d.enabled === false
  const picked = selectedNodeId === id

  const stop = (e: React.MouseEvent) => e.stopPropagation()

  return (
    <div
      className={`studio-node nk-${d.kind} ${selected || picked ? 'selected' : ''} ${disabled ? 'is-disabled' : ''}`}
      style={{ ['--accent' as string]: d.accent ?? '#39425a' }}
      onClick={() => selectNode(id)}
    >
      <Handle type="target" position={Position.Left} className="dot-handle" />

      <div className="sn-head">
        <span className="sn-ico"><Icon name={d.kind} size={14} /></span>
        <span className="sn-title">{d.label}</span>
        {(isStep || isEvent) &&
          (isCore ? <span className="badge core">core</span> : <span className="badge opt">opt</span>)}
        {d.hasCode && <span className="badge code" title="has custom code"><Icon name="code" size={11} /></span>}
      </div>

      {d.description ? <div className="sn-desc">{d.description}</div> : null}

      <div className="sn-actions" onClick={stop}>
        {isCore && <span className="lock" title="core — locked"><Icon name="lock" size={13} /></span>}
        {isStep && !isCore && (
          <>
            <button title="move left" onClick={() => moveStep(d.label, -1)}><Icon name="arrow-left" size={13} /></button>
            <button title="move right" onClick={() => moveStep(d.label, 1)}><Icon name="arrow-right" size={13} /></button>
            <button title={disabled ? 'enable' : 'disable'} onClick={() => toggleStepEnabled(d.label)}><Icon name={disabled ? 'off' : 'on'} size={13} /></button>
            <button title="remove" className="danger" onClick={() => removeStep(d.label)}><Icon name="remove" size={13} /></button>
          </>
        )}
        {isEvent && !isCore && (
          <>
            <button title="move left" onClick={() => moveEvent(d.handler!, -1)}><Icon name="arrow-left" size={13} /></button>
            <button title="move right" onClick={() => moveEvent(d.handler!, 1)}><Icon name="arrow-right" size={13} /></button>
            <button title={disabled ? 'enable' : 'disable'} onClick={() => toggleEventEnabled(d.handler!)}><Icon name={disabled ? 'off' : 'on'} size={13} /></button>
            <button title="remove" className="danger" onClick={() => removeEvent(d.handler!)}><Icon name="remove" size={13} /></button>
          </>
        )}
        {(d.kind === 'section' || d.kind === 'api') && (
          <button title="remove section" className="danger" onClick={() => removeSection(d.sectionKey!)}><Icon name="remove" size={13} /></button>
        )}
      </div>

      <Handle type="source" position={Position.Right} className="dot-handle" />
    </div>
  )
}
