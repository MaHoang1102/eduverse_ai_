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
  accounts: 'eduverse_local_accounts_v1',
  sessions: 'eduverse_local_sessions_v1',
  assignments: 'eduverse_local_assignments_v1',
  recentGames: 'eduverse_local_games_v1',
  dynamicLessons: 'eduverse_local_dyn_lessons_v1',
  dynamicQuestions: 'eduverse_local_dyn_questions_v1',
};

interface LocalStoredAccount {
  id: string;
  username: string;
  passwordHash: string;
  profile: UserProfile;
}

function simpleHash(password: string, salt: string): string {
  // Deterministic salted FNV-1a mix for client-local storage fallback
  const input = `${salt}:${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
}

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

function getAccounts(): Record<string, LocalStoredAccount> {
  const existing = readStorage<Record<string, LocalStoredAccount>>(STORAGE_KEYS.accounts, {});
  if (!existing.minhanh) {
    existing.minhanh = {
      id: INITIAL_USER.id,
      username: 'minhanh',
      passwordHash: simpleHash('123456', 'minhanh'),
      profile: structuredClone(INITIAL_USER),
    };
    writeStorage(STORAGE_KEYS.accounts, existing);
  }
  return existing;
}

function saveAccounts(accounts: Record<string, LocalStoredAccount>): void {
  writeStorage(STORAGE_KEYS.accounts, accounts);
}

function getSessions(): Record<string, string> {
  return readStorage<Record<string, string>>(STORAGE_KEYS.sessions, {});
}

function saveSessions(sessions: Record<string, string>): void {
  writeStorage(STORAGE_KEYS.sessions, sessions);
}

function getTokenFromOptions(options?: RequestInit): string | null {
  const headers = options?.headers as Record<string, string> | undefined;
  return headers?.['x-session-token'] || headers?.['X-Session-Token'] || null;
}

function getActiveUsername(options?: RequestInit): string | null {
  const token = getTokenFromOptions(options);
  if (!token) return null;
  const sessions = getSessions();
  return sessions[token] || null;
}

function getUser(options?: RequestInit): UserProfile {
  const uname = getActiveUsername(options);
  if (uname) {
    const accounts = getAccounts();
    if (accounts[uname]) {
      return accounts[uname].profile;
    }
  }
  return readStorage<UserProfile>(STORAGE_KEYS.user, INITIAL_USER);
}

function saveUser(user: UserProfile, options?: RequestInit): void {
  const uname = getActiveUsername(options);
  if (uname) {
    const accounts = getAccounts();
    if (accounts[uname]) {
      accounts[uname].profile = user;
      saveAccounts(accounts);
      return;
    }
  }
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

  if (cleanUrl === '/api/auth/me' && method === 'GET') {
    const uname = getActiveUsername(options);
    return {
      authenticated: Boolean(uname),
      user: getUser(options),
    } as T;
  }

  if (cleanUrl === '/api/auth/register' && method === 'POST') {
    const cleanUsername = String(body.username || '').trim().toLowerCase();
    const cleanName = String(body.displayName || '').trim();
    const password = String(body.password || '');
    const gradeChoice = body.gradeChoice as number | 'mam_non' | 'gdtx' | undefined;
    const avatarId = String(body.avatarId || 'owl');

    if (!/^[a-z0-9_.-]{3,24}$/.test(cleanUsername)) {
      throw new Error('Tên đăng nhập cần từ 3–24 ký tự (chữ không dấu, số, dấu gạch dưới hoặc dấu chấm).');
    }
    if (!cleanName || cleanName.length > 40) {
      throw new Error('Vui lòng nhập họ tên hiển thị (tối đa 40 ký tự).');
    }
    if (password.length < 4) {
      throw new Error('Mật khẩu cần có ít nhất 4 ký tự.');
    }

    const accounts = getAccounts();
    if (accounts[cleanUsername]) {
      throw new Error('Tên đăng nhập này đã có người sử dụng. Hãy chọn tên khác nhé!');
    }

    let level: EducationLevel = 'thcs';
    let gradeNumber = 6;
    let gradeLabel = 'Lớp 6';
    if (gradeChoice === 'mam_non') {
      level = 'mam_non';
      gradeNumber = 0;
      gradeLabel = 'Mầm non';
    } else if (gradeChoice === 'gdtx') {
      level = 'gdtx';
      gradeNumber = 0;
      gradeLabel = 'Giáo dục thường xuyên';
    } else if (typeof gradeChoice === 'number' && gradeChoice >= 1 && gradeChoice <= 12) {
      gradeNumber = gradeChoice;
      gradeLabel = `Lớp ${gradeChoice}`;
      level = gradeChoice <= 5 ? 'tieu_hoc' : gradeChoice <= 9 ? 'thcs' : 'thpt';
    }

    const safeAvatar = ['owl', 'fox', 'cat', 'panda'].includes(avatarId) ? avatarId : 'owl';
    const userId = `u_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    const newProfile: UserProfile = {
      ...structuredClone(INITIAL_USER),
      id: userId,
      username: cleanUsername,
      displayName: cleanName,
      avatarId: safeAvatar,
      classId: gradeLabel,
      level,
      gradeNumber,
      gradeLabel,
      preferredSubjectId: 'toan',
      xp: 0,
      studyLevel: 1,
      streakDays: 1,
      bricks: 4,
      badges: [],
      completedLessonIds: [],
      studyMinutesToday: 0,
      weeklyMinutes: [0, 0, 0, 0, 0, 0, 0],
      subjectStats: {},
      cityBuildings: INITIAL_USER.cityBuildings.map((b) => ({ ...b, unlocked: false })),
    };

    accounts[cleanUsername] = {
      id: userId,
      username: cleanUsername,
      passwordHash: simpleHash(password, cleanUsername),
      profile: newProfile,
    };
    saveAccounts(accounts);

    const token = `loc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const sessions = getSessions();
    sessions[token] = cleanUsername;
    saveSessions(sessions);

    return { token, authenticated: true, user: newProfile } as T;
  }

  if (cleanUrl === '/api/auth/login' && method === 'POST') {
    const cleanUsername = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    const accounts = getAccounts();
    const acc = accounts[cleanUsername];
    if (!acc || acc.passwordHash !== simpleHash(password, cleanUsername)) {
      throw new Error('Sai tên đăng nhập hoặc mật khẩu.');
    }

    const token = `loc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const sessions = getSessions();
    sessions[token] = cleanUsername;
    saveSessions(sessions);

    return { token, authenticated: true, user: acc.profile } as T;
  }

  if (cleanUrl === '/api/auth/logout' && method === 'POST') {
    const token = getTokenFromOptions(options);
    if (token) {
      const sessions = getSessions();
      delete sessions[token];
      saveSessions(sessions);
    }
    return {
      ok: true,
      authenticated: false,
      user: readStorage<UserProfile>(STORAGE_KEYS.user, INITIAL_USER),
    } as T;
  }

  if (cleanUrl === '/api/profile' && method === 'GET') {
    return {
      user: getUser(options),
      authenticated: Boolean(getActiveUsername(options)),
    } as T;
  }

  if (cleanUrl === '/api/profile' && method === 'PATCH') {
    const user = getUser(options);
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
    saveUser(user, options);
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
    const user = getUser(options);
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
    saveUser(user, options);

    return { user, xpEarned } as T;
  }

  const lessonCompleteMatch = cleanUrl.match(/^\/api\/lessons\/([^/]+)\/complete$/);
  if (lessonCompleteMatch && method === 'POST') {
    const id = decodeURIComponent(lessonCompleteMatch[1]);
    const lesson = getAllLessons().find((l) => l.id === id);
    if (!lesson) {
      throw new Error('Không tìm thấy bài học.');
    }
    const user = getUser(options);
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

    saveUser(user, options);
    return { user, xpEarned, bricksEarned } as T;
  }

  if (cleanUrl === '/api/learning-summary' && method === 'GET') {
    const user = getUser(options);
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
    const user = getUser(options);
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
    if (nextGames.filter((g) => g.userId === user.id).length >= 3) {
      ensureBadge(
        user,
        'badge_gamer',
        'Chiến Binh Đấu Trường',
        'Hoàn thành nhiều thử thách trò chơi giáo dục trên EDUVERSE AI'
      );
    }
    saveUser(user, options);

    return { user, xpEarned, bricksEarned, game: record } as T;
  }

  if (cleanUrl === '/api/tests/complete' && method === 'POST') {
    const user = getUser(options);
    const subjectId = String(body.subjectId || 'toan');
    const testTitle = String(body.testTitle || 'Đề kiểm tra tổng hợp SGK');
    const safeTotal = Math.max(1, Number(body.totalCount || 10));
    const safeCorrect = Math.max(0, Math.min(safeTotal, Number(body.correctCount || 0)));
    const ratio = safeCorrect / safeTotal;
    const xpEarned = safeCorrect * 15 + (ratio >= 0.8 ? 80 : ratio >= 0.5 ? 40 : 15);
    const bricksEarned = safeTotal >= 20 && ratio >= 0.7 ? 4 : ratio >= 0.5 ? 2 : 1;

    const record: GameRecord = {
      id: `test_${Date.now()}`,
      userId: user.id,
      displayName: user.displayName,
      gameId: 'sgk-exam',
      gameTitle: testTitle,
      difficulty: safeTotal >= 20 ? 'hard' : 'medium',
      score: Math.round(ratio * 100),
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
    user.studyMinutesToday += Math.max(5, Math.round(safeTotal * 0.8));
    if (user.weeklyMinutes.length > 0) {
      user.weeklyMinutes[user.weeklyMinutes.length - 1] += Math.max(5, Math.round(safeTotal * 0.8));
    }
    if (subjectId && subjectId !== 'all') {
      updateSubjectStat(user, subjectId, safeCorrect, safeTotal, xpEarned);
    }
    saveUser(user, options);

    return { user, xpEarned, bricksEarned, record } as T;
  }

  if (cleanUrl === '/api/city/unlock' && method === 'POST') {
    const user = getUser(options);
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
    saveUser(user, options);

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
    const user = getUser(options);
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
        focusAreas: [`Tiếp tục luyện đều cả 13 môn học ở ${user.gradeLabel} để nâng cao độ chính xác.`],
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
