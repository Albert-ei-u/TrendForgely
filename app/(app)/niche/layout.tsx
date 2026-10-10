import type { Metadata } from "next";

export const metadata: Metadata = { title: "Niche Intel" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
