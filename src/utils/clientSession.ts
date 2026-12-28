/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Phiên đăng nhập trên máy này: giữ vé, và dọn sạch dữ liệu của người vừa thoát để người
// đăng nhập sau trên cùng máy không thấy (kể cả khi mất mạng) và không nhận thông báo của họ.

const TOKEN_KEY = "family_token";

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);

/** Xóa dữ liệu gia đình mà service worker giữ lại cho lúc offline; giữ phần vỏ app. */
export async function clearCachedData(): Promise<void> {
  if (!("caches" in window)) return;
  for (const name of await caches.keys()) {
    if (name.startsWith("family-api-")) {
      await caches.delete(name);
    } else if (name.startsWith("family-static-")) {
      const cache = await caches.open(name);
      const uploads = (await cache.keys()).filter(r => new URL(r.url).pathname.startsWith("/uploads/"));
      await Promise.all(uploads.map(r => cache.delete(r)));
    }
  }
}

async function stopPush(token: string | null): Promise<void> {
  const reg = await navigator.serviceWorker?.getRegistration?.();
  const sub = await reg?.pushManager?.getSubscription();
  if (!sub) return;
  if (token) {
    await fetch("/api/push/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ endpoint: sub.endpoint })
    }).catch(() => {});
  }
  await sub.unsubscribe();
}

/** Thoát trên máy này. Luôn xong trong vài giây, kể cả khi máy chủ không trả lời. */
export async function endSession(): Promise<void> {
  const token = getToken();
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("family_user_id"); // khóa cũ
  localStorage.removeItem("family_active_tab");
  await Promise.race([
    Promise.allSettled([
      stopPush(token),
      fetch("/api/auth/logout", { method: "POST" }),
      clearCachedData()
    ]),
    new Promise(resolve => setTimeout(resolve, 3000))
  ]);
}
