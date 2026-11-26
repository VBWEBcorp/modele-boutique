import { cache } from "react";
import { connectDB } from "./db";
import Marketing from "@/models/Marketing";

export interface BannerData {
  text: string;
  backgroundColor: string;
  textColor: string;
  linkUrl: string;
  speed: number;
}

export interface PopupData {
  image: string;
  title: string;
  description: string;
  buttonText: string;
  buttonUrl: string;
  delay: number;
}

/**
 * Bandeau et pop-up réglés dans Admin > Marketing, lus côté serveur : le
 * bandeau est dans le HTML dès le premier affichage (aucun décalage de mise en
 * page), et la pop-up reçoit ses données sans requête supplémentaire.
 */
export const getMarketing = cache(async (): Promise<{ banner: BannerData | null; popup: PopupData | null }> => {
  try {
    await connectDB();
    const m = await Marketing.findOne().lean();
    const banner = m?.banner?.isActive && m.banner.text ? m.banner : null;
    const popup = m?.popup?.isActive && m.popup.title ? m.popup : null;
    return {
      banner: banner && {
        text: banner.text,
        backgroundColor: banner.backgroundColor || "#111827",
        textColor: banner.textColor || "#ffffff",
        linkUrl: banner.linkUrl || "",
        speed: banner.speed || 30,
      },
      popup: popup && {
        image: popup.image || "",
        title: popup.title,
        description: popup.description || "",
        buttonText: popup.buttonText || "En profiter",
        buttonUrl: popup.buttonUrl || "/boutique",
        delay: popup.delay ?? 5,
      },
    };
  } catch (err) {
    console.error("[marketing] lecture impossible :", err);
    return { banner: null, popup: null };
  }
});
