import Check from 'lucide-react-native/icons/check';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Goal, Milestone } from '@/db/queries';
import { lighter } from '@/logic/colors';
import { dayKey } from '@/logic/dates';
import { pathDown, sideOf } from '@/logic/route';
import { useApp } from '@/state/app-data';
import { AppText } from './app-text';

const LEFT = 22;
const SIDE = 56;
const COLUMN = LEFT * 2 + SIDE;
const ROW = 80;

// The line of one goal, from its first big stop to the last.
export function GoalMap({ goal, stops, onPress }: { goal: Goal; stops: Milestone[]; onPress: (stop: Milestone) => void }) {
  const { look, colorOf, on, rtl, t, dayName, hereOf } = useApp();
  const [heights, setHeights] = useState<Record<string, number>>({}); // long names make a row taller
  const color = colorOf(goal);
  const here = hereOf(goal.id);
  const hereIndex = here ? stops.indexOf(here) : stops.length - 1;

  const heightOf = (stop: Milestone) => heights[stop.id] ?? ROW;
  const topOf = (i: number) => stops.slice(0, i).reduce((sum, stop) => sum + heightOf(stop), 0);
  const places = stops.map((stop, i) => {
    const x = LEFT + sideOf(i) * SIDE;
    return { x: rtl ? COLUMN - x : x, y: topOf(i) + heightOf(stop) / 2, start: x };
  });

  function detail(stop: Milestone, i: number) {
    if (stop.completedAt) return t.reachedOn(dayName(dayKey(new Date(stop.completedAt))));
    if (stop === here) return stop.target ? `${t.youAreHere}: ${t.countOf(stop.progress, stop.target)}` : t.youAreHere;
    return i === stops.length - 1 ? t.lastStop : null;
  }

  return (
    <View>
      <View style={styles.drawing}>
      <Svg width={COLUMN} height={topOf(stops.length)}>
        <Path d={pathDown(places)} stroke={lighter(color, 0.6)} strokeWidth={11} strokeLinejoin="round" fill="none" />
        {hereIndex > 0 ? (
          <Path
            d={pathDown(places.slice(0, hereIndex + 1))}
            stroke={color}
            strokeWidth={11}
            strokeLinejoin="round"
            fill="none"
          />
        ) : null}
      </Svg>
      </View>
      {stops.map((stop, i) => {
        const isHere = stop === here;
        const size = isHere ? 38 : 28;
        const text = detail(stop, i);
        return (
          <Pressable
            key={stop.id}
            onPress={() => onPress(stop)}
            onLayout={({ nativeEvent }) => {
              const { height } = nativeEvent.layout;
              setHeights((now) => (now[stop.id] === height ? now : { ...now, [stop.id]: height }));
            }}
            accessibilityRole="button"
            style={[styles.row, { paddingStart: places[i].start + 34 }]}
          >
            <View style={[styles.place, { start: places[i].start - size / 2 }]}>
              <View
                style={[
                  styles.dot,
                  { width: size, height: size, borderRadius: size / 2, borderColor: look.ink, borderWidth: isHere ? 6 : 4.5 },
                  stop.completedAt !== null && { backgroundColor: color, borderColor: look.background, borderWidth: 3 },
                ]}
              >
                {stop.completedAt ? <Check size={15} strokeWidth={3.4} color={on(color)} /> : null}
                {isHere ? <View style={[styles.core, { backgroundColor: color }]} /> : null}
              </View>
            </View>
            <AppText weight="medium" color={stop.completedAt ? look.mute : look.ink}>
              {stop.title}
            </AppText>
            {text ? (
              <AppText size="small" weight={isHere ? 'bold' : 'regular'} color={isHere ? look.ink : look.mute}>
                {text}
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  drawing: { position: 'absolute', start: 0, top: 0 },
  row: { minHeight: ROW, justifyContent: 'center', paddingVertical: 12 },
  place: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  dot: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  core: { width: 12, height: 12, borderRadius: 6 },
});
