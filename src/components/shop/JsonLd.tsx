import { safeJson } from "@/lib/utils";

/** Bloc JSON-LD rendu côté serveur (visible dans le HTML servi à Google). */
export default function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(data) }} />;
}
