/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Chặn bấm đúp nút lưu: khi lần gửi trước chưa xong thì bỏ qua lần bấm sau.
 *
 *   const [submitting, guard] = useSubmitGuard();
 *   <form onSubmit={guard(handleSubmit)}> … <button disabled={submitting}>
 *
 * Khóa bằng ref (có hiệu lực ngay) vì `submitting` chỉ đổi ở lần render sau.
 */
export function useSubmitGuard() {
  const [submitting, setSubmitting] = useState(false);
  const locked = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const guard = useCallback(<A extends unknown[]>(handler: (...args: A) => unknown) => async (...args: A) => {
    // Lần bấm bị bỏ qua vẫn phải chặn trình duyệt tự gửi form (tải lại trang).
    (args[0] as { preventDefault?: () => void } | undefined)?.preventDefault?.();
    if (locked.current) return;
    locked.current = true;
    setSubmitting(true);
    try {
      await handler(...args);
    } finally {
      locked.current = false;
      if (mounted.current) setSubmitting(false);
    }
  }, []);

  return [submitting, guard] as const;
}
