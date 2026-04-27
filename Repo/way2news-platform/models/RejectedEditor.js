const mongoose = require("mongoose");

const RejectedEditorSchema = new mongoose.Schema({
  name: String,
  email: String,
  reason: { type: String, default: "Rejected by admin" },
  rejectedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("RejectedEditor", RejectedEditorSchema);
