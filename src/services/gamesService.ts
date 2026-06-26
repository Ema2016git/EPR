import axios from 'axios';
import type { Game, Sport, Team } from '../types';

const SPORTS_DB_BASE = 'https://www.thesportsdb.com/api/v1/json/3';

// Map sport ID to TheSportsDB league IDs
const LEAGUE_IDS: Record<Sport, string> = {
  baseball: '4424',    // MLB
  basketball: '4387',  // NBA
  football: '4391',    // NFL
  soccer: '4335',      // La Liga (default), could expand
};

const SPORT_NAMES: Record<Sport, string> = {
  baseball: 'Baseball',
  basketball: 'Basketball',
  football: 'American Football',
  soccer: 'Soccer',
};

function parseTeam(t: Record<string, string>): Team {
  return {
    id: t.idTeam ?? t.idHomeTeam ?? t.idAwayTeam ?? Math.random().toString(),
    name: t.strHomeTeam ?? t.strAwayTeam ?? t.strTeam ?? 'Unknown',
    abbreviation: (t.strHomeTeam ?? t.strTeam ?? 'UNK').substring(0, 3).toUpperCase(),
    logo: t.strHomeTeamBadge ?? t.strAwayTeamBadge ?? t.strTeamBadge,
  };
}

function parseEventToGame(event: Record<string, string>, sport: Sport): Game {
  const homeScore = event.intHomeScore ? parseInt(event.intHomeScore) : undefined;
  const awayScore = event.intAwayScore ? parseInt(event.intAwayScore) : undefined;

  return {
    id: event.idEvent ?? Math.random().toString(),
    homeTeam: {
      id: event.idHomeTeam ?? '0',
      name: event.strHomeTeam ?? 'Home Team',
      abbreviation: (event.strHomeTeam ?? 'HOM').substring(0, 3).toUpperCase(),
      logo: event.strHomeTeamBadge,
    },
    awayTeam: {
      id: event.idAwayTeam ?? '0',
      name: event.strAwayTeam ?? 'Away Team',
      abbreviation: (event.strAwayTeam ?? 'AWY').substring(0, 3).toUpperCase(),
      logo: event.strAwayTeamBadge,
    },
    date: event.dateEvent ?? new Date().toISOString().split('T')[0],
    homeScore,
    awayScore,
    status: homeScore !== undefined ? 'final' : 'scheduled',
    sport,
    venue: event.strVenue,
    season: event.strSeason,
  };
}

export async function searchGamesByTeam(query: string, sport: Sport): Promise<Game[]> {
  if (!query.trim()) return [];

  try {
    // Search for teams matching the query
    const teamRes = await axios.get(`${SPORTS_DB_BASE}/searchteams.php`, {
      params: { t: query },
      timeout: 8000,
    });

    const teams: Record<string, string>[] = teamRes.data?.teams ?? [];
    if (!teams.length) return generateFallbackGames(query, sport);

    // Filter to the right sport
    const sportTeams = teams.filter(
      (t) => t.strSport === SPORT_NAMES[sport] || teams.length <= 3
    );

    const team = sportTeams[0] ?? teams[0];

    // Fetch last 5 events for the team
    const eventsRes = await axios.get(`${SPORTS_DB_BASE}/eventslast.php`, {
      params: { id: team.idTeam },
      timeout: 8000,
    });

    const events: Record<string, string>[] = eventsRes.data?.results ?? [];
    if (!events.length) return generateFallbackGames(query, sport);

    return events.slice(0, 5).map((e) => parseEventToGame(e, sport));
  } catch {
    return generateFallbackGames(query, sport);
  }
}

