import type { Metadata } from "next";
import DemoWorkspace from "./demo-workspace";

export const metadata: Metadata = {
  title: "Démonstration UNIVORA BUSINESS",
  description: "Démonstration interactive avec données fictives pour une petite alimentation.",
};

export default function UnivoraBusinessDemoPage() {
  return <DemoWorkspace />;
}
