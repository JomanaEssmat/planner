// A day is stored as text like "2027-01-04", in the phone's own time zone.

export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  // Noon, so a clock change at midnight can never push it into another day.
  return new Date(year, month - 1, day, 12);
}

export function addDays(key: string, days: number): string {
  const date = fromKey(key);
  date.setDate(date.getDate() + days);
  return dayKey(date);
}

// A time is stored as text like "19:00". This joins it with a day into one exact moment.
export function momentOf(day: string, time: string): Date {
  const date = fromKey(day);
  const [hours, minutes] = time.split(':').map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function timeKey(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function hasPassed(day: string, time: string): boolean {
  return momentOf(day, time) <= new Date();
}

// The next round hour that is at least half an hour away: a good first guess for a reminder.
export function nextRoundHour(now: Date): string {
  const date = new Date(now.getTime() + 90 * 60_000);
  date.setMinutes(0);
  return dayKey(date) === dayKey(now) ? timeKey(date) : '09:00';
}

// "19:00" as people read it: "7:00 PM", or "19:00" on a phone set to 24 hours.
export function readTime(time: string, am: string, pm: string, use24Hours: boolean): string {
  if (use24Hours) return time;
  const [hours, minutes] = time.split(':');
  return `${Number(hours) % 12 || 12}:${minutes} ${Number(hours) < 12 ? am : pm}`;
}

// The days of one month in rows of 7. Empty boxes are null.
// firstWeekday: 0 is Sunday, 6 is Saturday.
export function monthGrid(year: number, month: number, firstWeekday: number): (string | null)[][] {
  const blanks = (new Date(year, month, 1, 12).getDay() - firstWeekday + 7) % 7;
  const length = new Date(year, month + 1, 0, 12).getDate();
  const boxes: (string | null)[] = Array(blanks).fill(null);
  for (let day = 1; day <= length; day++) boxes.push(dayKey(new Date(year, month, day, 12)));
  while (boxes.length % 7 !== 0) boxes.push(null);

  const weeks = [];
  for (let i = 0; i < boxes.length; i += 7) weeks.push(boxes.slice(i, i + 7));
  return weeks;
}
