const express = require("express");
const router = express.Router();
const { seedCategories, getAllCategories } = require("../controllers/categoryController");

router.get("/seed", seedCategories);   // run only once
router.get("/", getAllCategories);

module.exports = router;
