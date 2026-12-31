import Svg, { Circle, Path } from 'react-native-svg';

import { pathAcross } from '@/logic/route';
import { useApp } from '@/state/app-data';

type Props = { count: number; color: string; shape?: number; width?: number; done?: number; end?: string };

// Each route gets its own bends: how high every stop sits, from 0 to 1.
const shapes = [
  [0, 0, 1, 1, 1],
  [1, 0, 0, 0, 1],
  [0.5, 0.5, 0.5, 0.5, 0.5],
  [0, 1, 1, 0, 0],
];

// A small picture of a line with its stops. "end" gives the last stop its own colour.
export function SmallLine({ count, color, shape = 0, width = 130, done = 0, end }: Props) {
  const { look, rtl } = useApp();
  const height = width * 0.42;
  const edge = 12;
  const places = Array.from({ length: count }, (_, i) => ({
    x: count === 1 ? width / 2 : edge + ((width - edge * 2) * i) / (count - 1),
    y: edge + (height - edge * 2) * shapes[shape % shapes.length][i % 5],
  }));
  return (
    <Svg width={width} height={height} style={rtl ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Path d={pathAcross(places)} stroke={color} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" fill="none" />
      {places.map(({ x, y }, i) => {
        const last = i === count - 1 && end !== undefined;
        return (
          <Circle
            key={i}
            cx={x}
            cy={y}
            r={last ? 10 : 7}
            fill={last ? end : i < done ? look.ink : '#FFFFFF'}
            stroke={look.ink}
            strokeWidth={3.5}
          />
        );
      })}
    </Svg>
  );
}
