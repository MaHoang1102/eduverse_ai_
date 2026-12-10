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

export function getTextbookRef(gradeKey: GradeKey, slotIndex: number): string {
  const num = slotIndex + 1;
  if (gradeKey === 'mam_non') {
    return `Chương trình GDMN · Chủ đề ${num} · Bộ sách Làm quen theo độ tuổi`;
  }
  if (gradeKey === 'gdtx') {
    return `Chương trình GDTX · Bài ${num} · Giáo dục thường xuyên chuẩn quốc gia`;
  }
  return `SGK GDPT 2018 · Bài ${num} (Kết nối tri thức · Chân trời sáng tạo · Cánh diều)`;
}

function placeCorrectOption(
  correctOption: string,
  distractors: string[],
  targetSlot: number
): { options: string[]; correctIndex: number } {
  const cleanCorrect = correctOption.trim();
  const uniqueDistractors: string[] = [];
  for (const d of distractors) {
    const clean = d.trim();
    if (clean && clean !== cleanCorrect && !uniqueDistractors.includes(clean)) {
      uniqueDistractors.push(clean);
    }
    if (uniqueDistractors.length === 3) break;
  }

  let padIdx = 1;
  while (uniqueDistractors.length < 3) {
    const pad = `Nội dung mở rộng khác ngoài trọng tâm phần ${padIdx}`;
    if (!uniqueDistractors.includes(pad) && pad !== cleanCorrect) {
      uniqueDistractors.push(pad);
    }
    padIdx += 1;
  }

  const slot = ((targetSlot % 4) + 4) % 4;
  const options = [...uniqueDistractors];
  options.splice(slot, 0, cleanCorrect);
  return { options, correctIndex: slot };
}

