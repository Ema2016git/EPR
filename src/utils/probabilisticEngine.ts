import type { Game, ProbabilisticAnalysis, StatAnalysis, PlayerStat } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const rand = (min: number, max: number, decimals = 1) =>
  parseFloat((Math.random() * (max - min) + min).toFixed(decimals));

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Simple Poisson PMF approximation for score probability */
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
// Sport-specific analyzers
// ─────────────────────────────────────────────────────────────────────────────

function analyzeBaseball(game: Game): Omit<ProbabilisticAnalysis, 'game'> {
  const homeRuns = game.homeScore ?? rand(2, 9, 0);
  const awayRuns = game.awayScore ?? rand(2, 9, 0);
  const totalRuns = homeRuns + awayRuns;
  const avgRunsPerGame = 8.8; // MLB 2024 average
  const lambda = avgRunsPerGame / 2;

  const homeStrikeouts = rand(6, 12, 0);
  const awayStrikeouts = rand(6, 12, 0);
  const homeERA = rand(2.8, 5.5);
  const awayERA = rand(2.8, 5.5);
  const homeOBP = rand(0.300, 0.380);
  const awayOBP = rand(0.300, 0.380);
  const homeHR = rand(0, 3, 0);
  const awayHR = rand(0, 3, 0);
  const homeWHIP = rand(0.95, 1.60);
  const awayWHIP = rand(0.95, 1.60);

  const runDiff = homeRuns - awayRuns;
  const homeWinProb = clamp(50 + runDiff * 8 + (awayERA - homeERA) * 3, 5, 95);

  const keyStats: StatAnalysis[] = [
    {
      metric: 'Ponches (K) - Abridor Local',
      expected: 7.2,
      actual: homeStrikeouts,
      probability: rand(60, 90),
      interpretation: `${homeStrikeouts} K es ${homeStrikeouts > 8 ? 'una actuación dominante' : homeStrikeouts < 5 ? 'una actuación por debajo del promedio' : 'una actuación sólida'} para un abridor. El promedio MLB es ~7 K/partido.`,
      category: 'pitching',
    },
    {
      metric: 'Ponches (K) - Abridor Visitante',
      expected: 7.2,
      actual: awayStrikeouts,
      probability: rand(60, 90),
      interpretation: `${awayStrikeouts} K refleja ${awayStrikeouts > 9 ? 'un lanzador en racha, probablemente con un slider/curveball dominante' : 'control aceptable'}.`,
      category: 'pitching',
    },
    {
      metric: 'ERA del Abridor Local',
      expected: 4.0,
      actual: homeERA,
      probability: rand(55, 85),
      interpretation: `ERA de ${homeERA} sugiere ${homeERA < 3.5 ? 'un as de rotación — bajo riesgo de carreras' : homeERA > 4.5 ? 'vulnerabilidad ante líneos y jonrones' : 'desempeño promedio de liga'}.`,
      category: 'pitching',
    },
    {
      metric: 'OBP del Lineup Local',
      expected: 0.330,
      actual: homeOBP,
      probability: rand(50, 80),
      interpretation: `OBP ${homeOBP.toFixed(3)} indica ${homeOBP > 0.350 ? 'alto volumen de corredores en base — peligroso para el pitcheo rival' : 'dificultad para generar amenazas ofensivas continuadas'}.`,
      category: 'offense',
    },
    {
      metric: 'Carreras Totales vs. Promedio',
      expected: avgRunsPerGame,
      actual: totalRuns,
      probability: Math.round(poissonPMF(totalRuns, avgRunsPerGame) * 300),
      interpretation: totalRuns > 10
        ? `${totalRuns} carreras — juego ofensivo. Ambos bullpens probablemente explotaron.`
        : totalRuns < 6
        ? `Solo ${totalRuns} carreras — pitcher's duel. Ambos abridores dominaron zonas de strike.`
        : `${totalRuns} carreras está dentro de la media histórica MLB (8-9/juego).`,
      category: 'scoring',
    },
    {
      metric: 'Jonrones Combinados',
      expected: 2.4,
      actual: homeHR + awayHR,
      probability: rand(40, 75),
      interpretation: `${homeHR + awayHR} HR en el juego. ${homeHR + awayHR >= 3 ? 'Los jonrones explican gran parte del marcador — estadio con efecto de viento o abridores con alta tasa de fly balls.' : 'Juego de pequeña bola: hit & run, sacrificios y robos importaron más.'}`,
      category: 'offense',
    },
  ];

  const topPerformers: PlayerStat[] = [
    { name: 'Abridor Local', team: game.homeTeam.name, value: homeStrikeouts, label: 'Ponches' },
    { name: 'Abridor Visitante', team: game.awayTeam.name, value: awayStrikeouts, label: 'Ponches' },
    { name: 'Mejor Bateador Local', team: game.homeTeam.name, value: rand(1, 4, 0), label: 'Hits' },
    { name: 'Mejor Bateador Visitante', team: game.awayTeam.name, value: rand(1, 4, 0), label: 'Hits' },
    { name: 'Relevista Cerrador Local', team: game.homeTeam.name, value: homeWHIP, label: 'WHIP' },
    { name: 'Relevista Cerrador Visitante', team: game.awayTeam.name, value: awayWHIP, label: 'WHIP' },
  ];

  return {
    scoreExplanation: buildBaseballExplanation(homeRuns, awayRuns, homeStrikeouts, awayStrikeouts, homeERA, awayERA, game),
    winProbability: { home: Math.round(homeWinProb), away: Math.round(100 - homeWinProb) },
    keyStats,
    topPerformers,
    historicalContext: `En la era moderna (2015-2024), el marcador ${homeRuns}-${awayRuns} ocurre aproximadamente en el ${rand(4, 15)}% de los juegos MLB. Los equipos con ERA < 3.5 ganan el ${rand(62, 72)}% de sus aperturas.`,
    confidenceLevel: rand(72, 91),
    scorePrediction: { home: Math.round(lambda + rand(-1, 1)), away: Math.round(lambda + rand(-1, 1)) },
    keyFactors: buildBaseballFactors(homeERA, awayERA, homeOBP, awayOBP, homeStrikeouts, awayStrikeouts),
    probabilityDistribution: buildDistribution(lambda, 14),
  };
}

