const jwt = require("jsonwebtoken");
const User = require("../models/User");

/* ============================================================
   🔒 PROTECT — Requires Valid JWT
   - Reads token from Authorization header or cookie
   - Attaches normalized req.user with BOTH id and _id
============================================================== */
const protect = async (req, res, next) => {
  try {
    let token;

    // 1️⃣ Authorization header: "Bearer <token>"
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    // 2️⃣ Optional cookie support
    if (!token && req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      console.warn("⚠️ No token provided");
      return res.status(401).json({
        success: false,
        message: "Not authorized, no token provided",
      });
    }

    // 3️⃣ Verify JWT
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      console.error("❌ JWT verify error:", err.message);
      return res.status(401).json({
        success: false,
        message: "Not authorized, token invalid or expired",
      });
    }

    // 🔍 DEBUG (keep for now)
    console.log("🧪 JWT decoded id:", decoded.id);

    // 4️⃣ Fetch user from DB
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      console.warn("⚠️ User not found for token ID:", decoded.id);
      return res.status(401).json({
        success: false,
        message: "User not found, invalid token",
      });
    }

    // 5️⃣ Normalize user object
    const userObj = user.toObject();

    // ✅ CRITICAL FIX (THIS SOLVES PASSWORD ISSUE)
   // 🔥 FIX: add id explicitly
userObj.id = userObj._id.toString();

    // Normalize approval flags
    const status = (userObj.status || "").toLowerCase();
    userObj.isApproved =
      userObj.isApproved === true ||
      status === "approved" ||
      status === "active";

    userObj.isRejected =
      userObj.isRejected === true || status === "rejected";

    // Role fallback
    userObj.role = (userObj.role || "user").toLowerCase();

    // 6️⃣ Attach to request
    req.user = userObj;

    console.log(
      `🟢 Auth OK | id=${userObj.id} | role=${userObj.role}`
    );

    next();
  } catch (error) {
    console.error("❌ protect middleware error:", error);
    return res.status(401).json({
      success: false,
      message: "Not authorized",
    });
  }
};

/* ============================================================
   🛡️ AUTHORIZE ROLES
============================================================== */
const authorizeRoles = (...allowedRoles) => {
  const allowed = allowedRoles.map((r) =>
    (r || "").toLowerCase()
  );

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Not authorized",
      });
    }

    const role = req.user.role.toLowerCase();

    // Superadmin bypass
    if (role === "superadmin") return next();

    if (!allowed.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    next();
  };
};

module.exports = {
  protect,
  authorizeRoles,
  authorize: authorizeRoles,
};
