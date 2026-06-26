import { useState } from 'react';
import { Share2, Check, Copy } from 'lucide-react';
import type { ProbabilisticAnalysis } from '../types';
import { getSportConfig } from '../utils/sports';

interface Props {
  analysis: ProbabilisticAnalysis;
}

export default function ShareButton({ analysis }: Props) {
  const [copied, setCopied] = useState(false);
  const config = getSportConfig(analysis.game.sport);
  const { game, winProbability, scorePrediction, bettingLines } = analysis;

  const buildShareText = () => {
    const lines = [
      `EPR - Prediccion Estadistica`,
      ``,
      `${game.homeTeam.name} vs ${game.awayTeam.name}`,
      `Fecha: ${new Date(game.date + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', month: 'long', day: 'numeric' })}`,
      ``,
      `Marcador Proyectado: ${scorePrediction?.home ?? '?'} - ${scorePrediction?.away ?? '?'}`,
      `Probabilidad: ${game.homeTeam.abbreviation} ${winProbability.home}% | ${game.awayTeam.abbreviation} ${winProbability.away}%`,
      `Over/Under: ${bettingLines.overUnder}`,
      `Spread: ${bettingLines.spreadFavorite === 'home' ? game.homeTeam.abbreviation : game.awayTeam.abbreviation} -${bettingLines.spread}`,
      `Confianza: ${Math.round(analysis.confidenceLevel)}%`,
      ``,
      `Powered by EPR`,
    ];
    return lines.join('\n');
  };

  const handleShare = async () => {
    const text = buildShareText();

    if (navigator.share) {
      try {
        await navigator.share({ title: 'EPR Prediccion', text });
        return;
      } catch {
        // fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <button
      onClick={handleShare}
      className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all active:scale-95 border"
      style={{
        borderColor: copied ? '#22c55e40' : `${config.color}40`,
        backgroundColor: copied ? '#22c55e15' : `${config.color}15`,
        color: copied ? '#22c55e' : config.color,
      }}
    >
      {copied ? (
        <>
          <Check className="w-4 h-4" />
          Copiado
        </>
      ) : (
        <>
          {'share' in navigator ? <Share2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          Compartir
        </>
      )}
    </button>
  );
}
