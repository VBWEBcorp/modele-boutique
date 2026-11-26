import { describe, expect, it } from "vitest";
import { normalizeHeading, prepareArticleHtml } from "@/lib/article-html";

describe("prepareArticleHtml", () => {
  it("donne un id stable et unique à chaque titre", () => {
    const { html, toc } = prepareArticleHtml("<h2>Les bases</h2><p>x</p><h2>Les bases</h2><h3>Détail</h3>");
    expect(html).toContain('<h2 id="les-bases">');
    expect(html).toContain('<h2 id="les-bases-2">');
    expect(html).toContain('<h3 id="detail">');
    expect(toc.map((t) => t.id)).toEqual(["les-bases", "les-bases-2", "detail"]);
  });

  it("garde l'id déjà présent", () => {
    const { html } = prepareArticleHtml('<h2 id="custom">Titre</h2>');
    expect(html).toBe('<h2 id="custom">Titre</h2>');
  });

  it("relie le sommaire écrit aux titres numérotés", () => {
    const src =
      "<h2>Sommaire</h2><ol><li>Le renforcement</li><li>Ce qui change vite : l'énergie et le sommeil</li></ol>" +
      "<h2>1. Le renforcement</h2><h2>2. Ce qui change vite</h2>";
    const { html, hasInlineToc } = prepareArticleHtml(src);
    expect(hasInlineToc).toBe(true);
    expect(html).toContain('<a href="#le-renforcement">Le renforcement</a>');
    expect(html).toContain(`<a href="#ce-qui-change-vite">Ce qui change vite : l'énergie et le sommeil</a>`);
  });

  it("ne lie jamais une entrée incertaine", () => {
    const src = "<h2>Sommaire</h2><ul><li>Une section qui n'existe pas</li></ul><h2>Autre chose</h2>";
    const { html } = prepareArticleHtml(src);
    expect(html).toContain("<li>Une section qui n'existe pas</li>");
    expect(html).not.toContain('href="#');
  });

  it("corrige une ancre de sommaire qui ne mène nulle part", () => {
    const src = '<h2>Sommaire</h2><ul><li><a href="#mauvaise">Le prix</a></li></ul><h2>Le prix</h2>';
    expect(prepareArticleHtml(src).html).toContain('<a href="#le-prix">Le prix</a>');
  });

  it("enveloppe les tableaux une seule fois", () => {
    const once = prepareArticleHtml("<table><tr><td>a</td></tr></table>").html;
    expect(once).toBe('<div class="table-wrap"><table><tr><td>a</td></tr></table></div>');
    expect(prepareArticleHtml(once).html).toBe(once);
  });
});

describe("normalizeHeading", () => {
  it.each([
    ["1. Le renforcement", "le renforcement"],
    ["<strong>II) Été</strong>", "ete"],
    ["Pourquoi ?", "pourquoi"],
  ])("%s", (input, expected) => expect(normalizeHeading(input)).toBe(expected));
});
