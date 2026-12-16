import type { Metadata } from "next";
import FoldLab from "./FoldLab";

export const metadata: Metadata = {
  title: "Fold lab",
  robots: { index: false },
};

export default function Page() {
  return <FoldLab />;
}
