import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// db.ts mở <cwd>/data ngay lúc import → chuyển sang thư mục tạm TRƯỚC, để không bao giờ đụng dữ liệu thật.
const { home } = vi.hoisted(() => ({ home: process.cwd() }));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fo-db-"));
process.chdir(tmp);
const { FamilyDB, advanceDateString, verifyPassword } = await import("./db.js");
const { buildDigestData, keepBoldOnly } = await import("./weeklyDigest.js");
const { buildIcsFeed, icsFeedToken, resolveIcsToken } = await import("./icsFeed.js");
const sqlite = await import("./sqlite.js");

const blank = JSON.parse(JSON.stringify(FamilyDB.getFullSnapshot()));
const ADMIN = "user_admin";
const user = (id: string, role: string, extra = {}) =>
  ({ id, username: id, fullName: id, role, avatarColor: "x", passwordHash: "", createdAt: "2026-01-01", ...extra });

beforeEach(() => {
  const fresh = JSON.parse(JSON.stringify(blank));
  fresh.users.push(user("mom", "member"), user("kid", "child"), user("guest", "guest"));
  sqlite.sqliteSave(fresh);
});
afterAll(() => {
  process.chdir(home); // Windows không xóa được thư mục đang đứng trong đó
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* SQLite còn giữ file — hệ điều hành tự dọn */ }
});

const bill = (nextDueDate: string) =>
  FamilyDB.saveRecurringBill({ title: "Điện", amount: 500000, nextDueDate, frequency: "monthly" }, ADMIN, "admin");

describe("hóa đơn định kỳ", () => {
  it("bấm đúp chỉ ghi một khoản chi", () => {
    const b = bill("2026-05-10");
    FamilyDB.payRecurringBill(b.id, ADMIN, "admin", "2026-05-10");
    expect(() => FamilyDB.payRecurringBill(b.id, ADMIN, "admin", "2026-05-10")).toThrow(/đã được ghi nhận/);
    expect(FamilyDB.getTransactions()).toHaveLength(1);
    expect(FamilyDB.getRecurringBills()[0].nextDueDate).toBe("2026-06-10");
  });

  it("hạn ngày 31 không trôi qua tháng ngắn", () => {
    const b = bill("2027-01-31");
    const dues = [1, 2, 3].map(() => FamilyDB.payRecurringBill(b.id, ADMIN, "admin").bill.nextDueDate);
    expect(dues).toEqual(["2027-02-28", "2027-03-31", "2027-04-30"]);
  });

  it("sửa ngày đến hạn thì tính lại từ ngày mới", () => {
    const b = bill("2027-01-31");
    FamilyDB.saveRecurringBill({ ...b, nextDueDate: "2027-02-15" }, ADMIN, "admin");
    expect(FamilyDB.payRecurringBill(b.id, ADMIN, "admin").bill.nextDueDate).toBe("2027-03-15");
  });

  it("chỉ nhắc người lớn, không nhắc trẻ và khách", () => {
    bill("2026-05-10");
    FamilyDB.generateReminders(new Date(2026, 4, 9, 8, 0));
    FamilyDB.generateReminders(new Date(2026, 4, 9, 8, 30));
    expect(FamilyDB.getNotifications().map(n => n.userId).sort()).toEqual(["mom", ADMIN]);
  });

  it("không nhắc lại hóa đơn mà bản cũ đã nhắc cả nhà", () => {
    const b = bill("2026-05-10");
    const db = FamilyDB.getFullSnapshot();
    db.notifications.push({ id: `notif_billdue_${b.id}_2026-05-10`, userId: "all", title: "", content: "", type: "finance", isRead: true, createdAt: "" });
    sqlite.sqliteSave(db);
    FamilyDB.generateReminders(new Date(2026, 4, 9, 8, 0));
    expect(FamilyDB.getNotifications()).toHaveLength(1);
  });
});

it("advanceDateString: tuần/ngày giữ nguyên cách tính", () => {
  expect(advanceDateString("2026-12-28 09:00", "weekly")).toBe("2027-01-04 09:00");
  expect(advanceDateString("2026-12-31 09:00", "daily", 2)).toBe("2027-01-02 09:00");
  expect(advanceDateString("2026-12-31", "none")).toBeNull();
});

