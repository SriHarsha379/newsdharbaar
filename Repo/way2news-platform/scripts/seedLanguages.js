// scripts/seedLanguages.js
// Run: node scripts/seedLanguages.js
// Inserts / upserts a set of Indian languages into the Language collection.

const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config();

// adjust path if your models live at src/models instead of models
let Language;
try {
  Language = require(path.join(__dirname, "..", "models", "Language"));
} catch (e) {
  // fallback for different project layout
  Language = require(path.join(__dirname, "..", "src", "models", "Language"));
}

const LANGS = [
  { code: "all",  name: "All Languages" },
  { code: "en",   name: "English" },
  { code: "hi",   name: "Hindi" },
  { code: "bn",   name: "Bengali" },
  { code: "te",   name: "Telugu" },
  { code: "mr",   name: "Marathi" },
  { code: "ta",   name: "Tamil" },
  { code: "ur",   name: "Urdu" },
  { code: "gu",   name: "Gujarati" },
  { code: "kn",   name: "Kannada" },
  { code: "ml",   name: "Malayalam" },
  { code: "pa",   name: "Punjabi" },
  { code: "or",   name: "Odia" },
  { code: "as",   name: "Assamese" },
  { code: "sd",   name: "Sindhi" },
  { code: "ne",   name: "Nepali" },
  { code: "ks",   name: "Kashmiri" },
  { code: "sa",   name: "Sanskrit" },
  { code: "mn",   name: "Manipuri" },
  { code: "bho",  name: "Bhojpuri" },
  { code: "doi",  name: "Dogri" },
  { code: "mai",  name: "Maithili" }
];

async function run() {
  const uri = process.env.MONGO_URI || process.env.MONGO_STRING || "mongodb://localhost:27017/way2news";
  console.log("Connecting to MongoDB:", uri);
  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });

  console.log("Connected. Seeding languages...");

  try {
    for (const lang of LANGS) {
      // use code as unique key; upsert will insert or update
      await Language.updateOne(
        { code: lang.code },
        { $set: { code: lang.code.toLowerCase(), name: lang.name } },
        { upsert: true }
      );
      console.log("Upserted:", lang.code, "-", lang.name);
    }

    const count = await Language.countDocuments();
    console.log(`\nDone. Language docs in DB: ${count}`);
  } catch (err) {
    console.error("Seeding failed:", err);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
    process.exit(0);
  }
}

run().catch(err => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
