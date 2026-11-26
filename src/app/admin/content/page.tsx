"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Home,
  FileText,
  Layout,
  Save,
  Check,
  ImageIcon,
  Type,
  Search,
  ShoppingBag,
  ShoppingCart,
  CreditCard,
  LogIn,
  UserPlus,
  User,
  PackageSearch,
  Newspaper,
  Mail,
  AlertTriangle,
  Scale,
  RotateCcw,
  Lock,
  PanelTop,
  Info,
} from "lucide-react";
import toast from "@/lib/toast";

interface ContentRecord {
  key: string;
  type: "text" | "html" | "image" | "banner";
  title: string;
  value: string;
}

type BlockType = "text" | "html" | "image";

interface Block {
  key: string;
  title: string;
  type: BlockType;
  description: string;
  placeholder: string;
  rows?: number;
}

type Category = "page" | "component" | "legal";

interface PageDef {
  id: string;
  name: string;
  route: string;
  icon: React.ElementType;
  description: string;
  category: Category;
  blocks: Block[];
}

const PAGES: PageDef[] = [
  // Règle : chaque bloc listé ici est LU par le site (clé identique dans le
  // code). Un bloc que rien n'affiche ne doit pas apparaître : la commerçante
  // le modifierait sans que rien ne change. Le texte gris est celui affiché
  // tant que le champ est vide.

  // ==================== PAGES ====================
  {
    id: "homepage",
    name: "Accueil",
    route: "/",
    icon: Home,
    category: "page",
    description: "Accroche, sections produits, avantages",
    blocks: [
      { key: "homepage_hero_badge", title: "Pastille au-dessus du titre", type: "text", description: "Petit texte dans la pastille noire", placeholder: "Nouvelle collection disponible" },
      { key: "homepage_hero_title_1", title: "Titre, ligne 1", type: "text", description: "C'est le H1 de la page : mettez-y ce que vous vendez", placeholder: "Des produits" },
      { key: "homepage_hero_title_2", title: "Titre, ligne 2 (en dégradé)", type: "text", description: "", placeholder: "choisis avec soin" },
      { key: "homepage_hero_subtitle", title: "Sous-titre", type: "text", description: "Par défaut : la description de la boutique (Réglages)", placeholder: "Une sélection de produits de qualité, expédiés rapidement.", rows: 2 },
      { key: "homepage_hero_cta_primary", title: "Bouton principal", type: "text", description: "Mène à la boutique", placeholder: "Découvrir la boutique" },
      { key: "homepage_hero_cta_secondary", title: "Lien secondaire", type: "text", description: "Mène à la première catégorie (par défaut : son nom)", placeholder: "Nom de la première catégorie" },
      { key: "homepage_featured_eyebrow", title: "Coups de cœur : surtitre", type: "text", description: "", placeholder: "Sélection" },
      { key: "homepage_featured_title", title: "Coups de cœur : titre", type: "text", description: "Produits cochés « en avant » dans la fiche produit", placeholder: "Nos coups de cœur" },
      { key: "homepage_latest_eyebrow", title: "Nouveautés : surtitre", type: "text", description: "", placeholder: "Fraîchement arrivés" },
      { key: "homepage_latest_title", title: "Nouveautés : titre", type: "text", description: "", placeholder: "Nouveautés" },
      { key: "homepage_trust_eyebrow", title: "Avantages : surtitre", type: "text", description: "", placeholder: "Pourquoi nous ?" },
      { key: "homepage_trust_title", title: "Avantages : titre", type: "text", description: "", placeholder: "L'expérience qui fait la différence" },
      { key: "homepage_trust_1_title", title: "Avantage 1 : titre", type: "text", description: "Par défaut : la livraison offerte (Réglages)", placeholder: "Livraison offerte dès 50,00 €" },
      { key: "homepage_trust_1_desc", title: "Avantage 1 : texte", type: "text", description: "", placeholder: "Expédiée sous 1 jour ouvré, livrée en 2 à 4 jours." },
      { key: "homepage_trust_2_title", title: "Avantage 2 : titre", type: "text", description: "", placeholder: "Paiement sécurisé" },
      { key: "homepage_trust_2_desc", title: "Avantage 2 : texte", type: "text", description: "", placeholder: "Carte bancaire, Apple Pay et Google Pay, chiffrés par Stripe." },
      { key: "homepage_trust_3_title", title: "Avantage 3 : titre", type: "text", description: "Par défaut : le délai de retour (Réglages)", placeholder: "Retours sous 14 jours" },
      { key: "homepage_trust_3_desc", title: "Avantage 3 : texte", type: "text", description: "", placeholder: "Vous changez d'avis ? Renvoyez simplement l'article." },
      { key: "homepage_trust_4_title", title: "Avantage 4 : titre", type: "text", description: "", placeholder: "Une vraie équipe" },
      { key: "homepage_trust_4_desc", title: "Avantage 4 : texte", type: "text", description: "", placeholder: "Une question ? Nous répondons nous-mêmes, sous 24 h ouvrées." },
      { key: "homepage_marquee_text", title: "Bandeau défilant", type: "text", description: "Éléments séparés par |", placeholder: "Livraison rapide|Paiement sécurisé|Retours simples|Service client réactif|Produits sélectionnés" },
    ],
  },
  {
    id: "catalogue",
    name: "Boutique",
    route: "/boutique",
    icon: ShoppingBag,
    category: "page",
    description: "Page de tous les produits",
    blocks: [
      { key: "products_title", title: "Titre (H1)", type: "text", description: "", placeholder: "Boutique" },
      { key: "products_subtitle", title: "Texte d'introduction", type: "html", description: "Affiché sous le titre. Quelques phrases sur ce que vous vendez aident le référencement.", placeholder: "Toute la sélection, expédiée rapidement.", rows: 4 },
    ],
  },
  {
    id: "blog",
    name: "Blog",
    route: "/blog",
    icon: Newspaper,
    category: "page",
    description: "Liste des articles",
    blocks: [
      { key: "blog_title", title: "Titre (H1)", type: "text", description: "", placeholder: "Blog" },
      { key: "blog_subtitle", title: "Texte d'introduction", type: "text", description: "", placeholder: "Guides, conseils et nouveautés.", rows: 2 },
    ],
  },
  {
    id: "about",
    name: "À propos",
    route: "/a-propos",
    icon: Info,
    category: "page",
    description: "Votre histoire",
    blocks: [
      { key: "page_about_title", title: "Titre (H1)", type: "text", description: "", placeholder: "À propos de la boutique" },
      { key: "page_about_subtitle", title: "Sous-titre", type: "text", description: "", placeholder: "Une phrase qui résume votre démarche", rows: 2 },
      { key: "page_about_image", title: "Photo", type: "image", description: "Format paysage (16:9)", placeholder: "" },
      { key: "page_about", title: "Texte", type: "html", description: "", placeholder: "Racontez votre histoire, votre façon de choisir les produits...", rows: 12 },
    ],
  },
  {
    id: "contact",
    name: "Contact",
    route: "/contact",
    icon: Mail,
    category: "page",
    description: "Formulaire de contact",
    blocks: [
      { key: "page_contact_title", title: "Titre (H1)", type: "text", description: "", placeholder: "Nous contacter" },
      { key: "page_contact_subtitle", title: "Sous-titre", type: "text", description: "", placeholder: "Une question sur un produit ou une commande ? Écrivez-nous, nous répondons sous 24 heures ouvrées.", rows: 2 },
      { key: "page_contact_hours", title: "Délai de réponse", type: "text", description: "", placeholder: "Du lundi au vendredi, réponse sous 24 heures ouvrées." },
    ],
  },
  {
    id: "404",
    name: "Page introuvable",
    route: "/404",
    icon: AlertTriangle,
    category: "page",
    description: "Page affichée pour une adresse inconnue",
    blocks: [
      { key: "page_404_title", title: "Titre", type: "text", description: "", placeholder: "Cette page n'existe pas (ou plus)" },
      { key: "page_404_subtitle", title: "Texte", type: "text", description: "", placeholder: "Le produit a peut-être été retiré, ou l'adresse contient une faute de frappe.", rows: 2 },
      { key: "page_404_cta", title: "Bouton", type: "text", description: "", placeholder: "Voir la boutique" },
    ],
  },

  // ==================== COMPOSANTS ====================
  {
    id: "footer",
    name: "Pied de page",
    route: "Composant global",
    icon: Layout,
    category: "component",
    description: "Texte de présentation et mention de copyright",
    blocks: [
      { key: "footer_about", title: "Texte de présentation", type: "text", description: "Par défaut : la description de la boutique. Les coordonnées viennent des Réglages.", placeholder: "Une sélection de produits de qualité, expédiés rapidement.", rows: 3 },
      { key: "footer_copyright", title: "Mention de copyright", type: "text", description: "", placeholder: "© 2026 Ma Boutique. Tous droits réservés." },
    ],
  },

  // ==================== LÉGAL ====================
  {
    id: "cgv",
    name: "CGV",
    route: "/cgv",
    icon: Scale,
    category: "legal",
    description: "Conditions générales de vente",
    blocks: [
      { key: "page_cgv", title: "Conditions générales de vente", type: "html", description: "Le texte proposé est généré depuis vos Réglages : complétez les mentions entre crochets.", placeholder: "", rows: 20 },
    ],
  },
  {
    id: "mentions",
    name: "Mentions légales",
    route: "/mentions-legales",
    icon: FileText,
    category: "legal",
    description: "Informations légales obligatoires",
    blocks: [
      { key: "page_mentions_legales", title: "Mentions légales", type: "html", description: "Complétez les mentions entre crochets (hébergeur, directeur de publication, médiateur).", placeholder: "", rows: 20 },
    ],
  },
  {
    id: "retour",
    name: "Retours et remboursements",
    route: "/politique-de-retour",
    icon: RotateCcw,
    category: "legal",
    description: "Conditions de retour et de remboursement",
    blocks: [
      { key: "page_politique_retour", title: "Politique de retour", type: "html", description: "", placeholder: "", rows: 15 },
    ],
  },
  {
    id: "confidentialite",
    name: "Confidentialité",
    route: "/confidentialite",
    icon: Lock,
    category: "legal",
    description: "RGPD et gestion des données",
    blocks: [
      { key: "page_politique_confidentialite", title: "Politique de confidentialité", type: "html", description: "", placeholder: "", rows: 15 },
    ],
  },
];

