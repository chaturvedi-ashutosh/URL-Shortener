import { useState } from 'react';
import CreateLink from './components/CreateLink';
import LinkList from './components/LinkList';

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="container">
      <h1>URL Shortener</h1>
      <CreateLink onCreated={() => setRefreshKey((k) => k + 1)} />
      <LinkList refreshKey={refreshKey} />
    </div>
  );
}
