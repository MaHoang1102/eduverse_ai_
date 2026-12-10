import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Lightbulb,
  ListOrdered,
  PenLine,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { SCENE_IMAGES, getSubjectLabel } from '../../constants/catalog.ts';
import type { GradeChoice, Lesson, Question } from '../../types.ts';
import {
  buildFillBlankRounds,
  buildSequenceOrderRounds,
} from '../../utils/questionPool.ts';
import { soundFx } from '../../utils/sound.ts';
import type { GameFinishPayload } from './QuizActionGames.tsx';

interface PuzzleWordOrderGamesProps {
  gameId: string;
  grade: GradeChoice;
  subjectFilter: string;
  activeLesson?: Lesson | null;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: Question[];
  onFinish: (payload: GameFinishPayload) => void;
}

const FILL_BLANKS_IMG = '/src/assets/images/game_fill_blanks_1796909982049.jpg';
const SEQUENCE_ORDER_IMG = '/src/assets/images/game_sequence_order_1796909984568.jpg';

function normalizeAnswer(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function PuzzleWordOrderGames({
  gameId,
  grade,
  subjectFilter,
  activeLesson = null,
  difficulty,
  questions,
  onFinish,
}: PuzzleWordOrderGamesProps) {
  // ---------------- 1. FILL IN THE BLANKS ----------------
  const fillRounds = useMemo(
    () => buildFillBlankRounds(questions, grade, subjectFilter, difficulty, undefined, activeLesson),
    [questions, grade, subjectFilter, difficulty, activeLesson]
  );

  const [fbIdx, setFbIdx] = useState(0);
  const [fbInput, setFbInput] = useState('');
  const [fbSubmitted, setFbSubmitted] = useState(false);
  const [fbIsCorrect, setFbIsCorrect] = useState(false);
  const [fbShowHint, setFbShowHint] = useState(false);
  const [fbShowHardBank, setFbShowHardBank] = useState(false);
  const [fbScore, setFbScore] = useState(0);
  const [fbCorrect, setFbCorrect] = useState(0);
  const [fbStreak, setFbStreak] = useState(0);
  const [fbShake, setFbShake] = useState(0);
  const [fbBannerErr, setFbBannerErr] = useState(false);

  // ---------------- 2. SEQUENCE ORDER ----------------
  const seqRounds = useMemo(
    () => buildSequenceOrderRounds(grade, subjectFilter, difficulty, undefined, activeLesson),
    [grade, subjectFilter, difficulty, activeLesson]
  );

  const [seqIdx, setSeqIdx] = useState(0);
  const [seqPlaced, setSeqPlaced] = useState<string[]>([]);
  const [seqSubmitted, setSeqSubmitted] = useState(false);
  const [seqIsCorrect, setSeqIsCorrect] = useState(false);
  const [seqShowHint, setSeqShowHint] = useState(false);
  const [seqScore, setSeqScore] = useState(0);
  const [seqCorrect, setSeqCorrect] = useState(0);
  const [seqStreak, setSeqStreak] = useState(0);
  const [seqShake, setSeqShake] = useState(0);
  const [seqBannerErr, setSeqBannerErr] = useState(false);

  const diffLabel = difficulty === 'hard' ? 'Khó' : difficulty === 'medium' ? 'Trung bình' : 'Dễ';

  // ==================== RENDER: FILL IN THE BLANKS ====================
  if (gameId === 'fill-blanks') {
    const current = fillRounds[fbIdx];
    if (!current) return null;

    function handlePickWord(word: string) {
      if (fbSubmitted) return;
      soundFx.pop();
      setFbInput(word);
    }

    function submitFill(chosenText?: string) {
      if (fbSubmitted || !current) return;
      const candidate = (chosenText ?? fbInput).trim();
      if (!candidate) return;

      const right = normalizeAnswer(candidate) === normalizeAnswer(current.answer);
      setFbInput(candidate);
      setFbSubmitted(true);
      setFbIsCorrect(right);

      if (right) {
        const nextStreak = fbStreak + 1;
        setFbStreak(nextStreak);
        setFbCorrect((c) => c + 1);
        const base = difficulty === 'hard' ? 35 : difficulty === 'medium' ? 25 : 18;
        const bonus = nextStreak >= 2 ? 10 : 0;
        const hintPenalty = fbShowHint ? 4 : 0;
        setFbScore((s) => s + Math.max(10, base + bonus - hintPenalty));
        if (nextStreak >= 2) soundFx.combo(nextStreak);
        else soundFx.correct();
      } else {
        setFbStreak(0);
        setFbShake((s) => s + 1);
        soundFx.wrong();
      }
    }

    function nextFillRound() {
      soundFx.click();
      if (fbIdx + 1 >= fillRounds.length) {
        soundFx.victory();
        onFinish({
          score: fbScore,
          correctCount: fbCorrect,
          totalCount: fillRounds.length,
          summaryText: `Hoàn thành ${fillRounds.length} câu Điền từ còn thiếu (${diffLabel}) với ${fbCorrect}/${fillRounds.length} câu chính xác!`,
        });
      } else {
        setFbIdx((i) => i + 1);
        setFbInput('');
        setFbSubmitted(false);
        setFbIsCorrect(false);
        setFbShowHint(false);
        setFbShowHardBank(false);
      }
    }

    const showWordBank = difficulty !== 'hard' || fbShowHardBank;

    return (
      <motion.div
        key={`fb-shake-${fbShake}`}
        animate={fbShake > 0 ? { x: [0, -6, 6, -4, 4, 0] } : {}}
        transition={{ duration: 0.3 }}
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
      >
        <div className="relative h-36 sm:h-44 bg-slate-900">
          {fbBannerErr ? (
            <div className="w-full h-full bg-gradient-to-br from-teal-700 via-sky-700 to-indigo-800 flex items-center justify-center">
              <PenLine className="w-12 h-12 text-amber-300" />
            </div>
          ) : (
            <img
              src={FILL_BLANKS_IMG}
              alt="Trò chơi Điền từ còn thiếu"
              referrerPolicy="no-referrer"
              onError={() => setFbBannerErr(true)}
              className="w-full h-full object-cover opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-transparent flex flex-wrap items-end justify-between p-5 text-white gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-amber-300">
                Điền từ & Công thức còn thiếu · Mức {diffLabel} · {getSubjectLabel(current.subjectId)}
              </div>
              <div className="font-mono text-xs sm:text-sm text-slate-200 tabular-nums">
                Câu {fbIdx + 1}/{fillRounds.length} · Điểm: <strong className="text-amber-300">{fbScore}</strong>
                {fbStreak >= 2 && (
                  <span className="ml-2 inline-flex items-center gap-1 text-orange-300 font-bold">
                    <Flame className="w-3.5 h-3.5" />
                    Chuỗi x{fbStreak}
                  </span>
                )}
              </div>
            </div>
            <img
              src={SCENE_IMAGES.owlMascot}
              alt="Cú Trí Tuệ đồng hành"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border-2 border-amber-300 hidden sm:block"
            />
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* Progress bar */}
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              animate={{ width: `${((fbIdx + (fbSubmitted ? 1 : 0)) / fillRounds.length) * 100}%` }}
              transition={{ duration: 0.25 }}
              className="h-full bg-gradient-to-r from-teal-500 to-sky-500"
            />
          </div>

          {/* Sentence with blank slot */}
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className={`p-5 sm:p-6 rounded-2xl border-2 space-y-5 transition-colors ${
                fbSubmitted
                  ? fbIsCorrect
                    ? 'bg-emerald-50/70 border-emerald-400'
                    : 'bg-rose-50/60 border-rose-300'
                  : 'bg-sky-50/40 border-slate-200'
              }`}
            >
              <div className="text-base sm:text-xl font-display font-bold text-slate-900 leading-relaxed">
                <span>{current.sentenceBefore} </span>
                <span
                  className={`inline-flex items-center justify-center min-w-28 px-3.5 py-1 mx-1 rounded-xl border-2 font-mono text-sm sm:text-base transition-colors align-baseline ${
                    fbSubmitted
                      ? fbIsCorrect
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : 'bg-rose-600 border-rose-700 text-white'
                      : fbInput.trim()
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-dashed border-teal-500 text-teal-700'
                  }`}
                >
                  {fbInput.trim() || '......'}
                </span>
                {current.sentenceAfter && <span> {current.sentenceAfter}</span>}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setFbShowHint((h) => !h);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-amber-800 hover:bg-amber-100/70 transition-colors"
                >
                  <Lightbulb className="w-4 h-4 text-amber-600" />
                  {fbShowHint ? 'Ẩn gợi ý' : 'Xem gợi ý Cú Trí Tuệ'}
                </button>

                {difficulty === 'hard' && !fbShowHardBank && !fbSubmitted && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setFbShowHardBank(true);
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                    Mở kho từ gợi ý
                  </button>
                )}
              </div>

              {fbShowHint && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950"
                >
                  <strong>Gợi ý:</strong> {current.hint}
                </motion.div>
              )}

              {/* Direct input field */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={fbInput}
                  disabled={fbSubmitted}
                  onChange={(e) => setFbInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitFill();
                  }}
                  placeholder={
                    difficulty === 'hard'
                      ? 'Gõ chính xác từ hoặc số còn thiếu...'
                      : 'Chạm thẻ từ bên dưới hoặc gõ đáp án...'
                  }
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border-2 border-slate-300 focus:border-teal-600 focus:outline-none bg-white text-sm sm:text-base font-medium text-slate-900"
                />
                {!fbSubmitted && (
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    disabled={!fbInput.trim()}
                    onClick={() => submitFill()}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-sm font-bold whitespace-nowrap transition-colors"
                  >
                    Kiểm tra đáp án
                  </motion.button>
                )}
              </div>

              {/* Word bank tiles */}
              {showWordBank && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600">
                    Kho từ lựa chọn ({current.wordBank.length} thẻ · chạm để điền vào chỗ trống):
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {current.wordBank.map((word) => {
                      const isPicked = normalizeAnswer(fbInput) === normalizeAnswer(word);
                      const isAns = normalizeAnswer(word) === normalizeAnswer(current.answer);
                      let cls =
                        'bg-white border-slate-200 text-slate-900 hover:border-teal-500 hover:bg-teal-50/40';
                      if (fbSubmitted && isAns) {
                        cls = 'bg-emerald-600 border-emerald-600 text-white font-bold';
                      } else if (fbSubmitted && isPicked && !isAns) {
                        cls = 'bg-rose-600 border-rose-600 text-white';
                      } else if (isPicked) {
                        cls = 'bg-teal-700 border-teal-700 text-white font-semibold';
                      }

                      return (
                        <motion.button
                          key={word}
                          type="button"
                          disabled={fbSubmitted}
                          whileHover={!fbSubmitted ? { scale: 1.02 } : undefined}
                          whileTap={!fbSubmitted ? { scale: 0.97 } : undefined}
                          onClick={() => handlePickWord(word)}
                          className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 text-sm font-medium transition-colors text-center ${cls}`}
                        >
                          {word}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {fbSubmitted && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-sm font-bold flex items-center gap-1.5">
                  {fbIsCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-800">Chính xác! Đáp án là “{current.answer}”</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 text-rose-600" />
                      <span className="text-rose-800">Đáp án chuẩn là: “{current.answer}”</span>
                    </>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-600">{current.explanation}</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={nextFillRound}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold whitespace-nowrap shrink-0"
              >
                {fbIdx + 1 >= fillRounds.length ? 'Xem kết quả' : 'Câu tiếp theo'}
              </motion.button>
            </motion.div>
          )}
        </div>
      </motion.div>
    );
  }

  // ==================== RENDER: SEQUENCE ORDER ====================
  const currentSeq = seqRounds[seqIdx];
  if (!currentSeq) return null;

  const remainingTokens = currentSeq.scrambledOrder.filter((tok) => {
    const usedCount = seqPlaced.filter((x) => x === tok).length;
    const totalCount = currentSeq.scrambledOrder.filter((x) => x === tok).length;
    return usedCount < totalCount;
  });

  function placeToken(tok: string) {
    if (seqSubmitted) return;
    soundFx.tileSwap();
    setSeqPlaced((prev) => [...prev, tok]);
  }

  function removePlacedAt(index: number) {
    if (seqSubmitted) return;
    soundFx.click();
    setSeqPlaced((prev) => prev.filter((_, i) => i !== index));
  }

  function movePlaced(index: number, delta: -1 | 1) {
    if (seqSubmitted) return;
    const target = index + delta;
    if (target < 0 || target >= seqPlaced.length) return;
    soundFx.tileSwap();
    setSeqPlaced((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  function submitSequence() {
    if (seqSubmitted || !currentSeq || seqPlaced.length !== currentSeq.correctOrder.length) return;
    const isExact = currentSeq.correctOrder.every((val, i) => seqPlaced[i] === val);
    setSeqSubmitted(true);
    setSeqIsCorrect(isExact);

    if (isExact) {
      const nextStreak = seqStreak + 1;
      setSeqStreak(nextStreak);
      setSeqCorrect((c) => c + 1);
      const base = difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22;
      const bonus = nextStreak >= 2 ? 12 : 0;
      setSeqScore((s) => s + base + bonus);
      if (nextStreak >= 2) soundFx.combo(nextStreak);
      else soundFx.correct();
    } else {
      setSeqStreak(0);
      setSeqShake((s) => s + 1);
      soundFx.wrong();
    }
  }

  function nextSequenceRound() {
    soundFx.click();
    if (seqIdx + 1 >= seqRounds.length) {
      soundFx.victory();
      onFinish({
        score: seqScore,
        correctCount: seqCorrect,
        totalCount: seqRounds.length,
        summaryText: `Hoàn thành ${seqRounds.length} thử thách Sắp xếp thứ tự (${diffLabel}) với ${seqCorrect}/${seqRounds.length} lượt chuẩn xác!`,
      });
    } else {
      setSeqIdx((i) => i + 1);
      setSeqPlaced([]);
      setSeqSubmitted(false);
      setSeqIsCorrect(false);
      setSeqShowHint(false);
    }
  }

  return (
    <motion.div
      key={`seq-shake-${seqShake}`}
      animate={seqShake > 0 ? { x: [0, -6, 6, -4, 4, 0] } : {}}
      transition={{ duration: 0.3 }}
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="relative h-36 sm:h-44 bg-slate-900">
        {seqBannerErr ? (
          <div className="w-full h-full bg-gradient-to-br from-indigo-700 via-teal-700 to-emerald-700 flex items-center justify-center">
            <ListOrdered className="w-12 h-12 text-amber-300" />
          </div>
        ) : (
          <img
            src={SEQUENCE_ORDER_IMG}
            alt="Trò chơi Sắp xếp thứ tự chuẩn"
            referrerPolicy="no-referrer"
            onError={() => setSeqBannerErr(true)}
            className="w-full h-full object-cover opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-transparent flex flex-wrap items-end justify-between p-5 text-white gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-amber-300">
              Sắp xếp thứ tự chuẩn · Mức {diffLabel} · {getSubjectLabel(currentSeq.subjectId)}
            </div>
            <div className="font-mono text-xs sm:text-sm text-slate-200 tabular-nums">
              Thử thách {seqIdx + 1}/{seqRounds.length} · Điểm:{' '}
              <strong className="text-amber-300">{seqScore}</strong>
              {seqStreak >= 2 && (
                <span className="ml-2 inline-flex items-center gap-1 text-orange-300 font-bold">
                  <Flame className="w-3.5 h-3.5" />
                  Chuỗi x{seqStreak}
                </span>
              )}
            </div>
          </div>
          <img
            src={SCENE_IMAGES.owlMascot}
            alt="Cú Trí Tuệ hướng dẫn"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-full object-cover border-2 border-amber-300 hidden sm:block"
          />
        </div>
      </div>

      <div className="p-5 sm:p-7 space-y-6">
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            animate={{ width: `${((seqIdx + (seqSubmitted ? 1 : 0)) / seqRounds.length) * 100}%` }}
            transition={{ duration: 0.25 }}
            className="h-full bg-gradient-to-r from-indigo-500 to-teal-500"
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentSeq.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">{currentSeq.title}</h3>
                <p className="text-sm text-slate-600 mt-0.5">{currentSeq.instruction}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setSeqShowHint((h) => !h);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-amber-800 hover:bg-amber-50 transition-colors"
              >
                <Lightbulb className="w-4 h-4 text-amber-600" />
                {seqShowHint ? 'Ẩn gợi ý' : 'Gợi ý thứ tự'}
              </button>
            </div>

            {seqShowHint && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950">
                <strong>Gợi ý:</strong> {currentSeq.hint}
              </div>
            )}

            {/* Answer Sequence Dock */}
            <div
              className={`p-4 sm:p-5 rounded-2xl border-2 space-y-3 transition-colors ${
                seqSubmitted
                  ? seqIsCorrect
                    ? 'bg-emerald-50/70 border-emerald-400'
                    : 'bg-rose-50/60 border-rose-300'
                  : 'bg-slate-50 border-dashed border-teal-400'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>
                  Thứ tự em đã sắp xếp ({seqPlaced.length}/{currentSeq.correctOrder.length})
                </span>
                {!seqSubmitted && seqPlaced.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setSeqPlaced([]);
                    }}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 py-1 px-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Xếp lại từ đầu
                  </button>
                )}
              </div>

              {seqPlaced.length === 0 ? (
                <div className="py-5 text-center text-xs sm:text-sm text-slate-500">
                  Chạm từng thẻ kiến thức bên dưới theo đúng thứ tự từ 1 đến {currentSeq.correctOrder.length}.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {seqPlaced.map((item, i) => {
                    const slotRight = seqSubmitted && item === currentSeq.correctOrder[i];
                    return (
                      <motion.div
                        key={`${i}-${item}`}
                        layout
                        initial={{ scale: 0.92, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border-2 flex items-center justify-between gap-2 text-sm font-semibold ${
                          seqSubmitted
                            ? slotRight
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-white border-teal-600 text-slate-900 shadow-xs'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={seqSubmitted}
                          onClick={() => removePlacedAt(i)}
                          className="flex items-center gap-2 text-left flex-1 min-w-0"
                          title="Chạm để bỏ thẻ này ra"
                        >
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                              seqSubmitted
                                ? 'bg-white/20 text-white'
                                : 'bg-teal-100 text-teal-900'
                            }`}
                          >
                            {i + 1}
                          </span>
                          <span className="truncate">{item}</span>
                        </button>

                        {!seqSubmitted && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={i === 0}
                              onClick={() => movePlaced(i, -1)}
                              aria-label="Di chuyển lên trước"
                              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-35 flex items-center justify-center text-slate-700"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={i === seqPlaced.length - 1}
                              onClick={() => movePlaced(i, 1)}
                              aria-label="Di chuyển ra sau"
                              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-35 flex items-center justify-center text-slate-700"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available scrambled tiles */}
            {!seqSubmitted && remainingTokens.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600">
                  Các thẻ cần sắp xếp (chạm để đưa vào hàng):
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {remainingTokens.map((tok, idx) => (
                    <motion.button
                      key={`${tok}-${idx}`}
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => placeToken(tok)}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl border-2 border-slate-200 bg-white hover:border-teal-500 hover:bg-teal-50/40 text-sm font-semibold text-slate-900 shadow-xs transition-colors"
                    >
                      {tok}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {!seqSubmitted && (
              <div className="flex justify-end">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  disabled={seqPlaced.length !== currentSeq.correctOrder.length}
                  onClick={submitSequence}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-sm font-bold transition-colors"
                >
                  Kiểm tra thứ tự ({seqPlaced.length}/{currentSeq.correctOrder.length})
                </motion.button>
              </div>
            )}

            {seqSubmitted && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="text-sm font-bold flex items-center gap-1.5">
                    {seqIsCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-emerald-800">Chuẩn xác tuyệt đối!</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 text-rose-600" />
                        <span className="text-rose-800">
                          Thứ tự đúng: {currentSeq.correctOrder.join(' → ')}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">{currentSeq.explanation}</p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={nextSequenceRound}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold whitespace-nowrap shrink-0"
                >
                  {seqIdx + 1 >= seqRounds.length ? 'Xem kết quả' : 'Thử thách tiếp theo'}
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
