import { Award, X } from 'lucide-react';
import { useState } from 'react';
import { AwardDefinition } from '../types/wellness';

interface AwardToastProps {
  awards: AwardDefinition[];
  onDismiss: (awardId: string) => void;
  onViewAwards: () => void;
}

export function AwardToast({ awards, onDismiss, onViewAwards }: AwardToastProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  if (awards.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:w-96 z-50 flex flex-col gap-3"
      aria-live="polite"
    >
      {awards.map((award) => (
        <div
          key={award.id}
          className="bg-white border border-amber-300 rounded-2xl p-4 shadow-lg flex items-center gap-4"
        >
          <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center border border-slate-200">
            {!imgErrors[award.id] ? (
              <img
                src={award.image}
                alt={award.title}
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((prev) => ({ ...prev, [award.id]: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <Award className="w-7 h-7 text-amber-600" aria-hidden="true" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-amber-700">
              Nuevo premio desbloqueado · +{award.points} pts
            </p>
            <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
              {award.title}
            </p>
            <button
              type="button"
              onClick={() => {
                onViewAwards();
                onDismiss(award.id);
              }}
              className="mt-1 text-xs font-medium text-emerald-700 hover:underline whitespace-nowrap"
            >
              Ver vitrina de premios
            </button>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(award.id)}
            aria-label="Cerrar notificación de premio"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
