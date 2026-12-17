export const ADSENSE_CLIENT_ID = (import.meta.env.VITE_ADSENSE_CLIENT_ID as string | undefined)?.trim() || '';
export const ADSENSE_SLOT_HEADER = (import.meta.env.VITE_ADSENSE_SLOT_HEADER as string | undefined)?.trim() || '';
export const ADSENSE_SLOT_STAGE = (import.meta.env.VITE_ADSENSE_SLOT_STAGE as string | undefined)?.trim() || '';

export const isAdSenseConfigured = Boolean(ADSENSE_CLIENT_ID && ADSENSE_CLIENT_ID.startsWith('ca-pub-'));

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    adBreak?: (options: Record<string, unknown>) => void;
    adConfig?: (options: Record<string, unknown>) => void;
  }
}

let scriptLoaded = false;

export function ensureAdSenseScriptLoaded(): Promise<boolean> {
  if (!isAdSenseConfigured || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (scriptLoaded) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-adsense-client]');
    if (existing) {
      scriptLoaded = true;
      resolve(true);
      return;
    }

    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak =
      window.adBreak ||
      function (o: Record<string, unknown>) {
        window.adsbygoogle?.push(o);
      };
    window.adConfig =
      window.adConfig ||
      function (o: Record<string, unknown>) {
        window.adsbygoogle?.push(o);
      };

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT_ID)}`;
    script.crossOrigin = 'anonymous';
    script.dataset.adsenseClient = ADSENSE_CLIENT_ID;
    script.onload = () => {
      scriptLoaded = true;
      try {
        window.adConfig?.({
          preloadAdBreaks: 'on',
          sound: 'on',
        });
      } catch {
        // Ignore adConfig errors
      }
      resolve(true);
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}
