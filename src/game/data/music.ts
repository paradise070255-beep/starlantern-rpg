// 오리지널 칩튠 곡 데이터 (8분음표 단위, '-' = 늘임, '.' = 쉼표, '|' = 마디 구분 표시용)
import type { Song, Track } from '../../engine/audio';

const s = (str: string) => str.replace(/\|/g, ' ').trim();
const rep = (bar: string, n: number) => Array(n).fill(bar).join(' | ');
const tr = (wave: Track['wave'], vol: number, notes: string): Track => ({ wave, vol, notes: s(notes) });

const titleLead = 'E5 - - - D5 - C5 - | D5 - - - G4 - - - | C5 - D5 - E5 - G5 - | A5 - - - G5 - - - | F5 - - - E5 - D5 - | E5 - - - A4 - - - | D5 - E5 - F5 - D5 - | C5 - - - - - - -';
const titleArp = [
  'C4 G4 E5 G4 C4 G4 E5 G4',
  'G3 D4 B4 D4 G3 D4 B4 D4',
  'C4 G4 E5 G4 C4 G4 E5 G4',
  'F3 C4 A4 C4 F3 C4 A4 C4',
  'D4 A4 F5 A4 D4 A4 F5 A4',
  'A3 E4 C5 E4 A3 E4 C5 E4',
  'G3 D4 B4 D4 G3 D4 B4 D4',
  'C4 G4 E5 G4 C4 G4 C5 G4',
].join(' | ');
const titleBass = 'C3 - - - - - - - | G2 - - - - - - - | E2 - - - - - - - | F2 - - - - - - - | D2 - - - - - - - | A2 - - - - - - - | G2 - - - - - - - | C3 - - - - - - -';

