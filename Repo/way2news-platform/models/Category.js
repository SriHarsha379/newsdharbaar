// models/Category.js
const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // canonical lowercased name for uniqueness checks / index
    nameLower: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  { timestamps: true }
);

// Ensure a case-insensitive unique index via the helper field.
categorySchema.index({ nameLower: 1 }, { unique: true });

// Pre-save: keep nameLower in sync with name
categorySchema.pre("save", function (next) {
  if (this.isModified("name") || this.isNew) {
    this.nameLower = (this.name || "").toString().trim().toLowerCase();
  }
  next();
});

// When using findOneAndUpdate / findByIdAndUpdate - keep nameLower updated too
categorySchema.pre("findOneAndUpdate", function (next) {
  const update = this.getUpdate();
  if (!update) return next();

  // handle both update.$set and direct set
  const name = (update.name || (update.$set && update.$set.name)) || null;
  if (name !== null) {
    const nameLower = name.toString().trim().toLowerCase();
    if (!update.$set) update.$set = {};
    update.$set.nameLower = nameLower;
  }
  next();
});

module.exports = mongoose.model("Category", categorySchema);
