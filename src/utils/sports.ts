import type { SportConfig } from '../types';
import mlbLogo from '../assets/logos/mlb.svg';
import nbaLogo from '../assets/logos/nba.svg';
import nflLogo from '../assets/logos/nfl.svg';
import soccerLogo from '../assets/logos/soccer.svg';

export const SPORTS: SportConfig[] = [
  {
    id: 'baseball',
    name: 'Baseball (MLB)',
    logo: mlbLogo,
    color: '#BF0D3E',
    bgGradient: 'from-red-900/40 to-blue-900/20',
  },
  {
    id: 'basketball',
    name: 'Basketball (NBA)',
    logo: nbaLogo,
    color: '#1D428A',
    bgGradient: 'from-blue-900/40 to-red-900/20',
  },
  {
    id: 'football',
    name: 'American Football (NFL)',
    logo: nflLogo,
    color: '#013369',
    bgGradient: 'from-blue-900/40 to-red-900/20',
  },
  {
    id: 'soccer',
    name: 'Fútbol',
    logo: soccerLogo,
    color: '#1B5E20',
    bgGradient: 'from-green-900/40 to-green-800/20',
  },
];

export const getSportConfig = (sport: string) =>
  SPORTS.find((s) => s.id === sport) ?? SPORTS[0];
