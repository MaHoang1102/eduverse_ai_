import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Gamepad2, RotateCcw, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GAME_IMAGES, GAMES, SCENE_IMAGES, SUBJECTS, getSubjectLabel } from '../constants/catalog.ts';
import type { EducationLevel, GameDefinition, GameRecord, GradeChoice, Lesson, Question, UserProfile } from '../types.ts';
import { apiFetch } from '../utils/api.ts';
import { soundFx } from '../utils/sound.ts';
import { BoardPuzzleGames } from './games/BoardPuzzleGames.tsx';
import { QuizActionGames, type GameFinishPayload } from './games/QuizActionGames.tsx';
import { SandboxCreativeGames } from './games/SandboxCreativeGames.tsx';

interface GamesViewProps {
  user: UserProfile;
  lessons: Lesson[];
  questions: Question[];
  recentGames: GameRecord[];
  initialGradeFilter?: GradeChoice;
  initialSubjectFilter?: string;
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

export function GamesView({
  user,
  lessons,
  questions,
  recentGames,
  initialGradeFilter = 'all',
  initialSubjectFilter = 'all',
  onUserUpdated,
  onCurriculumUpdated,
  onRefreshRecentGames,
}: GamesViewProps) {
  const [selectedGame, setSelectedGame] = useState<GameDefinition | null>(null);
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'RESULT'>('MENU');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [gradeFilter, setGradeFilter] = useState<GradeChoice>(initialGradeFilter);
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubjectFilter);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [generatingPack, setGeneratingPack] = useState(false);

  useEffect(() => {
    setGradeFilter(initialGradeFilter);
    setSubjectFilter(initialSubjectFilter);
  }, [initialGradeFilter, initialSubjectFilter]);

  const { exactMatches, prioritizedQuestions } = useMemo(() => {
    const matchesGrade = (q: Question) => {
      if (gradeFilter === 'all') return true;
      if (gradeFilter === 'mam_non' || gradeFilter === 'gdtx') return q.level === gradeFilter;
      return q.gradeNumber === gradeFilter;
    };
    const matchesSubject = (q: Question) => subjectFilter === 'all' || q.subjectId === subjectFilter;

    const exact = questions.filter((q) => matchesGrade(q) && matchesSubject(q));
    if (exact.length >= 6) {
      return { exactMatches: exact, prioritizedQuestions: exact };
    }
    const subjectOnly = questions.filter((q) => !exact.includes(q) && matchesSubject(q));
    const gradeOnly = questions.filter((q) => !exact.includes(q) && !subjectOnly.includes(q) && matchesGrade(q));
    const rest = questions.filter((q) => !exact.includes(q) && !subjectOnly.includes(q) && !gradeOnly.includes(q));
    return {
      exactMatches: exact,
      prioritizedQuestions: [...exact, ...subjectOnly, ...gradeOnly, ...rest],
    };
  }, [questions, gradeFilter, subjectFilter]);

  const exactMatchCount = exactMatches.length;
  const matchingLessonsCount = useMemo(() => {
    return lessons.filter((l) => {
      const gOk =
        gradeFilter === 'all'
          ? true
          : gradeFilter === 'mam_non' || gradeFilter === 'gdtx'
            ? l.level === gradeFilter
            : l.gradeNumber === gradeFilter;
      const sOk = subjectFilter === 'all' || l.subjectId === subjectFilter;
      return gOk && sOk;
    }).length;
  }, [lessons, gradeFilter, subjectFilter]);

