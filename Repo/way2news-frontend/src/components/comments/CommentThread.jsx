// src/components/comments/CommentThread.jsx
import React, { useEffect, useReducer, useCallback } from "react";
import { fetchComments, addComment as apiAdd } from "../../api/comments";
import CommentItem from "./CommentItem";
import CommentForm from "./CommentForm";
import { useAuth } from "../../context/AuthContext";

function normalizeFetchResult(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (res.data) {
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data.data)) return res.data.data;
  }
  if (res.comments && Array.isArray(res.comments)) return res.comments;
  return [];
}
function normalizeCreatedResult(res) {
  if (!res) return null;
  if (res._id || res.id) return res;
  if (res.data) {
    if (res.data._id || res.data.id) return res.data;
    if (res.data.data) return res.data.data;
  }
  if (res.success && res.data) return res.data;
  return null;
}

function insertReply(list, parentId, newNode) {
  if (!parentId) return [newNode, ...list];
  return list.map((node) => {
    if (String(node._id || node.id) === String(parentId)) {
      return { ...node, replies: [newNode, ...(node.replies || [])] };
    }
    if (node.replies) {
      return { ...node, replies: insertReply(node.replies, parentId, newNode) };
    }
    return node;
  });
}
function replaceTemp(list, parentId, tempId, realNode) {
  return list.map((node) => {
    if (String(node._id || node.id) === String(tempId)) return realNode;
    if (String(node._id || node.id) === String(parentId)) {
      const newReplies = (node.replies || []).map((r) =>
        String(r._id || r.id) === String(tempId) ? realNode : r
      );
      return { ...node, replies: newReplies };
    }
    if (node.replies) {
      return { ...node, replies: replaceTemp(node.replies, parentId, tempId, realNode) };
    }
    return node;
  });
}
function removeTemp(list, parentId, tempId) {
  return list
    .map((node) => {
      if (String(node._1d || node.id) === String(tempId)) return null;
      if (String(node._id || node.id) === String(parentId)) {
        return { ...node, replies: (node.replies || []).filter((r) => String(r._id || r.id) !== String(tempId)) };
      }
      if (node.replies) return { ...node, replies: removeTemp(node.replies, parentId, tempId) };
      return node;
    })
    .filter(Boolean);
}
function editNode(list, id, updated) {
  return list.map((node) => {
    if (String(node._id || node.id) === String(id)) return { ...node, ...updated };
    if (node.replies) return { ...node, replies: editNode(node.replies, id, updated) };
    return node;
  });
}
function deleteNode(list, id) {
  return list
    .filter((n) => String(n._id || n.id) !== String(id))
    .map((n) => (n.replies ? { ...n, replies: deleteNode(n.replies, id) } : n));
}
function toggleLikeLocal(list, id, payload, userId) {
  return list.map((node) => {
    if (String(node._id || node.id) === String(id)) {
      const next = { ...node };
      if (typeof payload.likes !== "undefined") next.likes = payload.likes;
      if (Array.isArray(payload.likedBy)) next.likedBy = payload.likedBy;
      else {
        const current = Array.isArray(next.likedBy) ? next.likedBy.slice() : [];
        const exists = current.some((u) => String(u) === String(userId));
        next.likedBy = exists ? current.filter((u) => String(u) !== String(userId)) : [...current, userId];
      }
      return next;
    }
    if (node.replies) return { ...node, replies: toggleLikeLocal(node.replies, id, payload, userId) };
    return node;
  });
}

