import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="px-3 py-1.5 text-xs font-medium text-[#1E4D7B] bg-[#E9F0F7] hover:bg-[#DAE5F1] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-ring"
      >
        <Download className="w-3.5 h-3.5" />
        Instalar app
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14181F]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white border border-[#DFE3EA] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <h3
                id="install-guide-title"
                className="font-display text-xl font-medium text-[#14181F]"
              >
                {isIOS ? 'Instalar en iPhone o iPad' : 'Instalar Armonía desde Google Chrome'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-[#6E7784] hover:text-[#14181F] rounded cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm text-[#525A66] leading-relaxed space-y-2 list-decimal list-inside">
                <li>Pulsa el botón <strong className="text-[#14181F]">Compartir</strong> en la barra de Safari.</li>
                <li>Desplázate y elige <strong className="text-[#14181F]">Añadir a pantalla de inicio</strong>.</li>
                <li>Confirma con <strong className="text-[#14181F]">Añadir</strong> para abrirla como aplicación sin conexión.</li>
              </ol>
            ) : (
              <ol className="text-sm text-[#525A66] leading-relaxed space-y-2 list-decimal list-inside">
                <li>Abre la URL pública de <strong className="text-[#14181F]">Armonía</strong> directamente en Google Chrome (fuera de esta vista previa integrada).</li>
                <li>En computadora, pulsa el icono de <strong className="text-[#14181F]">Instalar</strong> en la barra de direcciones. En Android, abre el menú <strong className="text-[#14181F]">⋮</strong> y toca <strong className="text-[#14181F]">Instalar aplicación</strong>.</li>
                <li>Una vez instalada, funcionará en ventana propia y sin conexión.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#1E4D7B] hover:bg-[#173D61] py-2 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
