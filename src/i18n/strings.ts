// Every word the app shows, in English and Arabic. Change a sentence here, save,
// and watch your phone. Both languages must have the same names on the left.

export type Language = 'en' | 'ar';

const en = {
  tabs: { index: 'Today', plan: 'Plan', wins: 'Wins', me: 'Me' },
  addStop: 'Add a stop',
  close: 'Close',

  // Today
  stopsLeft: (n: number) => (n === 1 ? '1 stop left today' : `${n} stops left today`),
  allDone: "You've arrived",
  emptyDay: 'A clear day',
  nextStop: 'Next stop',
  markDone: 'Mark done',
  toTomorrow: 'Move to tomorrow',
  yourLines: 'Your lines',
  done: 'Done',
  from: (day: string) => `From ${day}`,
  comingUp: 'Coming up',
  arrivedTitle: 'Every stop reached today',
  arrivedText: 'They are saved in Wins.',
  emptyTitle: 'Where to first?',
  emptyText: 'Add one small stop for today. You can put it on a line, like “First job”.',
  addFirst: 'Add my first stop',
  freeText: 'Nothing planned for today.',
  markDoneLabel: (title: string) => `Mark done: ${title}`,
  markNotDoneLabel: (title: string) => `Mark not done: ${title}`,

  // Add or edit a stop
  newStop: 'New stop',
  editStop: 'Edit stop',
  stopPlaceholder: 'What is the next stop?',
  whichLine: 'Which line?',
  noLine: 'None',
  newLine: 'New line',
  linePlaceholder: 'Name of the line, like “First job”',
  when: 'When?',
  today: 'Today',
  tomorrow: 'Tomorrow',
  pickDay: 'Pick a day',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  save: 'Save',
  deleteStop: 'Delete stop',
  deleteStopAsk: 'Delete this stop?',
  delete: 'Delete',
  cancel: 'Cancel',

  // Plan
  yourMap: 'Your map',
  linesCount: (n: number) => (n === 0 ? 'No lines yet' : n === 1 ? '1 line' : `${n} lines`),
  lineProgress: (done: number, all: number) => (all === 0 ? 'No stops yet' : `${done} of ${all} stops reached`),
  planEmptyTitle: 'Every goal is a line',
  planEmptyText: 'Give a goal a name, then add small stops along the way.',
  addLine: 'Add a line',
  editLine: 'Edit line',
  lineName: 'Name',
  lineColor: 'Colour',
  colorLabel: (n: number) => `Colour ${n}`,
  deleteLine: 'Delete line',
  deleteLineAsk: 'Delete this line? Its stops will stay, without a line.',

  // Wins
  winsTitle: "Places you've reached",
  winsCount: (n: number) => (n === 1 ? '1 stop reached' : `${n} stops reached`),
  winsEmptyTitle: 'Your arrivals go here',
  winsEmptyText: 'Each stop you finish is saved here with its date.',

  // Me
  meTitle: 'Me',
  meText: 'Make the app feel like yours',
  yourStyle: 'Your style',
  styles: { energetic: 'Energetic', calm: 'Calm', focused: 'Focused', playful: 'Playful' },
  language: 'Language',
  yourData: 'Your data',
  dataText: 'Everything is saved only on this phone.',

  // Problems
  problemTitle: 'Something went wrong',
  problemText: 'Nothing was deleted. Try again.',
  tryAgain: 'Try again',

  weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  weekdaysShort: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  months: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
  date: (weekday: string, day: number, month: string) => `${weekday}, ${month} ${day}`,
};

export type Strings = typeof en;

// Arabic counts differently: 1, 2, 3 to 10, then 11 and up.
function arabicCount(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  const rest = n % 100;
  return rest >= 3 && rest <= 10 ? `${n} ${few}` : `${n} ${many}`;
}
const stops = (n: number) => arabicCount(n, 'محطة واحدة', 'محطتين', 'محطات', 'محطة');

