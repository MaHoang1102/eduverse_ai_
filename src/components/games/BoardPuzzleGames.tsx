import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Flame,
  Lightbulb,
  RefreshCw,
  Shuffle,
  Sparkles,
  Star,
} from 'lucide-react';
import { GAME_IMAGES, SCENE_IMAGES } from '../../constants/catalog.ts';
import type { Question } from '../../types.ts';
import { selectDiverseQuestions, shuffleArray } from '../../utils/questionPool.ts';
import { soundFx } from '../../utils/sound.ts';
import type { GameFinishPayload } from './QuizActionGames.tsx';

interface BoardPuzzleGamesProps {
  gameId: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: Question[];
  onFinish: (payload: GameFinishPayload) => void;
}

const FALLBACK_BINGO_ITEMS = [
  { q: 'Chu vi hình chữ nhật 12cm x 8cm?', ans: '40 cm', exp: '(12 + 8) x 2 = 40 cm' },
  { q: 'Phân số bằng 1/2?', ans: '2/4', exp: '1/2 = 2/4' },
  { q: 'Thủ đô nước Việt Nam?', ans: 'Hà Nội', exp: 'Hà Nội là thủ đô của Việt Nam' },
  { q: 'Khí cây hấp thụ khi quang hợp?', ans: 'CO2', exp: 'Cây hấp thụ CO2 và giải phóng O2' },
  { q: 'Giá trị của 15 x 4?', ans: '60', exp: '15 x 4 = 60' },
  { q: 'Từ láy trong Tiếng Việt?', ans: 'Long lanh', exp: 'Long lanh láy âm đầu l' },
  { q: 'Đơn vị đo cường độ dòng điện?', ans: 'Ampe', exp: 'Đơn vị là Ampe (A)' },
  { q: 'Màu cơ bản cùng Đỏ và Vàng?', ans: 'Xanh lam', exp: '3 màu gốc: Đỏ, Vàng, Xanh lam' },
  { q: 'Hành tinh gần Mặt Trời nhất?', ans: 'Sao Thủy', exp: 'Sao Thủy ở quỹ đạo trong cùng' },
  { q: 'Đỉnh núi cao nhất Việt Nam?', ans: 'Fansipan', exp: 'Đỉnh Fansipan cao 3.147m' },
  { q: 'Thư viện trong tiếng Anh?', ans: 'Library', exp: 'Library nghĩa là thư viện' },
  { q: 'Bào quan tạo năng lượng tế bào?', ans: 'Ti thể', exp: 'Ti thể là nhà máy năng lượng của tế bào' },
  { q: 'Vị tướng thắng trận Bạch Đằng 938?', ans: 'Ngô Quyền', exp: 'Ngô Quyền đại thắng năm 938' },
  { q: 'Giá trị pH của nước tinh khiết?', ans: 'pH = 7', exp: 'pH = 7 là môi trường trung tính' },
  { q: 'Số nguyên tố chẵn duy nhất?', ans: '2', exp: 'Số 2 là số nguyên tố chẵn duy nhất' },
];

const CROSSWORD_SETS = [
  {
    theme: 'Khoa học & Vũ trụ',
    rows: [
      { id: 0, clue: 'Hành tinh xanh nơi chúng ta sinh sống (7 chữ cái)', answer: 'TRAIDAT', hint: 'T _ A I _ A T' },
      { id: 1, clue: 'Đơn vị đo cường độ dòng điện (4 chữ cái)', answer: 'AMPE', hint: 'Ký hiệu là A' },
      { id: 2, clue: 'Ngôi sao trung tâm của Hệ Mặt Trời (7 chữ cái)', answer: 'MATTROI', hint: 'M _ T T _ O I' },
      { id: 3, clue: 'Chất khí duy trì sự hô hấp của sinh vật (3 chữ cái)', answer: 'OXY', hint: 'Ký hiệu O2' },
    ],
  },
  {
    theme: 'Việt Nam & Ngôn ngữ',
    rows: [
      { id: 0, clue: 'Ngọn núi cao nhất Việt Nam (8 chữ cái)', answer: 'FANSIPAN', hint: 'Ở tỉnh Lào Cai' },
      { id: 1, clue: 'Thủ đô ngàn năm văn hiến của nước ta (5 chữ cái)', answer: 'HANOI', hint: 'H _ N _ I' },
      { id: 2, clue: 'Thư viện trong tiếng Anh (7 chữ cái)', answer: 'LIBRARY', hint: 'L _ B R _ R Y' },
      { id: 3, clue: 'Khoa học tự nhiên viết tắt tiếng Anh gồm 7 chữ cái', answer: 'SCIENCE', hint: 'S C _ E N _ E' },
    ],
  },
  {
    theme: 'Toán học & Công nghệ',
    rows: [
      { id: 0, clue: 'Hình có 3 cạnh và 3 góc (7 chữ cái)', answer: 'TAMGIAC', hint: 'T _ M G _ A C' },
      { id: 1, clue: 'Mạng thông tin toàn cầu (8 chữ cái)', answer: 'INTERNET', hint: 'I N _ E R _ E T' },
      { id: 2, clue: 'Người bạn đồng hành cơ khí thông minh (5 chữ cái)', answer: 'ROBOT', hint: 'R _ B _ T' },
      { id: 3, clue: 'Tổng các góc một tam giác là 180 gì? (2 chữ cái)', answer: 'DO', hint: 'Đơn vị góc' },
    ],
  },
];

