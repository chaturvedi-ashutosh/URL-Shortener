import { useEffect, useState } from 'react';
import Icon from './Icon';

export default function CopyButton({ value, label = 'Copy link', description = label, onError }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onError('');
    } catch {
      setCopied(false);
      onError('Clipboard access is unavailable. You can copy the link address from its context menu.');
    }
  }

  return (
    <button className="button button-secondary copy-button" type="button" onClick={copy} aria-label={copied ? 'Link copied' : description}>
      <Icon name={copied ? 'check' : 'copy'} size={15} />
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  );
}
