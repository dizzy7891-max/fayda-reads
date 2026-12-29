import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import CorpusReview, { type Corpus } from "@/components/CorpusReview";

// The source corpus is deliberately not in public/ or exposed to a production route.
export default function ReviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const source = join(process.cwd(), "imports/corpus-diwan.json");
  if (!existsSync(source)) notFound();
  const corpus = JSON.parse(readFileSync(source, "utf8")) as Corpus;
  return <CorpusReview corpus={corpus} />;
}
