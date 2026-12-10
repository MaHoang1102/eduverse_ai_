import "dotenv/config";
import crypto from "crypto";
import express, { type Request } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import {
  INITIAL_ASSIGNMENTS,
  INITIAL_RECENT_GAMES,
  INITIAL_USER,
  LESSONS,
  QUESTIONS,
} from "./src/data/curriculum.ts";
import type {
  Assignment,
  EducationLevel,
  GameRecord,
  Lesson,
  Question,
  SimulationType,
  SubjectId,
  SubmittedAssignmentSummary,
  UserProfile,
} from "./src/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Thiếu cấu hình GEMINI_API_KEY ở máy chủ. Vui lòng kiểm tra Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

interface StoredAccount {
  id: string;
  username: string;
  salt: string;
  passwordHash: string;
  profile: UserProfile;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

// Guest fallback state & multi-account store
const guestUser: UserProfile = structuredClone(INITIAL_USER);
const accountsByUsername = new Map<string, StoredAccount>();
const sessions = new Map<string, string>(); // token -> lowercase username

// Seed demo student account (minhanh / 123456)
{
  const demoSalt = crypto.randomBytes(16).toString("hex");
  accountsByUsername.set("minhanh", {
    id: INITIAL_USER.id,
    username: "minhanh",
    salt: demoSalt,
    passwordHash: hashPassword("123456", demoSalt),
    profile: structuredClone(INITIAL_USER),
  });
}

let assignments: Assignment[] = structuredClone(INITIAL_ASSIGNMENTS);
let recentGames: GameRecord[] = structuredClone(INITIAL_RECENT_GAMES);
const dynamicLessons: Lesson[] = [];
const dynamicQuestions: Question[] = [];
const safetyReports: Array<{ id: string; category: string; detail: string; createdAt: string }> = [];

function getSessionUsername(req: Request): string | null {
  const token = req.header("x-session-token");
  if (!token) return null;
  return sessions.get(token) || null;
}

function getRequestUser(req: Request): UserProfile {
  const uname = getSessionUsername(req);
  if (uname) {
    const acc = accountsByUsername.get(uname);
    if (acc) return acc.profile;
  }
  return guestUser;
}

function getAllLessons(): Lesson[] {
  return [...LESSONS, ...dynamicLessons];
}

function getAllQuestions(): Question[] {
  return [...QUESTIONS, ...dynamicQuestions];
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  // Auth endpoints
  app.get("/api/auth/me", (req, res) => {
    const uname = getSessionUsername(req);
    const acc = uname ? accountsByUsername.get(uname) : undefined;
    res.json({
      authenticated: Boolean(acc),
      user: acc ? acc.profile : guestUser,
    });
  });

  app.post("/api/auth/register", (req, res) => {
    const {
      username = "",
      displayName = "",
      password = "",
      gradeChoice = 6,
      avatarId = "owl",
    } = req.body as {
      username?: string;
      displayName?: string;
      password?: string;
      gradeChoice?: number | "mam_non" | "gdtx";
      avatarId?: string;
    };

    const cleanUsername = username.trim().toLowerCase();
    const cleanName = displayName.trim();

    if (!/^[a-z0-9_.-]{3,24}$/.test(cleanUsername)) {
      res.status(400).json({
        error: "Tên đăng nhập cần từ 3–24 ký tự (chữ không dấu, số, dấu gạch dưới hoặc dấu chấm).",
      });
      return;
    }
    if (!cleanName || cleanName.length > 40) {
      res.status(400).json({ error: "Vui lòng nhập họ tên hiển thị (tối đa 40 ký tự)." });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ error: "Mật khẩu cần có ít nhất 4 ký tự." });
      return;
    }
    if (accountsByUsername.has(cleanUsername)) {
      res.status(409).json({ error: "Tên đăng nhập này đã có người sử dụng. Hãy chọn tên khác nhé!" });
      return;
    }

    let level: EducationLevel = "thcs";
    let gradeNumber = 6;
    let gradeLabel = "Lớp 6";
    if (gradeChoice === "mam_non") {
      level = "mam_non";
      gradeNumber = 0;
      gradeLabel = "Mầm non";
    } else if (gradeChoice === "gdtx") {
      level = "gdtx";
      gradeNumber = 0;
      gradeLabel = "Giáo dục thường xuyên";
    } else if (typeof gradeChoice === "number" && gradeChoice >= 1 && gradeChoice <= 12) {
      gradeNumber = gradeChoice;
      gradeLabel = `Lớp ${gradeChoice}`;
      level = gradeChoice <= 5 ? "tieu_hoc" : gradeChoice <= 9 ? "thcs" : "thpt";
    }

    const safeAvatar = ["owl", "fox", "cat", "panda"].includes(avatarId) ? avatarId : "owl";
    const userId = `u_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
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
      preferredSubjectId: "toan",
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

    const salt = crypto.randomBytes(16).toString("hex");
    accountsByUsername.set(cleanUsername, {
      id: userId,
      username: cleanUsername,
      salt,
      passwordHash: hashPassword(password, salt),
      profile: newProfile,
    });

    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, cleanUsername);

    res.status(201).json({
      token,
      authenticated: true,
      user: newProfile,
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const { username = "", password = "" } = req.body as {
      username?: string;
      password?: string;
    };
    const cleanUsername = username.trim().toLowerCase();
    const acc = accountsByUsername.get(cleanUsername);
    if (!acc || !verifyPassword(password, acc.salt, acc.passwordHash)) {
      res.status(401).json({ error: "Sai tên đăng nhập hoặc mật khẩu." });
      return;
    }

    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, cleanUsername);

    res.json({
      token,
      authenticated: true,
      user: acc.profile,
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    const token = req.header("x-session-token");
    if (token) {
      sessions.delete(token);
    }
    res.json({
      ok: true,
      authenticated: false,
      user: guestUser,
    });
  });

  // Profile endpoints
  app.get("/api/profile", (req, res) => {
    res.json({ user: getRequestUser(req), authenticated: Boolean(getSessionUsername(req)) });
  });

  app.patch("/api/profile", (req, res) => {
    const user = getRequestUser(req);
    const { avatarId, level, gradeNumber, gradeLabel, preferredSubjectId } = req.body as {
      avatarId?: string;
      level?: EducationLevel;
      gradeNumber?: number;
      gradeLabel?: string;
      preferredSubjectId?: SubjectId;
    };
    if (avatarId && ["owl", "fox", "cat", "panda"].includes(avatarId)) {
      user.avatarId = avatarId;
    }
    if (level && ["mam_non", "tieu_hoc", "thcs", "thpt", "gdtx"].includes(level)) {
      user.level = level;
    }
    if (typeof gradeNumber === "number" && gradeNumber >= 0 && gradeNumber <= 12) {
      user.gradeNumber = gradeNumber;
    }
    if (typeof gradeLabel === "string" && gradeLabel.trim()) {
      user.gradeLabel = gradeLabel.trim();
    }
    if (preferredSubjectId) {
      user.preferredSubjectId = preferredSubjectId;
    }
    res.json({ user });
  });

  // Curriculum & assignments
  app.get("/api/curriculum", (_req, res) => {
    res.json({ lessons: getAllLessons(), questions: getAllQuestions() });
  });

  app.get("/api/student/assignments", (_req, res) => {
    res.json({ assignments, questions: getAllQuestions() });
  });

  app.post("/api/student/assignments/:id/submit", (req, res) => {
    const user = getRequestUser(req);
    const { id } = req.params;
    const { score = 0, correctCount = 0, totalCount = 1 } = req.body as {
      score?: number;
      correctCount?: number;
      totalCount?: number;
    };

    const assignment = assignments.find((a) => a.id === id);
    if (!assignment) {
      res.status(404).json({ error: "Không tìm thấy bài tập." });
      return;
    }

    const existingIndex = assignment.completedBy.findIndex((c) => c.studentId === user.id);
    const completion = {
      studentId: user.id,
      studentName: user.displayName,
      score: Number(score),
      submittedAt: new Date().toISOString(),
    };
    if (existingIndex >= 0) {
      assignment.completedBy[existingIndex] = completion;
    } else {
      assignment.completedBy.push(completion);
    }

    const xpEarned = Math.max(20, Number(correctCount) * 20 + (Number(score) >= 80 ? 30 : 10));
    user.xp += xpEarned;
    user.bricks += 1;
    user.studyLevel = recalculateLevel(user.xp);
    updateSubjectStat(user, assignment.subjectId, Number(correctCount), Number(totalCount), xpEarned);

    res.json({ user, xpEarned });
  });

  // Lesson completion
  app.post("/api/lessons/:id/complete", (req, res) => {
    const user = getRequestUser(req);
    const { id } = req.params;
    const { correctCount = 0, totalCount = 1 } = req.body as {
      correctCount?: number;
      totalCount?: number;
    };

    const lesson = getAllLessons().find((l) => l.id === id);
    if (!lesson) {
      res.status(404).json({ error: "Không tìm thấy bài học." });
      return;
    }

    const alreadyDone = user.completedLessonIds.includes(id);
    if (!alreadyDone) {
      user.completedLessonIds.push(id);
    }

    const xpEarned = alreadyDone ? Math.max(15, Number(correctCount) * 10) : lesson.xpReward;
    const bricksEarned = alreadyDone ? 1 : 2;

    user.xp += xpEarned;
    user.bricks += bricksEarned;
    user.studyLevel = recalculateLevel(user.xp);
    user.studyMinutesToday += lesson.durationMinutes;
    if (user.weeklyMinutes.length > 0) {
      user.weeklyMinutes[user.weeklyMinutes.length - 1] += lesson.durationMinutes;
    }
    updateSubjectStat(user, lesson.subjectId, Number(correctCount), Number(totalCount), xpEarned);

    if (user.completedLessonIds.length >= 3) {
      ensureBadge(
        user,
        "badge_explorer_3",
        "Nhà Thám Hiểm Chăm Chỉ",
        "Hoàn thành từ 3 bài học tương tác trở lên trên EDUVERSE AI"
      );
    }

    res.json({ user, xpEarned, bricksEarned });
  });

  // Learning summary
  app.get("/api/learning-summary", (req, res) => {
    const user = getRequestUser(req);
    const completedLessons = getAllLessons().filter((l) => user.completedLessonIds.includes(l.id));
    const userGames = recentGames.filter((g) => g.userId === user.id);
    const submittedAssignments: SubmittedAssignmentSummary[] = [];

    for (const a of assignments) {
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

    res.json({
      completedLessons,
      userGames,
      submittedAssignments,
    });
  });

  // Games endpoints
  app.get("/api/games/recent", (_req, res) => {
    res.json({ recentGames });
  });

  app.post("/api/games/complete", (req, res) => {
    const user = getRequestUser(req);
    const {
      gameId,
      gameTitle,
      difficulty = "medium",
      score = 0,
      correctCount = 0,
      totalCount = 1,
    } = req.body as {
      gameId?: string;
      gameTitle?: string;
      difficulty?: "easy" | "medium" | "hard";
      score?: number;
      correctCount?: number;
      totalCount?: number;
    };

    const safeTotal = Math.max(1, Number(totalCount));
    const safeCorrect = Math.max(0, Number(correctCount));
    const won = safeCorrect >= Math.ceil(safeTotal / 2);
    const xpEarned = safeCorrect * 10 + (won ? 100 : 25);
    const bricksEarned = won ? 2 : 1;

    const record: GameRecord = {
      id: `gs_${Date.now()}`,
      userId: user.id,
      displayName: user.displayName,
      gameId: gameId || "arena-duel",
      gameTitle: gameTitle || "Trò chơi tri thức",
      difficulty,
      score: Number(score),
      correctCount: safeCorrect,
      totalCount: safeTotal,
      xpEarned,
      playedAt: new Date().toISOString(),
    };

    recentGames = [record, ...recentGames].slice(0, 25);
    user.xp += xpEarned;
    user.bricks += bricksEarned;
    user.studyLevel = recalculateLevel(user.xp);
    user.studyMinutesToday += 5;
    if (user.weeklyMinutes.length > 0) {
      user.weeklyMinutes[user.weeklyMinutes.length - 1] += 5;
    }

    if (recentGames.filter((g) => g.userId === user.id).length >= 3) {
      ensureBadge(
        user,
        "badge_gamer",
        "Chiến Binh Đấu Trường",
        "Hoàn thành nhiều thử thách trò chơi giáo dục trên EDUVERSE AI"
      );
    }

    res.json({ user, xpEarned, bricksEarned, game: record });
  });

  // Multi-question SGK exam completion
  app.post("/api/tests/complete", (req, res) => {
    const user = getRequestUser(req);
    const {
      subjectId = "toan",
      testTitle = "Đề kiểm tra tổng hợp SGK",
      correctCount = 0,
      totalCount = 10,
    } = req.body as {
      subjectId?: string;
      testTitle?: string;
      correctCount?: number;
      totalCount?: number;
    };

    const safeTotal = Math.max(1, Number(totalCount));
    const safeCorrect = Math.max(0, Math.min(safeTotal, Number(correctCount)));
    const ratio = safeCorrect / safeTotal;
    const xpEarned = safeCorrect * 15 + (ratio >= 0.8 ? 80 : ratio >= 0.5 ? 40 : 15);
    const bricksEarned = safeTotal >= 20 && ratio >= 0.7 ? 4 : ratio >= 0.5 ? 2 : 1;

    const record: GameRecord = {
      id: `test_${Date.now()}`,
      userId: user.id,
      displayName: user.displayName,
      gameId: "sgk-exam",
      gameTitle: testTitle,
      difficulty: safeTotal >= 20 ? "hard" : "medium",
      score: Math.round(ratio * 100),
      correctCount: safeCorrect,
      totalCount: safeTotal,
      xpEarned,
      playedAt: new Date().toISOString(),
    };

    recentGames = [record, ...recentGames].slice(0, 25);
    user.xp += xpEarned;
    user.bricks += bricksEarned;
    user.studyLevel = recalculateLevel(user.xp);
    user.studyMinutesToday += Math.max(5, Math.round(safeTotal * 0.8));
    if (user.weeklyMinutes.length > 0) {
      user.weeklyMinutes[user.weeklyMinutes.length - 1] += Math.max(5, Math.round(safeTotal * 0.8));
    }
    if (subjectId && subjectId !== "all") {
      updateSubjectStat(user, subjectId, safeCorrect, safeTotal, xpEarned);
    }

    res.json({ user, xpEarned, bricksEarned, record });
  });

  // Knowledge city unlock
  app.post("/api/city/unlock", (req, res) => {
    const user = getRequestUser(req);
    const { buildingId } = req.body as { buildingId?: string };
    const building = user.cityBuildings.find((b) => b.id === buildingId);
    if (!building) {
      res.status(404).json({ error: "Không tìm thấy công trình." });
      return;
    }
    if (building.unlocked) {
      res.json({ user, message: `Công trình ${building.name} đã được mở khóa.` });
      return;
    }
    if (user.bricks < building.costBricks) {
      res.status(400).json({
        error: `Cần ${building.costBricks} Gạch Tri Thức để xây ${building.name} (hiện có ${user.bricks} gạch).`,
      });
      return;
    }

    user.bricks -= building.costBricks;
    building.unlocked = true;
    user.xp += 50;
    user.studyLevel = recalculateLevel(user.xp);

    res.json({
      user,
      message: `Đã xây dựng thành công "${building.name}" (+50 XP)!`,
    });
  });

  // AI Tutor endpoint
  app.post("/api/ai/tutor", async (req, res) => {
    try {
      const user = getRequestUser(req);
      const {
        question = "",
        level = user.level,
        subject = "Toán học",
        mode = "hint",
        history = [],
        imageBase64,
        imageMimeType,
      } = req.body as {
        question?: string;
        level?: string;
        subject?: string;
        mode?: string;
        history?: Array<{ role: string; text: string }>;
        imageBase64?: string;
        imageMimeType?: string;
      };

      const levelLabels: Record<string, string> = {
        mam_non: "Mầm non (3–5 tuổi)",
        tieu_hoc: "Tiểu học (Lớp 1–5)",
        thcs: "THCS (Lớp 6–9)",
        thpt: "THPT (Lớp 10–12)",
        gdtx: "Giáo dục thường xuyên",
      };

      const modeInstructions: Record<string, string> = {
        hint: "Chỉ đưa ra gợi ý tư duy và câu hỏi dẫn dắt để học sinh tự suy nghĩ, KHÔNG giải trọn vẹn đáp án ngay.",
        step_by_step: "Hướng dẫn giải bài tập từng bước rõ ràng, dễ hiểu, có kiểm tra lại kết quả.",
        explain: "Giải thích bản chất kiến thức kèm 1 ví dụ thực tế gần gũi với học sinh Việt Nam.",
        english: "Sửa lỗi ngữ pháp/từ vựng Tiếng Anh thân thiện, giải thích bằng tiếng Việt và gợi ý câu mẫu tự nhiên.",
        creative_feedback: "Nhận xét bức vẽ và ý tưởng sáng tạo của học sinh với lời khen chân thành, tích cực và 1 gợi ý mở rộng.",
      };

      const systemInstruction = [
        `Bạn là Cú Trí Tuệ — AI Gia sư thân thiện, kiên nhẫn của nền tảng EDUVERSE AI.`,
        `Học sinh hiện tại: ${user.displayName} (${user.gradeLabel}, cấp ${levelLabels[level] || level}).`,
        `Môn học đang hỏi: ${subject}.`,
        `Phương pháp sư phạm: ${modeInstructions[mode] || modeInstructions.hint}`,
        `Luôn trả lời bằng tiếng Việt trong sáng, an toàn lứa tuổi, súc tích (khoảng 3–6 câu hoặc gạch đầu dòng ngắn gọn).`,
      ].join("\n");

      const ai = getAiClient();
      const contents: Array<Record<string, unknown>> = [];

      for (const item of history.slice(-4)) {
        if (item.text) {
          contents.push({
            role: item.role === "model" ? "model" : "user",
            parts: [{ text: item.text }],
          });
        }
      }

      const userParts: Array<Record<string, unknown>> = [];
      if (imageBase64) {
        const base64Data = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
        userParts.push({
          inlineData: {
            mimeType: imageMimeType || "image/png",
            data: base64Data,
          },
        });
      }
      userParts.push({
        text: question || "Hãy hướng dẫn em hiểu bài này nhé.",
      });

      contents.push({ role: "user", parts: userParts });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: contents as never,
        config: {
          systemInstruction,
        },
      });

      res.json({
        reply: response.text || "Cú Trí Tuệ chưa đọc rõ câu hỏi, em hãy thử diễn đạt lại chi tiết hơn nhé!",
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Không thể kết nối AI Gia sư.";
      res.status(500).json({ error: msg });
    }
  });

  // AI Generate Practice endpoint
  app.post("/api/ai/generate-practice", async (req, res) => {
    try {
      const user = getRequestUser(req);
      const {
        topic = "Phân số",
        subjectLabel = "Toán học",
        level = user.level,
        difficulty = "medium",
        count = 4,
      } = req.body as {
        topic?: string;
        subjectLabel?: string;
        level?: string;
        difficulty?: string;
        count?: number;
      };

      const ai = getAiClient();
      const prompt = `Tạo ${Math.min(6, Math.max(2, Number(count)))} câu hỏi trắc nghiệm khách quan (4 đáp án A/B/C/D) bằng tiếng Việt cho học sinh cấp "${level}" (${user.gradeLabel}), môn "${subjectLabel}", chủ đề "${topic}", độ khó "${difficulty}". Đảm bảo chính xác khoa học và có giải thích + gợi ý sư phạm.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ["prompt", "options", "correctIndex", "explanation", "hint"],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || "[]").trim());
      res.json({ questions: Array.isArray(parsed) ? parsed : [] });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Không thể tạo bộ câu hỏi luyện tập.";
      res.status(500).json({ error: msg });
    }
  });

  // AI Generate Study Pack (1 interactive lesson + 6 quizzes for chosen Grade & Subject)
  app.post("/api/ai/generate-study-pack", async (req, res) => {
    try {
      const {
        gradeNumber,
        gradeLabel = "Lớp 6",
        level = "thcs",
        subjectId = "toan",
        subjectLabel = "Toán học",
      } = req.body as {
        gradeNumber?: number;
        gradeLabel?: string;
        level?: EducationLevel;
        subjectId?: SubjectId;
        subjectLabel?: string;
      };

      const validLevel: EducationLevel = ["mam_non", "tieu_hoc", "thcs", "thpt", "gdtx"].includes(level)
        ? level
        : "thcs";

      const simBySubject: Record<string, SimulationType> = {
        toan: "fractions",
        khtn: "solar",
        hoa_hoc: "ph_lab",
        vat_ly: "circuit",
        sinh_hoc: "water_cycle",
        dia_ly: "water_cycle",
        tieng_anh: "grammar",
        ngu_van: "grammar",
        tin_hoc: "circuit",
      };

      const ai = getAiClient();
      const prompt = [
        `Hãy biên soạn 1 bài học tương tác chuẩn chương trình Việt Nam cho ${gradeLabel} (cấp ${validLevel}), môn ${subjectLabel}.`,
        `Bao gồm: tiêu đề hấp dẫn, tóm tắt 1-2 câu, 3 kiến thức trọng tâm, 1 ví dụ thực tế gần gũi, và ĐÚNG 6 câu hỏi trắc nghiệm 4 lựa chọn (2 câu easy, 2 câu medium, 2 câu hard) có giải thích và gợi ý sư phạm.`,
        `Mọi câu hỏi phải gắn nhãn đầu câu dạng "${gradeLabel}:" và kiểm tra đúng kiến thức ${subjectLabel} ${gradeLabel}.`,
      ].join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              keyConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
              realWorldExample: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    difficulty: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    hint: { type: Type.STRING },
                  },
                  required: ["difficulty", "prompt", "options", "correctIndex", "explanation", "hint"],
                },
              },
            },
            required: ["title", "summary", "keyConcepts", "realWorldExample", "questions"],
          },
        },
      });

      const raw = JSON.parse((response.text || "{}").trim()) as {
        title?: string;
        summary?: string;
        keyConcepts?: string[];
        realWorldExample?: string;
        questions?: Array<{
          difficulty?: string;
          prompt?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
          hint?: string;
        }>;
      };

      const stamp = Date.now();
      const builtQuestions: Question[] = (raw.questions || []).slice(0, 6).map((q, idx) => {
        const diff = q.difficulty === "easy" || q.difficulty === "hard" ? q.difficulty : "medium";
        const opts = Array.isArray(q.options) && q.options.length >= 2 ? q.options.slice(0, 4) : ["A", "B", "C", "D"];
        const safeCorrect =
          typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex < opts.length
            ? q.correctIndex
            : 0;
        return {
          id: `q_ai_${stamp}_${idx}`,
          subjectId,
          level: validLevel,
          gradeNumber: typeof gradeNumber === "number" && gradeNumber > 0 ? gradeNumber : undefined,
          difficulty: diff,
          prompt: q.prompt || `${gradeLabel} (${subjectLabel}): Câu hỏi ôn tập số ${idx + 1}`,
          options: opts,
          correctIndex: safeCorrect,
          explanation: q.explanation || "Kiến thức trọng tâm trong bài học.",
          hint: q.hint || "Hãy đọc kỹ dữ kiện trong đề bài.",
        };
      });

      const lesson: Lesson = {
        id: `lesson_ai_${stamp}`,
        title: raw.title || `${subjectLabel} · ${gradeLabel}: Bài học tương tác`,
        subjectId,
        level: validLevel,
        gradeNumber: typeof gradeNumber === "number" && gradeNumber > 0 ? gradeNumber : undefined,
        gradeLabel,
        durationMinutes: 12,
        summary: raw.summary || `Bài học trọng tâm môn ${subjectLabel} dành cho học sinh ${gradeLabel}.`,
        keyConcepts:
          Array.isArray(raw.keyConcepts) && raw.keyConcepts.length > 0
            ? raw.keyConcepts
            : [`Nắm vững kiến thức cơ bản môn ${subjectLabel} ${gradeLabel}.`],
        realWorldExample:
          raw.realWorldExample || `Áp dụng kiến thức ${subjectLabel} ${gradeLabel} vào giải quyết tình huống thực tế.`,
        videoScriptTitle: `Tóm tắt nhanh: ${subjectLabel} ${gradeLabel}`,
        videoScenes: [
          {
            time: "00:00",
            caption: `Khởi động kiến thức ${subjectLabel} ${gradeLabel}`,
            visualCue: "Sơ đồ trực quan từng bước",
          },
        ],
        simulationType: simBySubject[subjectId] || "fractions",
        practiceQuestions: builtQuestions.slice(0, 2),
        finalQuiz: builtQuestions.slice(2, 6).length > 0 ? builtQuestions.slice(2, 6) : builtQuestions.slice(0, 2),
        xpReward: 55,
      };

      dynamicLessons.unshift(lesson);
      dynamicQuestions.unshift(...builtQuestions);

      res.json({
        lesson,
        questions: builtQuestions,
        allLessons: getAllLessons(),
        allQuestions: getAllQuestions(),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Không thể tạo bài học & bộ câu đố.";
      res.status(500).json({ error: msg });
    }
  });

  // AI Analyze Learning endpoint
  app.post("/api/ai/analyze-learning", async (req, res) => {
    try {
      const user = getRequestUser(req);
      const ai = getAiClient();
      const profileSnapshot = {
        displayName: user.displayName,
        gradeLabel: user.gradeLabel,
        xp: user.xp,
        studyLevel: user.studyLevel,
        streakDays: user.streakDays,
        completedLessonIds: user.completedLessonIds,
        subjectStats: user.subjectStats,
        recentGames: recentGames.filter((g) => g.userId === user.id).slice(0, 5),
      };

      const prompt = `Phân tích hồ sơ học tập thực tế sau của học sinh ${user.displayName} (${user.gradeLabel}) bằng tiếng Việt thân thiện, khích lệ và thực tế:\n${JSON.stringify(profileSnapshot)}`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              focusAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["strengths", "focusAreas", "nextSteps"],
          },
        },
      });

      const analysis = JSON.parse((response.text || "{}").trim());
      res.json({ analysis });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Không thể phân tích hồ sơ học tập.";
      res.status(500).json({ error: msg });
    }
  });

  // Safety report endpoint
  app.post("/api/safety/report", (req, res) => {
    const { category = "Khác", detail = "" } = req.body as {
      category?: string;
      detail?: string;
    };
    if (!detail.trim()) {
      res.status(400).json({ error: "Vui lòng nhập mô tả chi tiết." });
      return;
    }
    const report = {
      id: `rep_${Date.now()}`,
      category,
      detail: detail.trim(),
      createdAt: new Date().toISOString(),
    };
    safetyReports.push(report);
    res.json({ ok: true, id: report.id });
  });

  // Serve src/assets in production as well as dev
  const distDir = path.resolve(__dirname, "dist");
  const isProd = process.env.NODE_ENV === "production" && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EDUVERSE AI (Lớp 6A) server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
