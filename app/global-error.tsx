"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, fontFamily: "system-ui, sans-serif" }}>
          <div style={{ maxWidth: 480, textAlign: "center" }}>
            <h1 style={{ fontSize: 32, marginBottom: 12 }}>Something went wrong</h1>
            <p style={{ color: "#666", marginBottom: 24 }}>
              The application encountered an unexpected error. Please try again.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              style={{ padding: "10px 20px", borderRadius: 8, border: "1px solid #ccc", cursor: "pointer" }}
            >
              Try again
            </button>
            {error.digest ? <p style={{ marginTop: 24, fontSize: 12, color: "#999" }}>Reference: {error.digest}</p> : null}
          </div>
        </main>
      </body>
    </html>
  );
}
