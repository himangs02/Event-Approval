import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Geeta University — Event Approval Proforma Portal",
  description:
    "Online Event Approval Proforma & Multi-Stage Workflow (Convener, HOS, IIC, IQAC, PVC, VC)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans bg-slate-100 text-slate-900">
        {children}
      </body>
    </html>
  );
}
