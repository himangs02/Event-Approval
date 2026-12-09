import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Geeta University — Event Approval Proforma Portal",
  description:
    "Online Event Approval Proforma & Multi-Stage Workflow (Convener, HOS, IIC, IQAC, PVC, VC)",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FBFBFA] text-[#2F3437]">
        {children}
      </body>
    </html>
  );
}
