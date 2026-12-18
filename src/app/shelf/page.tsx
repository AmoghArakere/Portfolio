import type { Metadata } from "next";
import MovingBorderLink from "@/components/MovingBorderLink";
import ShelfExplorer from "@/components/ShelfExplorer";

export const metadata: Metadata = {
  title: "Shelf | mandakini",
  description: "Engineering shelf — books, papers, and posts worth your time.",
};

export default function ShelfPage() {
  return (
    <div className="space-y-10 pt-2">
      <ShelfExplorer />
      <div className="flex justify-center pt-2">
        <MovingBorderLink href="/more" eventName="cta_click" eventProps={{ cta: "more" }}>
          more about me ( non-tech )
        </MovingBorderLink>
      </div>
    </div>
  );
}