const FILTERS: { id: "all" | Category; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "page", label: "Pages" },
  { id: "component", label: "Composants" },
  { id: "legal", label: "Légal" },
];

export default function AdminContentPage() {
  const [contents, setContents] = useState<Record<string, string>>({});
  const [modified, setModified] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [savingAll, setSavingAll] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | Category>("all");
  const [selectedId, setSelectedId] = useState<string>("homepage");

  useEffect(() => {
    Promise.all([
      fetch("/api/content").then((r) => r.json()),
      fetch("/api/content?defaults=legal").then((r) => (r.ok ? r.json() : {})),
    ]).then(([data, defaults]: [ContentRecord[], Record<string, string>]) => {
      const map: Record<string, string> = { ...defaults };
      if (Array.isArray(data)) data.forEach((c) => c.value && (map[c.key] = c.value));
      setContents(map);
      setLoading(false);
    });
  }, []);

  const filteredPages = useMemo(() => {
    const q = search.toLowerCase().trim();
    return PAGES.filter((p) => {
      if (filter !== "all" && p.category !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.route.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [search, filter]);

  const selected = PAGES.find((p) => p.id === selectedId) || PAGES[0];
  const selectedModifiedCount = selected.blocks.filter((b) => modified[b.key]).length;

  function updateContent(key: string, value: string) {
    setContents((prev) => ({ ...prev, [key]: value }));
    setModified((prev) => ({ ...prev, [key]: true }));
  }

  async function saveBlock(block: Block) {
    setSaving((prev) => ({ ...prev, [block.key]: true }));
    const res = await fetch("/api/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: block.key,
        type: block.type === "image" ? "image" : block.type === "html" ? "html" : "text",
        title: block.title,
        value: contents[block.key] || "",
      }),
    });
    if (res.ok) {
      toast.success("Sauvegarde");
      setModified((prev) => ({ ...prev, [block.key]: false }));
    } else {
      toast.error("Erreur de sauvegarde");
    }
    setSaving((prev) => ({ ...prev, [block.key]: false }));
  }

  async function saveAllInPage(page: PageDef) {
    setSavingAll(true);
    for (const block of page.blocks) {
      if (modified[block.key]) {
        // eslint-disable-next-line no-await-in-loop
        await saveBlock(block);
      }
    }
    setSavingAll(false);
  }

  async function handleImageUpload(key: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(key);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        updateContent(key, data.url);
        toast.success("Image envoyée");
      } else {
        const data = await res.json();
        toast.error(data.error || "Erreur upload");
      }
    } catch {
      toast.error("Erreur upload");
    }
    setUploading(null);
    e.target.value = "";
  }

  if (loading) {
    return (
      <div>
        <h1 className="text-xl font-semibold text-gray-900 mb-6">Contenu du site</h1>
        <div className="bg-white rounded-2xl border border-gray-100 h-96 animate-pulse" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Contenu du site</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          Modifiez les textes et images de toutes les pages de votre boutique
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4 lg:gap-6">
        {/* ============== SIDEBAR ============== */}
        <aside className="space-y-3">
          {/* Search */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une page..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-[13px] focus:ring-2 focus:ring-gray-900/10 focus:border-gray-300 outline-none transition-all placeholder:text-gray-300"
            />
          </div>

          {/* Filters */}
          <div className="flex gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`flex-1 min-w-fit px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all whitespace-nowrap ${
                  filter === f.id
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Pages list */}
          <div className="bg-white border border-gray-100 rounded-2xl p-2 space-y-0.5 max-h-72 lg:max-h-[70vh] overflow-y-auto">
            {filteredPages.length === 0 && (
              <p className="text-[12px] text-gray-400 text-center py-6">Aucune page trouvee</p>
            )}
            {filteredPages.map((page) => {
              const isSelected = page.id === selectedId;
              const pageModified = page.blocks.some((b) => modified[b.key]);
              return (
                <button
                  key={page.id}
                  onClick={() => {
                    setSelectedId(page.id);
                    // On mobile, scroll editor into view
                    if (typeof window !== "undefined" && window.innerWidth < 1024) {
                      requestAnimationFrame(() => {
                        document
                          .getElementById("admin-content-editor")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" });
                      });
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    isSelected
                      ? "bg-gray-900 text-white"
                      : "hover:bg-gray-50 text-gray-700"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected ? "bg-white/10" : "bg-gray-100"
                    }`}
                  >
                    <page.icon size={14} className={isSelected ? "text-white" : "text-gray-500"} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-medium truncate">{page.name}</p>
                      {pageModified && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                      )}
                    </div>
                    <p className={`text-[11px] truncate ${isSelected ? "text-gray-400" : "text-gray-400"}`}>
                      {page.route}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ============== EDITOR ============== */}
        <main id="admin-content-editor">
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-100 flex items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                  <selected.icon size={18} className="text-gray-500" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-gray-900 truncate">{selected.name}</h2>
                  <p className="text-[12px] text-gray-400 truncate">{selected.description}</p>
                </div>
              </div>
              {selectedModifiedCount > 0 && (
                <button
                  onClick={() => saveAllInPage(selected)}
                  disabled={savingAll}
                  className="inline-flex items-center gap-2 bg-gray-900 text-white text-[12px] px-3 sm:px-4 py-2 rounded-xl font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 shrink-0"
                >
                  <Save size={12} />
                  <span className="hidden sm:inline">{savingAll ? "Sauvegarde..." : `Sauvegarder (${selectedModifiedCount})`}</span>
                  <span className="sm:hidden">{savingAll ? "..." : `(${selectedModifiedCount})`}</span>
                </button>
              )}
            </div>

            {/* Blocks */}
            <div className="px-4 sm:px-6 py-5 space-y-6">
              {selected.blocks.map((block) => (
                <div key={block.key}>
                  <div className="flex items-start justify-between mb-2 gap-3">
                    <div className="min-w-0">
                      <label className="flex items-center gap-1.5 text-[13px] font-medium text-gray-700">
                        {block.type === "image" ? (
                          <ImageIcon size={13} className="text-gray-400" />
                        ) : (
                          <Type size={13} className="text-gray-400" />
                        )}
                        {block.title}
                      </label>
                      {block.description && (
                        <p className="text-[11px] text-gray-400 mt-0.5">{block.description}</p>
                      )}
                    </div>
                    {modified[block.key] && (
                      <button
                        onClick={() => saveBlock(block)}
                        disabled={saving[block.key]}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white text-[12px] font-medium rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 shrink-0"
                      >
                        {saving[block.key] ? (
                          <>
                            <Check size={12} /> Sauvegarde...
                          </>
                        ) : (
                          <>
                            <Save size={12} /> Sauvegarder
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {block.type === "image" ? (
                    <div className="mt-2">
                      {contents[block.key] && (
                        <div className="mb-3 relative inline-block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={contents[block.key]}
                            alt={block.title}
                            className="max-h-40 rounded-xl border border-gray-100 object-cover"
                          />
                        </div>
                      )}
                      <label className="flex items-center justify-center w-full h-24 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-gray-300 hover:bg-gray-50 transition">
                        <div className="text-center">
                          {uploading === block.key ? (
                            <p className="text-[12px] text-gray-400">Upload...</p>
                          ) : (
                            <>
                              <ImageIcon size={20} className="mx-auto text-gray-300 mb-1" />
                              <p className="text-[12px] text-gray-400">Cliquer pour choisir une image</p>
                            </>
                          )}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(block.key, e)}
                          disabled={uploading === block.key}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : block.type === "html" ? (
                    <textarea
                      value={contents[block.key] || ""}
                      onChange={(e) => updateContent(block.key, e.target.value)}
                      rows={block.rows || 6}
                      placeholder={block.placeholder}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-gray-900/10 focus:border-gray-300 focus:bg-white outline-none transition-all placeholder:text-gray-300 font-mono"
                    />
                  ) : (
                    <input
                      type="text"
                      value={contents[block.key] || ""}
                      onChange={(e) => updateContent(block.key, e.target.value)}
                      placeholder={block.placeholder}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-gray-900/10 focus:border-gray-300 focus:bg-white outline-none transition-all placeholder:text-gray-300"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
