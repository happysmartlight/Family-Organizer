/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Ngày theo giờ ĐỊA PHƯƠNG. Đừng dùng `toISOString().slice(0, 10)`: đó là ngày UTC, nên ở
// Việt Nam từ 0h tới 7h sáng nó trả về ngày HÔM QUA.

const pad2 = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" theo giờ địa phương. */
export function localDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** "YYYY-MM-DD HH:mm" theo giờ địa phương. */
export function localDateTimeKey(date: Date = new Date()): string {
  return `${localDateKey(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Cộng tháng mà không tràn sang tháng sau: 31/01 + 1 tháng = 28/02 (không phải 03/03).
 * `anchorDay` là ngày gốc của chuỗi lặp, để sau tháng 2 quay lại đúng ngày 31.
 */
export function addMonthsClamped(date: Date, months: number, anchorDay = date.getDate()): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1, date.getHours(), date.getMinutes());
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(Math.max(1, anchorDay), lastDay));
  return target;
}
