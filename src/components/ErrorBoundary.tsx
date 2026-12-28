/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import i18n from "../i18n/index.js";
import { fetchAppVersion, reloadIntoNewVersion } from "../utils/appVersion.js";

// Chỉ dọn cache để lấy bản mới khi máy chủ có trả lời; đang mất mạng mà dọn thì app không mở lại được.
async function reload() {
  if (await fetchAppVersion()) await reloadIntoNewVersion();
  else window.location.reload();
}

/** Một màn hình bị lỗi thì báo và cho tải lại, thay vì cả app trắng xóa. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  declare props: { children: React.ReactNode };
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error("Lỗi giao diện:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 text-center" role="alert">
        <div className="max-w-sm space-y-4">
          <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
          <p className="text-sm font-bold text-slate-100">{i18n.t("errorBoundary.title")}</p>
          <p className="text-xs text-slate-400">{i18n.t("errorBoundary.hint")}</p>
          <button
            type="button"
            onClick={() => void reload()}
            className="mx-auto px-4 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> {i18n.t("errorBoundary.reload")}
          </button>
        </div>
      </div>
    );
  }
}
