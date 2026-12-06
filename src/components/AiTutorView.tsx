import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Brain, CheckCircle2, ImagePlus, Lightbulb, Send, Sparkles, X } from 'lucide-react';
import { EDUCATION_LEVELS, SUBJECTS, getLevelLabel } from '../constants/catalog.ts';
import type { EducationLevel, UserProfile } from '../types.ts';
import { apiFetch } from '../utils/api.ts';
import { soundFx } from '../utils/sound.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface AiTutorViewProps {
  user: UserProfile;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imagePreview?: string;
}

interface GeneratedQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
}

interface LearningAnalysis {
  strengths: string[];
  focusAreas: string[];
  nextSteps: string[];
}

export function AiTutorView({ user }: AiTutorViewProps) {
  const [tab, setTab] = useState<'chat' | 'practice' | 'insights'>('chat');
  const [level, setLevel] = useState<EducationLevel>(user.level);
  const [subject, setSubject] = useState('Toán học');
  const [mode, setMode] = useState('hint');
  const [inputText, setInputText] = useState('');
  const [imagePreview, setImagePreview] = useState<string | undefined>();
  const [imageMime, setImageMime] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: `Chào ${user.displayName}! Mình là Cú Trí Tuệ. Em có thể đặt câu hỏi bài học, tải ảnh bài tập lên để mình giải thích từng bước, hoặc chọn chế độ "Gợi ý tư duy" để tự tìm ra lời giải nhé!`,
    },
  ]);
  const [sending, setSending] = useState(false);

  const [practiceTopic, setPracticeTopic] = useState('Phân số và phép cộng phân số');
  const [practiceDiff, setPracticeDiff] = useState('medium');
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestion[]>([]);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<number, number>>({});
  const [generating, setGenerating] = useState(false);

  const [analysis, setAnalysis] = useState<LearningAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function handleImageSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3145728) {
      setErrorMsg('Ảnh tải lên cần nhỏ hơn 3MB.');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
        setImageMime(file.type || 'image/png');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSendChat(e: FormEvent) {
    e.preventDefault();
    if (!inputText.trim() && !imagePreview) return;
    setErrorMsg(null);

    const promptText = inputText.trim() || 'Hãy đọc ảnh bài tập này và hướng dẫn em giải.';
    const userMessage: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: promptText,
      imagePreview,
    };
    setMessages((prev) => [...prev, userMessage]);

    const imgData = imagePreview;
    const imgType = imageMime;
    setInputText('');
    setImagePreview(undefined);
    setImageMime(undefined);
    setSending(true);

    try {
      const res = await apiFetch<{ reply: string }>('/api/ai/tutor', {
        method: 'POST',
        body: JSON.stringify({
          question: promptText,
          level,
          subject,
          mode,
          history: messages.slice(-4).map((m) => ({ role: m.role, text: m.text })),
          imageBase64: imgData,
          imageMimeType: imgType,
        }),
      });
      setMessages((prev) => [...prev, { id: `m_${Date.now()}`, role: 'model', text: res.reply }]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể kết nối AI Gia sư.');
    } finally {
      setSending(false);
    }
  }

  async function handleGeneratePractice(e: FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setErrorMsg(null);
    setPracticeAnswers({});
    try {
      const res = await apiFetch<{ questions: GeneratedQuestion[] }>('/api/ai/generate-practice', {
        method: 'POST',
        body: JSON.stringify({
          topic: practiceTopic,
          subjectLabel: subject,
          level,
          difficulty: practiceDiff,
          count: 4,
        }),
      });
      setGeneratedQuestions(res.questions);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo bộ câu hỏi.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleAnalyzeLearning() {
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ analysis: LearningAnalysis }>('/api/ai/analyze-learning', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: user.id }),
      });
      setAnalysis(res.analysis);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể phân tích hồ sơ học tập.');
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <AvatarBadge avatarId="owl" size="md" alt="Cú Trí Tuệ AI Gia sư" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">AI Gia sư Thông minh · Cú Trí Tuệ</h1>
            <p className="text-sm text-slate-600">
              Giải thích theo độ tuổi ({getLevelLabel(level)}), gợi ý từng bước, đọc ảnh bài tập và phân tích lộ trình.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
          {[
            { id: 'chat' as const, label: 'Hỏi đáp & Ảnh bài tập' },
            { id: 'practice' as const, label: 'Tạo đề luyện AI' },
            { id: 'insights' as const, label: 'Phân tích năng lực' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{errorMsg}</div>}

      {tab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Điều chỉnh theo độ tuổi / cấp học</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as EducationLevel)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {EDUCATION_LEVELS.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.label} ({lvl.ageRange})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Môn học đang hỏi</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub.id} value={sub.label}>
                    {sub.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phương pháp hỗ trợ sư phạm</label>
              <div className="space-y-2">
                {[
                  { id: 'hint', label: 'Gợi ý tư duy (không đưa ngay đáp án)' },
                  { id: 'step_by_step', label: 'Giải bài tập từng bước chi tiết' },
                  { id: 'explain', label: 'Giải thích bài học kèm ví dụ' },
                  { id: 'english', label: 'Luyện giao tiếp & ngữ pháp Tiếng Anh' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                      mode === m.id
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-xs font-semibold text-slate-700">Gợi ý câu hỏi nhanh</div>
              {[
                'Vì sao phân số 2/4 lại bằng 1/2?',
                'Giúp em giải phương trình 2x + 5 = 11 từng bước',
                'Check my sentence: She go to library yesterday.',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setInputText(prompt)}
                  className="block w-full text-left text-xs text-teal-800 hover:underline"
                >
                  + {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl flex flex-col h-[540px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-900 border border-slate-200'
                    }`}
                  >
                    {msg.imagePreview && (
                      <img
                        src={msg.imagePreview}
                        alt="Ảnh bài tập tải lên"
                        className="max-h-44 rounded-lg mb-2 border border-white/20"
                      />
                    )}
                    {msg.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-4 py-3 bg-slate-100 text-slate-600 text-sm">
                    Cú Trí Tuệ đang suy nghĩ hướng dẫn phù hợp cho em...
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSendChat} className="border-t border-slate-200 p-4 space-y-3 bg-slate-50 rounded-b-2xl">
              {imagePreview && (
                <div className="flex items-center gap-3 bg-white p-2 rounded-lg border border-slate-200 w-fit">
                  <img src={imagePreview} alt="Preview" className="h-12 w-12 object-cover rounded" />
                  <span className="text-xs text-slate-600">Đã đính kèm ảnh bài tập</span>
                  <button
                    type="button"
                    onClick={() => setImagePreview(undefined)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0">
                  <ImagePlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Ảnh bài tập</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>

                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Nhập câu hỏi bài tập hoặc chủ đề em muốn hiểu sâu..."
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />

                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-semibold shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Gửi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {tab === 'practice' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <form onSubmit={handleGeneratePractice} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chủ đề muốn AI tạo bài luyện tập</label>
              <input
                type="text"
                required
                value={practiceTopic}
                onChange={(e) => setPracticeTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Môn học</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub.id} value={sub.label}>
                    {sub.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Độ khó</label>
              <select
                value={practiceDiff}
                onChange={(e) => setPracticeDiff(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={generating}
                className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
              >
                {generating ? 'Đang tạo...' : 'Tạo đề AI'}
              </button>
            </div>
          </form>

          {generatedQuestions.length > 0 && (
            <div className="space-y-4">
              {generatedQuestions.map((q, qIdx) => {
                const chosen = practiceAnswers[qIdx];
                return (
                  <div key={qIdx} className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="font-semibold text-slate-900">
                      Câu {qIdx + 1}: {q.prompt}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={chosen !== undefined}
                          onClick={() => {
                            if (optIdx === q.correctIndex) soundFx.correct();
                            else soundFx.wrong();
                            setPracticeAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
                          }}
                          className={`text-left px-4 py-2.5 rounded-lg border text-sm ${
                            chosen !== undefined && optIdx === q.correctIndex
                              ? 'bg-emerald-50 border-emerald-500 font-semibold'
                              : chosen === optIdx
                                ? 'bg-red-50 border-red-400'
                                : 'bg-white border-slate-200 hover:border-teal-500'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {chosen !== undefined ? (
                      <div className="text-xs text-slate-700 bg-white border border-slate-200 p-3 rounded-lg">
                        <CheckCircle2 className="w-3.5 h-3.5 inline text-teal-700 mr-1" />
                        {q.explanation}
                      </div>
                    ) : (
                      <div className="text-xs text-amber-800 flex items-center gap-1">
                        <Lightbulb className="w-3.5 h-3.5" />
                        Gợi ý: {q.hint}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'insights' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Brain className="w-6 h-6 text-indigo-600" />
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Phân tích điểm mạnh, điểm yếu & Gợi ý bài học tiếp theo
                </h2>
                <p className="text-xs text-slate-600">
                  Dựa trên lịch sử làm bài thực tế ({user.xp} XP, {user.completedLessonIds.length} bài hoàn thành).
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyzeLearning}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
            >
              <Sparkles className="w-4 h-4" />
              {analyzing ? 'Đang phân tích...' : 'Phân tích lộ trình bằng AI'}
            </button>
          </div>

          {analysis && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <h3 className="font-semibold text-emerald-950 text-sm">Điểm mạnh nổi bật</h3>
                <ul className="space-y-1.5 text-sm text-emerald-900 list-disc pl-4">
                  {analysis.strengths.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                <h3 className="font-semibold text-amber-950 text-sm">Kỹ năng cần bồi dưỡng</h3>
                <ul className="space-y-1.5 text-sm text-amber-900 list-disc pl-4">
                  {analysis.focusAreas.map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
              </div>
              <div className="p-5 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2">
                <h3 className="font-semibold text-indigo-950 text-sm">Đề xuất bước tiếp theo</h3>
                <ul className="space-y-1.5 text-sm text-indigo-900 list-disc pl-4">
                  {analysis.nextSteps.map((n, idx) => (
                    <li key={idx}>{n}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
