import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Flame,
  Heart,
  Lightbulb,
  Rocket,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { GAME_IMAGES, SCENE_IMAGES } from '../../constants/catalog.ts';
import type { Question } from '../../types.ts';
import { selectDiverseQuestions } from '../../utils/questionPool.ts';
import { soundFx } from '../../utils/sound.ts';

export interface GameFinishPayload {
  score: number;
  correctCount: number;
  totalCount: number;
  summaryText: string;
}

interface QuizActionGamesProps {
  gameId: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: Question[];
  onFinish: (payload: GameFinishPayload) => void;
}

function RaceCarSvg({ color, accent, boosting }: { color: string; accent: string; boosting?: boolean }) {
  return (
    <div className="relative flex items-center">
      {boosting && (
        <motion.div
          initial={{ opacity: 0.9, scaleX: 0.8 }}
          animate={{ opacity: [0.6, 1, 0.4], scaleX: [0.8, 1.35, 0.9] }}
          transition={{ duration: 0.35, repeat: Infinity }}
          className="-mr-2 w-6 h-3 rounded-l-full bg-gradient-to-r from-transparent via-amber-400 to-rose-500"
        />
      )}
      <svg viewBox="0 0 64 32" className="w-12 h-6 drop-shadow" aria-hidden="true">
        <path d="M8 20 L16 11 L38 11 L52 17 L58 20 L56 24 L8 24 Z" fill={color} />
        <path d="M20 12 L34 12 L40 17 L18 17 Z" fill={accent} />
        <circle cx="18" cy="24" r="5" fill="#0F172A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="46" cy="24" r="5" fill="#0F172A" stroke="#CBD5E1" strokeWidth="2" />
      </svg>
    </div>
  );
}

const OBSTACLE_STAGES = [
  { name: 'Hố sâu', color: '#F59E0B' },
  { name: 'Cầu treo', color: '#14B8A6' },
  { name: 'Hang đá', color: '#8B5CF6' },
  { name: 'Rừng rậm', color: '#22C55E' },
  { name: 'Dốc cao', color: '#EC4899' },
  { name: 'Đỉnh vinh quang', color: '#FBBF24' },
];

