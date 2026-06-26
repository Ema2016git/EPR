import axios from 'axios';
import type { Game, Sport } from '../types';

const SPORTS_DB_BASE = 'https://www.thesportsdb.com/api/v1/json/3';

const SPORT_NAMES: Record<Sport, string> = {
  baseball: 'Baseball',
  basketball: 'Basketball',
  football: 'American Football',
  soccer: 'Soccer',
};

function parseEventToGame(event: Record<string, string>, sport: Sport): Game {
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
    homeScore: undefined,
    awayScore: undefined,
    status: 'scheduled',
    sport,
    venue: event.strVenue,
    season: event.strSeason,
    time: event.strTime?.substring(0, 5),
  };
}

export async function searchGamesByTeam(query: string, sport: Sport): Promise<Game[]> {
  if (!query.trim()) return [];

  try {
    const teamRes = await axios.get(`${SPORTS_DB_BASE}/searchteams.php`, {
      params: { t: query },
      timeout: 8000,
    });

    const teams: Record<string, string>[] = teamRes.data?.teams ?? [];
    if (!teams.length) return generateFallbackGames(query, sport);

    const sportTeams = teams.filter(
      (t) => t.strSport === SPORT_NAMES[sport] || teams.length <= 3
    );

    const team = sportTeams[0] ?? teams[0];

    // Fetch NEXT 5 upcoming events for the team
    const eventsRes = await axios.get(`${SPORTS_DB_BASE}/eventsnext.php`, {
      params: { id: team.idTeam },
      timeout: 8000,
    });

    const events: Record<string, string>[] = eventsRes.data?.events ?? [];
    if (!events.length) return generateFallbackGames(query, sport);

    return events.slice(0, 5).map((e) => parseEventToGame(e, sport));
  } catch {
    return generateFallbackGames(query, sport);
  }
}

export async function getUpcomingGames(sport: Sport): Promise<Game[]> {
  try {
    const teamRes = await axios.get(`${SPORTS_DB_BASE}/searchteams.php`, {
      params: { t: POPULAR_TEAMS[sport][0].name },
      timeout: 8000,
    });

    const teams: Record<string, string>[] = teamRes.data?.teams ?? [];
    if (!teams.length) return generateFallbackGames('', sport);

    const team = teams[0];

    const eventsRes = await axios.get(`${SPORTS_DB_BASE}/eventsnext.php`, {
      params: { id: team.idTeam },
      timeout: 8000,
    });

    const events: Record<string, string>[] = eventsRes.data?.events ?? [];
    if (!events.length) return generateFallbackGames('', sport);

    return events.slice(0, 8).map((e) => parseEventToGame(e, sport));
  } catch {
    return generateFallbackGames('', sport);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback: realistic upcoming game data when API is unavailable
// ─────────────────────────────────────────────────────────────────────────────

const POPULAR_TEAMS: Record<Sport, { name: string; abbr: string }[]> = {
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
    { name: 'Atletico Madrid', abbr: 'ATM' },
  ],
};

const GAME_TIMES: Record<Sport, string[]> = {
  baseball: ['19:05', '13:10', '18:40', '20:10', '16:05'],
  basketball: ['19:30', '20:00', '21:30', '19:00', '20:30'],
  football: ['13:00', '16:25', '20:20', '13:00', '16:05'],
  soccer: ['15:00', '17:30', '20:00', '21:00', '14:00'],
};

function generateFallbackGames(query: string, sport: Sport): Game[] {
  const teams = POPULAR_TEAMS[sport];
  const filtered = query
    ? teams.filter((t) => t.name.toLowerCase().includes(query.toLowerCase()))
    : teams;

  const pool = filtered.length ? filtered : teams;
  const games: Game[] = [];
  const times = GAME_TIMES[sport];

  for (let i = 0; i < Math.min(5, pool.length); i++) {
    const homeIdx = i % pool.length;
    const awayIdx = (i + 3) % pool.length;
    if (homeIdx === awayIdx) continue;

    const home = pool[homeIdx];
    const away = pool[awayIdx];
    const daysAhead = i * 2 + 1;
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);

    games.push({
      id: `upcoming-${sport}-${i}`,
      homeTeam: { id: `h-${i}`, name: home.name, abbreviation: home.abbr },
      awayTeam: { id: `a-${i}`, name: away.name, abbreviation: away.abbr },
      date: date.toISOString().split('T')[0],
      homeScore: undefined,
      awayScore: undefined,
      status: 'scheduled',
      sport,
      time: times[i % times.length],
    });
  }

  return games;
}
