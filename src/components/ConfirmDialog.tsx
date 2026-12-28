/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { motion } from "motion/react";
import { useModalA11y } from "../hooks/useModalA11y.js";
import { useTranslation } from "react-i18next";
import { errorMessage } from "../utils/errorMessage.js";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  /**
   * Việc cần làm khi đồng ý. Có `action` thì hộp thoại tự khóa nút trong lúc chạy,
   * lỗi thì hiện ngay tại chỗ và giữ nguyên để thử lại, xong mới đóng.
   */
  action?: () => Promise<unknown>;
}

/**
 * In-app confirmation dialog hook. Replaces the native browser confirm()
 * popup with a styled modal that matches the app theme.
 *
 * Usage:
 *   const { confirm, ConfirmDialog } = useConfirm();
 *   const ok = await confirm({ title, message, tone: "danger" });
 *   if (ok) { ...do the thing... }
 *   // render {ConfirmDialog} somewhere in the component's JSX.
 */
export function useConfirm() {
  const { t } = useTranslation();
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const workingRef = useRef(false);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setError("");
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const close = useCallback((result: boolean) => {
    if (workingRef.current) return;
    resolverRef.current?.(result);
    resolverRef.current = null;
    setOptions(null);
  }, []);

  const cancel = useCallback(() => close(false), [close]);
  useModalA11y(!!options, cancel, dialogRef);

  const accept = async () => {
    if (workingRef.current) return;
    if (options?.action) {
      workingRef.current = true;
      setWorking(true);
      setError("");
      try {
        await options.action();
      } catch (err) {
        setError(errorMessage(err, t("confirmDialog.failed")));
        return;
      } finally {
        workingRef.current = false;
        setWorking(false);
      }
    }
    close(true);
  };

  /** Hỏi trước khi xóa một mục; `note` nói thêm hậu quả nếu có. */
  const confirmDelete = (name: string, action: () => Promise<unknown>, note?: string) =>
    confirm({
      title: t("confirmDialog.deleteTitle", { name }),
      message: note || t("confirmDialog.deleteMsg"),
      confirmLabel: t("confirmDialog.deleteConfirm"),
      tone: "danger",
      action
    });

  const isDanger = options?.tone !== "default";

  // Đưa ra <body>: nằm trong thẻ có hiệu ứng trượt/overflow thì "fixed" bị cắt theo thẻ đó.
  const ConfirmDialog = options ? createPortal(
    <div
      onClick={() => close(false)}
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center z-[60] p-4"
      id="confirm-dialog"
    >
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4 outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl shrink-0 ${isDanger ? "bg-rose-500/10 text-rose-400" : "bg-sky-500/10 text-sky-400"}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-md font-bold text-slate-100 leading-snug">{options.title}</h3>
          </div>
          <button
            type="button"
            aria-label={t("confirmDialog.closeAria")}
            onClick={() => close(false)}
            className="text-slate-400 hover:text-slate-200 bg-slate-800 p-1.5 rounded-lg shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed font-sans whitespace-pre-line">
          {options.message}
        </p>
        {error && <p className="text-[11px] text-rose-400" role="alert">{error}</p>}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => close(false)}
            disabled={working}
            className="px-4 py-2 bg-slate-950 text-slate-400 hover:bg-slate-800 hover:text-slate-200 rounded-xl transition-all cursor-pointer font-bold text-xs disabled:opacity-60"
          >
            {options.cancelLabel || t("confirmDialog.cancelLabel")}
          </button>
          <button
            type="button"
            onClick={() => void accept()}
            disabled={working}
            className={`px-4 py-2 rounded-xl font-bold transition-all cursor-pointer text-xs disabled:opacity-60 text-slate-950 ${isDanger ? "bg-rose-500 hover:bg-rose-400" : "bg-sky-500 hover:bg-sky-400"}`}
          >
            {working ? t("confirmDialog.working") : options.confirmLabel || t("confirmDialog.confirmLabel")}
          </button>
        </div>
      </motion.div>
    </div>,
    document.body
  ) : null;

  return { confirm, confirmDelete, ConfirmDialog };
}