export function QuizActionGames({ gameId, difficulty, questions, onFinish }: QuizActionGamesProps) {
  const initialTime = difficulty === 'easy' ? 75 : difficulty === 'hard' ? 45 : 60;

  const deck = useMemo(() => {
    const standardCount = difficulty === 'easy' ? 5 : difficulty === 'hard' ? 8 : 6;
    const count =
      gameId === 'millionaire'
        ? 10
        : gameId === 'challenge-60s'
          ? Math.min(18, Math.max(10, questions.length))
          : standardCount;
    return selectDiverseQuestions(questions, count, {
      preferredDifficulty: difficulty,
      recordHistory: true,
    });
  }, [questions, difficulty, gameId]);

  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [hearts, setHearts] = useState(difficulty === 'hard' ? 2 : 3);
  const [playerDist, setPlayerDist] = useState(0);
  const [cometDist, setCometDist] = useState(10);
  const [flashDist, setFlashDist] = useState(5);
  const [shieldPct, setShieldPct] = useState(100);
  const [digits, setDigits] = useState<string[]>(['?', '?', '?', '?', '?']);
  const [timeLeft, setTimeLeft] = useState(initialTime);
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [used5050, setUsed5050] = useState(false);
  const [usedOwl, setUsedOwl] = useState(false);
  const [usedSwap, setUsedSwap] = useState(false);
  const [showOwlHint, setShowOwlHint] = useState(false);

  // Interactive visual FX state
  const [fxBurst, setFxBurst] = useState<{ id: number; type: 'hit' | 'miss' | 'laser' | 'jump' | 'chest'; label: string } | null>(
    null
  );
  const [shakeTrigger, setShakeTrigger] = useState(0);

  const current = deck[idx];
  const sceneImage = GAME_IMAGES[gameId] || SCENE_IMAGES.gameArena;

  useEffect(() => {
    if (gameId !== 'challenge-60s') return;
    if (timeLeft <= 0) {
      soundFx.victory();
      onFinish({
        score,
        correctCount,
        totalCount: Math.max(1, idx),
        summaryText: `Hết ${initialTime} giây! Em đã trả lời đúng ${correctCount} câu với tổng ${score} điểm.`,
      });
      return;
    }
    if (timeLeft <= 5) {
      soundFx.tickUrgent();
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameId, timeLeft, initialTime, score, correctCount, idx, onFinish]);

  function triggerFx(type: 'hit' | 'miss' | 'laser' | 'jump' | 'chest', label: string) {
    setFxBurst({ id: Date.now(), type, label });
  }

  function handleAnswer(optionIdx: number) {
    if (chosen !== null || !current) return;
    setChosen(optionIdx);

    if (optionIdx === current.correctIndex) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      const basePts = difficulty === 'hard' ? 30 : difficulty === 'medium' ? 20 : 15;
      const feverMult = gameId === 'challenge-60s' ? (nextStreak >= 4 ? 3 : nextStreak >= 2 ? 2 : 1) : nextStreak >= 3 ? 2 : 1;
      const pts = basePts * feverMult;
      setScore((s) => s + pts);

      if (gameId === 'save-planet') {
        soundFx.laser();
        triggerFx('laser', `BẮN HẠ THIÊN THẠCH! +${pts}`);
      } else if (gameId === 'obstacle-run' || gameId === 'knowledge-race') {
        soundFx.jump();
        triggerFx('jump', nextStreak >= 2 ? `TURBO x${feverMult}! +${pts}` : `VƯỢT ĐẸP! +${pts}`);
      } else if (gameId === 'treasure-hunt') {
        soundFx.unlock();
        triggerFx('chest', `MỞ MÃ #${(idx % 5) + 1}! +${pts}`);
      } else if (nextStreak >= 2) {
        soundFx.combo(nextStreak);
        triggerFx('hit', `COMBO x${nextStreak}! +${pts}`);
      } else {
        soundFx.correct();
        triggerFx('hit', `CHÍNH XÁC! +${pts}`);
      }

      if (gameId === 'knowledge-race') {
        setPlayerDist((p) => Math.min(100, p + 20));
        setCometDist((c) => Math.min(95, c + 11));
        setFlashDist((f) => Math.min(95, f + 14));
      }
      if (gameId === 'treasure-hunt') {
        const secretDigits = ['7', '3', '9', '2', '5'];
        setDigits((prev) => prev.map((d, i) => (i === idx % 5 ? secretDigits[i] : d)));
      }
      if (gameId === 'arena-duel' && Math.random() > 0.6) {
        setAiScore((a) => a + 15);
      }
    } else {
      soundFx.wrong();
      setStreak(0);
      setShakeTrigger((s) => s + 1);
      triggerFx('miss', 'SUÝT NỮA ĐÚNG RỒI!');

      if (gameId === 'obstacle-run') setHearts((h) => Math.max(0, h - 1));
      if (gameId === 'save-planet') setShieldPct((s) => Math.max(0, s - 30));
      if (gameId === 'arena-duel') setAiScore((a) => a + 20);
      if (gameId === 'knowledge-race') {
        setCometDist((c) => Math.min(95, c + 18));
        setFlashDist((f) => Math.min(95, f + 15));
      }
    }
  }

  function handleNext() {
    soundFx.click();
    const outOfHearts = gameId === 'obstacle-run' && hearts <= 0;
    const outOfShield = gameId === 'save-planet' && shieldPct <= 0;
    const raceWon = gameId === 'knowledge-race' && playerDist >= 100;
    const millionaireStopped = gameId === 'millionaire' && chosen !== null && chosen !== current.correctIndex;

    if (outOfHearts || outOfShield || raceWon || millionaireStopped || idx + 1 >= deck.length) {
      soundFx.victory();
      let summaryText = `Hoàn thành với ${correctCount}/${idx + 1} câu đúng (${score} điểm).`;
      if (gameId === 'arena-duel') {
        summaryText =
          score >= aiScore
            ? `Chiến thắng Đấu trường! Bạn ${score} điểm vs Robot Alpha ${aiScore} điểm.`
            : `Kết thúc Đấu trường: Bạn ${score} điểm vs Robot Alpha ${aiScore} điểm.`;
      } else if (gameId === 'millionaire' && millionaireStopped) {
        summaryText = `Dừng bước tại câu ${idx + 1}. Bạn đạt mốc ${score} điểm!`;
      } else if (gameId === 'treasure-hunt') {
        summaryText = `Hoàn thành hành trình Kho báu với mã số mở được: ${digits.join(' - ')}.`;
      } else if (gameId === 'knowledge-race' && raceWon) {
        summaryText = `Cán đích hạng Nhất ngoạn mục với ${score} điểm tốc độ!`;
      }

      onFinish({
        score,
        correctCount,
        totalCount: idx + 1,
        summaryText,
      });
    } else {
      setIdx((i) => i + 1);
      setChosen(null);
      setEliminated([]);
      setShowOwlHint(false);
      setFxBurst(null);
    }
  }

  function use5050() {
    if (used5050 || chosen !== null || !current) return;
    soundFx.click();
    const wrongIndices = current.options
      .map((_, i) => i)
      .filter((i) => i !== current.correctIndex)
      .slice(0, 2);
    setEliminated(wrongIndices);
    setUsed5050(true);
  }

  function useAskOwl() {
    if (usedOwl || chosen !== null) return;
    soundFx.click();
    setShowOwlHint(true);
    setUsedOwl(true);
  }

  function useSwapQuestion() {
    if (usedSwap || chosen !== null) return;
    soundFx.click();
    setUsedSwap(true);
    if (idx + 1 < deck.length) {
      setIdx((i) => i + 1);
      setEliminated([]);
      setShowOwlHint(false);
      setFxBurst(null);
    }
  }

  if (!current) return null;

  const isAnsweredCorrect = chosen !== null && chosen === current.correctIndex;
  const isAnsweredWrong = chosen !== null && chosen !== current.correctIndex;
  const feverMultiplier = streak >= 4 ? 3 : streak >= 2 ? 2 : 1;

  // Player rank in knowledge race
  const playerRank = [playerDist, cometDist, flashDist].filter((d) => d > playerDist).length + 1;

  return (
    <motion.div
      key={`shake-${shakeTrigger}`}
      animate={shakeTrigger > 0 ? { x: [0, -7, 7, -5, 5, 0] } : {}}
      transition={{ duration: 0.32 }}
      className="space-y-5 relative"
    >
      {/* Floating burst feedback */}
      <AnimatePresence>
        {fxBurst && (
          <motion.div
            key={fxBurst.id}
            initial={{ opacity: 0, y: 12, scale: 0.85 }}
            animate={{ opacity: 1, y: -12, scale: 1 }}
            exit={{ opacity: 0, y: -28, scale: 0.9 }}
            transition={{ duration: 0.4 }}
            className={`pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl font-display font-bold text-sm shadow-lg border ${
              fxBurst.type === 'miss'
                ? 'bg-rose-600 text-white border-rose-400'
                : 'bg-amber-400 text-slate-950 border-amber-200'
            }`}
          >
            {fxBurst.label}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Stage Header */}
      <div className="relative bg-slate-900 text-white rounded-2xl overflow-hidden border border-slate-800 shadow-lg">
        <img
          src={sceneImage}
          alt="Bối cảnh trò chơi"
          referrerPolicy="no-referrer"
          className="w-full h-36 sm:h-44 object-cover opacity-80"
        />
        <div className="absolute inset-x-0 top-0 h-36 sm:h-44 bg-gradient-to-t from-slate-900 via-slate-900/60 to-slate-950/35" />

        <div className="relative p-5 -mt-14 space-y-4">
          {/* HUD Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 bg-slate-950/85 backdrop-blur px-3.5 py-2 rounded-xl border border-white/10 font-mono text-xs sm:text-sm tabular-nums">
              <span>
                Câu {idx + 1}/{deck.length}
              </span>
              <span className="text-slate-600">·</span>
              <span>
                Điểm: <strong className="text-amber-300">{score}</strong>
              </span>
              {streak >= 2 && (
                <motion.span
                  initial={{ scale: 0.8 }}
                  animate={{ scale: [1, 1.12, 1] }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                  className="inline-flex items-center gap-1 ml-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-500 to-rose-500 text-white font-bold text-xs"
                >
                  <Flame className="w-3.5 h-3.5" />x{streak}
                </motion.span>
              )}
            </div>

            {gameId === 'obstacle-run' && (
              <div className="flex items-center gap-1.5 bg-slate-950/85 px-3 py-2 rounded-xl border border-white/10">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={i < hearts ? { scale: [1, 1.15, 1] } : { scale: 0.9, opacity: 0.4 }}
                    transition={{ duration: 1.5, repeat: i < hearts ? Infinity : 0, delay: i * 0.2 }}
                  >
                    <Heart
                      className={`w-5 h-5 ${i < hearts ? 'text-rose-400 fill-rose-400' : 'text-slate-600'}`}
                    />
                  </motion.div>
                ))}
              </div>
            )}

            {gameId === 'save-planet' && (
              <div className="flex items-center gap-2 text-xs font-mono bg-slate-950/85 px-3 py-2 rounded-xl border border-white/10">
                <Shield className={`w-4 h-4 ${shieldPct > 40 ? 'text-sky-400' : 'text-rose-400'}`} />
                <span>Lá chắn: {shieldPct}%</span>
              </div>
            )}

            {gameId === 'challenge-60s' && (
              <div className="flex items-center gap-3 bg-slate-950/90 px-3.5 py-1.5 rounded-xl border border-white/15">
                {feverMultiplier > 1 && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 animate-pulse">
                    <Flame className="w-4 h-4 text-orange-400" />
                    FEVER x{feverMultiplier}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 36 36" className="w-8 h-8 -rotate-90" aria-hidden="true">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="#334155" strokeWidth="4" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15"
                      fill="none"
                      stroke={timeLeft <= 10 ? '#F43F5E' : '#FBBF24'}
                      strokeWidth="4"
                      strokeDasharray="94.2"
                      strokeDashoffset={94.2 - (94.2 * timeLeft) / initialTime}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <div
                    className={`flex items-center gap-1 font-mono text-base font-bold tabular-nums ${
                      timeLeft <= 10 ? 'text-rose-400 animate-pulse' : 'text-amber-300'
                    }`}
                  >
                    <Timer className="w-4 h-4" />
                    <span>{timeLeft}s</span>
                  </div>
                </div>
              </div>
            )}

            {gameId === 'treasure-hunt' && (
              <div className="flex items-center gap-1.5 bg-slate-950/90 px-2.5 py-1.5 rounded-xl border border-amber-400/30">
                {digits.map((d, i) => (
                  <motion.span
                    key={`${i}-${d}`}
                    initial={d !== '?' ? { rotateX: 90, scale: 1.2 } : false}
                    animate={{ rotateX: 0, scale: 1 }}
                    className={`w-7 h-8 rounded border flex items-center justify-center font-mono text-sm font-bold ${
                      d === '?'
                        ? 'border-slate-600 bg-slate-800 text-slate-400'
                        : 'border-amber-300 bg-amber-400 text-slate-950 shadow-sm'
                    }`}
                  >
                    {d}
                  </motion.span>
                ))}
              </div>
            )}
          </div>

          {/* 1. ARENA DUEL: Live Animated Battle Stage */}
          {gameId === 'arena-duel' && (
            <div className="relative bg-slate-950/80 border border-slate-700/80 rounded-xl p-4 overflow-hidden">
              <div className="grid grid-cols-3 items-center gap-3">
                {/* Player Fighter */}
                <motion.div
                  animate={
                    isAnsweredCorrect
                      ? { x: [0, 26, 0] }
                      : isAnsweredWrong
                        ? { x: [0, -8, 6, 0] }
                        : { y: [0, -3, 0] }
                  }
                  transition={{ duration: isAnsweredCorrect ? 0.45 : 2, repeat: isAnsweredCorrect ? 0 : Infinity }}
                  className="bg-slate-800/90 border border-teal-500/50 rounded-xl p-3 flex items-center gap-3"
                >
                  <img
                    src={SCENE_IMAGES.owlMascot}
                    alt="Chiến binh Tri thức"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover border-2 border-teal-400 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-teal-300 truncate">Bạn</div>
                    <div className="font-mono text-lg sm:text-xl font-bold tabular-nums">{score}</div>
                  </div>
                </motion.div>

                {/* Center Clash Effect */}
                <div className="flex flex-col items-center justify-center relative py-2">
                  {isAnsweredCorrect && (
                    <motion.div
                      initial={{ scaleX: 0, opacity: 0 }}
                      animate={{ scaleX: [0, 1.3, 0], opacity: [0, 1, 0] }}
                      transition={{ duration: 0.5 }}
                      className="absolute inset-x-0 h-1.5 bg-gradient-to-r from-teal-400 via-amber-300 to-rose-400 rounded-full"
                    />
                  )}
                  <motion.div
                    animate={chosen !== null ? { rotate: [0, -15, 15, 0], scale: [1, 1.25, 1] } : {}}
                    transition={{ duration: 0.4 }}
                    className="w-10 h-10 rounded-full bg-slate-900 border border-amber-400/50 flex items-center justify-center"
                  >
                    <Swords className="w-5 h-5 text-amber-400" />
                  </motion.div>
                  <span className="text-[10px] font-mono text-slate-400 mt-1">
                    {isAnsweredCorrect ? 'TRÚNG ĐÒN!' : isAnsweredWrong ? 'AI PHẢN CÔNG!' : 'VS'}
                  </span>
                </div>

                {/* AI Robot Fighter */}
                <motion.div
                  animate={
                    isAnsweredCorrect
                      ? { x: [0, 10, -6, 0], opacity: [1, 0.6, 1] }
                      : isAnsweredWrong
                        ? { x: [0, -24, 0] }
                        : { y: [0, -3, 0] }
                  }
                  transition={{ duration: chosen !== null ? 0.45 : 2.2, repeat: chosen !== null ? 0 : Infinity }}
                  className="bg-slate-800/90 border border-rose-500/50 rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-rose-300 truncate">Robot AI</div>
                    <div className="font-mono text-lg sm:text-xl font-bold tabular-nums">{aiScore}</div>
                  </div>
                  <svg
                    viewBox="0 0 64 64"
                    className="w-11 h-11 rounded-xl bg-slate-900 p-1 border border-rose-400/50 shrink-0"
                    aria-hidden="true"
                  >
                    <rect x="16" y="18" width="32" height="28" rx="8" fill="#38BDF8" />
                    <circle cx="26" cy="30" r="4" fill="#0F172A" />
                    <circle cx="38" cy="30" r="4" fill="#0F172A" />
                    <rect x="24" y="38" width="16" height="4" rx="2" fill="#0F172A" />
                    <line x1="32" y1="8" x2="32" y2="18" stroke="#F43F5E" strokeWidth="3" />
                    <circle cx="32" cy="8" r="4" fill="#F43F5E" />
                  </svg>
                </motion.div>
              </div>
            </div>
          )}

          {/* 2. KNOWLEDGE RACE: Animated Multi-Lane Racetrack */}
          {gameId === 'knowledge-race' && (
            <div className="space-y-2.5 bg-slate-950/85 rounded-xl p-4 border border-slate-800 text-xs">
              <div className="flex items-center justify-between text-[11px] text-slate-300 pb-1">
                <span>Vị trí hiện tại: Hạng {playerRank}/3</span>
                <span className="text-amber-300 font-semibold">Đích 100%</span>
              </div>
              {[
                {
                  label: 'Xe của bạn',
                  dist: playerDist,
                  color: '#14B8A6',
                  accent: '#99F6E4',
                  textCls: 'text-teal-300',
                  boosting: isAnsweredCorrect,
                },
                {
                  label: 'Xe Sao Băng',
                  dist: cometDist,
                  color: '#F59E0B',
                  accent: '#FDE68A',
                  textCls: 'text-amber-300',
                  boosting: false,
                },
                {
                  label: 'Xe Tia Chớp',
                  dist: flashDist,
                  color: '#38BDF8',
                  accent: '#BAE6FD',
                  textCls: 'text-sky-300',
                  boosting: false,
                },
              ].map((car) => (
                <div key={car.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className={`${car.textCls} font-semibold`}>{car.label}</span>
                    <span className="font-mono tabular-nums">{car.dist}%</span>
                  </div>
                  <div className="relative h-9 bg-slate-800/95 rounded-lg border border-slate-700 overflow-hidden flex items-center px-2">
                    <div className="absolute inset-x-3 border-t border-dashed border-slate-600" />
                    {/* Checkered Finish Flag Strip */}
                    <div
                      className="absolute right-1.5 inset-y-1 w-2 rounded-sm opacity-80"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(0deg, #fff 0 4px, #0f172a 4px 8px)',
                      }}
                    />
                    <motion.div
                      animate={{ x: `${Math.min(82, car.dist)}%` }}
                      transition={{ type: 'spring', stiffness: 110, damping: 16 }}
                      className="relative z-10 w-full"
                    >
                      <RaceCarSvg color={car.color} accent={car.accent} boosting={car.boosting} />
                    </motion.div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 3. SAVE PLANET: Interactive Laser Cannon & Meteor Defense */}
          {gameId === 'save-planet' && (
            <div className="bg-slate-950/85 rounded-xl p-4 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:w-64 h-24 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-between px-4">
                {/* Stars */}
                <div className="absolute inset-0 opacity-40 pointer-events-none">
                  <div className="w-1 h-1 bg-white rounded-full absolute top-3 left-14" />
                  <div className="w-1.5 h-1.5 bg-sky-200 rounded-full absolute top-14 left-28" />
                  <div className="w-1 h-1 bg-amber-200 rounded-full absolute top-6 left-44" />
                </div>

                {/* Earth + Shield */}
                <motion.div
                  animate={isAnsweredWrong ? { x: [0, -4, 4, 0] } : {}}
                  transition={{ duration: 0.3 }}
                  className="relative z-10 shrink-0"
                >
                  <svg viewBox="0 0 80 80" className="w-16 h-16" aria-hidden="true">
                    <circle
                      cx="40"
                      cy="40"
                      r="35"
                      fill="none"
                      stroke={shieldPct > 40 ? '#38BDF8' : '#F43F5E'}
                      strokeWidth="3"
                      strokeDasharray={shieldPct > 40 ? '0' : '6 4'}
                    />
                    <circle cx="40" cy="40" r="24" fill="#0284C7" />
                    <path d="M27 33 Q36 27 42 36 Q48 44 37 52 Q26 48 27 33 Z" fill="#22C55E" />
                    <path d="M47 26 Q54 32 52 42 Q47 38 47 26 Z" fill="#22C55E" />
                  </svg>
                </motion.div>

                {/* Laser Beam */}
                {isAnsweredCorrect && (
                  <motion.div
                    initial={{ scaleX: 0, opacity: 1 }}
                    animate={{ scaleX: 1, opacity: [1, 1, 0] }}
                    transition={{ duration: 0.45 }}
                    className="origin-left h-1.5 flex-1 mx-1 rounded-full bg-gradient-to-r from-cyan-400 via-white to-amber-400 shadow-[0_0_12px_#38bdf8]"
                  />
                )}

                {/* Incoming Meteor */}
                <motion.div
                  key={`meteor-${idx}`}
                  initial={{ x: 20, scale: 0.85, opacity: 1 }}
                  animate={
                    isAnsweredCorrect
                      ? { scale: [1, 1.5, 0], opacity: [1, 0.8, 0], rotate: 90 }
                      : isAnsweredWrong
                        ? { x: -65, scale: 1.15 }
                        : { x: [12, -16, 12], rotate: [0, 12, -12, 0] }
                  }
                  transition={{
                    duration: chosen !== null ? 0.45 : 2.8,
                    repeat: chosen !== null ? 0 : Infinity,
                  }}
                  className="relative z-10 shrink-0"
                >
                  <svg viewBox="0 0 48 48" className="w-12 h-12" aria-hidden="true">
                    <path d="M18 12 L34 8 L42 22 L34 38 L16 36 L8 22 Z" fill="#78716C" stroke="#F97316" strokeWidth="2.5" />
                    <circle cx="22" cy="20" r="3.5" fill="#44403C" />
                    <circle cx="30" cy="28" r="2.5" fill="#44403C" />
                  </svg>
                </motion.div>
              </div>

              <div className="flex-1 space-y-2 w-full">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-sky-300">Trạm Lá Chắn Địa Cầu · Đợt {idx + 1}/{deck.length}</span>
                  <span className="font-mono text-slate-300">{shieldPct}%</span>
                </div>
                <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                  <motion.div
                    animate={{ width: `${shieldPct}%` }}
                    transition={{ duration: 0.35 }}
                    className={`h-full ${shieldPct > 40 ? 'bg-gradient-to-r from-sky-500 to-cyan-300' : 'bg-rose-500'}`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 4. TREASURE HUNT: Animated Padlock Chest & Island Map */}
          {gameId === 'treasure-hunt' && (
            <div className="bg-slate-950/85 rounded-xl p-4 border border-amber-500/35 flex items-center gap-4">
              <motion.div
                animate={
                  isAnsweredCorrect
                    ? { y: [0, -8, 0], rotate: [0, -6, 6, 0], scale: [1, 1.12, 1] }
                    : { y: [0, -2, 0] }
                }
                transition={{ duration: isAnsweredCorrect ? 0.5 : 2.5, repeat: isAnsweredCorrect ? 0 : Infinity }}
                className="shrink-0"
              >
                <svg viewBox="0 0 72 56" className="w-16 h-12" aria-hidden="true">
                  <rect x="8" y="20" width="56" height="30" rx="6" fill="#92400E" stroke="#FBBF24" strokeWidth="2.5" />
                  <path d="M8 22 C8 10 64 10 64 22 Z" fill="#B45309" stroke="#FBBF24" strokeWidth="2.5" />
                  <rect x="31" y="24" width="10" height="14" rx="2" fill="#FDE047" />
                  <circle cx="36" cy="30" r="2.2" fill="#451A03" />
                </svg>
              </motion.div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-300">Rương Báu Cổ Đại</span>
                  <span className="font-mono text-amber-200">{digits.filter((d) => d !== '?').length}/5 mật mã</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {Array.from({ length: 5 }, (_, step) => {
                    const unlocked = digits[step] !== '?';
                    return (
                      <div
                        key={step}
                        className={`h-2 rounded-full transition-colors ${
                          unlocked ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]' : 'bg-slate-700'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. OBSTACLE RUN: 2D Animated Runner Parkour Track */}
          {gameId === 'obstacle-run' && (
            <div className="space-y-3 bg-slate-950/85 rounded-xl p-4 border border-slate-800">
              <div className="relative h-14 bg-slate-900 rounded-lg border border-slate-800 overflow-hidden px-3 flex items-end pb-2">
                {/* Track ground */}
                <div className="absolute inset-x-0 bottom-0 h-2.5 bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-500" />
                {/* Animated Character */}
                <motion.div
                  animate={{
                    left: `${Math.min(86, idx * 16 + (isAnsweredCorrect ? 10 : 0))}%`,
                    y: isAnsweredCorrect ? [0, -24, 0] : isAnsweredWrong ? [0, 4, 0] : [0, -3, 0],
                  }}
                  transition={{ duration: isAnsweredCorrect ? 0.55 : 0.8, repeat: chosen === null ? Infinity : 0 }}
                  className="absolute bottom-2.5 z-10 flex items-center justify-center"
                >
                  <img
                    src={SCENE_IMAGES.owlMascot}
                    alt="Nhân vật vượt chướng ngại"
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border-2 border-amber-300 shadow"
                  />
                </motion.div>

                {/* Obstacles markers */}
                {OBSTACLE_STAGES.map((st, i) => (
                  <div
                    key={st.name}
                    style={{ left: `${14 + i * 15}%` }}
                    className="absolute bottom-2.5 -translate-x-1/2 flex flex-col items-center"
                  >
                    <div
                      className={`w-3.5 h-5 rounded-t-sm transition-opacity ${
                        i < idx ? 'opacity-25 bg-emerald-400' : 'opacity-90'
                      }`}
                      style={i >= idx ? { backgroundColor: st.color } : undefined}
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {OBSTACLE_STAGES.map((stage, i) => (
                  <div
                    key={stage.name}
                    className={`p-2 rounded-lg text-center text-[11px] font-medium border transition-colors ${
                      i < idx
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200'
                        : i === idx
                          ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {i < idx ? `✓ ${stage.name}` : stage.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. MILLIONAIRE: Dramatic Game Show Stage */}
          {gameId === 'millionaire' && (
            <div className="space-y-3 bg-slate-950/85 rounded-xl p-4 border border-amber-500/30">
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {Array.from({ length: 10 }, (_, tierIdx) => {
                  const isSafe = tierIdx === 4 || tierIdx === 9;
                  return (
                    <div
                      key={tierIdx}
                      className={`py-1.5 rounded-lg text-center font-mono text-[11px] font-bold border transition-all ${
                        tierIdx < idx
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : tierIdx === idx
                            ? 'bg-amber-400 border-white text-slate-950 scale-105 shadow'
                            : isSafe
                              ? 'bg-indigo-950 border-amber-400/50 text-amber-300'
                              : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      {tierIdx + 1}
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    disabled={used5050 || chosen !== null}
                    onClick={use5050}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    50:50
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    disabled={usedOwl || chosen !== null}
                    onClick={useAskOwl}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    Hỏi Cú Trí Tuệ
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    disabled={usedSwap || chosen !== null}
                    onClick={useSwapQuestion}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-400 hover:bg-teal-300 text-slate-950 disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    Đổi câu hỏi
                  </motion.button>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-mono font-bold">
                  <Trophy className="w-4 h-4" />
                  Mốc {(idx + 1) * 100}.000 điểm
                </div>
              </div>
            </div>
          )}

          {/* 7. CHALLENGE 60S: Fever Combo Meter */}
          {gameId === 'challenge-60s' && (
            <div className="bg-slate-950/85 rounded-xl p-3.5 border border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-amber-200">
                <Rocket className="w-4 h-4 text-amber-400" />
                <span>Trả lời nhanh liên tiếp để kích hoạt chế độ nhân điểm FEVER!</span>
              </div>
              <div className="w-36 h-2.5 bg-slate-800 rounded-full overflow-hidden shrink-0">
                <motion.div
                  animate={{ width: `${Math.min(100, streak * 25)}%` }}
                  className="h-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Animated Question Card */}
      <motion.div
        key={`${current.id}-${idx}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`bg-white border-2 rounded-2xl p-6 space-y-5 transition-colors ${
          isAnsweredCorrect
            ? 'border-emerald-400'
            : isAnsweredWrong
              ? 'border-rose-300'
              : gameId === 'challenge-60s' && feverMultiplier > 1
                ? 'border-amber-400'
                : 'border-slate-200'
        }`}
      >
        <h3 className="font-display text-xl font-bold text-slate-900 leading-snug">{current.prompt}</h3>

        {showOwlHint && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center gap-3"
          >
            <img
              src={SCENE_IMAGES.owlMascot}
              alt="Cú Trí Tuệ"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-amber-300 shrink-0"
            />
            <div className="flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>Cú Trí Tuệ gợi ý: {current.hint}</span>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {current.options.map((opt, optIdx) => {
            if (eliminated.includes(optIdx)) {
              return (
                <div
                  key={optIdx}
                  className="px-4 py-3.5 rounded-xl border border-dashed border-slate-200 text-slate-300 text-sm"
                >
                  {String.fromCharCode(65 + optIdx)}. (Đã loại bỏ)
                </div>
              );
            }

            const answered = chosen !== null;
            const isCorrect = optIdx === current.correctIndex;
            const isChosen = chosen === optIdx;
            let cls =
              'bg-slate-50 border-slate-200 text-slate-900 hover:border-teal-500 hover:bg-teal-50/50 cursor-pointer';
            if (answered && isCorrect) {
              cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold shadow-sm';
            } else if (isChosen && !isCorrect) {
              cls = 'bg-red-50 border-red-500 text-red-950';
            }

            return (
              <motion.button
                key={opt}
                type="button"
                disabled={answered}
                whileHover={!answered ? { scale: 1.015 } : undefined}
                whileTap={!answered ? { scale: 0.985 } : undefined}
                onClick={() => handleAnswer(optIdx)}
                className={`min-h-[48px] text-left px-4 py-3.5 rounded-xl border-2 text-sm transition-colors flex items-center gap-3 ${cls}`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                    answered && isCorrect
                      ? 'bg-emerald-600 text-white'
                      : isChosen && !isCorrect
                        ? 'bg-red-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {String.fromCharCode(65 + optIdx)}
                </span>
                <span>{opt}</span>
              </motion.button>
            );
          })}
        </div>

        {chosen !== null && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                {chosen === current.correctIndex ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-800 inline-flex items-center gap-1">
                      Tuyệt vời! <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    </span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-red-600" />
                    <span className="text-red-800">
                      Đáp án đúng là {String.fromCharCode(65 + current.correctIndex)}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-slate-600">{current.explanation}</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold rounded-xl whitespace-nowrap shrink-0 shadow-sm"
            >
              {idx + 1 >= deck.length ? 'Xem kết quả' : 'Câu tiếp theo'}
            </motion.button>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
