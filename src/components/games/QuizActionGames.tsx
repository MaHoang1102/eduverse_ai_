import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Heart, Lightbulb, Shield, Timer, Zap } from 'lucide-react';
import { GAME_IMAGES, SCENE_IMAGES } from '../../constants/catalog.ts';
import type { Question } from '../../types.ts';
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

function RaceCarSvg({ color, accent }: { color: string; accent: string }) {
  return (
    <svg viewBox="0 0 64 32" className="w-11 h-6 drop-shadow" aria-hidden="true">
      <path d="M8 20 L16 11 L38 11 L52 17 L58 20 L56 24 L8 24 Z" fill={color} />
      <path d="M20 12 L34 12 L40 17 L18 17 Z" fill={accent} />
      <circle cx="18" cy="24" r="5" fill="#0F172A" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="46" cy="24" r="5" fill="#0F172A" stroke="#CBD5E1" strokeWidth="2" />
    </svg>
  );
}

export function QuizActionGames({ gameId, difficulty, questions, onFinish }: QuizActionGamesProps) {
  const deck = useMemo(() => {
    const preferred = questions.filter((q) => q.difficulty === difficulty);
    const pool = preferred.length >= 6 ? preferred : [...preferred, ...questions.filter((q) => q.difficulty !== difficulty)];
    const count = gameId === 'millionaire' ? 10 : gameId === 'challenge-60s' ? Math.min(12, pool.length) : 6;
    const out: Question[] = [];
    for (let i = 0; i < count; i += 1) {
      out.push(pool[i % pool.length]);
    }
    return out;
  }, [questions, difficulty, gameId]);

  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [playerDist, setPlayerDist] = useState(0);
  const [cometDist, setCometDist] = useState(10);
  const [flashDist, setFlashDist] = useState(5);
  const [shieldPct, setShieldPct] = useState(100);
  const [digits, setDigits] = useState<string[]>(['?', '?', '?', '?', '?']);
  const [timeLeft, setTimeLeft] = useState(60);
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [used5050, setUsed5050] = useState(false);
  const [usedOwl, setUsedOwl] = useState(false);
  const [usedSwap, setUsedSwap] = useState(false);
  const [showOwlHint, setShowOwlHint] = useState(false);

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
        summaryText: `Hết 60 giây! Em đã trả lời đúng ${correctCount} câu với tổng ${score} điểm.`,
      });
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameId, timeLeft, score, correctCount, idx, onFinish]);

  function handleAnswer(optionIdx: number) {
    if (chosen !== null || !current) return;
    setChosen(optionIdx);

    if (optionIdx === current.correctIndex) {
      soundFx.correct();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      const basePts = difficulty === 'hard' ? 30 : difficulty === 'medium' ? 20 : 15;
      const pts = basePts * (gameId === 'challenge-60s' && nextStreak >= 3 ? 2 : 1);
      setScore((s) => s + pts);

      if (gameId === 'knowledge-race') {
        setPlayerDist((p) => Math.min(100, p + 20));
        setCometDist((c) => Math.min(95, c + 12));
        setFlashDist((f) => Math.min(95, f + 15));
      }
      if (gameId === 'treasure-hunt') {
        const secretDigits = ['7', '3', '9', '2', '5'];
        setDigits((prev) => prev.map((d, i) => (i === idx % 5 ? secretDigits[i] : d)));
      }
      if (gameId === 'arena-duel' && Math.random() > 0.55) {
        setAiScore((a) => a + 15);
      }
    } else {
      soundFx.wrong();
      setStreak(0);
      if (gameId === 'obstacle-run') setHearts((h) => Math.max(0, h - 1));
      if (gameId === 'save-planet') setShieldPct((s) => Math.max(0, s - 30));
      if (gameId === 'arena-duel') setAiScore((a) => a + 20);
      if (gameId === 'knowledge-race') {
        setCometDist((c) => Math.min(95, c + 18));
        setFlashDist((f) => Math.min(95, f + 14));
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
            ? `Chiến thắng Đấu trường! Bạn ${score} điểm vs Đối thủ AI ${aiScore} điểm.`
            : `Kết thúc Đấu trường: Bạn ${score} điểm vs Đối thủ AI ${aiScore} điểm.`;
      } else if (gameId === 'millionaire' && millionaireStopped) {
        summaryText = `Dừng bước tại câu ${idx + 1}. Bạn đạt mốc ${score} điểm!`;
      } else if (gameId === 'treasure-hunt') {
        summaryText = `Hoàn thành hành trình Kho báu với mã số mở được: ${digits.join(' - ')}.`;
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
    }
  }

  if (!current) return null;

  return (
    <div className="space-y-6">
      <div className="relative bg-slate-900 text-white rounded-2xl overflow-hidden border border-slate-800">
        <img
          src={sceneImage}
          alt="Bối cảnh trò chơi"
          referrerPolicy="no-referrer"
          className="w-full h-36 sm:h-44 object-cover"
        />
        <div className="absolute inset-x-0 top-0 h-36 sm:h-44 bg-gradient-to-t from-slate-900 via-slate-900/55 to-slate-950/35" />

        <div className="relative p-5 -mt-14 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="font-mono text-xs sm:text-sm tabular-nums bg-slate-950/80 backdrop-blur px-3 py-1.5 rounded-lg border border-white/10">
              Câu {idx + 1}/{deck.length} · Điểm: <span className="text-amber-300 font-bold">{score}</span>
              {streak >= 2 && <span className="ml-3 text-emerald-300">Chuỗi x{streak}</span>}
            </div>

            {gameId === 'obstacle-run' && (
              <div className="flex items-center gap-1.5 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-white/10">
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`w-5 h-5 ${i < hearts ? 'text-rose-400 fill-rose-400' : 'text-slate-600'}`}
                  />
                ))}
              </div>
            )}

            {gameId === 'save-planet' && (
              <div className="flex items-center gap-2 text-xs font-mono bg-slate-950/80 px-3 py-1.5 rounded-lg border border-white/10">
                <Shield className="w-4 h-4 text-sky-400" />
                <span>Lá chắn Trái Đất: {shieldPct}%</span>
              </div>
            )}

            {gameId === 'challenge-60s' && (
              <div className="flex items-center gap-2.5 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-white/10">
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
                    strokeDashoffset={94.2 - (94.2 * timeLeft) / 60}
                  />
                </svg>
                <div className="flex items-center gap-1.5 font-mono text-base font-bold text-amber-300 tabular-nums">
                  <Timer className="w-4 h-4" />
                  <span>{timeLeft}s</span>
                </div>
              </div>
            )}

            {gameId === 'treasure-hunt' && (
              <div className="flex items-center gap-1.5 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-amber-400/30">
                {digits.map((d, i) => (
                  <span
                    key={i}
                    className={`w-7 h-8 rounded border flex items-center justify-center font-mono text-sm font-bold ${
                      d === '?'
                        ? 'border-slate-600 bg-slate-800 text-slate-400'
                        : 'border-amber-400 bg-amber-400 text-slate-950'
                    }`}
                  >
                    {d}
                  </span>
                ))}
              </div>
            )}
          </div>

          {gameId === 'arena-duel' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="bg-slate-800/90 border border-teal-500/40 rounded-xl p-3 flex items-center gap-3">
                <img
                  src={SCENE_IMAGES.owlMascot}
                  alt="Đội bạn"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover border border-teal-400 shrink-0"
                />
                <div>
                  <div className="text-xs text-teal-300">Bạn (Chiến binh Tri thức)</div>
                  <div className="font-mono text-xl font-bold tabular-nums">{score} điểm</div>
                </div>
              </div>
              <div className="bg-slate-800/90 border border-rose-500/40 rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-rose-300">Đối thủ AI (Robot Alpha)</div>
                  <div className="font-mono text-xl font-bold tabular-nums">{aiScore} điểm</div>
                </div>
                <svg viewBox="0 0 64 64" className="w-12 h-12 rounded-xl bg-slate-900 p-1.5 border border-rose-400/50 shrink-0" aria-hidden="true">
                  <rect x="16" y="18" width="32" height="28" rx="8" fill="#38BDF8" />
                  <circle cx="26" cy="30" r="4" fill="#0F172A" />
                  <circle cx="38" cy="30" r="4" fill="#0F172A" />
                  <rect x="24" y="38" width="16" height="4" rx="2" fill="#0F172A" />
                  <line x1="32" y1="8" x2="32" y2="18" stroke="#F43F5E" strokeWidth="3" />
                  <circle cx="32" cy="8" r="4" fill="#F43F5E" />
                </svg>
              </div>
            </div>
          )}

          {gameId === 'knowledge-race' && (
            <div className="space-y-3 bg-slate-950/75 rounded-xl p-4 border border-slate-800 text-xs">
              {[
                { label: 'Xe của bạn', dist: playerDist, color: '#14B8A6', accent: '#99F6E4', textCls: 'text-teal-300' },
                { label: 'Xe Sao Băng', dist: cometDist, color: '#F59E0B', accent: '#FDE68A', textCls: 'text-amber-300' },
                { label: 'Xe Tia Chớp', dist: flashDist, color: '#38BDF8', accent: '#BAE6FD', textCls: 'text-sky-300' },
              ].map((car) => (
                <div key={car.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className={`${car.textCls} font-semibold`}>{car.label}</span>
                    <span className="font-mono tabular-nums">{car.dist}%</span>
                  </div>
                  <div className="relative h-8 bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex items-center px-2">
                    <div className="absolute inset-x-3 border-t border-dashed border-slate-600" />
                    <div
                      className="relative z-10 transition-all duration-300"
                      style={{ marginLeft: `calc(${Math.min(86, car.dist)}% )` }}
                    >
                      <RaceCarSvg color={car.color} accent={car.accent} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {gameId === 'save-planet' && (
            <div className="bg-slate-950/75 rounded-xl p-4 border border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0" aria-hidden="true">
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
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-sky-300">Trạm Lá Chắn Địa Cầu</div>
                  <div className="text-xs text-slate-300">
                    Đợt thiên thạch {idx + 1}/{deck.length} · Năng lượng khiên {shieldPct}%
                  </div>
                </div>
              </div>
              <div className="w-28 h-2.5 bg-slate-800 rounded-full overflow-hidden shrink-0">
                <div
                  className={`h-full transition-all ${shieldPct > 40 ? 'bg-sky-400' : 'bg-rose-500'}`}
                  style={{ width: `${shieldPct}%` }}
                />
              </div>
            </div>
          )}

          {gameId === 'treasure-hunt' && (
            <div className="bg-slate-950/75 rounded-xl p-4 border border-amber-500/30 flex items-center gap-4">
              <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0" aria-hidden="true">
                <rect x="8" y="20" width="56" height="30" rx="6" fill="#92400E" stroke="#FBBF24" strokeWidth="2.5" />
                <path d="M8 22 C8 10 64 10 64 22 Z" fill="#B45309" stroke="#FBBF24" strokeWidth="2.5" />
                <rect x="31" y="24" width="10" height="14" rx="2" fill="#FDE047" />
                <circle cx="36" cy="30" r="2.2" fill="#451A03" />
              </svg>
              <div className="text-xs text-amber-200 space-y-0.5">
                <div className="font-semibold text-amber-300">Rương Báu Cổ Đại</div>
                <div>
                  Đã mở {digits.filter((d) => d !== '?').length}/5 chữ số mật mã để mở khóa kho báu tri thức.
                </div>
              </div>
            </div>
          )}

          {gameId === 'obstacle-run' && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
              {['Hố sâu', 'Cầu treo', 'Hang đá', 'Rừng rậm', 'Dốc cao', 'Đỉnh vinh quang'].map((stage, i) => (
                <div
                  key={stage}
                  className={`p-2 rounded-lg text-center text-[11px] font-medium border ${
                    i < idx
                      ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200'
                      : i === idx
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {stage}
                </div>
              ))}
            </div>
          )}

          {gameId === 'millionaire' && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: 10 }, (_, tierIdx) => (
                  <div
                    key={tierIdx}
                    className={`py-1 rounded text-center font-mono text-[10px] font-bold ${
                      tierIdx < idx
                        ? 'bg-emerald-600 text-white'
                        : tierIdx === idx
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {tierIdx + 1}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={used5050 || chosen !== null}
                    onClick={use5050}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    50:50
                  </button>
                  <button
                    type="button"
                    disabled={usedOwl || chosen !== null}
                    onClick={useAskOwl}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-400 text-slate-950 disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    Hỏi Cú Trí Tuệ
                  </button>
                  <button
                    type="button"
                    disabled={usedSwap || chosen !== null}
                    onClick={useSwapQuestion}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-400 text-slate-950 disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    Đổi câu hỏi
                  </button>
                </div>
                <div className="text-xs text-amber-300 font-mono">Bậc thưởng: {(idx + 1) * 100}.000 điểm tri thức</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <h3 className="font-display text-xl font-bold text-slate-900 leading-snug">{current.prompt}</h3>

        {showOwlHint && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center gap-3">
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
          </div>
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
            let cls = 'bg-slate-50 border-slate-200 text-slate-900 hover:border-teal-500 hover:bg-teal-50/40';
            if (answered && isCorrect) {
              cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
            } else if (isChosen && !isCorrect) {
              cls = 'bg-red-50 border-red-500 text-red-950';
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={answered}
                onClick={() => handleAnswer(optIdx)}
                className={`text-left px-4 py-3.5 rounded-xl border text-sm transition-colors ${cls}`}
              >
                <span className="font-mono font-semibold mr-2">{String.fromCharCode(65 + optIdx)}.</span>
                {opt}
              </button>
            );
          })}
        </div>

        {chosen !== null && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                {chosen === current.correctIndex ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-800">Chính xác! +10 XP</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-red-600" />
                    <span className="text-red-800">
                      Chưa chính xác · Đáp án đúng là {String.fromCharCode(65 + current.correctIndex)}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-slate-600">{current.explanation}</p>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
            >
              {idx + 1 >= deck.length ? 'Xem kết quả' : 'Câu tiếp theo'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
