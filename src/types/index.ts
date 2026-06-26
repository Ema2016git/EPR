export type Sport = 'baseball' | 'basketball' | 'football' | 'soccer';

export interface SportConfig {
  id: Sport;
  name: string;
  emoji: string;
  color: string;
  bgGradient: string;
}

export interface Team {
  id: string;
  name: string;
  abbreviation: string;
  city?: string;
  logo?: string;
}

export interface Game {
  id: string;
  homeTeam: Team;
  awayTeam: Team;
  date: string;
  homeScore?: number;
  awayScore?: number;
  status: 'scheduled' | 'live' | 'final';
  sport: Sport;
  season?: string;
  venue?: string;
  time?: string;
}

export interface PlayerStat {
  name: string;
  team: string;
  value: number;
  label: string;
}

export interface StatAnalysis {
  metric: string;
  expected: number;
  actual?: number;
  probability: number;
  interpretation: string;
  category: 'scoring' | 'pitching' | 'defense' | 'offense';
}

export interface ProbabilisticAnalysis {
  game: Game;
  scoreExplanation: string;
  winProbability: { home: number; away: number };
  keyStats: StatAnalysis[];
  topPerformers: PlayerStat[];
  historicalContext: string;
  confidenceLevel: number;
  scorePrediction?: { home: number; away: number };
  keyFactors: string[];
  probabilityDistribution: { score: string; probability: number }[];
}

export interface SearchResult {
  games: Game[];
  total: number;
  sport: Sport;
}
