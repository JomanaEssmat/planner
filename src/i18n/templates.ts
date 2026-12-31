// Ready-made routes. Each one becomes a line with big stops that can all be changed.
// "target" is for stops you count. "proof" is the first draft of the CV line.

import type { Language } from './strings.ts';

export type TemplateStop = { title: string; target?: number; proof: string };
export type Template = { key: string; color: number; title: string; why: string; stops: TemplateStop[] };

const en: Template[] = [
  {
    key: 'job', color: 0, title: 'First job', why: 'So I can start my career and support myself',
    stops: [
      { title: 'Polish my CV and LinkedIn', proof: 'Built a clear CV and LinkedIn profile.' },
      { title: 'Portfolio website', proof: 'Designed and launched a personal portfolio website.' },
      { title: 'Apply to 50 companies', target: 50, proof: 'Applied to 50 companies in a focused job search.' },
      { title: '10 mock interviews', target: 10, proof: 'Prepared with 10 mock interviews.' },
      { title: 'Get an offer', proof: 'Received an offer for my first role.' },
    ],
  },
  {
    key: 'project', color: 2, title: 'Ship a project', why: 'So I can show what I can really do',
    stops: [
      { title: 'Write the idea on one page', proof: 'Defined the scope and users of a new product.' },
      { title: 'First version works', proof: 'Built a working first version of the product.' },
      { title: '5 people try it', target: 5, proof: 'Tested the product with 5 users and improved it.' },
      { title: 'Put it online', proof: 'Launched the finished product online.' },
    ],
  },
  {
    key: 'certificate', color: 4, title: 'Get certified', why: 'So my skills are easy to trust',
    stops: [
      { title: 'Choose the certificate', proof: 'Chose a certificate that fits my career plan.' },
      { title: 'Finish the course', proof: 'Completed the full preparation course.' },
      { title: '3 practice exams', target: 3, proof: 'Completed 3 full practice exams.' },
      { title: 'Pass the exam', proof: 'Passed the certification exam.' },
    ],
  },
  {
    key: 'problems', color: 1, title: 'Solve 300 problems', why: 'So I feel sure in coding interviews',
    stops: [
      { title: 'First 50 problems', target: 50, proof: 'Solved 50 algorithm problems.' },
      { title: '100 more', target: 100, proof: 'Solved 150 algorithm problems.' },
      { title: 'The last 150', target: 150, proof: 'Solved 300 algorithm and data structure problems.' },
    ],
  },
  {
    key: 'books', color: 3, title: 'Read 12 books', why: 'So I keep learning, one book a month',
    stops: [
      { title: 'First 3 books', target: 3, proof: 'Read 3 books.' },
      { title: 'Halfway: 3 more', target: 3, proof: 'Read 6 books.' },
      { title: 'Then 3 more', target: 3, proof: 'Read 9 books.' },
      { title: 'The last 3', target: 3, proof: 'Read 12 books in one year.' },
    ],
  },
  {
    key: 'fitness', color: 1, title: 'Work out weekly', why: 'So I have energy for everything else',
    stops: [
      { title: 'Choose my days and place', proof: 'Set up a weekly training plan.' },
      { title: 'First 12 workouts', target: 12, proof: 'Completed 12 workouts in the first month.' },
      { title: '3 months, 24 more workouts', target: 24, proof: 'Trained every week for 3 months.' },
    ],
  },
  {
    key: 'language', color: 2, title: 'Learn a language', why: 'So I can talk to more people',
    stops: [
      { title: 'The 300 most used words', target: 300, proof: 'Learned the 300 most used words of a new language.' },
      { title: 'A 5 minute conversation', proof: 'Held a first conversation in a new language.' },
      { title: 'Watch a film without subtitles', proof: 'Followed a full film without subtitles.' },
      { title: 'Pass a level test', proof: 'Passed an official language level test.' },
    ],
  },
  {
    key: 'money', color: 3, title: 'Save money', why: 'So I feel safe about surprises',
    stops: [
      { title: 'Write down a month of spending', proof: 'Tracked a full month of spending.' },
      { title: 'Save for 3 months', target: 3, proof: 'Saved every month for 3 months.' },
      { title: 'Reach my number', proof: 'Reached my savings goal.' },
    ],
  },
];

