import { useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { SimulationType } from '../types.ts';

interface SimulationStageProps {
  type: SimulationType;
}

export function SimulationStage({ type }: SimulationStageProps) {
  const [numerator, setNumerator] = useState(2);
  const [denominator, setDenominator] = useState(4);
  const [planetIdx, setPlanetIdx] = useState(2);
  const [orbitPaused, setOrbitPaused] = useState(true);
  const [phValue, setPhValue] = useState(7);
  const [voltage, setVoltage] = useState(6);
  const [resistance, setResistance] = useState(3);
  const [subjectWord, setSubjectWord] = useState('She');
  const [verbWord, setVerbWord] = useState('read');
  const [stepIdx, setStepIdx] = useState(0);

  if (type === 'fractions') {
    const safeNum = Math.min(numerator, denominator);
    const pct = Math.round((safeNum / denominator) * 100);
    const slices = Array.from({ length: denominator }, (_, idx) => idx < safeNum);

    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-6 flex flex-col items-center justify-center">
          <svg viewBox="0 0 200 200" className="w-48 h-48">
            <circle cx="100" cy="100" r="88" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
            {slices.map((filled, idx) => {
              const startAngle = (idx * 2 * Math.PI) / denominator - Math.PI / 2;
              const endAngle = ((idx + 1) * 2 * Math.PI) / denominator - Math.PI / 2;
              const x1 = 100 + 86 * Math.cos(startAngle);
              const y1 = 100 + 86 * Math.sin(startAngle);
              const x2 = 100 + 86 * Math.cos(endAngle);
              const y2 = 100 + 86 * Math.sin(endAngle);
              const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

              return denominator === 1 ? (
                <circle
                  key={idx}
                  cx="100"
                  cy="100"
                  r="86"
                  fill={filled ? '#0F766E' : '#F1F5F9'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              ) : (
                <path
                  key={idx}
                  d={`M 100 100 L ${x1} ${y1} A 86 86 0 ${largeArc} 1 ${x2} ${y2} Z`}
                  fill={filled ? '#0F766E' : '#F1F5F9'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              );
            })}
          </svg>
          <div className="mt-3 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {safeNum}/{denominator} = {pct}%
          </div>
        </div>

        <div className="md:col-span-6 space-y-4">
          <h4 className="font-display font-semibold text-slate-900">Mô phỏng chia phần bằng nhau</h4>
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Tử số (số phần lấy)</span>
              <span className="font-mono tabular-nums">{safeNum} phần</span>
            </div>
            <input
              type="range"
              min={1}
              max={denominator}
              value={safeNum}
              onChange={(e) => setNumerator(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Mẫu số (tổng số phần)</span>
              <span className="font-mono tabular-nums">{denominator} phần</span>
            </div>
            <input
              type="range"
              min={2}
              max={10}
              value={denominator}
              onChange={(e) => {
                const nextDenom = Number(e.target.value);
                setDenominator(nextDenom);
                if (numerator > nextDenom) setNumerator(nextDenom);
              }}
              className="w-full accent-teal-700"
            />
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Quan sát: Khi tử số bằng một nửa mẫu số (ví dụ 2/4, 3/6, 4/8), phần tô màu luôn chiếm đúng 50% hình tròn!
          </p>
        </div>
      </div>
    );
  }

  if (type === 'solar') {
    const planets = [
      {
        name: 'Sao Thủy',
        dist: '58 triệu km',
        orbitDays: 88,
        color: '#94A3B8',
        fact: 'Hành tinh nhỏ nhất và gần Mặt Trời nhất.',
      },
      {
        name: 'Sao Kim',
        dist: '108 triệu km',
        orbitDays: 225,
        color: '#F59E0B',
        fact: 'Hành tinh nóng nhất do bầu khí quyển CO2 dày đặc.',
      },
      {
        name: 'Trái Đất',
        dist: '150 triệu km',
        orbitDays: 365,
        color: '#0EA5E9',
        fact: 'Ngôi nhà xanh có nước lỏng và sự sống phong phú.',
      },
      {
        name: 'Sao Hỏa',
        dist: '228 triệu km',
        orbitDays: 687,
        color: '#EF4444',
        fact: 'Có lớp bụi oxit sắt màu đỏ đặc trưng.',
      },
    ];
    const current = planets[planetIdx];

    return (
      <div className="bg-slate-900 text-white rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-6 flex flex-col items-center">
          <svg viewBox="0 0 240 240" className="w-56 h-56">
            <circle cx="120" cy="120" r="20" fill="#FBBF24" />
            {planets.map((p, idx) => {
              const radius = 40 + idx * 24;
              const angle = orbitPaused ? idx * 1.1 + 0.6 : idx * 1.1;
              const px = 120 + radius * Math.cos(angle);
              const py = 120 + radius * Math.sin(angle);
              const active = idx === planetIdx;

              return (
                <g key={p.name} onClick={() => setPlanetIdx(idx)} className="cursor-pointer">
                  <circle
                    cx="120"
                    cy="120"
                    r={radius}
                    fill="none"
                    stroke={active ? '#38BDF8' : '#334155'}
                    strokeWidth={active ? '1.8' : '1'}
                    strokeDasharray={active ? undefined : '4 4'}
                  />
                  <circle
                    cx={px}
                    cy={py}
                    r={active ? 9 : 6}
                    fill={p.color}
                    stroke="#FFFFFF"
                    strokeWidth={active ? '2' : '0.8'}
                  />
                </g>
              );
            })}
          </svg>
          <button
            type="button"
            onClick={() => setOrbitPaused((p) => !p)}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium"
          >
            {orbitPaused ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {orbitPaused ? 'Tạm dừng góc quay' : 'Đổi vị trí quỹ đạo'}
          </button>
        </div>

        <div className="md:col-span-6 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {planets.map((p, idx) => (
              <button
                key={p.name}
                type="button"
                onClick={() => setPlanetIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  planetIdx === idx ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1.5">
            <div className="font-display text-lg font-bold text-white">{current.name}</div>
            <div className="text-xs text-sky-300 font-mono tabular-nums">
              Khoảng cách: {current.dist} · Chu kỳ: {current.orbitDays} ngày
            </div>
            <p className="text-sm text-slate-200 leading-relaxed pt-1">{current.fact}</p>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'ph_lab') {
    const info =
      phValue < 4
        ? { label: 'AXIT MẠNH', sample: 'Nước chanh / Axit dạ dày', color: '#DC2626', litmus: 'Đỏ tươi' }
        : phValue < 7
          ? { label: 'AXIT YẾU', sample: 'Giấm ăn / Sữa tươi', color: '#EA580C', litmus: 'Cam nhạt' }
          : phValue === 7
            ? { label: 'TRUNG TÍNH', sample: 'Nước tinh khiết', color: '#059669', litmus: 'Không đổi màu (Xanh lục)' }
            : phValue <= 10
              ? { label: 'KIỀM YẾU', sample: 'Nước muối nở (Baking soda)', color: '#0284C7', litmus: 'Xanh lam nhạt' }
              : { label: 'KIỀM MẠNH', sample: 'Nước xà phòng / Dung dịch tẩy rửa', color: '#4338CA', litmus: 'Xanh tím đậm' };

    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h4 className="font-display font-semibold text-slate-900">Thang đo pH tương tác (0 – 14)</h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Kéo thanh trượt để thử phản ứng đổi màu giấy chỉ thị an toàn.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-sm font-bold tabular-nums px-3 py-1.5 rounded-lg bg-white border border-slate-200">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: info.color }} />
            <span>pH = {phValue}</span>
            <span>·</span>
            <span>{info.label}</span>
          </div>
        </div>

        <input
          type="range"
          min={1}
          max={14}
          value={phValue}
          onChange={(e) => setPhValue(Number(e.target.value))}
          className="w-full accent-teal-700"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-xs text-slate-500">Mẫu dung dịch tương ứng</div>
            <div className="font-semibold text-slate-900 mt-0.5">{info.sample}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-xs text-slate-500">Màu giấy chỉ thị</div>
            <div className="font-semibold text-slate-900 mt-0.5">{info.litmus}</div>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'circuit') {
    const current = (voltage / resistance).toFixed(2);
    const brightness = Math.min(1, Number(current) / 4);
    const overloaded = Number(current) > 5;

    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-5 flex flex-col items-center justify-center bg-slate-900 text-white rounded-xl p-5">
          <div
            className="w-16 h-16 rounded-full border-4 border-slate-600 flex items-center justify-center transition-opacity"
            style={{
              backgroundColor: overloaded ? '#EF4444' : `rgba(250, 204, 21, ${0.2 + brightness * 0.8})`,
            }}
          >
            <span className="font-mono text-xs font-bold text-slate-950">{overloaded ? 'NGẮT' : 'ĐÈN'}</span>
          </div>
          <div className="mt-4 font-mono text-sm tabular-nums text-amber-300">I = U / R = {current} A</div>
          <div className="text-xs text-slate-300 mt-1">
            {overloaded ? 'Cảnh báo: Dòng điện cao, cầu chì đã bảo vệ mạch!' : 'Trạng thái: Mạch hoạt động ổn định'}
          </div>
        </div>

        <div className="md:col-span-7 space-y-4">
          <h4 className="font-display font-semibold text-slate-900">Thí nghiệm Định luật Ôm (I = U / R)</h4>
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Hiệu điện thế (U)</span>
              <span className="font-mono tabular-nums">{voltage} V</span>
            </div>
            <input
              type="range"
              min={2}
              max={12}
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Điện trở (R)</span>
              <span className="font-mono tabular-nums">{resistance} Ω</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={resistance}
              onChange={(e) => setResistance(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setVoltage(6);
              setResistance(3);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Đặt lại thông số mặc định
          </button>
        </div>
      </div>
    );
  }

  if (type === 'grammar') {
    const isThirdPerson = subjectWord === 'He' || subjectWord === 'She';
    const conjugated = isThirdPerson ? (verbWord === 'go' ? 'goes' : `${verbWord}s`) : verbWord;

    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
        <h4 className="font-display font-semibold text-slate-900">Xưởng ghép câu Tiếng Anh (Present Simple)</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-medium text-slate-600 mb-2">1. Chọn Chủ ngữ (Subject)</div>
            <div className="flex flex-wrap gap-2">
              {['I', 'You', 'We', 'He', 'She'].map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectWord(subj)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    subjectWord === subj
                      ? 'bg-teal-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 mb-2">2. Chọn Động từ (Verb)</div>
            <div className="flex flex-wrap gap-2">
              {['read', 'play', 'go', 'study'].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVerbWord(v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    verbWord === v
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <div className="text-xs text-slate-500">Câu hoàn chỉnh</div>
          <div className="font-display text-xl font-bold text-slate-900 mt-1">
            {subjectWord} <span className="text-teal-700 underline">{conjugated}</span>{' '}
            {verbWord === 'go'
              ? 'to the library every day.'
              : verbWord === 'read'
                ? 'science books every evening.'
                : 'with friends after school.'}
          </div>
          <p className="text-xs text-slate-600 mt-2">
            {isThirdPerson
              ? `Vì chủ ngữ là ngôi thứ 3 số ít (${subjectWord}), động từ "${verbWord}" chia thành "${conjugated}".`
              : `Với chủ ngữ "${subjectWord}", động từ giữ nguyên dạng "${verbWord}".`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
      <h4 className="font-display font-semibold text-slate-900">Sơ đồ khám phá 3 bước tương tác</h4>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            title: 'Bước 1: Quan sát & Thu thập',
            desc: 'Đặt câu hỏi rõ ràng và nhận diện thông tin cốt lõi của vấn đề.',
          },
          {
            title: 'Bước 2: Phân tích & Kiểm chứng',
            desc: 'Đối chiếu dữ kiện với quy tắc khoa học, lịch sử hoặc an toàn thực tế.',
          },
          {
            title: 'Bước 3: Áp dụng & Chia sẻ',
            desc: 'Thực hành ngay vào tình huống đời sống hằng ngày một cách chủ động.',
          },
        ].map((step, idx) => (
          <button
            key={step.title}
            type="button"
            onClick={() => setStepIdx(idx)}
            className={`text-left p-4 rounded-xl border transition-colors ${
              stepIdx === idx
                ? 'bg-white border-teal-600 shadow-sm'
                : 'bg-slate-100/70 border-slate-200 hover:bg-white'
            }`}
          >
            <div className="text-xs font-semibold text-teal-800">{step.title}</div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