const ar: Strings = {
  tabs: { index: 'النهارده', plan: 'الخطة', wins: 'إنجازاتي', me: 'أنا' },
  addStop: 'إضافة محطة',
  close: 'إغلاق',

  stopsLeft: (n) => `فاضل ${stops(n)} النهارده`,
  allDone: 'وصلنا',
  emptyDay: 'يوم فاضي',
  nextStop: 'المحطة الجاية',
  markDone: 'خلصت',
  toTomorrow: 'خليها بكرة',
  yourLines: 'خطوطك',
  done: 'تمّت',
  from: (day) => `من ${day}`,
  comingUp: 'الجاي',
  arrivedTitle: 'كل محطات النهارده تمّت',
  arrivedText: 'محفوظة في إنجازاتي.',
  emptyTitle: 'نبدأ منين؟',
  emptyText: 'محطة صغيرة واحدة للنهارده كفاية. وممكن تكون على خط، زي «أول شغل».',
  addFirst: 'إضافة أول محطة',
  freeText: 'مفيش حاجة النهارده.',
  markDoneLabel: (title) => `تمّت: ${title}`,
  markNotDoneLabel: (title) => `لسه ما تمّتش: ${title}`,

  newStop: 'محطة جديدة',
  editStop: 'تعديل المحطة',
  stopPlaceholder: 'إيه المحطة الجاية؟',
  whichLine: 'على أنهي خط؟',
  noLine: 'من غير خط',
  newLine: 'خط جديد',
  linePlaceholder: 'اسم الخط، زي «أول شغل»',
  when: 'إمتى؟',
  today: 'النهارده',
  tomorrow: 'بكرة',
  pickDay: 'يوم تاني',
  previousMonth: 'الشهر اللي فات',
  nextMonth: 'الشهر الجاي',
  save: 'حفظ',
  deleteStop: 'حذف المحطة',
  deleteStopAsk: 'حذف المحطة دي؟',
  delete: 'حذف',
  cancel: 'إلغاء',

  yourMap: 'خريطتك',
  linesCount: (n) => (n === 0 ? 'لسه مفيش خطوط' : arabicCount(n, 'خط واحد', 'خطين', 'خطوط', 'خط')),
  lineProgress: (done, all) => (all === 0 ? 'لسه مفيش محطات' : `تمّت ${done} من ${all}`),
  planEmptyTitle: 'كل هدف خط',
  planEmptyText: 'اسم للهدف، وبعده محطات صغيرة على الطريق.',
  addLine: 'إضافة خط',
  editLine: 'تعديل الخط',
  lineName: 'الاسم',
  lineColor: 'اللون',
  colorLabel: (n) => `لون ${n}`,
  deleteLine: 'حذف الخط',
  deleteLineAsk: 'حذف الخط ده؟ محطاته هتفضل موجودة من غير خط.',

  winsTitle: 'الأماكن اللي وصلتلها',
  winsCount: (n) => arabicCount(n, 'محطة واحدة', 'محطتين', 'محطات', 'محطة'),
  winsEmptyTitle: 'كل وصول هيتسجل هنا',
  winsEmptyText: 'أي محطة تخلص هتتحفظ هنا بتاريخها.',

  meTitle: 'أنا',
  meText: 'شكل التطبيق على ذوقك',
  yourStyle: 'ستايلك',
  styles: { energetic: 'حيوي', calm: 'هادي', focused: 'مركّز', playful: 'مرح' },
  language: 'اللغة',
  yourData: 'بياناتك',
  dataText: 'كل حاجة محفوظة على الموبايل ده بس.',

  problemTitle: 'حصلت مشكلة',
  problemText: 'مفيش حاجة اتمسحت. ممكن نجرب تاني.',
  tryAgain: 'نجرب تاني',

  weekdays: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  weekdaysShort: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
  months: [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
  ],
  date: (weekday, day, month) => `${weekday} ${day} ${month}`,
};

export const strings: Record<Language, Strings> = { en, ar };
