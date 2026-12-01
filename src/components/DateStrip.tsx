import { formatShortDay, getRecentDateKeys } from '../utils/wellnessMath';

interface DateStripProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
}

export function DateStrip({ selectedDate, onSelectDate }: DateStripProps) {
  const keys = getRecentDateKeys(7);

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Seleccionar día">
      {keys.map((key) => {
        const { weekday, dayNum, isToday } = formatShortDay(key);
        const isSelected = key === selectedDate;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelectDate(key)}
            className={`min-w-[60px] min-h-[48px] px-3 py-2 rounded-xl flex flex-col items-center justify-center transition-colors shrink-0 border focus-visible:outline-2 focus-visible:outline-emerald-600 ${
              isSelected
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span className={`text-[11px] font-medium ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
              {isToday ? 'Hoy' : weekday}
            </span>
            <span className="text-sm font-semibold tabular-nums leading-tight mt-0.5">
              {dayNum}
            </span>
          </button>
        );
      })}
    </div>
  );
}
