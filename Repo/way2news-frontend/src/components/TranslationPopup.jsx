import { useState } from "react";
import API from "../api/axios";
import { languages } from "../utils/languages";

/**
 * TranslationPopup Component
 * --------------------------
 * Props:
 * - title: original article title
 * - content: original article content
 * - onApply: callback after successful translation
 * - onClose: close popup
 */
export default function TranslationPopup({
  title,
  content,
  onApply,
  onClose,
}) {
  // selected target language
  const [targetLang, setTargetLang] = useState("");

  // loading state for button
  const [loading, setLoading] = useState(false);

  // error message to show in UI
  const [error, setError] = useState("");

  /**
   * Handle translation request
   */
  const handleTranslate = async () => {
    // validation: language not selected
    if (!targetLang) {
      setError("Please select a language");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // Call backend translate API
      const res = await API.post("/translate", {
        text: `${title}\n\n${content}`, // combine title + content
        targetLang,
      });

      // If API responds but translation not supported
      if (!res.data || !res.data.translatedText) {
        throw new Error("Translation not supported for this language");
      }

      // Split translated text back into title + content
      const parts = res.data.translatedText.split("\n\n");
      const translatedTitle = parts.shift(); // first part = title
      const translatedContent = parts.join("\n\n");

      // Send translated data back to parent
      onApply({
        title: translatedTitle,
        content: translatedContent,
        lang: targetLang,
      });
    } catch (err) {
      console.error("Translation error:", err);

      // Show user-friendly error
      setError(
        err.response?.data?.message ||
          "Translation failed for selected language"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center">
      <div className="bg-white rounded-xl p-6 w-full max-w-md">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-lg">🌐 Translate Article</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-black">
            ✕
          </button>
        </div>

        {/* Language dropdown */}
        <select
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value)}
          className="w-full border rounded px-3 py-2 mb-2"
        >
          <option value="">Select Language</option>
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>

        {/* Error message */}
        {error && (
          <p className="text-red-500 text-sm text-center mb-3">{error}</p>
        )}

        {/* Translate button */}
        <button
          onClick={handleTranslate}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-2 rounded"
        >
          {loading ? "Translating…" : "Translate"}
        </button>
      </div>
    </div>
  );
}
