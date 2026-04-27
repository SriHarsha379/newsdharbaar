// src/api/comments.js
import API from "./axios";

/**
 * FETCH COMMENTS
 * GET /api/comments?newsId=...
 * returns array (may be empty)
 */
export async function fetchComments(newsId) {
  if (!newsId) return [];
  const res = await API.get("/comments", { params: { newsId } });
  // support shapes: { success, data: [...] } or direct array
  const payload = res?.data?.data ?? res?.data ?? [];
  return Array.isArray(payload) ? payload : [];
}

/**
 * ADD COMMENT
 * POST /api/comments
 * body: { newsId, text, parentId? }
 * returns created comment object (or server-shaped data)
 */
export async function addComment(newsId, payload = {}) {
  if (!newsId) throw new Error("newsId required");
  const body = {
    newsId,
    text: payload.text ?? payload.content ?? "",
    parentId: payload.parentId ?? null,
  };

  const res = await API.post("/comments", body);
  // prefer res.data.data (backend shape)
  return res?.data?.data ?? res?.data ?? null;
}

/**
 * DELETE COMMENT
 * DELETE /api/comments/:id
 */
export async function deleteComment(commentId) {
  if (!commentId) throw new Error("commentId required");
  const res = await API.delete(`/comments/${commentId}`);
  return res?.data ?? null;
}

/**
 * EDIT COMMENT
 * PATCH /api/comments/:id
 */
export async function editComment(commentId, payload = {}) {
  if (!commentId) throw new Error("commentId required");
  const body = { text: payload.text ?? payload.content ?? "" };
  const res = await API.patch(`/comments/${commentId}`, body);
  return res?.data?.data ?? res?.data ?? null;
}

/**
 * TOGGLE LIKE
 * POST /api/comments/:id/like
 */
export async function toggleLike(commentId) {
  if (!commentId) throw new Error("commentId required");
  const res = await API.post(`/comments/${commentId}/like`);
  return res?.data?.data ?? res?.data ?? null;
}
