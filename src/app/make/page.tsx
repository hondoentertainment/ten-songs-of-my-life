import type { Metadata } from "next";
import { NineMaker } from "@/components/NineMaker";

export const metadata: Metadata = {
  title: "Make your own nine",
  description: "Choose nine songs for nine stages of your life, say why, and share the board. No account.",
};

export default function MakePage() {
  return <NineMaker />;
}
