const axios = require("axios");

exports.translateText = async (req, res) => {
  try {
    const { text, targetLang } = req.body;

    if (!text || !targetLang) {
      return res.status(400).json({
        success: false,
        message: "Text and target language are required",
      });
    }

    const response = await axios.post(
      "https://libretranslate.de/translate",
      {
        q: text,
        source: "auto",
        target: targetLang,
        format: "text",
      },
      { timeout: 15000 }
    );

    res.json({
      success: true,
      translatedText: response.data.translatedText,
    });
  } catch (error) {
    console.error("❌ Translate error:", error.response?.data || error.message);

    res.status(500).json({
      success: false,
      translatedText: null, // 👈 IMPORTANT
      message: "Translation failed",
    });
  }
};
