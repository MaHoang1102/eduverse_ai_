import { useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, Star } from 'lucide-react';
import { GAME_IMAGES, SCENE_IMAGES } from '../../constants/catalog.ts';
import type { Question } from '../../types.ts';
import { soundFx } from '../../utils/sound.ts';
import type { GameFinishPayload } from './QuizActionGames.tsx';

interface BoardPuzzleGamesProps {
  gameId: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: Question[];
  onFinish: (payload: GameFinishPayload) => void;
}

export function BoardPuzzleGames({ gameId, difficulty, questions, onFinish }: BoardPuzzleGamesProps) {
  const matchPairs = useMemo(() => {
    const seenRight = new Set<string>();
    const dynamicPairs: Array<{ id: string; left: string; right: string; exp: string }> = [];
    for (const q of questions) {
      const rightText = q.options[q.correctIndex] || '';
      if (!rightText || seenRight.has(rightText)) continue;
      seenRight.add(rightText);
      dynamicPairs.push({
        id: q.id,
        left: q.prompt,
        right: rightText,
        exp: q.explanation,
      });
      if (dynamicPairs.length >= 6) break;
    }
    if (dynamicPairs.length >= 6) return dynamicPairs;

    return [
      { id: 'm1', left: '1/2 bằng phân số nào?', right: '2/4', exp: 'Nhân tử và mẫu của 1/2 với 2 được 2/4.' },
      { id: 'm2', left: 'Hành tinh gần Mặt Trời nhất', right: 'Sao Thủy', exp: 'Sao Thủy là hành tinh gần Mặt Trời nhất.' },
      { id: 'm3', left: 'Môi trường pH = 7', right: 'Trung tính', exp: 'Nước tinh khiết có pH = 7 là trung tính.' },
      { id: 'm4', left: 'Đơn vị cường độ dòng điện', right: 'Ampe (A)', exp: 'Cường độ dòng điện đo bằng đơn vị Ampe.' },
      { id: 'm5', left: 'Thủ lĩnh trận Bạch Đằng 938', right: 'Ngô Quyền', exp: 'Ngô Quyền chỉ huy đại thắng năm 938.' },
      { id: 'm6', left: 'Nóc nhà Đông Dương', right: 'Fansipan', exp: 'Đỉnh Fansipan cao 3.147m ở Hoàng Liên Sơn.' },
    ];
  }, [questions]);

  const sortedRight = useMemo(
    () => [...matchPairs].sort((a, b) => a.right.localeCompare(b.right)),
    [matchPairs]
  );

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchStatus, setMatchStatus] = useState('Chọn 1 câu hỏi bên trái rồi chọn đáp án tương ứng bên phải.');
  const [attempts, setAttempts] = useState(0);

  const crosswordRows = useMemo(
    () => [
      {
        id: 0,
        clue: 'Hành tinh xanh nơi chúng ta sinh sống (7 chữ cái viết liền không dấu)',
        answer: 'TRAIDAT',
        hint: 'Bắt đầu bằng chữ T',
      },
      {
        id: 1,
        clue: 'Thư viện trong tiếng Anh là gì? (7 chữ cái)',
        answer: 'LIBRARY',
        hint: 'L _ B R _ R Y',
      },
      {
        id: 2,
        clue: 'Đơn vị đo cường độ dòng điện (4 chữ cái)',
        answer: 'AMPE',
        hint: 'Ký hiệu là A',
      },
      {
        id: 3,
        clue: 'Ngọn núi cao nhất Việt Nam (8 chữ cái)',
        answer: 'FANSIPAN',
        hint: 'Thuộc tỉnh Lào Cai',
      },
    ],
    []
  );

  const [cwInputs, setCwInputs] = useState<Record<number, string>>({});
  const [cwSolved, setCwSolved] = useState<Record<number, boolean>>({});

  const wheelSlices = [
    { label: 'x2 Điểm', mult: 2, color: '#0F766E' },
    { label: '+30 Điểm', mult: 1.5, color: '#D97706' },
    { label: 'Thử thách', mult: 1, color: '#4F46E5' },
    { label: 'May mắn x2', mult: 2, color: '#0284C7' },
    { label: '+20 Điểm', mult: 1.2, color: '#059669' },
    { label: 'Siêu cấp x3', mult: 3, color: '#DC2626' },
  ];

  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [landedSlice, setLandedSlice] = useState<(typeof wheelSlices)[number] | null>(null);
  const [wheelRound, setWheelRound] = useState(0);
  const [wheelScore, setWheelScore] = useState(0);
  const [wheelCorrect, setWheelCorrect] = useState(0);
  const [wheelChosen, setWheelChosen] = useState<number | null>(null);

  const bingoQuestions = useMemo(
    () => [
      { q: 'Chu vi hình chữ nhật 12cm x 8cm?', ans: '40 cm', exp: '(12+8)x2 = 40 cm' },
      { q: 'Phân số bằng 1/2?', ans: '2/4', exp: '1/2 = 2/4' },
      { q: 'Thủ đô nước Việt Nam?', ans: 'Hà Nội', exp: 'Hà Nội là thủ đô của Việt Nam' },
      { q: 'Khí cây hấp thụ khi quang hợp?', ans: 'CO2', exp: 'Cây hấp thụ CO2 và giải phóng O2' },
      { q: '3 + 2 bằng mấy?', ans: '5', exp: '3 + 2 = 5' },
      { q: 'Từ láy trong Tiếng Việt?', ans: 'Long lanh', exp: 'Long lanh láy âm đầu l' },
      { q: 'Cường độ dòng điện đo bằng?', ans: 'Ampe', exp: 'Đơn vị là Ampe (A)' },
      { q: 'Màu cơ bản cùng Đỏ và Vàng?', ans: 'Xanh lam', exp: '3 màu gốc: Đỏ, Vàng, Xanh lam' },
    ],
    []
  );

  const bingoBoard = useMemo(
    () => [
      '40 cm',
      '2/4',
      'Hà Nội',
      'CO2',
      '5',
      'Long lanh',
      'Ampe',
      'Xanh lam',
      'Sao Thủy',
      'Fansipan',
      'Library',
      'Ti thể',
      'Ngô Quyền',
      'pH = 7',
      'Goes',
      '100%',
    ],
    []
  );

  const [markedCells, setMarkedCells] = useState<number[]>([8, 9, 10, 11, 12, 13, 14, 15]);
  const [bingoQIdx, setBingoQIdx] = useState(0);
  const [bingoScore, setBingoScore] = useState(0);
  const [bingoMsg, setBingoMsg] = useState('Tìm ô đáp án đúng trên bảng 4x4 để tạo hàng Bingo!');

  if (gameId === 'smart-match') {
    function pickRight(id: string) {
      if (!selectedLeft || matchedIds.includes(id)) return;
      setAttempts((a) => a + 1);
      const pair = matchPairs.find((p) => p.id === id);
      if (selectedLeft === id) {
        soundFx.correct();
        const nextMatched = [...matchedIds, id];
        setMatchedIds(nextMatched);
        setSelectedLeft(null);
        setMatchStatus(`Ghép đúng! ${pair?.exp || ''}`);
        if (nextMatched.length === matchPairs.length) {
          soundFx.victory();
          onFinish({
            score: Math.max(60, 180 - attempts * 5),
            correctCount: matchPairs.length,
            totalCount: matchPairs.length,
            summaryText: `Ghép đúng toàn bộ ${matchPairs.length} cặp khái niệm trong ${attempts + 1} lượt!`,
          });
        }
      } else {
        soundFx.wrong();
        setSelectedLeft(null);
        setMatchStatus('Chưa khớp cặp! Hãy đọc kỹ và thử lại.');
      }
    }

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="relative h-32 sm:h-40 bg-slate-900">
          <img
            src={GAME_IMAGES['smart-match']}
            alt="Bảng thẻ Ghép đôi thông minh"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex items-end justify-between p-5 text-white gap-4">
            <div className="text-sm font-medium">{matchStatus}</div>
            <div className="font-mono text-xs bg-slate-950/75 px-3 py-1 rounded-lg border border-white/15 shrink-0 tabular-nums">
              Đã ghép: {matchedIds.length}/{matchPairs.length} · Lượt thử: {attempts}
            </div>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            {matchPairs.map((pair, pIdx) => {
              const done = matchedIds.includes(pair.id);
              const active = selectedLeft === pair.id;
              return (
                <button
                  key={pair.id}
                  type="button"
                  disabled={done}
                  onClick={() => {
                    soundFx.click();
                    setSelectedLeft(pair.id);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-center gap-3 ${
                    done
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 opacity-75'
                      : active
                        ? 'bg-teal-700 border-teal-700 text-white font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-900 hover:border-teal-400'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                      done
                        ? 'bg-emerald-200 text-emerald-900'
                        : active
                          ? 'bg-white text-teal-800'
                          : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {pIdx + 1}
                  </span>
                  <span>{pair.left}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {sortedRight.map((pair) => {
              const done = matchedIds.includes(pair.id);
              return (
                <button
                  key={pair.id}
                  type="button"
                  disabled={done || !selectedLeft}
                  onClick={() => pickRight(pair.id)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-2 ${
                    done
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 opacity-75'
                      : 'bg-white border-slate-200 text-slate-900 hover:border-amber-500'
                  }`}
                >
                  <span>{pair.right}</span>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (gameId === 'secret-crossword') {
    function checkRow(id: number, answer: string) {
      const normalized = (cwInputs[id] || '').trim().toUpperCase().replace(/\s+/g, '');
      if (normalized === answer) {
        soundFx.correct();
        const nextSolved = { ...cwSolved, [id]: true };
        setCwSolved(nextSolved);
        if (Object.values(nextSolved).filter(Boolean).length === crosswordRows.length) {
          soundFx.victory();
          onFinish({
            score: 160,
            correctCount: crosswordRows.length,
            totalCount: crosswordRows.length,
            summaryText: 'Xuất sắc! Em đã giải mã toàn bộ 4 hàng ngang của Ô chữ bí mật.',
          });
        }
      } else {
        soundFx.wrong();
      }
    }

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="relative h-32 sm:h-40 bg-slate-900">
          <img
            src={GAME_IMAGES['secret-crossword']}
            alt="Ô chữ bí mật"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex items-end p-5 text-white">
            <div className="text-sm">
              Nhập đáp án viết liền không dấu (chữ in hoa hoặc thường đều được) rồi bấm Kiểm tra từng hàng.
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {crosswordRows.map((row) => {
            const solved = Boolean(cwSolved[row.id]);
            const val = cwInputs[row.id] || '';
            return (
              <div key={row.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">
                    Hàng {row.id + 1}: {row.clue}
                  </div>
                  <span className="text-xs text-slate-500">Gợi ý: {row.hint}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex gap-1">
                    {row.answer.split('').map((ch, idx) => (
                      <div
                        key={idx}
                        className={`w-8 h-9 rounded border flex items-center justify-center font-mono text-sm font-bold ${
                          solved
                            ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                            : 'bg-white border-slate-300 text-slate-800'
                        }`}
                      >
                        {solved ? ch : val.toUpperCase()[idx] || ''}
                      </div>
                    ))}
                  </div>

                  {solved ? (
                    <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Đã giải đúng
                    </span>
                  ) : (
                    <div className="flex items-center gap-2 ml-auto">
                      <input
                        type="text"
                        value={val}
                        maxLength={row.answer.length}
                        onChange={(e) => setCwInputs((prev) => ({ ...prev, [row.id]: e.target.value }))}
                        placeholder="Nhập từ..."
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm w-36 uppercase font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => checkRow(row.id, row.answer)}
                        className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                      >
                        Kiểm tra
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (gameId === 'lucky-wheel') {
    const wheelQuestion = questions[wheelRound % questions.length];

    function spinWheel() {
      if (spinning || landedSlice) return;
      soundFx.spinTick();
      setSpinning(true);
      const sliceIdx = Math.floor(Math.random() * wheelSlices.length);
      const delta = 720 + sliceIdx * (360 / wheelSlices.length) + 15;
      setWheelAngle((prev) => prev + delta);
      window.setTimeout(() => {
        setSpinning(false);
        setLandedSlice(wheelSlices[sliceIdx]);
        setWheelChosen(null);
      }, 950);
    }

    function answerWheel(optIdx: number) {
      if (wheelChosen !== null || !landedSlice || !wheelQuestion) return;
      setWheelChosen(optIdx);
      if (optIdx === wheelQuestion.correctIndex) {
        soundFx.correct();
        setWheelCorrect((c) => c + 1);
        setWheelScore((s) => s + Math.round(25 * landedSlice.mult));
      } else {
        soundFx.wrong();
      }
    }

    function nextWheelRound() {
      if (wheelRound + 1 >= 5) {
        soundFx.victory();
        onFinish({
          score: wheelScore,
          correctCount: wheelCorrect,
          totalCount: 5,
          summaryText: `Hoàn thành 5 lượt Vòng quay may mắn với ${wheelScore} điểm!`,
        });
      } else {
        setWheelRound((r) => r + 1);
        setLandedSlice(null);
        setWheelChosen(null);
      }
    }

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="relative h-28 sm:h-36 bg-slate-900">
          <img
            src={GAME_IMAGES['lucky-wheel']}
            alt="Sân khấu Vòng quay may mắn"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex items-end justify-between p-5 text-white">
            <div className="flex items-center gap-3">
              <img
                src={SCENE_IMAGES.owlMascot}
                alt="Cú Trí Tuệ"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border-2 border-amber-400"
              />
              <div>
                <div className="font-display font-bold text-base">Vòng quay May mắn Tri thức</div>
                <div className="text-xs text-amber-200">Lượt {wheelRound + 1}/5</div>
              </div>
            </div>
            <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">Điểm: {wheelScore}</div>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 flex flex-col items-center space-y-4">
            <div className="relative w-56 h-56">
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-8 border-r-8 border-t-12 border-l-transparent border-r-transparent border-t-slate-900" />
              <svg
                viewBox="0 0 200 200"
                className="w-56 h-56 transition-transform duration-1000 ease-out drop-shadow-md"
                style={{ transform: `rotate(${wheelAngle}deg)` }}
              >
                <circle cx="100" cy="100" r="98" fill="#1E293B" />
                {wheelSlices.map((slice, idx) => {
                  const start = (idx * 2 * Math.PI) / wheelSlices.length;
                  const end = ((idx + 1) * 2 * Math.PI) / wheelSlices.length;
                  const x1 = 100 + 91 * Math.cos(start);
                  const y1 = 100 + 91 * Math.sin(start);
                  const x2 = 100 + 91 * Math.cos(end);
                  const y2 = 100 + 91 * Math.sin(end);
                  const mid = (start + end) / 2;
                  const tx = 100 + 56 * Math.cos(mid);
                  const ty = 100 + 56 * Math.sin(mid);

                  return (
                    <g key={slice.label}>
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 91 91 0 0 1 ${x2} ${y2} Z`}
                        fill={slice.color}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x={tx}
                        y={ty}
                        fill="#FFFFFF"
                        fontSize="9"
                        fontWeight="bold"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {slice.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="14" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="2.5" />
              </svg>
            </div>

            <button
              type="button"
              disabled={spinning || Boolean(landedSlice)}
              onClick={spinWheel}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 text-slate-950 font-bold text-sm"
            >
              <RefreshCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
              {spinning ? 'Đang quay...' : `Quay lượt ${wheelRound + 1}/5`}
            </button>
          </div>

          <div className="md:col-span-7">
            {landedSlice && wheelQuestion ? (
              <div className="space-y-4">
                <div className="text-xs font-bold text-teal-800">
                  Ô quay trúng: {landedSlice.label} (
                  {difficulty === 'hard' ? 'Khó' : difficulty === 'medium' ? 'Trung bình' : 'Dễ'})
                </div>
                <div className="font-display text-lg font-bold text-slate-900">{wheelQuestion.prompt}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {wheelQuestion.options.map((opt, optIdx) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={wheelChosen !== null}
                      onClick={() => answerWheel(optIdx)}
                      className={`text-left px-4 py-2.5 rounded-lg border text-sm ${
                        wheelChosen !== null && optIdx === wheelQuestion.correctIndex
                          ? 'bg-emerald-50 border-emerald-500 font-semibold'
                          : wheelChosen === optIdx
                            ? 'bg-red-50 border-red-400'
                            : 'bg-slate-50 border-slate-200 hover:border-teal-500'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {wheelChosen !== null && (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-slate-600">{wheelQuestion.explanation}</span>
                    <button
                      type="button"
                      onClick={nextWheelRound}
                      className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold shrink-0"
                    >
                      {wheelRound + 1 >= 5 ? 'Kết thúc' : 'Lượt tiếp theo'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-sm text-slate-600">
                Bấm nút <strong>Quay lượt {wheelRound + 1}/5</strong> để nhận hệ số điểm thưởng và mở câu hỏi!
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentBingo = bingoQuestions[bingoQIdx];

  function hasBingoLine(cells: number[]) {
    const lines = [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 4, 8, 12],
      [1, 5, 9, 13],
      [2, 6, 10, 14],
      [3, 7, 11, 15],
      [0, 5, 10, 15],
      [3, 6, 9, 12],
    ];
    return lines.some((line) => line.every((idx) => cells.includes(idx)));
  }

  function clickBingoCell(cellIdx: number, value: string) {
    if (!currentBingo) return;
    if (value === currentBingo.ans) {
      soundFx.correct();
      const nextCells = markedCells.includes(cellIdx) ? markedCells : [...markedCells, cellIdx];
      setMarkedCells(nextCells);
      const nextScore = bingoScore + 25;
      setBingoScore(nextScore);
      setBingoMsg(`Chính xác! ${currentBingo.exp}`);

      if (hasBingoLine(nextCells) || bingoQIdx + 1 >= bingoQuestions.length) {
        soundFx.victory();
        onFinish({
          score: nextScore + 50,
          correctCount: bingoQIdx + 1,
          totalCount: bingoQIdx + 1,
          summaryText: `BINGO! Bạn đã nối thành công đường chiến thắng với ${nextScore + 50} điểm.`,
        });
        return;
      }
      setBingoQIdx((i) => i + 1);
    } else {
      soundFx.wrong();
      setBingoMsg('Ô đó chưa phải đáp án của câu hỏi hiện tại. Thử ô khác nhé!');
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="relative h-28 sm:h-36 bg-slate-900">
        <img
          src={GAME_IMAGES['learning-bingo']}
          alt="Bảng Bingo học tập"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-transparent flex items-end justify-between p-5 text-white gap-4">
          <div>
            <div className="text-xs font-medium text-teal-200">Câu hỏi Bingo #{bingoQIdx + 1}</div>
            <div className="font-display text-lg sm:text-xl font-bold mt-0.5">{currentBingo?.q}</div>
          </div>
          <div className="font-mono text-sm font-bold text-amber-300 tabular-nums shrink-0">Điểm: {bingoScore}</div>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div className="text-xs text-slate-600">{bingoMsg}</div>

        <div className="grid grid-cols-4 gap-2.5 max-w-xl mx-auto">
          {bingoBoard.map((label, idx) => {
            const active = markedCells.includes(idx);
            return (
              <button
                key={label}
                type="button"
                onClick={() => clickBingoCell(idx, label)}
                className={`relative h-16 sm:h-20 rounded-xl border text-xs sm:text-sm font-semibold transition-colors p-2 flex flex-col items-center justify-center gap-1 ${
                  active
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900 hover:border-teal-500'
                }`}
              >
                {active && <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
