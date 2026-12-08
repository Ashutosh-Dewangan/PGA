import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#201B2B]/45 backdrop-blur-sm animate-[fadeIn_0.15s_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pga-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} rounded-2xl bg-white/95 dark:bg-[#2B2338] border border-[#C8A8E9]/30 shadow-xl p-6 text-[#483957] dark:text-[#F4E7F8] max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-[#C8A8E9]/20">
          <h2 id="pga-modal-title" className="text-lg font-extrabold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-[#8E7E98] hover:text-[#483957] dark:hover:text-white hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B] transition"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default Modal;
