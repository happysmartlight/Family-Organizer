import { spawn, type ChildProcess } from "child_process";
import fs from "fs";
import net from "net";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Chạy máy chủ thật trên thư mục dữ liệu tạm: kiểm quyền ở đúng chỗ dữ liệu ra khỏi máy chủ.
const root = process.cwd();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fo-api-"));
let server: ChildProcess;
let base = "";
let log = "";

const freePort = () => new Promise<number>(resolve => {
  const probe = net.createServer().listen(0, "127.0.0.1", () => {
    const { port } = probe.address() as net.AddressInfo;
    probe.close(() => resolve(port));
  });
});

async function call(method: string, url: string, token = "", body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(base + url, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data: any = text;
  try { data = JSON.parse(text); } catch { /* không phải JSON */ }
  return { status: res.status, data, cookie: (res.headers.get("set-cookie") || "").split(";")[0], headers: res.headers };
}

const login = async (username: string, password = "1234") => {
  const r = await call("POST", "/api/auth/login", "", { username, password });
  expect(r.status).toBe(200);
  return { token: r.data.token as string, cookie: r.cookie, id: r.data.user.id as string };
};

type Session = Awaited<ReturnType<typeof login>>;
let admin: Session, mom: Session, kid: Session, guest: Session;

beforeAll(async () => {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: "production", PORT: String(port) };
  // Không để cấu hình thật trong máy (nếu có) lọt vào bài kiểm tra.
  for (const key of ["GEMINI_API_KEY", "API_KEY", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "HUB_TOKEN"]) delete env[key];
  server = spawn(process.execPath, ["--import", pathToFileURL(path.join(root, "node_modules/tsx/dist/loader.mjs")).href, path.join(root, "server.ts")], { cwd: tmp, env });
  server.stdout!.on("data", d => { log += d; });
  server.stderr!.on("data", d => { log += d; });
  for (let i = 0; ; i++) {
    try { if ((await fetch(`${base}/api/health`)).ok) break; } catch { /* chưa lên */ }
    if (i > 150 || server.exitCode !== null) throw new Error(`Máy chủ thử không lên được:\n${log}`);
    await new Promise(r => setTimeout(r, 200));
  }
  admin = await login("admin", "admin123");
  for (const [username, role] of [["mom", "member"], ["kid", "child"], ["guest", "guest"]]) {
    const r = await call("POST", "/api/users", admin.token, { username, fullName: username, role, passwordPlain: "1234" });
    expect(r.status).toBe(200);
  }
  mom = await login("mom");
  kid = await login("kid");
  guest = await login("guest");
}, 60000);

afterAll(async () => {
  if (server && server.exitCode === null) {
    const gone = new Promise(r => server.once("exit", r));
    server.kill();
    await gone;
  }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* hệ điều hành tự dọn */ }
});

describe("mục riêng tư", () => {
  it("ghi chú, lịch, việc riêng tư chỉ tới người tạo, người được giao và Admin", async () => {
    await call("POST", "/api/notes", mom.token, { title: "Matkhau wifi", content: "bimatcuamom", isShared: false });
    await call("POST", "/api/plans", mom.token, { title: "Bimatcuamom lich", startDate: "2027-01-01 08:00", isShared: false });
    await call("POST", "/api/tasks", mom.token, { title: "Bimatcuamom viec", isShared: false });
    const see = async (s: Session) => [
      (await call("GET", "/api/notes", s.token)).data.notes.length,
      (await call("GET", "/api/plans", s.token)).data.plans.length,
      (await call("GET", "/api/tasks", s.token)).data.tasks.length,
      (await call("GET", "/api/search?q=bimatcuamom", s.token)).data.results.length
    ];
    expect(await see(mom)).toEqual([1, 1, 1, 3]);
    expect(await see(admin)).toEqual([1, 1, 1, 3]);
    expect(await see(kid)).toEqual([0, 0, 0, 0]);
    expect(await see(guest)).toEqual([0, 0, 0, 0]);
  });

  it("không sửa hay bình luận được mục mình không thấy", async () => {
    const note = (await call("GET", "/api/notes", mom.token)).data.notes[0];
    const task = (await call("GET", "/api/tasks", mom.token)).data.tasks[0];
    expect((await call("POST", "/api/notes", kid.token, { id: note.id, content: "x" })).status).toBe(404);
    expect((await call("POST", "/api/tasks", kid.token, { id: task.id, comments: [], title: "x" })).status).toBe(404);
    expect((await call("POST", `/api/tasks/${task.id}/comments`, kid.token, { content: "x" })).status).toBe(404);
  });

  it("người sửa giúp không đổi được ai xem ghi chú", async () => {
    const { note } = (await call("POST", "/api/notes", admin.token, { title: "Chung", content: "a" })).data;
    const r = await call("POST", "/api/notes", mom.token, { id: note.id, content: "b", isShared: false, creatorId: mom.id });
    expect(r.data.note).toMatchObject({ content: "b", isShared: true, creatorId: admin.id });
  });
});

