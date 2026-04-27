// src/components/news/NewsDetailModal.jsx
import { useEffect, useRef, useState } from "react";
import API from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import ArticleEngagementBar from "../../components/news/ArticleEngagementBar";
import CommentThread from "../comments/CommentThread";

const NewsDetailModal = ({ post, onClose, openToComments = false }) => {
  const { user } = useAuth();
  const [article, setArticle] = useState(post || null);
  const modalBodyRef = useRef(null);
  const commentsRef = useRef(null);

  useEffect(() => {
    const handleEsc = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  useEffect(() => setArticle(post || null), [post]);

  const articleId = article?._id || post?._id;
  const imageSrc = article?.imageUrl || article?.media?.[0]?.url || article?.image || "https://via.placeholder.com/800x400?text=No+Image";

  useEffect(() => {
    if (!openToComments) return;
    const t = setTimeout(() => {
      if (commentsRef.current) commentsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      else if (modalBodyRef.current) modalBodyRef.current.scrollTop = modalBodyRef.current.scrollHeight;
    }, 140);
    return () => clearTimeout(t);
  }, [openToComments, articleId]);

  if (!article) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-start" onClick={onClose} style={{ overflowY: "auto" }}>
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-xl shadow-lg mt-12 mb-12 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b dark:border-slate-700 flex justify-between items-center">
          <h2 className="font-semibold text-lg">{article.title}</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-black dark:text-gray-300 dark:hover:text-white text-xl" aria-label="Close">✕</button>
        </div>

        <div ref={modalBodyRef} className="max-h-[85vh] overflow-y-auto" role="document">
          <div className="w-full"><img src={imageSrc} alt={article.title} className="w-full h-64 object-cover" /></div>
          <div className="px-6 mt-3"><ArticleEngagementBar article={article} /></div>
          <div className="p-6 prose dark:prose-invert max-w-none"><div dangerouslySetInnerHTML={{ __html: article.content }} /></div>

          <div id="comments-section" ref={commentsRef} className="px-6 pb-12 mt-4">
            <h3 className="text-lg font-semibold mb-3">Comments</h3>

            <div className="mb-6">
              <CommentThread newsId={articleId} showHeader={false} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewsDetailModal;
