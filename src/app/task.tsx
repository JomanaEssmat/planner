import { useLocalSearchParams } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Button, Chip, Field, Section, TextButton, askFirst } from '@/components/controls';
import { DayPicker } from '@/components/day-picker';
import { Sheet, closeSheet } from '@/components/sheet';
import { addDays } from '@/logic/dates';
import { useApp } from '@/state/app-data';

// Add a stop, or edit one when the page is opened with its id.
export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { tasks, goals, today, look, t, dayName, saveTask, saveGoal, deleteTask } = useApp();
  const task = tasks.find((item) => item.id === id);
  const tomorrow = addDays(today, 1);

  const [title, setTitle] = useState(task?.title ?? '');
  const [goalId, setGoalId] = useState(goals.some((goal) => goal.id === task?.goalId) ? task!.goalId : null);
  const [day, setDay] = useState(task?.dueDate ?? today);
  const [calendar, setCalendar] = useState(false);
  const [namingLine, setNamingLine] = useState(false);
  const [lineName, setLineName] = useState('');
  const saving = useRef(false); // so a fast double tap can't save twice

  const ready = title.trim() !== '' && !(namingLine && lineName.trim() === '');
  const otherDay = day !== today && day !== tomorrow;

  async function save() {
    if (!ready || saving.current) return;
    saving.current = true;
    try {
      const line = namingLine ? await saveGoal({ title: lineName.trim(), color: goals.length }) : goalId;
      await saveTask({ id: task?.id, title: title.trim(), goalId: line, dueDate: day });
      closeSheet();
    } finally {
      saving.current = false;
    }
  }

  function remove() {
    askFirst(t.deleteStopAsk, t.delete, t.cancel, async () => {
      await deleteTask(task!.id);
      closeSheet();
    });
  }

  return (
    <Sheet title={task ? t.editStop : t.newStop}>
      <Field
        value={title}
        onChangeText={setTitle}
        placeholder={t.stopPlaceholder}
        accessibilityLabel={t.stopPlaceholder}
        autoFocus={!task}
        onSubmitEditing={save}
      />

      <Section title={t.whichLine}>
        <View style={styles.chips}>
          {goals.map((goal) => (
            <Chip
              key={goal.id}
              label={goal.title}
              selected={!namingLine && goalId === goal.id}
              onPress={() => {
                setNamingLine(false);
                setGoalId(goal.id);
              }}
              start={<Badge goal={goal} size={24} />}
            />
          ))}
          <Chip
            label={t.noLine}
            selected={!namingLine && goalId === null}
            onPress={() => {
              setNamingLine(false);
              setGoalId(null);
            }}
          />
          <Chip
            label={t.newLine}
            selected={namingLine}
            onPress={() => setNamingLine(true)}
            start={<Plus size={17} color={namingLine ? '#FFFFFF' : look.ink} />}
          />
        </View>
        {namingLine ? (
          <Field
            value={lineName}
            onChangeText={setLineName}
            placeholder={t.linePlaceholder}
            accessibilityLabel={t.linePlaceholder}
            maxLength={40}
            autoFocus
            onSubmitEditing={save}
          />
        ) : null}
      </Section>

      <Section title={t.when}>
        <View style={styles.chips}>
          <Chip label={t.today} selected={day === today} onPress={() => setDay(today)} />
          <Chip label={t.tomorrow} selected={day === tomorrow} onPress={() => setDay(tomorrow)} />
          <Chip
            label={otherDay ? dayName(day) : t.pickDay}
            selected={otherDay}
            onPress={() => setCalendar(!calendar)}
          />
        </View>
        {calendar ? <DayPicker value={day} onPick={setDay} /> : null}
      </Section>

      <Button label={task ? t.save : t.addStop} onPress={save} disabled={!ready} />
      {task ? <TextButton label={t.deleteStop} onPress={remove} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
