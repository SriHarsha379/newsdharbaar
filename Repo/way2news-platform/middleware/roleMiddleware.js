// middleware/roleMiddleware.js

/* ============================================================
   🛡️ ROLE AUTHORIZATION (after protect)
   - DOES NOT verify token
   - DOES NOT load user from DB
   - ONLY checks req.user.role
============================================================ */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Not authorized (user missing)" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied: insufficient privileges"
      });
    }

    next();
  };
};

/* ============================================================
   🟢 ONLY APPROVED EDITORS
   - Admin always allowed
   - Editor must be approved
============================================================ */
const onlyApprovedEditor = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authorized" });
    }

    // Admin bypass
    if (req.user.role === "admin") {
      return next();
    }

    // Must be editor
    if (req.user.role !== "editor") {
      return res.status(403).json({
        message: "Only editors can access this route"
      });
    }

    // Editor rejected
    if (req.user.isRejected) {
      return res.status(403).json({
        message: "Your editor registration was rejected by admin"
      });
    }

    // Editor pending approval
    if (!req.user.isApproved) {
      return res.status(403).json({
        message: "Editor approval pending. You cannot create, edit or delete articles."
      });
    }

    next();
  } catch (err) {
    console.error("❌ Error in onlyApprovedEditor:", err);
    return res.status(500).json({ message: "Server error in editor approval check" });
  }
};

module.exports = { authorize, onlyApprovedEditor };