const ar: Template[] = [
  {
    key: 'job', color: 0, title: 'أول شغل', why: 'عشان أبدأ حياتي المهنية وأعتمد على نفسي',
    stops: [
      { title: 'تجهيز الـ CV وLinkedIn', proof: 'إعداد CV وملف LinkedIn واضحين.' },
      { title: 'موقع لأعمالي', proof: 'تصميم وإطلاق موقع شخصي لأعمالي.' },
      { title: 'تقديم في 50 شركة', target: 50, proof: 'التقديم في 50 شركة ضمن خطة بحث منظمة.' },
      { title: '10 مقابلات تجريبية', target: 10, proof: 'الاستعداد بـ 10 مقابلات تجريبية.' },
      { title: 'استلام عرض شغل', proof: 'الحصول على عرض لأول وظيفة.' },
    ],
  },
  {
    key: 'project', color: 2, title: 'إطلاق مشروع', why: 'عشان أوري الناس أنا أقدر أعمل إيه',
    stops: [
      { title: 'كتابة الفكرة في صفحة واحدة', proof: 'تحديد فكرة منتج جديد ومستخدميه.' },
      { title: 'أول نسخة شغالة', proof: 'بناء أول نسخة شغالة من المنتج.' },
      { title: '5 أشخاص يجربوه', target: 5, proof: 'تجربة المنتج مع 5 مستخدمين وتحسينه.' },
      { title: 'نشره أونلاين', proof: 'إطلاق المنتج أونلاين.' },
    ],
  },
  {
    key: 'certificate', color: 4, title: 'شهادة جديدة', why: 'عشان مهاراتي تبقى موثوق فيها',
    stops: [
      { title: 'اختيار الشهادة', proof: 'اختيار شهادة تناسب خطتي المهنية.' },
      { title: 'إنهاء الكورس', proof: 'إتمام كورس التحضير بالكامل.' },
      { title: '3 امتحانات تجريبية', target: 3, proof: 'حل 3 امتحانات تجريبية كاملة.' },
      { title: 'النجاح في الامتحان', proof: 'اجتياز امتحان الشهادة.' },
    ],
  },
  {
    key: 'problems', color: 1, title: 'حل 300 مسألة', why: 'عشان أدخل المقابلات بثقة',
    stops: [
      { title: 'أول 50 مسألة', target: 50, proof: 'حل 50 مسألة خوارزميات.' },
      { title: '100 كمان', target: 100, proof: 'حل 150 مسألة خوارزميات.' },
      { title: 'آخر 150', target: 150, proof: 'حل 300 مسألة خوارزميات وهياكل بيانات.' },
    ],
  },
  {
    key: 'books', color: 3, title: 'قراءة 12 كتاب', why: 'عشان أفضل أتعلم، كتاب كل شهر',
    stops: [
      { title: 'أول 3 كتب', target: 3, proof: 'قراءة 3 كتب.' },
      { title: 'النص: 3 كمان', target: 3, proof: 'قراءة 6 كتب.' },
      { title: 'وبعدهم 3', target: 3, proof: 'قراءة 9 كتب.' },
      { title: 'آخر 3', target: 3, proof: 'قراءة 12 كتاب في سنة.' },
    ],
  },
  {
    key: 'fitness', color: 1, title: 'رياضة كل أسبوع', why: 'عشان يبقى عندي طاقة لكل حاجة تانية',
    stops: [
      { title: 'اختيار الأيام والمكان', proof: 'وضع خطة تمرين أسبوعية.' },
      { title: 'أول 12 تمرين', target: 12, proof: 'إتمام 12 تمرين في أول شهر.' },
      { title: '3 شهور، 24 تمرين كمان', target: 24, proof: 'الانتظام في التمرين 3 شهور.' },
    ],
  },
  {
    key: 'language', color: 2, title: 'لغة جديدة', why: 'عشان أتكلم مع ناس أكتر',
    stops: [
      { title: 'أكتر 300 كلمة مستخدمة', target: 300, proof: 'تعلم أكثر 300 كلمة مستخدمة في لغة جديدة.' },
      { title: 'محادثة 5 دقايق', proof: 'إجراء أول محادثة بلغة جديدة.' },
      { title: 'فيلم من غير ترجمة', proof: 'متابعة فيلم كامل من غير ترجمة.' },
      { title: 'امتحان مستوى', proof: 'اجتياز امتحان مستوى رسمي في اللغة.' },
    ],
  },
  {
    key: 'money', color: 3, title: 'توفير فلوس', why: 'عشان أي ظرف ما يقلقنيش',
    stops: [
      { title: 'كتابة مصاريف شهر', proof: 'متابعة مصاريف شهر كامل.' },
      { title: 'توفير 3 شهور', target: 3, proof: 'التوفير كل شهر لمدة 3 شهور.' },
      { title: 'الوصول للمبلغ', proof: 'الوصول لهدف التوفير.' },
    ],
  },
];

export const templates: Record<Language, Template[]> = { en, ar };