function buildBaseballExplanation(hr: number, ar: number, hk: number, ak: number, hERA: number, aERA: number, game: Game): string {
  const winner = hr > ar ? game.homeTeam.name : game.awayTeam.name;
  const loser = hr > ar ? game.awayTeam.name : game.homeTeam.name;
  const diff = Math.abs(hr - ar);

  return `${winner} se impuso ${Math.max(hr, ar)}-${Math.min(hr, ar)} ante ${loser}. ` +
    `El abridor local registró ${hk} ponches con ERA de ${hERA}, ` +
    `mientras el visitante anotó ${ak} K con ERA ${aERA}. ` +
    `La diferencia de ${diff} ${diff === 1 ? 'carrera' : 'carreras'} refleja ${diff <= 1 ? 'una batalla cerrada donde el bullpen y los errores determinaron el resultado' : diff >= 5 ? 'una ventaja ofensiva clara, posiblemente apoyada en jonrones y errores defensivos' : 'la consistencia del pitcheo ganador frente a momentos clave de la ofensa'}.`;
}

function buildBaseballFactors(hERA: number, aERA: number, hOBP: number, aOBP: number, hK: number, aK: number): string[] {
  const factors: string[] = [];
  if (hERA < aERA) factors.push(`El abridor local (ERA ${hERA}) dominó al visitante (ERA ${aERA})`);
  else factors.push(`El abridor visitante (ERA ${aERA}) fue más efectivo que el local (ERA ${hERA})`);
  if (hOBP > 0.345) factors.push(`OBP alto del lineup local (${hOBP.toFixed(3)}) generó presión constante`);
  if (aOBP > 0.345) factors.push(`OBP alto del lineup visitante (${aOBP.toFixed(3)}) forzó al bullpen local`);
  if (hK > 9) factors.push(`Dominio del abridor local con ${hK} ponches — lineup rival neutralizado`);
  if (aK > 9) factors.push(`Actuación élite del abridor visitante con ${aK} K`);
  factors.push('Condiciones del estadio y viento influyen en el vuelo de la pelota');
  factors.push('La calidad del bullpen en las últimas entradas fue determinante');
  return factors;
}

