// src/components/comments/CommentItem.jsx
import React, { useState } from "react";
import CommentForm from "./CommentForm";
import { editComment, deleteComment, toggleLike } from "../../api/comments";
import { useAuth } from "../../context/AuthContext";

/**
 * New contract: CommentItem no longer does optimistic tree mutation itself.
 * Uses parent callbacks.
 */
export default function CommentItem({
  comment,
  depth = 0,
  onReply,
  onEdit,
  onDelete,
  onLike,
}) {
  const { user } = useAuth();
  const [showReply, setShowReply] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const id = comment._id || comment.id;
  const author = comment.author || comment.user || {};
  const createdAt = comment.createdAt
    ? new Date(comment.createdAt).toLocaleString()
    : "";
  const likesCount =
    typeof comment.likes === "number"
      ? comment.likes
      : Array.isArray(comment.likedBy)
      ? comment.likedBy.length
      : comment.likes || 0;

  const likedByMe =
    Array.isArray(comment.likedBy) && user
      ? comment.likedBy.some((u) => String(u) === String(user._id))
      : false;

  const isOwner =
    user &&
    String(user._id) ===
      String(author?._id || author?.id || comment.authorId);

  const canDelete = (() => {
    if (!user) return false;
    const currentUserId = user._id;
    const commentOwnerId =
      author?._id || comment.authorId || comment.userId;
    const articleOwnerId =
      comment.articleOwnerId ||
      comment.articleOwner ||
      comment.postOwner ||
      comment.newsAuthorId ||
      null;
    return (
      String(currentUserId) === String(commentOwnerId) ||
      (articleOwnerId &&
        String(currentUserId) === String(articleOwnerId))
    );
  })();

  // --------- reply flow -----------
  const handleReplySubmit = async (text) => {
    if (!onReply) return;
    try {
      setBusy(true);
      const real = await onReply(id, text);
      setShowReply(false);
      return real;
    } catch (err) {
      console.error("reply failed:", err);
      throw err;
    } finally {
      setBusy(false);
    }
  };

  // --------- edit flow -----------
  const handleEditSubmit = async (text) => {
    if (!id) return null;
    setBusy(true);
    try {
      const res = await editComment(id, { text });
      const real = res?.data?.data || res?.data || res;
      onEdit && onEdit(id, real || { text });
      setEditing(false);
      return real;
    } catch (err) {
      console.error("edit error:", err);
      throw err;
    } finally {
      setBusy(false);
    }
  };

  // --------- delete flow -----------
  const handleDelete = async () => {
    if (!canDelete) return;
    if (!window.confirm("Delete this comment and its direct replies?"))
      return;
    setBusy(true);
    try {
      await deleteComment(id);
      onDelete && onDelete(id);
    } catch (err) {
      console.error("delete error:", err);
      alert(
        err?.response?.data?.message || "Failed to delete comment"
      );
    } finally {
      setBusy(false);
    }
  };

  // --------- like flow -----------
  const handleLike = async () => {
    if (!id) return;
    setBusy(true);
    try {
      const res = await toggleLike(id);
      const payload = res?.data?.data || res?.data || res;
      onLike && onLike(id, payload, user?._id);
    } catch (err) {
      console.error("toggle like failed:", err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex gap-3" style={{ marginLeft: depth * 24 }}>
      <div className="w-10 h-10 rounded-full bg-gray-200 flex-shrink-0 overflow-hidden">
        {author?.avatar ? (
          <img
            src={author.avatar}
            alt={author?.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-gray-600">
            {(author?.name || comment.authorName || "U")[0]}
          </div>
        )}
      </div>

      <div className="flex-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-medium text-sm">
              {author?.name || comment.authorName || "Unknown"}
            </div>
            <div className="text-xs text-gray-500">{createdAt}</div>
          </div>

          <div className="text-sm text-gray-500">
            {likesCount} likes
          </div>
        </div>

        <div className="mt-2">
          {editing ? (
            <CommentForm
              initial={comment.text}
              onSubmit={handleEditSubmit}
              onCancel={() => setEditing(false)}
              autoFocus
            />
          ) : (
            <div className="whitespace-pre-wrap text-sm">
              {comment.text}
            </div>
          )}
        </div>

        {!editing && (
          <div className="mt-2 flex items-center gap-3 text-xs">
            <button
              onClick={handleLike}
              disabled={busy}
              className={`hover:underline ${
                likedByMe ? "text-red-500" : "text-gray-600"
              }`}
            >
              {likedByMe ? "Unlike" : "Like"}
            </button>

            {user ? (
              <button
                onClick={() => setShowReply((s) => !s)}
                className="hover:underline"
              >
                Reply
              </button>
            ) : (
              <span className="text-gray-400">Login to reply</span>
            )}

            {isOwner && (
              <button
                onClick={() => setEditing(true)}
                className="hover:underline"
              >
                Edit
              </button>
            )}

            {canDelete && (
              <button
                onClick={handleDelete}
                className="hover:underline text-red-500"
              >
                Delete
              </button>
            )}
          </div>
        )}

        {showReply && (
          <div className="mt-3">
            {/* 🔥 FIXED BLOCK */}
            <CommentForm
              newsId={
                comment.news ||
                comment.postId ||
                comment.newsId
              }
              parentId={id}
              onSubmit={(text) => handleReplySubmit(text)}
              onCancel={() => setShowReply(false)}
              autoFocus
            />
          </div>
        )}

        {Array.isArray(comment.replies) && comment.replies.length > 0 && (
          <div className="mt-4 space-y-3 border-l pl-4 border-gray-200">
            {comment.replies.map((r) => (
              <CommentItem
                key={r._id || r.id}
                comment={r}
                depth={depth + 1}
                onReply={onReply}
                onEdit={onEdit}
                onDelete={onDelete}
                onLike={onLike}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
