import { Check, Copy, Download, X } from 'lucide-react';
import { useState } from 'react';

interface PosterPreviewModalProps {
  dataUrl: string | null;
  title: string;
  fileName: string;
  onClose: () => void;
}

export function PosterPreviewModal({
  dataUrl,
  title,
  fileName,
  onClose,
}: PosterPreviewModalProps) {
  const [copied, setCopied] = useState(false);

  if (!dataUrl) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    link.click();
  };

  const handleCopy = async () => {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      handleDownload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-amber-400/35"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <h3 className="text-base font-black text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-slate-950/70 p-4">
          <img
            src={dataUrl}
            alt={title}
            className="mx-auto max-h-[68vh] w-auto rounded-2xl border border-white/15 shadow-2xl"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-slate-100 transition hover:bg-white/15"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-300" />
                已复制到剪贴板
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-sky-300" />
                复制图片
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 px-5 py-2 text-xs font-black text-slate-950 transition hover:brightness-105"
          >
            <Download className="h-4 w-4" />
            保存 PNG 海报
          </button>
        </div>
      </div>
    </div>
  );
}