function reducer(state, action) {
  switch (action.type) {
    case "SET":
      return { ...state, comments: action.comments || [] };
    case "ADD_ROOT":
      return { ...state, comments: [action.comment, ...(state.comments || [])] };
    case "ADD_REPLY":
      return { ...state, comments: insertReply(state.comments || [], action.parentId, action.comment) };
    case "REPLACE_TEMP":
      return { ...state, comments: replaceTemp(state.comments || [], action.parentId, action.tempId, action.comment) };
    case "REMOVE_TEMP":
      return { ...state, comments: removeTemp(state.comments || [], action.parentId, action.tempId) };
    case "EDIT":
      return { ...state, comments: editNode(state.comments || [], action.id, action.comment) };
    case "DELETE":
      return { ...state, comments: deleteNode(state.comments || [], action.id) };
    case "LIKE_TOGGLE":
      return { ...state, comments: toggleLikeLocal(state.comments || [], action.id, action.payload, action.userId) };
    default:
      return state;
  }
}

/**
 * CommentThread
 * props:
 *   - newsId (required)
 *   - showHeader (optional) — default true. If false, component will NOT render its own "Comments" heading.
 */
export default function CommentThread({ newsId, showHeader = true }) {
  const { user } = useAuth();
  const [state, dispatch] = React.useReducer(reducer, { comments: [] });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetchComments(newsId);
        if (!alive) return;
        const raw = normalizeFetchResult(res);
        const flat = (raw || []).map((c) => ({ ...c, _id: c._id || c.id, replies: c.replies ? c.replies.slice() : [] }));
        const map = Object.create(null);
        flat.forEach((c) => (map[String(c._id)] = c));
        const roots = [];
        flat.forEach((c) => {
          const parentId = c.parentId || c.parent || null;
          if (parentId && map[String(parentId)]) {
            map[String(parentId)].replies = map[String(parentId)].replies || [];
            map[String(parentId)].replies.push(c);
          } else {
            roots.push(c);
          }
        });
        const sortReplies = (list) =>
          list.map((n) => ({ ...n, replies: n.replies && n.replies.length ? sortReplies(n.replies) : [] }));
        dispatch({ type: "SET", comments: sortReplies(roots) });
      } catch (err) {
        console.error("fetchComments err:", err);
      }
    })();
    return () => (alive = false);
  }, [newsId]);

  const handleAddRoot = useCallback(
    async (text) => {
      const tempId = `temp-${Date.now()}`;
      const temp = {
        _id: tempId,
        id: tempId,
        text,
        parentId: null,
        newsId,
        user: user ? { _id: user._id, name: user.name, avatar: user.avatar } : null,
        author: user ? { _id: user._id, name: user.name } : null,
        likes: 0,
        likedBy: [],
        createdAt: new Date().toISOString(),
        replies: [],
        _optimistic: true,
      };
      dispatch({ type: "ADD_ROOT", comment: temp });
      try {
        let created;
        try {
          created = await apiAdd(newsId, { text });
        } catch (e1) {
          try {
            created = await apiAdd({ text, newsId });
          } catch (e2) {
            created = await apiAdd({ text });
          }
        }
        const real = normalizeCreatedResult(created);
        if (real) dispatch({ type: "REPLACE_TEMP", parentId: null, tempId, comment: real });
        else dispatch({ type: "REMOVE_TEMP", parentId: null, tempId });
        return real;
      } catch (err) {
        dispatch({ type: "REMOVE_TEMP", parentId: null, tempId });
        console.error("create root failed:", err);
        throw err;
      }
    },
    [newsId, user]
  );

  const buildNestedFromFlat = (rawArray) => {
    const flat = (rawArray || []).map((c) => ({ ...c, _id: c._id || c.id, replies: c.replies ? c.replies.slice() : [] }));
    const map = Object.create(null);
    flat.forEach((c) => (map[String(c._id)] = c));
    const roots = [];
    flat.forEach((c) => {
      const parentId = c.parentId || c.parent || null;
      if (parentId && map[String(parentId)]) {
        map[String(parentId)].replies = map[String(parentId)].replies || [];
        map[String(parentId)].replies.push(c);
      } else {
        roots.push(c);
      }
    });
    return roots;
  };

  const extractCommentsArray = (res) => {
    if (!res) return null;
    if (Array.isArray(res)) return res;
    if (res.comments && Array.isArray(res.comments)) return res.comments;
    if (res.data && Array.isArray(res.data)) return res.data;
    if (res.data && res.data.data && Array.isArray(res.data.data)) return res.data.data;
    if (res.data && res.data.comments && Array.isArray(res.data.comments)) return res.data.comments;
    return null;
  };

  const extractSingleComment = (res) => {
    if (!res) return null;
    if (res._id || res.id) return res;
    if (res.data && (res.data._id || res.data.id)) return res.data;
    if (res.data && res.data.data && (res.data.data._id || res.data.data.id)) return res.data.data;
    if (res.comment && (res.comment._id || res.comment.id)) return res.comment;
    return null;
  };

  const handleReply = useCallback(
    async (parentId, text) => {
      if (!parentId) throw new Error("parentId required for reply");
      const tempId = `temp-${Date.now()}`;
      const temp = {
        _id: tempId,
        id: tempId,
        text,
        parentId,
        newsId,
        user: user ? { _id: user._id, name: user.name, avatar: user.avatar } : null,
        author: user ? { _id: user._id, name: user.name } : null,
        likes: 0,
        likedBy: [],
        createdAt: new Date().toISOString(),
        replies: [],
        _optimistic: true,
      };
      dispatch({ type: "ADD_REPLY", parentId, comment: temp });
      try {
        let created;
        try {
          created = await apiAdd(newsId, { text, parentId });
        } catch (e1) {
          try {
            created = await apiAdd({ text, parentId, newsId });
          } catch (e2) {
            created = await apiAdd({ text, parentId });
          }
        }
        const commentsArray = extractCommentsArray(created);
        if (commentsArray && Array.isArray(commentsArray)) {
          const nested = buildNestedFromFlat(commentsArray);
          dispatch({ type: "SET", comments: nested });
          return { type: "SET", comments: nested };
        }
        const single = extractSingleComment(created);
        if (single) {
          const real = { ...single, _id: single._id || single.id, replies: single.replies || [] };
          dispatch({ type: "REPLACE_TEMP", parentId, tempId, comment: real });
          return real;
        }
        dispatch({ type: "REMOVE_TEMP", parentId, tempId });
        return null;
      } catch (err) {
        dispatch({ type: "REMOVE_TEMP", parentId, tempId });
        console.error("reply API failed:", err);
        throw err;
      }
    },
    [newsId, user]
  );

  const handleEdit = useCallback((id, updated) => dispatch({ type: "EDIT", id, comment: updated }), []);
  const handleDelete = useCallback((id) => dispatch({ type: "DELETE", id }), []);
  const handleLikeToggle = useCallback((id, payload, userId) => dispatch({ type: "LIKE_TOGGLE", id, payload, userId }), []);

  return (
    <div className="max-w-3xl w-full">
      {showHeader && (
        <div className="mb-4">
          <h3 className="text-lg font-semibold">Comments</h3>

          {user ? (
            <div className="mt-3">
              <CommentForm newsId={newsId} onSubmit={handleAddRoot} placeholder="Write a comment..." />
            </div>
          ) : (
            <div className="text-sm text-gray-500 mt-2">Log in to add a comment.</div>
          )}
        </div>
      )}

      {!showHeader && user ? (
        <div className="mb-4">
          <div className="mt-1">
            <CommentForm newsId={newsId} onSubmit={handleAddRoot} placeholder="Write a comment..." />
          </div>
        </div>
      ) : null}

      <div className="space-y-4">
        {(!state.comments || state.comments.length === 0) ? (
          <div className="text-sm text-gray-500">No comments yet.</div>
        ) : (
          state.comments.map((c) => (
            <CommentItem
              key={c._id || c.id}
              comment={c}
              onReply={handleReply}
              onEdit={async (id, text) => handleEdit(id, { text })}
              onDelete={async (id) => handleDelete(id)}
              onLike={async (id, payload) => handleLikeToggle(id, payload, user?._id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
