// scripts/migrate-language-to-string.js
require("dotenv").config();
const mongoose = require("mongoose");
const News = require("../models/News");
const Language = require("../models/Language");

const DRY_RUN = process.env.DRY_RUN === "true" || false; // set to "true" to preview
const BATCH_SIZE = 200; // adjust if you have many docs

function looksLikeObjectId(val) {
  if (!val) return false;
  try {
    return mongoose.Types.ObjectId.isValid(val) && String(new mongoose.Types.ObjectId(val)) === String(val);
  } catch (e) {
    return false;
  }
}

async function buildLangMap() {
  // Build map: _id (string) -> code (preferred) or name fallback
  const langs = await Language.find({}, { code: 1, name: 1 }).lean();
  const map = {};
  for (const l of langs) {
    const key = String(l._id);
    map[key] = (l.code && String(l.code).trim()) || (l.name && String(l.name).trim()) || key;
  }
  return map;
}

async function migrate() {
  if (!process.env.MONGO_URI) {
    console.error("Please set MONGO_URI in .env or environment");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log("Connected to MongoDB");

  const langMap = await buildLangMap();
  console.log("Loaded language map for", Object.keys(langMap).length, "languages");

  // Cursor to iterate only docs that need fixing:
  // - language as ObjectId type OR
  // - language as string that looks like 24-hex (e.g. "691dfb4...")
  const cursor = News.find({
    $or: [
      { language: { $type: 7 } }, // real ObjectId
      { language: { $regex: /^[0-9a-fA-F]{24}$/ } }, // string that looks like ObjectId
      { language: { $type: "object" } } // object-like (e.g. { _id, name })
    ]
  }).cursor();

  let scanned = 0;
  let updated = 0;
  const problems = [];

  for (let doc = await cursor.next(); doc != null; doc = await cursor.next()) {
    scanned++;
    try {
      let current = doc.language;
      let newLang = null;

      // 1) If actual ObjectId or object with _id
      if (looksLikeObjectId(current) || (typeof current === "object" && current !== null && looksLikeObjectId(current._id))) {
        const idStr = looksLikeObjectId(current) ? String(current) : String(current._id);
        if (langMap[idStr]) {
          newLang = langMap[idStr];
        } else {
          problems.push({ _id: doc._id, reason: `Language id ${idStr} not found in languages collection` });
          console.warn(`Language id ${idStr} not found for news ${doc._id}`);
          continue;
        }
      } else if (typeof current === "object" && current !== null) {
        // 2) object that may have code/name fields
        if (current.code) newLang = String(current.code).trim();
        else if (current.name) newLang = String(current.name).trim();
        else if (current._id && looksLikeObjectId(current._id) && langMap[String(current._id)]) {
          newLang = langMap[String(current._id)];
        } else {
          newLang = String(current).trim();
        }
      } else {
        // 3) string that looks like objectId (handled above by regex match) or other strings
        if (typeof current === "string" && /^[0-9a-fA-F]{24}$/.test(current)) {
          // stringified ObjectId -> map via langMap
          if (langMap[current]) newLang = langMap[current];
          else {
            problems.push({ _id: doc._id, reason: `Language id string ${current} not found in languages collection` });
            console.warn(`Language string ${current} not found for news ${doc._id}`);
            continue;
          }
        } else {
          // already a string that is not objectId-like — ignore
          continue;
        }
      }

      if (!newLang) {
        problems.push({ _id: doc._id, reason: "Unable to derive new language string" });
        console.warn("No newLang for", doc._id);
        continue;
      }

      // if same as current (string vs code), skip
      if (String(doc.language) === newLang) {
        // but if doc.language is ObjectId type equal to map value? already handled
        continue;
      }

      console.log(`[${scanned}] Will update ${doc._id} -> ${newLang}`);

      if (!DRY_RUN) {
        const res = await News.updateOne({ _id: doc._id }, { $set: { language: newLang } });
        if (res.modifiedCount && res.modifiedCount > 0) updated++;
      } else {
        // dry run: just count
        updated++;
      }

      // optional throttle for large datasets
      if (scanned % BATCH_SIZE === 0) {
        console.log(`Scanned ${scanned}, tentative-updates ${updated}`);
      }
    } catch (err) {
      console.error("Error for doc", doc._id, err);
      problems.push({ _id: doc._id, reason: err.message });
    }
  }

  console.log("Migration finished. scanned:", scanned, "updated (or would-update):", updated);
  if (problems.length) {
    console.warn("Problems for some docs:", problems.slice(0, 20));
    // optionally write to a file
  }

  await mongoose.disconnect();
  console.log("Disconnected");
}

migrate().catch(err => {
  console.error(err);
  process.exit(1);
});
