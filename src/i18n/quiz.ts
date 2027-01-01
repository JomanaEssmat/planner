// The three questions that choose a style. Each answer belongs to one style.

import type { StyleName } from '../theme/styles.ts';
import type { Language } from './strings.ts';

export type Question = { ask: string; answers: { style: StyleName; text: string }[] };

export const quiz: Record<Language, Question[]> = {
  en: [
    {
      ask: 'A free morning. What sounds best?',
      answers: [
        { style: 'calm', text: 'A slow start and a warm drink' },
        { style: 'energetic', text: 'Finishing as much as I can' },
        { style: 'playful', text: 'Trying something new' },
        { style: 'focused', text: 'One important thing, no noise' },
      ],
    },
    {
      ask: 'The plan falls apart. What helps?',
      answers: [
        { style: 'focused', text: 'A clear next step' },
        { style: 'playful', text: 'A joke, then another idea' },
        { style: 'calm', text: 'Hearing that it is okay' },
        { style: 'energetic', text: 'A push to get going again' },
      ],
    },
    {
      ask: 'You reached a goal. How do you celebrate?',
      answers: [
        { style: 'energetic', text: 'On to the next one' },
        { style: 'focused', text: 'I write down what worked' },
        { style: 'calm', text: 'A quiet moment to enjoy it' },
        { style: 'playful', text: 'Loud music' },
      ],
    },
  ],
  ar: [
    {
      ask: 'صباح فاضي. إيه أحلى حاجة؟',
      answers: [
        { style: 'calm', text: 'بداية هادية ومشروب دافي' },
        { style: 'energetic', text: 'أخلّص أكبر عدد من الحاجات' },
        { style: 'playful', text: 'تجربة حاجة جديدة' },
        { style: 'focused', text: 'حاجة واحدة مهمة من غير دوشة' },
      ],
    },
    {
      ask: 'الخطة اتلخبطت. إيه اللي بيساعد؟',
      answers: [
        { style: 'focused', text: 'خطوة جاية واضحة' },
        { style: 'playful', text: 'ضحكة، وبعدها فكرة تانية' },
        { style: 'calm', text: 'كلمة «ولا يهمك»' },
        { style: 'energetic', text: 'زقّة أرجع بيها تاني' },
      ],
    },
    {
      ask: 'هدف وخلص. الاحتفال إزاي؟',
      answers: [
        { style: 'energetic', text: 'على اللي بعده علطول' },
        { style: 'focused', text: 'أكتب إيه اللي نجح' },
        { style: 'calm', text: 'لحظة هادية أفرح بيها' },
        { style: 'playful', text: 'أغاني بصوت عالي' },
      ],
    },
  ],
};

// The style chosen most often. When all three answers differ, the second one decides,
// because it says what kind of words help on a hard day.
export function styleFrom(answers: StyleName[]): StyleName {
  return answers.find((style, i) => answers.indexOf(style) !== i) ?? answers[1];
}
