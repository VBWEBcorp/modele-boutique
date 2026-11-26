import type { Metadata } from "next";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";
import TrackForm from "./TrackForm";

export const metadata: Metadata = pageMetadata({
  title: "Suivre ma commande",
  description: "Suivez votre commande en direct avec votre numéro de commande et votre adresse e-mail, sans créer de compte.",
  path: routes.track(),
});

export default function TrackPage() {
  return <TrackForm />;
}
