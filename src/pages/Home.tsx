import { useState, useCallback } from 'react';
import SportSelector from '../components/SportSelector';
import GameSearch from '../components/GameSearch';
import AnalysisPanel from '../components/AnalysisPanel';
import { searchGamesByTeam, getUpcomingGames } from '../services/gamesService';
import { analyzeGame } from '../utils/probabilisticEngine';
import type { Game, ProbabilisticAnalysis, Sport } from '../types';
import { getSportConfig } from '../utils/sports';
import { ChevronRight, BarChart3, RefreshCw } from 'lucide-react';

export default function Home() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [sport, setSport] = useState<Sport | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [analysis, setAnalysis] = useState<ProbabilisticAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const handleSportSelect = useCallback(async (s: Sport) => {
    setSport(s);
    setStep(2);
    setGames([]);
    setSelectedGame(null);
    setAnalysis(null);
    setLoading(true);
    try {
      const upcoming = await getUpcomingGames(s);
      setGames(upcoming);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSearch = useCallback(async (query: string) => {
    if (!sport) return;
    setLoading(true);
    setSelectedGame(null);
    setAnalysis(null);
    try {
      const results = await searchGamesByTeam(query, sport);
      setGames(results);
    } finally {
      setLoading(false);
    }
  }, [sport]);

  const handleGameSelect = useCallback((game: Game) => {
    setSelectedGame(game);
  }, []);

  const handleAnalyze = useCallback(async () => {
    if (!selectedGame) return;
    setAnalyzing(true);
    setStep(3);
    // Small delay for UX effect
    await new Promise((r) => setTimeout(r, 800));
    const result = analyzeGame(selectedGame);
    setAnalysis(result);
    setAnalyzing(false);
  }, [selectedGame]);

  const handleReset = () => {
    setStep(1);
    setSport(null);
    setGames([]);
    setSelectedGame(null);
    setAnalysis(null);
  };

  const config = sport ? getSportConfig(sport) : null;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Background gradient */}
      <div
        className="fixed inset-0 pointer-events-none transition-all duration-700"
        style={{
          background: config
            ? `radial-gradient(ellipse at 20% 20%, ${config.color}15 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, ${config.color}08 0%, transparent 60%)`
            : 'radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.1) 0%, transparent 60%)',
        }}
      />

      <div className="relative max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold uppercase tracking-widest text-white/60 mb-4">
            <BarChart3 className="w-3 h-3" />
            Estadística Probabilística Realista
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight">
            <span className="text-white">E</span>
            <span style={{ color: config?.color ?? '#3b82f6' }}>P</span>
            <span className="text-white">R</span>
          </h1>
          <p className="text-white/50 mt-3 text-lg max-w-xl mx-auto">
            Selecciona un deporte, elige un juego futuro y te damos la{' '}
            <span className="text-white/80 font-semibold">predicción estadística</span>: marcador probable,
            ponches esperados, factores clave y más.
          </p>
        </header>

        {/* Breadcrumb steps */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {(['Deporte', 'Juego', 'Predicción'] as const).map((label, i) => {
            const stepNum = (i + 1) as 1 | 2 | 3;
            const isActive = step === stepNum;
            const isDone = step > stepNum;
            return (
              <div key={label} className="flex items-center gap-2">
                <div
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${
                    isActive ? 'bg-white/15 text-white' : isDone ? 'text-white/60' : 'text-white/20'
                  }`}
                  style={isActive && config ? { backgroundColor: `${config.color}30`, color: config.color } : {}}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                      isDone ? 'bg-emerald-500' : isActive ? '' : 'bg-white/10'
                    }`}
                    style={isActive && config ? { backgroundColor: config.color, color: 'white' } : {}}
                  >
                    {isDone ? '✓' : stepNum}
                  </span>
                  {label}
                </div>
                {i < 2 && <ChevronRight className="w-4 h-4 text-white/20" />}
              </div>
            );
          })}
        </div>

        {/* Main content */}
        <div className="space-y-8">
          {/* Step 1: Sport */}
          <section className={`transition-all duration-300 ${step >= 1 ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <SportSelector selected={sport} onSelect={handleSportSelect} />
          </section>

          {/* Step 2: Game search */}
          {step >= 2 && sport && (
            <section className="bg-white/5 rounded-2xl p-6 border border-white/10">
              <h2 className="font-bold text-white mb-4 flex items-center gap-2">
                {config?.logo && <img src={config.logo} alt="" className="w-7 h-7 object-contain" />}
                Próximos partidos de {config?.name}
              </h2>
              <GameSearch
                sport={sport}
                games={games}
                loading={loading}
                onSearch={handleSearch}
                onSelectGame={handleGameSelect}
                selectedGame={selectedGame}
              />

              {selectedGame && (
                <div className="mt-4 pt-4 border-t border-white/10 flex justify-end">
                  <button
                    onClick={handleAnalyze}
                    disabled={analyzing}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white transition-all active:scale-95 hover:opacity-90"
                    style={{ backgroundColor: config?.color ?? '#3b82f6' }}
                  >
                    {analyzing ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Calculando predicción...
                      </>
                    ) : (
                      <>
                        <BarChart3 className="w-5 h-5" />
                        Predecir este juego
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Step 3: Analysis */}
          {step >= 3 && (
            <section>
              {analyzing ? (
                <div className="flex flex-col items-center justify-center py-16 gap-4">
                  <div
                    className="w-16 h-16 rounded-full border-4 border-t-transparent animate-spin"
                    style={{ borderColor: `${config?.color ?? '#3b82f6'}40`, borderTopColor: config?.color ?? '#3b82f6' }}
                  />
                  <p className="text-white/60 font-medium">Calculando predicción estadística...</p>
                  <p className="text-white/30 text-sm">Analizando tendencias, promedios y factores clave</p>
                </div>
              ) : analysis ? (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-xl text-white">Predicción EPR</h2>
                    <button
                      onClick={handleReset}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-white/50 hover:text-white hover:bg-white/10 transition-all border border-white/10"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Nueva predicción
                    </button>
                  </div>
                  <AnalysisPanel analysis={analysis} />
                </div>
              ) : null}
            </section>
          )}
        </div>

        {/* Footer */}
        <footer className="mt-16 text-center text-white/20 text-sm">
          <p>EPR — Estadística Probabilística Realista · Powered by distribuciones de Poisson y datos MLB/NBA/NFL/Soccer</p>
        </footer>
      </div>
    </div>
  );
}