export const SONGS: Record<string, Song> = {
  title: {
    bpm: 84,
    loop: true,
    tracks: [tr('pulse25', 0.07, titleLead), tr('triangle', 0.05, titleArp), tr('triangle', 0.13, titleBass)],
  },
  ending: {
    bpm: 72,
    loop: true,
    tracks: [tr('triangle', 0.12, titleLead), tr('sine', 0.05, titleArp), tr('triangle', 0.12, titleBass)],
  },
  village: {
    bpm: 112,
    loop: true,
    tracks: [
      tr('pulse25', 0.065, 'C5 - A4 - F4 - A4 - | G4 - - - E4 - G4 - | A4 - F4 - D4 - F4 - | Bb4 - - - D5 - - - | C5 - A4 - C5 - F5 - | E5 - D5 - C5 - - - | D5 - Bb4 - C5 - E5 - | F5 - - - - - . .'),
      tr('triangle', 0.045, '. A4 . A4 . A4 . A4 | . G4 . G4 . G4 . G4 | . F4 . F4 . F4 . F4 | . F4 . F4 . F4 . F4 | . A4 . A4 . A4 . A4 | . G4 . G4 . G4 . G4 | . D4 . D4 . E4 . E4 | . A4 . A4 . . . .'),
      tr('triangle', 0.13, 'F2 . C3 . F2 . C3 . | C2 . G2 . C2 . G2 . | D2 . A2 . D2 . A2 . | Bb1 . F2 . Bb1 . F2 . | F2 . C3 . F2 . C3 . | C2 . G2 . C2 . G2 . | Bb1 . F2 . C2 . G2 . | F2 . C3 . F2 . . .'),
      tr('noise', 0.05, rep('k . h . k . h .', 8)),
    ],
  },
  forest: {
    bpm: 126,
    loop: true,
    tracks: [
      tr('pulse25', 0.065, 'D5 - - A4 - - D5 - | E5 - F5 - E5 - C5 - | D5 - - - Bb4 - - - | C5 - - - - - . . | D5 - - A4 - - F5 - | G5 - F5 - E5 - C5 - | D5 - Bb4 - G4 - Bb4 - | A4 - - - C#5 - - -'),
      tr('triangle', 0.12, 'D2 D2 A2 D2 D2 D2 A2 D2 | C2 C2 G2 C2 C2 C2 G2 C2 | Bb1 Bb1 F2 Bb1 Bb1 Bb1 F2 Bb1 | C2 C2 G2 C2 C2 C2 G2 C2 | D2 D2 A2 D2 D2 D2 A2 D2 | C2 C2 G2 C2 C2 C2 G2 C2 | Bb1 Bb1 F2 Bb1 G1 G1 D2 G1 | A1 A1 E2 A1 A1 A1 E2 A1'),
      tr('pulse12', 0.03, '. F4 . A4 . F4 . A4 | . E4 . G4 . E4 . G4 | . D4 . F4 . D4 . F4 | . E4 . G4 . E4 . G4 | . F4 . A4 . F4 . A4 | . E4 . G4 . E4 . G4 | . D4 . F4 . D4 . G4 | . C#4 . E4 . C#4 . E4'),
      tr('noise', 0.06, rep('k . h . s . h h', 8)),
    ],
  },
  cave: {
    bpm: 72,
    loop: true,
    tracks: [
      tr('triangle', 0.12, 'A4 - - - - - E5 - | D5 - - - C5 - - - | B4 - - - - - G4 - | A4 - - - - - - - | C5 - - - - - B4 - | A4 - - - F4 - - - | G#4 - - - B4 - E5 - | A4 - - - - - - -'),
      tr('sine', 0.16, 'A1 - - - - - - - | F1 - - - - - - - | G1 - - - - - - - | A1 - - - - - - - | F1 - - - - - - - | D2 - - - - - - - | E1 - - - - - - - | A1 - - - - - - -'),
      tr('sine', 0.04, '. . . E6 . . . . | . . . . . A5 . . | . . . D6 . . . . | . . . . . . C6 . | . . . E6 . . . . | . . . . . F5 . . | . . . B5 . . . . | . . . . . . A5 .'),
      tr('triangle', 0.035, 'A3 - - - C4 - - - | A3 - - - C4 - - - | G3 - - - D4 - - - | E3 - - - C4 - - - | F3 - - - A3 - - - | D3 - - - F3 - - - | E3 - - - G#3 - - - | A3 - - - E3 - - -'),
    ],
  },
  battle: {
    bpm: 152,
    loop: true,
    tracks: [
      tr('pulse25', 0.07, 'E5 - G5 - B5 - A5 G5 | E5 - - - C5 - D5 - | F#5 - - - A5 - F#5 - | D#5 - - - B4 - - - | E5 - G5 - B5 - C6 B5 | A5 - G5 - E5 - G5 - | A5 - - - C6 - B5 A5 | B5 - - - D#5 - F#5 -'),
      tr('triangle', 0.13, 'E2 E3 E2 E3 E2 E3 E2 E3 | C2 C3 C2 C3 C2 C3 C2 C3 | D2 D3 D2 D3 D2 D3 D2 D3 | B1 B2 B1 B2 B1 B2 B1 B2 | E2 E3 E2 E3 E2 E3 E2 E3 | C2 C3 C2 C3 C2 C3 C2 C3 | A1 A2 A1 A2 A1 A2 A1 A2 | B1 B2 B1 B2 B1 B2 B1 B2'),
      tr('pulse12', 0.03, '. B4 . B4 . G4 . B4 | . G4 . G4 . E4 . G4 | . A4 . A4 . F#4 . A4 | . F#4 . F#4 . D#4 . F#4 | . B4 . B4 . G4 . B4 | . G4 . G4 . E4 . G4 | . E4 . E4 . C5 . E4 | . F#4 . F#4 . B4 . D#5'),
      tr('noise', 0.07, rep('k h s h k k s h', 8)),
    ],
  },
  boss: {
    bpm: 164,
    loop: true,
    tracks: [
      tr('pulse25', 0.07, 'C5 - Eb5 - G5 - - Ab5 | G5 - Eb5 - C5 - Eb5 - | D5 - F5 - Bb5 - - Ab5 | G5 - - - B4 - D5 - | C5 - Eb5 - G5 - C6 - | Bb5 - Ab5 - G5 - Eb5 - | F5 - Ab5 - C6 - Ab5 - | B5 - - - G5 - - -'),
      tr('sawtooth', 0.045, 'C2 C2 C3 C2 C2 C2 C3 C2 | Ab1 Ab1 Ab2 Ab1 Ab1 Ab1 Ab2 Ab1 | Bb1 Bb1 Bb2 Bb1 Bb1 Bb1 Bb2 Bb1 | G1 G1 G2 G1 G1 G1 G2 G1 | C2 C2 C3 C2 C2 C2 C3 C2 | Ab1 Ab1 Ab2 Ab1 Ab1 Ab1 Ab2 Ab1 | F1 F1 F2 F1 F1 F1 F2 F1 | G1 G1 G2 G1 G1 G1 G2 G1'),
      tr('triangle', 0.11, 'C2 . C2 . C2 . C2 . | Ab1 . Ab1 . Ab1 . Ab1 . | Bb1 . Bb1 . Bb1 . Bb1 . | G1 . G1 . G1 . G1 . | C2 . C2 . C2 . C2 . | Ab1 . Ab1 . Ab1 . Ab1 . | F1 . F1 . F1 . F1 . | G1 . G1 . G1 . G1 .'),
      tr('noise', 0.075, rep('k h s h k h s s', 8)),
    ],
  },
  lake: {
    bpm: 96,
    loop: true,
    tracks: [
      tr('pulse25', 0.06, 'B4 - - D5 - - G5 - | F#5 - E5 - D5 - - - | C5 - - E5 - - A5 - | G5 - F#5 - E5 - - - | D5 - - G5 - - B5 - | A5 - G5 - E5 - C5 - | D5 - - - F#5 - A5 - | G5 - - - - - . .'),
      tr('pulse12', 0.03, 'G3 D4 G4 B4 G4 D4 G3 D4 | D3 A3 D4 F#4 D4 A3 D3 A3 | C3 G3 C4 E4 C4 G3 C3 G3 | G3 D4 G4 B4 G4 D4 G3 D4 | E3 B3 E4 G4 E4 B3 E3 B3 | C3 G3 C4 E4 A3 E4 A3 C4 | D3 A3 D4 F#4 D4 A3 D3 A3 | G3 D4 G4 B4 G4 D4 G3 .'),
      tr('triangle', 0.12, 'G2 - - - - - - - | D2 - - - - - - - | C2 - - - - - - - | G2 - - - - - - - | E2 - - - - - - - | A2 - - - C2 - - - | D2 - - - - - - - | G2 - - - - - - -'),
      tr('noise', 0.035, rep('k . . h . . h .', 8)),
    ],
  },
  marsh: {
    bpm: 80,
    loop: true,
    tracks: [
      tr('triangle', 0.11, 'D5 - - - - - Eb5 - | D5 - C5 - A4 - - - | Bb4 - - - - - A4 - | G#4 - - - - - - - | D5 - - - F5 - E5 - | D5 - - - A4 - - - | Bb4 - A4 - G4 - E4 - | D4 - - - - - - -'),
      tr('sine', 0.15, 'D2 - - - - - - - | D2 - - - - - - - | G1 - - - - - - - | E1 - - - - - - - | Bb1 - - - - - - - | F1 - - - - - - - | G1 - - - A1 - - - | D2 - - - - - - -'),
      tr('pulse12', 0.025, '. . A5 . . . . . | . . . . . D6 . . | . . Bb5 . . . . . | . . . . . . G#5 . | . . A5 . . . . . | . . . . . F5 . . | . . G5 . . . . . | . . . . . . D5 .'),
      tr('noise', 0.03, rep('o . . . . . s .', 8)),
    ],
  },
  temple: {
    bpm: 84,
    loop: true,
    tracks: [
      tr('pulse25', 0.06, 'Eb5 - - - G5 - Bb5 - | Ab5 - - - G5 - F5 - | G5 - - - Eb5 - C5 - | D5 - - - Bb4 - - - | Eb5 - - - G5 - Bb5 - | C6 - - - Bb5 - Ab5 - | G5 - F5 - Eb5 - D5 - | Eb5 - - - - - - -'),
      tr('triangle', 0.06, 'G4 - - - Bb4 - - - | C5 - - - Bb4 - - - | Bb4 - - - G4 - - - | F4 - - - D4 - - - | G4 - - - Bb4 - - - | Eb5 - - - D5 - - - | Bb4 - Ab4 - G4 - F4 - | G4 - - - - - - -'),
      tr('triangle', 0.12, 'Eb2 - - - - - - - | Ab1 - - - - - - - | C2 - - - - - - - | Bb1 - - - - - - - | Eb2 - - - - - - - | Ab1 - - - - - - - | Bb1 - - - Bb1 - - - | Eb2 - - - - - - -'),
      tr('sine', 0.035, '. . . . Bb6 . . . | . . . . . . Eb6 . | . . . . G6 . . . | . . . . . . F6 . | . . . . Bb6 . . . | . . . . . . C7 . | . . . . G6 . . . | . . . . . . Eb6 .'),
    ],
  },
  depths: {
    bpm: 76,
    loop: true,
    tracks: [
      tr('triangle', 0.11, 'E4 - - - F4 - - - | E4 - - - D#4 - - - | E4 - - - G4 - F#4 - | F4 - - - E4 - - - | C5 - - - B4 - - - | Bb4 - - - A4 - - - | G#4 - - - A4 - B4 - | E4 - - - - - - -'),
      tr('sine', 0.16, 'E2 - - - - - - - | E2 - - - - - - - | C2 - - - - - - - | C2 - - - - - - - | A1 - - - - - - - | A1 - - - - - - - | B1 - - - - - - - | E2 - - - - - - -'),
      tr('pulse12', 0.022, '. . B5 . . . . . | . . . . . . C6 . | . . B5 . . . . . | . . . . . . A5 . | . . E6 . . . . . | . . . . . . D#6 . | . . E6 . . . . . | . . . . . . B5 .'),
      tr('noise', 0.05, rep('k . k . . . . .', 8)),
    ],
  },
  final: {
    bpm: 176,
    loop: true,
    tracks: [
      tr('pulse25', 0.07, 'G5 - G5 Ab5 G5 - F5 - | Eb5 - D5 - C5 - - - | Ab5 - Ab5 Bb5 Ab5 - G5 - | F5 - Eb5 - D5 - - - | G5 - C6 - B5 - Ab5 - | G5 - F5 - Eb5 - D5 - | Eb5 - F5 - G5 - Ab5 - | B5 - - - D6 - - -'),
      tr('sawtooth', 0.045, 'C2 C3 C2 C3 C2 C3 C2 C3 | Ab1 Ab2 Ab1 Ab2 Ab1 Ab2 Ab1 Ab2 | F1 F2 F1 F2 F1 F2 F1 F2 | G1 G2 G1 G2 G1 G2 G1 G2 | C2 C3 C2 C3 C2 C3 C2 C3 | Ab1 Ab2 Ab1 Ab2 Ab1 Ab2 Ab1 Ab2 | Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 | G1 G2 G1 G2 G1 G2 B1 D2'),
      tr('pulse12', 0.03, '. C5 Eb5 G5 . C5 Eb5 G5 | . C5 Eb5 Ab5 . C5 Eb5 Ab5 | . C5 F5 Ab5 . C5 F5 Ab5 | . B4 D5 G5 . B4 D5 G5 | . C5 Eb5 G5 . C5 Eb5 G5 | . C5 Eb5 Ab5 . C5 Eb5 Ab5 | . D5 F5 Bb5 . D5 F5 Bb5 | . B4 D5 G5 . D5 F5 B5'),
      tr('noise', 0.075, rep('k h s h k k s h', 8)),
    ],
  },
  victory: {
    bpm: 150,
    loop: false,
    tracks: [
      tr('pulse25', 0.08, 'G4 C5 E5 G5 - E5 G5 - | C6 - - - - - . .'),
      tr('pulse12', 0.04, 'E4 G4 C5 E5 - C5 E5 - | E5 - - - - - . .'),
      tr('triangle', 0.13, 'C3 . . . G2 . . . | C2 - - - - - . .'),
    ],
  },
};
