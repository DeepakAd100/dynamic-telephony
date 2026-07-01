import { create } from 'zustand'
import { api, ApiError } from '../api/client'
import type {
  Catalog,
  HandlerEntry,
  OrchestratorConfig,
  ProviderConfig,
  SectionKey,
  StepEntry,
  ValidationResult,
} from '../types'

interface Toast {
  kind: 'success' | 'error' | 'info'
  message: string
}

interface State {
  providers: string[]
  configs: Record<string, ProviderConfig>
  catalog: Catalog | null
  selected: string | null
  config: ProviderConfig | null // working copy of the selected provider
  selectedNodeId: string | null
  dirty: boolean
  loading: boolean
  saving: boolean
  validation: ValidationResult | null
  toast: Toast | null

  init: () => Promise<void>
  select: (provider: string) => void
  selectNode: (id: string | null) => void
  setConfig: (cfg: ProviderConfig) => void

  // orchestrator field edits (dropdowns + code fields)
  setOrchestrator: (field: keyof OrchestratorConfig, value: unknown) => void

  // pipeline-step edits
  removeStep: (step: string) => void
  addStep: (step: string) => void
  moveStep: (step: string, dir: -1 | 1) => void
  toggleStepEnabled: (step: string) => void
  setStepField: (step: string, field: string, value: unknown) => void
  setEventField: (handler: string, field: string, value: unknown) => void

  // event-handler edits
  addEvent: (handler: string) => void
  removeEvent: (handler: string) => void
  moveEvent: (handler: string, dir: -1 | 1) => void
  toggleEventEnabled: (handler: string) => void

  // config-section edits
  setSection: (key: SectionKey, value: Record<string, unknown>) => void
  ensureSection: (key: SectionKey) => void
  removeSection: (key: SectionKey) => void

  // persistence
  validate: () => Promise<void>
  save: () => Promise<void>
  seed: () => Promise<void>
  clearToast: () => void
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v))
}

const SECTION_TEMPLATES: Record<SectionKey, Record<string, unknown>> = {
  precall_payload_config: {
    call_sid: [{ source: 'query', keys: ['CallSid'] }],
    from_phone: [{ source: 'query', keys: ['From'] }],
    to_phone: [{ source: 'query', keys: ['To'] }],
    direction: [{ source: 'query', keys: ['Direction'] }],
  },
  inbound_response_config: { type: 'xml_raw', context: '' },
  outbound_response_config: { type: 'xml_raw', context: '' },
  callback_config: { field_mapping: {}, db_fields: {}, requires_conversation_id: true },
  outbound_call_config: {
    api_config: { url: 'https://', method: 'POST', headers: { 'Content-Type': 'application/json' }, body: {}, auth: { type: 'basic' } },
  },
}

