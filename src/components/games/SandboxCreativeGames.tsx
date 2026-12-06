import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { CheckCircle2, Eraser, Palette, Search, Sparkles } from 'lucide-react';
import { GAME_IMAGES, SCENE_IMAGES } from '../../constants/catalog.ts';
import type { Question, UserProfile } from '../../types.ts';
import { apiFetch } from '../../utils/api.ts';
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

export function SandboxCreativeGames({
  gameId,
  user,
  questions,
  onUserUpdated,
  onFinish,
}: SandboxCreativeGamesProps) {
  const [cityMsg, setCityMsg] = useState<string | null>(null);
  const [cityQIdx, setCityQIdx] = useState(0);
  const [cityChosen, setCityChosen] = useState<number | null>(null);
  const [earnedBricks, setEarnedBricks] = useState(0);

  const [acidDrops, setAcidDrops] = useState(2);
  const [baseDrops, setBaseDrops] = useState(2);
  const [labChoice, setLabChoice] = useState<number | null>(null);

  const detectiveCases =
    questions.length >= 3
      ? questions.slice(0, 4).map((q, idx) => ({
          clueTitle: `Manh mối ${idx + 1}: Hồ sơ kiến thức`,
          clueDetail: q.hint,
          question: q.prompt,
          options: q.options,
          correctIndex: q.correctIndex,
          exp: q.explanation,
        }))
      : [
          {
            clueTitle: 'Manh mối 1: Dấu vết tại Phòng Thí nghiệm',
            clueDetail: 'Chiếc cốc thủy tinh làm giấy quỳ tím chuyển sang màu đỏ tươi.',
            question: 'Dung dịch trong cốc thuộc loại nào?',
            options: ['Dung dịch Axit', 'Dung dịch Bazơ', 'Nước tinh khiết'],
            correctIndex: 0,
            exp: 'Axit làm giấy quỳ tím chuyển sang màu đỏ.',
          },
          {
            clueTitle: 'Manh mối 2: Mảnh giấy mật mã Toán học',
            clueDetail: 'Két sắt chỉ mở khi nhập chu vi hình chữ nhật dài 12 cm, rộng 8 cm.',
            question: 'Mật mã chu vi cần nhập là bao nhiêu?',
            options: ['20 cm', '40 cm', '96 cm'],
            correctIndex: 1,
            exp: 'Chu vi = (12 + 8) x 2 = 40 cm.',
          },
          {
            clueTitle: 'Manh mối 3: Bản đồ thiên văn',
            clueDetail: 'Hành tinh nằm ngay sát Mặt Trời nhất bị che khuất trên bản đồ.',
            question: 'Tên hành tinh đó là gì?',
            options: ['Sao Kim', 'Sao Thủy', 'Sao Hỏa'],
            correctIndex: 1,
            exp: 'Sao Thủy là hành tinh ở quỹ đạo trong cùng gần Mặt Trời nhất.',
          },
        ];

  const [caseIdx, setCaseIdx] = useState(0);
  const [caseChosen, setCaseChosen] = useState<number | null>(null);
  const [solvedCases, setSolvedCases] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState('#0F766E');
  const [creativeTopic, setCreativeTopic] = useState(
    'Vẽ sơ đồ Vòng tuần hoàn nước hoặc Ngôi nhà năng lượng mặt trời tương lai'
  );
  const [creativeNote, setCreativeNote] = useState('');
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    if (gameId !== 'creative-studio' || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }, [gameId]);

  if (gameId === 'knowledge-city') {
    const cityQuestion = questions[cityQIdx % questions.length];

    async function unlockBuilding(buildingId: string) {
      setCityMsg(null);
      try {
        const res = await apiFetch<{ user: UserProfile; message?: string }>('/api/city/unlock', {
          method: 'POST',
          body: JSON.stringify({ buildingId }),
        });
        soundFx.victory();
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
        soundFx.correct();
        setEarnedBricks((b) => b + 2);
      } else {
        soundFx.wrong();
      }
    }

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <img
            src={SCENE_IMAGES.knowledgeCity}
            alt="Toàn cảnh Thành phố Tri thức EDUVERSE"
            referrerPolicy="no-referrer"
            className="w-full h-44 sm:h-52 object-cover border-b border-slate-100"
          />
          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Bản đồ Thành phố Tri thức của {user.displayName}
                </h3>
                <p className="text-xs text-slate-600">
                  Hiện có <span className="font-mono font-bold text-amber-700">{user.bricks} Gạch Tri Thức</span> (thưởng
                  thêm +{earnedBricks} gạch khi kết thúc phiên chơi).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onFinish({
                    score: 100 + earnedBricks * 20,
                    correctCount: Math.max(1, Math.floor(earnedBricks / 2)),
                    totalCount: Math.max(1, cityQIdx + 1),
                    summaryText: `Đã thu thập ${earnedBricks} Gạch Tri Thức và phát triển thành phố!`,
                  })
                }
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Lưu & Hoàn thành phiên
              </button>
            </div>

            {cityMsg && (
              <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-teal-900">{cityMsg}</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {user.cityBuildings.map((b) => (
                <div
                  key={b.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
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
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800">
                      <CheckCircle2 className="w-4 h-4" />
                      Đã xây dựng
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => unlockBuilding(b.id)}
                      className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
                    >
                      Xây ngay ({b.costBricks} gạch)
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {cityQuestion && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="text-xs font-semibold text-teal-800">Trả lời câu hỏi để tích lũy thêm Gạch Tri Thức</div>
            <div className="font-display text-lg font-bold text-slate-900">{cityQuestion.prompt}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cityQuestion.options.map((opt, optIdx) => (
                <button
                  key={opt}
                  type="button"
                  disabled={cityChosen !== null}
                  onClick={() => answerCityQ(optIdx)}
                  className={`text-left px-4 py-2.5 rounded-lg border text-sm ${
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
                  setCityQIdx((i) => i + 1);
                  setCityChosen(null);
                }}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold"
              >
                Câu tiếp theo
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  if (gameId === 'junior-scientist') {
    const currentPh = Math.min(13, Math.max(1, 7 + (baseDrops - acidDrops)));
    const phState =
      currentPh < 7
        ? { text: 'Môi trường Axit (Giấy quỳ hóa đỏ)', color: '#EF4444' }
        : currentPh === 7
          ? { text: 'Trung hòa an toàn (pH = 7)', color: '#10B981' }
          : { text: 'Môi trường Kiềm (Giấy quỳ hóa xanh)', color: '#3B82F6' };

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <img
          src={SCENE_IMAGES.scienceLab}
          alt="Phòng thí nghiệm ảo Nhà khoa học nhí"
          referrerPolicy="no-referrer"
          className="w-full h-36 sm:h-44 object-cover border-b border-slate-100"
        />
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 bg-slate-900 text-white rounded-2xl p-6 flex flex-col items-center justify-center space-y-3">
              <svg viewBox="0 0 120 110" className="w-28 h-24" aria-hidden="true">
                <path
                  d="M46 14 L74 14 L74 34 L98 88 C100 94 96 100 90 100 L30 100 C24 100 20 94 22 88 L46 34 Z"
                  fill="#1E293B"
                  stroke="#94A3B8"
                  strokeWidth="3"
                />
                <path
                  d="M32 64 L88 64 L96 86 C98 92 94 97 88 97 L32 97 C26 97 22 92 24 86 Z"
                  fill={phState.color}
                  opacity="0.88"
                />
                <circle cx="48" cy="82" r="3" fill="#FFFFFF" opacity="0.7" />
                <circle cx="66" cy="76" r="4" fill="#FFFFFF" opacity="0.6" />
                <circle cx="58" cy="88" r="2.5" fill="#FFFFFF" opacity="0.8" />
                <rect x="82" y="24" width="10" height="46" rx="2" fill="#FDE68A" />
                <rect x="82" y="48" width="10" height="22" rx="2" fill={phState.color} />
              </svg>
              <div className="font-mono text-2xl font-bold tabular-nums">pH = {currentPh}</div>
              <div className="text-xs text-center text-slate-200">{phState.text}</div>
            </div>

            <div className="md:col-span-7 space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Nhiệm vụ Phòng Lab: Điều chế dung dịch trung hòa pH = 7
              </h3>
              <p className="text-sm text-slate-600">
                Thay đổi số giọt dung dịch Giấm (Axit) và Baking Soda (Kiềm) trong bình nghiệm để đạt trạng thái trung tính
                an toàn pH = 7.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
                  <div className="text-xs font-medium text-rose-900">Giọt Axit (Giấm): {acidDrops}</div>
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setAcidDrops((d) => Math.max(0, d - 1));
                      }}
                      className="px-3 py-1 rounded bg-white border border-slate-300 text-xs font-bold"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setAcidDrops((d) => Math.min(6, d + 1));
                      }}
                      className="px-3 py-1 rounded bg-white border border-slate-300 text-xs font-bold"
                    >
                      +1
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200">
                  <div className="text-xs font-medium text-sky-900">Giọt Kiềm (Soda): {baseDrops}</div>
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setBaseDrops((d) => Math.max(0, d - 1));
                      }}
                      className="px-3 py-1 rounded bg-white border border-slate-300 text-xs font-bold"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setBaseDrops((d) => Math.min(6, d + 1));
                      }}
                      className="px-3 py-1 rounded bg-white border border-slate-300 text-xs font-bold"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="font-semibold text-slate-900">
              Câu hỏi báo cáo thí nghiệm: Khi số giọt Axit bằng số giọt Kiềm tương đương, dung dịch có pH bằng bao nhiêu?
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {['pH = 3 (Axit)', 'pH = 7 (Trung tính)', 'pH = 12 (Kiềm)'].map((opt, optIdx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setLabChoice(optIdx);
                    if (optIdx === 1 && currentPh === 7) {
                      soundFx.victory();
                      onFinish({
                        score: 150,
                        correctCount: 2,
                        totalCount: 2,
                        summaryText: 'Thí nghiệm trung hòa pH = 7 thành công rực rỡ!',
                      });
                    } else if (optIdx === 1) {
                      soundFx.correct();
                    } else {
                      soundFx.wrong();
                    }
                  }}
                  className={`px-4 py-2.5 rounded-lg border text-sm text-left ${
                    labChoice === optIdx
                      ? optIdx === 1
                        ? 'bg-emerald-50 border-emerald-500 font-semibold'
                        : 'bg-red-50 border-red-400'
                      : 'bg-white border-slate-200 hover:border-teal-500'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {labChoice === 1 && currentPh !== 7 && (
              <p className="text-xs text-amber-800">
                Đáp án báo cáo chính xác! Hãy điều chỉnh số giọt Axit và Kiềm bằng nhau ở trên để đạt pH = 7 và hoàn thành
                thí nghiệm nhé.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (gameId === 'knowledge-detective') {
    const activeCase = detectiveCases[caseIdx];
    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="relative h-36 sm:h-44 bg-slate-900">
          <img
            src={GAME_IMAGES['knowledge-detective']}
            alt="Bàn điều tra Thám tử kiến thức"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex items-end justify-between p-5 text-white gap-4">
            <div className="flex items-center gap-2.5">
              <Search className="w-5 h-5 text-amber-300" />
              <span className="font-display font-bold text-base sm:text-lg">
                Hồ sơ vụ án Tri thức · Manh mối {caseIdx + 1}/{detectiveCases.length}
              </span>
            </div>
            <span className="font-mono text-xs bg-slate-950/75 px-3 py-1 rounded-lg border border-white/15">
              Đã giải: {solvedCases}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
            <div className="text-xs font-bold text-amber-900">{activeCase.clueTitle}</div>
            <p className="text-sm text-amber-950">{activeCase.clueDetail}</p>
          </div>

          <div className="font-display text-lg font-bold text-slate-900">{activeCase.question}</div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {activeCase.options.map((opt, optIdx) => (
              <button
                key={opt}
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
                className={`px-4 py-3 rounded-xl border text-sm text-left ${
                  caseChosen !== null && optIdx === activeCase.correctIndex
                    ? 'bg-emerald-50 border-emerald-500 font-semibold'
                    : caseChosen === optIdx
                      ? 'bg-red-50 border-red-400'
                      : 'bg-slate-50 border-slate-200 hover:border-teal-500'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          {caseChosen !== null && (
            <div className="flex items-center justify-between gap-4 pt-2">
              <span className="text-xs text-slate-600">{activeCase.exp}</span>
              <button
                type="button"
                onClick={() => {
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
                  }
                }}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold shrink-0"
              >
                {caseIdx + 1 >= detectiveCases.length ? 'Khép hồ sơ vụ án' : 'Manh mối tiếp theo'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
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
    const { x, y } = getPointerCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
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

  function stampSticker(kind: 'sun' | 'tree' | 'planet' | 'house') {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    soundFx.click();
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
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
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
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="relative h-28 sm:h-36 bg-slate-900">
        <img
          src={GAME_IMAGES['creative-studio']}
          alt="Xưởng sáng tạo không giới hạn"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex items-end p-5 text-white">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-amber-300" />
            <span className="font-display font-bold text-base sm:text-lg">
              Xưởng Sáng tạo · Vẽ minh họa & Chèn hình mẫu
            </span>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-5">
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
          </select>

          <div className="flex flex-wrap items-center gap-2">
            {['#0F766E', '#D97706', '#2563EB', '#DC2626', '#0F172A'].map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setBrushColor(color)}
                aria-label={`Chọn màu ${color}`}
                className={`w-6 h-6 rounded-full border-2 ${
                  brushColor === color ? 'border-slate-900 scale-110' : 'border-white'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eraser className="w-3.5 h-3.5" />
              Xóa bảng
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600">Chèn nhanh hình mẫu:</span>
          {[
            { id: 'sun' as const, label: 'Mặt Trời' },
            { id: 'tree' as const, label: 'Cây Xanh' },
            { id: 'planet' as const, label: 'Hành Tinh' },
            { id: 'house' as const, label: 'Ngôi Nhà' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => stampSticker(s.id)}
              className="px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:border-teal-500 text-xs font-medium text-slate-700"
            >
              + {s.label}
            </button>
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
          className="w-full h-64 sm:h-80 border border-slate-300 rounded-xl bg-white touch-none cursor-crosshair"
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
                  score: 120,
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
