import "./globals.css";

export const metadata = {
  title: "RAG Document Parser",
  description: "Upload PDFs, ask questions, get grounded answers with citations",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
