/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";

const parse = (text: string) => Number(text.replace(",", ".")) || 0;
// Không dùng String(): số rất nhỏ sẽ thành dạng "1e-7".
const format = (value: number) =>
  value ? value.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 12 }) : "";

/** Ô nhập số lẻ, nhận cả dấu phẩy lẫn dấu chấm. Giữ nguyên chữ đang gõ nên nhập được "0,05". */
export function DecimalInput({ value, onChange, ...rest }: {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  placeholder?: string;
}) {
  const [text, setText] = useState(() => format(value));
  useEffect(() => {
    setText(current => (parse(current) === value ? current : format(value)));
  }, [value]);

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      value={text}
      onChange={e => {
        const next = e.target.value.trim();
        if (!/^\d*[.,]?\d*$/.test(next)) return;
        setText(next);
        onChange(parse(next));
      }}
    />
  );
}