describe("nhắc việc và lịch", () => {
  const plan = (extra: object) =>
    FamilyDB.savePlan({ title: "Họp tổ", startDate: "2026-05-04 19:00", endDate: "", isRecurring: true, recurrenceType: "weekly", ...extra }, "mom", "mom");
  const reminders = () => FamilyDB.getNotifications().filter(n => n.id.startsWith("notif_plansoon"));

  it("lịch lặp hằng tuần được nhắc ở MỌI lần, mỗi lần một lần", () => {
    plan({});
    for (const day of [4, 11, 18]) {
      FamilyDB.generateReminders(new Date(2026, 4, day, 18, 20));
      FamilyDB.generateReminders(new Date(2026, 4, day, 18, 50));
    }
    expect(reminders().map(n => n.content.match(/2026-\d\d-\d\d/)![0]).sort()).toEqual(["2026-05-04", "2026-05-11", "2026-05-18"]);
  });

  it("lịch lặp hằng ngày chỉ nhắc trước 1 giờ", () => {
    plan({ recurrenceType: "daily" });
    FamilyDB.generateReminders(new Date(2026, 4, 9, 8, 0));
    expect(reminders()).toHaveLength(0);
    FamilyDB.generateReminders(new Date(2026, 4, 9, 18, 30));
    expect(reminders()).toHaveLength(1);
  });

  it("lịch và việc riêng tư chỉ nhắc người tạo", () => {
    plan({ isShared: false });
    FamilyDB.saveTask({ title: "Quà bí mật", isShared: false, dueDate: "2026-05-04 19:00" }, "mom", "mom");
    FamilyDB.generateReminders(new Date(2026, 4, 4, 18, 30));
    const list = FamilyDB.getNotifications();
    expect(list).toHaveLength(2);
    expect(new Set(list.map(n => n.userId))).toEqual(new Set(["mom"]));
  });

  it("dời hạn thì nhắc lại theo hạn mới", () => {
    const t = FamilyDB.saveTask({ title: "Đóng học phí", assigneeId: "mom", dueDate: "2026-05-04 19:00" }, "mom", "mom");
    FamilyDB.generateReminders(new Date(2026, 4, 4, 18, 30));
    FamilyDB.saveTask({ id: t.id, dueDate: "2026-05-06 19:00" }, "mom", "mom");
    FamilyDB.generateReminders(new Date(2026, 4, 6, 18, 30));
    expect(FamilyDB.getNotifications().filter(n => n.id.startsWith("notif_taskdue1h"))).toHaveLength(2);
  });

  it("tạo sự kiện chung thì thông báo được lưu lại", () => {
    plan({ isRecurring: false, recurrenceType: "none" });
    expect(FamilyDB.getNotifications().some(n => n.title === "Sự kiện gia đình mới")).toBe(true);
  });

  it("việc lặp hằng tháng ngày 31 quay lại đúng ngày 31", () => {
    FamilyDB.saveTask({ title: "Chốt sổ", assigneeId: "mom", dueDate: "2027-01-31 17:00", recurrenceType: "monthly" }, "mom", "mom");
    for (let i = 0; i < 2; i++) {
      const open = FamilyDB.getTasks().find(t => t.status !== "completed")!;
      FamilyDB.saveTask({ id: open.id, status: "completed" as any }, "mom", "mom");
    }
    expect(FamilyDB.getTasks().map(t => t.dueDate)).toEqual(["2027-01-31 17:00", "2027-02-28 17:00", "2027-03-31 17:00"]);
  });
});

describe("nhật ký và lưu dữ liệu", () => {
  it("thêm/sửa giao dịch để lại nhật ký", () => {
    const tx = FamilyDB.saveTransaction({ amount: 10000, description: "Cà phê" }, ADMIN, "admin");
    FamilyDB.saveTransaction({ ...tx, amount: 20000 }, ADMIN, "admin");
    expect(FamilyDB.getActivityLogs().map(l => l.action)).toEqual(["Sửa giao dịch tài chính", "Ghi chép tài chính"]);
    expect(FamilyDB.getTransactions()[0].amount).toBe(20000);
  });

  it("ghi đĩa thất bại thì báo lỗi, không giả vờ đã lưu", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const circular: any = { amount: 1, description: "x" };
    circular.category = circular;
    expect(() => FamilyDB.saveTransaction(circular, ADMIN, "admin")).toThrow(/CHƯA được lưu/);
    expect(FamilyDB.getTransactions()).toHaveLength(0);
    vi.restoreAllMocks();
  });
});

