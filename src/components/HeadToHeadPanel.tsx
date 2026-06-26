import { Swords } from 'lucide-react';
import type { HeadToHead } from '../types';
import { getSportConfig } from '../utils/sports';

interface Props {
  h2h: HeadToHead;
  homeTeam: string;
  awayTeam: string;
  sport: string;
}

export default function HeadToHeadPanel({ h2h, homeTeam, awayTeam, sport }: Props) {
  const config = getSportConfig(sport);
  const homePercent = h2h.totalGames > 0 ? Math.round((h2h.homeWins / h2h.totalGames) * 100) : 50;
  const awayPercent = h2h.totalGames > 0 ? Math.round((h2h.awayWins / h2h.totalGames) * 100) : 50;
  const drawPercent = h2h.totalGames > 0 ? Math.round((h2h.draws / h2h.totalGames) * 100) : 0;

  return (
    <div className="bg-white/5 rounded-2xl p-5 border border-white/10 animate-fadeIn">
      <div className="flex items-center gap-2 mb-4">
        <Swords className="w-5 h-5" style={{ color: config.color }} />
        <h3 className="font-bold text-white">Head-to-Head</h3>
        <span className="text-white/30 text-sm ml-auto">{h2h.totalGames} encuentros</span>
      </div>

      {/* Win bars */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-sm text-white/70 w-24 truncate text-right">{homeTeam}</span>
          <div className="flex-1 h-8 rounded-lg bg-white/5 overflow-hidden flex">
            <div
              className="h-full flex items-center justify-center text-xs font-bold text-white transition-all duration-700"
              style={{ width: `${homePercent}%`, backgroundColor: config.color }}
            >
              {h2h.homeWins}W
            </div>
            {drawPercent > 0 && (
              <div
                className="h-full flex items-center justify-center text-xs font-bold text-white/70 bg-white/20 transition-all duration-700"
                style={{ width: `${drawPercent}%` }}
              >
                {h2h.draws}D
              </div>
            )}
            <div
              className="h-full flex-1 flex items-center justify-center text-xs font-bold text-white/70 bg-white/10 transition-all duration-700"
            >
              {h2h.awayWins}W
            </div>
          </div>
          <span className="text-sm text-white/70 w-24 truncate">{awayTeam}</span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 mt-4">
        <div className="text-center bg-white/5 rounded-lg p-2">
          <p className="text-xs text-white/40">Victoria Local</p>
          <p className="text-lg font-bold text-white">{homePercent}%</p>
        </div>
        <div className="text-center bg-white/5 rounded-lg p-2">
          <p className="text-xs text-white/40">Racha Actual</p>
          <p className="text-lg font-bold" style={{ color: config.color }}>
            {h2h.homeStreak > 0 ? `${homeTeam.split(' ').pop()} ${h2h.homeStreak}W` :
             h2h.awayStreak > 0 ? `${awayTeam.split(' ').pop()} ${h2h.awayStreak}W` : 'Empatados'}
          </p>
        </div>
        <div className="text-center bg-white/5 rounded-lg p-2">
          <p className="text-xs text-white/40">Victoria Visit.</p>
          <p className="text-lg font-bold text-white">{awayPercent}%</p>
        </div>
      </div>

      {/* Last result */}
      <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
        <span className="text-xs text-white/40">Ultimo enfrentamiento:</span>
        <span className="text-sm text-white/70">{h2h.lastResult}</span>
        <span className="text-xs text-white/30">{new Date(h2h.lastDate + 'T12:00:00').toLocaleDateString('es-MX', { month: 'short', day: 'numeric' })}</span>
      </div>
    </div>
  );
}
