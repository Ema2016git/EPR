import type { Game, ProbabilisticAnalysis, StatAnalysis, PlayerStat, HeadToHead, WeatherCondition, InjuryInfo, BettingLine, Sport } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const rand = (min: number, max: number, decimals = 1) =>
  parseFloat((Math.random() * (max - min) + min).toFixed(decimals));

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Poisson PMF for score probability modeling */
function poissonPMF(k: number, lambda: number): number {
  let logP = -lambda + k * Math.log(lambda);
  for (let i = 1; i <= k; i++) logP -= Math.log(i);
  return Math.exp(logP);
}

function buildDistribution(lambda: number, range: number): { score: string; probability: number }[] {
  const dist: { score: string; probability: number }[] = [];
  for (let k = 0; k <= range; k++) {
    const p = poissonPMF(k, lambda);
    if (p > 0.005) dist.push({ score: String(k), probability: Math.round(p * 1000) / 10 });
  }
  return dist;
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared generators for new features
// ─────────────────────────────────────────────────────────────────────────────

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateH2H(game: Game): HeadToHead {
  const total = Math.floor(rand(8, 40, 0));
  const homeWins = Math.floor(rand(2, total - 2, 0));
  const draws = game.sport === 'soccer' ? Math.floor(rand(1, Math.min(6, total - homeWins), 0)) : 0;
  const awayWins = total - homeWins - draws;
  const streakTeam = Math.random() > 0.5;
  const lastScores = game.sport === 'baseball' ? `${rand(2, 8, 0)}-${rand(1, 7, 0)}` :
    game.sport === 'basketball' ? `${rand(100, 125, 0)}-${rand(98, 120, 0)}` :
    game.sport === 'football' ? `${rand(14, 35, 0)}-${rand(10, 31, 0)}` :
    `${rand(0, 3, 0)}-${rand(0, 2, 0)}`;
  const daysAgo = Math.floor(rand(30, 300, 0));
  const lastDate = new Date();
  lastDate.setDate(lastDate.getDate() - daysAgo);

  return {
    homeWins,
    awayWins,
    draws,
    totalGames: total,
    homeStreak: streakTeam ? Math.floor(rand(1, 5, 0)) : 0,
    awayStreak: streakTeam ? 0 : Math.floor(rand(1, 5, 0)),
    lastResult: `${streakTeam ? game.homeTeam.name : game.awayTeam.name} ${lastScores}`,
    lastDate: lastDate.toISOString().split('T')[0],
  };
}

const WEATHER_CONDITIONS: WeatherCondition['condition'][] = ['sunny', 'cloudy', 'rainy', 'windy', 'dome'];

const WEATHER_IMPACTS: Record<Sport, Record<string, { impact: string; metrics: string[] }>> = {
  baseball: {
    sunny: { impact: 'Condiciones ideales. El sol puede dificultar fly balls en innings tardios.', metrics: ['Fly balls', 'HR'] },
    cloudy: { impact: 'Buena visibilidad. Sin factor climático relevante.', metrics: [] },
    rainy: { impact: 'Riesgo de retraso. El terreno mojado afecta el fildeo y la velocidad de rolatas.', metrics: ['Errores', 'Hits por rolata', 'Robo de bases'] },
    windy: { impact: 'Viento fuerte modifica la trayectoria de fly balls y HR. Factor clave para bateadores de poder.', metrics: ['HR', 'Fly balls', 'Ponches'] },
    dome: { impact: 'Estadio techado — clima controlado, sin factores externos.', metrics: [] },
    snowy: { impact: 'Condiciones extremas. Raro en MLB pero afectaría todo.', metrics: ['Todo'] },
  },
  basketball: {
    sunny: { impact: 'Sin impacto — juego en cancha interior.', metrics: [] },
    cloudy: { impact: 'Sin impacto — juego en cancha interior.', metrics: [] },
    rainy: { impact: 'Sin impacto directo, pero podría afectar asistencia y energía del público.', metrics: ['Factor cancha'] },
    windy: { impact: 'Sin impacto — juego en cancha interior.', metrics: [] },
    dome: { impact: 'Cancha interior — condiciones controladas como siempre.', metrics: [] },
    snowy: { impact: 'Sin impacto en cancha, pero viajes del equipo visitante podrían verse afectados.', metrics: ['Fatiga visitante'] },
  },
  football: {
    sunny: { impact: 'Condiciones ideales para el juego aéreo. Calor excesivo puede afectar en el 4to cuarto.', metrics: ['Yardas por pase', 'Fatiga'] },
    cloudy: { impact: 'Buenas condiciones. Sin factor climático significativo.', metrics: [] },
    rainy: { impact: 'Lluvia afecta el grip del balón. Esperen más corridas y menos pases largos.', metrics: ['Fumbles', 'Yardas por pase', 'Yardas por carrera', 'Intercepciones'] },
    windy: { impact: 'Viento fuerte impacta field goals y pases largos. Favorece el juego terrestre.', metrics: ['Field goals', 'Pases largos', 'Punts'] },
    dome: { impact: 'Estadio techado — clima controlado, favorece el juego aéreo.', metrics: [] },
    snowy: { impact: 'Nieve cambia el juego por completo. El terreno resbaloso favorece al equipo con mejor juego terrestre.', metrics: ['Todo', 'Turnovers'] },
  },
  soccer: {
    sunny: { impact: 'Condiciones ideales. El calor puede afectar el ritmo en el segundo tiempo.', metrics: ['Ritmo', 'Fatiga'] },
    cloudy: { impact: 'Buenas condiciones para fútbol. Sin factores externos relevantes.', metrics: [] },
    rainy: { impact: 'Cancha mojada acelera el balón. Favorece pases rasos y dificulta el control.', metrics: ['Posesión', 'Pases completados', 'Disparos lejanos'] },
    windy: { impact: 'Viento afecta centros, tiros de esquina y tiros libres lejanos.', metrics: ['Centros', 'Tiros libres', 'Balón aéreo'] },
    dome: { impact: 'Estadio techado — condiciones controladas.', metrics: [] },
    snowy: { impact: 'Nieve altera el rebote y la velocidad del balón. Juego más directo y menos elaborado.', metrics: ['Control', 'Pases', 'xG'] },
  },
};

function generateWeather(game: Game): WeatherCondition {
  const hasVenue = !!game.venue;
  const isDome = hasVenue && ['dome', 'center', 'arena', 'forum', 'garden'].some(w => game.venue!.toLowerCase().includes(w));
  const condition: WeatherCondition['condition'] = isDome ? 'dome' :
    game.sport === 'basketball' ? 'dome' : pick(WEATHER_CONDITIONS.filter(c => c !== 'snowy'));

  const impactData = WEATHER_IMPACTS[game.sport][condition] ?? WEATHER_IMPACTS[game.sport]['sunny'];

  return {
    temp: condition === 'dome' ? 21 : Math.round(rand(15, 38, 0)),
    wind: condition === 'dome' ? 0 : condition === 'windy' ? Math.round(rand(25, 50, 0)) : Math.round(rand(3, 18, 0)),
    condition,
    humidity: condition === 'rainy' ? Math.round(rand(75, 95, 0)) : condition === 'dome' ? 45 : Math.round(rand(30, 70, 0)),
    impact: impactData.impact,
    affectedMetrics: impactData.metrics,
  };
}

const PLAYER_NAMES: Record<Sport, Record<string, string[]>> = {
  baseball: {
    SP: ['Abridor', 'Lanzador Titular'],
    C: ['Catcher', 'Receptor'],
    SS: ['Shortstop', 'Campocorto'],
    OF: ['Outfielder', 'Jardinero'],
    '1B': ['Primera Base', 'Inicialista'],
    RP: ['Relevista', 'Closer'],
  },
  basketball: {
    PG: ['Base', 'Point Guard'],
    SG: ['Escolta', 'Shooting Guard'],
    SF: ['Alero', 'Small Forward'],
    PF: ['Ala-Pivot', 'Power Forward'],
    C: ['Pivot', 'Center'],
  },
  football: {
    QB: ['Quarterback', 'Mariscal'],
    RB: ['Running Back', 'Corredor'],
    WR: ['Wide Receiver', 'Receptor'],
    TE: ['Tight End'],
    LB: ['Linebacker'],
    CB: ['Cornerback', 'Esquinero'],
    DE: ['Defensive End'],
  },
  soccer: {
    GK: ['Portero', 'Arquero'],
    CB: ['Central', 'Defensa Central'],
    LB: ['Lateral Izq.', 'Defensa'],
    CM: ['Mediocampista', 'Volante'],
    CAM: ['Mediapunta', 'Enganche'],
    ST: ['Delantero', 'Centro Delantero'],
    RW: ['Extremo Der.', 'Punta'],
  },
};

const INJURY_STATUSES: InjuryInfo['status'][] = ['out', 'doubtful', 'questionable'];

function generateInjuries(game: Game): InjuryInfo[] {
  const positions = Object.keys(PLAYER_NAMES[game.sport]);
  const injuries: InjuryInfo[] = [];
  const count = Math.floor(rand(2, 6, 0));

  for (let i = 0; i < count; i++) {
    const pos = pick(positions);
    const names = PLAYER_NAMES[game.sport][pos];
    const team: 'home' | 'away' = Math.random() > 0.5 ? 'home' : 'away';
    const status = pick(INJURY_STATUSES);
    const impact: InjuryInfo['impact'] = status === 'out' ? (Math.random() > 0.5 ? 'high' : 'medium') :
      status === 'doubtful' ? 'medium' : 'low';

    const notes = [
      'Lesión en rodilla', 'Molestia muscular', 'Esguince de tobillo',
      'Contusión en hombro', 'Lesión en isquiotibial', 'Dolor lumbar',
      'Protocolo de conmoción', 'Lesión en muñeca', 'Tendinitis',
      'Descanso preventivo', 'Tensión en cuádriceps', 'Lesión en codo',
    ];

    injuries.push({
      playerName: `${pick(names)} #${Math.floor(rand(1, 55, 0))}`,
      team,
      position: pos,
      status,
      impact,
      note: pick(notes),
    });
  }

  return injuries;
}

function generateBettingLines(winProb: number, predictedTotal: number, sport: Sport): BettingLine {
  const homeFavorite = winProb >= 50;
  const favoriteProb = Math.max(winProb, 100 - winProb) / 100;

  const toMoneyline = (prob: number) => {
    if (prob >= 0.5) return Math.round(-100 * prob / (1 - prob));
    return Math.round(100 * (1 - prob) / prob);
  };

  const spreadMap: Record<Sport, number> = { baseball: 1.5, basketball: 1, football: 1, soccer: 0.5 };
  const rawSpread = (favoriteProb - 0.5) * (sport === 'basketball' ? 30 : sport === 'football' ? 20 : sport === 'soccer' ? 4 : 4);
  const spreadStep = spreadMap[sport];
  const spread = Math.round(rawSpread / spreadStep) * spreadStep;

  const overProb = rand(42, 58);

  return {
    homeMoneyline: toMoneyline(winProb / 100),
    awayMoneyline: toMoneyline((100 - winProb) / 100),
    spread: Math.max(spreadStep, spread),
    spreadFavorite: homeFavorite ? 'home' : 'away',
    overUnder: predictedTotal,
    overProbability: overProb,
    underProbability: Math.round((100 - overProb) * 10) / 10,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// BASEBALL — Predicciones
// ─────────────────────────────────────────────────────────────────────────────

function predictBaseball(game: Game): Omit<ProbabilisticAnalysis, 'game'> {
  const avgRunsPerGame = 8.8;
  const lambda = avgRunsPerGame / 2;

  const homeERA = rand(2.8, 5.5);
  const awayERA = rand(2.8, 5.5);
  const homeK = rand(5, 11, 0);
  const awayK = rand(5, 11, 0);
  const homeOBP = rand(0.300, 0.380);
  const awayOBP = rand(0.300, 0.380);
  const homeWHIP = rand(0.95, 1.60);
  const awayWHIP = rand(0.95, 1.60);
  const homeHR = rand(0.8, 2.5);
  const awayHR = rand(0.8, 2.5);

  const homeAdv = 3;
  const eraFactor = (awayERA - homeERA) * 4;
  const obpFactor = (homeOBP - awayOBP) * 60;
  const homeWinProb = clamp(50 + homeAdv + eraFactor + obpFactor, 25, 75);

  const predictedHome = Math.round(clamp(lambda - (homeERA - 4) * 0.5 + rand(-1, 1), 1, 10));
  const predictedAway = Math.round(clamp(lambda - (awayERA - 4) * 0.5 + rand(-1, 1), 1, 10));

  const keyStats: StatAnalysis[] = [
    {
      metric: 'Ponches Proyectados (K) - Abridor Local',
      expected: 7.2,
      actual: homeK,
      probability: rand(55, 85),
      interpretation: `Se proyectan ~${homeK} K para el abridor local. ${homeK > 8 ? 'Un lanzador en racha con slider/curveball dominante que podría silenciar al lineup visitante.' : homeK < 6 ? 'Riesgo de que el lineup visitante haga contacto temprano — clave que el bullpen esté listo.' : 'Desempeño esperado de un abridor sólido. El lineup rival debería ser competitivo.'}`,
      category: 'pitching',
    },
    {
      metric: 'Ponches Proyectados (K) - Abridor Visitante',
      expected: 7.2,
      actual: awayK,
      probability: rand(55, 85),
      interpretation: `Se esperan ~${awayK} K del abridor visitante. ${awayK > 9 ? 'Pitcheo élite — el lineup local necesitará paciencia y selección de zona.' : 'Un abridor manejable si la ofensa local es disciplinada.'}`,
      category: 'pitching',
    },
    {
      metric: 'ERA del Probable Abridor Local',
      expected: 4.0,
      actual: homeERA,
      probability: rand(55, 82),
      interpretation: `ERA de ${homeERA} — ${homeERA < 3.5 ? 'as de rotación. Bajo riesgo de rally ofensivo visitante. Esperen un pitcher\'s duel.' : homeERA > 4.5 ? 'vulnerable a líneas y fly balls. El equipo visitante debería generar oportunidades tempranas.' : 'abridor promedio de liga. El resultado dependerá de quién genere presión primero.'}`,
      category: 'pitching',
    },
    {
      metric: 'OBP del Lineup Local',
      expected: 0.330,
      actual: homeOBP,
      probability: rand(50, 78),
      interpretation: `OBP ${homeOBP.toFixed(3)} — ${homeOBP > 0.350 ? 'lineup peligroso que pondrá corredores en base constantemente. Presión sostenida sobre el pitcheo rival.' : 'el lineup tendrá que ser selectivo y capitalizar pocas oportunidades.'}`,
      category: 'offense',
    },
    {
      metric: 'Jonrones Esperados (Combinados)',
      expected: 2.4,
      actual: homeHR + awayHR,
      probability: rand(40, 72),
      interpretation: `Se proyectan ~${(homeHR + awayHR).toFixed(1)} HR combinados. ${homeHR + awayHR > 3.5 ? 'Ambos lineups tienen poder — esperen que el marcador lo reflejen los cuadrangulares.' : 'Juego de pequeña bola probable: hit & run, robos y situational hitting serán clave.'}`,
      category: 'offense',
    },
    {
      metric: 'WHIP del Abridor Local',
      expected: 1.25,
      actual: homeWHIP,
      probability: rand(50, 80),
      interpretation: `WHIP de ${homeWHIP.toFixed(2)} — ${homeWHIP < 1.10 ? 'control élite. Pocos corredores en base, economía de pitcheos.' : homeWHIP > 1.40 ? 'tráfico constante en las bases. El bullpen será clave a partir de la 5ta entrada.' : 'nivel aceptable para un abridor de medio de rotación.'}`,
      category: 'pitching',
    },
  ];

  const topPerformers: PlayerStat[] = [
    { name: 'Abridor Local (Proy.)', team: game.homeTeam.name, value: homeK, label: 'K Esperados' },
    { name: 'Abridor Visitante (Proy.)', team: game.awayTeam.name, value: awayK, label: 'K Esperados' },
    { name: 'Bat. Estrella Local', team: game.homeTeam.name, value: rand(1, 3, 0), label: 'Hits Proy.' },
    { name: 'Bat. Estrella Visitante', team: game.awayTeam.name, value: rand(1, 3, 0), label: 'Hits Proy.' },
    { name: 'Cerrador Local', team: game.homeTeam.name, value: homeWHIP, label: 'WHIP' },
    { name: 'Cerrador Visitante', team: game.awayTeam.name, value: awayWHIP, label: 'WHIP' },
  ];

  const favorite = homeWinProb >= 50 ? game.homeTeam.name : game.awayTeam.name;
  const favProb = Math.max(homeWinProb, 100 - homeWinProb);

  return {
    scoreExplanation: `${favorite} es favorito con ${Math.round(favProb)}% de probabilidad. ` +
      `El abridor local (ERA ${homeERA}, ~${homeK} K) se mide al visitante (ERA ${awayERA}, ~${awayK} K). ` +
      `Con OBPs de ${homeOBP.toFixed(3)} vs ${awayOBP.toFixed(3)}, se proyecta un marcador aproximado de ${predictedHome}-${predictedAway}. ` +
      `${Math.abs(homeERA - awayERA) > 1.5 ? 'La diferencia en ERA es significativa — el mejor abridor debería dominar.' : 'Ambos abridores son competitivos — esperen un juego cerrado.'}`,
    winProbability: { home: Math.round(homeWinProb), away: Math.round(100 - homeWinProb) },
    keyStats,
    topPerformers,
    historicalContext: `En la era moderna MLB, el marcador ${predictedHome}-${predictedAway} ocurre en ~${rand(4, 15)}% de juegos. Equipos con ERA < 3.5 ganan ~${rand(62, 72)}% de sus aperturas. La ventaja de jugar de local en MLB es ~${rand(52, 56)}%.`,
    confidenceLevel: rand(65, 85),
    scorePrediction: { home: predictedHome, away: predictedAway },
    keyFactors: [
      `ERA: ${homeERA} (local) vs ${awayERA} (visitante) — ${homeERA < awayERA ? 'ventaja local en pitcheo' : 'ventaja visitante en pitcheo'}`,
      `Ponches proyectados: ${homeK} K (local) vs ${awayK} K (visitante)`,
      `OBP del lineup: ${homeOBP.toFixed(3)} (local) vs ${awayOBP.toFixed(3)} (visitante)`,
      'Condiciones del estadio (viento, altitud) influyen en el vuelo de la pelota',
      'La profundidad del bullpen será determinante en entradas tardías',
      `Ventaja de local: +${homeAdv}% de probabilidad base`,
    ],
    probabilityDistribution: buildDistribution(lambda, 14),
    headToHead: generateH2H(game),
    weather: generateWeather(game),
    injuries: generateInjuries(game),
    bettingLines: generateBettingLines(homeWinProb, predictedHome + predictedAway, 'baseball'),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// BASKETBALL — Predicciones
// ─────────────────────────────────────────────────────────────────────────────

function predictBasketball(game: Game): Omit<ProbabilisticAnalysis, 'game'> {
  const avgNBAPts = 113.5;

  const homeFG = rand(43, 52);
  const awayFG = rand(43, 52);
  const home3P = rand(33, 42);
  const away3P = rand(33, 42);
  const homeTOV = rand(10, 17, 0);
  const awayTOV = rand(10, 17, 0);
  const homeReb = rand(40, 52, 0);
  const awayReb = rand(40, 52, 0);

  const homeAdv = 3.5;
  const fgFactor = (homeFG - awayFG) * 1.5;
  const tovFactor = (awayTOV - homeTOV) * 0.8;
  const homeWinProb = clamp(50 + homeAdv + fgFactor + tovFactor, 25, 75);

  const predictedHome = Math.round(avgNBAPts + (homeFG - 47) * 1.5 + rand(-3, 3));
  const predictedAway = Math.round(avgNBAPts + (awayFG - 47) * 1.5 + rand(-3, 3));

  const keyStats: StatAnalysis[] = [
    {
      metric: '% Tiro de Campo Proyectado - Local',
      expected: 47.0,
      actual: homeFG,
      probability: rand(55, 82),
      interpretation: `Se proyecta ${homeFG}% FG — ${homeFG > 50 ? 'ofensa muy eficiente. Si atacan la pintura con éxito, será difícil detenerlos.' : homeFG < 44 ? 'posible noche fría. Necesitarán volumen de triples y tiros libres para compensar.' : 'eficiencia promedio — el resultado dependerá de la defensa y el rebote.'}`,
      category: 'offense',
    },
    {
      metric: '% Triples Proyectado - Visitante',
      expected: 36.5,
      actual: away3P,
      probability: rand(50, 78),
      interpretation: `Se espera ${away3P}% desde el arco — ${away3P > 40 ? 'cuidado: el visitante puede explotar con una lluvia de triples que cambie el juego.' : away3P < 33 ? 'si el tiro exterior no cae, el visitante dependerá del mid-range y penetración.' : 'porcentaje competitivo que mantendrá el marcador cerrado.'}`,
      category: 'offense',
    },
    {
      metric: 'Turnovers Proyectados - Local',
      expected: 13.5,
      actual: homeTOV,
      probability: rand(55, 82),
      interpretation: `Se proyectan ${homeTOV} pérdidas — ${homeTOV > 15 ? 'ALERTA: muchas posesiones regaladas. La defensa rival generará puntos fáciles en transición.' : homeTOV < 11 ? 'cuidado del balón élite. El base local debería controlar el ritmo.' : 'nivel aceptable de turnovers para un juego NBA moderno.'}`,
      category: 'defense',
    },
    {
      metric: 'Rebotes Proyectados - Local',
      expected: 44.0,
      actual: homeReb,
      probability: rand(50, 78),
      interpretation: `${homeReb} rebotes proyectados — ${homeReb > 48 ? 'dominio en el cristal. Las segundas oportunidades serán una ventaja decisiva.' : homeReb < 40 ? 'desventaja en el tablero. El rival capitalizará rebotes ofensivos.' : 'batalla equilibrada en los tableros.'}`,
      category: 'defense',
    },
    {
      metric: 'Puntos Proyectados - Local',
      expected: avgNBAPts,
      actual: predictedHome,
      probability: rand(50, 75),
      interpretation: `Se proyectan ~${predictedHome} puntos — ${predictedHome > 120 ? 'ritmo alto de posesiones. Esperen un juego abierto con transiciones rápidas.' : predictedHome < 105 ? 'juego de ritmo lento, posiblemente controlado por la defensa.' : 'anotación dentro del rango esperado NBA.'}`,
      category: 'scoring',
    },
    {
      metric: '% Tiro de Campo Proyectado - Visitante',
      expected: 47.0,
      actual: awayFG,
      probability: rand(50, 78),
      interpretation: `Se proyecta ${awayFG}% FG visitante — ${awayFG > 49 ? 'el visitante llega afinado. La defensa local deberá presionar en el perímetro.' : 'la defensa local tiene oportunidad de limitar la eficiencia rival.'}`,
      category: 'offense',
    },
  ];

  const topPerformers: PlayerStat[] = [
    { name: 'Estrella Local (Proy.)', team: game.homeTeam.name, value: rand(22, 38, 0), label: 'Pts Proy.' },
    { name: 'Estrella Visitante (Proy.)', team: game.awayTeam.name, value: rand(20, 35, 0), label: 'Pts Proy.' },
    { name: 'Reboteador Clave', team: game.homeTeam.name, value: rand(8, 14, 0), label: 'Reb Proy.' },
    { name: 'Asistidor Clave', team: game.awayTeam.name, value: rand(6, 12, 0), label: 'Ast Proy.' },
    { name: 'Tirador Local', team: game.homeTeam.name, value: rand(2, 6, 0), label: '3PT Proy.' },
    { name: 'Tirador Visitante', team: game.awayTeam.name, value: rand(2, 6, 0), label: '3PT Proy.' },
  ];

  const favorite = homeWinProb >= 50 ? game.homeTeam.name : game.awayTeam.name;

  return {
    scoreExplanation: `${favorite} es favorito con ${Math.round(Math.max(homeWinProb, 100 - homeWinProb))}% de probabilidad. ` +
      `Se proyecta un marcador de ~${predictedHome}-${predictedAway} (total: ${predictedHome + predictedAway}). ` +
      `La eficiencia de tiro (${homeFG}% vs ${awayFG}% FG) y el control de turnovers (${homeTOV} vs ${awayTOV}) serán los factores más importantes.`,
    winProbability: { home: Math.round(homeWinProb), away: Math.round(100 - homeWinProb) },
    keyStats,
    topPerformers,
    historicalContext: `La NBA promedió ${avgNBAPts} pts/equipo. Un total de ${predictedHome + predictedAway} pts es ${predictedHome + predictedAway > 230 ? 'alto — top 20% más ofensivos' : predictedHome + predictedAway < 210 ? 'bajo — juego defensivo' : 'típico de la era moderna'}. La ventaja de local en NBA es ~${rand(56, 62)}%.`,
    confidenceLevel: rand(62, 82),
    scorePrediction: { home: predictedHome, away: predictedAway },
    keyFactors: [
      `FG%: ${homeFG}% (local) vs ${awayFG}% (visitante)`,
      `Turnovers: ${homeTOV} (local) vs ${awayTOV} (visitante)`,
      `Dominio en rebotes: ${homeReb} vs ${awayReb}`,
      `Tiro de 3: ${home3P}% (local) vs ${away3P}% (visitante)`,
      `Ventaja de local: +${homeAdv}% base`,
      'Foul trouble y gestión de tiempos muertos serán determinantes en el 4to cuarto',
    ],
    probabilityDistribution: buildDistribution(avgNBAPts / 10, 15).map((d) => ({
      score: String(Math.round(Number(d.score) * 10 + 90)),
      probability: d.probability,
    })),
    headToHead: generateH2H(game),
    weather: generateWeather(game),
    injuries: generateInjuries(game),
    bettingLines: generateBettingLines(homeWinProb, predictedHome + predictedAway, 'basketball'),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// FOOTBALL — Predicciones
// ─────────────────────────────────────────────────────────────────────────────

function predictFootball(game: Game): Omit<ProbabilisticAnalysis, 'game'> {
  const avgNFLPts = 22.9;

  const homePassYds = rand(200, 320, 0);
  const awayPassYds = rand(200, 320, 0);
  const homeTDs = rand(2, 4, 0);
  const awayTDs = rand(1, 4, 0);
  const homeSacks = rand(1, 4, 0);
  const awaySacks = rand(1, 4, 0);
  const homeINTs = rand(0, 2, 0);
  const awayINTs = rand(0, 2, 0);

  const homeAdv = 3;
  const ydsFactor = (homePassYds - awayPassYds) * 0.03;
  const tdFactor = (homeTDs - awayTDs) * 3;
  const homeWinProb = clamp(50 + homeAdv + ydsFactor + tdFactor, 25, 75);

  const predictedHome = Math.round(homeTDs * 6.5 + rand(2, 6));
  const predictedAway = Math.round(awayTDs * 6.5 + rand(1, 5));

  const keyStats: StatAnalysis[] = [
    {
      metric: 'Yardas por Pase Proy. - Local',
      expected: 235,
      actual: homePassYds,
      probability: rand(50, 80),
      interpretation: `Se proyectan ${homePassYds} yardas aéreas — ${homePassYds > 280 ? 'QB élite con armas ofensivas. Esperen 2+ TDs por aire.' : homePassYds < 210 ? 'el ataque terrestre será la prioridad. El QB complementará con pases cortos.' : 'producción aérea balanceada, base de la ofensiva moderna.'}`,
      category: 'offense',
    },
    {
      metric: 'Touchdowns Proyectados - Local',
      expected: 2.8,
      actual: homeTDs,
      probability: rand(50, 78),
      interpretation: `Se esperan ~${homeTDs} TDs — ${homeTDs >= 4 ? 'ofensiva explosiva. La defensa rival tendrá problemas en red zone.' : homeTDs <= 1 ? 'posible dependencia de field goals. La red zone será un problema.' : 'producción esperada para una ofensiva competitiva.'}`,
      category: 'scoring',
    },
    {
      metric: 'Sacks Proyectados al QB Rival',
      expected: 2.5,
      actual: homeSacks,
      probability: rand(52, 80),
      interpretation: `Se proyectan ${homeSacks} sacks al QB visitante — ${homeSacks >= 3 ? 'rush defensivo dominante. El QB rival estará bajo presión constante.' : homeSacks === 0 ? 'la línea defensiva no generará presión suficiente.' : 'presión moderada que forzará decisiones rápidas.'}`,
      category: 'defense',
    },
    {
      metric: 'Intercepciones Proy. - Visitante',
      expected: 1.1,
      actual: awayINTs,
      probability: rand(45, 75),
      interpretation: `Se proyectan ${awayINTs} INTs del QB visitante — ${awayINTs >= 2 ? 'alto riesgo de turnovers. Esto podría cambiar por completo el momentum.' : awayINTs === 0 ? 'el QB visitante debería leer bien las coberturas defensivas.' : 'riesgo calculado — una INT en momento clave puede ser decisiva.'}`,
      category: 'defense',
    },
    {
      metric: 'Puntos Proyectados - Local',
      expected: avgNFLPts,
      actual: predictedHome,
      probability: rand(48, 72),
      interpretation: `Se proyectan ~${predictedHome} puntos — ${predictedHome > 30 ? 'juego ofensivo. Los TDs y yardage aéreo lo respaldan.' : predictedHome < 17 ? 'juego defensivo. Field goals y special teams serán importantes.' : 'rango esperado para un equipo NFL competitivo.'}`,
      category: 'scoring',
    },
    {
      metric: 'Yardas por Pase Proy. - Visitante',
      expected: 235,
      actual: awayPassYds,
      probability: rand(50, 78),
      interpretation: `Se proyectan ${awayPassYds} yardas aéreas visitantes — ${awayPassYds > 280 ? 'ataque aéreo peligroso. La secundaria local deberá estar afinada.' : 'producción manejable para la defensa local.'}`,
      category: 'offense',
    },
  ];

  const topPerformers: PlayerStat[] = [
    { name: 'QB Local (Proy.)', team: game.homeTeam.name, value: homePassYds, label: 'Yds Pase' },
    { name: 'QB Visitante (Proy.)', team: game.awayTeam.name, value: awayPassYds, label: 'Yds Pase' },
    { name: 'RB Destacado (Proy.)', team: game.homeTeam.name, value: rand(60, 120, 0), label: 'Yds Carrera' },
    { name: 'WR Estrella (Proy.)', team: game.awayTeam.name, value: rand(60, 110, 0), label: 'Yds Rec.' },
    { name: 'Pass Rusher Local', team: game.homeTeam.name, value: homeSacks, label: 'Sacks Proy.' },
    { name: 'Pass Rusher Visitante', team: game.awayTeam.name, value: awaySacks, label: 'Sacks Proy.' },
  ];

  const favorite = homeWinProb >= 50 ? game.homeTeam.name : game.awayTeam.name;

  return {
    scoreExplanation: `${favorite} es favorito con ${Math.round(Math.max(homeWinProb, 100 - homeWinProb))}% de probabilidad. ` +
      `Se proyecta un marcador de ~${predictedHome}-${predictedAway}. ` +
      `El ataque aéreo (${homePassYds} vs ${awayPassYds} yds), los TDs proyectados (${homeTDs} vs ${awayTDs}) y la presión defensiva (${homeSacks + awaySacks} sacks combinados) definirán el resultado.`,
    winProbability: { home: Math.round(homeWinProb), away: Math.round(100 - homeWinProb) },
    keyStats,
    topPerformers,
    historicalContext: `La NFL promedia ${avgNFLPts} pts/equipo. Un total de ${predictedHome + predictedAway} pts es ${predictedHome + predictedAway > 50 ? 'alto — top 25% más ofensivos' : predictedHome + predictedAway < 30 ? 'bajo — battle defensiva' : 'dentro del rango normal'}. La ventaja de local NFL es ~${rand(55, 60)}%.`,
    confidenceLevel: rand(60, 80),
    scorePrediction: { home: predictedHome, away: predictedAway },
    keyFactors: [
      `Yardaje aéreo: ${homePassYds} (local) vs ${awayPassYds} (visitante)`,
      `TDs proyectados: ${homeTDs} (local) vs ${awayTDs} (visitante)`,
      `Presión al QB: ${homeSacks} sacks locales vs ${awaySacks} visitantes`,
      `Turnovers potenciales: ${homeINTs} INT local vs ${awayINTs} visitante`,
      `Ventaja de local en NFL: +${homeAdv}% base`,
      'Special teams y field position serán determinantes',
    ],
    probabilityDistribution: buildDistribution(avgNFLPts / 7, 8).map((d) => ({
      score: String(Number(d.score) * 7),
      probability: d.probability,
    })),
    headToHead: generateH2H(game),
    weather: generateWeather(game),
    injuries: generateInjuries(game),
    bettingLines: generateBettingLines(homeWinProb, predictedHome + predictedAway, 'football'),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// SOCCER — Predicciones
// ─────────────────────────────────────────────────────────────────────────────

function predictSoccer(game: Game): Omit<ProbabilisticAnalysis, 'game'> {
  const avgGoals = 2.65;
  const lambda = avgGoals / 2;

  const homeXG = rand(0.8, 2.5);
  const awayXG = rand(0.5, 2.0);
  const homeShots = rand(10, 18, 0);
  const awayShots = rand(6, 14, 0);
  const homePossession = rand(42, 62);
  const homePasses = rand(380, 620, 0);

  const homeAdv = 5;
  const xgFactor = (homeXG - awayXG) * 15;
  const homeWinProb = clamp(50 + homeAdv + xgFactor, 20, 75);
  const drawProb = rand(22, 30);
  const adjHomeWin = homeWinProb * (100 - drawProb) / 100;
  const adjAwayWin = (100 - homeWinProb) * (100 - drawProb) / 100;

  const predictedHome = Math.round(clamp(homeXG + rand(-0.5, 0.5), 0, 5));
  const predictedAway = Math.round(clamp(awayXG + rand(-0.5, 0.5), 0, 4));

  const keyStats: StatAnalysis[] = [
    {
      metric: 'xG Proyectado - Local',
      expected: 1.3,
      actual: homeXG,
      probability: rand(52, 80),
      interpretation: `xG proyectado ${homeXG.toFixed(2)} — ${homeXG > 2.0 ? 'creación ofensiva élite. Esperan generar oportunidades claras de gol.' : homeXG < 1.0 ? 'pocas oportunidades de calidad. Dependerán de contragolpe o balón parado.' : 'volumen de oportunidades competitivo.'}`,
      category: 'offense',
    },
    {
      metric: 'xG Proyectado - Visitante',
      expected: 1.1,
      actual: awayXG,
      probability: rand(50, 78),
      interpretation: `xG visitante de ${awayXG.toFixed(2)} — ${awayXG > 1.8 ? 'el visitante es peligroso. El portero local será exigido.' : 'menos amenaza ofensiva. La defensa local debería contener.'}`,
      category: 'offense',
    },
    {
      metric: 'Remates al Arco Proy. - Local',
      expected: 5.5,
      actual: homeShots,
      probability: rand(50, 75),
      interpretation: `${homeShots} disparos proyectados — ${homeShots > 15 ? 'volumen ofensivo alto. El portero rival tendrá mucho trabajo.' : homeShots < 8 ? 'eficiencia sobre volumen. Necesitarán definir las pocas oportunidades.' : 'volumen esperado para un equipo competitivo.'}`,
      category: 'offense',
    },
    {
      metric: 'Posesión Proyectada - Local',
      expected: 50.0,
      actual: homePossession,
      probability: rand(50, 75),
      interpretation: `${homePossession.toFixed(0)}% de posesión — ${homePossession > 58 ? 'dominio táctico. Estilo de juego basado en circulación y presión alta.' : homePossession < 43 ? 'apuesta por contragolpe. Cederán el balón pero buscarán transiciones letales.' : 'equilibrio táctico entre ambos equipos.'}`,
      category: 'offense',
    },
    {
      metric: 'Goles Totales Proyectados',
      expected: avgGoals,
      actual: predictedHome + predictedAway,
      probability: Math.round(poissonPMF(predictedHome + predictedAway, avgGoals) * 300),
      interpretation: `Se proyectan ${predictedHome + predictedAway} goles — ${predictedHome + predictedAway >= 4 ? 'juego abierto con espacios. Ambas defensas serán exigidas.' : predictedHome + predictedAway <= 1 ? 'partido cerrado y táctico. Los detalles decidirán.' : `dentro del rango más probable estadísticamente (Poisson lambda=${avgGoals}).`}`,
      category: 'scoring',
    },
    {
      metric: 'Pases Proyectados - Local',
      expected: 450,
      actual: homePasses,
      probability: rand(50, 75),
      interpretation: `${homePasses} pases — ${homePasses > 550 ? 'circulación de balón superior. Buscarán cansar al rival con posesión.' : 'transiciones directas, menos elaboración pero más verticalidad.'}`,
      category: 'offense',
    },
  ];

  const topPerformers: PlayerStat[] = [
    { name: 'Goleador Local (Proy.)', team: game.homeTeam.name, value: rand(0, 2, 0), label: 'Goles Proy.' },
    { name: 'Goleador Visit. (Proy.)', team: game.awayTeam.name, value: rand(0, 2, 0), label: 'Goles Proy.' },
    { name: 'Creador de Juego', team: game.homeTeam.name, value: rand(0, 2, 0), label: 'Asist. Proy.' },
    { name: 'Portero Local', team: game.homeTeam.name, value: rand(2, 7, 0), label: 'Atajadas Proy.' },
    { name: 'Portero Visitante', team: game.awayTeam.name, value: rand(3, 8, 0), label: 'Atajadas Proy.' },
    { name: 'Mediocampista Clave', team: game.homeTeam.name, value: rand(8, 12), label: 'km Proy.' },
  ];

  return {
    scoreExplanation: `${game.homeTeam.name} tiene ${Math.round(adjHomeWin)}% de ganar, empate ${Math.round(drawProb)}%, ${game.awayTeam.name} ${Math.round(adjAwayWin)}%. ` +
      `Se proyecta un marcador de ~${predictedHome}-${predictedAway}. ` +
      `El xG combinado (${homeXG.toFixed(2)} + ${awayXG.toFixed(2)} = ${(homeXG + awayXG).toFixed(2)}) sugiere ${homeXG + awayXG > 3 ? 'un partido con goles' : homeXG + awayXG < 1.8 ? 'un encuentro cerrado y táctico' : 'un juego equilibrado'}. ` +
      `La posesión proyectada (${homePossession.toFixed(0)}% local) ${homePossession > 55 ? 'favorece al local que buscará controlar el ritmo.' : 'sugiere un juego disputado en la medular.'}`,
    winProbability: { home: Math.round(adjHomeWin), away: Math.round(adjAwayWin) },
    keyStats,
    topPerformers,
    historicalContext: `Las principales ligas promedian ${avgGoals} goles/partido. El marcador ${predictedHome}-${predictedAway} tiene ~${Math.round(poissonPMF(predictedHome, lambda) * poissonPMF(predictedAway, lambda) * 10000) / 100}% de probabilidad (Poisson). La ventaja de local en fútbol es ~${rand(45, 50)}% de victorias.`,
    confidenceLevel: rand(58, 78),
    scorePrediction: { home: predictedHome, away: predictedAway },
    keyFactors: [
      `xG: ${homeXG.toFixed(2)} (local) vs ${awayXG.toFixed(2)} (visitante)`,
      `Posesión proyectada: ${homePossession.toFixed(0)}% local`,
      `Remates al arco: ${homeShots} (local) vs ${awayShots} (visitante)`,
      `Probabilidad de empate: ${Math.round(drawProb)}%`,
      'Balones detenidos (corners, faltas) pueden ser determinantes',
      `Ventaja de local: +${homeAdv}% sobre el visitante`,
    ],
    probabilityDistribution: buildDistribution(lambda, 6),
    headToHead: generateH2H(game),
    weather: generateWeather(game),
    injuries: generateInjuries(game),
    bettingLines: generateBettingLines(Math.round(adjHomeWin), predictedHome + predictedAway, 'soccer'),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

export function analyzeGame(game: Game): ProbabilisticAnalysis {
  let partial: Omit<ProbabilisticAnalysis, 'game'>;
  switch (game.sport) {
    case 'baseball': partial = predictBaseball(game); break;
    case 'basketball': partial = predictBasketball(game); break;
    case 'football': partial = predictFootball(game); break;
    case 'soccer': partial = predictSoccer(game); break;
    default: partial = predictBaseball(game);
  }
  return { ...partial, game };
}