export const useStore = create<State>((set, get) => ({
  providers: [],
  configs: {},
  catalog: null,
  selected: null,
  config: null,
  selectedNodeId: null,
  dirty: false,
  loading: false,
  saving: false,
  validation: null,
  toast: null,

  async init() {
    set({ loading: true })
    try {
      const [list, catalog] = await Promise.all([api.list(), api.catalog()])
      set({ providers: list.providers, configs: list.configs, catalog, loading: false })
      const first = list.providers.find((p) => !p.startsWith('_')) ?? list.providers[0]
      if (first) get().select(first)
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : String(e)
      set({ loading: false, toast: { kind: 'error', message: `Failed to load: ${msg}` } })
    }
  },

  select(provider) {
    const cfg = get().configs[provider]
    set({
      selected: provider,
      config: cfg ? clone(cfg) : { orchestrator_config: { name: provider } },
      selectedNodeId: 'trigger',
      dirty: false,
      validation: null,
    })
  },

  selectNode(id) {
    set({ selectedNodeId: id })
  },

  setConfig(cfg) {
    set({ config: cfg, dirty: true, validation: null })
  },

  setOrchestrator(field, value) {
    const cfg = clone(get().config!)
    const oc = (cfg.orchestrator_config ??= {})
    if (value === '' || value === undefined || value === null) delete oc[field]
    else (oc as Record<string, unknown>)[field] = value
    get().setConfig(cfg)
  },

  removeStep(step) {
    const cfg = clone(get().config!)
    const oc = (cfg.orchestrator_config ??= {})
    oc.pipeline = (oc.pipeline ?? []).filter((s) => !(s.step === step && !s.core))
    get().setConfig(cfg)
  },

  addStep(step) {
    const cfg = clone(get().config!)
    const oc = (cfg.orchestrator_config ??= {})
    oc.pipeline ??= []
    if (!oc.pipeline.some((s) => s.step === step)) {
      oc.pipeline.push({ step, core: false } as StepEntry)
    }
    get().setConfig(cfg)
    set({ selectedNodeId: `step:${step}` })
  },

  moveStep(step, dir) {
    const cfg = clone(get().config!)
    const list = (cfg.orchestrator_config ??= {}).pipeline ?? []
    swap(list, list.findIndex((s) => s.step === step), dir)
    get().setConfig(cfg)
  },

  toggleStepEnabled(step) {
    const cfg = clone(get().config!)
    const entry = ((cfg.orchestrator_config ??= {}).pipeline ?? []).find((s) => s.step === step)
    if (!entry || entry.core) return
    entry.enabled = entry.enabled === false ? true : false
    get().setConfig(cfg)
  },

  setStepField(step, field, value) {
    const cfg = clone(get().config!)
    const entry = ((cfg.orchestrator_config ??= {}).pipeline ?? []).find((s) => s.step === step)
    if (!entry) return
    if (value === '' || value === undefined || value === null) delete entry[field]
    else entry[field] = value
    get().setConfig(cfg)
  },

  setEventField(handler, field, value) {
    const cfg = clone(get().config!)
    const entry = ((cfg.orchestrator_config ??= {}).event_handlers ?? []).find((h) => h.handler === handler)
    if (!entry) return
    if (value === '' || value === undefined || value === null) delete entry[field]
    else entry[field] = value
    get().setConfig(cfg)
  },

  addEvent(handler) {
    const cfg = clone(get().config!)
    const oc = (cfg.orchestrator_config ??= {})
    oc.event_handlers ??= []
    if (!oc.event_handlers.some((h) => h.handler === handler)) {
      oc.event_handlers.push({ handler, core: false } as HandlerEntry)
    }
    get().setConfig(cfg)
    set({ selectedNodeId: `event:${handler}` })
  },

  removeEvent(handler) {
    const cfg = clone(get().config!)
    const oc = (cfg.orchestrator_config ??= {})
    const entry = (oc.event_handlers ?? []).find((h) => h.handler === handler)
    if (entry?.core) return
    oc.event_handlers = (oc.event_handlers ?? []).filter((h) => h.handler !== handler)
    get().setConfig(cfg)
  },

  moveEvent(handler, dir) {
    const cfg = clone(get().config!)
    const list = (cfg.orchestrator_config ??= {}).event_handlers ?? []
    swap(list, list.findIndex((h) => h.handler === handler), dir)
    get().setConfig(cfg)
  },

  toggleEventEnabled(handler) {
    const cfg = clone(get().config!)
    const entry = ((cfg.orchestrator_config ??= {}).event_handlers ?? []).find((h) => h.handler === handler)
    if (!entry || entry.core) return
    entry.enabled = entry.enabled === false ? true : false
    get().setConfig(cfg)
  },

  setSection(key, value) {
    const cfg = clone(get().config!)
    ;(cfg as Record<string, unknown>)[key] = value
    get().setConfig(cfg)
  },

  ensureSection(key) {
    const cfg = clone(get().config!)
    if (!(cfg as Record<string, unknown>)[key]) {
      ;(cfg as Record<string, unknown>)[key] = clone(SECTION_TEMPLATES[key])
    }
    get().setConfig(cfg)
    set({ selectedNodeId: key === 'outbound_call_config' ? `api:${key}` : `section:${key}` })
  },

  removeSection(key) {
    const cfg = clone(get().config!)
    delete (cfg as Record<string, unknown>)[key]
    get().setConfig(cfg)
    set({ selectedNodeId: null })
  },

  async validate() {
    const { selected, config } = get()
    if (!selected || !config) return
    try {
      const result = await api.validate(selected, config)
      set({
        validation: result,
        toast: {
          kind: result.valid ? 'success' : 'error',
          message: result.valid
            ? `Valid${result.warnings.length ? ` (${result.warnings.length} warning(s))` : ''}`
            : `${result.errors.length} error(s)`,
        },
      })
    } catch (e) {
      set({ toast: { kind: 'error', message: String(e) } })
    }
  },

  async save() {
    const { selected, config } = get()
    if (!selected || !config) return
    set({ saving: true })
    try {
      const res = await api.save(selected, config)
      const configs = { ...get().configs, [selected]: clone(config) }
      set({
        saving: false,
        dirty: false,
        configs,
        toast: {
          kind: 'success',
          message: `Saved${res.warnings?.length ? ` (${res.warnings.length} warning(s))` : ''}`,
        },
      })
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : String(e)
      set({ saving: false, toast: { kind: 'error', message: `Save failed: ${msg}` } })
    }
  },

  async seed() {
    try {
      const res = await api.seed()
      set({ toast: { kind: 'success', message: `Seeded ${res.count} providers` } })
      await get().init()
    } catch (e) {
      set({ toast: { kind: 'error', message: `Seed failed: ${e}` } })
    }
  },

  clearToast() {
    set({ toast: null })
  },
}))

function swap<T>(list: T[], i: number, dir: -1 | 1) {
  const j = i + dir
  if (i < 0 || j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
}

export function orchestrator(cfg: ProviderConfig | null) {
  return cfg?.orchestrator_config ?? {}
}
