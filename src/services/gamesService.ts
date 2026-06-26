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
  if (!query.trim()) return generateFallbackGames('', sport);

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

    const eventsRes = await axios.get(`${SPORTS_DB_BASE}/eventsnext.php`, {
      params: { id: team.idTeam },
      timeout: 8000,
    });

    const events: Record<string, string>[] = eventsRes.data?.events ?? [];
    if (!events.length) return generateFallbackGames(query, sport);

    return events.slice(0, 10).map((e) => parseEventToGame(e, sport));
  } catch {
    return generateFallbackGames(query, sport);
  }
}

export async function getUpcomingGames(sport: Sport): Promise<Game[]> {
  const allGames: Game[] = [];
  const seen = new Set<string>();

  // Try to fetch from multiple popular teams via API
  const teamsToQuery = POPULAR_TEAMS[sport].slice(0, 4);

  const promises = teamsToQuery.map(async (teamInfo) => {
    try {
      const teamRes = await axios.get(`${SPORTS_DB_BASE}/searchteams.php`, {
        params: { t: teamInfo.name },
        timeout: 6000,
      });
      const teams: Record<string, string>[] = teamRes.data?.teams ?? [];
      if (!teams.length) return [];

      const eventsRes = await axios.get(`${SPORTS_DB_BASE}/eventsnext.php`, {
        params: { id: teams[0].idTeam },
        timeout: 6000,
      });
      return (eventsRes.data?.events ?? []) as Record<string, string>[];
    } catch {
      return [];
    }
  });

  try {
    const results = await Promise.allSettled(promises);
    for (const result of results) {
      if (result.status === 'fulfilled') {
        for (const event of result.value) {
          const key = event.idEvent ?? `${event.strHomeTeam}-${event.strAwayTeam}-${event.dateEvent}`;
          if (!seen.has(key)) {
            seen.add(key);
            allGames.push(parseEventToGame(event, sport));
          }
        }
      }
    }
  } catch {
    // fall through to fallback
  }

  if (allGames.length >= 5) {
    allGames.sort((a, b) => a.date.localeCompare(b.date));
    return allGames.slice(0, 15);
  }

  return generateFallbackGames('', sport);
}

// ─────────────────────────────────────────────────────────────────────────────
// Teams database — expanded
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
    { name: 'San Diego Padres', abbr: 'SDP' },
    { name: 'Texas Rangers', abbr: 'TEX' },
    { name: 'New York Mets', abbr: 'NYM' },
    { name: 'St. Louis Cardinals', abbr: 'STL' },
    { name: 'Chicago White Sox', abbr: 'CWS' },
    { name: 'Minnesota Twins', abbr: 'MIN' },
    { name: 'Toronto Blue Jays', abbr: 'TOR' },
    { name: 'Seattle Mariners', abbr: 'SEA' },
    { name: 'Cleveland Guardians', abbr: 'CLE' },
    { name: 'Baltimore Orioles', abbr: 'BAL' },
    { name: 'Milwaukee Brewers', abbr: 'MIL' },
    { name: 'Tampa Bay Rays', abbr: 'TBR' },
    { name: 'Arizona Diamondbacks', abbr: 'ARI' },
    { name: 'Detroit Tigers', abbr: 'DET' },
    { name: 'Pittsburgh Pirates', abbr: 'PIT' },
    { name: 'Cincinnati Reds', abbr: 'CIN' },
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
    { name: 'Dallas Mavericks', abbr: 'DAL' },
    { name: 'Philadelphia 76ers', abbr: 'PHI' },
    { name: 'New York Knicks', abbr: 'NYK' },
    { name: 'Brooklyn Nets', abbr: 'BKN' },
    { name: 'Sacramento Kings', abbr: 'SAC' },
    { name: 'Memphis Grizzlies', abbr: 'MEM' },
    { name: 'LA Clippers', abbr: 'LAC' },
    { name: 'Minnesota Timberwolves', abbr: 'MIN' },
    { name: 'Oklahoma City Thunder', abbr: 'OKC' },
    { name: 'Indiana Pacers', abbr: 'IND' },
    { name: 'Chicago Bulls', abbr: 'CHI' },
    { name: 'Toronto Raptors', abbr: 'TOR' },
    { name: 'San Antonio Spurs', abbr: 'SAS' },
    { name: 'New Orleans Pelicans', abbr: 'NOP' },
    { name: 'Houston Rockets', abbr: 'HOU' },
    { name: 'Atlanta Hawks', abbr: 'ATL' },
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
    { name: 'Green Bay Packers', abbr: 'GB' },
    { name: 'Cincinnati Bengals', abbr: 'CIN' },
    { name: 'New York Giants', abbr: 'NYG' },
    { name: 'New York Jets', abbr: 'NYJ' },
    { name: 'Pittsburgh Steelers', abbr: 'PIT' },
    { name: 'Los Angeles Rams', abbr: 'LAR' },
    { name: 'Los Angeles Chargers', abbr: 'LAC' },
    { name: 'Seattle Seahawks', abbr: 'SEA' },
    { name: 'Denver Broncos', abbr: 'DEN' },
    { name: 'Minnesota Vikings', abbr: 'MIN' },
    { name: 'Jacksonville Jaguars', abbr: 'JAX' },
    { name: 'Cleveland Browns', abbr: 'CLE' },
    { name: 'Houston Texans', abbr: 'HOU' },
    { name: 'Tampa Bay Buccaneers', abbr: 'TB' },
    { name: 'Las Vegas Raiders', abbr: 'LV' },
    { name: 'New England Patriots', abbr: 'NE' },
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
    { name: 'Arsenal', abbr: 'ARS' },
    { name: 'Manchester United', abbr: 'MUN' },
    { name: 'Chelsea', abbr: 'CHE' },
    { name: 'Juventus', abbr: 'JUV' },
    { name: 'AC Milan', abbr: 'ACM' },
    { name: 'Borussia Dortmund', abbr: 'BVB' },
    { name: 'Tottenham', abbr: 'TOT' },
    { name: 'Napoli', abbr: 'NAP' },
    { name: 'Benfica', abbr: 'BEN' },
    { name: 'Porto', abbr: 'POR' },
    { name: 'Ajax', abbr: 'AJX' },
    { name: 'River Plate', abbr: 'RIV' },
    { name: 'Boca Juniors', abbr: 'BOC' },
    { name: 'Flamengo', abbr: 'FLA' },
    { name: 'America', abbr: 'AME' },
    { name: 'Chivas', abbr: 'CHI' },
  ],
};