export async function getRecentGames(sport: Sport): Promise<Game[]> {
  try {
    const leagueId = LEAGUE_IDS[sport];
    const year = new Date().getFullYear();

    const res = await axios.get(`${SPORTS_DB_BASE}/eventsseason.php`, {
      params: { id: leagueId, s: `${year - 1}-${year}` },
      timeout: 8000,
    });

    const events: Record<string, string>[] = res.data?.events ?? [];
    const finished = events.filter((e) => e.intHomeScore && e.strStatus === 'Match Finished');
    const slice = finished.slice(-10).reverse();
    return slice.map((e) => parseEventToGame(e, sport));
  } catch {
    return generateFallbackGames('', sport);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback: realistic sample data when API is unavailable
// ─────────────────────────────────────────────────────────────────────────────

const SAMPLE_TEAMS: Record<Sport, { name: string; abbr: string }[]> = {
  baseball: [
    { name: 'New York Yankees', abbr: 'NYY' },
    { name: 'Los Angeles Dodgers', abbr: 'LAD' },
    { name: 'Houston Astros', abbr: 'HOU' },
    { name: 'Atlanta Braves', abbr: 'ATL' },
    { name: 'Boston Red Sox', abbr: 'BOS' },
    { name: 'Chicago Cubs', abbr: 'CHC' },
    { name: 'San Francisco Giants', abbr: 'SFG' },
    { name: 'Philadelphia Phillies', abbr: 'PHI' },
  ],
  basketball: [
    { name: 'Golden State Warriors', abbr: 'GSW' },
    { name: 'Boston Celtics', abbr: 'BOS' },
    { name: 'Los Angeles Lakers', abbr: 'LAL' },
    { name: 'Denver Nuggets', abbr: 'DEN' },
    { name: 'Miami Heat', abbr: 'MIA' },
    { name: 'Milwaukee Bucks', abbr: 'MIL' },
    { name: 'Phoenix Suns', abbr: 'PHX' },
    { name: 'Cleveland Cavaliers', abbr: 'CLE' },
  ],
  football: [
    { name: 'Kansas City Chiefs', abbr: 'KC' },
    { name: 'San Francisco 49ers', abbr: 'SF' },
    { name: 'Dallas Cowboys', abbr: 'DAL' },
    { name: 'Buffalo Bills', abbr: 'BUF' },
    { name: 'Philadelphia Eagles', abbr: 'PHI' },
    { name: 'Baltimore Ravens', abbr: 'BAL' },
    { name: 'Miami Dolphins', abbr: 'MIA' },
    { name: 'Detroit Lions', abbr: 'DET' },
  ],
  soccer: [
    { name: 'Real Madrid', abbr: 'RMA' },
    { name: 'Barcelona', abbr: 'BAR' },
    { name: 'Manchester City', abbr: 'MCI' },
    { name: 'Bayern Munich', abbr: 'BAY' },
    { name: 'Liverpool', abbr: 'LIV' },
    { name: 'PSG', abbr: 'PSG' },
    { name: 'Inter Milan', abbr: 'INT' },
    { name: 'Atlético Madrid', abbr: 'ATM' },
  ],
};

const SPORT_SCORES: Record<Sport, () => [number, number]> = {
  baseball: () => [Math.floor(Math.random() * 9) + 1, Math.floor(Math.random() * 9)],
  basketball: () => [Math.floor(Math.random() * 35) + 95, Math.floor(Math.random() * 35) + 95],
  football: () => [Math.floor(Math.random() / 7 * 42), Math.floor(Math.random() / 7 * 42)],
  soccer: () => [Math.floor(Math.random() * 4), Math.floor(Math.random() * 3)],
};

function generateFallbackGames(query: string, sport: Sport): Game[] {
  const teams = SAMPLE_TEAMS[sport];
  const filtered = query
    ? teams.filter((t) => t.name.toLowerCase().includes(query.toLowerCase()))
    : teams;

  const pool = filtered.length ? filtered : teams;
  const games: Game[] = [];

  for (let i = 0; i < Math.min(5, pool.length); i++) {
    const homeIdx = i % pool.length;
    const awayIdx = (i + 3) % pool.length;
    if (homeIdx === awayIdx) continue;

    const home = pool[homeIdx];
    const away = pool[awayIdx];
    const [hs, as] = SPORT_SCORES[sport]();
    const daysAgo = i * 3 + 1;
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    games.push({
      id: `fallback-${sport}-${i}`,
      homeTeam: { id: `h-${i}`, name: home.name, abbreviation: home.abbr },
      awayTeam: { id: `a-${i}`, name: away.name, abbreviation: away.abbr },
      date: date.toISOString().split('T')[0],
      homeScore: hs,
      awayScore: as,
      status: 'final',
      sport,
    });
  }

  return games;
}
