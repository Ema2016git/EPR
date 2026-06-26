import { useState } from 'react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from 'recharts';
import { TrendingUp, Target, Users, BookOpen, ChevronDown, ChevronUp, Zap } from 'lucide-react';
import type { ProbabilisticAnalysis } from '../types';
import { getSportConfig } from '../utils/sports';
import HeadToHeadPanel from './HeadToHeadPanel';
import WeatherImpactPanel from './WeatherImpact';
import InjuryReportPanel from './InjuryReport';
import BettingLinesPanel from './BettingLines';
import ShareButton from './ShareButton';

interface Props {
  analysis: ProbabilisticAnalysis;
}

const CONFIDENCE_COLORS = ['#ef4444', '#f59e0b', '#22c55e'];

function ConfidenceBadge({ value }: { value: number }) {
  const color = value >= 80 ? '#22c55e' : value >= 65 ? '#f59e0b' : '#ef4444';
  const label = value >= 80 ? 'Alta confianza' : value >= 65 ? 'Moderada' : 'Baja confianza';
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold" style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}40` }}>
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
      {label} — {Math.round(value)}%
    </span>
  );
}

function StatCard({ stat }: { stat: ProbabilisticAnalysis['keyStats'][0] }) {
  const [expanded, setExpanded] = useState(false);
  const diff = stat.actual !== undefined ? stat.actual - stat.expected : 0;
  const isPositive = diff >= 0;
  const pct = stat.actual !== undefined ? Math.round((stat.actual / stat.expected) * 100) : 100;
  const barWidth = Math.min(100, Math.max(5, pct));

  return (
    <div className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm truncate">{stat.metric}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl font-bold text-white tabular-nums">
              {typeof stat.actual === 'number' ? (stat.actual % 1 === 0 ? stat.actual : stat.actual.toFixed(3)) : '—'}
            </span>
            {stat.actual !== undefined && (
              <span className={`text-xs font-medium ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                {isPositive ? '+' : ''}{diff % 1 === 0 ? diff : diff.toFixed(2)} vs prom.
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${barWidth}%`, backgroundColor: stat.probability > 70 ? '#22c55e' : stat.probability > 50 ? '#f59e0b' : '#ef4444' }}
            />
          </div>
          <p className="text-white/40 text-xs mt-1">Promedio esperado: {stat.expected % 1 === 0 ? stat.expected : stat.expected.toFixed(3)}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-sm font-bold" style={{ color: CONFIDENCE_COLORS[stat.probability > 70 ? 2 : stat.probability > 50 ? 1 : 0] }}>
            {Math.round(stat.probability)}%
          </div>
          <div className="text-xs text-white/30">prob.</div>
        </div>
      </div>
      <button
        onClick={() => setExpanded(!expanded)}
        className="mt-3 flex items-center gap-1 text-xs text-white/40 hover:text-white/70 transition-colors"
      >
        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {expanded ? 'Ver menos' : 'Ver análisis'}
      </button>
      {expanded && (
        <p className="mt-2 text-sm text-white/60 leading-relaxed border-t border-white/10 pt-2">
          {stat.interpretation}
        </p>
      )}
    </div>
  );
}

export default function AnalysisPanel({ analysis }: Props) {
  const config = getSportConfig(analysis.game.sport);
  const { game, winProbability, keyStats, topPerformers, keyFactors, probabilityDistribution, confidenceLevel } = analysis;

  const homeScore = analysis.scorePrediction?.home;
  const awayScore = analysis.scorePrediction?.away;

  const radarData = keyStats.slice(0, 5).map((s) => ({
    subject: s.metric.split(' - ')[0].split(' ')[0],
    probability: s.probability,
    fullMark: 100,
  }));

  return (
    <div className="space-y-6">
      {/* Header scoreboard */}
      <div
        className="rounded-2xl p-6 border"
        style={{ background: `linear-gradient(135deg, ${config.color}20, ${config.color}08)`, borderColor: `${config.color}40` }}
      >
        <div className="flex items-center justify-between mb-4">
          <img src={config.logo} alt="" className="w-8 h-8 object-contain" />
          <div className="flex items-center gap-2">
            <ConfidenceBadge value={confidenceLevel} />
            <ShareButton analysis={analysis} />
          </div>
        </div>

        {/* Score display */}
        <div className="flex items-center justify-center gap-6 py-4">
          <div className="text-center flex-1">
            {game.homeTeam.logo && (
              <img src={game.homeTeam.logo} alt="" className="w-12 h-12 object-contain mx-auto mb-2" onError={(e) => (e.currentTarget.style.display = 'none')} />
            )}
            <p className="font-bold text-white truncate">{game.homeTeam.name}</p>
            <p className="text-xs text-white/40 mt-0.5">Local</p>
          </div>

          <div className="text-center shrink-0">
            <div className="text-5xl font-black text-white tabular-nums tracking-tight">
              {homeScore ?? '?'} <span className="text-white/30">-</span> {awayScore ?? '?'}
            </div>
            <div className="text-xs font-medium mt-1 uppercase tracking-widest" style={{ color: config.color }}>
              Marcador Proyectado
            </div>
            <div className="text-xs text-white/30 mt-1">
              {new Date(game.date + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
          </div>

          <div className="text-center flex-1">
            {game.awayTeam.logo && (
              <img src={game.awayTeam.logo} alt="" className="w-12 h-12 object-contain mx-auto mb-2" onError={(e) => (e.currentTarget.style.display = 'none')} />
            )}
            <p className="font-bold text-white truncate">{game.awayTeam.name}</p>
            <p className="text-xs text-white/40 mt-0.5">Visitante</p>
          </div>
        </div>

        {/* Win probability bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-white/50 mb-1">
            <span>{game.homeTeam.abbreviation} {winProbability.home}%</span>
            <span>Probabilidad de victoria</span>
            <span>{winProbability.away}% {game.awayTeam.abbreviation}</span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden flex">
            <div className="h-full transition-all duration-700 rounded-l-full" style={{ width: `${winProbability.home}%`, backgroundColor: config.color }} />
            <div className="h-full flex-1 bg-white/20 rounded-r-full" />
          </div>
        </div>
      </div>

      {/* Score explanation */}
      <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <BookOpen className="w-5 h-5" style={{ color: config.color }} />
          <h3 className="font-bold text-white">¿Qué esperamos de este juego?</h3>
        </div>
        <p className="text-white/70 leading-relaxed">{analysis.scoreExplanation}</p>
        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-white/40 text-sm italic">{analysis.historicalContext}</p>
        </div>
      </div>

      {/* Key stats grid */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Target className="w-5 h-5" style={{ color: config.color }} />
          <h3 className="font-bold text-white">Métricas Proyectadas</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {keyStats.map((stat, i) => (
            <StatCard key={i} stat={stat} />
          ))}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Probability distribution */}
        <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
          <h3 className="font-bold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" style={{ color: config.color }} />
            Distribución de Probabilidad
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={probabilityDistribution} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <XAxis dataKey="score" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                labelStyle={{ color: 'white', fontWeight: 'bold' }}
                itemStyle={{ color: config.color }}
                formatter={(val: unknown) => [`${val}%`, 'Probabilidad']}
              />
              <Bar dataKey="probability" radius={[4, 4, 0, 0]}>
                {probabilityDistribution.map((_, index) => (
                  <Cell key={index} fill={config.color} opacity={0.5 + (index / probabilityDistribution.length) * 0.5} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar chart */}
        <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
          <h3 className="font-bold text-white mb-4 flex items-center gap-2">
            <Zap className="w-4 h-4" style={{ color: config.color }} />
            Radar Probabilístico
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(255,255,255,0.1)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} />
              <Radar name="Probabilidad" dataKey="probability" stroke={config.color} fill={config.color} fillOpacity={0.25} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top performers */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-5 h-5" style={{ color: config.color }} />
          <h3 className="font-bold text-white">Proyecciones Individuales</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {topPerformers.map((p, i) => (
            <div key={i} className="bg-white/5 rounded-xl p-3 border border-white/10 text-center">
              <p className="text-white/50 text-xs truncate">{p.name}</p>
              <p className="text-xl font-bold text-white mt-1 tabular-nums">
                {typeof p.value === 'number' && p.value % 1 !== 0 ? p.value.toFixed(2) : p.value}
              </p>
              <p className="text-xs font-medium mt-0.5" style={{ color: config.color }}>{p.label}</p>
              <p className="text-white/30 text-xs mt-1 truncate">{p.team}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Key factors */}
      <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
        <h3 className="font-bold text-white mb-3 flex items-center gap-2">
          <Zap className="w-5 h-5" style={{ color: config.color }} />
          Factores Clave a Observar
        </h3>
        <ul className="space-y-2">
          {keyFactors.map((factor, i) => (
            <li key={i} className="flex items-start gap-3 text-white/70 text-sm">
              <span className="mt-1 w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: config.color }} />
              {factor}
            </li>
          ))}
        </ul>
      </div>

      {/* Head-to-Head */}
      <HeadToHeadPanel
        h2h={analysis.headToHead}
        homeTeam={game.homeTeam.name}
        awayTeam={game.awayTeam.name}
        sport={game.sport}
      />

      {/* Weather & Injuries row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <WeatherImpactPanel weather={analysis.weather} sport={game.sport} />
        <InjuryReportPanel
          injuries={analysis.injuries}
          homeTeam={game.homeTeam.name}
          awayTeam={game.awayTeam.name}
          sport={game.sport}
        />
      </div>

      {/* Betting Lines */}
      <BettingLinesPanel
        lines={analysis.bettingLines}
        homeTeam={game.homeTeam.name}
        awayTeam={game.awayTeam.name}
        sport={game.sport}
      />
    </div>
  );
}
