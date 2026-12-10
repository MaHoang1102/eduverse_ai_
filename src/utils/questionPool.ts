import type { EducationLevel, GradeChoice, Lesson, Question } from '../types.ts';

const RECENT_Q_STORAGE_KEY = 'eduverse_recent_played_qids_v1';
const MAX_RECENT_HISTORY = 48;

function getRecentQuestionIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return [];
    const raw = window.sessionStorage.getItem(RECENT_Q_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveRecentQuestionIds(ids: string[]): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(RECENT_Q_STORAGE_KEY, JSON.stringify(ids.slice(-MAX_RECENT_HISTORY)));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Shuffles the 4 answer choices of a question while updating correctIndex accurately.
 */
export function shuffleQuestionOptions(q: Question): Question {
  if (!Array.isArray(q.options) || q.options.length < 2) return q;
  const indexed = q.options.map((text, origIdx) => ({
    text,
    isCorrect: origIdx === q.correctIndex,
  }));
  const mixed = shuffleArray(indexed);
  const nextCorrect = mixed.findIndex((item) => item.isCorrect);
  return {
    ...q,
    options: mixed.map((item) => item.text),
    correctIndex: nextCorrect >= 0 ? nextCorrect : 0,
  };
}

/**
 * Selects `count` diverse, non-repeating questions:
 * 1. Deduplicates by ID & normalized prompt.
 * 2. Prioritizes unseen questions (not played in recent rounds).
 * 3. Shuffles both unseen and fallback pools, and shuffles options for every question.
 * 4. Marks chosen IDs in session history so the next game avoids repeating them.
 */
export function selectDiverseQuestions(
  pool: Question[],
  count: number,
  options?: {
    preferredDifficulty?: 'easy' | 'medium' | 'hard';
    recordHistory?: boolean;
  }
): Question[] {
  const seenPrompts = new Set<string>();
  const unique: Question[] = [];
  for (const q of pool) {
    const norm = q.prompt.trim().toLowerCase();
    if (!seenPrompts.has(norm)) {
      seenPrompts.add(norm);
      unique.push(q);
    }
  }

  if (unique.length === 0) return [];

  const recentSet = new Set(getRecentQuestionIds());
  const pref = options?.preferredDifficulty;

  const isPref = (q: Question) => !pref || q.difficulty === pref;
  const unseenPref = shuffleArray(unique.filter((q) => !recentSet.has(q.id) && isPref(q)));
  const unseenOther = shuffleArray(unique.filter((q) => !recentSet.has(q.id) && !isPref(q)));
  const seenPref = shuffleArray(unique.filter((q) => recentSet.has(q.id) && isPref(q)));
  const seenOther = shuffleArray(unique.filter((q) => recentSet.has(q.id) && !isPref(q)));

  const ordered = [...unseenPref, ...unseenOther, ...seenPref, ...seenOther];
  const picked: Question[] = [];

  for (let i = 0; i < Math.min(count, ordered.length); i += 1) {
    picked.push(shuffleQuestionOptions(ordered[i]));
  }

  // Only repeat within the same deck if total available questions < requested count
  while (picked.length < count && ordered.length > 0) {
    const extra = ordered[picked.length % ordered.length];
    picked.push(shuffleQuestionOptions(extra));
  }

  if (options?.recordHistory !== false) {
    const updatedHistory = [...getRecentQuestionIds()];
    for (const q of picked) {
      const idx = updatedHistory.indexOf(q.id);
      if (idx >= 0) updatedHistory.splice(idx, 1);
      updatedHistory.push(q.id);
    }
    saveRecentQuestionIds(updatedHistory);
  }

  return picked;
}

function makeUniqueNumericOptions(correct: number, candidates: number[]): { options: string[]; correctIndex: number } {
  const set = new Set<number>([correct]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (Number.isFinite(c) && c !== correct) set.add(c);
  }
  let offset = 1;
  while (set.size < 4) {
    set.add(correct + offset);
    if (set.size < 4 && correct - offset >= 0) set.add(correct - offset);
    offset += 1;
  }
  const arr = shuffleArray(Array.from(set).map(String));
  return {
    options: arr,
    correctIndex: arr.indexOf(String(correct)),
  };
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function resolveLevelFromGrade(grade: Exclude<GradeChoice, 'all'>): EducationLevel {
  if (grade === 'mam_non') return 'mam_non';
  if (grade === 'gdtx') return 'gdtx';
  if (grade <= 5) return 'tieu_hoc';
  if (grade <= 9) return 'thcs';
  return 'thpt';
}

function resolveGradeLabel(grade: Exclude<GradeChoice, 'all'>): string {
  return grade === 'mam_non' ? 'Mầm non' : grade === 'gdtx' ? 'GDTX' : `Lớp ${grade}`;
}

/**
 * Generates fresh, grade-accurate questions across Math and key subjects so students never run out of diverse challenges.
 */
export function generateGradeBonusQuestions(
  grade: GradeChoice,
  subjectFilter: string,
  seed: number
): Question[] {
  if (grade === 'all') return [];

  const level = resolveLevelFromGrade(grade);
  const gradeNum = typeof grade === 'number' ? grade : undefined;
  const gradeLabel = resolveGradeLabel(grade);
  const out: Question[] = [];

  const includeMath = subjectFilter === 'all' || subjectFilter === 'toan';
  const includeEnglish = subjectFilter === 'all' || subjectFilter === 'tieng_anh';
  const includeScience =
    subjectFilter === 'all' ||
    subjectFilter === 'khtn' ||
    subjectFilter === 'vat_ly' ||
    subjectFilter === 'hoa_hoc' ||
    subjectFilter === 'sinh_hoc';
  const includeTech = subjectFilter === 'all' || subjectFilter === 'tin_hoc';
  const includeHistoryGeo = subjectFilter === 'all' || subjectFilter === 'lich_su' || subjectFilter === 'dia_ly';

  if (includeMath) {
    for (let i = 0; i < 6; i += 1) {
      const qId = `q_dyn_toan_${grade}_${seed}_${i}`;

      if (grade === 'mam_non') {
        const a = randInt(1, 5);
        const b = randInt(1, 4);
        const ans = a + b;
        const { options, correctIndex } = makeUniqueNumericOptions(ans, [ans - 1, ans + 1, ans + 2]);
        out.push({
          id: qId,
          subjectId: 'toan',
          level,
          difficulty: 'easy',
          prompt: `${gradeLabel}: Có ${a} quả táo và thêm ${b} quả táo nữa. Tất cả có mấy quả táo?`,
          options,
          correctIndex,
          explanation: `${a} thêm ${b} bằng ${ans} quả táo.`,
          hint: `Bé đếm tiếp từ ${a} thêm ${b} bước nhé.`,
        });
        continue;
      }

      if (typeof grade === 'number' && grade <= 2) {
        const a = randInt(grade === 1 ? 3 : 12, grade === 1 ? 15 : 48);
        const b = randInt(2, grade === 1 ? 9 : 29);
        const isAdd = i % 2 === 0;
        const correctVal = isAdd ? a + b : a;
        const prompt = isAdd
          ? `${gradeLabel}: Tính nhanh ${a} + ${b} = ?`
          : `${gradeLabel}: Kết quả của phép trừ ${a + b} - ${b} là bao nhiêu?`;
        const { options, correctIndex } = makeUniqueNumericOptions(correctVal, [
          correctVal + 10,
          correctVal + 1,
          Math.max(0, correctVal - 2),
        ]);
        out.push({
          id: qId,
          subjectId: 'toan',
          level,
          gradeNumber: gradeNum,
          difficulty: 'easy',
          prompt,
          options,
          correctIndex,
          explanation: isAdd ? `${a} + ${b} = ${correctVal}.` : `${a + b} - ${b} = ${correctVal}.`,
          hint: 'Tính cẩn thận hàng đơn vị trước rồi tới hàng chục.',
        });
        continue;
      }

      if (typeof grade === 'number' && grade <= 5) {
        const variant = i % 3;
        if (variant === 0) {
          const w = randInt(4, 14);
          const h = randInt(w + 2, 20);
          const peri = (w + h) * 2;
          const { options, correctIndex } = makeUniqueNumericOptions(peri, [w + h, w * h, peri + 4]);
          out.push({
            id: qId,
            subjectId: 'toan',
            level,
            gradeNumber: gradeNum,
            difficulty: 'medium',
            prompt: `${gradeLabel}: Chu vi hình chữ nhật có chiều dài ${h} cm và chiều rộng ${w} cm là bao nhiêu cm?`,
            options,
            correctIndex,
            explanation: `Chu vi = (${h} + ${w}) × 2 = ${peri} cm.`,
            hint: 'Chu vi hình chữ nhật = (dài + rộng) × 2.',
          });
        } else if (variant === 1) {
          const a = randInt(12, 35);
          const b = randInt(3, 9);
          const ans = a * b;
          const { options, correctIndex } = makeUniqueNumericOptions(ans, [ans + b, ans - a, ans + 10]);
          out.push({
            id: qId,
            subjectId: 'toan',
            level,
            gradeNumber: gradeNum,
            difficulty: 'medium',
            prompt: `${gradeLabel}: Một hộp có ${a} viên bi. Hỏi ${b} hộp như thế có tất cả bao nhiêu viên bi?`,
            options,
            correctIndex,
            explanation: `${a} × ${b} = ${ans} viên bi.`,
            hint: `Thực hiện phép nhân ${a} × ${b}.`,
          });
        } else {
          const part = randInt(2, 9);
          const whole = part * randInt(3, 8);
          const ans = whole / part;
          const { options, correctIndex } = makeUniqueNumericOptions(ans, [ans + 1, ans * 2, Math.max(1, ans - 1)]);
          out.push({
            id: qId,
            subjectId: 'toan',
            level,
            gradeNumber: gradeNum,
            difficulty: 'easy',
            prompt: `${gradeLabel}: Kết quả của phép chia ${whole} : ${part} là:`,
            options,
            correctIndex,
            explanation: `${whole} : ${part} = ${ans} vì ${ans} × ${part} = ${whole}.`,
            hint: `Nhẩm xem ${part} nhân mấy thì bằng ${whole}.`,
          });
        }
        continue;
      }

      if (grade === 6) {
        const variant = i % 4;
        if (variant === 0) {
          const base = randInt(2, 5);
          const exp = randInt(2, 3);
          const addVal = randInt(4, 15);
          const ans = Math.pow(base, exp) + addVal;
          const { options, correctIndex } = makeUniqueNumericOptions(ans, [
            base * exp + addVal,
            Math.pow(base, exp),
            ans + 4,
          ]);
          out.push({
            id: qId,
            subjectId: 'toan',
            level,
            gradeNumber: 6,
            difficulty: 'medium',
            prompt: `Lớp 6: Giá trị của biểu thức ${base}^${exp} + ${addVal} bằng bao nhiêu?`,
            options,
            correctIndex,
            explanation: `${base}^${exp} = ${Math.pow(base, exp)}, cộng thêm ${addVal} được ${ans}.`,
            hint: `Tính lũy thừa ${base}^${exp} trước khi thực hiện phép cộng.`,
          });
        } else if (variant === 1) {
          const a = randInt(-18, -3);
          const b = randInt(5, 22);
          const ans = a + b;
          const { options, correctIndex } = makeUniqueNumericOptions(ans, [-ans, a - b, ans + 3]);
          out.push({
            id: qId,
            subjectId: 'toan',
            level,
            gradeNumber: 6,
            difficulty: 'easy',
            prompt: `Lớp 6: Tổng của hai số nguyên (${a}) + ${b} bằng:`,
            options,
            correctIndex,
            explanation: `(${a}) + ${b} = ${ans}.`,
            hint: 'Cộng hai số nguyên khác dấu: lấy phần tự nhiên lớn hơn trừ phần bé hơn và giữ dấu số lớn hơn.',
          });
        } else if (variant === 2) {
          const g = randInt(3, 9);
          const x = g * randInt(2, 5);
          const y = g * randInt(3, 7);
          const realGcd = gcd(x, y);
          const { options, correctIndex } = makeUniqueNumericOptions(realGcd, [1, realGcd * 2, Math.min(x, y)]);
          out.push({
            id: qId,
            subjectId: 'toan',
            level,
            gradeNumber: 6,
            difficulty: 'hard',
            prompt: `Lớp 6: Ước chung lớn nhất ƯCLN(${x}, ${y}) là số nào?`,
            options,
            correctIndex,
            explanation: `Số tự nhiên lớn nhất mà cả ${x} và ${y} cùng chia hết là ${realGcd}.`,
            hint: `Phân tích ${x} và ${y} ra thừa số nguyên tố để tìm thừa số chung.`,
          });
        } else {
          const d1 = randInt(4, 10) * 2;
          const d2 = randInt(3, 9);
          const area = (d1 * d2) / 2;
          const { options, correctIndex } = makeUniqueNumericOptions(area, [d1 * d2, d1 + d2, area + 6]);
          out.push({
            id: qId,
            subjectId: 'toan',
            level,
            gradeNumber: 6,
            difficulty: 'medium',
            prompt: `Lớp 6: Diện tích hình thoi có độ dài hai đường chéo lần lượt là ${d1} cm và ${d2} cm bằng:`,
            options,
            correctIndex,
            explanation: `Diện tích hình thoi = (${d1} × ${d2}) : 2 = ${area} cm².`,
            hint: 'Nhớ công thức diện tích hình thoi bằng nửa tích hai đường chéo.',
          });
        }
        continue;
      }

      if (typeof grade === 'number' && grade <= 9) {
        const x = randInt(2, 12);
        const a = randInt(2, 6);
        const b = randInt(3, 15);
        const c = a * x + b;
        const { options, correctIndex } = makeUniqueNumericOptions(x, [x + 1, x + 2, Math.max(1, x - 1)]);
        out.push({
          id: qId,
          subjectId: 'toan',
          level,
          gradeNumber: gradeNum,
          difficulty: 'medium',
          prompt: `${gradeLabel}: Tìm nghiệm x của phương trình ${a}x + ${b} = ${c}`,
          options,
          correctIndex,
          explanation: `${a}x = ${c} - ${b} = ${c - b}, suy ra x = ${x}.`,
          hint: `Chuyển ${b} sang vế phải rồi chia cho ${a}.`,
        });
        continue;
      }

      const a = randInt(2, 7);
      const d = randInt(2, 6);
      const n = randInt(4, 7);
      const un = a + (n - 1) * d;
      const { options, correctIndex } = makeUniqueNumericOptions(un, [a + n * d, un - d, un + 2]);
      out.push({
        id: qId,
        subjectId: 'toan',
        level,
        ...(gradeNum ? { gradeNumber: gradeNum } : {}),
        difficulty: 'hard',
        prompt: `${gradeLabel}: Cho cấp số cộng có số hạng đầu u1 = ${a} và công sai d = ${d}. Số hạng thứ ${n} (u${n}) bằng:`,
        options,
        correctIndex,
        explanation: `u${n} = u1 + (${n} - 1)d = ${a} + ${n - 1} × ${d} = ${un}.`,
        hint: 'Áp dụng công thức un = u1 + (n - 1)d.',
      });
    }
  }

  // Dynamic Physics / Science questions (grade-aware)
  if (includeScience) {
    if (typeof grade === 'number' && grade >= 6 && grade <= 9) {
      const m = randInt(2, 9);
      const v = randInt(2, 5);
      const density = randInt(7, 12) * 100;
      const mass = Math.round((density * v) / 10);
      const speed = randInt(10, 25);
      const hours = randInt(2, 4);
      const dist = speed * hours;
      const targetSub = subjectFilter === 'vat_ly' ? 'vat_ly' : subjectFilter === 'hoa_hoc' ? 'hoa_hoc' : 'khtn';

      const distOpts = makeUniqueNumericOptions(dist, [speed + hours, dist + 10, Math.max(5, dist - 5)]);
      out.push({
        id: `q_dyn_sci_${grade}_${seed}_0`,
        subjectId: targetSub,
        level,
        gradeNumber: gradeNum,
        difficulty: 'easy',
        prompt: `${gradeLabel}: Một xe đạp đi đều với tốc độ ${speed} km/h trong ${hours} giờ. Quãng đường đi được là bao nhiêu km?`,
        options: distOpts.options.map((o) => `${o} km`),
        correctIndex: distOpts.correctIndex,
        explanation: `Quãng đường s = v × t = ${speed} × ${hours} = ${dist} km.`,
        hint: 'Áp dụng công thức s = v × t.',
      });

      const weight = m * 10;
      const wOpts = makeUniqueNumericOptions(weight, [m, weight + 10, Math.max(1, weight - 5)]);
      out.push({
        id: `q_dyn_sci_${grade}_${seed}_1`,
        subjectId: subjectFilter === 'vat_ly' ? 'vat_ly' : 'khtn',
        level,
        gradeNumber: gradeNum,
        difficulty: 'medium',
        prompt: `${gradeLabel}: Một vật có khối lượng ${m} kg đặt trên mặt đất có trọng lượng xấp xỉ bao nhiêu Newton (lấy P = 10 × m)?`,
        options: wOpts.options.map((o) => `${o} N`),
        correctIndex: wOpts.correctIndex,
        explanation: `Trọng lượng P = 10 × m = 10 × ${m} = ${weight} N.`,
        hint: 'Sử dụng công thức gần đúng P = 10 × m.',
      });

      if (subjectFilter === 'hoa_hoc' || subjectFilter === 'all' || subjectFilter === 'khtn') {
        const massOpts = makeUniqueNumericOptions(mass, [density, mass + 100, Math.max(50, mass - 100)]);
        out.push({
          id: `q_dyn_sci_${grade}_${seed}_2`,
          subjectId: subjectFilter === 'hoa_hoc' ? 'hoa_hoc' : 'khtn',
          level,
          gradeNumber: gradeNum,
          difficulty: 'hard',
          prompt: `${gradeLabel}: Khối lượng riêng của một chất là ${density} kg/m³. Thể tích 0,${v} m³ chất đó có khối lượng bao nhiêu kg?`,
          options: massOpts.options.map((o) => `${o} kg`),
          correctIndex: massOpts.correctIndex,
          explanation: `Khối lượng m = D × V = ${density} × 0,${v} = ${mass} kg.`,
          hint: 'Công thức tính khối lượng theo khối lượng riêng: m = D × V.',
        });
      }
    } else if (typeof grade === 'number' && grade >= 10) {
      const u = randInt(6, 18) * 2;
      const r = randInt(2, 6);
      const current = u / r;
      const cOpts = makeUniqueNumericOptions(current, [u * r, current + 2, Math.max(1, current - 1)]);
      out.push({
        id: `q_dyn_phy_${grade}_${seed}_0`,
        subjectId: subjectFilter === 'vat_ly' ? 'vat_ly' : 'khtn',
        level,
        gradeNumber: gradeNum,
        difficulty: 'medium',
        prompt: `${gradeLabel}: Đặt hiệu điện thế U = ${u} V vào hai đầu điện trở R = ${r} Ω. Cường độ dòng điện chạy qua điện trở là:`,
        options: cOpts.options.map((o) => `${o} A`),
        correctIndex: cOpts.correctIndex,
        explanation: `Theo định luật Ôm: I = U / R = ${u} / ${r} = ${current} A.`,
        hint: 'Nhớ công thức định luật Ôm I = U / R.',
      });
    }
  }

  // Dynamic English questions (grade-aware)
  if (includeEnglish) {
    const enPool =
      grade === 'mam_non' || (typeof grade === 'number' && grade <= 5)
        ? [
            {
              p: `${gradeLabel}: Từ tiếng Anh nào có nghĩa là "quyển sách"?`,
              opts: ['Book', 'Chair', 'Window', 'Pencil'],
              c: 0,
              exp: '"Book" nghĩa là quyển sách.',
              h: 'Bắt đầu bằng chữ B.',
            },
            {
              p: `${gradeLabel}: Chọn từ chỉ màu "xanh dương" trong tiếng Anh:`,
              opts: ['Blue', 'Yellow', 'Green', 'Red'],
              c: 0,
              exp: '"Blue" là màu xanh dương.',
              h: 'Màu của bầu trời quang đãng.',
            },
          ]
        : typeof grade === 'number' && grade <= 9
          ? [
              {
                p: `${gradeLabel}: Choose the correct verb: "She ____ to school by bicycle every day."`,
                opts: ['goes', 'go', 'going', 'went'],
                c: 0,
                exp: 'Thì hiện tại đơn với chủ ngữ số ít "She" dùng động từ thêm "-es": goes.',
                h: 'Chú ý dấu hiệu "every day" (thì hiện tại đơn) và chủ ngữ "She".',
              },
              {
                p: `${gradeLabel}: Which word means "bảo vệ môi trường" in English?`,
                opts: ['Protect the environment', 'Cut down trees', 'Waste water', 'Burn plastic'],
                c: 0,
                exp: '"Protect the environment" có nghĩa là bảo vệ môi trường.',
                h: '"Protect" nghĩa là bảo vệ.',
              },
            ]
          : [
              {
                p: `${gradeLabel}: Choose the best connector: "____ it rained heavily, the students arrived on time."`,
                opts: ['Although', 'Because', 'Despite', 'Therefore'],
                c: 0,
                exp: '"Although + mệnh đề" diễn tả sự nhượng bộ (Mặc dù...).',
                h: 'Sau chỗ trống là một mệnh đề hoàn chỉnh (S + V).',
              },
              {
                p: `${gradeLabel}: Identify the closest meaning to "sustainable":`,
                opts: ['Eco-friendly and long-lasting', 'Temporary and fragile', 'Extremely expensive', 'Completely outdated'],
                c: 0,
                exp: '"Sustainable" nghĩa là bền vững, thân thiện lâu dài.',
                h: 'Thường gặp trong cụm "sustainable development".',
              },
            ];

    enPool.forEach((item, i) => {
      out.push({
        id: `q_dyn_en_${grade}_${seed}_${i}`,
        subjectId: 'tieng_anh',
        level,
        ...(gradeNum ? { gradeNumber: gradeNum } : {}),
        difficulty: grade === 'mam_non' ? 'easy' : 'medium',
        prompt: item.p,
        options: item.opts,
        correctIndex: item.c,
        explanation: item.exp,
        hint: item.h,
      });
    });
  }

  // Dynamic Computer Science / Informatics questions
  if (includeTech) {
    const bits = randInt(2, 4);
    const bytesVal = bits * 1024;
    const { options, correctIndex } = makeUniqueNumericOptions(bytesVal, [bits * 1000, bits * 512, bytesVal + 256]);
    out.push({
      id: `q_dyn_tin_${grade}_${seed}_0`,
      subjectId: 'tin_hoc',
      level,
      ...(gradeNum ? { gradeNumber: gradeNum } : {}),
      difficulty: typeof grade === 'number' && grade >= 10 ? 'hard' : 'medium',
      prompt: `${gradeLabel}: Trong tin học, ${bits} KB (Kilobyte theo chuẩn nhị phân 1 KB = 1024 Byte) bằng bao nhiêu Byte?`,
      options: options.map((o) => `${o} Byte`),
      correctIndex,
      explanation: `1 KB = 1024 Byte, suy ra ${bits} KB = ${bits} × 1024 = ${bytesVal} Byte.`,
      hint: 'Nhân số KB với 1024.',
    });
  }

  // Dynamic History / Geography questions
  if (includeHistoryGeo) {
    out.push({
      id: `q_dyn_hist_${grade}_${seed}_0`,
      subjectId: subjectFilter === 'dia_ly' ? 'dia_ly' : 'lich_su',
      level,
      ...(gradeNum ? { gradeNumber: gradeNum } : {}),
      difficulty: 'easy',
      prompt:
        subjectFilter === 'dia_ly'
          ? `${gradeLabel}: Việt Nam nằm ở khu vực nào của châu Á?`
          : `${gradeLabel}: Chiến thắng Bạch Đằng năm 938 gắn với tên tuổi vị anh hùng nào?`,
      options:
        subjectFilter === 'dia_ly'
          ? ['Đông Nam Á', 'Tây Á', 'Bắc Âu', 'Nam Mỹ']
          : ['Ngô Quyền', 'Lý Thường Kiệt', 'Trần Hưng Đạo', 'Quang Trung'],
      correctIndex: 0,
      explanation:
        subjectFilter === 'dia_ly'
          ? 'Việt Nam nằm ở rìa phía Đông bán đảo Đông Dương thuộc khu vực Đông Nam Á.'
          : 'Năm 938, Ngô Quyền lãnh đạo nhân dân đánh tan quân Nam Hán trên sông Bạch Đằng.',
      hint: subjectFilter === 'dia_ly' ? 'Khu vực ASEAN.' : 'Sự kiện mở ra thời kỳ độc lập tự chủ lâu dài.',
    });
  }

  return out;
}

// =====================================================================
// FILL IN THE BLANKS ENGINE (Điền từ còn thiếu)
// =====================================================================

export interface FillBlankItem {
  id: string;
  subjectId: string;
  sentenceBefore: string;
  sentenceAfter: string;
  answer: string;
  wordBank: string[];
  hint: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

const RECENT_FILL_KEY = 'eduverse_recent_fill_ids_v1';

interface RawFillTemplate {
  id: string;
  subjectId: string;
  minGrade: number; // 0 = mam_non
  maxGrade: number; // 13 = gdtx/all
  before: string;
  after: string;
  answer: string;
  distractors: string[];
  hint: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

const CURATED_FILL_TEMPLATES: RawFillTemplate[] = [
  {
    id: 'fb_mam_1',
    subjectId: 'toan',
    minGrade: 0,
    maxGrade: 2,
    before: 'Số liền sau của số 9 là số',
    after: '.',
    answer: '10',
    distractors: ['8', '11', '7', '12', '6'],
    hint: 'Đếm tiếp thêm 1 đơn vị sau số 9.',
    explanation: '9 + 1 = 10, nên số liền sau của 9 là 10.',
    difficulty: 'easy',
  },
  {
    id: 'fb_tieu_van',
    subjectId: 'ngu_van',
    minGrade: 0,
    maxGrade: 5,
    before: 'Trong câu "Mặt trời tỏa nắng vàng rực rỡ", từ chỉ màu sắc là',
    after: '.',
    answer: 'vàng',
    distractors: ['nắng', 'tỏa', 'mặt trời', 'rực', 'tròn'],
    hint: 'Tìm tính từ chỉ màu sắc của ánh nắng.',
    explanation: '"Vàng" là từ chỉ màu sắc nổi bật trong câu.',
    difficulty: 'easy',
  },
  {
    id: 'fb_toan_peri',
    subjectId: 'toan',
    minGrade: 3,
    maxGrade: 7,
    before: 'Muốn tính chu vi hình vuông, ta lấy độ dài một cạnh nhân với',
    after: '.',
    answer: '4',
    distractors: ['2', '3', '6', '8', '5'],
    hint: 'Hình vuông có mấy cạnh bằng nhau?',
    explanation: 'Chu vi hình vuông bằng độ dài 1 cạnh nhân 4.',
    difficulty: 'easy',
  },
  {
    id: 'fb_toan_6_prime',
    subjectId: 'toan',
    minGrade: 6,
    maxGrade: 9,
    before: 'Số nguyên tố chẵn duy nhất trong tập hợp số tự nhiên là số',
    after: '.',
    answer: '2',
    distractors: ['4', '0', '1', '6', '3'],
    hint: 'Số nguyên tố nhỏ nhất lớn hơn 1.',
    explanation: 'Số 2 chỉ có đúng hai ước là 1 và 2 nên là số nguyên tố chẵn duy nhất.',
    difficulty: 'medium',
  },
  {
    id: 'fb_toan_7_triangle',
    subjectId: 'toan',
    minGrade: 6,
    maxGrade: 12,
    before: 'Tổng ba góc trong của một tam giác bất kỳ luôn bằng',
    after: 'độ.',
    answer: '180',
    distractors: ['90', '360', '120', '270', '100'],
    hint: 'Bằng một góc bẹt.',
    explanation: 'Định lý tổng ba góc của tam giác bằng 180°.',
    difficulty: 'easy',
  },
  {
    id: 'fb_toan_10_vec',
    subjectId: 'toan',
    minGrade: 10,
    maxGrade: 13,
    before: 'Hai vectơ vuông góc với nhau khi và chỉ khi tích vô hướng của chúng bằng',
    after: '.',
    answer: '0',
    distractors: ['1', '-1', '90', '2', '180'],
    hint: 'Cos của góc 90° bằng bao nhiêu?',
    explanation: 'Vì cos(90°) = 0 nên tích vô hướng của hai vectơ vuông góc bằng 0.',
    difficulty: 'hard',
  },
  {
    id: 'fb_van_6_lay',
    subjectId: 'ngu_van',
    minGrade: 4,
    maxGrade: 13,
    before: 'Trong Tiếng Việt, các từ như "long lanh", "rì rào" thuộc loại từ',
    after: '.',
    answer: 'láy',
    distractors: ['ghép', 'đơn', 'mượn', 'chỉ', 'đại'],
    hint: 'Các tiếng lặp lại âm đầu hoặc vần.',
    explanation: 'Từ láy tạo nên nhờ phối hợp các tiếng có quan hệ về âm thanh.',
    difficulty: 'medium',
  },
  {
    id: 'fb_en_elem',
    subjectId: 'tieng_anh',
    minGrade: 0,
    maxGrade: 6,
    before: 'Hoàn thành câu tiếng Anh: "Good morning! How',
    after: 'you today?"',
    answer: 'are',
    distractors: ['is', 'am', 'do', 'has', 'be'],
    hint: 'Động từ "to be" đi với chủ ngữ "you".',
    explanation: 'Với chủ ngữ "you" ở thì hiện tại đơn ta dùng "are".',
    difficulty: 'easy',
  },
  {
    id: 'fb_en_mid',
    subjectId: 'tieng_anh',
    minGrade: 6,
    maxGrade: 13,
    before: 'Hoàn thành câu: "If we plant more trees, the air will',
    after: 'cleaner."',
    answer: 'become',
    distractors: ['became', 'becoming', 'becomes', 'being', 'got'],
    hint: 'Sau trợ động từ "will" dùng động từ nguyên mẫu.',
    explanation: 'Câu điều kiện loại 1: will + V (nguyên mẫu không to) -> become.',
    difficulty: 'medium',
  },
  {
    id: 'fb_khtn_photo',
    subjectId: 'khtn',
    minGrade: 4,
    maxGrade: 9,
    before: 'Trong quá trình quang hợp, cây xanh hấp thụ khí',
    after: 'và giải phóng khí ôxi.',
    answer: 'CO2',
    distractors: ['N2', 'H2', 'CH4', 'He', 'SO2'],
    hint: 'Khí cacbonic (Carbon dioxide).',
    explanation: 'Cây xanh dùng ánh sáng, nước và khí CO2 để tổng hợp chất hữu cơ và thải ra O2.',
    difficulty: 'easy',
  },
  {
    id: 'fb_ly_ohm',
    subjectId: 'vat_ly',
    minGrade: 7,
    maxGrade: 13,
    before: 'Đơn vị đo cường độ dòng điện trong hệ SI là',
    after: '.',
    answer: 'Ampe',
    distractors: ['Vôn', 'Ôm', 'Oát', 'Jun', 'Newton'],
    hint: 'Ký hiệu là chữ A.',
    explanation: 'Cường độ dòng điện có đơn vị chuẩn là Ampe (A).',
    difficulty: 'medium',
  },
  {
    id: 'fb_hoa_water',
    subjectId: 'hoa_hoc',
    minGrade: 6,
    maxGrade: 13,
    before: 'Công thức hóa học của phân tử nước tinh khiết là',
    after: '.',
    answer: 'H2O',
    distractors: ['CO2', 'NaCl', 'O2', 'H2SO4', 'NH3'],
    hint: 'Gồm 2 nguyên tử Hiđro và 1 nguyên tử Oxi.',
    explanation: 'Phân tử nước gồm 2 nguyên tử H liên kết với 1 nguyên tử O (H2O).',
    difficulty: 'easy',
  },
  {
    id: 'fb_sinh_cell',
    subjectId: 'sinh_hoc',
    minGrade: 6,
    maxGrade: 13,
    before: 'Bào quan được ví như "nhà máy năng lượng" cung cấp ATP cho tế bào là',
    after: '.',
    answer: 'ti thể',
    distractors: ['nhân tế bào', 'ribôxôm', 'không bào', 'lục lạp', 'màng sinh chất'],
    hint: 'Nơi diễn ra hô hấp tế bào tạo ATP.',
    explanation: 'Ti thể chuyển hóa năng lượng trong chất hữu cơ thành ATP cho tế bào hoạt động.',
    difficulty: 'hard',
  },
  {
    id: 'fb_su_938',
    subjectId: 'lich_su',
    minGrade: 4,
    maxGrade: 13,
    before: 'Năm 938, anh hùng dân tộc',
    after: 'đã chỉ huy quân dân đánh thắng quân Nam Hán trên sông Bạch Đằng.',
    answer: 'Ngô Quyền',
    distractors: ['Lý Thường Kiệt', 'Trần Hưng Đạo', 'Lê Lợi', 'Quang Trung', 'Đinh Bộ Lĩnh'],
    hint: 'Vị vua đầu tiên xưng vương đóng đô ở Cổ Loa sau thời Bắc thuộc.',
    explanation: 'Chiến thắng Bạch Đằng năm 938 của Ngô Quyền mở ra kỷ nguyên độc lập lâu dài.',
    difficulty: 'easy',
  },
  {
    id: 'fb_dia_vn',
    subjectId: 'dia_ly',
    minGrade: 3,
    maxGrade: 13,
    before: 'Ngọn núi cao nhất Việt Nam nằm trên dãy Hoàng Liên Sơn có tên là',
    after: '.',
    answer: 'Fansipan',
    distractors: ['Bạch Mã', 'Bà Đen', 'Ngọc Linh', 'Langbiang', 'Tam Đảo'],
    hint: 'Được mệnh danh là "Nóc nhà Đông Dương".',
    explanation: 'Đỉnh Fansipan cao 3.147 m là ngọn núi cao nhất Việt Nam.',
    difficulty: 'medium',
  },
  {
    id: 'fb_tin_cpu',
    subjectId: 'tin_hoc',
    minGrade: 3,
    maxGrade: 13,
    before: 'Bộ phận được xem là "bộ não" xử lý mọi phép tính của máy tính là',
    after: '.',
    answer: 'CPU',
    distractors: ['RAM', 'Chuột', 'Màn hình', 'Loa', 'USB'],
    hint: 'Viết tắt của Central Processing Unit.',
    explanation: 'CPU (Bộ xử lý trung tâm) thực hiện các câu lệnh và xử lý dữ liệu.',
    difficulty: 'easy',
  },
  {
    id: 'fb_gdcd_resp',
    subjectId: 'gdcd',
    minGrade: 1,
    maxGrade: 13,
    before: 'Khi gặp người lớn tuổi, học sinh cần chào hỏi',
    after: 'và lễ phép.',
    answer: 'lịch sự',
    distractors: ['thờ ơ', 'nóng nảy', 'vội vàng', 'ồn ào', 'bỏ đi'],
    hint: 'Thể hiện sự tôn trọng và văn hóa giao tiếp tốt.',
    explanation: 'Chào hỏi lịch sự, lễ phép thể hiện nếp sống văn minh của học sinh.',
    difficulty: 'easy',
  },
  {
    id: 'fb_kns_fire',
    subjectId: 'ky_nang_song',
    minGrade: 0,
    maxGrade: 13,
    before: 'Khi phát hiện cháy lớn hoặc khói độc trong nhà, số điện thoại gọi lực lượng Cứu hỏa khẩn cấp tại Việt Nam là',
    after: '.',
    answer: '114',
    distractors: ['113', '115', '111', '108', '1900'],
    hint: '113 là công an, 115 là cấp cứu y tế, còn cứu hỏa là...',
    explanation: '114 là tổng đài báo cháy và cứu nạn cứu hộ toàn quốc.',
    difficulty: 'medium',
  },
  {
    id: 'fb_art_color',
    subjectId: 'nghe_thuat',
    minGrade: 0,
    maxGrade: 13,
    before: 'Pha trộn đều màu Đỏ với màu Vàng trong hội họa sẽ tạo ra màu',
    after: '.',
    answer: 'Cam',
    distractors: ['Tím', 'Xanh lục', 'Nâu đen', 'Xám', 'Chàm'],
    hint: 'Màu của quả cam chín.',
    explanation: 'Đỏ + Vàng = Cam; Vàng + Lam = Xanh lục; Đỏ + Lam = Tím.',
    difficulty: 'easy',
  },
];

function gradeToNumeric(grade: GradeChoice): number {
  if (grade === 'mam_non') return 0;
  if (grade === 'gdtx' || grade === 'all') return 10;
  return grade;
}

export function buildFillBlankRounds(
  questions: Question[],
  grade: GradeChoice,
  subjectFilter: string,
  difficulty: 'easy' | 'medium' | 'hard',
  count?: number,
  activeLesson?: Lesson | null
): FillBlankItem[] {
  const targetCount = count ?? (difficulty === 'easy' ? 5 : difficulty === 'medium' ? 6 : 7);
  const gNum = gradeToNumeric(grade);
  const wordBankSize = difficulty === 'easy' ? 4 : 6;

  // Load recent fill-blank history to avoid repeating
  let recentIds: string[] = [];
  try {
    const raw = window.sessionStorage.getItem(RECENT_FILL_KEY);
    if (raw) recentIds = JSON.parse(raw) as string[];
  } catch {
    recentIds = [];
  }
  const recentSet = new Set(recentIds);

  const items: FillBlankItem[] = [];

  // 0. If a specific SGK lesson is locked in scope, prioritize converting its questions FIRST
  if (activeLesson) {
    const lessonPool = questions.filter((q) => {
      const ans = (q.options[q.correctIndex] || '').trim();
      return (q.lessonId === activeLesson.id || questions.length <= 16) && ans.length >= 1 && ans.length <= 85;
    });

    const pickedLessonQs = selectDiverseQuestions(lessonPool, targetCount + 2, {
      preferredDifficulty: difficulty,
      recordHistory: false,
    });

    for (const q of pickedLessonQs) {
      const ans = (q.options[q.correctIndex] || '').trim();
      const otherOpts = q.options.filter((_, idx) => idx !== q.correctIndex && _.trim().length > 0);
      const bank = shuffleArray([ans, ...otherOpts]).slice(0, Math.min(wordBankSize, q.options.length));
      if (!bank.includes(ans)) bank[0] = ans;

      const cleanPrompt = q.prompt.replace(/\s*\?$/, '');
      items.push({
        id: `fb_lesson_${q.id}`,
        subjectId: q.subjectId,
        sentenceBefore: `${cleanPrompt} — Đáp án đúng theo ${activeLesson.title} là`,
        sentenceAfter: '.',
        answer: ans,
        wordBank: shuffleArray(bank),
        hint: q.hint,
        explanation: q.explanation,
        difficulty: q.difficulty,
      });
    }
  }

  // 1. Curated templates filtered by grade and subject
  const matchingTemplates = CURATED_FILL_TEMPLATES.filter((t) => {
    const gOk = grade === 'all' || (gNum >= t.minGrade && gNum <= t.maxGrade);
    const sOk = subjectFilter === 'all' || t.subjectId === subjectFilter;
    return gOk && sOk;
  });

  // Sort preferred difficulty & unseen first
  const sortedTemplates = shuffleArray(matchingTemplates).sort((a, b) => {
    const aSeen = recentSet.has(a.id) ? 1 : 0;
    const bSeen = recentSet.has(b.id) ? 1 : 0;
    if (aSeen !== bSeen) return aSeen - bSeen;
    const aPref = a.difficulty === difficulty ? 0 : 1;
    const bPref = b.difficulty === difficulty ? 0 : 1;
    return aPref - bPref;
  });

  if (!activeLesson || items.length < targetCount) {
    for (const t of sortedTemplates) {
      if (items.some((x) => x.id === t.id)) continue;
      const distractors = shuffleArray(t.distractors).slice(0, wordBankSize - 1);
      items.push({
        id: t.id,
        subjectId: t.subjectId,
        sentenceBefore: t.before,
        sentenceAfter: t.after,
        answer: t.answer,
        wordBank: shuffleArray([t.answer, ...distractors]),
        hint: t.hint,
        explanation: t.explanation,
        difficulty: t.difficulty,
      });
    }
  }

  // 2. Convert suitable multiple-choice syllabus questions into fill-in-the-blank items!
  const qCandidates = selectDiverseQuestions(
    questions.filter((q) => {
      const ans = (q.options[q.correctIndex] || '').trim();
      const sOk = subjectFilter === 'all' || q.subjectId === subjectFilter;
      return sOk && ans.length >= 1 && ans.length <= 36;
    }),
    12,
    { preferredDifficulty: difficulty, recordHistory: false }
  );

  for (const q of qCandidates) {
    if (items.some((x) => x.id === `fb_lesson_${q.id}` || x.id === `fb_q_${q.id}`)) continue;
    const ans = (q.options[q.correctIndex] || '').trim();
    const otherOpts = q.options.filter((_, idx) => idx !== q.correctIndex && _.trim().length > 0);
    const bank = shuffleArray([ans, ...otherOpts]).slice(0, Math.min(wordBankSize, q.options.length));
    if (!bank.includes(ans)) bank[0] = ans;

    // Replace blank markers if present, otherwise frame nicely as a completion statement
    const hasBlankMarker = /____|\.\.\.|…|\?$/.test(q.prompt);
    let before = q.prompt;
    let after = '';
    if (q.prompt.includes('____')) {
      const parts = q.prompt.split('____');
      before = parts[0].trim();
      after = parts.slice(1).join('____').trim();
    } else if (hasBlankMarker) {
      before = `${q.prompt.replace(/\?$/, '')} — Đáp án đúng cần điền là`;
      after = '.';
    } else {
      before = `${q.prompt} — Điền từ/giá trị thích hợp:`;
      after = '';
    }

    items.push({
      id: `fb_q_${q.id}`,
      subjectId: q.subjectId,
      sentenceBefore: before,
      sentenceAfter: after,
      answer: ans,
      wordBank: shuffleArray(bank),
      hint: q.hint,
      explanation: q.explanation,
      difficulty: q.difficulty,
    });
  }

  // If still short (e.g. narrow subject), top up from grade-compatible curated templates
  if (items.length < targetCount) {
    const fallback = shuffleArray(
      CURATED_FILL_TEMPLATES.filter((t) => grade === 'all' || (gNum >= t.minGrade && gNum <= t.maxGrade))
    );
    for (const t of fallback) {
      if (items.some((x) => x.id === t.id)) continue;
      const distractors = shuffleArray(t.distractors).slice(0, wordBankSize - 1);
      items.push({
        id: t.id,
        subjectId: t.subjectId,
        sentenceBefore: t.before,
        sentenceAfter: t.after,
        answer: t.answer,
        wordBank: shuffleArray([t.answer, ...distractors]),
        hint: t.hint,
        explanation: t.explanation,
        difficulty: t.difficulty,
      });
      if (items.length >= targetCount) break;
    }
  }

  const finalPick = items.slice(0, targetCount);
  try {
    const nextHistory = [...recentIds, ...finalPick.map((x) => x.id)].slice(-36);
    window.sessionStorage.setItem(RECENT_FILL_KEY, JSON.stringify(nextHistory));
  } catch {
    // ignore
  }

  return finalPick;
}

// =====================================================================
// SEQUENCE ORDER ENGINE (Sắp xếp câu trả lời đúng)
// =====================================================================

export interface SequenceOrderItem {
  id: string;
  subjectId: string;
  title: string;
  instruction: string;
  correctOrder: string[];
  scrambledOrder: string[];
  hint: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

const RECENT_SEQ_KEY = 'eduverse_recent_seq_ids_v1';

interface RawSequenceTemplate {
  id: string;
  subjectId: string;
  minGrade: number;
  maxGrade: number;
  title: string;
  instruction: string;
  order: string[];
  hint: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

const CURATED_SEQUENCE_TEMPLATES: RawSequenceTemplate[] = [
  {
    id: 'seq_math_mam',
    subjectId: 'toan',
    minGrade: 0,
    maxGrade: 2,
    title: 'Đếm số tăng dần',
    instruction: 'Sắp xếp các số theo thứ tự từ bé đến lớn:',
    order: ['2', '5', '8', '11', '15'],
    hint: 'Số đứng sau luôn lớn hơn số đứng trước.',
    explanation: 'Thứ tự tăng dần chính xác là 2 < 5 < 8 < 11 < 15.',
    difficulty: 'easy',
  },
  {
    id: 'seq_math_frac',
    subjectId: 'toan',
    minGrade: 4,
    maxGrade: 7,
    title: 'So sánh phân số',
    instruction: 'Sắp xếp các phân số từ nhỏ đến lớn:',
    order: ['1/4', '1/3', '1/2', '3/4', '1'],
    hint: 'Quy đồng mẫu số chung là 12 hoặc đổi ra số thập phân (0.25, 0.33, 0.5, 0.75, 1).',
    explanation: '1/4 (0.25) < 1/3 (0.33) < 1/2 (0.5) < 3/4 (0.75) < 1.',
    difficulty: 'medium',
  },
  {
    id: 'seq_math_int6',
    subjectId: 'toan',
    minGrade: 6,
    maxGrade: 9,
    title: 'Thứ tự số nguyên âm và dương',
    instruction: 'Sắp xếp các số nguyên theo thứ tự tăng dần:',
    order: ['-12', '-5', '0', '3', '9', '14'],
    hint: 'Số nguyên âm có giá trị tuyệt đối càng lớn thì càng nhỏ.',
    explanation: 'Trên trục số từ trái sang phải: -12 < -5 < 0 < 3 < 9 < 14.',
    difficulty: 'medium',
  },
  {
    id: 'seq_math_pow10',
    subjectId: 'toan',
    minGrade: 7,
    maxGrade: 13,
    title: 'Giá trị biểu thức lũy thừa',
    instruction: 'Sắp xếp các biểu thức theo giá trị tăng dần:',
    order: ['2^0', '2^2', '3^2', '2^4', '5^2', '2^5'],
    hint: 'Tính từng giá trị: 2^0=1, 2^2=4, 3^2=9, 2^4=16, 5^2=25, 2^5=32.',
    explanation: '1 < 4 < 9 < 16 < 25 < 32.',
    difficulty: 'hard',
  },
  {
    id: 'seq_sci_water',
    subjectId: 'khtn',
    minGrade: 2,
    maxGrade: 9,
    title: 'Vòng tuần hoàn của nước',
    instruction: 'Sắp xếp đúng thứ tự 4 giai đoạn chính trong vòng tuần hoàn của nước:',
    order: ['Bốc hơi từ đại dương', 'Ngưng tụ thành mây', 'Mưa rơi xuống đất', 'Chảy về sông và biển'],
    hint: 'Bắt đầu từ lúc mặt trời làm nước nóng lên và bay hơi.',
    explanation: 'Nước bốc hơi -> ngưng tụ thành mây -> mưa rơi -> dòng chảy quay về sông biển.',
    difficulty: 'easy',
  },
  {
    id: 'seq_sci_solar',
    subjectId: 'khtn',
    minGrade: 3,
    maxGrade: 12,
    title: 'Hệ Mặt Trời từ trong ra ngoài',
    instruction: 'Sắp xếp các hành tinh từ gần Mặt Trời nhất ra xa dần:',
    order: ['Sao Thủy', 'Sao Kim', 'Trái Đất', 'Sao Hỏa', 'Sao Mộc', 'Sao Thổ'],
    hint: 'Thủy – Kim – Trái Đất – Hỏa – Mộc – Thổ.',
    explanation: 'Trật tự chuẩn tính từ Mặt Trời: Sao Thủy -> Sao Kim -> Trái Đất -> Sao Hỏa -> Sao Mộc -> Sao Thổ.',
    difficulty: 'medium',
  },
  {
    id: 'seq_sinh_digest',
    subjectId: 'sinh_hoc',
    minGrade: 5,
    maxGrade: 13,
    title: 'Đường đi của thức ăn',
    instruction: 'Sắp xếp đúng hành trình tiêu hóa thức ăn trong cơ thể người:',
    order: ['Khoang miệng', 'Thực quản', 'Dạ dày', 'Ruột non', 'Ruột già'],
    hint: 'Bắt đầu từ nơi nhai thức ăn đến nơi hấp thụ và thải bã.',
    explanation: 'Thức ăn đi qua: Khoang miệng -> Thực quản -> Dạ dày -> Ruột non -> Ruột già.',
    difficulty: 'medium',
  },
  {
    id: 'seq_su_vn',
    subjectId: 'lich_su',
    minGrade: 4,
    maxGrade: 13,
    title: 'Dòng thời gian Lịch sử Việt Nam',
    instruction: 'Sắp xếp các sự kiện lịch sử theo trình tự thời gian từ sớm đến muộn:',
    order: [
      'Ngô Quyền thắng trận Bạch Đằng (938)',
      'Lý Công Uẩn dời đô về Thăng Long (1010)',
      'Chiến thắng Điện Biên Phủ (1954)',
      'Giải phóng miền Nam thống nhất đất nước (1975)',
    ],
    hint: 'Từ thế kỷ X -> XI -> thế kỷ XX.',
    explanation: 'Trình tự niên đại: 938 -> 1010 -> 1954 -> 1975.',
    difficulty: 'easy',
  },
  {
    id: 'seq_tin_units',
    subjectId: 'tin_hoc',
    minGrade: 3,
    maxGrade: 13,
    title: 'Đơn vị đo dung lượng bộ nhớ',
    instruction: 'Sắp xếp các đơn vị lưu trữ dữ liệu từ nhỏ đến lớn:',
    order: ['Bit', 'Byte', 'Kilobyte (KB)', 'Megabyte (MB)', 'Gigabyte (GB)', 'Terabyte (TB)'],
    hint: '1 Byte = 8 Bit, sau đó cứ nhân 1024 lần lượt KB -> MB -> GB -> TB.',
    explanation: 'Thứ tự tăng dần dung lượng: Bit < Byte < KB < MB < GB < TB.',
    difficulty: 'medium',
  },
  {
    id: 'seq_en_elem',
    subjectId: 'tieng_anh',
    minGrade: 0,
    maxGrade: 6,
    title: 'Ghép câu tiếng Anh chuẩn',
    instruction: 'Sắp xếp các từ thành câu tiếng Anh đúng ngữ pháp:',
    order: ['I', 'love', 'learning', 'science', 'at', 'school.'],
    hint: 'Cấu trúc: Chủ ngữ (I) + Động từ (love) + V-ing + Tân ngữ + Trạng ngữ.',
    explanation: 'Câu đúng: "I love learning science at school."',
    difficulty: 'easy',
  },
  {
    id: 'seq_en_adv',
    subjectId: 'tieng_anh',
    minGrade: 6,
    maxGrade: 13,
    title: 'Sắp xếp câu điều kiện tiếng Anh',
    instruction: 'Sắp xếp các cụm từ thành câu hoàn chỉnh:',
    order: ['If we', 'protect', 'our forests,', 'wild animals', 'will survive.'],
    hint: 'Mệnh đề If đứng đầu, theo sau là mệnh đề kết quả với "will".',
    explanation: 'Câu đúng: "If we protect our forests, wild animals will survive."',
    difficulty: 'hard',
  },
  {
    id: 'seq_van_story',
    subjectId: 'ngu_van',
    minGrade: 1,
    maxGrade: 13,
    title: 'Bố cục bài văn hoàn chỉnh',
    instruction: 'Sắp xếp các bước làm một bài văn theo đúng trình tự:',
    order: ['Tìm hiểu đề bài', 'Lập dàn ý chi tiết', 'Viết mở bài và thân bài', 'Viết kết bài', 'Đọc lại và sửa lỗi'],
    hint: 'Luôn hiểu đề và lập dàn ý trước khi đặt bút viết.',
    explanation: 'Quy trình chuẩn: Tìm hiểu đề -> Lập dàn ý -> Viết bài -> Kiểm tra sửa lỗi.',
    difficulty: 'easy',
  },
  {
    id: 'seq_dia_north_south',
    subjectId: 'dia_ly',
    minGrade: 4,
    maxGrade: 13,
    title: 'Hành trình xuyên Việt từ Bắc vào Nam',
    instruction: 'Sắp xếp các địa danh Việt Nam theo thứ tự từ Bắc vào Nam:',
    order: ['Hà Nội', 'Nghệ An', 'Huế', 'Đà Nẵng', 'Nha Trang', 'TP. Hồ Chí Minh'],
    hint: 'Xuất phát từ Thủ đô Hà Nội ở miền Bắc xuống đồng bằng sông Cửu Long.',
    explanation: 'Trình tự Bắc -> Trung -> Nam: Hà Nội -> Nghệ An -> Huế -> Đà Nẵng -> Nha Trang -> TP. Hồ Chí Minh.',
    difficulty: 'medium',
  },
];

function scrambleDistinct<T>(arr: T[]): T[] {
  if (arr.length <= 1) return [...arr];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const mixed = shuffleArray(arr);
    const same = mixed.every((val, i) => val === arr[i]);
    if (!same) return mixed;
  }
  return [...arr.slice(1), arr[0]];
}

export function buildSequenceOrderRounds(
  grade: GradeChoice,
  subjectFilter: string,
  difficulty: 'easy' | 'medium' | 'hard',
  count?: number,
  activeLesson?: Lesson | null
): SequenceOrderItem[] {
  const targetCount = count ?? (difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : 6);
  const gNum = gradeToNumeric(grade);
  const maxItems = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : 6;

  let recentIds: string[] = [];
  try {
    const raw = window.sessionStorage.getItem(RECENT_SEQ_KEY);
    if (raw) recentIds = JSON.parse(raw) as string[];
  } catch {
    recentIds = [];
  }
  const recentSet = new Set(recentIds);

  const matching = CURATED_SEQUENCE_TEMPLATES.filter((t) => {
    const gOk = grade === 'all' || (gNum >= t.minGrade && gNum <= t.maxGrade);
    const sOk = subjectFilter === 'all' || t.subjectId === subjectFilter;
    return gOk && sOk;
  });

  const sorted = shuffleArray(matching).sort((a, b) => {
    const aSeen = recentSet.has(a.id) ? 1 : 0;
    const bSeen = recentSet.has(b.id) ? 1 : 0;
    if (aSeen !== bSeen) return aSeen - bSeen;
    return (a.difficulty === difficulty ? 0 : 1) - (b.difficulty === difficulty ? 0 : 1);
  });

  const result: SequenceOrderItem[] = [];

  // 0. If a specific SGK lesson is selected, build lesson-grounded ordering tasks first
  if (activeLesson) {
    const stepOrder = [
      `1. Khởi động: ${activeLesson.title.replace(/^Bài\s+\d+:\s*/i, '')}`,
      `2. Trọng tâm 1: ${activeLesson.keyConcepts[0] || activeLesson.summary}`,
      `3. Trọng tâm 2: ${activeLesson.keyConcepts[1] || 'Phân tích quy tắc SGK'}`,
      `4. Vận dụng: ${activeLesson.realWorldExample}`,
    ].map((s) => (s.length > 68 ? `${s.slice(0, 65)}...` : s));

    result.push({
      id: `seq_lesson_flow_${activeLesson.id}`,
      subjectId: activeLesson.subjectId,
      title: `Tiến trình bài học SGK: ${activeLesson.title}`,
      instruction: 'Sắp xếp 4 chặng tiếp thu kiến thức đúng theo cấu trúc bài học SGK:',
      correctOrder: stepOrder,
      scrambledOrder: scrambleDistinct(stepOrder),
      hint: 'Bắt đầu từ Khởi động → Trọng tâm 1 → Trọng tâm 2 → Vận dụng thực tế.',
      explanation: `Trình tự học chuẩn của ${activeLesson.title} đi từ giới thiệu, nắm trọng tâm tới vận dụng thực tế.`,
      difficulty,
    });
  }

  // Always inject 1-2 freshly generated grade-specific numeric sorting challenges when subject is 'all' or 'toan'
  if (subjectFilter === 'all' || subjectFilter === 'toan') {
    const set = new Set<number>();
    while (set.size < maxItems) {
      if (grade === 'mam_non') set.add(randInt(1, 15));
      else if (typeof grade === 'number' && grade <= 5) set.add(randInt(10, 120));
      else if (typeof grade === 'number' && grade <= 9) set.add(randInt(-25, 35));
      else set.add(randInt(-50, 95));
    }
    const sortedNums = Array.from(set).sort((a, b) => a - b).map(String);
    result.push({
      id: `seq_dyn_num_${grade}_${Date.now()}`,
      subjectId: 'toan',
      title: activeLesson
        ? `Rèn thứ tự số · ${activeLesson.title}`
        : `Sắp xếp dãy số ${grade === 'mam_non' ? 'Mầm non' : grade === 'gdtx' ? 'GDTX' : `Lớp ${grade}`}`,
      instruction: 'Sắp xếp các số sau theo thứ tự tăng dần từ bé đến lớn:',
      correctOrder: sortedNums,
      scrambledOrder: scrambleDistinct(sortedNums),
      hint: 'So sánh số âm (nếu có) trước số 0, sau đó tới số dương.',
      explanation: `Thứ tự tăng dần chuẩn là: ${sortedNums.join(' < ')}.`,
      difficulty,
    });
  }

  for (const t of sorted) {
    if (result.length >= targetCount) break;
    // Note: keep natural semantic sentences intact, slice numeric/step sequences if easy needs 4
    const useFull = t.subjectId === 'tieng_anh' || t.order.length <= maxItems;
    const slicedOrder = useFull ? t.order : t.order.slice(0, maxItems);
    result.push({
      id: t.id,
      subjectId: t.subjectId,
      title: t.title,
      instruction: t.instruction,
      correctOrder: slicedOrder,
      scrambledOrder: scrambleDistinct(slicedOrder),
      hint: t.hint,
      explanation: t.explanation,
      difficulty: t.difficulty,
    });
  }

  // Top up with grade-matching templates from other subjects if a narrow subject had fewer items
  if (result.length < targetCount) {
    const fallback = shuffleArray(
      CURATED_SEQUENCE_TEMPLATES.filter((t) => grade === 'all' || (gNum >= t.minGrade && gNum <= t.maxGrade))
    );
    for (const t of fallback) {
      if (result.some((x) => x.id === t.id)) continue;
      const useFull = t.subjectId === 'tieng_anh' || t.order.length <= maxItems;
      const slicedOrder = useFull ? t.order : t.order.slice(0, maxItems);
      result.push({
        id: t.id,
        subjectId: t.subjectId,
        title: t.title,
        instruction: t.instruction,
        correctOrder: slicedOrder,
        scrambledOrder: scrambleDistinct(slicedOrder),
        hint: t.hint,
        explanation: t.explanation,
        difficulty: t.difficulty,
      });
      if (result.length >= targetCount) break;
    }
  }

  try {
    const nextHistory = [...recentIds, ...result.map((x) => x.id)].slice(-30);
    window.sessionStorage.setItem(RECENT_SEQ_KEY, JSON.stringify(nextHistory));
  } catch {
    // ignore
  }

  return result;
}

