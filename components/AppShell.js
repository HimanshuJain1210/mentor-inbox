'use client';

// App frame: fixed left sidebar on laptop, bottom tab bar on phone.
// `tabs` = [{ key, label, icon }], `active`, `onSelect`.
// `who` = identity string, `onSignOut` = handler. `title`/`subtitle` for the brand.

export default function AppShell({ title, subtitle, who, onSignOut, tabs = [], active, onSelect, children }) {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true" />
          <div>
            <div className="brand-name">{title}</div>
            <div className="brand-sub">{subtitle}</div>
          </div>
        </div>

        <nav className="nav">
          {tabs.map((t) => (
            <button
              key={t.key}
              className={`nav-item ${active === t.key ? 'is-active' : ''}`}
              onClick={() => onSelect(t.key)}
            >
              <span className="nav-icon" aria-hidden="true">{t.icon}</span>
              <span className="nav-label">{t.label}</span>
            </button>
          ))}
        </nav>

        {who && (
          <div className="sidebar-foot">
            <div className="who-name">{who}</div>
            {onSignOut && <button className="signout" onClick={onSignOut}>Sign out</button>}
          </div>
        )}
      </aside>

      <main className="main">
        <div className="main-inner">{children}</div>
      </main>

      {/* mobile bottom nav */}
      <nav className="tabbar">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={`tabbar-item ${active === t.key ? 'is-active' : ''}`}
            onClick={() => onSelect(t.key)}
          >
            <span className="tabbar-icon" aria-hidden="true">{t.icon}</span>
            <span className="tabbar-label">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
