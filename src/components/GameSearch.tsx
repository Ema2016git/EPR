import { useState } from 'react';
import { Search, Loader2, Calendar, MapPin } from 'lucide-react';
import type { Game, Sport } from '../types';
import { getSportConfig } from '../utils/sports';

interface Props {
  sport: Sport;
  games: Game[];
  loading: boolean;
  onSearch: (query: string) => void;
  onSelectGame: (game: Game) => void;
  selectedGame: Game | null;
}

export default function GameSearch({ sport, games, loading, onSearch, onSelectGame, selectedGame }: Props) {
  const [query, setQuery] = useState('');
  const config = getSportConfig(sport);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query);
  };

  const formatScore = (game: Game) => {
    if (game.homeScore === undefined || game.awayScore === undefined) return 'vs';
    return `${game.homeScore} - ${game.awayScore}`;
  };

  const getStatusLabel = (game: Game) => {
    if (game.status === 'final') return 'Final';
    if (game.status === 'live') return '🔴 En Vivo';
    return 'Programado';
  };

  return (
    <div className="w-full space-y-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Buscar equipo... (ej. ${config.emoji} Yankees, Lakers...)`}
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:border-transparent transition-all"
            style={{ '--tw-ring-color': config.color } as React.CSSProperties}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-3 rounded-xl font-semibold text-white transition-all active:scale-95 flex items-center gap-2"
          style={{ backgroundColor: config.color }}
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
          <span className="hidden sm:inline">Buscar</span>
        </button>
      </form>

      {loading && (
        <div className="flex items-center justify-center py-8 gap-3 text-white/50">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span>Buscando juegos recientes...</span>
        </div>
      )}

      {!loading && games.length > 0 && (
        <div className="space-y-2">
          <p className="text-white/40 text-xs uppercase tracking-widest font-semibold">
            {games.length} juego{games.length !== 1 ? 's' : ''} encontrado{games.length !== 1 ? 's' : ''}
          </p>
          <div className="grid gap-2">
            {games.map((game) => {
              const isSelected = selectedGame?.id === game.id;
              return (
                <button
                  key={game.id}
                  onClick={() => onSelectGame(game)}
                  className={`
                    w-full text-left p-4 rounded-xl border transition-all duration-200
                    ${isSelected
                      ? 'border-white/40 bg-white/10'
                      : 'border-white/10 bg-white/5 hover:bg-white/8 hover:border-white/20'}
                  `}
                  style={isSelected ? { borderColor: config.color, backgroundColor: `${config.color}15` } : {}}
                >
                  <div className="flex items-center justify-between gap-4">
                    {/* Teams */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-white font-semibold">
                        {game.homeTeam.logo && (
                          <img src={game.homeTeam.logo} alt="" className="w-6 h-6 object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
                        )}
                        <span className="truncate">{game.homeTeam.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-white/60 text-sm mt-1">
                        {game.awayTeam.logo && (
                          <img src={game.awayTeam.logo} alt="" className="w-6 h-6 object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
                        )}
                        <span className="truncate">{game.awayTeam.name}</span>
                      </div>
                    </div>

                    {/* Score */}
                    <div className="text-center shrink-0">
                      <div className="text-xl font-bold text-white tabular-nums">
                        {formatScore(game)}
                      </div>
                      <div
                        className="text-xs font-medium mt-0.5"
                        style={{ color: game.status === 'final' ? config.color : game.status === 'live' ? '#ef4444' : '#94a3b8' }}
                      >
                        {getStatusLabel(game)}
                      </div>
                    </div>

                    {/* Date */}
                    <div className="text-right shrink-0 hidden sm:block">
                      <div className="flex items-center gap-1 text-white/40 text-xs">
                        <Calendar className="w-3 h-3" />
                        <span>{new Date(game.date + 'T12:00:00').toLocaleDateString('es-MX', { month: 'short', day: 'numeric' })}</span>
                      </div>
                      {game.venue && (
                        <div className="flex items-center gap-1 text-white/30 text-xs mt-0.5">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate max-w-24">{game.venue}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!loading && games.length === 0 && query && (
        <div className="text-center py-8 text-white/40">
          <p>No se encontraron juegos para "{query}"</p>
          <p className="text-sm mt-1">Intenta con otro nombre de equipo</p>
        </div>
      )}
    </div>
  );
}