  async function generateStudyPackForGames() {
    const resolvedSubject = subjectFilter === 'all' ? 'toan' : subjectFilter;
    const resolvedGradeLabel =
      gradeFilter === 'mam_non'
        ? 'Mầm non'
        : gradeFilter === 'gdtx'
          ? 'GDTX'
          : typeof gradeFilter === 'number'
            ? `Lớp ${gradeFilter}`
            : user.gradeLabel;
    const resolvedLevel: EducationLevel =
      gradeFilter === 'mam_non'
        ? 'mam_non'
        : gradeFilter === 'gdtx'
          ? 'gdtx'
          : typeof gradeFilter === 'number'
            ? gradeFilter <= 5
              ? 'tieu_hoc'
              : gradeFilter <= 9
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
          gradeNumber: typeof gradeFilter === 'number' ? gradeFilter : user.gradeNumber,
          gradeLabel: resolvedGradeLabel,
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
  const [muted, setMuted] = useState(soundFx.muted);
  const [bannerError, setBannerError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [runSeed, setRunSeed] = useState(0);
  const [resultData, setResultData] = useState<(GameFinishPayload & { xpEarned: number; bricksEarned: number }) | null>(
    null
  );

  const categories = [
    'all',
    'Đối kháng',
    'Phiêu lưu',
    'Kinh điển',
    'Tốc độ',
    'Khoa học',
    'Giải mã',
    'Ghi nhớ',
    'Ngôn ngữ',
    'Sáng tạo',
  ];

  const filteredGames = useMemo(
    () => (categoryFilter === 'all' ? GAMES : GAMES.filter((g) => g.category === categoryFilter)),
    [categoryFilter]
  );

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
              setSelectedGame(null);
              setGameState('MENU');
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại Thế giới Trò chơi
          </button>

          <button
            type="button"
            onClick={toggleMute}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-teal-700" />}
            {muted ? 'Đang tắt âm thanh' : 'Âm thanh đang bật'}
          </button>
        </div>

        {gameState === 'MENU' && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="relative h-48 sm:h-60 bg-slate-900">
              <img
                src={GAME_IMAGES[selectedGame.id] || SCENE_IMAGES.gameArena}
                alt={selectedGame.title}
                referrerPolicy="no-referrer"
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
                <div className="text-xs font-semibold text-slate-700">Lớp & Môn học của bộ câu đố</div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-teal-800">
                    {exactMatchCount >= 6
                      ? `Đủ ${exactMatchCount} câu đúng lớp & môn đã chọn`
                      : `${exactMatchCount} câu khớp trực tiếp`}
                  </span>
                  {exactMatchCount < 6 && (
                    <button
                      type="button"
                      disabled={generatingPack}
                      onClick={generateStudyPackForGames}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-teal-600 text-teal-800 hover:bg-teal-50 text-[11px] font-semibold whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3" />
                      {generatingPack ? 'Đang tạo...' : 'Tạo thêm 6 câu đúng lớp & môn'}
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={String(gradeFilter)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setGradeFilter(val === 'all' || val === 'mam_non' || val === 'gdtx' ? val : Number(val));
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                >
                  <option value="all">Tất cả khối lớp (Lớp 1 – 12)</option>
                  <option value="mam_non">Mầm non</option>
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
                    <option key={g} value={g}>
                      Lớp {g}
                    </option>
                  ))}
                  <option value="gdtx">Giáo dục thường xuyên</option>
                </select>

                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                >
                  <option value="all">Tất cả 13 môn học</option>
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Chọn cấp độ thử thách</div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'easy' as const, label: 'Dễ (Khởi động)' },
                  { id: 'medium' as const, label: 'Trung bình (Tiêu chuẩn)' },
                  { id: 'hard' as const, label: 'Khó (Thử thách cao)' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setDifficulty(lvl.id);
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      difficulty === lvl.id
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setRunSeed((s) => s + 1);
                  setGameState('PLAYING');
                }}
                className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors"
              >
                Bắt đầu chơi ngay
              </button>
            </div>
            </div>
          </div>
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

            {!QUIZ_ACTION_IDS.includes(selectedGame.id) && !BOARD_PUZZLE_IDS.includes(selectedGame.id) && (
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
            transition={{ duration: 0.3 }}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden text-center shadow-sm"
          >
            <div className="relative h-40 sm:h-48 bg-slate-900">
              <img
                src={GAME_IMAGES[selectedGame.id] || SCENE_IMAGES.gameArena}
                alt={`Kết quả ${selectedGame.title}`}
                referrerPolicy="no-referrer"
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

            <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">{resultData.score}</div>
                <div className="text-xs text-slate-500 mt-1">Điểm trò chơi</div>
              </div>
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200">
                <div className="font-mono text-2xl font-bold text-teal-800 tabular-nums">
                  +{resultData.xpEarned}
                </div>
                <div className="text-xs text-teal-700 mt-1">XP thưởng</div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                Chơi lại
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedGame(null);
                  setGameState('MENU');
                }}
                className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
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
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">15 Trò chơi Tri thức</h1>
            <p className="text-sm text-slate-600">
              Chọn lớp, môn học và trò chơi yêu thích để vừa giải trí vừa luyện kiến thức.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openGame(GAMES[0])}
              className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold"
            >
              Chơi ngay Đấu trường
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Chọn lớp để chơi"
            value={String(gradeFilter)}
            onChange={(e) => {
              const val = e.target.value;
              setGradeFilter(val === 'all' || val === 'mam_non' || val === 'gdtx' ? val : Number(val));
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
          >
            <option value="all">Tất cả lớp</option>
            <option value="mam_non">Mầm non</option>
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
            <option value="gdtx">GDTX</option>
          </select>

          <select
            aria-label="Chọn môn để chơi"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
          >
            <option value="all">Tất cả 13 môn</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo thể loại"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'Tất cả thể loại' : cat}
              </option>
            ))}
          </select>

          {exactMatchCount < 6 && (
            <button
              type="button"
              disabled={generatingPack}
              onClick={generateStudyPackForGames}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {generatingPack ? 'Đang tạo...' : 'Tạo thêm 6 câu đố'}
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 font-mono tabular-nums">
          {exactMatchCount} câu đố · {matchingLessonsCount} bài học phù hợp
        </div>
      </div>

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
                <div className="relative overflow-hidden">
                  <img
                    src={cardImg}
                    alt={game.title}
                    referrerPolicy="no-referrer"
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
                  className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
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
