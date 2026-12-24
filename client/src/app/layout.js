import Link from "next/link";
import "./globals.css";

export const metadata = { title: "Signage Jobs", description: "Job orders for name boards and banners" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header>
          <Link href="/" className="brand">Signage Jobs</Link>
          <nav>
            <Link href="/">Jobs</Link>
            <Link href="/jobs/neworder">New job</Link>
            <Link href="/masters">Masters</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
