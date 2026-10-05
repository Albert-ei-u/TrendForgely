import type { Metadata } from "next";

export const metadata: Metadata = { title: "Trend radar" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
