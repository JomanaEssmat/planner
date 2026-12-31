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