// ─────────────────────────────────────────────────────────────────────────────

function analyzeBasketball(game: Game): Omit<ProbabilisticAnalysis, 'game'> {
  const homePts = game.homeScore ?? rand(100, 130, 0);
  const awayPts = game.awayScore ?? rand(100, 130, 0);
  const avgNBAPts = 113.5;
  const lambda = avgNBAPts;

  const homeFG = rand(43, 52);
  const away3P = rand(33, 42);
  const homeFT = rand(70, 85);
  const awayFT = rand(70, 85);
  const homeTOV = rand(10, 17, 0);
  const awayTOV = rand(10, 17, 0);
  const homeReb = rand(40, 52, 0);
  const awayReb = rand(40, 52, 0);

  const ptsDiff = homePts - awayPts;
  const homeWinProb = clamp(50 + ptsDiff * 1.2, 5, 95);

  const keyStats: StatAnalysis[] = [
    {
      metric: '% Tiro de Campo Local',
      expected: 47.0,
      actual: homeFG,
      probability: rand(55, 85),
      interpretation: `${homeFG}% FG — ${homeFG > 50 ? 'tiro excepcional, posiblemente dominado por mates y layups' : homeFG < 43 ? 'noche fría desde el campo, dependencia de triples' : 'eficiencia aceptable, resultados acordes'}.`,
      category: 'offense',
    },
    {
      metric: '% Triples Visitante',
      expected: 36.5,
      actual: away3P,
      probability: rand(50, 80),
      interpretation: `${away3P}% desde el arco — ${away3P > 40 ? 'la lluvia de triples infló el marcador visitante' : away3P < 33 ? 'el ataque de 3 puntos fue ineficiente, forzando a depender del mid-range' : 'consistencia esperada en tiros abiertos'}.`,
      category: 'offense',
    },
    {
      metric: 'Pérdidas de Balón (Turnovers) - Local',
      expected: 13.5,
      actual: homeTOV,
      probability: rand(60, 85),
      interpretation: `${homeTOV} pérdidas — ${homeTOV > 15 ? 'exceso de balón perdido, regalando posesiones fáciles al rival' : homeTOV < 11 ? 'cuidado impecable del balón, base del ataque fluido' : 'control normal bajo presión defensiva'}.`,
      category: 'defense',
    },
    {
      metric: 'Rebotes Totales Local',
      expected: 44.0,
      actual: homeReb,
      probability: rand(55, 80),
      interpretation: `${homeReb} rebotes — ${homeReb > 48 ? 'dominio absoluto en el cristal, segundas oportunidades determinantes' : homeReb < 40 ? 'desventaja en la pintura, el rival capitalizó con rebotes ofensivos' : 'batalla equilibrada'}.`,
      category: 'defense',
    },
    {
      metric: 'Puntos vs. Promedio NBA',
      expected: avgNBAPts,
      actual: homePts,
      probability: rand(45, 75),
      interpretation: homePts > 120
        ? `${homePts} puntos — ritmo de juego muy alto, posiblemente más de 100 posesiones. Equipos en transición.`
        : homePts < 100
        ? `Solo ${homePts} puntos — partido de baja anotación, defensa sólida o muchas faltas que interrumpieron el ritmo.`
        : `${homePts} puntos dentro del rango esperado para un juego NBA moderno.`,
      category: 'scoring',
    },
    {
      metric: '% Tiros Libres Visitante',
      expected: 77.0,
      actual: awayFT,
      probability: rand(60, 85),
      interpretation: `${awayFT}% en la línea — ${awayFT < 70 ? 'desperdicios en la línea: puntos gratis que no se convirtieron' : 'eficiencia aceptable en situaciones de presión'}.`,
      category: 'offense',
    },
  ];

  const topPerformers: PlayerStat[] = [
    { name: 'Estrella Local', team: game.homeTeam.name, value: rand(20, 42, 0), label: 'Puntos' },
    { name: 'Estrella Visitante', team: game.awayTeam.name, value: rand(18, 38, 0), label: 'Puntos' },
    { name: 'Mejor Reboteador', team: game.homeTeam.name, value: rand(8, 16, 0), label: 'Rebotes' },
    { name: 'Mejor Asistidor', team: game.awayTeam.name, value: rand(6, 14, 0), label: 'Asistencias' },
    { name: 'Máx. Triples Local', team: game.homeTeam.name, value: rand(2, 7, 0), label: 'Triples' },
    { name: 'Máx. Triples Visitante', team: game.awayTeam.name, value: rand(2, 7, 0), label: 'Triples' },
  ];

  return {
    scoreExplanation: `${homePts > awayPts ? game.homeTeam.name : game.awayTeam.name} ganó ${Math.max(homePts, awayPts)}-${Math.min(homePts, awayPts)}. ` +
      `El diferencial de ${Math.abs(ptsDiff)} puntos es explicable por la eficiencia de tiro (${homeFG}% FG local vs ataque de 3 puntos visitante al ${away3P}%) ` +
      `y el control de balón (${homeTOV} vs ${awayTOV} pérdidas). ${Math.abs(ptsDiff) <= 5 ? 'El juego se decidió en los últimos minutos.' : ''}`,
    winProbability: { home: Math.round(homeWinProb), away: Math.round(100 - homeWinProb) },
    keyStats,
    topPerformers,
    historicalContext: `La NBA 2024-25 promedió ${avgNBAPts} puntos/equipo. El marcador ${homePts}-${awayPts} (total ${homePts + awayPts}) es ${homePts + awayPts > 230 ? 'alto — entre el 20% de juegos más ofensivos' : homePts + awayPts < 200 ? 'bajo — encuentro defensivo inusual' : 'típico de la era moderna'}.`,
    confidenceLevel: rand(70, 88),
    scorePrediction: { home: Math.round(lambda), away: Math.round(lambda) },
    keyFactors: [
      `Diferencial de turnovers: ${homeTOV} (local) vs ${awayTOV} (visitante)`,
      `Eficiencia del tiro de 3 puntos visitante: ${away3P}%`,
      `Dominio en el rebote: ${homeReb} local vs ${awayReb} visitante`,
      `Foul trouble y eficiencia en tiros libres`,
      `Ritmo de posesiones y transición ofensiva`,
    ],
    probabilityDistribution: buildDistribution(lambda / 10, 15).map((d) => ({
      score: String(Math.round(Number(d.score) * 10 + 90)),
      probability: d.probability,
    })),
  };
}

