import { AlertTriangle, CircleAlert, CircleHelp } from 'lucide-react';
import type { InjuryInfo } from '../types';
import { getSportConfig } from '../utils/sports';

interface Props {
  injuries: InjuryInfo[];
  homeTeam: string;
  awayTeam: string;
  sport: string;
}

const STATUS_CONFIG = {
  out: { label: 'BAJA', icon: AlertTriangle, color: '#ef4444', bg: '#ef444420' },
  doubtful: { label: 'DUDA', icon: CircleAlert, color: '#f59e0b', bg: '#f59e0b20' },
  questionable: { label: 'CUESTIONABLE', icon: CircleHelp, color: '#3b82f6', bg: '#3b82f620' },
};

const IMPACT_COLORS = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#22c55e',
};

export default function InjuryReportPanel({ injuries, homeTeam, awayTeam, sport }: Props) {
  const config = getSportConfig(sport);
  const homeInjuries = injuries.filter((i) => i.team === 'home');
  const awayInjuries = injuries.filter((i) => i.team === 'away');

  const renderInjury = (injury: InjuryInfo, idx: number) => {
    const statusConf = STATUS_CONFIG[injury.status];
    const StatusIcon = statusConf.icon;

    return (
      <div key={idx} className="flex items-center gap-3 py-2">
        <StatusIcon className="w-4 h-4 shrink-0" style={{ color: statusConf.color }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm text-white font-medium truncate">{injury.playerName}</span>
            <span className="text-xs text-white/30">({injury.position})</span>
          </div>
          <p className="text-xs text-white/40 truncate">{injury.note}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="px-1.5 py-0.5 rounded text-xs font-bold"
            style={{ backgroundColor: statusConf.bg, color: statusConf.color }}
          >
            {statusConf.label}
          </span>
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: IMPACT_COLORS[injury.impact] }}
            title={`Impacto: ${injury.impact}`}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white/5 rounded-2xl p-5 border border-white/10 animate-fadeIn">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="w-5 h-5" style={{ color: config.color }} />
        <h3 className="font-bold text-white">Reporte de Lesiones</h3>
        <span className="ml-auto text-xs text-white/30">{injuries.length} jugadores</span>
      </div>

      {/* Impact legend */}
      <div className="flex items-center gap-4 mb-3 text-xs text-white/40">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Alto</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Medio</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /> Bajo</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Home */}
        <div className="bg-white/5 rounded-xl p-3">
          <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: config.color }}>
            {homeTeam}
          </p>
          {homeInjuries.length > 0 ? (
            <div className="divide-y divide-white/5">
              {homeInjuries.map((inj, i) => renderInjury(inj, i))}
            </div>
          ) : (
            <p className="text-sm text-white/30 py-2">Sin bajas reportadas</p>
          )}
        </div>

        {/* Away */}
        <div className="bg-white/5 rounded-xl p-3">
          <p className="text-xs font-bold uppercase tracking-wider mb-2 text-white/60">
            {awayTeam}
          </p>
          {awayInjuries.length > 0 ? (
            <div className="divide-y divide-white/5">
              {awayInjuries.map((inj, i) => renderInjury(inj, i))}
            </div>
          ) : (
            <p className="text-sm text-white/30 py-2">Sin bajas reportadas</p>
          )}
        </div>
      </div>
    </div>
  );
}
