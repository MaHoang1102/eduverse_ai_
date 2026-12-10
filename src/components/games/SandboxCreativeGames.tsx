import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Eraser,
  Flame,
  FlaskConical,
  Palette,
  Search,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { GAME_IMAGES, SCENE_IMAGES } from '../../constants/catalog.ts';
import type { Question, UserProfile } from '../../types.ts';
import { apiFetch } from '../../utils/api.ts';
import { selectDiverseQuestions } from '../../utils/questionPool.ts';
import { soundFx } from '../../utils/sound.ts';
import type { GameFinishPayload } from './QuizActionGames.tsx';

interface SandboxCreativeGamesProps {
  gameId: string;
  user: UserProfile;
  questions: Question[];
  onUserUpdated: (user: UserProfile) => void;
  onFinish: (payload: GameFinishPayload) => void;
}

function BuildingSvg({ id, unlocked }: { id: string; unlocked: boolean }) {
  const stroke = unlocked ? '#0F766E' : '#94A3B8';
  const fillA = unlocked ? '#14B8A6' : '#E2E8F0';
  const fillB = unlocked ? '#F59E0B' : '#CBD5E1';

  if (id.includes('observatory') || id.includes('thien-van')) {
    return (
      <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
        <path d="M16 28 C16 14 48 14 48 28 Z" fill={fillA} stroke={stroke} strokeWidth="2" />
        <rect x="14" y="28" width="36" height="14" rx="2" fill="#FFFFFF" stroke={stroke} strokeWidth="2" />
        <line x1="38" y1="16" x2="52" y2="8" stroke={fillB} strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id.includes('lab') || id.includes('nang-luong')) {
    return (
      <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
        <rect x="12" y="18" width="40" height="24" rx="3" fill="#FFFFFF" stroke={stroke} strokeWidth="2" />
        <polygon points="16,18 48,18 42,10 22,10" fill={fillB} stroke={stroke} strokeWidth="2" />
        <polygon points="32,21 26,31 32,31 30,39 38,28 32,28" fill={fillA} />
      </svg>
    );
  }
  if (id.includes('garden') || id.includes('sinh-hoc')) {
    return (
      <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
        <rect x="16" y="24" width="32" height="18" rx="4" fill="#FFFFFF" stroke={stroke} strokeWidth="2" />
        <circle cx="26" cy="19" r="9" fill={fillA} />
        <circle cx="38" cy="19" r="9" fill={unlocked ? '#22C55E' : '#CBD5E1'} />
        <rect x="29" y="30" width="6" height="12" fill={fillB} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
      <polygon points="32,8 10,22 54,22" fill={fillB} stroke={stroke} strokeWidth="2" />
      <rect x="14" y="22" width="36" height="20" rx="2" fill="#FFFFFF" stroke={stroke} strokeWidth="2" />
      <rect x="22" y="27" width="6" height="15" fill={fillA} />
      <rect x="36" y="27" width="6" height="15" fill={fillA} />
    </svg>
  );
}

const LAB_MISSIONS = [
  { id: 0, title: 'Nhiệm vụ 1: Tạo dung dịch Axit mạnh (pH ≤ 4)', check: (ph: number) => ph <= 4 },
  { id: 1, title: 'Nhiệm vụ 2: Pha dung dịch Kiềm (pH ≥ 10)', check: (ph: number) => ph >= 10 },
  { id: 2, title: 'Nhiệm vụ 3: Trung hòa an toàn (pH = 7)', check: (ph: number) => ph === 7 },
];

export function SandboxCreativeGames({
  gameId,
  user,
  questions,
  onUserUpdated,
  onFinish,
}: SandboxCreativeGamesProps) {
  // ---------------- 1. KNOWLEDGE CITY ----------------
  const [cityMsg, setCityMsg] = useState<string | null>(null);
  const [cityQIdx, setCityQIdx] = useState(0);
  const [cityChosen, setCityChosen] = useState<number | null>(null);
  const [earnedBricks, setEarnedBricks] = useState(0);
  const [cityStreak, setCityStreak] = useState(0);

  const cityDeck = useMemo(
    () =>
      selectDiverseQuestions(questions, Math.min(12, Math.max(6, questions.length)), {
        recordHistory: gameId === 'knowledge-city',
      }),
    [questions, gameId]
  );

  // ---------------- 2. JUNIOR SCIENTIST ----------------
  const [acidDrops, setAcidDrops] = useState(2);
  const [baseDrops, setBaseDrops] = useState(2);
  const [labMissionIdx, setLabMissionIdx] = useState(0);
  const [labChoice, setLabChoice] = useState<number | null>(null);

  // ---------------- 3. KNOWLEDGE DETECTIVE ----------------
  const detectiveCases = useMemo(() => {
    const picked = selectDiverseQuestions(questions, 4, {
      recordHistory: gameId === 'knowledge-detective',
    });
    if (picked.length >= 3) {
      return picked.map((q, idx) => ({
        clueTitle: `Hồ sơ #${idx + 1}: Manh mối hiện trường`,
        clueDetail: q.hint,
        question: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        exp: q.explanation,
      }));
    }
    return [
      {
        clueTitle: 'Hồ sơ #1: Dấu vết tại Phòng Thí nghiệm',
        clueDetail: 'Chiếc cốc thủy tinh làm giấy quỳ tím chuyển sang màu đỏ tươi.',
        question: 'Dung dịch trong cốc thuộc loại nào?',
        options: ['Dung dịch Axit', 'Dung dịch Bazơ', 'Nước tinh khiết'],
        correctIndex: 0,
        exp: 'Axit làm giấy quỳ tím chuyển sang màu đỏ.',
      },
      {
        clueTitle: 'Hồ sơ #2: Mảnh giấy mật mã Toán học',
        clueDetail: 'Két sắt chỉ mở khi nhập chu vi hình chữ nhật dài 12 cm, rộng 8 cm.',
        question: 'Mật mã chu vi cần nhập là bao nhiêu?',
        options: ['20 cm', '40 cm', '96 cm'],
        correctIndex: 1,
        exp: 'Chu vi = (12 + 8) x 2 = 40 cm.',
      },
      {
        clueTitle: 'Hồ sơ #3: Bản đồ thiên văn',
        clueDetail: 'Hành tinh nằm ngay sát Mặt Trời nhất bị che khuất trên bản đồ.',
        question: 'Tên hành tinh đó là gì?',
        options: ['Sao Kim', 'Sao Thủy', 'Sao Hỏa'],
        correctIndex: 1,
        exp: 'Sao Thủy là hành tinh ở quỹ đạo trong cùng gần Mặt Trời nhất.',
      },
    ];
  }, [questions, gameId]);

  const [caseIdx, setCaseIdx] = useState(0);
  const [clueInspected, setClueInspected] = useState(false);
  const [caseChosen, setCaseChosen] = useState<number | null>(null);
  const [solvedCases, setSolvedCases] = useState(0);

  // ---------------- 4. CREATIVE STUDIO ----------------
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState('#0F766E');
  const [brushSize, setBrushSize] = useState(5);
  const [eraserMode, setEraserMode] = useState(false);
  const [bgTheme, setBgTheme] = useState<'white' | 'sky' | 'space'>('white');
  const [creativeTopic, setCreativeTopic] = useState(
    'Vẽ sơ đồ Vòng tuần hoàn nước hoặc Ngôi nhà năng lượng mặt trời tương lai'
  );
  const [creativeNote, setCreativeNote] = useState('');
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  function fillCanvasBackground(theme: 'white' | 'sky' | 'space') {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    if (theme === 'white') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (theme === 'sky') {
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#BAE6FD');
      grad.addColorStop(0.72, '#E0F2FE');
      grad.addColorStop(0.73, '#86EFAC');
      grad.addColorStop(1, '#22C55E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FDE68A';
      for (let i = 0; i < 28; i += 1) {
        const sx = (i * 137) % canvas.width;
        const sy = (i * 89) % (canvas.height - 40);
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 2) + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  useEffect(() => {
    if (gameId !== 'creative-studio' || !canvasRef.current) return;
    fillCanvasBackground('white');
    historyRef.current = [];
  }, [gameId]);

  // ==================== 1. KNOWLEDGE CITY ====================
  if (gameId === 'knowledge-city') {
    const cityQuestion = cityDeck.length > 0 ? cityDeck[cityQIdx % cityDeck.length] : undefined;
    const unlockedCount = user.cityBuildings.filter((b) => b.unlocked).length;

    async function unlockBuilding(buildingId: string) {
      setCityMsg(null);
      try {
        const res = await apiFetch<{ user: UserProfile; message?: string }>('/api/city/unlock', {
          method: 'POST',
          body: JSON.stringify({ buildingId }),
        });
        soundFx.unlock();
        onUserUpdated(res.user);
        setCityMsg(res.message || 'Mở khóa công trình thành công!');
      } catch (err) {
        soundFx.wrong();
        setCityMsg(err instanceof Error ? err.message : 'Chưa đủ Gạch Tri Thức.');
      }
    }

    function answerCityQ(optIdx: number) {
      if (cityChosen !== null || !cityQuestion) return;
      setCityChosen(optIdx);
      if (optIdx === cityQuestion.correctIndex) {
        const nextStreak = cityStreak + 1;
        setCityStreak(nextStreak);
        if (nextStreak >= 2) soundFx.combo(nextStreak);
        else soundFx.correct();
        setEarnedBricks((b) => b + (nextStreak >= 2 ? 3 : 2));
      } else {
        soundFx.wrong();
        setCityStreak(0);
      }
    }

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="relative h-44 sm:h-52 bg-slate-900">
            <img
              src={SCENE_IMAGES.knowledgeCity}
              alt="Toàn cảnh Thành phố Tri thức EDUVERSE"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/35 to-transparent flex items-end justify-between p-5 text-white gap-4">
              <div>
                <div className="text-xs font-semibold text-amber-300">
                  Tiến độ đô thị: {unlockedCount}/{user.cityBuildings.length} công trình sáng đèn
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold mt-0.5">
                  Thành phố Tri thức của {user.displayName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.victory();
                  onFinish({
                    score: 100 + earnedBricks * 20,
                    correctCount: Math.max(1, Math.floor(earnedBricks / 2)),
                    totalCount: Math.max(1, cityQIdx + 1),
                    summaryText: `Đã thu thập ${earnedBricks} Gạch Tri Thức và phát triển ${unlockedCount} công trình!`,
                  });
                }}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold shrink-0"
              >
                Lưu & Nhận thưởng
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Live Skyline Diorama */}
            <div className="rounded-xl bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-50 border border-sky-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-slate-700">
                  Kho gạch hiện có: <strong className="text-amber-700 font-mono">{user.bricks} gạch</strong> · Phiên này: +
                  <strong className="text-teal-700 font-mono">{earnedBricks} gạch</strong>
                </span>
                {cityStreak >= 2 && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600">
                    <Flame className="w-3.5 h-3.5" /> Chuỗi x{cityStreak} (+3 gạch/câu!)
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 items-end pt-2 border-b-4 border-emerald-500/60 pb-2">
                {user.cityBuildings.map((b) => (
                  <motion.div
                    key={b.id}
                    animate={b.unlocked ? { y: [0, -3, 0] } : {}}
                    transition={{ duration: 2.5, repeat: Infinity }}
                    className={`flex flex-col items-center p-2 rounded-lg transition-opacity ${
                      b.unlocked ? 'opacity-100 bg-white/75 shadow-sm' : 'opacity-45'
                    }`}
                  >
                    <BuildingSvg id={b.id} unlocked={b.unlocked} />
                    <span className="text-[10px] font-semibold text-slate-800 text-center line-clamp-1 mt-1">
                      {b.name}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>

            {cityMsg && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs font-medium text-teal-900"
              >
                {cityMsg}
              </motion.div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {user.cityBuildings.map((b) => (
                <div
                  key={b.id}
                  className={`p-4 rounded-xl border-2 flex flex-col justify-between gap-3 transition-colors ${
                    b.unlocked ? 'bg-teal-50/70 border-teal-300' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <BuildingSvg id={b.id} unlocked={b.unlocked} />
                      <span className="font-mono text-xs text-slate-500">Bậc {b.tier}</span>
                    </div>
                    <div className="font-semibold text-slate-900 mt-2">{b.name}</div>
                    <p className="text-xs text-slate-600 mt-1">{b.description}</p>
                  </div>

                  {b.unlocked ? (
                    <div className="inline-flex items-center gap-1 text-xs font-bold text-teal-800">
                      <CheckCircle2 className="w-4 h-4" />
                      Đã khánh thành
                    </div>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => unlockBuilding(b.id)}
                      className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
                    >
                      Xây ngay ({b.costBricks} gạch)
                    </motion.button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {cityQuestion && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="text-xs font-bold text-teal-800">
              Trả lời câu hỏi để kiếm thêm Gạch Tri Thức (+2 hoặc +3 gạch khi có chuỗi!)
            </div>
            <div className="font-display text-lg font-bold text-slate-900">{cityQuestion.prompt}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cityQuestion.options.map((opt, optIdx) => (
                <button
                  key={opt}
                  type="button"
                  disabled={cityChosen !== null}
                  onClick={() => answerCityQ(optIdx)}
                  className={`text-left px-4 py-2.5 rounded-xl border-2 text-sm transition-colors ${
                    cityChosen !== null && optIdx === cityQuestion.correctIndex
                      ? 'bg-emerald-50 border-emerald-500 font-semibold'
                      : cityChosen === optIdx
                        ? 'bg-red-50 border-red-400'
                        : 'bg-slate-50 border-slate-200 hover:border-teal-500'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {cityChosen !== null && (
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setCityQIdx((i) => i + 1);
                  setCityChosen(null);
                }}
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                Câu tiếp theo
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // ==================== 2. JUNIOR SCIENTIST ====================
  if (gameId === 'junior-scientist') {
    const currentPh = Math.min(13, Math.max(1, 7 + (baseDrops - acidDrops) * 2));
    const phState =
      currentPh < 7
        ? { text: 'Môi trường Axit (Giấy quỳ hóa đỏ)', color: '#EF4444' }
        : currentPh === 7
          ? { text: 'Trung hòa an toàn (pH = 7)', color: '#10B981' }
          : { text: 'Môi trường Kiềm (Giấy quỳ hóa xanh)', color: '#3B82F6' };

    const activeMission = LAB_MISSIONS[labMissionIdx];
    const missionReady = activeMission ? activeMission.check(currentPh) : true;

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="relative h-36 sm:h-44 bg-slate-900">
          <img
            src={SCENE_IMAGES.scienceLab}
            alt="Phòng thí nghiệm ảo Nhà khoa học nhí"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex items-end justify-between p-5 text-white gap-3">
            <div className="flex items-center gap-2.5">
              <FlaskConical className="w-5 h-5 text-emerald-300" />
              <div>
                <div className="text-xs text-emerald-300 font-semibold">Phòng Thí nghiệm Hóa Học Ảo</div>
                <div className="font-display font-bold text-base sm:text-lg">
                  {activeMission ? activeMission.title : 'Hoàn thành báo cáo thí nghiệm!'}
                </div>
              </div>
            </div>
            <span className="font-mono text-xs bg-slate-950/80 px-3 py-1.5 rounded-lg border border-white/15">
              Bước {Math.min(labMissionIdx + 1, 3)}/3
            </span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 bg-slate-900 text-white rounded-2xl p-6 flex flex-col items-center justify-center space-y-3">
              <svg viewBox="0 0 120 110" className="w-32 h-28" aria-hidden="true">
                <path
                  d="M46 14 L74 14 L74 34 L98 88 C100 94 96 100 90 100 L30 100 C24 100 20 94 22 88 L46 34 Z"
                  fill="#1E293B"
                  stroke="#94A3B8"
                  strokeWidth="3"
                />
                <path
                  d="M32 64 L88 64 L96 86 C98 92 94 97 88 97 L32 97 C26 97 22 92 24 86 Z"
                  fill={phState.color}
                  opacity="0.9"
                  style={{ transition: 'fill 0.35s ease' }}
                />
                <motion.circle
                  cx="48"
                  cy="84"
                  r="3"
                  fill="#FFFFFF"
                  animate={{ cy: [88, 66], opacity: [0.85, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                />
                <motion.circle
                  cx="66"
                  cy="80"
                  r="4"
                  fill="#FFFFFF"
                  animate={{ cy: [90, 65], opacity: [0.8, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, delay: 0.4 }}
                />
                <motion.circle
                  cx="58"
                  cy="90"
                  r="2.5"
                  fill="#FFFFFF"
                  animate={{ cy: [92, 68], opacity: [0.9, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: 0.8 }}
                />
                <rect x="82" y="24" width="10" height="46" rx="2" fill="#FDE68A" />
                <rect
                  x="82"
                  y="48"
                  width="10"
                  height="22"
                  rx="2"
                  fill={phState.color}
                  style={{ transition: 'fill 0.35s ease' }}
                />
              </svg>
              <div className="font-mono text-2xl font-bold tabular-nums">pH = {currentPh}</div>
              <div className="text-xs text-center text-slate-200">{phState.text}</div>
            </div>

            <div className="md:col-span-7 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-rose-50 border-2 border-rose-200 space-y-2">
                  <div className="text-xs font-bold text-rose-900">Giọt Axit (Giấm): {acidDrops}</div>
                  <div className="flex gap-2">
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      type="button"
                      onClick={() => {
                        soundFx.splash();
                        setAcidDrops((d) => Math.max(0, d - 1));
                      }}
                      className="flex-1 py-2 rounded-lg bg-white border border-rose-300 text-sm font-bold text-rose-800"
                    >
                      -1 giọt
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      type="button"
                      onClick={() => {
                        soundFx.splash();
                        setAcidDrops((d) => Math.min(6, d + 1));
                      }}
                      className="flex-1 py-2 rounded-lg bg-rose-600 text-white text-sm font-bold"
                    >
                      +1 giọt
                    </motion.button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-sky-50 border-2 border-sky-200 space-y-2">
                  <div className="text-xs font-bold text-sky-900">Giọt Kiềm (Soda): {baseDrops}</div>
                  <div className="flex gap-2">
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      type="button"
                      onClick={() => {
                        soundFx.splash();
                        setBaseDrops((d) => Math.max(0, d - 1));
                      }}
                      className="flex-1 py-2 rounded-lg bg-white border border-sky-300 text-sm font-bold text-sky-800"
                    >
                      -1 giọt
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      type="button"
                      onClick={() => {
                        soundFx.splash();
                        setBaseDrops((d) => Math.min(6, d + 1));
                      }}
                      className="flex-1 py-2 rounded-lg bg-sky-600 text-white text-sm font-bold"
                    >
                      +1 giọt
                    </motion.button>
                  </div>
                </div>
              </div>

              {activeMission && (
                <div
                  className={`p-4 rounded-xl border-2 flex items-center justify-between gap-3 ${
                    missionReady ? 'bg-emerald-50 border-emerald-400' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-semibold text-slate-800">
                    {missionReady ? 'Đạt chuẩn nhiệm vụ!' : 'Hãy thêm/bớt giọt để đạt đúng độ pH yêu cầu.'}
                  </div>
                  <button
                    type="button"
                    disabled={!missionReady}
                    onClick={() => {
                      soundFx.correct();
                      setLabMissionIdx((m) => m + 1);
                    }}
                    className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-xs font-bold shrink-0"
                  >
                    Xác nhận mẫu #{labMissionIdx + 1}
                  </button>
                </div>
              )}
            </div>
          </div>

          {labMissionIdx >= LAB_MISSIONS.length && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-xl bg-amber-50 border-2 border-amber-300 space-y-3"
            >
              <div className="font-bold text-slate-900">
                Báo cáo kết thúc thí nghiệm: Khi số giọt Axit bằng số giọt Kiềm tương đương, dung dịch có pH bằng bao nhiêu?
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {['pH = 3 (Axit)', 'pH = 7 (Trung tính)', 'pH = 12 (Kiềm)'].map((opt, optIdx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setLabChoice(optIdx);
                      if (optIdx === 1) {
                        soundFx.victory();
                        onFinish({
                          score: 180,
                          correctCount: 4,
                          totalCount: 4,
                          summaryText: 'Hoàn thành xuất sắc 3 nhiệm vụ pha chế Lab & báo cáo pH = 7!',
                        });
                      } else {
                        soundFx.wrong();
                      }
                    }}
                    className={`px-4 py-2.5 rounded-xl border-2 text-sm text-left font-medium ${
                      labChoice === optIdx
                        ? optIdx === 1
                          ? 'bg-emerald-100 border-emerald-500 font-bold'
                          : 'bg-red-100 border-red-400'
                        : 'bg-white border-slate-200 hover:border-teal-500'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    );
  }

  // ==================== 3. KNOWLEDGE DETECTIVE ====================
  if (gameId === 'knowledge-detective') {
    const activeCase = detectiveCases[caseIdx];
    const solvedThis = caseChosen !== null && caseChosen === activeCase.correctIndex;

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="relative h-36 sm:h-44 bg-slate-900">
          <img
            src={GAME_IMAGES['knowledge-detective']}
            alt="Bàn điều tra Thám tử kiến thức"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex items-end justify-between p-5 text-white gap-4">
            <div className="flex items-center gap-2.5">
              <Search className="w-5 h-5 text-amber-300" />
              <span className="font-display font-bold text-base sm:text-lg">
                Thám tử Kiến thức · Hồ sơ {caseIdx + 1}/{detectiveCases.length}
              </span>
            </div>
            <span className="font-mono text-xs bg-slate-950/80 px-3 py-1 rounded-lg border border-white/15">
              Đã phá án: {solvedCases}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5 relative">
          {!clueInspected ? (
            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => {
                soundFx.unlock();
                setClueInspected(true);
              }}
              className="w-full p-5 rounded-xl bg-amber-50 border-2 border-dashed border-amber-400 text-left flex items-center justify-between gap-4 hover:bg-amber-100/60"
            >
              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-900">{activeCase.clueTitle} (Đang niêm phong)</div>
                <p className="text-sm text-amber-800">Bấm để dùng Kính lúp soi manh mối hiện trường!</p>
              </div>
              <div className="w-11 h-11 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Search className="w-5 h-5" />
              </div>
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 rounded-xl bg-amber-50 border-2 border-amber-300 space-y-1 relative"
            >
              <div className="text-xs font-bold text-amber-900">{activeCase.clueTitle}</div>
              <p className="text-sm text-amber-950">{activeCase.clueDetail}</p>
              {solvedThis && (
                <motion.span
                  initial={{ scale: 1.6, opacity: 0, rotate: -12 }}
                  animate={{ scale: 1, opacity: 1, rotate: -6 }}
                  className="inline-block mt-2 px-3 py-0.5 border-2 border-emerald-600 text-emerald-700 font-mono text-xs font-bold rounded"
                >
                  ĐÃ PHÁ ÁN ✓
                </motion.span>
              )}
            </motion.div>
          )}

          <div className="font-display text-lg font-bold text-slate-900">{activeCase.question}</div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {activeCase.options.map((opt, optIdx) => (
              <motion.button
                key={opt}
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={caseChosen !== null}
                onClick={() => {
                  setCaseChosen(optIdx);
                  if (optIdx === activeCase.correctIndex) {
                    soundFx.correct();
                    setSolvedCases((s) => s + 1);
                  } else {
                    soundFx.wrong();
                  }
                }}
                className={`px-4 py-3 rounded-xl border-2 text-sm text-left transition-colors ${
                  caseChosen !== null && optIdx === activeCase.correctIndex
                    ? 'bg-emerald-50 border-emerald-500 font-bold'
                    : caseChosen === optIdx
                      ? 'bg-red-50 border-red-400'
                      : 'bg-slate-50 border-slate-200 hover:border-teal-500'
                }`}
              >
                {opt}
              </motion.button>
            ))}
          </div>

          {caseChosen !== null && (
            <div className="flex items-center justify-between gap-4 pt-2">
              <span className="text-xs text-slate-600">{activeCase.exp}</span>
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  if (caseIdx + 1 >= detectiveCases.length) {
                    soundFx.victory();
                    onFinish({
                      score: solvedCases * 45,
                      correctCount: solvedCases,
                      totalCount: detectiveCases.length,
                      summaryText: `Thám tử đã phá án thành công (${solvedCases}/${detectiveCases.length} manh mối)!`,
                    });
                  } else {
                    setCaseIdx((i) => i + 1);
                    setCaseChosen(null);
                    setClueInspected(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shrink-0"
              >
                {caseIdx + 1 >= detectiveCases.length ? 'Khép hồ sơ vụ án' : 'Manh mối tiếp theo'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== 4. CREATIVE STUDIO ====================
  function pushUndoSnapshot() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyRef.current = [...historyRef.current.slice(-14), ctx.getImageData(0, 0, canvas.width, canvas.height)];
  }

  function handleUndo() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const prev = historyRef.current.pop();
    if (canvas && ctx && prev) {
      soundFx.click();
      ctx.putImageData(prev, 0, 0);
    }
  }

  function getPointerCoords(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function handlePointerDown(e: PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    pushUndoSnapshot();
    const { x, y } = getPointerCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = eraserMode ? (bgTheme === 'space' ? '#0F172A' : '#FFFFFF') : brushColor;
    ctx.lineWidth = eraserMode ? brushSize * 2.5 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setDrawing(true);
  }

  function handlePointerMove(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPointerCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function stampSticker(kind: 'sun' | 'tree' | 'planet' | 'house' | 'rocket' | 'star') {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    pushUndoSnapshot();
    soundFx.unlock();
    const x = 110 + Math.random() * (canvas.width - 220);
    const y = 75 + Math.random() * (canvas.height - 150);

    ctx.save();
    if (kind === 'sun') {
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      for (let a = 0; a < 8; a += 1) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ang) * 28, y + Math.sin(ang) * 28);
        ctx.lineTo(x + Math.cos(ang) * 38, y + Math.sin(ang) * 38);
        ctx.stroke();
      }
    } else if (kind === 'tree') {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(x - 6, y + 6, 12, 26);
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(x, y - 4, 24, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'planet') {
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y, 36, 10, -0.3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'rocket') {
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.moveTo(x, y - 28);
      ctx.lineTo(x - 14, y + 8);
      ctx.lineTo(x + 14, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(x, y - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 8);
      ctx.lineTo(x, y + 26);
      ctx.lineTo(x + 8, y + 8);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'star') {
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const outerAng = ((i * 72 - 90) * Math.PI) / 180;
        const innerAng = (((i * 72 + 36) - 90) * Math.PI) / 180;
        const ox = x + Math.cos(outerAng) * 22;
        const oy = y + Math.sin(outerAng) * 22;
        const ix = x + Math.cos(innerAng) * 9;
        const iy = y + Math.sin(innerAng) * 9;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(x - 24, y, 48, 32);
      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.moveTo(x - 30, y);
      ctx.lineTo(x, y - 24);
      ctx.lineTo(x + 30, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(x - 7, y + 12, 14, 20);
    }
    ctx.restore();
  }

  function clearCanvas() {
    pushUndoSnapshot();
    soundFx.click();
    fillCanvasBackground(bgTheme);
  }

  async function askAiFeedback() {
    setLoadingAi(true);
    try {
      const dataUrl = canvasRef.current?.toDataURL('image/png');
      const res = await apiFetch<{ reply: string }>('/api/ai/tutor', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'creative_feedback',
          level: user.level,
          subject: 'Nghệ thuật & Sáng tạo',
          question: `Đề tài: ${creativeTopic}. Thuyết minh của học sinh: ${
            creativeNote || 'Em đã vẽ minh họa ý tưởng trên bảng vẽ.'
          }`,
          imageBase64: dataUrl,
          imageMimeType: 'image/png',
        }),
      });
      setAiFeedback(res.reply);
    } catch (err) {
      setAiFeedback(err instanceof Error ? err.message : 'Chưa thể kết nối AI Gia sư.');
    } finally {
      setLoadingAi(false);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="relative h-28 sm:h-36 bg-slate-900">
        <img
          src={GAME_IMAGES['creative-studio']}
          alt="Xưởng sáng tạo không giới hạn"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex items-end p-5 text-white">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-amber-300" />
            <span className="font-display font-bold text-base sm:text-lg">
              Xưởng Sáng tạo · Bảng vẽ Phép thuật & Sticker
            </span>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={creativeTopic}
            onChange={(e) => setCreativeTopic(e.target.value)}
            className="text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5"
          >
            <option value="Vẽ sơ đồ Vòng tuần hoàn nước hoặc Ngôi nhà năng lượng mặt trời tương lai">
              Đề tài: Ngôi nhà Năng lượng Mặt Trời / Vòng tuần hoàn nước
            </option>
            <option value="Thiết kế nhân vật Robot dọn rác đại dương">Đề tài: Robot bảo vệ đại dương xanh</option>
            <option value="Minh họa một cảnh đẹp quê hương Việt Nam">Đề tài: Cảnh đẹp quê hương Việt Nam</option>
            <option value="Khám phá hệ Mặt Trời và tên lửa vũ trụ">Đề tài: Tàu vũ trụ khám phá hành tinh</option>
          </select>

          <div className="flex flex-wrap items-center gap-2">
            {(['white', 'sky', 'space'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  pushUndoSnapshot();
                  soundFx.click();
                  setBgTheme(t);
                  fillCanvasBackground(t);
                }}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                  bgTheme === t ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {t === 'white' ? 'Nền trắng' : t === 'sky' ? 'Nền trời' : 'Vũ trụ'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            {['#0F766E', '#D97706', '#2563EB', '#DC2626', '#7C3AED', '#EC4899', '#16A34A', '#0F172A'].map(
              (color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    setEraserMode(false);
                    setBrushColor(color);
                  }}
                  aria-label={`Chọn màu ${color}`}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    !eraserMode && brushColor === color ? 'border-slate-900 scale-115' : 'border-white'
                  }`}
                  style={{ backgroundColor: color }}
                />
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { size: 3, label: 'Mảnh' },
              { size: 7, label: 'Vừa' },
              { size: 14, label: 'Đậm' },
            ].map((b) => (
              <button
                key={b.size}
                type="button"
                onClick={() => setBrushSize(b.size)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                  brushSize === b.size ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {b.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setEraserMode((e) => !e)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                eraserMode ? 'bg-amber-400 text-slate-950 border-amber-500' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              Tẩy
            </button>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Hoàn tác
            </button>
            <button
              type="button"
              onClick={clearCanvas}
              className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Xóa bảng
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Chèn Sticker sinh động:</span>
          {[
            { id: 'sun' as const, label: 'Mặt Trời' },
            { id: 'tree' as const, label: 'Cây Xanh' },
            { id: 'planet' as const, label: 'Hành Tinh' },
            { id: 'house' as const, label: 'Ngôi Nhà' },
            { id: 'rocket' as const, label: 'Tên Lửa' },
            { id: 'star' as const, label: 'Ngôi Sao' },
          ].map((s) => (
            <motion.button
              key={s.id}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => stampSticker(s.id)}
              className="px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:border-teal-500 text-xs font-semibold text-slate-700"
            >
              + {s.label}
            </motion.button>
          ))}
        </div>

        <canvas
          ref={canvasRef}
          width={800}
          height={340}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDrawing(false)}
          onPointerLeave={() => setDrawing(false)}
          className="w-full h-64 sm:h-80 border-2 border-slate-300 rounded-xl bg-white touch-none cursor-crosshair"
        />

        <div className="space-y-3">
          <label className="block text-xs font-medium text-slate-700">Thuyết minh ý tưởng sáng tạo của em</label>
          <textarea
            rows={2}
            value={creativeNote}
            onChange={(e) => setCreativeNote(e.target.value)}
            placeholder="Mô tả bức vẽ hoặc câu chuyện ngắn của em..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={loadingAi}
              onClick={askAiFeedback}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              <Sparkles className="w-4 h-4" />
              {loadingAi ? 'Cú Trí Tuệ đang xem tranh...' : 'Nhờ AI Gia sư nhận xét tranh'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.victory();
                onFinish({
                  score: 140,
                  correctCount: 1,
                  totalCount: 1,
                  summaryText: 'Tác phẩm sáng tạo của em đã được lưu nhận thưởng +100 XP!',
                });
              }}
              className="px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
            >
              Nộp tác phẩm & Nhận XP
            </button>
          </div>

          {aiFeedback && (
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-sm text-indigo-950 flex items-start gap-3 whitespace-pre-line">
              <img
                src={SCENE_IMAGES.owlMascot}
                alt="Cú Trí Tuệ nhận xét"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-indigo-300 shrink-0"
              />
              <div>{aiFeedback}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
