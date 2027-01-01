import { useLocalSearchParams } from 'expo-router';
import Bell from 'lucide-react-native/icons/bell';
import ExternalLink from 'lucide-react-native/icons/external-link';
import Plus from 'lucide-react-native/icons/plus';
import { useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Badge, Button, Card, Chip, Field, Section, TextButton, askFirst } from '@/components/controls';
import { DayPicker } from '@/components/day-picker';
import { NotAllowed, ReminderRow } from '@/components/reminder-controls';
import { Sheet, closeSheet } from '@/components/sheet';
import { addDays, hasPassed, nextRoundHour } from '@/logic/dates';
import { linksIn } from '@/logic/links';
import { reminderBody } from '@/logic/reminders';
import { useApp } from '@/state/app-data';

// Add a stop, or edit one when the page is opened with its id.
export default function TaskScreen() {
  const { id, line: openedFrom, day: openedDay } = useLocalSearchParams<{ id?: string; line?: string; day?: string }>();
  const { tasks, goals, hereOf, today, look, styleName, t, dayName, allowReminders, saveTask, saveGoal, deleteTask } = useApp();
  const task = tasks.find((item) => item.id === id);
  const tomorrow = addDays(today, 1);

  const [title, setTitle] = useState(task?.title ?? '');
  const [goalId, setGoalId] = useState(() => {
    const wanted = task ? task.goalId : openedFrom;
    return goals.find((goal) => goal.id === wanted)?.id ?? null;
  });
  const [day, setDay] = useState(task?.dueDate ?? openedDay ?? today);
  const [remindAt, setRemindAt] = useState(task?.remindAt ?? null);
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [calendar, setCalendar] = useState(false);
  const [namingLine, setNamingLine] = useState(false);
  const [lineName, setLineName] = useState('');
  const saving = useRef(false); // so a fast double tap can't save twice

  const ready = title.trim() !== '' && !(namingLine && lineName.trim() === '');
  const line = namingLine
    ? { title: lineName.trim() || t.newLine, why: '' }
    : goals.find((goal) => goal.id === goalId);
  const otherDay = day !== today && day !== tomorrow;

  async function save() {
    if (!ready || saving.current) return;
    saving.current = true;
    try {
      const savedLine = namingLine ? await saveGoal({ title: lineName.trim(), color: goals.length, why: '' }) : goalId;
      await saveTask({ id: task?.id, title: title.trim(), goalId: savedLine, dueDate: day, remindAt, notes: notes.trim() });
      closeSheet();
    } finally {
      saving.current = false;
    }
  }

  function turnReminder(on: boolean) {
    setRemindAt(on ? nextRoundHour(new Date()) : null);
    if (on) allowReminders();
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

      <Section title={t.notes}>
        <Field
          quiet
          multiline
          value={notes}
          onChangeText={setNotes}
          placeholder={t.notesPlaceholder}
          accessibilityLabel={t.notes}
          returnKeyType="default"
          maxLength={2000}
        />
        {linksIn(notes).map(({ url, name }) => (
          <View key={url} style={styles.chips}>
            <Chip
              label={t.openLink(name)}
              selected={false}
              onPress={() => Linking.openURL(url).catch((error) => console.warn('The link did not open:', error))}
              start={<ExternalLink size={17} color={look.ink} />}
            />
          </View>
        ))}
      </Section>

      <Card>
        <ReminderRow
          icon={<Bell size={22} color={look.ink} />}
          label={t.remindMe}
          time={remindAt}
          onTurn={turnReminder}
          onTime={setRemindAt}
        />
        {remindAt ? (
          <>
            <NotAllowed />
            {day <= today && hasPassed(today, remindAt) ? (
              <AppText size="small" color={look.mute}>
                {t.timePassed}
              </AppText>
            ) : null}
            <View style={styles.preview}>
              <AppText size="small" color={look.mute}>
                {t.reminderPreview}
              </AppText>
              <View style={[styles.bubble, { backgroundColor: look.ink }]}>
                <AppText weight="bold" color="#FFFFFF">
                  {title.trim() || t.stopPlaceholder}
                </AppText>
                <AppText size="small" color="#FFFFFF">
                  {reminderBody(line, namingLine ? undefined : hereOf(goalId), t, styleName)}
                </AppText>
              </View>
            </View>
          </>
        ) : null}
      </Card>

      <Button label={task ? t.save : t.addStop} onPress={save} disabled={!ready} />
      {task ? <TextButton label={t.deleteStop} onPress={remove} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  preview: { gap: 8 },
  bubble: { borderRadius: 18, padding: 14, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
