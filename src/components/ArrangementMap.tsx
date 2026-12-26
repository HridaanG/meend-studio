import { useEffect, useState } from 'preact/hooks';
import { getAudioStore, type AudioState } from '../lib/audioStore';

export interface ArrangementSection {
  section: string;
  startPct: number;
  endPct: number;
}

interface Props {
  trackId: string;
  title: string;
  artist: string;
  originTag: 'catalog' | 'study' | 'wip';
  audioUrl: string;
  sections?: ArrangementSection[];
}

const DEFAULT_SECTIONS: ArrangementSection[] = [
  { section: 'Intro', startPct: 0, endPct: 16 },
  { section: 'Groove', startPct: 16, endPct: 40 },
  { section: 'Breakdown', startPct: 40, endPct: 58 },
  { section: 'Swell', startPct: 58, endPct: 82 },
  { section: 'Resolve', startPct: 82, endPct: 100 },
];

const SVG_W = 800;
const SVG_H = 84;

export default function ArrangementMap({
  trackId,
  title,
  artist,
  originTag,
  audioUrl,
  sections,
}: Props) {
  const store = getAudioStore();
  const [audio, setAudio] = useState<AudioState>(() => store.getState());

  useEffect(() => {
    return store.subscribe(setAudio);
  }, []);

  const list = sections && sections.length > 0 ? sections : DEFAULT_SECTIONS;
  const isCurrent = audio.trackId === trackId;
  const progressPct =
    isCurrent && audio.duration > 0
      ? Math.max(0, Math.min(100, (audio.currentTime / audio.duration) * 100))
      : 0;
  const playheadX = (progressPct / 100) * SVG_W;

  function playTrack() {
    window.dispatchEvent(
      new CustomEvent('meend:play-track', {
        detail: { id: trackId, title, subtitle: artist, originTag, audioUrl },
      })
    );
  }

  return (
    <div className="arrangement-map">
      <div className="arr-head">
        <div>
          <h2 className="arr-title">Arrangement Map</h2>
          <p className="arr-sub">
            {isCurrent && audio.isPlaying
              ? 'Synced live to AudioRail playback.'
              : 'Structural pacing across the track — press Play to track live progress.'}
          </p>
        </div>
        <button type="button" className="mono craft-play-btn" data-playing={isCurrent && audio.isPlaying ? 'true' : 'false'} onClick={playTrack}>
          {isCurrent && audio.isPlaying ? 'Pause' : 'Play track'}
        </button>
      </div>

      <svg
        className="arr-svg"
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        role="img"
        aria-label={`Arrangement map: ${list.map((s) => s.section).join(', ')}`}
      >
        {/* Base horizontal timeline axis */}
        <line x1="0" y1="42" x2={SVG_W} y2="42" className="arr-axis" />

        {list.map((sec, i) => {
          const x1 = (sec.startPct / 100) * SVG_W;
          const x2 = (sec.endPct / 100) * SVG_W;
          const w = Math.max(2, x2 - x1);
          const mid = x1 + w * 0.5;
          const active = isCurrent && progressPct >= sec.startPct && progressPct <= sec.endPct && (audio.isPlaying || progressPct > 0);
          // Subtle undulating Bhatkhande-inspired contour per section
          const peakLift = i % 2 === 0 ? 18 : 30;
          const arcD = `M ${(x1 + 2).toFixed(1)} 42 Q ${mid.toFixed(1)} ${(42 - peakLift).toFixed(1)} ${(x2 - 2).toFixed(1)} 42`;

          return (
            <g key={`${sec.section}-${i}`}>
              <rect
                x={x1.toFixed(1)}
                y="10"
                width={w.toFixed(1)}
                height="48"
                className={active ? 'arr-zone is-active' : 'arr-zone'}
              />
              <line x1={x1.toFixed(1)} y1="10" x2={x1.toFixed(1)} y2="58" className="arr-divider" />
              <path d={arcD} className={active ? 'arr-contour is-active' : 'arr-contour'} />
              <text
                x={mid.toFixed(1)}
                y="76"
                textAnchor="middle"
                className={active ? 'arr-label is-active' : 'arr-label'}
              >
                {sec.section}
              </text>
            </g>
          );
        })}

        <line x1={SVG_W} y1="10" x2={SVG_W} y2="58" className="arr-divider" />

        {/* Live brass playhead */}
        {isCurrent && progressPct > 0 && (
          <g>
            <line
              x1={playheadX.toFixed(1)}
              y1="4"
              x2={playheadX.toFixed(1)}
              y2="62"
              className="arr-playhead"
            />
            <circle cx={playheadX.toFixed(1)} cy="42" r="3.5" className="arr-playhead-dot" />
          </g>
        )}
      </svg>
    </div>
  );
}
