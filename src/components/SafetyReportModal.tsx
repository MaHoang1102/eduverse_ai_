import { useState, type FormEvent } from 'react';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { apiFetch } from '../utils/api.ts';

interface SafetyReportModalProps {
  open: boolean;
  onClose: () => void;
}

export function SafetyReportModal({ open, onClose }: SafetyReportModalProps) {
  const [category, setCategory] = useState('Nội dung chưa phù hợp độ tuổi');
  const [detail, setDetail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch('/api/safety/report', {
        method: 'POST',
        body: JSON.stringify({ category, detail }),
      });
      setSubmitted(true);
      setDetail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi báo cáo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-teal-700" />
            <h3 className="font-display text-lg font-bold text-slate-900">An toàn & Báo cáo nội dung</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          EDUVERSE AI cam kết không quảng cáo, không cho phép người lạ nhắn tin riêng với học sinh, và luôn bảo vệ
          thông tin học tập cá nhân. Nếu phát hiện lỗi kiến thức hoặc nội dung chưa phù hợp, hãy gửi báo cáo để bộ phận
          hỗ trợ kiểm tra xử lý.
        </p>

        {submitted ? (
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex items-start gap-3 text-sm text-teal-900">
            <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>Đã tiếp nhận báo cáo an toàn thành công. Đội ngũ phụ trách sẽ kiểm tra ngay.</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phân loại vấn đề</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="Nội dung chưa phù hợp độ tuổi">Nội dung chưa phù hợp độ tuổi</option>
                <option value="Sai sót kiến thức bài học / câu hỏi">Sai sót kiến thức bài học / câu hỏi</option>
                <option value="Hành vi không lành mạnh">Hành vi không lành mạnh</option>
                <option value="Hỗ trợ bảo mật tài khoản">Hỗ trợ bảo mật tài khoản</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mô tả chi tiết</label>
              <textarea
                required
                rows={3}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="Ghi rõ tên bài học, câu hỏi hoặc tình huống cần kiểm tra..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
              >
                {submitting ? 'Đang gửi...' : 'Gửi báo cáo'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
