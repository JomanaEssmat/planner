import type { Achievement, AchievementType } from '../types'

export interface FieldDef {
  key: string
  label: string
  kind: 'text' | 'url' | 'textarea' | 'number' | 'select'
  placeholder?: string
  options?: string[]
}

export interface TemplateDef {
  type: AchievementType
  label: string
  /** Heading used in the brag document and CV export. */
  section: string
  emoji: string
  /** Tailwind gradient classes for the card accent. */
  gradient: string
  xp: number
  titleLabel: string
  titlePlaceholder: string
  fields: FieldDef[]
  /** One line for a CV / resume. */
  cv: (a: Achievement) => string
  /** A ready-to-paste LinkedIn post. */
  post: (a: Achievement) => string
}

const v = (a: Achievement, key: string) => (a.fields[key] ?? '').trim()
/** Joins lines, keeping blank lines as paragraph breaks but never more than one in a row. */
const lines = (...parts: (string | false | undefined)[]) =>
  parts
    .filter((p): p is string => typeof p === 'string')
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
const sentence = (s: string) => (s.endsWith('.') ? s : `${s}.`)

export const TEMPLATES: TemplateDef[] = [
  {
    type: 'project',
    label: 'Project',
    section: 'Projects',
    emoji: '🚀',
    gradient: 'from-violet-500 to-fuchsia-500',
    xp: 100,
    titleLabel: 'Project name',
    titlePlaceholder: 'DevPlanner — task app for devs',
    fields: [
      { key: 'stack', label: 'Tech stack', kind: 'text', placeholder: 'React, Node.js, PostgreSQL' },
      { key: 'problem', label: 'What problem does it solve?', kind: 'textarea', placeholder: 'Helps students track…' },
      { key: 'learned', label: 'What did you learn?', kind: 'textarea', placeholder: 'Auth, caching, deployment…' },
      { key: 'github', label: 'GitHub link', kind: 'url', placeholder: 'https://github.com/…' },
      { key: 'demo', label: 'Live demo', kind: 'url', placeholder: 'https://…' },
    ],
    cv: (a) =>
      sentence(`Built ${a.title}${v(a, 'stack') ? ` using ${v(a, 'stack')}` : ''}${v(a, 'problem') ? `: ${v(a, 'problem')}` : ''}`),
    post: (a) =>
      lines(
        `🚀 Just shipped a new project: ${a.title}!`,
        '',
        v(a, 'problem') && `${v(a, 'problem')}`,
        v(a, 'problem') && '',
        v(a, 'stack') && `🛠️ Built with: ${v(a, 'stack')}`,
        v(a, 'learned') && `💡 What I learned: ${v(a, 'learned')}`,
        v(a, 'github') && `🔗 Code: ${v(a, 'github')}`,
        v(a, 'demo') && `🌐 Demo: ${v(a, 'demo')}`,
        '',
        '#buildinpublic #softwareengineering #100DaysOfCode',
      ),
  },
  {
    type: 'certificate',
    label: 'Certificate',
    section: 'Certificates',
    emoji: '📜',
    gradient: 'from-sky-500 to-cyan-400',
    xp: 60,
    titleLabel: 'Certificate / course',
    titlePlaceholder: 'AWS Cloud Practitioner',
    fields: [
      { key: 'issuer', label: 'Issued by', kind: 'text', placeholder: 'Amazon Web Services' },
      { key: 'skills', label: 'Skills covered', kind: 'text', placeholder: 'Cloud, IAM, EC2, S3' },
      { key: 'url', label: 'Credential link', kind: 'url', placeholder: 'https://…' },
    ],
    cv: (a) => sentence(`Earned ${a.title}${v(a, 'issuer') ? ` from ${v(a, 'issuer')}` : ''}`),
    post: (a) =>
      lines(
        `📜 I'm happy to share that I've earned ${a.title}${v(a, 'issuer') ? ` from ${v(a, 'issuer')}` : ''}!`,
        '',
        v(a, 'skills') && `Skills covered: ${v(a, 'skills')}`,
        v(a, 'url') && `🔗 ${v(a, 'url')}`,
        '',
        '#learning #certification #techcareers',
      ),
  },
  {
    type: 'problem-solving',
    label: 'Problem Solving',
    section: 'Problem Solving',
    emoji: '🧠',
    gradient: 'from-emerald-500 to-lime-400',
    xp: 40,
    titleLabel: 'Milestone',
    titlePlaceholder: 'Solved 100 problems',
    fields: [
      { key: 'platform', label: 'Platform', kind: 'select', options: ['LeetCode', 'Codeforces', 'HackerRank', 'AtCoder', 'CodeChef', 'Other'] },
      { key: 'solved', label: 'Problems solved (total)', kind: 'number', placeholder: '100' },
      { key: 'rating', label: 'Rating', kind: 'number', placeholder: '1600' },
      { key: 'profile', label: 'Profile link', kind: 'url', placeholder: 'https://leetcode.com/…' },
    ],
    cv: (a) =>
      v(a, 'solved')
        ? sentence(`Solved ${v(a, 'solved')}+ problems on ${v(a, 'platform') || 'competitive programming platforms'}${v(a, 'rating') ? ` (rating ${v(a, 'rating')})` : ''}`)
        : sentence(a.title),
    post: (a) =>
      lines(
        `🧠 New milestone: ${a.title}${v(a, 'platform') ? ` on ${v(a, 'platform')}` : ''}!`,
        '',
        v(a, 'solved') && `✅ Problems solved: ${v(a, 'solved')}`,
        v(a, 'rating') && `📈 Rating: ${v(a, 'rating')}`,
        'Consistency > intensity. On to the next one 💪',
        '',
        '#problemsolving #algorithms #datastructures',
      ),
  },
  {
    type: 'hackathon',
    label: 'Hackathon',
    section: 'Hackathons & Competitions',
    emoji: '🏆',
    gradient: 'from-amber-500 to-orange-500',
    xp: 120,
    titleLabel: 'Hackathon / competition',
    titlePlaceholder: 'NASA Space Apps Cairo',
    fields: [
      { key: 'result', label: 'Result', kind: 'text', placeholder: '1st place, Finalist, Top 10…' },
      { key: 'project', label: 'What did you build?', kind: 'text', placeholder: 'AI flood predictor' },
      { key: 'team', label: 'Team', kind: 'text', placeholder: 'Team name / teammates' },
      { key: 'link', label: 'Link', kind: 'url', placeholder: 'https://…' },
    ],
    cv: (a) =>
      sentence(`${v(a, 'result') ? `${v(a, 'result')} at` : 'Competed in'} ${a.title}${v(a, 'project') ? `, building ${v(a, 'project')}` : ''}`),
    post: (a) =>
      lines(
        `🏆 ${v(a, 'result') ? `${v(a, 'result')} at ${a.title}!` : `What an experience at ${a.title}!`}`,
        '',
        v(a, 'project') && `We built ${v(a, 'project')}.`,
        v(a, 'team') && `Huge thanks to my team: ${v(a, 'team')} 🙌`,
        v(a, 'link') && `🔗 ${v(a, 'link')}`,
        '',
        '#hackathon #teamwork #innovation',
      ),
  },
  {
    type: 'open-source',
    label: 'Open Source',
    section: 'Open Source',
    emoji: '🌍',
    gradient: 'from-teal-500 to-emerald-400',
    xp: 80,
    titleLabel: 'What did you contribute?',
    titlePlaceholder: 'Fixed date parsing bug',
    fields: [
      { key: 'repo', label: 'Repository', kind: 'text', placeholder: 'owner/repo' },
      { key: 'pr', label: 'PR / issue link', kind: 'url', placeholder: 'https://github.com/…/pull/123' },
      { key: 'impact', label: 'Impact', kind: 'textarea', placeholder: 'Used by 10k developers…' },
    ],
    cv: (a) => sentence(`Contributed to ${v(a, 'repo') || 'open source'}: ${a.title}`),
    post: (a) =>
      lines(
        `🌍 My contribution to ${v(a, 'repo') || 'open source'} got merged!`,
        '',
        `${a.title}`,
        v(a, 'impact') && `${v(a, 'impact')}`,
        v(a, 'pr') && `🔗 ${v(a, 'pr')}`,
        '',
        '#opensource #github #community',
      ),
  },
  {
    type: 'experience',
    label: 'Experience',
    section: 'Experience',
    emoji: '💼',
    gradient: 'from-indigo-500 to-blue-500',
    xp: 150,
    titleLabel: 'Role',
    titlePlaceholder: 'Backend Engineering Intern',
    fields: [
      { key: 'company', label: 'Company', kind: 'text', placeholder: 'Company name' },
      { key: 'kind', label: 'Type', kind: 'select', options: ['Internship', 'Full-time', 'Part-time', 'Freelance', 'Volunteer'] },
      { key: 'duration', label: 'Duration', kind: 'text', placeholder: 'Jul – Sep 2027' },
      { key: 'highlights', label: 'Highlights', kind: 'textarea', placeholder: 'Built X, improved Y by 30%…' },
    ],
    cv: (a) =>
      sentence(
        `${a.title}${v(a, 'company') ? ` at ${v(a, 'company')}` : ''}${v(a, 'kind') || v(a, 'duration') ? ` (${[v(a, 'kind'), v(a, 'duration')].filter(Boolean).join(', ')})` : ''}${v(a, 'highlights') ? `: ${v(a, 'highlights')}` : ''}`,
      ),
    post: (a) =>
      lines(
        `💼 I'm excited to share that I'm starting as ${a.title}${v(a, 'company') ? ` at ${v(a, 'company')}` : ''}!`,
        '',
        v(a, 'highlights') && `${v(a, 'highlights')}`,
        'Grateful for everyone who supported me on this journey 🙏',
        '',
        '#newjob #career #softwareengineering',
      ),
  },
  {
    type: 'content',
    label: 'Content',
    section: 'Content & Talks',
    emoji: '✍️',
    gradient: 'from-pink-500 to-rose-500',
    xp: 50,
    titleLabel: 'Title',
    titlePlaceholder: 'How I learned Docker in a week',
    fields: [
      { key: 'format', label: 'Format', kind: 'select', options: ['Blog post', 'Talk', 'LinkedIn post', 'Video', 'Thread'] },
      { key: 'platform', label: 'Where?', kind: 'text', placeholder: 'Medium, dev.to, GDG meetup…' },
      { key: 'url', label: 'Link', kind: 'url', placeholder: 'https://…' },
    ],
    cv: (a) => sentence(`Published "${a.title}"${v(a, 'format') || v(a, 'platform') ? ` (${[v(a, 'format'), v(a, 'platform')].filter(Boolean).join(', ')})` : ''}`),
    post: (a) =>
      lines(
        `✍️ New ${(v(a, 'format') || 'post').toLowerCase()}: "${a.title}"`,
        '',
        v(a, 'url') && `🔗 ${v(a, 'url')}`,
        'Would love to hear your thoughts!',
        '',
        '#learninpublic #tech #writing',
      ),
  },
  {
    type: 'skill',
    label: 'New Skill',
    section: 'Skills',
    emoji: '🎯',
    gradient: 'from-yellow-400 to-amber-500',
    xp: 40,
    titleLabel: 'Skill',
    titlePlaceholder: 'Docker',
    fields: [
      { key: 'level', label: 'Level', kind: 'select', options: ['Beginner', 'Intermediate', 'Advanced'] },
      { key: 'proof', label: 'How did you learn / prove it?', kind: 'textarea', placeholder: 'Containerized my portfolio app…' },
    ],
    cv: (a) => sentence(`${a.title}${v(a, 'level') ? ` (${v(a, 'level')})` : ''}${v(a, 'proof') ? `: ${v(a, 'proof')}` : ''}`),
    post: (a) =>
      lines(
        `🎯 Added a new skill to my toolbox: ${a.title}!`,
        '',
        v(a, 'proof') && `${v(a, 'proof')}`,
        'Always learning 🚀',
        '',
        '#learning #skills #softwareengineering',
      ),
  },
]

export const TEMPLATE_BY_TYPE = Object.fromEntries(TEMPLATES.map((t) => [t.type, t])) as Record<AchievementType, TemplateDef>
