/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Quyền XEM và quyền GHI theo từng trường — hàm thuần, dùng chung cho mọi route để
// giao diện ẩn cái gì thì máy chủ cũng không gửi cái đó. Quy tắc bám đúng nhãn trong app:
// "Riêng tư" = người tạo, người được giao và Admin.

import { UserRole, isLimitedViewer } from "../src/types.js";
import type { FamilyPlan, Note, Notification, Task } from "../src/types.js";

export interface Viewer {
  userId: string;
  role: UserRole;
}

export const isAdult = (role: UserRole) => role === UserRole.ADMIN || role === UserRole.MEMBER;

export function canViewTask(task: Task, viewer: Viewer): boolean {
  if (task.isShared || viewer.role === UserRole.ADMIN) return true;
  if (task.creatorId === viewer.userId || task.assigneeId === viewer.userId) return true;
  // Việc trẻ báo xong đang chờ duyệt: người lớn nào cũng được báo và được duyệt nên phải thấy.
  return Boolean(task.pendingApproval) && isAdult(viewer.role);
}

export function canViewPlan(plan: Pick<FamilyPlan, "isShared" | "creatorId">, viewer: Viewer): boolean {
  return plan.isShared || plan.creatorId === viewer.userId || viewer.role === UserRole.ADMIN;
}

export function canViewNote(note: Pick<Note, "isShared" | "creatorId">, viewer: Viewer): boolean {
  return note.isShared || note.creatorId === viewer.userId || viewer.role === UserRole.ADMIN;
}

export function canViewNotification(notif: Pick<Notification, "userId" | "type">, viewer: Viewer): boolean {
  if (notif.userId === viewer.userId) return true;
  // Thông báo tiền bạc gửi "cả nhà" từ các bản cũ: trẻ và khách không xem được thu chi.
  return notif.userId === "all" && !(notif.type === "finance" && isLimitedViewer(viewer.role));
}

// Ảnh hóa đơn, giấy tờ, tài sản, khoản nợ thuộc các tab chỉ người lớn vào được.
const ADULT_UPLOADS = new Set(["receipts", "documents", "assets", "debts"]);

export function canViewUpload(urlPath: string, viewer: Viewer): boolean {
  let decoded: string;
  try { decoded = decodeURIComponent(urlPath); } catch { return false; }
  const segments = decoded.split(/[\\/]+/).filter(s => s && s !== ".");
  if (segments.includes("..")) return false;
  return isAdult(viewer.role) || !ADULT_UPLOADS.has((segments[0] || "").toLowerCase());
}

function pick<T extends object>(source: any, keys: readonly (keyof T)[]): Partial<T> {
  const out: Partial<T> = {};
  for (const key of keys) {
    if (source && Object.prototype.hasOwnProperty.call(source, key)) out[key] = source[key];
  }
  return out;
}

// Những trường client được phép gửi. Phần còn lại (người tạo, bình luận, lịch sử, ai hoàn
// thành, ai báo xong, cờ chờ duyệt…) do máy chủ tự đặt — nhận từ client là tự cộng được điểm.
const TASK_FIELDS = [
  "id", "title", "description", "status", "priority", "dueDate", "assigneeId", "isShared", "tags",
  "rewardPoints", "proofImage", "proofNote",
  "recurrenceType", "recurrenceInterval", "recurrenceEndDate", "rotationMemberIds"
] as const satisfies readonly (keyof Task)[];
// Trẻ được giao việc: chỉ báo tiến độ và nộp bằng chứng.
const TASK_PROGRESS_FIELDS = ["id", "status", "proofImage", "proofNote"] as const satisfies readonly (keyof Task)[];

export function sanitizeTaskInput(body: any, viewer: Viewer, existing?: Task): Partial<Task> {
  if (!isLimitedViewer(viewer.role)) return pick<Task>(body, TASK_FIELDS);
  if (existing && existing.creatorId !== viewer.userId) return pick<Task>(body, TASK_PROGRESS_FIELDS);
  // Việc trẻ tự tạo: sửa nội dung thoải mái, riêng điểm thưởng do người lớn đặt.
  const { rewardPoints: _points, ...rest } = pick<Task>(body, TASK_FIELDS);
  // Không đổi người nhận điểm của một việc người lớn đã gắn điểm.
  if (existing && Number(existing.rewardPoints || 0) > 0) delete rest.assigneeId;
  return rest;
}

const PLAN_FIELDS = [
  "id", "title", "description", "startDate", "endDate", "isRecurring", "recurrenceType",
  "recurrenceWeekdays", "isShared", "color"
] as const satisfies readonly (keyof FamilyPlan)[];

export const sanitizePlanInput = (body: any): Partial<FamilyPlan> => pick<FamilyPlan>(body, PLAN_FIELDS);

const NOTE_FIELDS = ["id", "title", "content", "isPinned", "tags"] as const satisfies readonly (keyof Note)[];
const NOTE_OWNER_FIELDS = [...NOTE_FIELDS, "isShared", "allowedRolesToEdit"] as const satisfies readonly (keyof Note)[];

/** Người sửa giúp chỉ đổi được nội dung; ai xem/ai sửa là quyền của người tạo và Admin. */
export function sanitizeNoteInput(body: any, viewer: Viewer, existing?: Note): Partial<Note> {
  const owns = !existing || existing.creatorId === viewer.userId || viewer.role === UserRole.ADMIN;
  return pick<Note>(body, owns ? NOTE_OWNER_FIELDS : NOTE_FIELDS);
}