describe("tài khoản", () => {
  it("không xóa/hạ quyền được Admin còn hoạt động cuối cùng", () => {
    const second = FamilyDB.createUser({ username: "bo", fullName: "Bố", role: "admin" as any, passwordPlain: "1234", avatarColor: "" }, ADMIN, "admin");
    FamilyDB.deleteUser(second.id, ADMIN, "admin");
    expect(() => FamilyDB.adminUpdateUser(ADMIN, { role: "member" as any }, ADMIN, "admin")).toThrow(/cuối cùng/);
  });

  it("xóa thành viên thì máy của họ thôi nhận thông báo", () => {
    FamilyDB.addPushSubscription("mom", { endpoint: "https://push/1", keys: { p256dh: "a", auth: "b" } });
    FamilyDB.deleteUser("mom", ADMIN, "admin");
    expect(FamilyDB.getPushSubscriptions()).toHaveLength(0);
  });
});

describe("khôi phục backup", () => {
  it("giữ hiện trạng trước đó, còn thấy các bản backup mới hơn, không hồi sinh phiên đã thu hồi", () => {
    const old = FamilyDB.createBackup("manual", ADMIN, "admin");
    FamilyDB.saveTransaction({ amount: 1, description: "sau backup" }, ADMIN, "admin");
    FamilyDB.adminResetPassword("mom", "matkhau", ADMIN, "admin");
    const newer = FamilyDB.createBackup("manual", ADMIN, "admin");
    const before = FamilyDB.getBackups().map(b => b.filename);

    FamilyDB.restoreBackup(FamilyDB.getBackups().find(b => b.filename === old.filename)!.id, ADMIN, "admin");

    expect(FamilyDB.getTransactions()).toHaveLength(0);
    const after = FamilyDB.getBackups();
    expect(after.map(b => b.filename)).toEqual(expect.arrayContaining([old.filename, newer.filename]));
    const safety = after.find(b => !before.includes(b.filename))!;
    const saved = JSON.parse(fs.readFileSync(path.join(tmp, "data", "backups", safety.filename), "utf8"));
    expect(saved.transactions).toHaveLength(1);
    expect(FamilyDB.getUsers().find(u => u.id === "mom")!.tokenVersion).toBe(1);
  });
});

describe("link lịch và bản tin tuần", () => {
  it("mỗi link chỉ có sự kiện chung + sự kiện riêng của chủ link", () => {
    FamilyDB.savePlan({ title: "Chung", startDate: "2026-05-04 19:00" }, "mom", "mom");
    FamilyDB.savePlan({ title: "Rieng cua mom", startDate: "2026-05-04 19:00", isShared: false }, "mom", "mom");
    expect(buildIcsFeed("mom")).toContain("Rieng cua mom");
    for (const viewer of ["kid", ADMIN, null]) {
      expect(buildIcsFeed(viewer)).toContain("SUMMARY:Chung");
      expect(buildIcsFeed(viewer)).not.toContain("Rieng cua mom");
    }
  });

  it("token lịch gắn với từng người", () => {
    const token = icsFeedToken("mom");
    expect(resolveIcsToken(token)).toEqual({ userId: "mom" });
    expect(resolveIcsToken(token.replace("mom", "kid"))).toBeNull();
    expect(resolveIcsToken("")).toBeNull();
    FamilyDB.deleteUser("mom", ADMIN, "admin");
    expect(resolveIcsToken(token)).toBeNull();
  });

  it("bản tin có lịch lặp trong tuần tới và bỏ mục riêng tư", () => {
    FamilyDB.savePlan({ title: "Học đàn", startDate: "2026-01-07 18:00", isRecurring: true, recurrenceType: "weekly" }, "mom", "mom");
    FamilyDB.savePlan({ title: "Bí mật", startDate: "2026-05-05 18:00", isShared: false }, "mom", "mom");
    FamilyDB.saveTask({ title: "Việc kín", isShared: false, dueDate: "2026-05-05 18:00" }, "mom", "mom");
    const d = buildDigestData(new Date(2026, 4, 4, 8, 0));
    expect(d.events).toEqual([{ title: "Học đàn", daysUntil: 2, dateLabel: "6/5" }]);
    expect(d.upcoming).toEqual([]);
  });

  it("chữ AI viết không làm Telegram từ chối tin", () => {
    expect(keepBoldOnly("<b>Chào</b> a < b & <i>c</i>")).toBe("<b>Chào</b> a &lt; b &amp; &lt;i&gt;c&lt;/i&gt;");
    expect(keepBoldOnly("<b>quên đóng")).toBe("quên đóng");
  });
});

it("mật khẩu rỗng của tài khoản đã xóa không đăng nhập được", () => {
  expect(verifyPassword("", "")).toBe(false);
});