describe("điểm thưởng", () => {
  const points = async () => (await call("GET", "/api/rewards", admin.token)).data.entries.length;

  it("trẻ không tự đặt điểm, tự nhận đã duyệt hay sửa việc của người khác", async () => {
    const own = (await call("POST", "/api/tasks", kid.token, { title: "Tu tao", rewardPoints: 500, assigneeId: kid.id })).data.task;
    expect(own.rewardPoints).toBe(0);
    await call("POST", "/api/tasks", kid.token, { id: own.id, rewardPoints: 500, status: "completed" });
    expect(await points()).toBe(0);

    const { task } = (await call("POST", "/api/tasks", admin.token, { title: "Rua chen", rewardPoints: 20, assigneeId: kid.id })).data;
    const sent = (await call("POST", "/api/tasks", kid.token, {
      id: task.id, status: "completed", rewardPoints: 1, submittedById: kid.id, completedById: admin.id, title: "doi ten", proofNote: "xong roi"
    })).data.task;
    expect(sent).toMatchObject({ status: "in_progress", pendingApproval: true, rewardPoints: 20, title: "Rua chen", proofNote: "xong roi", completedById: null });
    expect(await points()).toBe(0);

    const other = (await call("POST", "/api/tasks", admin.token, { title: "Viec chung" })).data.task;
    expect((await call("POST", "/api/tasks", kid.token, { id: other.id, comments: [], status: "completed" })).status).toBe(403);

    expect((await call("POST", `/api/tasks/${task.id}/approve`, mom.token)).status).toBe(200);
    expect(await points()).toBe(1);
  });
});

describe("tệp tải lên và kênh realtime", () => {
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const get = (url: string, cookie = "") => call("GET", url, "", undefined, cookie ? { Cookie: cookie } : {});

  it("nhận ảnh ghi chú và khoản nợ, từ chối SVG", async () => {
    for (const category of ["notes", "debts"]) {
      expect((await call("POST", "/api/uploads", mom.token, { dataUrl: png, category })).status).toBe(200);
    }
    const svg = `data:image/svg+xml;base64,${Buffer.from("<svg/>").toString("base64")}`;
    expect((await call("POST", "/api/uploads", mom.token, { dataUrl: svg, category: "notes" })).status).toBe(400);
  });

  it("phải đăng nhập mới xem được; hóa đơn chỉ người lớn xem", async () => {
    const receipt = (await call("POST", "/api/uploads", mom.token, { dataUrl: png, category: "receipts" })).data.url;
    const avatar = (await call("POST", "/api/uploads", mom.token, { dataUrl: png, category: "avatars" })).data.url;
    expect((await get(receipt)).status).toBe(401);
    expect((await get(receipt, mom.cookie)).status).toBe(200);
    expect((await get(receipt, kid.cookie)).status).toBe(403);
    expect((await get(receipt.replace("/receipts", "/%72eceipts"), kid.cookie)).status).toBe(403);
    expect((await get(receipt.replace("/uploads/", "/uploads/avatars/..%2f"), kid.cookie)).status).toBe(403);
    expect((await get(receipt.replace("/receipts", "/Receipts"), kid.cookie)).status).toBe(403);
    expect((await get(avatar, kid.cookie)).status).toBe(200);
  });

  it("cookie ảnh không gọi được API", async () => {
    expect((await get("/api/notes", admin.cookie)).status).toBe(401);
  });

  it("realtime cần đăng nhập", async () => {
    expect((await get("/api/realtime")).status).toBe(401);
    const abort = new AbortController();
    const res = await fetch(`${base}/api/realtime`, { headers: { Cookie: kid.cookie }, signal: abort.signal });
    expect(res.status).toBe(200);
    abort.abort();
  });

  it("máy đăng nhập từ bản cũ tự có cookie ở lần gọi API kế tiếp", async () => {
    expect((await call("GET", "/api/version", kid.token)).cookie).toMatch(/^fo_media=/);
    expect((await call("GET", "/api/version", kid.token, undefined, { Cookie: kid.cookie })).cookie).toBe("");
    // Vừa đổi người dùng trên cùng máy: cookie của người trước bị thay.
    expect((await call("GET", "/api/version", kid.token, undefined, { Cookie: admin.cookie })).cookie).toMatch(/^fo_media=v2\.media\.user_/);
  });
});

describe("đăng nhập", () => {
  it("đổi mật khẩu đăng xuất máy khác nhưng giữ máy đang dùng", async () => {
    const other = await login("guest");
    const r = await call("POST", "/api/auth/change-password", guest.token, { currentPassword: "1234", newPassword: "5678" });
    expect((await call("GET", "/api/auth/me", other.token)).status).toBe(401);
    expect((await call("GET", "/api/auth/me", r.data.token)).status).toBe(200);
  });

  it("xin vé mới cần đăng nhập và vé mới dùng được", async () => {
    expect((await call("POST", "/api/auth/renew")).status).toBe(401);
    const r = await call("POST", "/api/auth/renew", kid.token);
    expect(r.status).toBe(200);
    expect((await call("GET", "/api/auth/me", r.data.token)).data.user.username).toBe("kid");
  });

  it("không trả mật khẩu băm ra ngoài", async () => {
    const all = JSON.stringify([(await call("GET", "/api/users", kid.token)).data, (await call("GET", "/api/auth/me", kid.token)).data]);
    expect(all).not.toMatch(/passwordHash|tokenVersion/);
  });
});

it("đường dẫn không có thì báo lỗi thật, không trả trang chủ", async () => {
  expect((await call("GET", "/assets/index-cu.js")).status).toBe(404);
  const api = await call("GET", "/api/khong-co");
  expect(api.status).toBe(404);
  expect(api.data.error).toBeTruthy();
});
