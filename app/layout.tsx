import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "PRS Command Center | Live Monitoring", description: "Real-time vehicle sensor telemetry, GPS monitoring, device health and isolated engineering scenario analysis." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
