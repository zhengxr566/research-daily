import "../globals.css";

export const metadata = { title: "Research Daily — Multilingual Research Digest" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
