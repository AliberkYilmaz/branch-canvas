import { useEffect, useState } from 'react';
import { getLatestRelease } from '../services/api';

const INSTALLED_VERSION_KEY = 'cliproxy-installed-version';

function parseVersion(v: string): number[] {
  return v.replace(/^v/, '').split('.').map(Number);
}

function isNewer(latest: string, installed: string): boolean {
  const a = parseVersion(latest);
  const b = parseVersion(installed);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

export default function UpdateBanner() {
  const [release, setRelease] = useState<{ tag: string; url: string } | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    getLatestRelease().then((rel) => {
      if (!rel) return;

      const installed = localStorage.getItem(INSTALLED_VERSION_KEY);

      // If we have a stored version and it's >= latest, nothing to show
      if (installed && !isNewer(rel.tag, installed)) return;

      setRelease(rel);
    });
  }, []);

  if (hidden || !release) return null;

  const installed = localStorage.getItem(INSTALLED_VERSION_KEY);

  const saveAndHide = () => {
    localStorage.setItem(INSTALLED_VERSION_KEY, release.tag);
    setHidden(true);
  };

  const handleDownload = () => {
    window.open(release.url, '_blank');
    saveAndHide();
  };

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2 rounded-lg bg-amber-900/90 border border-amber-700 text-amber-200 text-sm shadow-lg backdrop-blur">
      <span>
        CLIProxyAPI <strong>{release.tag}</strong> mevcut
        {installed && <span className="text-amber-400/70 ml-1">(şu an: {installed})</span>}
      </span>
      <button
        onClick={handleDownload}
        className="px-2 py-0.5 rounded bg-amber-700 hover:bg-amber-600 text-white text-xs font-medium transition-colors"
      >
        İndir
      </button>
      <button
        onClick={saveAndHide}
        className="px-2 py-0.5 rounded bg-transparent hover:bg-amber-800 text-amber-300 text-xs font-medium border border-amber-600 transition-colors"
      >
        Güncelim
      </button>
    </div>
  );
}
