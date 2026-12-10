import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Gamepad2,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  GAME_FORMAT_GROUPS,
  GAME_IMAGES,
  GAMES,
  SCENE_IMAGES,
  SUBJECTS,
  formatGradeTitle,
  getSubjectLabel,
  getUserGradeChoice,
  matchesGradeChoice,
} from '../constants/catalog.ts';
import type { EducationLevel, GameDefinition, GameRecord, GradeChoice, Lesson, Question, UserProfile } from '../types.ts';
import { apiFetch } from '../utils/api.ts';
import { generateGradeBonusQuestions } from '../utils/questionPool.ts';
import { soundFx } from '../utils/sound.ts';
import { BoardPuzzleGames } from './games/BoardPuzzleGames.tsx';
import { PuzzleWordOrderGames } from './games/PuzzleWordOrderGames.tsx';
import { QuizActionGames, type GameFinishPayload } from './games/QuizActionGames.tsx';
import { SandboxCreativeGames } from './games/SandboxCreativeGames.tsx';

interface GamesViewProps {
  user: UserProfile;
  lessons: Lesson[];
  questions: Question[];
  recentGames: GameRecord[];
  initialGradeFilter?: GradeChoice;
  initialSubjectFilter?: string;
  initialLessonFilter?: string;
  onUserUpdated: (user: UserProfile) => void;
  onCurriculumUpdated: (lessons: Lesson[], questions: Question[]) => void;
  onRefreshRecentGames: () => void;
}

const QUIZ_ACTION_IDS = [
  'arena-duel',
  'obstacle-run',
  'millionaire',
  'knowledge-race',
  'save-planet',
  'treasure-hunt',
  'challenge-60s',
];

const BOARD_PUZZLE_IDS = ['smart-match', 'secret-crossword', 'lucky-wheel', 'learning-bingo'];
const WORD_ORDER_IDS = ['fill-blanks', 'sequence-order'];

