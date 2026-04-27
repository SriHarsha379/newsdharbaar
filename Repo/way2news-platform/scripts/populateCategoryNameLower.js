// scripts/populateCategoryNameLower.js
const mongoose = require("mongoose");
const Category = require("../models/Category");
require("dotenv").config();

async function run() {
  await mongoose.connect(process.env.MONGO_URI, { family: 4 });
  const categories = await Category.find({});
  for (const c of categories) {
    const nl = (c.name || "").toString().trim().toLowerCase();
    if (c.nameLower !== nl) {
      c.nameLower = nl;
      await c.save();
      console.log(`Updated ${c._id} -> ${nl}`);
    }
  }
  console.log("Done");
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
