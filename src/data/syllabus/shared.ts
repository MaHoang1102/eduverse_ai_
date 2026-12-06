import type { EducationLevel, Lesson, Question, SimulationType, SubjectId } from '../../types.ts';

export type GradeKey =
  | 'mam_non'
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 'gdtx';

export const ALL_GRADE_KEYS: GradeKey[] = [
  'mam_non',
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  'gdtx',
];

export type QSeed = [
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  hint: string,
];

export type TopicSeed = [
  title: string,
  summary: string,
  concepts: [string, string, string],
  example: string,
  questions: [QSeed, QSeed, QSeed, ...QSeed[]],
];

export type SubjectGradeBook = Record<GradeKey, [TopicSeed, TopicSeed, TopicSeed, TopicSeed, TopicSeed]>;

export function getSimulationForSubject(subjectId: SubjectId): SimulationType {
  switch (subjectId) {
    case 'toan':
      return 'fractions';
    case 'khtn':
      return 'solar';
    case 'vat_ly':
    case 'tin_hoc':
      return 'circuit';
    case 'hoa_hoc':
      return 'ph_lab';
    case 'sinh_hoc':
    case 'dia_ly':
      return 'water_cycle';
    default:
      return 'grammar';
  }
}

export function getGradeMeta(gradeKey: GradeKey): {
  level: EducationLevel;
  gradeNumber?: number;
  gradeLabel: string;
  difficulty: 'easy' | 'medium' | 'hard';
  durationMinutes: number;
  xpReward: number;
} {
  if (gradeKey === 'mam_non') {
    return {
      level: 'mam_non',
      gradeNumber: undefined,
      gradeLabel: 'Mầm non',
      difficulty: 'easy',
      durationMinutes: 10,
      xpReward: 80,
    };
  }
  if (gradeKey === 'gdtx') {
    return {
      level: 'gdtx',
      gradeNumber: undefined,
      gradeLabel: 'GDTX',
      difficulty: 'medium',
      durationMinutes: 18,
      xpReward: 120,
    };
  }
  if (gradeKey <= 5) {
    return {
      level: 'tieu_hoc',
      gradeNumber: gradeKey,
      gradeLabel: `Lớp ${gradeKey}`,
      difficulty: gradeKey <= 3 ? 'easy' : 'medium',
      durationMinutes: 12 + gradeKey,
      xpReward: 90 + gradeKey * 5,
    };
  }
  if (gradeKey <= 9) {
    return {
      level: 'thcs',
      gradeNumber: gradeKey,
      gradeLabel: `Lớp ${gradeKey}`,
      difficulty: 'medium',
      durationMinutes: 15 + (gradeKey - 5),
      xpReward: 115 + (gradeKey - 5) * 5,
    };
  }
  return {
    level: 'thpt',
    gradeNumber: gradeKey,
    gradeLabel: `Lớp ${gradeKey}`,
    difficulty: 'hard',
    durationMinutes: 18 + (gradeKey - 9) * 2,
    xpReward: 140 + (gradeKey - 9) * 10,
  };
}

export function buildLessonFromSeed(
  subjectId: SubjectId,
  gradeKey: GradeKey,
  slotIndex: number,
  seed: TopicSeed
): { lesson: Lesson; gameQuestions: Question[] } {
  const [title, summary, concepts, example, qSeeds] = seed;
  const meta = getGradeMeta(gradeKey);
  const gTag = gradeKey === 'mam_non' || gradeKey === 'gdtx' ? gradeKey : `g${gradeKey}`;
  const lessonId = `lesson_${gTag}_${subjectId}_b${slotIndex + 1}`;

  const madeQuestions: Question[] = qSeeds.map((qs, qIdx) => ({
    id: `q_${gTag}_${subjectId}_b${slotIndex + 1}_${qIdx + 1}`,
    subjectId,
    level: meta.level,
    ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
    difficulty: meta.difficulty,
    prompt: `${meta.gradeLabel}: ${qs[0]}`,
    options: qs[1],
    correctIndex: qs[2],
    explanation: qs[3],
    hint: qs[4],
  }));

  const practiceQuestions =
    madeQuestions.length >= 4 ? madeQuestions.slice(0, 2) : madeQuestions.slice(0, 1);
  const finalQuiz =
    madeQuestions.length >= 4 ? madeQuestions.slice(2, 4) : madeQuestions.slice(1, 3);

  const lesson: Lesson = {
    id: lessonId,
    title,
    subjectId,
    level: meta.level,
    ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
    gradeLabel: meta.gradeLabel,
    durationMinutes: meta.durationMinutes,
    summary,
    keyConcepts: concepts,
    realWorldExample: example,
    videoScriptTitle: `Bài giảng minh họa: ${title}`,
    videoScenes: [
      {
        time: '00:00',
        caption: `Khởi động: ${title}`,
        visualCue: `Đặt câu hỏi gợi mở gắn với thực tế ${meta.gradeLabel}`,
      },
      {
        time: '01:30',
        caption: concepts[0],
        visualCue: `Minh họa trực quan kiến thức trọng tâm và phân tích từng bước`,
      },
      {
        time: '03:30',
        caption: 'Vận dụng nhanh qua ví dụ thực tế',
        visualCue: example,
      },
    ],
    simulationType: getSimulationForSubject(subjectId),
    practiceQuestions,
    finalQuiz,
    xpReward: meta.xpReward,
  };

  // Expose unique questions per lesson (15 per grade+subject) for the 15 games
  const gameQuestions = madeQuestions;

  return { lesson, gameQuestions };
}