function GameThumbImage({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={`${className} bg-gradient-to-br from-teal-700 to-sky-700 flex items-center justify-center`}>
        <Gamepad2 className="w-10 h-10 text-amber-300" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function GamesView({
  user,
  lessons,
  questions,
  initialSubjectFilter = 'all',
  initialLessonFilter = 'all',
  onUserUpdated,
  onCurriculumUpdated,
  onRefreshRecentGames,
}: GamesViewProps) {
  const activeGrade = getUserGradeChoice(user);
  const gradeTitle = formatGradeTitle(activeGrade);

  const [selectedGame, setSelectedGame] = useState<GameDefinition | null>(null);
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'RESULT'>('MENU');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubjectFilter);
  const [lessonFilter, setLessonFilter] = useState<string>(initialLessonFilter);
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [showBankPanel, setShowBankPanel] = useState<boolean>(false);
  const [bankPreviewSubject, setBankPreviewSubject] = useState<string>(
    initialSubjectFilter === 'all' ? 'toan' : initialSubjectFilter
  );
  const [generatingPack, setGeneratingPack] = useState(false);
  const [muted, setMuted] = useState(soundFx.muted);
  const [bannerError, setBannerError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [runSeed, setRunSeed] = useState(0);
  const [resultData, setResultData] = useState<(GameFinishPayload & { xpEarned: number; bricksEarned: number }) | null>(
    null
  );

  useEffect(() => {
    setSubjectFilter(initialSubjectFilter);
    if (initialSubjectFilter !== 'all') {
      setBankPreviewSubject(initialSubjectFilter);
    }
  }, [initialSubjectFilter]);

  useEffect(() => {
    setLessonFilter(initialLessonFilter);
  }, [initialLessonFilter]);

  const gradeLessons = useMemo(() => {
    return lessons.filter((l) => matchesGradeChoice(l, activeGrade));
  }, [lessons, activeGrade]);

  const availableLessonsForSubject = useMemo(() => {
    if (subjectFilter === 'all') return gradeLessons;
    return gradeLessons.filter((l) => l.subjectId === subjectFilter);
  }, [gradeLessons, subjectFilter]);

  const activeLessonObj = useMemo(() => {
    if (lessonFilter === 'all') return null;
    return gradeLessons.find((l) => l.id === lessonFilter) || null;
  }, [gradeLessons, lessonFilter]);

  const gradePool = useMemo(() => {
    return questions.filter((q) => matchesGradeChoice(q, activeGrade));
  }, [questions, activeGrade]);

  const { exactMatches, prioritizedQuestions } = useMemo(() => {
    if (activeLessonObj) {
      const byLessonId = gradePool.filter((q) => q.lessonId === activeLessonObj.id);
      const fromLessonEmbedded = [...activeLessonObj.practiceQuestions, ...activeLessonObj.finalQuiz];
      const mergedMap = new Map<string, Question>();
      for (const q of [...byLessonId, ...fromLessonEmbedded]) {
        mergedMap.set(q.id, q);
      }
      const lessonQuestions = Array.from(mergedMap.values());
      if (lessonQuestions.length > 0) {
        return { exactMatches: lessonQuestions, prioritizedQuestions: lessonQuestions };
      }
    }

    const matchesSubject = (q: Question) => subjectFilter === 'all' || q.subjectId === subjectFilter;
    const exact = gradePool.filter(matchesSubject);
    const bonusGenerated = generateGradeBonusQuestions(activeGrade, subjectFilter, runSeed);
    const combinedExact = [...bonusGenerated, ...exact];

    if (combinedExact.length >= 6 || exact.length >= gradePool.length) {
      return { exactMatches: combinedExact, prioritizedQuestions: combinedExact };
    }

    const otherSubjectsSameGrade = gradePool.filter((q) => !matchesSubject(q));
    return {
      exactMatches: combinedExact,
      prioritizedQuestions: [...combinedExact, ...otherSubjectsSameGrade],
    };
  }, [gradePool, activeGrade, subjectFilter, activeLessonObj, runSeed]);

  // Subject-specific Question Bank summary
  const subjectBankStats = useMemo(() => {
    return SUBJECTS.map((sub) => {
      const subQuestions = gradePool.filter((q) => q.subjectId === sub.id);
      const dynamicBonus = generateGradeBonusQuestions(activeGrade, sub.id, 1);
      const combined = [...subQuestions, ...dynamicBonus];
      return {
        ...sub,
        count: combined.length,
        samples: combined.slice(0, 3),
      };
    });
  }, [gradePool, activeGrade]);

  const activeBankSubject =
    subjectBankStats.find((s) => s.id === bankPreviewSubject) || subjectBankStats[0];

  const exactMatchCount = exactMatches.length;
  const matchingLessonsCount = availableLessonsForSubject.length;

  function handleSubjectChange(nextSubject: string) {
    soundFx.click();
    setSubjectFilter(nextSubject);
    if (nextSubject !== 'all' && activeLessonObj && activeLessonObj.subjectId !== nextSubject) {
      setLessonFilter('all');
    }
  }

  function handleLessonChange(nextLessonId: string) {
    soundFx.click();
    setLessonFilter(nextLessonId);
    if (nextLessonId !== 'all') {
      const found = gradeLessons.find((l) => l.id === nextLessonId);
      if (found && subjectFilter !== found.subjectId) {
        setSubjectFilter(found.subjectId);
      }
    }
  }

  async function generateStudyPackForGames(targetSubject?: string) {
    const subChoice = targetSubject || subjectFilter;
    const resolvedSubject = subChoice === 'all' ? 'toan' : subChoice;
    const resolvedLevel: EducationLevel =
      activeGrade === 'mam_non'
        ? 'mam_non'
        : activeGrade === 'gdtx'
          ? 'gdtx'
          : typeof activeGrade === 'number'
            ? activeGrade <= 5
              ? 'tieu_hoc'
              : activeGrade <= 9
                ? 'thcs'
                : 'thpt'
            : user.level;

    soundFx.click();
    setGeneratingPack(true);
    try {
      const res = await apiFetch<{
        allLessons: Lesson[];
        allQuestions: Question[];
      }>('/api/ai/generate-study-pack', {
        method: 'POST',
        body: JSON.stringify({
          gradeNumber: typeof activeGrade === 'number' ? activeGrade : user.gradeNumber,
          gradeLabel: gradeTitle,
          level: resolvedLevel,
          subjectId: resolvedSubject,
          subjectLabel: getSubjectLabel(resolvedSubject),
        }),
      });
      soundFx.correct();
      onCurriculumUpdated(res.allLessons, res.allQuestions);
    } finally {
      setGeneratingPack(false);
    }
  }

  const filteredGames = useMemo(() => {
    const activeGroup = GAME_FORMAT_GROUPS.find((g) => g.id === formatFilter);
    if (!activeGroup || activeGroup.id === 'all') return GAMES;
    return GAMES.filter((g) => activeGroup.gameIds.includes(g.id));
  }, [formatFilter]);

  function toggleMute() {
    soundFx.muted = !soundFx.muted;
    setMuted(soundFx.muted);
    if (!soundFx.muted) soundFx.click();
  }

  function openGame(game: GameDefinition) {
    soundFx.click();
    setSelectedGame(game);
    setGameState('MENU');
    setResultData(null);
  }

  async function handleFinish(payload: GameFinishPayload) {
    if (!selectedGame) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ user: UserProfile; xpEarned: number; bricksEarned: number }>(
        '/api/games/complete',
        {
          method: 'POST',
          body: JSON.stringify({
            gameId: selectedGame.id,
            gameTitle: selectedGame.title,
            difficulty,
            score: payload.score,
            correctCount: payload.correctCount,
            totalCount: payload.totalCount,
          }),
        }
      );
      onUserUpdated(res.user);
      onRefreshRecentGames();
      setResultData({ ...payload, xpEarned: res.xpEarned, bricksEarned: res.bricksEarned });
      setGameState('RESULT');
    } catch {
      setResultData({
        ...payload,
        xpEarned: payload.correctCount * 10 + 50,
        bricksEarned: 1,
      });
      setGameState('RESULT');
    } finally {
      setSaving(false);
    }
  }

  if (selectedGame) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              soundFx.click();
              setSelectedGame(null);
              setGameState('MENU');
            }}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại Thế giới Trò chơi
          </button>

          <button
            type="button"
            onClick={toggleMute}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-teal-700" />}
            {muted ? 'Đang tắt âm thanh' : 'Âm thanh đang bật'}
          </button>
        </div>

        {gameState === 'MENU' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
          >
            <div className="relative h-48 sm:h-60 bg-slate-900">
              <GameThumbImage
                src={GAME_IMAGES[selectedGame.id] || SCENE_IMAGES.gameArena}
                alt={selectedGame.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-transparent flex flex-col justify-end p-6 sm:p-8">
                <div className="text-xs text-teal-200 font-medium">
                  Thể loại: {selectedGame.category} · {selectedGame.xpNote}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">{selectedGame.title}</h2>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{selectedGame.description}</p>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-xs font-bold text-slate-800">Hướng dẫn chơi</div>
                <p className="text-sm text-slate-600 leading-relaxed">{selectedGame.howToPlay}</p>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-600 font-mono tabular-nums">
                    <span className="font-bold text-teal-800">
                      Phạm vi {gradeTitle}
                      {activeLessonObj ? ` · ${activeLessonObj.title}` : ''}
                    </span>{' '}
                    · {exactMatchCount} câu đố sẵn sàng (tự xáo trộn không lặp)
                  </div>
                  {exactMatchCount < 6 && !activeLessonObj && (
                    <button
                      type="button"
                      disabled={generatingPack}
                      onClick={() => generateStudyPackForGames()}
                      className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-teal-600 text-teal-800 hover:bg-teal-50 text-xs font-semibold whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {generatingPack ? 'Đang tạo...' : `Tạo thêm câu ${gradeTitle}`}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Môn học ({gradeTitle})
                    </label>
                    <select
                      aria-label="Chọn môn học cho câu đố"
                      value={subjectFilter}
                      onChange={(e) => handleSubjectChange(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium bg-white"
                    >
                      <option value="all">Tất cả 13 môn học ({gradeTitle})</option>
                      {SUBJECTS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Phạm vi bài học SGK
                    </label>
                    <select
                      aria-label="Chọn phạm vi bài học SGK cho trò chơi"
                      value={lessonFilter}
                      onChange={(e) => handleLessonChange(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium bg-white"
                    >
                      <option value="all">
                        {subjectFilter === 'all'
                          ? `Tất cả bài học SGK (${gradeTitle})`
                          : `Tất cả bài học môn ${getSubjectLabel(subjectFilter)} (${availableLessonsForSubject.length} bài)`}
                      </option>
                      {subjectFilter === 'all'
                        ? SUBJECTS.map((sub) => {
                            const subLessons = gradeLessons.filter((l) => l.subjectId === sub.id);
                            if (subLessons.length === 0) return null;
                            return (
                              <optgroup key={sub.id} label={sub.label}>
                                {subLessons.map((l) => (
                                  <option key={l.id} value={l.id}>
                                    {l.title}
                                  </option>
                                ))}
                              </optgroup>
                            );
                          })
                        : availableLessonsForSubject.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.title}
                            </option>
                          ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">Chọn cấp độ thử thách</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'easy' as const, label: 'Dễ (Khởi động)', desc: 'Số lượt vừa phải, nhiều gợi ý hơn' },
                    { id: 'medium' as const, label: 'Trung bình (Tiêu chuẩn)', desc: 'Cân bằng tốc độ và kiến thức' },
                    { id: 'hard' as const, label: 'Khó (Thử thách cao)', desc: 'Nhiều lượt hơn, ít gợi ý, điểm cao' },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setDifficulty(lvl.id);
                      }}
                      className={`min-h-[48px] px-4 py-2.5 rounded-xl text-left border transition-colors ${
                        difficulty === lvl.id
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400'
                      }`}
                    >
                      <div className="text-xs font-bold">{lvl.label}</div>
                      <div className={`text-[11px] mt-0.5 ${difficulty === lvl.id ? 'text-teal-100' : 'text-slate-500'}`}>
                        {lvl.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setRunSeed((s) => s + 1);
                    setGameState('PLAYING');
                  }}
                  className="min-h-[48px] px-7 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors shadow-xs"
                >
                  Bắt đầu chơi ngay
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}

        {gameState === 'PLAYING' && (
          <div key={runSeed} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900">{selectedGame.title}</h2>
              {saving && <span className="text-xs text-slate-500">Đang lưu điểm...</span>}
            </div>

            {QUIZ_ACTION_IDS.includes(selectedGame.id) && (
              <QuizActionGames
                gameId={selectedGame.id}
                difficulty={difficulty}
                questions={prioritizedQuestions}
                onFinish={handleFinish}
              />
            )}

            {BOARD_PUZZLE_IDS.includes(selectedGame.id) && (
              <BoardPuzzleGames
                gameId={selectedGame.id}
                difficulty={difficulty}
                questions={prioritizedQuestions}
                onFinish={handleFinish}
              />
            )}

            {WORD_ORDER_IDS.includes(selectedGame.id) && (
              <PuzzleWordOrderGames
                gameId={selectedGame.id}
                grade={activeGrade}
                subjectFilter={subjectFilter}
                activeLesson={activeLessonObj}
                difficulty={difficulty}
                questions={prioritizedQuestions}
                onFinish={handleFinish}
              />
            )}

            {!QUIZ_ACTION_IDS.includes(selectedGame.id) &&
              !BOARD_PUZZLE_IDS.includes(selectedGame.id) &&
              !WORD_ORDER_IDS.includes(selectedGame.id) && (
                <SandboxCreativeGames
                  gameId={selectedGame.id}
                  user={user}
                  questions={prioritizedQuestions}
                  onUserUpdated={onUserUpdated}
                  onFinish={handleFinish}
                />
              )}
          </div>
        )}

        {gameState === 'RESULT' && resultData && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden text-center shadow-sm"
          >
            <div className="relative h-40 sm:h-48 bg-slate-900">
              <GameThumbImage
                src={GAME_IMAGES[selectedGame.id] || SCENE_IMAGES.gameArena}
                alt={`Kết quả ${selectedGame.title}`}
                className="w-full h-full object-cover opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent flex items-end justify-center p-5 gap-4">
                <motion.img
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1, y: [0, -6, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  src={SCENE_IMAGES.owlMascot}
                  alt="Cú Trí Tuệ chúc mừng"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border-2 border-amber-400 shadow-md"
                />
                <motion.div
                  initial={{ rotate: -15, scale: 0.7 }}
                  animate={{ rotate: [0, -6, 6, 0], scale: 1 }}
                  transition={{ duration: 0.6 }}
                >
                  <Trophy className="w-14 h-14 text-amber-400 drop-shadow" />
                </motion.div>
              </div>
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  Hoàn thành {selectedGame.title}!
                </h2>
                <p className="text-sm text-slate-600">{resultData.summaryText}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-lg mx-auto">
                <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                    {resultData.score}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Điểm trò chơi</div>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-teal-50 border border-teal-200">
                  <div className="font-mono text-xl sm:text-2xl font-bold text-teal-800 tabular-nums">
                    +{resultData.xpEarned}
                  </div>
                  <div className="text-xs text-teal-700 mt-1">XP thưởng</div>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="font-mono text-xl sm:text-2xl font-bold text-amber-700 tabular-nums">
                    +{resultData.bricksEarned}
                  </div>
                  <div className="text-xs text-amber-800 mt-1">Gạch Tri Thức</div>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setRunSeed((s) => s + 1);
                    setGameState('PLAYING');
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
                >
                  <RotateCcw className="w-4 h-4" />
                  Chơi lại
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setSelectedGame(null);
                    setGameState('MENU');
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
                >
                  Chọn trò chơi khác
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs">
        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-teal-700">
              {gradeTitle} · 6 dạng trò chơi tương tác · 3 cấp độ Dễ – Trung bình – Khó
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              17 Trò chơi Tri thức · {gradeTitle}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Bao gồm Trắc nghiệm nhiều đáp án, Điền từ còn thiếu, Nối câu hỏi – đáp án, Giải đố kiến thức, Sắp xếp thứ tự và Thử thách tốc độ.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openGame(GAMES[0])}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold"
            >
              Chơi ngay Đấu trường
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setShowBankPanel((prev) => !prev);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-teal-600 text-teal-800 hover:bg-teal-50 text-xs sm:text-sm font-semibold"
            >
              <BookOpen className="w-4 h-4" />
              Ngân hàng câu hỏi ({gradeTitle})
              {showBankPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-teal-700" />}
              {muted ? 'Tắt tiếng' : 'Bật tiếng'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-100">
          {bannerError ? (
            <div className="w-full h-44 lg:h-full flex items-center justify-center bg-teal-50">
              <Gamepad2 className="w-12 h-12 text-teal-700" />
            </div>
          ) : (
            <img
              src="/src/assets/images/game_arena_banner_1796445419198.jpg"
              alt="Bản đồ Thế giới trò chơi EDUVERSE AI"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-44 lg:h-full object-cover"
            />
          )}
        </div>
      </div>

      {/* Collapsible Subject Question Bank Panel */}
      <AnimatePresence>
        {showBankPanel && (
          <motion.section
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="bg-white border border-teal-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Ngân hàng câu hỏi theo từng môn học · {gradeTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Chọn một môn học bên dưới để xem câu hỏi mẫu và bấm Luyện ngay môn này trong mọi trò chơi.
                </p>
              </div>
              <button
                type="button"
                disabled={generatingPack}
                onClick={() => generateStudyPackForGames(bankPreviewSubject)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generatingPack ? 'Đang sinh thêm câu hỏi...' : `Bổ sung câu hỏi ${getSubjectLabel(bankPreviewSubject)}`}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {subjectBankStats.map((sub) => {
                const isSelected = bankPreviewSubject === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setBankPreviewSubject(sub.id);
                    }}
                    className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition-colors ${
                      isSelected
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-teal-400'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">{sub.label}</div>
                    <div className={`text-[11px] font-mono tabular-nums mt-0.5 ${isSelected ? 'text-teal-100' : 'text-slate-500'}`}>
                      {sub.count} câu đố
                    </div>
                  </button>
                );
              })}
            </div>

            {activeBankSubject && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900">
                    Câu hỏi tiêu biểu môn {activeBankSubject.label} ({gradeTitle})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setSubjectFilter(activeBankSubject.id);
                      setShowBankPanel(false);
                    }}
                    className="min-h-[40px] px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    Áp dụng môn {activeBankSubject.label} cho trò chơi
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {activeBankSubject.samples.map((q) => (
                    <div key={q.id} className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                      <div className="text-[11px] font-mono text-teal-700">
                        Độ khó: {q.difficulty === 'hard' ? 'Khó' : q.difficulty === 'medium' ? 'Trung bình' : 'Dễ'}
                      </div>
                      <div className="text-xs font-semibold text-slate-900 line-clamp-2">{q.prompt}</div>
                      <div className="text-[11px] text-emerald-700 font-medium">
                        Đáp án: {q.options[q.correctIndex]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Filter & Format Selection Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <span className="text-xs font-bold text-teal-800">
              Phạm vi chơi ({gradeTitle}):
            </span>

            <select
              aria-label="Chọn môn để chơi"
              value={subjectFilter}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold bg-slate-50"
            >
              <option value="all">Tất cả 13 môn ({gradeTitle})</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Chọn phạm vi bài học SGK"
              value={lessonFilter}
              onChange={(e) => handleLessonChange(e.target.value)}
              className="min-h-[44px] max-w-full sm:max-w-xs px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold bg-slate-50"
            >
              <option value="all">
                {subjectFilter === 'all'
                  ? `Tất cả bài học SGK (${gradeTitle})`
                  : `Tất cả ${availableLessonsForSubject.length} bài SGK môn ${getSubjectLabel(subjectFilter)}`}
              </option>
              {subjectFilter === 'all'
                ? SUBJECTS.map((sub) => {
                    const subLessons = gradeLessons.filter((l) => l.subjectId === sub.id);
                    if (subLessons.length === 0) return null;
                    return (
                      <optgroup key={sub.id} label={sub.label}>
                        {subLessons.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })
                : availableLessonsForSubject.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
            </select>

            {lessonFilter !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setLessonFilter('all');
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Mở rộng cả môn
              </button>
            )}

            {exactMatchCount < 6 && !activeLessonObj && (
              <button
                type="button"
                disabled={generatingPack}
                onClick={() => generateStudyPackForGames()}
                className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generatingPack ? 'Đang tạo...' : `Tạo thêm câu ${gradeTitle}`}
              </button>
            )}
          </div>

          <div className="text-xs text-slate-500 font-mono tabular-nums">
            {activeLessonObj ? `${activeLessonObj.title} · ` : ''}
            {exactMatchCount} câu đố {gradeTitle} · {matchingLessonsCount} bài học SGK
          </div>
        </div>

        {/* 6 Requested Educational Game Format Filter Buttons */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {GAME_FORMAT_GROUPS.map((grp) => {
            const active = formatFilter === grp.id;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => {
                  soundFx.click();
                  setFormatFilter(grp.id);
                }}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-teal-400 hover:bg-white'
                }`}
              >
                {grp.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Game Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredGames.map((game, idx) => {
          const cardImg = GAME_IMAGES[game.id] || SCENE_IMAGES.gameArena;
          return (
            <motion.article
              key={game.id}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-teal-500 hover:shadow-md transition-all"
            >
              <div>
                <div className="relative overflow-hidden bg-slate-100">
                  <GameThumbImage
                    src={cardImg}
                    alt={game.title}
                    className="w-full h-40 object-cover border-b border-slate-100"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-xs text-slate-500 font-mono">
                    {String(idx + 1).padStart(2, '0')} · {game.category}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{game.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{game.description}</p>
                </div>
              </div>
              <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-amber-700 font-medium">{game.xpNote.split('·')[0]}</span>
                <button
                  type="button"
                  onClick={() => openGame(game)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Chơi ngay
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
