import type { Metadata } from "next";
import { NineView } from "@/components/NineView";

export const metadata: Metadata = {
  title: "Nine songs from a life",
  description: "Someone chose nine songs for the stages of their life. Look through them, then make yours.",
  robots: { index: false },
};

export default function NinePage() {
  return <NineView />;
}