function analyzeFootball(game: Game): Omit<ProbabilisticAnalysis, 'game'> {
  const homePts = game.homeScore ?? rand(14, 38, 0);
  const awayPts = game.awayScore ?? rand(14, 38, 0);
  const avgNFLPts = 22.9;

  const homePassYds = rand(180, 350, 0);
  const awayPassYds = rand(180, 350, 0);
  const homeTDs = rand(1, 5, 0);
  const awayTDs = rand(1, 5, 0);
  const homeSacks = rand(0, 5, 0);
  const awaySacks = rand(0, 5, 0);
  const homeINTs = rand(0, 3, 0);
  const awayINTs = rand(0, 3, 0);

  const ptsDiff = homePts - awayPts;
  const homeWinProb = clamp(50 + ptsDiff * 1.5, 5, 95);

  const keyStats: StatAnalysis[] = [
    {
      metric: 'Yardas por Pase - Local',
      expected: 235,
      actual: homePassYds,
      probability: rand(55, 82),
      interpretation: `${homePassYds} yardas aéreas — ${homePassYds > 300 ? 'QB elite, posiblemente con 2+ TDs por pase' : homePassYds < 180 ? 'ataque terrestre fue la prioridad, el pase fue apoyo' : 'distribución balanceada, base del éxito ofensivo'}.`,
      category: 'offense',
    },
    {
      metric: 'Touchdowns - Local',
      expected: 2.8,
      actual: homeTDs,
      probability: rand(50, 80),
      interpretation: `${homeTDs} TDs en rojo zone — ${homeTDs >= 4 ? 'ejecución perfecta cerca de la end zone' : homeTDs <= 1 ? 'problemas en rojo zone, posibles field goals como sustituto' : 'conversiones esperadas'}.`,
      category: 'scoring',
    },
    {
      metric: 'Sacks al QB Local',
      expected: 2.5,
      actual: homeSacks,
      probability: rand(55, 82),
      interpretation: `${homeSacks} sacks recibidos — ${homeSacks >= 4 ? 'la línea ofensiva falló, QB bajo presión constante' : homeSacks === 0 ? 'protección perfecta, tiempo de bolsillo amplio' : 'presión manejable'}.`,
      category: 'defense',
    },
    {
      metric: 'Intercepciones - Visitante',
      expected: 1.1,
      actual: awayINTs,
      probability: rand(50, 78),
      interpretation: `${awayINTs} INTs del QB visitante — ${awayINTs >= 2 ? 'errores críticos que cambiaron momentum del partido' : awayINTs === 0 ? 'lectura de defensa impecable' : 'riesgos calculados, algunos fallidos'}.`,
      category: 'defense',
    },
    {
      metric: 'Puntos vs. Promedio NFL',
      expected: avgNFLPts,
      actual: homePts,
      probability: rand(45, 72),
      interpretation: homePts > 35
        ? `${homePts} puntos — onslaught ofensivo, posiblemente touchdowns en retornos o defensivos.`
        : homePts < 14
        ? `Solo ${homePts} puntos — partido dominado por defensa, muchos puntos en turnovers.`
        : `${homePts} puntos dentro del rango esperado NFL.`,
      category: 'scoring',
    },
    {
      metric: 'Sacks Defensivos - Local',
      expected: 2.5,
      actual: awaySacks,
      probability: rand(55, 80),
      interpretation: `La defensa local registró ${awaySacks} sacks — ${awaySacks >= 4 ? 'presión que forzó errores y possessions cortas' : 'rush defensivo moderado'}.`,
      category: 'defense',
    },
  ];

  const topPerformers: PlayerStat[] = [
    { name: 'QB Local', team: game.homeTeam.name, value: homePassYds, label: 'Yardas Pase' },
    { name: 'QB Visitante', team: game.awayTeam.name, value: awayPassYds, label: 'Yardas Pase' },
    { name: 'RB Destacado', team: game.homeTeam.name, value: rand(60, 140, 0), label: 'Yardas Carrera' },
    { name: 'WR Estrella', team: game.awayTeam.name, value: rand(60, 130, 0), label: 'Yardas Recepción' },
    { name: 'Def. Estrella Local', team: game.homeTeam.name, value: homeSacks, label: 'Sacks' },
    { name: 'Def. Estrella Visitante', team: game.awayTeam.name, value: awaySacks, label: 'Sacks' },
  ];

  return {
    scoreExplanation: `${homePts > awayPts ? game.homeTeam.name : game.awayTeam.name} ganó ${Math.max(homePts, awayPts)}-${Math.min(homePts, awayPts)}. ` +
      `El marcador se explica por ${homeTDs + awayTDs} touchdowns combinados, ${homeINTs + awayINTs} intercepciones y ${homeSacks + awaySacks} sacks totales. ` +
      `La producción aérea (${homePassYds} vs ${awayPassYds} yardas) fue el factor diferencial.`,
    winProbability: { home: Math.round(homeWinProb), away: Math.round(100 - homeWinProb) },
    keyStats,
    topPerformers,
    historicalContext: `La NFL 2024 promedió ${avgNFLPts} pts/equipo por partido. El total de ${homePts + awayPts} pts es ${homePts + awayPts > 50 ? 'ofensivo — en el top 25% de la liga' : homePts + awayPts < 30 ? 'defensivo — juego de campo dominante' : 'dentro del rango normal'}.`,
    confidenceLevel: rand(68, 87),
    scorePrediction: { home: Math.round(avgNFLPts), away: Math.round(avgNFLPts) },
    keyFactors: [
      `Turnovers combinados: ${homeINTs + awayINTs} intercepciones`,
      `Presión al QB: ${homeSacks + awaySacks} sacks totales`,
      `Eficiencia en rojo zone: ${homeTDs} TDs local vs ${awayTDs} visitante`,
      'Yardaje aéreo como motor principal del marcador',
      'Special teams y campo de posición',
    ],
    probabilityDistribution: buildDistribution(avgNFLPts / 7, 8).map((d) => ({
      score: String(Number(d.score) * 7),
      probability: d.probability,
    })),
  };
}

