// models/User.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

/* ============================================================
   USER SCHEMA
============================================================ */
const userSchema = new mongoose.Schema(
  {
    /* =========================
       BASIC INFO
    ========================== */
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },
     gender: {
    type: String,
    enum: ["male", "female", "other"],
  },

    /* =========================
       ROLES & ACCESS
    ========================== */
    // ⭐ Superadmin added
    role: {
      type: String,
      enum: ["superadmin", "admin", "editor", "user"],
      default: "user",
    },

    /* =========================
       PROFILE DETAILS
    ========================== */
    location: {
      type: String,
      trim: true,
    },

    // 🎂 Date of Birth
    dateOfBirth: {
      type: Date,
    },

    // 🖼 Profile picture (Cloudinary URL)
    avatar: {
      type: String,
      default: "", // fallback handled in frontend
    },

    /* =========================
       ACCOUNT STATUS
    ========================== */
    // Editors require approval
    isApproved: {
      type: Boolean,
      default: false,
    },

    // Only editors can be rejected
    isRejected: {
      type: Boolean,
      default: false,
    },

    // 🚫 Account deactivation (soft delete)
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,

    /* =========================
       CLEAN JSON OUTPUT
    ========================== */
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },

    toObject: { virtuals: true },
  }
);

/* ============================================================
   INDEXES
============================================================ */
// Ensure email uniqueness at DB level
userSchema.index({ email: 1 }, { unique: true });

/* ============================================================
   PRE-SAVE HOOKS
============================================================ */
userSchema.pre("save", async function (next) {
  try {
    /* -------------------------
       ROLE → APPROVAL LOGIC
    -------------------------- */
    if (this.isModified("role") || this.isNew) {
      // Editors need approval, others auto-approved
      this.isApproved = this.role !== "editor";

      // Non-editors should never be rejected
      if (this.role !== "editor") {
        this.isRejected = false;
      }
    }

    /* -------------------------
       PASSWORD HASHING
    -------------------------- */
    // If password not modified → skip
    if (!this.isModified("password")) return next();

    // Avoid double hashing (bcrypt hashes start with $2)
    if (
      typeof this.password === "string" &&
      this.password.startsWith("$2")
    ) {
      return next();
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);

    return next();
  } catch (error) {
    return next(error);
  }
});

/* ============================================================
   INSTANCE METHODS
============================================================ */
// 🔐 Compare password during login
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

/* ============================================================
   EXPORT MODEL
============================================================ */
module.exports = mongoose.model("User", userSchema);
