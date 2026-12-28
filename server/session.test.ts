import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { issueToken, readCookie, readToken, SESSION_MAX_AGE_S } from "./session.js";

const S = "bi-mat";
const users = [
  { id: "user_admin", tokenVersion: undefined as number | undefined },
  { id: "user_2", tokenVersion: 3 },
  { id: "user_gone", isDeleted: true }
];
const legacy = (id: string) => `${id}.${crypto.createHmac("sha256", S).update(id).digest("hex")}`;

describe("vé đăng nhập", () => {
  it("đọc lại được vé vừa cấp, không đòi gia hạn ngay", () => {
    expect(readToken(S, issueToken(S, users[1]), users)).toEqual({ user: users[1], renew: false });
  });

  it("từ chối vé bị sửa, sai khóa, người đã xóa, dữ liệu rác", () => {
    const token = issueToken(S, users[1]);
    expect(readToken(S, token.replace("user_2", "user_admin"), users)).toBeNull();
    expect(readToken("khoa-khac", token, users)).toBeNull();
    expect(readToken(S, issueToken(S, users[2]), users)).toBeNull();
    for (const junk of ["", ".", "abc", "a.b", null, undefined, 5]) expect(readToken(S, junk, users)).toBeNull();
  });

  it("đổi mật khẩu (tokenVersion tăng) làm vé cũ hết hiệu lực", () => {
    const token = issueToken(S, { id: "user_2", tokenVersion: 2 });
    expect(readToken(S, token, users)).toBeNull();
  });

  it("gia hạn sau 1 ngày, hết hạn sau 1 năm", () => {
    const now = Date.now();
    const day = 24 * 3600 * 1000;
    expect(readToken(S, issueToken(S, users[0], "app", now - 2 * day), users, "app", now)?.renew).toBe(true);
    expect(readToken(S, issueToken(S, users[0], "app", now - SESSION_MAX_AGE_S * 1000 - day), users, "app", now)).toBeNull();
  });

  it("vé ảnh (cookie) không dùng được làm vé app và ngược lại", () => {
    expect(readToken(S, issueToken(S, users[0], "media"), users, "app")).toBeNull();
    expect(readToken(S, issueToken(S, users[0], "app"), users, "media")).toBeNull();
  });

  it("vé kiểu cũ còn dùng được tới khi đổi mật khẩu", () => {
    expect(readToken(S, legacy("user_admin"), users)).toEqual({ user: users[0], renew: true });
    expect(readToken(S, legacy("user_2"), users)).toBeNull();
    expect(readToken(S, legacy("user_admin"), users, "media")).toBeNull();
  });

  it("đọc đúng cookie theo tên", () => {
    expect(readCookie("a=1; fo_media=x.y=z; b=2", "fo_media")).toBe("x.y=z");
    expect(readCookie("xfo_media=1", "fo_media")).toBeNull();
    expect(readCookie(undefined, "fo_media")).toBeNull();
  });
});
