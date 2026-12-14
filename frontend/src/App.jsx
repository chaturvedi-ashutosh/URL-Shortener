import { useEffect, useState } from 'react';
import { fetchUrls } from './api/urlApi';
import banner from './assets/relay-banner.jpg';
import CreateLink from './components/CreateLink';
import Icon from './components/Icon';
import LinkList from './components/LinkList';
import { formatNumber } from './format';

const navigation = [
  { id: 'overview', label: 'Overview', icon: 'overview' },
  { id: 'create-link', label: 'Create link', icon: 'plus' },
  { id: 'link-library', label: 'Link library', icon: 'link' },
];

function ActivitySummary({ links, error, loading }) {
  const metrics = [
    { label: 'Links in library', value: links?.length, icon: 'link', color: 'violet' },
    { label: 'Clicks on these links', value: links?.reduce((total, link) => total + link.clickCount, 0), icon: 'activity', color: 'mint' },
    { label: 'Custom aliases', value: links?.filter((link) => link.isCustomSlug).length, icon: 'tag', color: 'blue' },
  ];

  return (
    <section className="panel activity-panel" aria-labelledby="activity-heading" aria-busy={loading}>
      <div className="panel-heading">
        <h2 id="activity-heading">Activity summary</h2>
        <p>{error && !links ? 'Link data is unavailable.' : 'Based on your most recent links.'}</p>
      </div>
      <dl className="metrics">
        {metrics.map(({ label, value, icon, color }) => (
          <div key={label} className="metric">
            <span className={`icon-tile icon-tile--${color}`}><Icon name={icon} /></span>
            <dt>{label}</dt>
            <dd>{value === undefined ? <span className="unavailable-value">&ndash;</span> : formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function App() {
  const [activeSection, setActiveSection] = useState(() => window.location.hash.slice(1));
  const [links, setLinks] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshLinks = () => setRefreshKey((key) => key + 1);

  useEffect(() => {
    const updateSection = () => setActiveSection(window.location.hash.slice(1));
    window.addEventListener('hashchange', updateSection);
    return () => window.removeEventListener('hashchange', updateSection);
  }, []);

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setError('');
    fetchUrls(request.signal)
      .then((result) => {
        if (!request.signal.aborted) setLinks(result);
      })
      .catch((err) => {
        if (!request.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [refreshKey]);

  const currentPage = navigation.find((entry) => entry.id === activeSection) ?? navigation[0];

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <a className="brand" href="#overview">
          <span className="brand-mark"><Icon name="link" size={22} /></span>
          <span>Relay</span>
        </a>
        <nav className="sidebar-nav" aria-label="Workspace">
          <p className="nav-label">Workspace</p>
          {navigation.map(({ id, label, icon }) => (
            <a key={id} href={`#${id}`} aria-current={currentPage.id === id ? 'location' : undefined}>
              <Icon name={icon} size={18} />
              <span>{label}</span>
            </a>
          ))}
        </nav>
      </aside>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="breadcrumb">
            <span>Workspace</span>
            <Icon name="chevron-right" size={14} />
            <strong>{currentPage.label}</strong>
          </div>
          <a className="button button-primary topbar-action" href="#create-link" onClick={focusDestination}>
            <Icon name="plus" size={17} /> New link
          </a>
        </div>
      </header>
      <main id="main-content" className="main-content" tabIndex={-1}>
        <section id="overview" className="hero" aria-labelledby="page-title">
          <img className="hero-art" src={banner} width="960" height="640" alt="" />
          <div className="hero-copy">
            <h1 id="page-title">Link overview</h1>
            <p>Create short links, organize them in one place, and see how they perform.</p>
          </div>
        </section>
        <div className="overview-grid">
          <CreateLink onCreated={refreshLinks} />
          <ActivitySummary links={links} error={error} loading={loading} />
        </div>
        <LinkList links={links} loading={loading} error={error} onRefresh={refreshLinks} onCreate={focusDestination} />
      </main>
    </div>
  );
}

function focusDestination(event) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  window.requestAnimationFrame(() => {
    document.getElementById('long-url')?.focus({ preventScroll: true });
  });
}
