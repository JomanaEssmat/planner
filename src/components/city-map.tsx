import { Fragment, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { lighter } from '@/logic/colors';
import { lane, mapHeight } from '@/logic/route';
import { useApp } from '@/state/app-data';
import { Badge } from './controls';

const BADGE = 28;

// All goals on one map. The strong part of a line is the way already done.
export function CityMap() {
  const { goals, bigStopsOf, hereOf, colorOf, look, rtl } = useApp();
  const [width, setWidth] = useState(0);
  const height = mapHeight(goals.length);
  const lanes = goals.map((_, i) => lane(i, goals.length, BADGE + 10, width - 18));

  return (
    // The list under the map says the same in words, so a screen reader skips the picture.
    <View
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height }}
    >
      {width > 0 ? (
        <Svg width={width} height={height} style={rtl ? { transform: [{ scaleX: -1 }] } : undefined}>
          {goals.map((goal, i) => (
            <Path
              key={goal.id}
              d={lanes[i].path(BADGE + 6, width - 18)}
              stroke={lighter(colorOf(goal), 0.6)}
              strokeWidth={10}
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="none"
            />
          ))}
          {goals.map((goal, i) => {
            const stops = bigStopsOf(goal.id);
            const here = hereOf(goal.id);
            const at = here ? stops.indexOf(here) : stops.length - 1;
            const places = lanes[i].stops(stops.length);
            const crowded = stops.length > 7; // too many to draw: show only where you are and the end
            return (
              <Fragment key={goal.id}>
                {at >= 0 && (here === undefined || at > 0) ? (
                  <Path
                    d={lanes[i].path(BADGE + 6, places[at].x)}
                    stroke={colorOf(goal)}
                    strokeWidth={10}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    fill="none"
                  />
                ) : null}
                {places.map(({ x, y }, k) => {
                  const isHere = stops[k] === here;
                  if (crowded && !isHere && k !== stops.length - 1) return null;
                  return (
                    <Fragment key={stops[k].id}>
                      <Circle
                        cx={x}
                        cy={y}
                        r={isHere ? 12 : 7}
                        fill={stops[k].completedAt ? look.ink : '#FFFFFF'}
                        stroke={look.ink}
                        strokeWidth={isHere ? 5 : 3.5}
                      />
                      {isHere ? <Circle cx={x} cy={y} r={4.5} fill={colorOf(goal)} /> : null}
                    </Fragment>
                  );
                })}
              </Fragment>
            );
          })}
        </Svg>
      ) : null}
      {goals.map((goal, i) => (
        <View key={goal.id} style={{ position: 'absolute', start: 0, top: lanes[i].startY - BADGE / 2 }}>
          <Badge goal={goal} size={BADGE} />
        </View>
      ))}
    </View>
  );
}
