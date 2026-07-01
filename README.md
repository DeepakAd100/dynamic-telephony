# Telephony Studio

A visual, n8n-style config builder for the **dynamic telephony** system, built with
**Vite + React + TypeScript + React Flow (@xyflow/react)**. It renders each
provider's setup pipeline + media-loop handlers as an interactive graph and edits
the unified `provider_configs` document, talking to the **vb_platform** Config
Admin API.

## Prerequisites
1. **Backend running** — vb_platform with the config-admin router:
   ```bash
   cd ../vb_platform
   uvicorn app:app --port 8000 --reload
   ```
   (Optional, first time) seed Mongo from the bundled JSON via the UI's **Seed DB**
   button, or `POST /telephony/configs/seed`.

## Run the UI
```bash
npm install
npm run dev      # http://localhost:5173
```
Vite proxies `/telephony/*` → `http://localhost:8000` (override with
`VITE_API_TARGET`), so no CORS setup is needed.

## Features
- **Provider explorer + categorized palette** (left): Integrations (Custom
  Function, API Request), Pipeline steps, Media events, Config sections — click to
  add to the current provider.
- **Hierarchical canvas** (center): the config is grouped into **parent lanes** —
  `Inbound`, `Setup Pipeline`, `Media Loop · Events`, `Outbound`, `Callback`. Each
  lane has its own **＋ Add** popover. Child nodes (steps / events / sections / the
  outbound API) live inside their lane. **Core** items are locked 🔒; **optional**
  ones can be reordered (←/→), enabled/disabled (◉/○), or removed (×).
- **Per-node inspector** (right), form-driven by node type:
  - **Trigger** — name, audio formats, event-name overrides, and a **code editor**
    for `detect_condition`.
  - **Step** — core/enabled, `after`, params; `extract_ids` gets a Python
    **code editor** for `extract_ids_code`.
  - **Event** — core/enabled; `media` gets a code editor for `get_media_payload_code`.
  - **Sections** — typed forms for inbound/outbound responses (type + XML context),
    precall payload (key/value), callback (toggles + field maps).
  - **Outbound Call API** — `url` / `method` / `headers` / `body` + an **auth**
    builder (basic / bearer / api / function), with the full
    `outbound_call_config` available as raw JSON.
  - **Full JSON** tab for the whole config.
- **Validate** / **Save** (to Mongo) / **Seed DB** in the top bar; dirty-state pill.
- MiniMap, zoom/pan controls, dotted background, animated edges, dark theme.

> The code editors are a dependency-free monospace editor (line gutter +
> tab-to-indent). When this moves into `kapture-vitos`, swap `CodeEditor` for the
> Monaco editor that project already bundles.

## Structure
```
src/
  api/client.ts          fetch wrapper + typed calls to /telephony/configs
  store/useStore.ts      zustand: providers, catalog, working config, edits, save
  lib/graph.ts           config -> React Flow nodes/edges
  components/
    Topbar / Sidebar / FlowCanvas / StudioNode / Inspector
  types.ts               config + API response types
```

## Next steps
- Swap the in-house `CodeEditor` for Monaco (when integrated into kapture-vitos).
- Telephony-side catalog (auth types, `config_keys`) for even richer outbound editing.
- Drag-and-drop step insertion across lanes; diff/version history.
