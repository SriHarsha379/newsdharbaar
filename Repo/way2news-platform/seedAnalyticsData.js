// seedAnalyticsData.js
const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const News = require("./models/News");
const Category = require("./models/Category");
const User = require("./models/User");

async function seedData() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("✅ Connected to MongoDB Atlas for seeding");

    // 1️⃣ Create some categories
    const categories = [
      "Politics",
      "Sports",
      "Technology",
      "Entertainment",
      "Business",
      "Health",
      "Education",
      "World"
    ];

    await Category.deleteMany({});
    const savedCategories = await Category.insertMany(
      categories.map(name => ({ name }))
    );
    console.log(`📂 Created ${savedCategories.length} categories`);

    // 2️⃣ Create demo users
    await User.deleteMany({});
    const users = await User.insertMany([
      { name: "Admin User", email: "admin@way2news.com", password: "hashedpass", role: "admin" },
      { name: "Editor One", email: "editor1@way2news.com", password: "hashedpass", role: "editor" },
      { name: "Reader One", email: "reader1@way2news.com", password: "hashedpass", role: "user" },
    ]);
    console.log(`👥 Created ${users.length} demo users`);

    // 3️⃣ Create demo news
    await News.deleteMany({});
    const sampleNews = [];

    for (let i = 0; i < 20; i++) {
      const randomCategory = savedCategories[Math.floor(Math.random() * savedCategories.length)];
      sampleNews.push({
        title: `Sample News #${i + 1}`,
        content: `This is the content of sample news #${i + 1}.`,
        status: "published",
        category: randomCategory._id,
        views: Math.floor(Math.random() * 2000),
        impressions: Math.floor(Math.random() * 4000),
        createdBy: users[1]._id, // editor
      });
    }

    await News.insertMany(sampleNews);
    console.log(`📰 Inserted ${sampleNews.length} sample news articles`);

    console.log("✅ Seeding completed successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seeding error:", err.message);
    process.exit(1);
  }
}

seedData();
