// ---- Config shapes (the unified per-provider telephony config) ----
export interface StepEntry {
  step: string
  core?: boolean
  enabled?: boolean
  after?: string
  params?: Record<string, unknown>
  [k: string]: unknown
}

export interface HandlerEntry {
  handler: string
  core?: boolean
  enabled?: boolean
  [k: string]: unknown
}

export interface AuthConfig {
  type?: 'basic' | 'bearer' | 'api' | 'function' | 'url_embedded' | string
  username?: string
  password?: string
  token?: string
  function?: string
  request?: ApiConfig
  token_path?: string
  header?: Record<string, string>
  cache?: Record<string, unknown>
  [k: string]: unknown
}

export interface ApiConfig {
  url?: string
  method?: string
  headers?: Record<string, string>
  query?: Record<string, unknown>
  body?: Record<string, unknown>
  auth?: AuthConfig
  retries?: number
  response?: Record<string, unknown>
  [k: string]: unknown
}

export interface OrchestratorConfig {
  name?: string
  detect_condition?: string
  extract_ids_code?: string
  get_media_payload_code?: string
  audio_format?: string
  transcriber_audio_transform?: string
  recording_audio_format?: string
  has_start_frame?: boolean
  start_event?: string
  media_event?: string
  stop_event?: string
  mark_event?: string
  fill_silence_gaps?: boolean
  pipeline?: StepEntry[]
  event_handlers?: HandlerEntry[]
  [k: string]: unknown
}

// A single extraction rule: pull these keys from the given request source.
export interface PayloadRule {
  source: string
  keys: string[]
}
// precall_payload_config maps each target field (call_sid, from_phone, …) to an
// ordered list of rules (first match wins).
export type PrecallPayloadConfig = Record<string, PayloadRule[]>

// ---- Inbound / outbound response config ----
// A context variable is resolved at request time from one of several sources.
export interface ContextRule {
  from: string // env | payload | query | raw_body | dynamic_url | dynamic_outbound_url | function
  key?: string // for env / payload / query
  name?: string // for function
  args?: unknown[] // for function
  [k: string]: unknown
}
// A single match test inside a conditional rule's `if` block.
export interface ResponseCondition {
  source: string // payload | query | body_json | raw_body
  key: string
  equals: string | null
}
// One conditional template: if the `if` block matches, its xml is used.
export interface ResponseRule {
  if?: { any?: ResponseCondition[]; all?: ResponseCondition[] }
  xml: string
}
export interface ResponseConfig {
  type?: string // xml_raw | xml_raw_conditional | json_redirect
  media_type?: string
  xml?: string // xml_raw
  templates?: { default?: string; rules?: ResponseRule[] } // xml_raw_conditional
  context?: Record<string, ContextRule>
  [k: string]: unknown
}

export interface ProviderConfig {
  orchestrator_config?: OrchestratorConfig
  precall_payload_config?: PrecallPayloadConfig
  inbound_response_config?: ResponseConfig
  outbound_response_config?: ResponseConfig
  callback_config?: Record<string, unknown>
  outbound_call_config?: Record<string, unknown>
  enabled?: boolean
  [k: string]: unknown
}

// Section keys that show up as their own nodes/forms.
export type SectionKey =
  | 'precall_payload_config'
  | 'inbound_response_config'
  | 'outbound_response_config'
  | 'callback_config'
  | 'outbound_call_config'

// ---- API responses ----
export interface Catalog {
  setup_steps: { step: string; description: string }[]
  media_handlers: string[]
  audio_transforms: string[]
  auth_types: string[]
  audio_formats: string[]
  recording_audio_formats: string[]
  inbound_response_types: string[]
}

export interface DescribeStep {
  step: string
  core: boolean
  removable: boolean
  enabled: boolean
  source: string
  description?: string
  after?: string | null
}

export interface DescribeHandler {
  handler: string
  core: boolean
  removable: boolean
  enabled: boolean
  description?: string
}

export interface DescribeResponse {
  setup: {
    call_type: string
    effective_order: string[]
    steps: DescribeStep[]
    available_steps: { step: string; description: string }[]
  }
  events: {
    handlers: DescribeHandler[]
    available_handlers: string[]
  }
}

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}
