import { useState } from 'react';
import CreateLink from './components/CreateLink';
import LinkList from './components/LinkList';

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <main className="container">
      <header className="hero">
        <p className="eyebrow">LINK MANAGEMENT, MADE SIMPLE</p>
        <h1 id="top">Short links.<br /><span>Clear insights.</span></h1>
        <p className="hero-copy">Create memorable links and see how they perform, all in one place.</p>
      </header>
      <CreateLink onCreated={() => setRefreshKey((k) => k + 1)} />
      <LinkList refreshKey={refreshKey} />
      <footer className="footer">A little less link. A lot more insight.</footer>
    </main>
  );
}
