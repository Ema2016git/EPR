import { DollarSign, TrendingUp, TrendingDown, ArrowUpDown } from 'lucide-react';
import type { BettingLine } from '../types';
import { getSportConfig } from '../utils/sports';

interface Props {
  lines: BettingLine;
  homeTeam: string;
  awayTeam: string;
  sport: string;
}

function formatMoneyline(ml: number): string {
  return ml > 0 ? `+${ml}` : `${ml}`;
}

export default function BettingLinesPanel({ lines, homeTeam, awayTeam, sport }: Props) {
  const config = getSportConfig(sport);
  const isFavoriteHome = lines.spreadFavorite === 'home';

  return (
    <div className="bg-white/5 rounded-2xl p-5 border border-white/10 animate-fadeIn">
      <div className="flex items-center gap-2 mb-4">
        <DollarSign className="w-5 h-5" style={{ color: config.color }} />
        <h3 className="font-bold text-white">Lineas de Apuestas</h3>
        <span className="ml-auto px-2 py-0.5 rounded-full bg-white/10 text-xs text-white/40">Simuladas</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Moneyline */}
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <p className="text-xs text-white/40 uppercase tracking-wider mb-3 text-center font-semibold">Moneyline</p>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/70 truncate flex-1">{homeTeam}</span>
              <span
                className="text-lg font-bold tabular-nums ml-2"
                style={{ color: lines.homeMoneyline < 0 ? '#22c55e' : '#ef4444' }}
              >
                {formatMoneyline(lines.homeMoneyline)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/70 truncate flex-1">{awayTeam}</span>
              <span
                className="text-lg font-bold tabular-nums ml-2"
                style={{ color: lines.awayMoneyline < 0 ? '#22c55e' : '#ef4444' }}
              >
                {formatMoneyline(lines.awayMoneyline)}
              </span>
            </div>
          </div>
          <p className="text-xs text-white/30 mt-2 text-center">
            {lines.homeMoneyline < lines.awayMoneyline ? homeTeam : awayTeam} es favorito
          </p>
        </div>

        {/* Spread */}
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <p className="text-xs text-white/40 uppercase tracking-wider mb-3 text-center font-semibold">Spread</p>
          <div className="flex items-center justify-center gap-4 py-1">
            <div className="text-center">
              <p className="text-sm text-white/50">{isFavoriteHome ? homeTeam.split(' ').pop() : awayTeam.split(' ').pop()}</p>
              <p className="text-2xl font-black text-white">-{lines.spread}</p>
              {isFavoriteHome ? (
                <TrendingDown className="w-4 h-4 mx-auto mt-1 text-amber-400" />
              ) : (
                <TrendingDown className="w-4 h-4 mx-auto mt-1 text-amber-400" />
              )}
            </div>
            <div className="text-white/20 text-2xl font-light">|</div>
            <div className="text-center">
              <p className="text-sm text-white/50">{isFavoriteHome ? awayTeam.split(' ').pop() : homeTeam.split(' ').pop()}</p>
              <p className="text-2xl font-black text-white">+{lines.spread}</p>
              <TrendingUp className="w-4 h-4 mx-auto mt-1 text-emerald-400" />
            </div>
          </div>
          <p className="text-xs text-white/30 mt-2 text-center">
            El favorito debe ganar por mas de {lines.spread}
          </p>
        </div>

        {/* Over/Under */}
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <p className="text-xs text-white/40 uppercase tracking-wider mb-3 text-center font-semibold">Over / Under</p>
          <div className="flex items-center justify-center mb-2">
            <ArrowUpDown className="w-5 h-5 mr-2" style={{ color: config.color }} />
            <span className="text-3xl font-black text-white">{lines.overUnder}</span>
          </div>
          <div className="flex gap-2 mt-3">
            <div className="flex-1 text-center bg-emerald-500/10 rounded-lg py-1.5">
              <p className="text-xs text-emerald-400 font-semibold">OVER</p>
              <p className="text-sm font-bold text-white">{lines.overProbability}%</p>
            </div>
            <div className="flex-1 text-center bg-red-500/10 rounded-lg py-1.5">
              <p className="text-xs text-red-400 font-semibold">UNDER</p>
              <p className="text-sm font-bold text-white">{lines.underProbability}%</p>
            </div>
          </div>
          <p className="text-xs text-white/30 mt-2 text-center">
            Total de puntos combinados
          </p>
        </div>
      </div>
    </div>
  );
}
