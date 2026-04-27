const Category = require("../models/Category");

// add default categories (run only once)
exports.seedCategories = async (req, res) => {
  try {
    const defaultCategories = [
      "General",
      "Breaking",
      "Sports",
      "Entertainment",
      "Politics",
      "Technology",
      "Business",
      "Health",
      "Education",
      "International"
    ];

    for (let name of defaultCategories) {
      const exists = await Category.findOne({ nameLower: name.toLowerCase() });

      if (!exists) {
        await Category.create({
          name,
          nameLower: name.toLowerCase(),
          description: `${name} news`
        });
      }
    }

    res.json({ success: true, message: "Categories added successfully" });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// get all categories
exports.getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });

    res.json({
      success: true,
      data: categories
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
