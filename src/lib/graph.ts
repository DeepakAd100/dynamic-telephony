import type { Edge, Node } from '@xyflow/react'
import type { ProviderConfig, SectionKey } from '../types'
import { GROUPS, SECTION_META, type GroupKind, type NodeKind } from '../nodeTypes'

export interface StudioNodeData {
  label: string
  kind: NodeKind
  groupKind?: GroupKind
  core?: boolean
  enabled?: boolean
  description?: string
  hasCode?: boolean // step/event/trigger carries a custom-code field
  sectionKey?: SectionKey
  step?: string
  handler?: string
  index?: number
  count?: number // child count (group header)
  accent?: string
  [key: string]: unknown
}

// ---- layout constants ----
const CW = 214 // child width
const CH = 96 // child height
const GAP = 28
const HEADER_H = 52
const PAD = 22
const MIN_LANE_W = 560
const LANE_X = 40
const LANE_GAP = 56
const TRIGGER_Y = 36
const FIRST_LANE_Y = 188

type N = Node<StudioNodeData>

export function buildGraph(
  provider: string,
  config: ProviderConfig | null,
): { nodes: N[]; edges: Edge[] } {
  const nodes: N[] = []
  const edges: Edge[] = []
  if (!config) return { nodes, edges }

  const oc = config.orchestrator_config ?? {}
  const pipeline = oc.pipeline ?? []
  const handlers = oc.event_handlers ?? []

  // ---- Trigger (flow start) ----
  nodes.push({
    id: 'trigger',
    type: 'studio',
    position: { x: LANE_X, y: TRIGGER_Y },
    draggable: true,
    data: {
      label: provider,
      kind: 'trigger',
      description: `${oc.audio_format ?? 'audio'} · ${oc.has_start_frame === false ? 'no start frame' : 'start frame'}`,
      hasCode: !!oc.detect_condition,
      accent: '#6c8cff',
    },
  })

  // ---- Build children per lane ----
  const childrenByLane: Record<GroupKind, N[]> = {
    inbound: [],
    pipeline: [],
    events: [],
    outbound: [],
    callback: [],
  }

  // sections that exist on this config, placed in their lane
  ;(Object.keys(SECTION_META) as SectionKey[]).forEach((key) => {
    const meta = SECTION_META[key]
    const present = !!(config as Record<string, unknown>)[key]
    if (key === 'outbound_call_config' && present) {
      childrenByLane[meta.lane].push(child(`api:${key}`, {
        label: meta.title,
        kind: 'api',
        sectionKey: key,
        description: apiSummary(config[key] as Record<string, unknown>),
        accent: laneAccent(meta.lane),
      }))
    } else if (present) {
      childrenByLane[meta.lane].push(child(`section:${key}`, {
        label: meta.title,
        kind: 'section',
        sectionKey: key,
        description: meta.hint,
        accent: laneAccent(meta.lane),
      }))
    }
  })

  // pipeline steps (ordered)
  pipeline.forEach((s, i) => {
    childrenByLane.pipeline.push(child(`step:${s.step}`, {
      label: s.step,
      kind: 'step',
      core: !!s.core,
      enabled: s.enabled !== false,
      index: i,
      hasCode: s.step === 'extract_ids' && !!oc.extract_ids_code,
      accent: laneAccent('pipeline'),
    }))
  })

  // media-loop event handlers
  handlers.forEach((h, i) => {
    childrenByLane.events.push(child(`event:${h.handler}`, {
      label: h.handler,
      kind: 'event',
      core: !!h.core,
      enabled: h.enabled !== false,
      index: i,
      handler: h.handler,
      hasCode: h.handler === 'media' && !!oc.get_media_payload_code,
      accent: laneAccent('events'),
    }))
  })

  // ---- Lay out lanes (groups) vertically; children in a row inside ----
  let y = FIRST_LANE_Y
  const laneCenterY: Partial<Record<GroupKind, number>> = {}
  GROUPS.forEach((g) => {
    const kids = childrenByLane[g.kind]
    const innerW = kids.length ? PAD * 2 + kids.length * CW + (kids.length - 1) * GAP : MIN_LANE_W
    const laneW = Math.max(innerW, MIN_LANE_W)
    const laneH = HEADER_H + (kids.length ? CH : 44) + PAD

    nodes.push({
      id: `group:${g.kind}`,
      type: 'group',
      position: { x: LANE_X, y },
      draggable: true,
      selectable: false,
      style: { width: laneW, height: laneH },
      data: {
        label: g.title,
        kind: 'group',
        groupKind: g.kind,
        description: g.hint,
        accent: g.accent,
        count: kids.length,
      },
    })

    kids.forEach((kid, i) => {
      kid.parentId = `group:${g.kind}`
      kid.extent = 'parent'
      kid.position = { x: PAD + i * (CW + GAP), y: HEADER_H }
      nodes.push(kid)
    })

    laneCenterY[g.kind] = y + laneH / 2
    y += laneH + LANE_GAP
  })

  // ---- Edges ----
  // spine: trigger → inbound → pipeline → events (reading order; subtle dashed)
  spine('trigger', 'group:inbound')
  spine('group:inbound', 'group:pipeline')
  spine('group:pipeline', 'group:events')
  // outbound + callback are independent lanes off the provider (dashed branch)
  spine('trigger', 'group:outbound')
  spine('trigger', 'group:callback')

  // solid execution order between consecutive setup steps
  for (let i = 1; i < pipeline.length; i++) {
    edges.push(flow(`step:${pipeline[i - 1].step}`, `step:${pipeline[i].step}`))
  }

  return { nodes, edges }

  function spine(source: string, target: string) {
    edges.push({
      id: `${source}=>${target}`,
      source,
      target,
      type: 'smoothstep',
      style: { stroke: 'var(--edge)', strokeDasharray: '5 6', strokeWidth: 1.5 },
    })
  }
  function flow(source: string, target: string): Edge {
    return {
      id: `${source}->${target}`,
      source,
      target,
      animated: true,
      style: { stroke: 'var(--edge-flow)', strokeWidth: 2 },
    }
  }
}

function child(id: string, data: StudioNodeData): N {
  return { id, type: 'studio', position: { x: 0, y: 0 }, draggable: false, data }
}

function laneAccent(lane: GroupKind): string {
  return GROUPS.find((g) => g.kind === lane)?.accent ?? '#39425a'
}

function apiSummary(cfg: Record<string, unknown>): string {
  const api = (cfg?.api_config ?? {}) as Record<string, unknown>
  const method = String(api.method ?? 'POST')
  const url = String(api.url ?? '')
  const auth = ((api.auth ?? {}) as Record<string, unknown>).type
  return `${method} ${url.slice(0, 30)}${url.length > 30 ? '…' : ''}${auth ? ` · ${auth}` : ''}`
}
