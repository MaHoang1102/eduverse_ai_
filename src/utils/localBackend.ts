import {
  INITIAL_ASSIGNMENTS,
  INITIAL_RECENT_GAMES,
  INITIAL_USER,
  LESSONS,
  QUESTIONS,
} from '../data/curriculum.ts';
import type {
  Assignment,
  EducationLevel,
  GameRecord,
  Lesson,
  Question,
  SubjectId,
  SubmittedAssignmentSummary,
  UserProfile,
} from '../types.ts';

const STORAGE_KEYS = {
  user: 'eduverse_local_user_v1',
  assignments: 'eduverse_local_assignments_v1',
  recentGames: 'eduverse_local_games_v1',
  dynamicLessons: 'eduverse_local_dyn_lessons_v1',
  dynamicQuestions: 'eduverse_local_dyn_questions_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return structuredClone(fallback);
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) return structuredClone(fallback);
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(fallback);
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // ignore storage quota errors gracefully
  }
}

function getUser(): UserProfile {
  return readStorage<UserProfile>(STORAGE_KEYS.user, INITIAL_USER);
}

function saveUser(user: UserProfile): void {
  writeStorage(STORAGE_KEYS.user, user);
}

function getAssignments(): Assignment[] {
  return readStorage<Assignment[]>(STORAGE_KEYS.assignments, INITIAL_ASSIGNMENTS);
}

function saveAssignments(items: Assignment[]): void {
  writeStorage(STORAGE_KEYS.assignments, items);
}

function getRecentGames(): GameRecord[] {
  return readStorage<GameRecord[]>(STORAGE_KEYS.recentGames, INITIAL_RECENT_GAMES);
}

function saveRecentGames(items: GameRecord[]): void {
  writeStorage(STORAGE_KEYS.recentGames, items);
}

function getDynamicLessons(): Lesson[] {
  return readStorage<Lesson[]>(STORAGE_KEYS.dynamicLessons, []);
}

function getDynamicQuestions(): Question[] {
  return readStorage<Question[]>(STORAGE_KEYS.dynamicQuestions, []);
}

function getAllLessons(): Lesson[] {
  return [...LESSONS, ...getDynamicLessons()];
}

function getAllQuestions(): Question[] {
  return [...QUESTIONS, ...getDynamicQuestions()];
}

function recalculateLevel(xp: number): number {
  return Math.max(1, Math.floor(xp / 100) + 1);
}

function updateSubjectStat(
  user: UserProfile,
  subjectId: string,
  correct: number,
  total: number,
  xpEarned: number
): void {
  const prev = user.subjectStats[subjectId] || {
    subjectId,
    correct: 0,
    total: 0,
    xpEarned: 0,
  };
  user.subjectStats[subjectId] = {
    subjectId,
    correct: prev.correct + correct,
    total: prev.total + total,
    xpEarned: prev.xpEarned + xpEarned,
  };
}

function ensureBadge(user: UserProfile, id: string, name: string, description: string): void {
  if (!user.badges.some((b) => b.id === id)) {
    user.badges.push({
      id,
      name,
      description,
      earnedAt: new Date().toISOString().slice(0, 10),
    });
  }
}

