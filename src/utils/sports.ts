import type { SportConfig } from '../types';

export const SPORTS: SportConfig[] = [
  {
    id: 'baseball',
    name: 'Baseball (MLB)',
    emoji: '⚾',
    color: '#f59e0b',
    bgGradient: 'from-amber-900/40 to-amber-800/20',
  },
  {
    id: 'basketball',
    name: 'Basketball (NBA)',
    emoji: '🏀',
    color: '#f97316',
    bgGradient: 'from-orange-900/40 to-orange-800/20',
  },
  {
    id: 'football',
    name: 'American Football (NFL)',
    emoji: '🏈',
    color: '#22c55e',
    bgGradient: 'from-green-900/40 to-green-800/20',
  },
  {
    id: 'soccer',
    name: 'Soccer / Fútbol',
    emoji: '⚽',
    color: '#3b82f6',
    bgGradient: 'from-blue-900/40 to-blue-800/20',
  },
];

export const getSportConfig = (sport: string) =>
  SPORTS.find((s) => s.id === sport) ?? SPORTS[0];