const GAME_TIMES: Record<Sport, string[]> = {
  baseball: ['19:05', '13:10', '18:40', '20:10', '16:05', '19:10', '18:10', '13:35', '17:05', '19:40', '14:10', '18:05'],
  basketball: ['19:30', '20:00', '21:30', '19:00', '20:30', '18:00', '21:00', '19:30', '20:00', '17:30', '15:00', '20:30'],
  football: ['13:00', '16:25', '20:20', '13:00', '16:05', '13:00', '16:25', '20:15', '13:00', '16:25', '18:00', '20:20'],
  soccer: ['15:00', '17:30', '20:00', '21:00', '14:00', '16:00', '18:30', '20:45', '15:30', '17:00', '21:00', '13:00'],
};

const VENUES: Record<Sport, string[]> = {
  baseball: ['Yankee Stadium', 'Dodger Stadium', 'Minute Maid Park', 'Truist Park', 'Fenway Park', 'Wrigley Field', 'Oracle Park', 'Citizens Bank Park', 'Petco Park', 'Globe Life Field', 'Citi Field', 'Busch Stadium'],
  basketball: ['Chase Center', 'TD Garden', 'Crypto.com Arena', 'Ball Arena', 'Kaseya Center', 'Fiserv Forum', 'Footprint Center', 'Rocket Mortgage FieldHouse', 'American Airlines Center', 'Wells Fargo Center', 'Madison Square Garden', 'Barclays Center'],
  football: ['Arrowhead Stadium', 'Levi\'s Stadium', 'AT&T Stadium', 'Highmark Stadium', 'Lincoln Financial Field', 'M&T Bank Stadium', 'Hard Rock Stadium', 'Ford Field', 'Lambeau Field', 'Paycor Stadium', 'MetLife Stadium', 'Acrisure Stadium'],
  soccer: ['Santiago Bernabeu', 'Camp Nou', 'Etihad Stadium', 'Allianz Arena', 'Anfield', 'Parc des Princes', 'San Siro', 'Metropolitano', 'Emirates Stadium', 'Old Trafford', 'Stamford Bridge', 'Allianz Stadium'],
};

function generateFallbackGames(query: string, sport: Sport): Game[] {
  const teams = POPULAR_TEAMS[sport];
  const filtered = query
    ? teams.filter((t) => t.name.toLowerCase().includes(query.toLowerCase()))
    : teams;

  const pool = filtered.length ? filtered : teams;
  const games: Game[] = [];
  const times = GAME_TIMES[sport];
  const venues = VENUES[sport];
  const usedPairs = new Set<string>();

  const totalGames = Math.min(12, Math.floor(pool.length / 2) * 2);

  for (let i = 0; i < totalGames; i++) {
    let homeIdx: number, awayIdx: number;
    let attempts = 0;

    do {
      homeIdx = Math.floor(Math.random() * pool.length);
      awayIdx = Math.floor(Math.random() * pool.length);
      attempts++;
    } while (
      (homeIdx === awayIdx || usedPairs.has(`${homeIdx}-${awayIdx}`)) &&
      attempts < 50
    );

    if (homeIdx === awayIdx) continue;
    usedPairs.add(`${homeIdx}-${awayIdx}`);

    const home = pool[homeIdx];
    const away = pool[awayIdx];
    const daysAhead = Math.floor(i / 3) + 1 + Math.floor(Math.random() * 3);
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);

    games.push({
      id: `upcoming-${sport}-${i}-${Date.now()}`,
      homeTeam: { id: `h-${homeIdx}`, name: home.name, abbreviation: home.abbr },
      awayTeam: { id: `a-${awayIdx}`, name: away.name, abbreviation: away.abbr },
      date: date.toISOString().split('T')[0],
      homeScore: undefined,
      awayScore: undefined,
      status: 'scheduled',
      sport,
      time: times[i % times.length],
      venue: venues[i % venues.length],
    });
  }

  games.sort((a, b) => a.date.localeCompare(b.date));
  return games;
}