function parseBody(options?: RequestInit): Record<string, unknown> {
  if (!options?.body || typeof options.body !== 'string') return {};
  try {
    return JSON.parse(options.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function syncAiLessonLocally(lesson: Lesson, questions: Question[]): void {
  const dynLessons = getDynamicLessons();
  if (!dynLessons.some((l) => l.id === lesson.id)) {
    writeStorage(STORAGE_KEYS.dynamicLessons, [lesson, ...dynLessons]);
  }
  const dynQuestions = getDynamicQuestions();
  const newQs = questions.filter((q) => !dynQuestions.some((eq) => eq.id === q.id));
  if (newQs.length > 0) {
    writeStorage(STORAGE_KEYS.dynamicQuestions, [...newQs, ...dynQuestions]);
  }
}

export function handleLocalApiRequest<T>(url: string, options?: RequestInit): T {
  const method = (options?.method || 'GET').toUpperCase();
  const cleanUrl = url.split('?')[0];
  const body = parseBody(options);

  if (cleanUrl === '/api/profile' && method === 'GET') {
    return { user: getUser() } as T;
  }

  if (cleanUrl === '/api/profile' && method === 'PATCH') {
    const user = getUser();
    const avatarId = body.avatarId as string | undefined;
    const level = body.level as EducationLevel | undefined;
    const gradeNumber = body.gradeNumber as number | undefined;
    const gradeLabel = body.gradeLabel as string | undefined;
    const preferredSubjectId = body.preferredSubjectId as SubjectId | undefined;

    if (avatarId && ['owl', 'fox', 'cat', 'panda'].includes(avatarId)) {
      user.avatarId = avatarId;
    }
    if (level && ['mam_non', 'tieu_hoc', 'thcs', 'thpt', 'gdtx'].includes(level)) {
      user.level = level;
    }
    if (typeof gradeNumber === 'number' && gradeNumber >= 0 && gradeNumber <= 12) {
      user.gradeNumber = gradeNumber;
    }
    if (typeof gradeLabel === 'string' && gradeLabel.trim()) {
      user.gradeLabel = gradeLabel.trim();
    }
    if (preferredSubjectId) {
      user.preferredSubjectId = preferredSubjectId;
    }
    saveUser(user);
    return { user } as T;
  }

  if (cleanUrl === '/api/curriculum' && method === 'GET') {
    return { lessons: getAllLessons(), questions: getAllQuestions() } as T;
  }

  if (cleanUrl === '/api/student/assignments' && method === 'GET') {
    return { assignments: getAssignments(), questions: getAllQuestions() } as T;
  }

  const assignSubmitMatch = cleanUrl.match(/^\/api\/student\/assignments\/([^/]+)\/submit$/);
  if (assignSubmitMatch && method === 'POST') {
    const id = decodeURIComponent(assignSubmitMatch[1]);
    const user = getUser();
    const assignments = getAssignments();
    const assignment = assignments.find((a) => a.id === id);
    if (!assignment) {
      throw new Error('Không tìm thấy bài tập.');
    }

    const score = Number(body.score || 0);
    const correctCount = Number(body.correctCount || 0);
    const totalCount = Number(body.totalCount || 1);
    const existingIndex = assignment.completedBy.findIndex((c) => c.studentId === user.id);
    const completion = {
      studentId: user.id,
      studentName: user.displayName,
      score,
      submittedAt: new Date().toISOString(),
    };
    if (existingIndex >= 0) {
      assignment.completedBy[existingIndex] = completion;
    } else {
      assignment.completedBy.push(completion);
    }
    saveAssignments(assignments);

    const xpEarned = Math.max(20, correctCount * 20 + (score >= 80 ? 30 : 10));
    user.xp += xpEarned;
    user.bricks += 1;
    user.studyLevel = recalculateLevel(user.xp);
    updateSubjectStat(user, assignment.subjectId, correctCount, totalCount, xpEarned);
    saveUser(user);

    return { user, xpEarned } as T;
  }

  const lessonCompleteMatch = cleanUrl.match(/^\/api\/lessons\/([^/]+)\/complete$/);
  if (lessonCompleteMatch && method === 'POST') {
    const id = decodeURIComponent(lessonCompleteMatch[1]);
    const lesson = getAllLessons().find((l) => l.id === id);
    if (!lesson) {
      throw new Error('Không tìm thấy bài học.');
    }
    const user = getUser();
    const correctCount = Number(body.correctCount || 0);
    const totalCount = Number(body.totalCount || 1);

    const alreadyDone = user.completedLessonIds.includes(id);
    if (!alreadyDone) {
      user.completedLessonIds.push(id);
    }

    const xpEarned = alreadyDone ? Math.max(15, correctCount * 10) : lesson.xpReward;
    const bricksEarned = alreadyDone ? 1 : 2;

    user.xp += xpEarned;
    user.bricks += bricksEarned;
    user.studyLevel = recalculateLevel(user.xp);
    user.studyMinutesToday += lesson.durationMinutes;
    if (user.weeklyMinutes.length > 0) {
      user.weeklyMinutes[user.weeklyMinutes.length - 1] += lesson.durationMinutes;
    }
    updateSubjectStat(user, lesson.subjectId, correctCount, totalCount, xpEarned);

    if (user.completedLessonIds.length >= 3) {
      ensureBadge(
        user,
        'badge_explorer_3',
        'Nhà Thám Hiểm Chăm Chỉ',
        'Hoàn thành từ 3 bài học tương tác trở lên trên EDUVERSE AI'
      );
    }

    saveUser(user);
    return { user, xpEarned, bricksEarned } as T;
  }

  if (cleanUrl === '/api/learning-summary' && method === 'GET') {
    const user = getUser();
    const completedLessons = getAllLessons().filter((l) => user.completedLessonIds.includes(l.id));
    const userGames = getRecentGames().filter((g) => g.userId === user.id);
    const submittedAssignments: SubmittedAssignmentSummary[] = [];

    for (const a of getAssignments()) {
      const sub = a.completedBy.find((c) => c.studentId === user.id);
      if (sub) {
        submittedAssignments.push({
          id: a.id,
          title: a.title,
          subjectId: a.subjectId,
          score: sub.score,
          submittedAt: sub.submittedAt,
        });
      }
    }

    return { completedLessons, userGames, submittedAssignments } as T;
  }

  if (cleanUrl === '/api/games/recent' && method === 'GET') {
    return { recentGames: getRecentGames() } as T;
  }

  if (cleanUrl === '/api/games/complete' && method === 'POST') {
    const user = getUser();
    const safeTotal = Math.max(1, Number(body.totalCount || 1));
    const safeCorrect = Math.max(0, Number(body.correctCount || 0));
    const won = safeCorrect >= Math.ceil(safeTotal / 2);
    const xpEarned = safeCorrect * 10 + (won ? 100 : 25);
    const bricksEarned = won ? 2 : 1;

    const record: GameRecord = {
      id: `gs_${Date.now()}`,
      userId: user.id,
      displayName: user.displayName,
      gameId: (body.gameId as string) || 'arena-duel',
      gameTitle: (body.gameTitle as string) || 'Trò chơi tri thức',
      difficulty: (body.difficulty as 'easy' | 'medium' | 'hard') || 'medium',
      score: Number(body.score || 0),
      correctCount: safeCorrect,
      totalCount: safeTotal,
      xpEarned,
      playedAt: new Date().toISOString(),
    };

    const nextGames = [record, ...getRecentGames()].slice(0, 25);
    saveRecentGames(nextGames);

    user.xp += xpEarned;
    user.bricks += bricksEarned;
    user.studyLevel = recalculateLevel(user.xp);
    user.studyMinutesToday += 5;
    if (user.weeklyMinutes.length > 0) {
      user.weeklyMinutes[user.weeklyMinutes.length - 1] += 5;
    }
    if (nextGames.length >= 3) {
      ensureBadge(
        user,
        'badge_gamer',
        'Chiến Binh Đấu Trường',
        'Hoàn thành nhiều thử thách trò chơi giáo dục trên EDUVERSE AI'
      );
    }
    saveUser(user);

    return { user, xpEarned, bricksEarned, game: record } as T;
  }

  if (cleanUrl === '/api/city/unlock' && method === 'POST') {
    const user = getUser();
    const buildingId = body.buildingId as string | undefined;
    const building = user.cityBuildings.find((b) => b.id === buildingId);
    if (!building) {
      throw new Error('Không tìm thấy công trình.');
    }
    if (building.unlocked) {
      return { user, message: `Công trình ${building.name} đã được mở khóa.` } as T;
    }
    if (user.bricks < building.costBricks) {
      throw new Error(
        `Cần ${building.costBricks} Gạch Tri Thức để xây ${building.name} (hiện có ${user.bricks} gạch).`
      );
    }
    user.bricks -= building.costBricks;
    building.unlocked = true;
    user.xp += 50;
    user.studyLevel = recalculateLevel(user.xp);
    saveUser(user);

    return {
      user,
      message: `Đã xây dựng thành công "${building.name}" (+50 XP)!`,
    } as T;
  }

  if (cleanUrl === '/api/safety/report' && method === 'POST') {
    const detail = String(body.detail || '').trim();
    if (!detail) {
      throw new Error('Vui lòng nhập mô tả chi tiết.');
    }
    return { ok: true, id: `rep_${Date.now()}` } as T;
  }

  if (cleanUrl === '/api/ai/analyze-learning' && method === 'POST') {
    const user = getUser();
    const stats = Object.values(user.subjectStats);
    const strong = stats
      .filter((s) => s.total > 0 && s.correct / s.total >= 0.75)
      .map((s) => `${s.subjectId.toUpperCase()} đạt ${Math.round((s.correct / s.total) * 100)}% chính xác`);
    return {
      analysis: {
        strengths:
          strong.length > 0
            ? strong
            : [`Đã tích lũy ${user.xp} XP và duy trì chuỗi học ${user.streakDays} ngày.`],
        focusAreas: [
          `Tiếp tục luyện đều cả 13 môn học ở ${user.gradeLabel} để nâng cao độ chính xác.`,
        ],
        nextSteps: [
          `Hoàn thành thêm 1–2 bài học trong Kho bài học ${user.gradeLabel} và thử thách Đấu trường tri thức.`,
        ],
      },
    } as T;
  }

  if (cleanUrl === '/api/ai/generate-practice' && method === 'POST') {
    const count = Math.min(6, Math.max(2, Number(body.count || 4)));
    const level = (body.level as EducationLevel) || 'thcs';
    const allQs = getAllQuestions();
    const matched = allQs.filter((q) => q.level === level);
    const pool = matched.length >= count ? matched : allQs;
    const picked = pool.slice(0, count).map((q) => ({
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      hint: q.hint,
    }));
    return { questions: picked } as T;
  }

  if (cleanUrl === '/api/ai/tutor' && method === 'POST') {
    const subject = String(body.subject || 'kiến thức');
    const question = String(body.question || '');
    return {
      reply: `Chào bạn! Cú Trí Tuệ đang hoạt động ở chế độ ngoại tuyến (chưa kết nối máy chủ Gemini API). Để giải bài tập môn ${subject} ("${question.slice(0, 80)}"), bạn hãy tách nhỏ dữ kiện đề bài, kiểm tra lại bài học tương ứng trong Kho 910 bài học hoặc cấu hình GEMINI_API_KEY trên máy chủ để AI giải chi tiết nhé!`,
    } as T;
  }

  throw new Error(`Không hỗ trợ tuyến cục bộ cho ${cleanUrl}`);
}
