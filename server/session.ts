/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Vé đăng nhập (token) — không lưu ở máy chủ, chỉ ký bằng khóa bí mật của máy.
//
//   v2.<mục đích>.<userId>.<tokenVersion>.<ngày cấp, giây>.<chữ ký>
//
// - tokenVersion nằm trong hồ sơ người dùng: đổi/đặt lại mật khẩu thì tăng 1 → mọi vé cũ
//   của người đó hết hiệu lực.
// - Vé sống 1 năm và được gia hạn mỗi khi mở app, nên máy đang dùng không bị hỏi mật khẩu.
// - Mục đích "app" gửi trong header Authorization (toàn quyền của người đó); "media" nằm
//   trong cookie, chỉ mở được ảnh đã tải lên và kênh realtime — hai chỗ trình duyệt không
//   gửi được header. Cookie dùng chung cho mọi cổng trên cùng máy chủ nên cố ý ít quyền.
//
// Vé kiểu cũ "<userId>.<chữ ký>" (bản ≤ 1.3) vẫn được nhận tới khi người đó đổi mật khẩu,
// và được đổi sang vé mới ở lần mở app kế tiếp — cả nhà không phải đăng nhập lại.

import crypto from "crypto";

export type TokenPurpose = "app" | "media";

export interface TokenUser {
  id: string;
  isDeleted?: boolean;
  tokenVersion?: number;
}

export const SESSION_MAX_AGE_S = 365 * 24 * 3600;
const RENEW_AFTER_S = 24 * 3600;
export const MEDIA_COOKIE = "fo_media";

const hmac = (secret: string, text: string) => crypto.createHmac("sha256", secret).update(text).digest("hex");

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function issueToken(secret: string, user: TokenUser, purpose: TokenPurpose = "app", now = Date.now()): string {
  const body = `v2.${purpose}.${user.id}.${user.tokenVersion || 0}.${Math.floor(now / 1000)}`;
  return `${body}.${hmac(secret, body)}`;
}

/** Trả về người dùng của vé (và vé đã nên gia hạn chưa), hoặc null nếu vé sai/hết hạn/bị thu hồi. */
export function readToken<U extends TokenUser>(
  secret: string,
  token: unknown,
  users: U[],
  purpose: TokenPurpose = "app",
  now = Date.now()
): { user: U; renew: boolean } | null {
  if (typeof token !== "string") return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  if (!safeEqual(token.slice(dot + 1), hmac(secret, body))) return null;

  const active = (id: string) => users.find(u => u.id === id && !u.isDeleted);
  const m = body.match(/^v2\.(app|media)\.(.+)\.(\d+)\.(\d+)$/);
  if (!m) {
    if (purpose !== "app" || body.startsWith("v2.")) return null;
    const legacyUser = active(body);
    return legacyUser && !legacyUser.tokenVersion ? { user: legacyUser, renew: true } : null;
  }
  if (m[1] !== purpose) return null;
  const user = active(m[2]);
  if (!user || (user.tokenVersion || 0) !== Number(m[3])) return null;
  const age = now / 1000 - Number(m[4]);
  if (age > SESSION_MAX_AGE_S) return null;
  return { user, renew: age > RENEW_AFTER_S };
}

export function readCookie(header: string | undefined, name: string): string | null {
  for (const part of String(header || "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}
