import AppShell from "./AppShell";
import "./globals.css";

export const metadata = { title: "Signage Jobs", description: "Job orders for name boards and banners" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}