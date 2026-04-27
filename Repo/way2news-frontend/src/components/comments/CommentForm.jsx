// src/components/comments/CommentForm.jsx
import { useState, useEffect } from "react";

export default function CommentForm({
  newsId,
  parentId = null,
  initial = "",
  placeholder = "Write a comment...",
  autoFocus = false,
  onSubmit,
  onSuccess,
  onCancel,
}) {
  const [text, setText] = useState(initial);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setText(initial);
  }, [initial]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;

    setLoading(true);

    try {
      if (onSubmit) {
        const result = await onSubmit(body, { newsId, parentId });
        if (result !== false) setText("");
        if (onSuccess) onSuccess(result);
      } else if (onSuccess) {
        const result = await onSuccess({ text: body, newsId, parentId });
        if (result) setText("");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        rows={parentId ? 3 : 4}
        autoFocus={autoFocus}
        className="w-full rounded-md border px-3 py-2 text-sm resize-none focus:ring focus:outline-none"
      />

      <div className="mt-2 flex gap-2">
        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm disabled:opacity-50"
        >
          {loading ? (parentId ? "Replying..." : "Posting...") : (parentId ? "Reply" : "Post")}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1 bg-gray-200 rounded-md text-sm"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
