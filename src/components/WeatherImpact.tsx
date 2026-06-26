import { Sun, Cloud, CloudRain, Snowflake, Wind, Building2, Thermometer, Droplets } from 'lucide-react';
import type { WeatherCondition } from '../types';
import { getSportConfig } from '../utils/sports';

interface Props {
  weather: WeatherCondition;
  sport: string;
}

const WEATHER_ICONS = {
  sunny: Sun,
  cloudy: Cloud,
  rainy: CloudRain,
  snowy: Snowflake,
  windy: Wind,
  dome: Building2,
};

const WEATHER_LABELS: Record<string, string> = {
  sunny: 'Soleado',
  cloudy: 'Nublado',
  rainy: 'Lluvia',
  snowy: 'Nieve',
  windy: 'Ventoso',
  dome: 'Techado',
};

const WEATHER_BG: Record<string, string> = {
  sunny: 'from-amber-900/20 to-yellow-900/10',
  cloudy: 'from-gray-800/30 to-gray-900/10',
  rainy: 'from-blue-900/20 to-cyan-900/10',
  snowy: 'from-slate-800/30 to-blue-900/10',
  windy: 'from-teal-900/20 to-cyan-900/10',
  dome: 'from-indigo-900/20 to-purple-900/10',
};

export default function WeatherImpactPanel({ weather, sport }: Props) {
  const config = getSportConfig(sport);
  const Icon = WEATHER_ICONS[weather.condition];

  return (
    <div className={`bg-gradient-to-br ${WEATHER_BG[weather.condition]} rounded-2xl p-5 border border-white/10 animate-fadeIn`}>
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-5 h-5" style={{ color: config.color }} />
        <h3 className="font-bold text-white">Factor Clima</h3>
        <span className="ml-auto px-2 py-0.5 rounded-full bg-white/10 text-xs text-white/60">
          {WEATHER_LABELS[weather.condition]}
        </span>
      </div>

      {/* Weather stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="flex items-center gap-2 bg-white/5 rounded-xl p-3">
          <Thermometer className="w-4 h-4 text-orange-400 shrink-0" />
          <div>
            <p className="text-lg font-bold text-white">{weather.temp}°C</p>
            <p className="text-xs text-white/40">Temp.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-white/5 rounded-xl p-3">
          <Wind className="w-4 h-4 text-cyan-400 shrink-0" />
          <div>
            <p className="text-lg font-bold text-white">{weather.wind} km/h</p>
            <p className="text-xs text-white/40">Viento</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-white/5 rounded-xl p-3">
          <Droplets className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <p className="text-lg font-bold text-white">{weather.humidity}%</p>
            <p className="text-xs text-white/40">Humedad</p>
          </div>
        </div>
      </div>

      {/* Impact */}
      <p className="text-sm text-white/60 leading-relaxed">{weather.impact}</p>

      {/* Affected metrics */}
      {weather.affectedMetrics.length > 0 && (
        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-xs text-white/40 mb-2">Metricas afectadas:</p>
          <div className="flex flex-wrap gap-1.5">
            {weather.affectedMetrics.map((m, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded-full text-xs font-medium"
                style={{ backgroundColor: `${config.color}20`, color: config.color }}
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
