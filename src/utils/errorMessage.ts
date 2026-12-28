/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Câu báo lỗi cho người dùng. Mất mạng thì trình duyệt ném TypeError với câu tiếng Anh
 * kiểu "Failed to fetch" → dùng câu dự phòng thay vì hiện nguyên văn.
 */
export function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof TypeError) return fallback;
  return (err as { message?: string } | null)?.message || fallback;
}
