import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'footer';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          title="Instalar El Monte Social como app en tu teléfono"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Download className="w-4 h-4 text-[#DC2626] shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Instalar</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 text-slate-700 font-medium hover:text-[#DC2626] underline underline-offset-2 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Instalar app en el teléfono</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Ícono de la app El Monte Social"
                  className="w-12 h-12 rounded-xl border border-slate-200 shrink-0"
                />
                <div>
                  <h2
                    id="pwa-install-title"
                    className="font-display text-lg font-semibold text-slate-900"
                  >
                    Instalar El Monte Social en tu teléfono
                  </h2>
                  <p className="text-xs text-slate-500">
                    Funciona como aplicación independiente y con acceso sin conexión.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía de instalación"
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              {isIOS ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <p className="font-semibold text-slate-900">En iPhone o iPad (Safari)</p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-xs text-slate-500 pt-0.5">1.</span>
                    <span>
                      Toca el botón{' '}
                      <strong className="inline-flex items-center gap-1 font-semibold">
                        Compartir <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                      </strong>{' '}
                      en la barra de Safari.
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-xs text-slate-500 pt-0.5">2.</span>
                    <span>
                      Desliza y elige <strong>Agregar a inicio</strong>.
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-xs text-slate-500 pt-0.5">3.</span>
                    <span>
                      Confirma tocando <strong>Agregar</strong> arriba a la derecha.
                    </span>
                  </p>
                </div>
              ) : isAndroid ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <p className="font-semibold text-slate-900">En Android (Chrome)</p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-xs text-slate-500 pt-0.5">1.</span>
                    <span>
                      Toca el menú{' '}
                      <strong className="inline-flex items-center gap-0.5 font-semibold">
                        ⋮ <MoreVertical className="w-3.5 h-3.5 inline" aria-hidden="true" />
                      </strong>{' '}
                      en la esquina superior derecha del navegador.
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-xs text-slate-500 pt-0.5">2.</span>
                    <span>
                      Selecciona <strong>Instalar aplicación</strong> o{' '}
                      <strong>Agregar a la pantalla principal</strong>.
                    </span>
                  </p>
                </div>
              ) : (
                <>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <p className="font-semibold text-slate-900">Android (Chrome)</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Abre el enlace en Chrome, toca el menú <strong>⋮</strong> y selecciona{' '}
                      <strong>Instalar aplicación</strong> o{' '}
                      <strong>Agregar a la pantalla principal</strong>.
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <p className="font-semibold text-slate-900">iPhone / iPad (Safari)</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Abre el enlace en Safari, toca <strong>Compartir</strong> y elige{' '}
                      <strong>Agregar a inicio</strong>.
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <p className="font-semibold text-slate-900">Computadora (Chrome / Edge)</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Haz clic en el ícono de instalación en la barra de direcciones para abrir
                      El Monte Social en su propia ventana.
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer min-h-[44px]"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
