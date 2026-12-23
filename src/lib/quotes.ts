/**
 * Motivation lines, shown on the Today screen and reused for notifications in phase 2.
 * Add your own from the "Me" tab.
 */
export const ARABIC_QUOTES = [
  'خطوة صغيرة كل يوم = سنة مختلفة خالص 🚀',
  'مش لازم تبقى مستعد، المهم تبدأ.',
  'الـ commit الصغير النهارده أحسن من الـ project الكامل اللي في دماغك.',
  'إنت مش متأخر، إنت بتتعلم. كمّل 💪',
  'كل bug بتحلها بتخليك engineer أحسن 🐛',
  '2027 هتبقى سنتك، بس لو اشتغلت عليها النهارده.',
  'متقارنش أول خطوة ليك بآخر خطوة لحد تاني.',
  'ركّز على حاجة واحدة، خلّصها، وبعدين اللي بعدها.',
  'الإنجاز الكبير ده إنجازات صغيرة ورا بعض.',
  'اللي بتعمله النهارده هو الـ CV بتاعك السنة الجاية 📄',
  'تعبك مش هيضيع، كل ساعة بتتحسب ⏳',
  'Done أحسن من Perfect ✅',
  'افتكر إنت بدأت ليه 🔥',
  'يوم من غير ما تتعلم حاجة جديدة ده يوم ضايع 📚',
  'متستناش الـ motivation، الـ discipline هي اللي بتوصّل.',
]

export const ENGLISH_QUOTES = [
  'Small steps every day → a big 2027 🚀',
  'Ship it. Then make it better.',
  'Consistency beats intensity.',
  "You don't need more time, you need a smaller first step.",
  "Every expert was once a beginner who didn't quit.",
  'Progress, not perfection.',
  'Your future self is watching. Make them proud ⭐',
  'One task. Full focus. Go.',
  'Debugging life, one day at a time 🐛',
  'The best time to start was yesterday. The next best time is now.',
  'Build things. Learn things. Repeat.',
  'Level up today. Future you will thank you ⚡',
  'Hard things become easy things when you do them daily.',
  'Today’s effort is tomorrow’s portfolio.',
  'Stay hungry. Keep shipping.',
]

/** Same quote all day, so it feels like a "quote of the day". */
export function quoteOfTheDay(pool: string[], dayKey: string, offset = 0): string {
  if (pool.length === 0) return 'Small steps every day 🚀'
  let hash = 0
  for (const ch of dayKey) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return pool[(hash + offset) % pool.length]
}
