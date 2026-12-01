import { Check, Copy, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [inIframe, setInIframe] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      setInIframe(window.self !== window.top);
      setCurrentUrl(window.location.origin);
    } catch {
      setInIframe(true);
    }
  }, []);

  if (isInstalled || dismissed) {
    return null;
  }

  const handleCopyUrl = async () => {
    const urlToCopy = currentUrl || window.location.href;
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setShowGuide(true);
    }
  };

  return (
    <>
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-emerald-600" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">
              Acceso directo en tu pantalla de inicio
            </p>
            <p className="text-xs text-slate-500">
              {isInstallable
                ? 'Instalá Mis Metas como aplicación para abrirla con un toque.'
                : inIframe
                ? 'Copiá el enlace y abrilo en una pestaña nueva de Chrome para crear el ícono.'
                : 'Agregá el ícono de Mis Metas desde el menú de tu navegador.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold whitespace-nowrap"
            >
              Instalar app
            </button>
          ) : inIframe ? (
            <>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{copied ? 'Enlace copiado' : 'Copiar enlace'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-medium whitespace-nowrap"
              >
                Ver pasos
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold whitespace-nowrap"
            >
              Cómo crear el ícono
            </button>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Ocultar aviso de instalación"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="pwa-guide-title" className="font-display text-lg font-semibold text-slate-900">
                Crear ícono en tu celular
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {currentUrl && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500">Enlace de la app:</p>
                <input
                  type="text"
                  readOnly
                  value={currentUrl}
                  onFocus={(e) => e.target.select()}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-800"
                />
              </div>
            )}

            {isIOS ? (
              <ol className="text-sm text-slate-600 space-y-2 list-decimal list-inside">
                <li>Pegá el enlace en una pestaña nueva de <strong>Safari</strong>.</li>
                <li>Tocá el botón <strong>Compartir</strong> (cuadrado con flecha hacia arriba).</li>
                <li>Elegí <strong>Agregar a inicio</strong> y tocá <strong>Agregar</strong>.</li>
              </ol>
            ) : (
              <ol className="text-sm text-slate-600 space-y-2 list-decimal list-inside">
                <li>Abrí una <strong>pestaña nueva</strong> en Chrome y pegá el enlace (o usá el enlace compartido de AI Studio).</li>
                <li>Cuando cargue <strong>Mis Metas</strong> sola en pantalla completa, tocá el botón <strong>Instalar app</strong> o entrá en el menú (⋮) &gt; <strong>Compartir</strong> &gt; <strong>Agregar a pantalla principal</strong>.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-sm font-medium"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
