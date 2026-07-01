import { useStore } from '../store/useStore'

export default function Topbar() {
  const selected = useStore((s) => s.selected)
  const dirty = useStore((s) => s.dirty)
  const saving = useStore((s) => s.saving)
  const validate = useStore((s) => s.validate)
  const save = useStore((s) => s.save)
  const seed = useStore((s) => s.seed)

  return (
    <header className="topbar">
      <div className="brand">
        <div className="logo">☎</div>
        <div>
          Telephony Studio
          <br />
          <small>dynamic config builder</small>
        </div>
      </div>

      {selected && (
        <span className="pill" style={{ color: 'var(--text)' }}>
          {selected}
        </span>
      )}
      {selected && <span className={`pill ${dirty ? 'dirty' : 'clean'}`}>{dirty ? '● unsaved' : '✓ saved'}</span>}

      <div className="spacer" />

      <button className="ghost" onClick={seed} title="Import bundled JSON config into the DB">
        Seed DB
      </button>
      <button className="ghost" disabled={!selected} onClick={validate}>
        Validate
      </button>
      <button className="primary" disabled={!selected || saving} onClick={save}>
        {saving ? <span className="spin">⟳</span> : 'Save'}
      </button>
    </header>
  )
}
