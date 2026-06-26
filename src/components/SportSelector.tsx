import { SPORTS } from '../utils/sports';
import type { Sport, SportConfig } from '../types';

interface Props {
  selected: Sport | null;
  onSelect: (sport: Sport) => void;
}

export default function SportSelector({ selected, onSelect }: Props) {
  return (
    <div className="w-full">
      <h2 className="text-xl font-bold text-white mb-4 text-center tracking-wide uppercase text-sm opacity-60">
        Selecciona tu deporte
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {SPORTS.map((sport: SportConfig) => {
          const isSelected = selected === sport.id;
          return (
            <button
              key={sport.id}
              onClick={() => onSelect(sport.id)}
              className={`
                relative flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border-2 transition-all duration-300 cursor-pointer
                ${isSelected
                  ? 'border-white/40 bg-white/10 shadow-lg scale-105'
                  : 'border-white/10 bg-white/5 hover:bg-white/8 hover:border-white/20 hover:scale-102'}
              `}
              style={isSelected ? { borderColor: sport.color, boxShadow: `0 0 20px ${sport.color}40` } : {}}
            >
              <img
                src={sport.logo}
                alt={sport.name}
                className="w-14 h-14 object-contain"
              />
              <span className="text-sm font-semibold text-center leading-tight text-white/90">
                {sport.name}
              </span>
              {isSelected && (
                <div
                  className="absolute top-2 right-2 w-2 h-2 rounded-full"
                  style={{ backgroundColor: sport.color }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
