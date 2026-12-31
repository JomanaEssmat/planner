// The app's four looks. Change a colour here, save, and watch your phone.

export type StyleName = 'energetic' | 'calm' | 'focused' | 'playful';

export type Look = {
  ink: string; // main text and the dark card
  background: string;
  mute: string; // smaller, quieter text
  border: string;
  accent: string; // the + button
  lines: string[]; // the colours of your metro lines
};

export const looks: Record<StyleName, Look> = {
  energetic: {
    ink: '#15162E',
    background: '#F5F6FA',
    mute: '#5C5F78',
    border: '#E1E3EC',
    accent: '#2B4CFF',
    lines: ['#FF7044', '#2B4CFF', '#2CC295', '#FFCB2E', '#FF9CCB'],
  },
  calm: {
    ink: '#16323A',
    background: '#F2F6F5',
    mute: '#50686D',
    border: '#DAE5E3',
    accent: '#1F7A8C',
    lines: ['#E8A87C', '#1F7A8C', '#8CC0A0', '#EBCB7F', '#B3ACDD'],
  },
  focused: {
    ink: '#0F1B33',
    background: '#F3F5F8',
    mute: '#54607A',
    border: '#DCE2EB',
    accent: '#1D4FD7',
    lines: ['#F2A33A', '#1D4FD7', '#14A3A8', '#93A3BC', '#0F1B33'],
  },
  playful: {
    ink: '#2A1240',
    background: '#FAF5FC',
    mute: '#6B5679',
    border: '#EBDDF0',
    accent: '#7A3FF2',
    lines: ['#FF4F9A', '#7A3FF2', '#B4E337', '#FF9A1F', '#45C4F9'],
  },
};

export const styleNames = Object.keys(looks) as StyleName[];

// Used for a stop that isn't on any line.
export const noLineColor = '#C3C7D6';