export function buildLessonFromSeed(
  subjectId: SubjectId,
  gradeKey: GradeKey,
  slotIndex: number,
  seed: TopicSeed,
  siblingTopics: TopicSeed[] = []
): { lesson: Lesson; gameQuestions: Question[] } {
  const [rawTitle, summary, concepts, example, qSeeds] = seed;
  const meta = getGradeMeta(gradeKey);
  const gTag = gradeKey === 'mam_non' || gradeKey === 'gdtx' ? gradeKey : `g${gradeKey}`;
  const lessonNumber = slotIndex + 1;
  const lessonId = `lesson_${gTag}_${subjectId}_b${lessonNumber}`;
  const title = /^Bài\s+\d+/i.test(rawTitle) ? rawTitle : `Bài ${lessonNumber}: ${rawTitle}`;
  const textbookRef = getTextbookRef(gradeKey, slotIndex);

  const curatedQuestions: Question[] = qSeeds.map((qs, qIdx) => ({
    id: `q_${gTag}_${subjectId}_b${lessonNumber}_${qIdx + 1}`,
    subjectId,
    level: meta.level,
    ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
    lessonId,
    lessonTitle: title,
    difficulty: qIdx === 0 ? 'easy' : qIdx === qSeeds.length - 1 ? meta.difficulty : 'medium',
    prompt: `${meta.gradeLabel} (${title}): ${qs[0]}`,
    options: qs[1],
    correctIndex: qs[2],
    explanation: qs[3],
    hint: qs[4],
  }));

  // Build 5 authentic SGK comprehension & application questions grounded in sibling lessons of the same subject & grade
  const others = siblingTopics.filter((_, i) => i !== slotIndex);
  const sgkExpanded: Question[] = [];

  if (others.length >= 3) {
    const q4Pack = placeCorrectOption(
      concepts[0],
      others.map((o) => o[2][0]),
      slotIndex + 1
    );
    sgkExpanded.push({
      id: `q_${gTag}_${subjectId}_b${lessonNumber}_sgk1`,
      subjectId,
      level: meta.level,
      ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
      lessonId,
      lessonTitle: title,
      difficulty: 'easy',
      prompt: `${meta.gradeLabel} (${title}): Kiến thức trọng tâm nào sau đây thuộc nội dung SGK của bài học này?`,
      options: q4Pack.options,
      correctIndex: q4Pack.correctIndex,
      explanation: `Trong ${title}, kiến thức trọng tâm đầu tiên cần ghi nhớ là: ${concepts[0]}.`,
      hint: `Liên hệ với chủ đề chính: "${rawTitle}".`,
    });

    const q5Pack = placeCorrectOption(
      concepts[1],
      others.map((o) => o[2][1]),
      slotIndex + 2
    );
    sgkExpanded.push({
      id: `q_${gTag}_${subjectId}_b${lessonNumber}_sgk2`,
      subjectId,
      level: meta.level,
      ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
      lessonId,
      lessonTitle: title,
      difficulty: 'medium',
      prompt: `${meta.gradeLabel} (${title}): Khi ôn tập theo SGK, quy tắc hoặc nhận định nào sau đây đúng với bài học này?`,
      options: q5Pack.options,
      correctIndex: q5Pack.correctIndex,
      explanation: `Theo nội dung SGK ${title}: ${concepts[1]}.`,
      hint: `Xem lại ví dụ minh họa: ${example}`,
    });

    const q6Pack = placeCorrectOption(
      example,
      others.map((o) => o[3]),
      slotIndex + 3
    );
    sgkExpanded.push({
      id: `q_${gTag}_${subjectId}_b${lessonNumber}_sgk3`,
      subjectId,
      level: meta.level,
      ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
      lessonId,
      lessonTitle: title,
      difficulty: 'medium',
      prompt: `${meta.gradeLabel} (${title}): Tình huống thực tế nào minh họa trực tiếp cho kiến thức của bài học?`,
      options: q6Pack.options,
      correctIndex: q6Pack.correctIndex,
      explanation: `Ví dụ thực tế gắn với ${title} là: ${example}`,
      hint: `Nhớ lại mục tiêu bài học: ${summary}`,
    });

    const q7Pack = placeCorrectOption(
      summary,
      others.map((o) => o[1]),
      slotIndex
    );
    sgkExpanded.push({
      id: `q_${gTag}_${subjectId}_b${lessonNumber}_sgk4`,
      subjectId,
      level: meta.level,
      ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
      lessonId,
      lessonTitle: title,
      difficulty: meta.difficulty,
      prompt: `${meta.gradeLabel} (${title}): Mục tiêu cốt lõi học sinh cần đạt sau khi học xong bài này là gì?`,
      options: q7Pack.options,
      correctIndex: q7Pack.correctIndex,
      explanation: `Mục tiêu SGK của ${title}: ${summary}`,
      hint: `Chú ý tên bài học "${rawTitle}".`,
    });

    const q8Pack = placeCorrectOption(
      concepts[2],
      others.map((o) => o[2][2]),
      slotIndex + 2
    );
    sgkExpanded.push({
      id: `q_${gTag}_${subjectId}_b${lessonNumber}_sgk5`,
      subjectId,
      level: meta.level,
      ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
      lessonId,
      lessonTitle: title,
      difficulty: 'hard',
      prompt: `${meta.gradeLabel} (${title}): Lưu ý vận dụng quan trọng nào cần nắm vững khi làm bài tập của bài này?`,
      options: q8Pack.options,
      correctIndex: q8Pack.correctIndex,
      explanation: `Ghi nhớ vận dụng của ${title}: ${concepts[2]}.`,
      hint: `Tập trung vào kỹ năng giải quyết bài toán của "${rawTitle}".`,
    });
  }

  const allLessonQuestions = [...curatedQuestions, ...sgkExpanded];

  const practiceQuestions = [
    curatedQuestions[0],
    ...(sgkExpanded[0] ? [sgkExpanded[0]] : []),
    ...(sgkExpanded[1] ? [sgkExpanded[1]] : []),
  ].filter((q): q is Question => Boolean(q));

  const finalQuiz = [
    ...curatedQuestions.slice(1),
    ...sgkExpanded.slice(2),
  ].filter((q): q is Question => Boolean(q));

  const lesson: Lesson = {
    id: lessonId,
    title,
    lessonNumber,
    textbookRef,
    subjectId,
    level: meta.level,
    ...(meta.gradeNumber !== undefined ? { gradeNumber: meta.gradeNumber } : {}),
    gradeLabel: meta.gradeLabel,
    durationMinutes: meta.durationMinutes,
    summary,
    keyConcepts: concepts,
    realWorldExample: example,
    videoScriptTitle: `Bài giảng SGK: ${title}`,
    videoScenes: [
      {
        time: '00:00',
        caption: `Khởi động theo SGK: ${title}`,
        visualCue: `Đặt vấn đề thực tế ${meta.gradeLabel} (${textbookRef})`,
      },
      {
        time: '01:30',
        caption: concepts[0],
        visualCue: `Phân tích kiến thức trọng tâm SGK và sơ đồ hóa từng bước`,
      },
      {
        time: '03:30',
        caption: 'Luyện tập & Vận dụng thực tế',
        visualCue: example,
      },
    ],
    simulationType: getSimulationForSubject(subjectId),
    practiceQuestions,
    finalQuiz,
    xpReward: meta.xpReward,
  };

  return { lesson, gameQuestions: allLessonQuestions };
}
