import reelPeaks from './reel.json';
import track01SketchPeaks from './track-01-sketch.json';
import track01FinalPeaks from './track-01-final.json';
import kagazPeaks from './kagaz-ka-chand.json';
import dhoopPeaks from './dhoop-chhaon.json';
import khaliPeaks from './khali-kamra.json';
import nadiPeaks from './nadi-ke-us-paar.json';
import baarishPeaks from './baarish-sketch.json';
import stemRhythmPeaks from './stem-rhythm.json';
import stemHarmonyPeaks from './stem-harmony.json';
import stemTexturePeaks from './stem-texture.json';
import stemLeadPeaks from './stem-lead.json';

export const PEAKS_BY_KEY: Record<string, number[]> = {
  reel: reelPeaks.peaks,
  'raat-bhar': track01FinalPeaks.peaks,
  'track-01-sketch': track01SketchPeaks.peaks,
  'track-01-final': track01FinalPeaks.peaks,
  'kagaz-ka-chand': kagazPeaks.peaks,
  'dhoop-chhaon': dhoopPeaks.peaks,
  'khali-kamra': khaliPeaks.peaks,
  'nadi-ke-us-paar': nadiPeaks.peaks,
  'baarish-sketch': baarishPeaks.peaks,
  'stem-rhythm': stemRhythmPeaks.peaks,
  'stem-harmony': stemHarmonyPeaks.peaks,
  'stem-texture': stemTexturePeaks.peaks,
  'stem-lead': stemLeadPeaks.peaks,
};

export function getPeaksForUrlOrId(id?: string, url?: string): number[] {
  if (id && PEAKS_BY_KEY[id]) return PEAKS_BY_KEY[id];
  if (url) {
    const match = url.match(/\/([^/]+)\.(?:wav|mp3|flac|m4a|ogg)$/i);
    if (match && PEAKS_BY_KEY[match[1]]) return PEAKS_BY_KEY[match[1]];
  }
  return reelPeaks.peaks;
}
