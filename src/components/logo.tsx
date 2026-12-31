import Svg, { Circle, Path, Rect } from 'react-native-svg';

const INK = '#15162E';

// The dots are the straight way, and the line is the detour. Together they make a tick.
export function Logo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Rect width={1024} height={1024} rx={230} fill="#FF7044" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Circle key={i} cx={322 + i * 61.6} cy={482 - i * 20} r={17} fill={INK} />
      ))}
      <Path
        d="M 206 512 L 420 726 L 744 402"
        stroke="#FFFFFF"
        strokeWidth={112}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx={206} cy={512} r={64} fill="#FFFFFF" stroke={INK} strokeWidth={40} />
      <Circle cx={764} cy={366} r={112} fill="#FFCB2E" stroke={INK} strokeWidth={48} />
    </Svg>
  );
}