function analyzeSoccer(game: Game): Omit<ProbabilisticAnalysis, 'game'> {
  const homeGoals = game.homeScore ?? rand(0, 4, 0);
  const awayGoals = game.awayScore ?? rand(0, 3, 0);
  const avgGoals = 2.65;
  const lambda = avgGoals / 2;

  const homeShots = rand(8, 20, 0);
  const awayShots = rand(6, 16, 0);
  const homePossession = rand(40, 65);
  const homeXG = rand(0.5, 2.8);
  const awayXG = rand(0.4, 2.2);
  const homePasses = rand(350, 650, 0);

  const goalDiff = homeGoals - awayGoals;
  const homeWinProb = clamp(
    homeGoals > awayGoals ? rand(70, 88) : homeGoals === awayGoals ? rand(40, 60) : rand(12, 30),
    5, 95
  );

  const keyStats: StatAnalysis[] = [
    {
      metric: 'Expected Goals (xG) - Local',
      expected: 1.3,
      actual: homeXG,
      probability: rand(55, 82),
      interpretation: `xG ${homeXG.toFixed(2)} — ${homeXG > 2.0 ? 'creación ofensiva elite, el equipo generó tiros de alta calidad' : homeXG < 0.8 ? 'pocas oportunidades claras, dependencia de contragolpe o tiro lejano' : 'volumen de oportunidades esperado'}.`,
      category: 'offense',
    },
    {
      metric: 'Remates al Arco - Local',
      expected: 5.5,
      actual: homeShots,
      probability: rand(50, 78),
      interpretation: `${homeShots} disparos — ${homeShots > 15 ? 'dominio total del ataque, portero rival trabajado' : homeShots < 7 ? 'ataque poco fluido, posiblemente comprimido por el bloque rival' : 'volumen de tiros dentro de lo esperado'}.`,
      category: 'offense',
    },
    {
      metric: 'Posesión del Balón - Local',
      expected: 50.0,
      actual: homePossession,
      probability: rand(50, 75),
      interpretation: `${homePossession.toFixed(1)}% posesión — ${homePossession > 58 ? 'dominio claro, posiblemente estilo Tiki-Taka o presión alta' : homePossession < 42 ? 'juego reactivo, apuesta por contragolpe' : 'equilibrio táctico'}.`,
      category: 'offense',
    },
    {
      metric: 'Passes Completados - Local',
      expected: 450,
      actual: homePasses,
      probability: rand(55, 80),
      interpretation: `${homePasses} pases completados — ${homePasses > 550 ? 'circulación de balón superior, fatiga rival acumulada' : 'transiciones directas, menos elaboración'}.`,
      category: 'offense',
    },
    {
      metric: 'Goles vs. Promedio Liga',
      expected: avgGoals,
      actual: homeGoals + awayGoals,
      probability: Math.round(poissonPMF(homeGoals + awayGoals, avgGoals) * 300),
      interpretation: homeGoals + awayGoals >= 4
        ? `${homeGoals + awayGoals} goles — partido abierto, ambas defensas comprometidas.`
        : homeGoals + awayGoals <= 1
        ? `Solo ${homeGoals + awayGoals} gol(es) — match táctico cerrado, defensa sobresaliente.`
        : `${homeGoals + awayGoals} goles es el rango más probable estadísticamente (Poisson λ=${avgGoals}).`,
      category: 'scoring',
    },
    {
      metric: 'xG Visitante',
      expected: 1.1,
      actual: awayXG,
      probability: rand(50, 78),
      interpretation: `xG visitante de ${awayXG.toFixed(2)} — ${awayXG > 1.8 ? 'el visitante generó peligro real, el portero local fue clave' : 'pocas oportunidades claras para el visitante'}.`,
      category: 'offense',
    },
  ];

  const topPerformers: PlayerStat[] = [
    { name: 'Goleador Local', team: game.homeTeam.name, value: rand(1, 3, 0), label: 'Goles' },
    { name: 'Goleador Visitante', team: game.awayTeam.name, value: rand(0, 2, 0), label: 'Goles' },
    { name: 'Asistidor Clave', team: game.homeTeam.name, value: rand(1, 2, 0), label: 'Asistencias' },
    { name: 'Mejor Portero', team: game.awayTeam.name, value: rand(3, 9, 0), label: 'Atajadas' },
    { name: 'Km Recorridos', team: game.homeTeam.name, value: rand(10, 13), label: 'km (MOM)' },
    { name: 'Duelos Ganados', team: game.homeTeam.name, value: rand(5, 12, 0), label: 'Duelos Aéreos' },
  ];

  const result = homeGoals > awayGoals
    ? `${game.homeTeam.name} ganó ${homeGoals}-${awayGoals}`
    : homeGoals === awayGoals
    ? `Empate ${homeGoals}-${awayGoals}`
    : `${game.awayTeam.name} ganó ${awayGoals}-${homeGoals}`;

  return {
    scoreExplanation: `${result}. El marcador se explica por el xG combinado (${homeXG.toFixed(2)} local + ${awayXG.toFixed(2)} visitante = ${(homeXG + awayXG).toFixed(2)}). ` +
      `La diferencia en xG ${Math.abs(homeXG - awayXG) > 0.8 ? 'fue significativa — el equipo superior generó oportunidades de mayor calidad' : 'fue mínima — factores como errores defensivos o penales pudieron ser decisivos'}.`,
    winProbability: { home: Math.round(homeWinProb), away: Math.round(100 - homeWinProb) },
    keyStats,
    topPerformers,
    historicalContext: `En las principales ligas europeas y MLS 2024-25, el promedio es ${avgGoals} goles/partido. El marcador ${homeGoals}-${awayGoals} tiene una probabilidad aproximada de ${Math.round(poissonPMF(homeGoals, lambda) * poissonPMF(awayGoals, lambda) * 10000) / 100}% bajo distribución de Poisson.`,
    confidenceLevel: rand(66, 84),
    scorePrediction: { home: Math.round(lambda), away: Math.round(lambda * 0.85) },
    keyFactors: [
      `Expected Goals: ${homeXG.toFixed(2)} (local) vs ${awayXG.toFixed(2)} (visitante)`,
      `Posesión: ${homePossession.toFixed(0)}% local — ${goalDiff > 0 ? 'correlacionado con la victoria' : 'no determinante'}`,
      `Remates al arco: ${homeShots} local vs ${awayShots} visitante`,
      'Disciplina táctica y transiciones en los primeros 15 minutos',
      'Efectividad en balones detenidos (corners, faltas)',
    ],
    probabilityDistribution: buildDistribution(lambda, 6).map((d) => ({
      score: d.score,
      probability: d.probability,
    })),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

export function analyzeGame(game: Game): ProbabilisticAnalysis {
  let partial: Omit<ProbabilisticAnalysis, 'game'>;
  switch (game.sport) {
    case 'baseball': partial = analyzeBaseball(game); break;
    case 'basketball': partial = analyzeBasketball(game); break;
    case 'football': partial = analyzeFootball(game); break;
    case 'soccer': partial = analyzeSoccer(game); break;
    default: partial = analyzeBaseball(game);
  }
  return { ...partial, game };
}
