// src/components/NewsletterBox.jsx

export default function NewsletterBox() {
  return (
    <div className="bg-indigo-600 text-white p-6 rounded-xl shadow-lg">
      <h2 className="text-xl font-bold">Subscribe to our Newsletter</h2>
      <p className="mt-1 text-sm text-indigo-100">
        Get the latest news directly in your inbox.
      </p>

      <form className="mt-4 space-y-3">
        <input
          type="email"
          placeholder="Your email"
          className="w-full px-3 py-2 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-white"
        />

        <button
          type="submit"
          className="w-full py-2 bg-white text-indigo-700 font-semibold rounded-lg hover:bg-indigo-100 transition"
        >
          Subscribe
        </button>
      </form>
    </div>
  );
}
