import { describe, expect, it } from "vitest";
import { addMonthsClamped, localDateKey, localDateTimeKey } from "./localDate.js";

describe("localDate", () => {
  it("lấy ngày theo giờ địa phương, kể cả lúc rạng sáng", () => {
    expect(localDateKey(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
    expect(localDateTimeKey(new Date(2026, 11, 31, 23, 5))).toBe("2026-12-31 23:05");
  });

  it("cộng tháng không tràn và quay lại đúng ngày gốc", () => {
    const feb = addMonthsClamped(new Date(2026, 0, 31), 1);
    expect(localDateKey(feb)).toBe("2026-02-28");
    expect(localDateKey(addMonthsClamped(feb, 1, 31))).toBe("2026-03-31");
    expect(localDateKey(addMonthsClamped(new Date(2028, 1, 29), 12))).toBe("2029-02-28");
    expect(localDateKey(addMonthsClamped(new Date(2026, 11, 15), 1))).toBe("2027-01-15");
  });
});
