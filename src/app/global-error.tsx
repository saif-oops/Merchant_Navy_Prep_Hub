"use client"; // Error boundaries must be Client Components

/**
 * Last-resort screen when the root layout itself fails. It replaces the whole page, so it brings its own
 * <html> and <body> and uses plain inline styles (the site's CSS may not have loaded).
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#eff4f8",
          color: "#021e4e",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          textAlign: "center",
          padding: 24,
        }}
      >
        <main>
          <h1 style={{ fontSize: 32, margin: "0 0 8px" }}>Something went wrong</h1>
          <p style={{ margin: "0 0 24px", color: "#46648a" }}>Merchant Navy Prep Hub could not load. Please try again.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              border: 0,
              borderRadius: 999,
              padding: "12px 28px",
              background: "#0172c3",
              color: "#fff",
              fontSize: 16,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
