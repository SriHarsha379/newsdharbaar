import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Marquee from "react-fast-marquee";
import API from "../../api/axios";

/* ============================================================
   🔥 BREAKING NEWS SCROLLER
   - Fetches breaking news from backend
   - Scrolls titles horizontally
   - Pauses on hover
   - "View All" navigates to /breaking-news
   - CSS written INSIDE this file
============================================================ */
const BreakingScroller = () => {
  const [breaking, setBreaking] = useState([]);

  /* -------------------------------------------
     Fetch breaking news when component loads
  -------------------------------------------- */
  useEffect(() => {
    const fetchBreakingNews = async () => {
      try {
        const res = await API.get("/news/breaking");
        setBreaking(res.data.news || []);
      } catch (error) {
        console.error("❌ Failed to fetch breaking news", error);
      }
    };

    fetchBreakingNews();
  }, []);

  // If no breaking news → don’t render anything
  if (!breaking.length) return null;

  return (
    <>
      {/* 🔥 MAIN BREAKING NEWS BAR */}
      <div className="breaking-container">
        {/* LEFT SIDE LABEL */}
        <span className="breaking-label">BREAKING</span>

        {/* MIDDLE SCROLLING TITLES */}
        <div className="breaking-marquee">
          <Marquee speed={60} pauseOnHover gradient={false}>
            {breaking.map((item) => (
              <Link
                key={item._id}
                to={`/news/${item._id}`}
                className="breaking-item"
              >
                🔥 {item.title}
              </Link>
            ))}
          </Marquee>
        </div>

        {/* RIGHT SIDE VIEW ALL LINK */}
        <Link
          to="/breaking-news"
          className="breaking-viewall"
        >
          View All →
        </Link>
      </div>

      {/* 🎨 CSS (NO SEPARATE FILE REQUIRED) */}
      <style>{`
        .breaking-container {
          display: flex;
          align-items: center;
          background: #dc2626; /* red-600 */
          padding: 10px 16px;
          color: #fff;
          overflow: hidden;
        }

        .breaking-label {
          background: #000;
          color: #fff;
          padding: 6px 12px;
          font-size: 13px;
          font-weight: bold;
          white-space: nowrap;
        }

        .breaking-marquee {
          flex: 1;
          margin: 0 16px;
          overflow: hidden;
        }

        .breaking-item {
          color: #fff;
          font-weight: 600;
          margin-right: 40px;
          text-decoration: none;
          white-space: nowrap;
        }

        .breaking-item:hover {
          text-decoration: underline;
          opacity: 0.9;
        }

        .breaking-viewall {
          color: #fff;
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
          white-space: nowrap;
        }

        .breaking-viewall:hover {
          text-decoration: underline;
        }
      `}</style>
    </>
  );
};

export default BreakingScroller;