export function BoardPuzzleGames({ gameId, difficulty, questions, onFinish }: BoardPuzzleGamesProps) {
  const targetPairs = difficulty === 'easy' ? 4 : difficulty === 'hard' ? 8 : 6;
  const wheelTotalRounds = difficulty === 'easy' ? 4 : difficulty === 'hard' ? 6 : 5;
  const initialCwHints = difficulty === 'easy' ? 3 : difficulty === 'hard' ? 1 : 2;

  // ---------------- 1. SMART MATCH (Pair Link + Memory Flip Mode) ----------------
  const matchPairs = useMemo(() => {
    const candidates = selectDiverseQuestions(
      questions.filter((q) => {
        const ans = q.options[q.correctIndex] || '';
        return ans.length > 0 && ans.length <= 48;
      }),
      16,
      { preferredDifficulty: difficulty, recordHistory: gameId === 'smart-match' }
    );
    const seenRight = new Set<string>();
    const dynamicPairs: Array<{ id: string; left: string; right: string; exp: string }> = [];
    for (const q of candidates) {
      const rightText = q.options[q.correctIndex] || '';
      if (!rightText || seenRight.has(rightText)) continue;
      seenRight.add(rightText);
      dynamicPairs.push({
        id: q.id,
        left: q.prompt,
        right: rightText,
        exp: q.explanation,
      });
      if (dynamicPairs.length >= targetPairs) break;
    }

    const fallbackPool = [
      { id: 'm1', left: '1/2 bằng phân số nào?', right: '2/4', exp: 'Nhân tử và mẫu của 1/2 với 2 được 2/4.' },
      { id: 'm2', left: 'Hành tinh gần Mặt Trời nhất', right: 'Sao Thủy', exp: 'Sao Thủy là hành tinh gần Mặt Trời nhất.' },
      { id: 'm3', left: 'Môi trường pH = 7', right: 'Trung tính', exp: 'Nước tinh khiết có pH = 7 là trung tính.' },
      { id: 'm4', left: 'Đơn vị cường độ dòng điện', right: 'Ampe (A)', exp: 'Cường độ dòng điện đo bằng đơn vị Ampe.' },
      { id: 'm5', left: 'Thủ lĩnh trận Bạch Đằng 938', right: 'Ngô Quyền', exp: 'Ngô Quyền chỉ huy đại thắng năm 938.' },
      { id: 'm6', left: 'Nóc nhà Đông Dương', right: 'Fansipan', exp: 'Đỉnh Fansipan cao 3.147m ở Hoàng Liên Sơn.' },
      { id: 'm7', left: 'Khí cây hấp thụ khi quang hợp', right: 'CO2', exp: 'Cây hấp thụ CO2 và nhả khí O2.' },
      { id: 'm8', left: 'Số nguyên tố chẵn duy nhất', right: '2', exp: 'Số 2 chỉ có đúng hai ước là 1 và 2.' },
    ];
    for (const fb of fallbackPool) {
      if (dynamicPairs.length >= targetPairs) break;
      if (!seenRight.has(fb.right)) {
        seenRight.add(fb.right);
        dynamicPairs.push(fb);
      }
    }
    return dynamicPairs.slice(0, targetPairs);
  }, [questions, difficulty, gameId, targetPairs]);

  const sortedRight = useMemo(
    () => [...matchPairs].sort((a, b) => a.right.localeCompare(b.right)),
    [matchPairs]
  );

  const memoryCards = useMemo(() => {
    const cards = matchPairs.flatMap((pair) => [
      { uid: `${pair.id}-L`, pairId: pair.id, kind: 'Q' as const, text: pair.left },
      { uid: `${pair.id}-R`, pairId: pair.id, kind: 'A' as const, text: pair.right },
    ]);
    return shuffleArray(cards);
  }, [matchPairs]);

  const [matchMode, setMatchMode] = useState<'link' | 'memory'>('link');
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchStatus, setMatchStatus] = useState('Chọn 1 thẻ bên trái rồi chạm thẻ đáp án tương ứng bên phải!');
  const [attempts, setAttempts] = useState(0);
  const [matchStreak, setMatchStreak] = useState(0);
  const [wrongFlashId, setWrongFlashId] = useState<string | null>(null);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const flipLockRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // ---------------- 2. SECRET CROSSWORD ----------------
  const [cwSetIdx, setCwSetIdx] = useState(() => Math.floor(Math.random() * CROSSWORD_SETS.length));
  const activeCrossword = CROSSWORD_SETS[cwSetIdx % CROSSWORD_SETS.length];
  const crosswordRows = difficulty === 'easy' ? activeCrossword.rows.slice(0, 3) : activeCrossword.rows;
  const [activeRowId, setActiveRowId] = useState<number>(0);
  const [cwInputs, setCwInputs] = useState<Record<number, string>>({});
  const [cwSolved, setCwSolved] = useState<Record<number, boolean>>({});
  const [cwHintsLeft, setCwHintsLeft] = useState(initialCwHints);
  const [cwWrongRow, setCwWrongRow] = useState<number | null>(null);

  // ---------------- 3. LUCKY WHEEL ----------------
  const wheelSlices = [
    { label: 'x2 Điểm', mult: 2, bonus: 0, color: '#0F766E' },
    { label: '+30 Điểm', mult: 1.4, bonus: 30, color: '#D97706' },
    { label: 'Thử thách', mult: 1.2, bonus: 10, color: '#4F46E5' },
    { label: 'May mắn x2', mult: 2, bonus: 15, color: '#0284C7' },
    { label: '+20 Điểm', mult: 1.2, bonus: 20, color: '#059669' },
    { label: 'Siêu cấp x3', mult: 3, bonus: 25, color: '#DC2626' },
  ];

  const wheelDeck = useMemo(
    () =>
      selectDiverseQuestions(questions, wheelTotalRounds, {
        preferredDifficulty: difficulty,
        recordHistory: gameId === 'lucky-wheel',
      }),
    [questions, difficulty, gameId, wheelTotalRounds]
  );

  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [landedSlice, setLandedSlice] = useState<(typeof wheelSlices)[number] | null>(null);
  const [wheelRound, setWheelRound] = useState(0);
  const [wheelScore, setWheelScore] = useState(0);
  const [wheelCorrect, setWheelCorrect] = useState(0);
  const [wheelChosen, setWheelChosen] = useState<number | null>(null);

  // ---------------- 4. LEARNING BINGO (Fixed & Dynamic!) ----------------
  const bingoSetup = useMemo(() => {
    const candidates = selectDiverseQuestions(
      questions.filter((q) => {
        const ans = (q.options[q.correctIndex] || '').trim();
        return ans.length > 0 && ans.length <= 34;
      }),
      25,
      { preferredDifficulty: difficulty, recordHistory: gameId === 'learning-bingo' }
    );

    const picked: Array<{ q: string; ans: string; exp: string }> = [];
    const usedAnswers = new Set<string>();

    for (const q of candidates) {
      const ans = (q.options[q.correctIndex] || '').trim();
      if (!ans || usedAnswers.has(ans.toLowerCase())) continue;
      usedAnswers.add(ans.toLowerCase());
      picked.push({ q: q.prompt, ans, exp: q.explanation });
      if (picked.length >= 15) break;
    }

    for (const fb of shuffleArray(FALLBACK_BINGO_ITEMS)) {
      if (picked.length >= 15) break;
      if (!usedAnswers.has(fb.ans.toLowerCase())) {
        usedAnswers.add(fb.ans.toLowerCase());
        picked.push(fb);
      }
    }

    const shuffledQuestions = shuffleArray(picked);
    const boardLabels = shuffleArray(picked.map((p) => p.ans));
    // Insert 1 classic center-ish Free Star at index 5 (cannot form a line alone!)
    boardLabels.splice(5, 0, '★ Ô May Mắn');

    return {
      board: boardLabels.slice(0, 16),
      questions: shuffledQuestions,
    };
  }, [questions, difficulty, gameId]);

  const [markedCells, setMarkedCells] = useState<number[]>([5]);
  const [bingoQIdx, setBingoQIdx] = useState(0);
  const [bingoScore, setBingoScore] = useState(0);
  const [bingoCorrect, setBingoCorrect] = useState(0);
  const [bingoMsg, setBingoMsg] = useState('Tìm ô đáp án đúng trên bảng 4x4 để nối thành 1 hàng Bingo (ngang, dọc hoặc chéo)!');
  const [bingoWinLine, setBingoWinLine] = useState<number[] | null>(null);
  const [bingoWrongCell, setBingoWrongCell] = useState<number | null>(null);

  // ==================== RENDER: SMART MATCH ====================
  if (gameId === 'smart-match') {
    function finishMatch(totalAttempts: number) {
      soundFx.victory();
      onFinish({
        score: Math.max(80, 200 - totalAttempts * 4 + matchStreak * 10),
        correctCount: matchPairs.length,
        totalCount: matchPairs.length,
        summaryText: `Ghép đúng toàn bộ ${matchPairs.length} cặp khái niệm trong ${totalAttempts} lượt!`,
      });
    }

    function pickRight(id: string) {
      if (!selectedLeft || matchedIds.includes(id)) return;
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      const pair = matchPairs.find((p) => p.id === id);

      if (selectedLeft === id) {
        const nextStreak = matchStreak + 1;
        setMatchStreak(nextStreak);
        if (nextStreak >= 2) soundFx.combo(nextStreak);
        else soundFx.correct();

        const nextMatched = [...matchedIds, id];
        setMatchedIds(nextMatched);
        setSelectedLeft(null);
        setMatchStatus(
          nextStreak >= 2
            ? `Chuỗi x${nextStreak}! ${pair?.exp || ''}`
            : `Ghép chuẩn! ${pair?.exp || ''}`
        );
        if (nextMatched.length === matchPairs.length) {
          timerRef.current = window.setTimeout(() => finishMatch(nextAttempts), 550);
        }
      } else {
        soundFx.wrong();
        setMatchStreak(0);
        setWrongFlashId(id);
        setSelectedLeft(null);
        setMatchStatus('Chưa khớp cặp rồi! Thử lại nhé.');
        timerRef.current = window.setTimeout(() => setWrongFlashId(null), 450);
      }
    }

    function handleFlipMemory(uid: string, pairId: string) {
      if (flipLockRef.current || matchedIds.includes(pairId) || flippedUids.includes(uid)) return;
      soundFx.click();
      const nextFlipped = [...flippedUids, uid];
      setFlippedUids(nextFlipped);

      if (nextFlipped.length === 2) {
        flipLockRef.current = true;
        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);

        const first = memoryCards.find((c) => c.uid === nextFlipped[0]);
        const second = memoryCards.find((c) => c.uid === nextFlipped[1]);

        if (first && second && first.pairId === second.pairId) {
          const nextStreak = matchStreak + 1;
          setMatchStreak(nextStreak);
          if (nextStreak >= 2) soundFx.combo(nextStreak);
          else soundFx.correct();
          const pair = matchPairs.find((p) => p.id === first.pairId);
          const nextMatched = [...matchedIds, first.pairId];
          setMatchedIds(nextMatched);
          setMatchStatus(`Lật trúng cặp! ${pair?.exp || ''}`);
          setFlippedUids([]);
          flipLockRef.current = false;

          if (nextMatched.length === matchPairs.length) {
            timerRef.current = window.setTimeout(() => finishMatch(nextAttempts), 550);
          }
        } else {
          soundFx.wrong();
          setMatchStreak(0);
          setMatchStatus('Hai thẻ chưa khớp cặp — hãy ghi nhớ vị trí thẻ!');
          timerRef.current = window.setTimeout(() => {
            setFlippedUids([]);
            flipLockRef.current = false;
          }, 800);
        }
      }
    }

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="relative h-32 sm:h-40 bg-slate-900">
          <img
            src={GAME_IMAGES['smart-match']}
            alt="Bảng thẻ Ghép đôi thông minh"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-transparent flex flex-wrap items-end justify-between p-5 text-white gap-3">
            <div className="space-y-1 max-w-xl">
              <div className="text-xs font-semibold text-teal-300 flex items-center gap-2">
                <span>Ghép đôi thông minh</span>
                {matchStreak >= 2 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-bold">
                    <Flame className="w-3 h-3" /> Chuỗi x{matchStreak}
                  </span>
                )}
              </div>
              <div className="text-sm font-medium">{matchStatus}</div>
            </div>
            <div className="font-mono text-xs bg-slate-950/80 px-3 py-1.5 rounded-lg border border-white/15 shrink-0 tabular-nums">
              {matchedIds.length}/{matchPairs.length} cặp · {attempts} lượt
            </div>
          </div>
        </div>

        {/* Mode switcher */}
        <div className="px-6 pt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setMatchMode('link');
                setFlippedUids([]);
                setSelectedLeft(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                matchMode === 'link' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              Nối nhanh 2 cột
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setMatchMode('memory');
                setSelectedLeft(null);
                setFlippedUids([]);
              }}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                matchMode === 'memory' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              Lật thẻ trí nhớ ({matchPairs.length * 2} thẻ)
            </button>
          </div>
          <span className="text-xs text-slate-500">
            {matchMode === 'memory' ? 'Lật mở 2 thẻ giống nhau theo cặp câu hỏi - đáp án' : 'Chọn câu hỏi bên trái rồi nối đáp án bên phải'}
          </span>
        </div>

        {matchMode === 'link' ? (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              {matchPairs.map((pair, pIdx) => {
                const done = matchedIds.includes(pair.id);
                const active = selectedLeft === pair.id;
                return (
                  <motion.button
                    key={pair.id}
                    type="button"
                    disabled={done}
                    whileHover={!done ? { scale: 1.01 } : undefined}
                    whileTap={!done ? { scale: 0.98 } : undefined}
                    onClick={() => {
                      soundFx.click();
                      setSelectedLeft(pair.id);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm transition-colors flex items-center gap-3 ${
                      done
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 opacity-75'
                        : active
                          ? 'bg-teal-700 border-teal-700 text-white font-semibold shadow-sm'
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
                      {done ? '✓' : pIdx + 1}
                    </span>
                    <span>{pair.left}</span>
                  </motion.button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              {sortedRight.map((pair) => {
                const done = matchedIds.includes(pair.id);
                const isWrong = wrongFlashId === pair.id;
                return (
                  <motion.button
                    key={pair.id}
                    type="button"
                    disabled={done || !selectedLeft}
                    animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : {}}
                    transition={{ duration: 0.35 }}
                    whileHover={!done && selectedLeft ? { scale: 1.015 } : undefined}
                    onClick={() => pickRight(pair.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-medium transition-colors flex items-center justify-between gap-2 ${
                      done
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 opacity-75'
                        : isWrong
                          ? 'bg-rose-50 border-rose-500 text-rose-900'
                          : selectedLeft
                            ? 'bg-white border-amber-300 text-slate-900 hover:border-amber-500 hover:bg-amber-50/40'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <span>{pair.right}</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {memoryCards.map((card) => {
              const isMatched = matchedIds.includes(card.pairId);
              const isFlipped = isMatched || flippedUids.includes(card.uid);
              return (
                <motion.button
                  key={card.uid}
                  type="button"
                  whileHover={!isFlipped ? { scale: 1.03 } : undefined}
                  whileTap={!isFlipped ? { scale: 0.96 } : undefined}
                  onClick={() => handleFlipMemory(card.uid, card.pairId)}
                  className={`min-h-28 p-3.5 rounded-xl border-2 text-xs sm:text-sm font-medium transition-all flex flex-col items-center justify-center text-center ${
                    isMatched
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                      : isFlipped
                        ? card.kind === 'Q'
                          ? 'bg-sky-50 border-sky-400 text-slate-900'
                          : 'bg-amber-50 border-amber-400 text-slate-900 font-bold'
                        : 'bg-gradient-to-br from-teal-700 to-teal-900 border-teal-600 text-white shadow-sm'
                  }`}
                >
                  {isFlipped ? (
                    <>
                      <span className="text-[10px] font-mono uppercase tracking-wide opacity-65 mb-1">
                        {card.kind === 'Q' ? 'Câu hỏi' : 'Đáp án'}
                      </span>
                      <span className="line-clamp-3 leading-snug">{card.text}</span>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <Sparkles className="w-5 h-5 text-amber-300" />
                      <span className="text-xs font-bold tracking-wide text-teal-100">LẬT THẺ</span>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ==================== RENDER: SECRET CROSSWORD ====================
  if (gameId === 'secret-crossword') {
    function checkRow(id: number, answer: string) {
      const normalized = (cwInputs[id] || '').trim().toUpperCase().replace(/\s+/g, '');
      if (normalized === answer) {
        soundFx.correct();
        const nextSolved = { ...cwSolved, [id]: true };
        setCwSolved(nextSolved);
        const solvedTotal = Object.values(nextSolved).filter(Boolean).length;
        if (solvedTotal === crosswordRows.length) {
          soundFx.victory();
          timerRef.current = window.setTimeout(() => {
            onFinish({
              score: 160 + cwHintsLeft * 15,
              correctCount: crosswordRows.length,
              totalCount: crosswordRows.length,
              summaryText: `Xuất sắc! Em đã giải mã toàn bộ ${crosswordRows.length} hàng ngang chủ đề "${activeCrossword.theme}".`,
            });
          }, 500);
        } else {
          const nextRow = crosswordRows.find((r) => !nextSolved[r.id]);
          if (nextRow) setActiveRowId(nextRow.id);
        }
      } else {
        soundFx.wrong();
        setCwWrongRow(id);
        timerRef.current = window.setTimeout(() => setCwWrongRow(null), 450);
      }
    }

    function revealLetter(rowId: number, answer: string) {
      if (cwHintsLeft <= 0 || cwSolved[rowId]) return;
      soundFx.unlock();
      const current = (cwInputs[rowId] || '').toUpperCase().padEnd(answer.length, ' ').split('');
      const targetIdx = answer.split('').findIndex((ch, i) => current[i] !== ch);
      if (targetIdx >= 0) {
        current[targetIdx] = answer[targetIdx];
        const nextVal = current.join('').trimEnd();
        setCwInputs((prev) => ({ ...prev, [rowId]: nextVal }));
        setCwHintsLeft((h) => h - 1);
      }
    }

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="relative h-32 sm:h-40 bg-slate-900">
          <img
            src={GAME_IMAGES['secret-crossword']}
            alt="Ô chữ bí mật"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent flex flex-wrap items-end justify-between p-5 text-white gap-3">
            <div>
              <div className="text-xs font-semibold text-amber-300">Chủ đề: {activeCrossword.theme}</div>
              <div className="text-sm mt-0.5">
                Nhập chữ viết liền không dấu vào ô bên dưới hoặc bấm Gợi ý chữ cái!
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setCwSetIdx((i) => i + 1);
                setCwInputs({});
                setCwSolved({});
                setCwHintsLeft(initialCwHints);
                setActiveRowId(0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold border border-white/20"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Đổi bộ ô chữ
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Đã giải: {Object.values(cwSolved).filter(Boolean).length}/{crosswordRows.length} hàng</span>
            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
              <Lightbulb className="w-3.5 h-3.5" />
              Còn {cwHintsLeft} lượt mở 1 chữ cái
            </span>
          </div>

          {crosswordRows.map((row) => {
            const solved = Boolean(cwSolved[row.id]);
            const val = cwInputs[row.id] || '';
            const isActive = activeRowId === row.id;
            const isWrong = cwWrongRow === row.id;
            return (
              <motion.div
                key={`${cwSetIdx}-${row.id}`}
                animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : {}}
                onClick={() => setActiveRowId(row.id)}
                className={`p-4 rounded-xl border-2 space-y-3 transition-colors ${
                  solved
                    ? 'bg-emerald-50/70 border-emerald-400'
                    : isActive
                      ? 'bg-teal-50/50 border-teal-500'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">
                    Hàng {row.id + 1}: {row.clue}
                  </div>
                  <span className="text-xs font-mono text-slate-500">Gợi ý: {row.hint}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {row.answer.split('').map((ch, idx) => (
                      <motion.div
                        key={idx}
                        animate={solved ? { scale: [1, 1.1, 1] } : {}}
                        transition={{ delay: idx * 0.04 }}
                        className={`w-9 h-10 rounded-lg border-2 flex items-center justify-center font-mono text-base font-bold ${
                          solved
                            ? 'bg-emerald-500 border-emerald-600 text-white'
                            : val.toUpperCase()[idx]
                              ? 'bg-white border-teal-500 text-slate-900'
                              : 'bg-white border-slate-300 text-slate-400'
                        }`}
                      >
                        {solved ? ch : val.toUpperCase()[idx] || ''}
                      </motion.div>
                    ))}
                  </div>

                  {solved ? (
                    <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Đã giải mã!
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                      <input
                        type="text"
                        value={val}
                        maxLength={row.answer.length}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') checkRow(row.id, row.answer);
                        }}
                        onChange={(e) => setCwInputs((prev) => ({ ...prev, [row.id]: e.target.value }))}
                        placeholder="Gõ đáp án..."
                        className="px-3 py-1.5 rounded-lg border-2 border-slate-300 focus:border-teal-600 focus:outline-none text-sm w-36 uppercase font-mono bg-white"
                      />
                      <button
                        type="button"
                        disabled={cwHintsLeft <= 0}
                        onClick={() => revealLetter(row.id, row.answer)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-900 text-xs font-semibold"
                        title="Mở 1 chữ cái"
                      >
                        +1 chữ
                      </button>
                      <button
                        type="button"
                        onClick={() => checkRow(row.id, row.answer)}
                        className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
                      >
                        Kiểm tra
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== RENDER: LUCKY WHEEL ====================
  if (gameId === 'lucky-wheel') {
    const wheelQuestion = wheelDeck[wheelRound % wheelDeck.length];

    function spinWheel() {
      if (spinning || landedSlice) return;
      soundFx.spinTick();
      setSpinning(true);
      const sliceIdx = Math.floor(Math.random() * wheelSlices.length);
      // Accurate math: slice midpoint in SVG (0°=3 o'clock) is sliceIdx*60 + 30.
      // Top pointer is at 270°. So target rotation mod 360 = (240 - sliceIdx*60 + 360) % 360.
      const organicJitter = Math.floor((Math.random() - 0.5) * 26);
      const targetMod = (240 - sliceIdx * 60 + organicJitter + 360) % 360;
      const currentMod = ((wheelAngle % 360) + 360) % 360;
      const delta = 1440 + ((targetMod - currentMod + 360) % 360);
      setWheelAngle((prev) => prev + delta);

      // Tick clicks while spinning
      [150, 320, 520, 760, 1020].forEach((ms) => {
        window.setTimeout(() => soundFx.spinTick(), ms);
      });

      timerRef.current = window.setTimeout(() => {
        soundFx.unlock();
        setSpinning(false);
        setLandedSlice(wheelSlices[sliceIdx]);
        setWheelChosen(null);
      }, 1600);
    }

    function answerWheel(optIdx: number) {
      if (wheelChosen !== null || !landedSlice || !wheelQuestion) return;
      setWheelChosen(optIdx);
      if (optIdx === wheelQuestion.correctIndex) {
        soundFx.correct();
        setWheelCorrect((c) => c + 1);
        setWheelScore((s) => s + Math.round(25 * landedSlice.mult) + landedSlice.bonus);
      } else {
        soundFx.wrong();
      }
    }

    function nextWheelRound() {
      if (wheelRound + 1 >= wheelTotalRounds) {
        soundFx.victory();
        onFinish({
          score: wheelScore,
          correctCount: wheelCorrect,
          totalCount: wheelTotalRounds,
          summaryText: `Hoàn thành ${wheelTotalRounds} lượt Vòng quay may mắn với ${wheelScore} điểm!`,
        });
      } else {
        setWheelRound((r) => r + 1);
        setLandedSlice(null);
        setWheelChosen(null);
      }
    }

    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="relative h-28 sm:h-36 bg-slate-900">
          <img
            src={GAME_IMAGES['lucky-wheel']}
            alt="Sân khấu Vòng quay may mắn"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-80"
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
                <div className="text-xs text-amber-200">
                  Lượt {wheelRound + 1}/{wheelTotalRounds}
                </div>
              </div>
            </div>
            <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">Điểm: {wheelScore}</div>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 flex flex-col items-center space-y-4">
            <div className="relative w-60 h-60">
              {/* Top Clapper Pointer */}
              <motion.div
                animate={spinning ? { rotate: [-12, 12, -10, 10, 0] } : { rotate: 0 }}
                transition={{ duration: 0.28, repeat: spinning ? Infinity : 0 }}
                className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[11px] border-r-[11px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-400 drop-shadow"
              />
              <svg
                viewBox="0 0 200 200"
                className="w-60 h-60 drop-shadow-lg"
                style={{
                  transform: `rotate(${wheelAngle}deg)`,
                  transition: 'transform 1.55s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <circle cx="100" cy="100" r="98" fill="#0F172A" />
                {wheelSlices.map((slice, idx) => {
                  const start = (idx * 2 * Math.PI) / wheelSlices.length;
                  const end = ((idx + 1) * 2 * Math.PI) / wheelSlices.length;
                  const x1 = 100 + 88 * Math.cos(start);
                  const y1 = 100 + 88 * Math.sin(start);
                  const x2 = 100 + 88 * Math.cos(end);
                  const y2 = 100 + 88 * Math.sin(end);
                  const midDeg = idx * 60 + 30;
                  const midRad = (midDeg * Math.PI) / 180;
                  const tx = 100 + 56 * Math.cos(midRad);
                  const ty = 100 + 56 * Math.sin(midRad);

                  return (
                    <g key={slice.label}>
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 88 88 0 0 1 ${x2} ${y2} Z`}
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
                        transform={`rotate(${midDeg + 90}, ${tx}, ${ty})`}
                      >
                        {slice.label}
                      </text>
                    </g>
                  );
                })}
                {/* Rim decorative lights */}
                {Array.from({ length: 12 }, (_, bIdx) => {
                  const ang = (bIdx * 2 * Math.PI) / 12;
                  const bx = 100 + 93 * Math.cos(ang);
                  const by = 100 + 93 * Math.sin(ang);
                  return (
                    <circle
                      key={bIdx}
                      cx={bx}
                      cy={by}
                      r="2.6"
                      fill={bIdx % 2 === 0 ? '#FDE047' : '#FFFFFF'}
                    />
                  );
                })}
                <circle cx="100" cy="100" r="15" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="3" />
              </svg>
            </div>

            <motion.button
              whileHover={!spinning && !landedSlice ? { scale: 1.04 } : undefined}
              whileTap={!spinning && !landedSlice ? { scale: 0.96 } : undefined}
              type="button"
              disabled={spinning || Boolean(landedSlice)}
              onClick={spinWheel}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 text-slate-950 font-bold text-sm shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
              {spinning ? 'Đang quay...' : `Quay lượt ${wheelRound + 1}/${wheelTotalRounds}`}
            </motion.button>
          </div>

          <div className="md:col-span-7">
            <AnimatePresence mode="wait">
              {landedSlice && wheelQuestion ? (
                <motion.div
                  key={`wheel-q-${wheelRound}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4"
                >
                  <div
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-bold text-white"
                    style={{ backgroundColor: landedSlice.color }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Ô trúng: {landedSlice.label} (Mức{' '}
                    {difficulty === 'hard' ? 'Khó' : difficulty === 'medium' ? 'Trung bình' : 'Dễ'})
                  </div>
                  <div className="font-display text-lg font-bold text-slate-900">{wheelQuestion.prompt}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {wheelQuestion.options.map((opt, optIdx) => (
                      <motion.button
                        key={opt}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        disabled={wheelChosen !== null}
                        onClick={() => answerWheel(optIdx)}
                        className={`min-h-[44px] text-left px-4 py-2.5 rounded-xl border-2 text-sm transition-colors ${
                          wheelChosen !== null && optIdx === wheelQuestion.correctIndex
                            ? 'bg-emerald-50 border-emerald-500 font-semibold'
                            : wheelChosen === optIdx
                              ? 'bg-red-50 border-red-400'
                              : 'bg-slate-50 border-slate-200 hover:border-teal-500'
                        }`}
                      >
                        {opt}
                      </motion.button>
                    ))}
                  </div>
                  {wheelChosen !== null && (
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <span className="text-xs text-slate-600">{wheelQuestion.explanation}</span>
                      <button
                        type="button"
                        onClick={nextWheelRound}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shrink-0"
                      >
                        {wheelRound + 1 >= wheelTotalRounds ? 'Xem kết quả' : 'Lượt tiếp theo'}
                      </button>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="wheel-idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-7 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 text-center space-y-2"
                >
                  <div className="text-sm font-semibold text-slate-800">
                    Sẵn sàng cho lượt quay thứ {wheelRound + 1}!
                  </div>
                  <p className="text-xs text-slate-600">
                    Bấm <strong>Quay lượt {wheelRound + 1}/{wheelTotalRounds}</strong> bên trái để nhận hệ số nhân điểm tới x3 và mở câu hỏi.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RENDER: LEARNING BINGO ====================
  const currentBingo = bingoSetup.questions[bingoQIdx];

  function findWinningLine(cells: number[]): number[] | null {
    const lines = [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11],
      [12, 13, 14, 15],
      [0, 4, 8, 12],
      [1, 5, 9, 13],
      [2, 6, 10, 14],
      [3, 7, 11, 15],
      [0, 5, 10, 15],
      [3, 6, 9, 12],
    ];
    return lines.find((line) => line.every((idx) => cells.includes(idx))) || null;
  }

  function clickBingoCell(cellIdx: number, value: string) {
    if (!currentBingo || bingoWinLine || markedCells.includes(cellIdx)) return;

    if (value === currentBingo.ans) {
      soundFx.correct();
      const nextCells = [...markedCells, cellIdx];
      setMarkedCells(nextCells);
      const nextScore = bingoScore + 30;
      const nextCorrect = bingoCorrect + 1;
      setBingoScore(nextScore);
      setBingoCorrect(nextCorrect);
      setBingoMsg(`Chính xác! ${currentBingo.exp}`);

      const wonLine = findWinningLine(nextCells);
      if (wonLine || bingoQIdx + 1 >= bingoSetup.questions.length) {
        setBingoWinLine(wonLine || [cellIdx]);
        soundFx.victory();
        timerRef.current = window.setTimeout(() => {
          onFinish({
            score: nextScore + (wonLine ? 80 : 30),
            correctCount: nextCorrect,
            totalCount: bingoQIdx + 1,
            summaryText: wonLine
              ? `BINGO! Bạn đã nối thành công hàng chiến thắng với ${nextScore + 80} điểm.`
              : `Hoàn tất bảng Bingo với ${nextScore + 30} điểm!`,
          });
        }, 900);
        return;
      }
      setBingoQIdx((i) => i + 1);
    } else {
      soundFx.wrong();
      setBingoWrongCell(cellIdx);
      setBingoMsg('Ô đó chưa phải đáp án của câu hỏi hiện tại. Thử ô khác nhé!');
      timerRef.current = window.setTimeout(() => setBingoWrongCell(null), 400);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="relative h-32 sm:h-40 bg-slate-900">
        <img
          src={GAME_IMAGES['learning-bingo']}
          alt="Bảng Bingo học tập"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-900/55 to-transparent flex items-end justify-between p-5 text-white gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-amber-300">
              Câu hỏi Bingo #{bingoQIdx + 1} · Mục tiêu: Nối đủ 4 ô thẳng hàng
            </div>
            <div className="font-display text-base sm:text-xl font-bold mt-0.5 leading-snug">
              {currentBingo?.q}
            </div>
          </div>
          <div className="font-mono text-sm font-bold text-amber-300 tabular-nums shrink-0 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-white/10">
            Điểm: {bingoScore}
          </div>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-medium text-slate-700">{bingoMsg}</div>
          {bingoWinLine && (
            <motion.span
              initial={{ scale: 0.7 }}
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 0.4, repeat: Infinity }}
              className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-display font-bold text-xs shrink-0"
            >
              BINGO CHIẾN THẮNG!
            </motion.span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl mx-auto">
          {bingoSetup.board.map((label, idx) => {
            const active = markedCells.includes(idx);
            const inWinLine = bingoWinLine?.includes(idx);
            const isWrong = bingoWrongCell === idx;
            return (
              <motion.button
                key={`${idx}-${label}`}
                type="button"
                animate={
                  isWrong
                    ? { x: [0, -5, 5, -4, 4, 0] }
                    : inWinLine
                      ? { scale: [1, 1.07, 1] }
                      : {}
                }
                whileHover={!active && !bingoWinLine ? { scale: 1.03 } : undefined}
                whileTap={!active && !bingoWinLine ? { scale: 0.96 } : undefined}
                onClick={() => clickBingoCell(idx, label)}
                className={`relative min-h-20 rounded-xl border-2 text-xs sm:text-sm font-semibold transition-colors p-2.5 flex flex-col items-center justify-center gap-1 text-center ${
                  inWinLine
                    ? 'bg-amber-400 border-amber-500 text-slate-950 shadow-md'
                    : active
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : isWrong
                        ? 'bg-rose-50 border-rose-500 text-rose-900'
                        : 'bg-slate-50 border-slate-200 text-slate-900 hover:border-teal-500 hover:bg-teal-50/40'
                }`}
              >
                {active && (
                  <Star
                    className={`w-4 h-4 ${
                      inWinLine ? 'text-slate-950 fill-slate-950' : 'text-amber-300 fill-amber-300'
                    }`}
                  />
                )}
                <span className="leading-tight line-clamp-2">{label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
