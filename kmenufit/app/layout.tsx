import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "K-MenuFit — 메뉴핏 AI",
  description: "Câu quảng cáo món mới cho quán cà phê, quán ăn: giá giữ nguyên, Hàn và Việt song song.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
