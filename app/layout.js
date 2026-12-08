import "./globals.css";

export const metadata = { title: "学霸星球" };

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
