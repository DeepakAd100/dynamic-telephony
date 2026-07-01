import type { SectionKey } from './types'

// ----------------------------------------------------------------------------
// Node "kinds" rendered on the canvas. Mirrors the reference builder's
// ChatFlowWidgetTypes registry, but mapped onto the telephony config model.
// ----------------------------------------------------------------------------
export type NodeKind =
  | 'trigger' // inbound detection (detect_condition) — flow start
  | 'group' // parent container lane (pipeline / events / inbound / outbound / callback)
  | 'step' // a setup-pipeline step
  | 'event' // a media-loop event handler
  | 'code' // a custom-code field (extract_ids / media payload)
  | 'section' // a config section rendered as a form (precall / inbound / outbound responses / callback)
  | 'api' // the outbound_call_config API request

export type GroupKind = 'inbound' | 'pipeline' | 'events' | 'outbound' | 'callback'

export interface GroupDef {
  kind: GroupKind
  title: string
  icon: string // icon-name key (see src/icons.tsx)
  accent: string // css var name for the lane accent
  hint: string
}

// The five lanes (parent groups). Order top→bottom on the canvas.
export const GROUPS: GroupDef[] = [
  { kind: 'inbound', title: 'Inbound', icon: 'inbound', accent: '#5aa9ff', hint: 'incoming call → detection & precall' },
  { kind: 'pipeline', title: 'Setup Pipeline', icon: 'pipeline', accent: '#f0a35e', hint: 'ordered setup steps run once per call' },
  { kind: 'events', title: 'Media Loop · Events', icon: 'events', accent: '#9a6cff', hint: 'per-frame event handlers' },
  { kind: 'outbound', title: 'Outbound', icon: 'outbound', accent: '#39d39f', hint: 'place call → REST/API request' },
  { kind: 'callback', title: 'Callback', icon: 'callback', accent: '#ff6c8c', hint: 'status callback → postcall' },
]

// Section → which lane it lives in + display.
export const SECTION_META: Record<SectionKey, { lane: GroupKind; title: string; icon: string; hint: string }> = {
  precall_payload_config: { lane: 'inbound', title: 'Precall Payload', icon: 'section', hint: 'extract ids from inbound webhook' },
  inbound_response_config: { lane: 'inbound', title: 'Inbound Response', icon: 'inbound', hint: 'XML / redirect returned to provider' },
  outbound_response_config: { lane: 'outbound', title: 'Outbound Response', icon: 'outbound', hint: 'response for outbound webhook' },
  outbound_call_config: { lane: 'outbound', title: 'Outbound Call API', icon: 'api', hint: 'url / method / headers / body / auth' },
  callback_config: { lane: 'callback', title: 'Callback Config', icon: 'callback', hint: 'field mapping → db / dashboard' },
}

// Custom-code fields on orchestrator_config that get their own node + editor.
export interface CodeFieldDef {
  field: 'detect_condition' | 'extract_ids_code' | 'get_media_payload_code'
  title: string
  lane: GroupKind
  language: 'python' | 'expr'
  hint: string
}
export const CODE_FIELDS: CodeFieldDef[] = [
  { field: 'detect_condition', title: 'Detect Condition', lane: 'inbound', language: 'expr', hint: 'expression: which provider owns this start frame' },
  { field: 'extract_ids_code', title: 'Extract IDs', lane: 'pipeline', language: 'python', hint: 'pull call_sid / ids out of the start payload' },
  { field: 'get_media_payload_code', title: 'Media Payload', lane: 'events', language: 'expr', hint: 'extract audio bytes from a media frame' },
]

// ---- Palette categories (left "Add" panel), mirrors menuItems[] ----
export interface PaletteItem {
  id: string
  label: string
  icon: string
  // what adding it does:
  action:
    | { type: 'step'; step?: string } // add a setup step (step set => specific, else custom)
    | { type: 'event'; handler?: string }
    | { type: 'custom-code' } // add a custom-code step
    | { type: 'api' } // jump to outbound API editor
}

export interface PaletteCategory {
  label: string
  icon: string
  items: PaletteItem[]
}

// Static categories; the dynamic step/event lists are merged in at render time.
export const PALETTE_BASE: PaletteCategory[] = [
  {
    label: 'Integrations',
    icon: 'integrations',
    items: [
      { id: 'custom-fn', label: 'Custom Function', icon: 'custom-fn', action: { type: 'custom-code' } },
      { id: 'api-request', label: 'API Request (outbound)', icon: 'api-request', action: { type: 'api' } },
    ],
  },
]
