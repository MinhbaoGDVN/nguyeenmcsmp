export const MAX_MSG = 1000;

export function cleanText(v) {
  return String(v ?? "").trim().slice(0, MAX_MSG);
}

// Dữ liệu trả về cho người chơi (không lộ thông tin liên hệ nội bộ)
export function publicView(a) {
  return {
    id: a.id,
    name: a.name,
    type: a.type,
    date: a.date,
    reason: a.reason,
    status: a.status,
    note: a.note || "",
    createdAt: a.createdAt,
    messages: a.messages || [],
  };
}
