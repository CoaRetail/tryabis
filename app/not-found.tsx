import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ fontFamily: "system-ui", padding: "4rem 1.5rem", color: "#f5f2ea", background: "#090908", minHeight: "100vh" }}>
      <p>404</p>
      <h1>Page not found</h1>
      <p>
        <Link href="/ja">日本語</Link>
        {" · "}
        <Link href="/en">English</Link>
      </p>
    </main>
  );
}
