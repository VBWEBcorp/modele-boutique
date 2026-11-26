/**
 * Textes juridiques par défaut (CGV, mentions légales, retours,
 * confidentialité), conformes au droit français : Code de la consommation,
 * LCEN, RGPD. Les valeurs entre crochets sont à compléter ; tout texte saisi
 * dans Admin > Contenu remplace la version générée.
 *
 * Mis à jour en octobre 2026 : paiement Stripe uniquement, et retrait de la
 * plateforme européenne de règlement en ligne des litiges, fermée le
 * 20 juillet 2025.
 */
import type { ShopSettings } from "./settings";
import type { LegalSlug } from "./routes";

export interface SettingsLite {
  shopName?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  legal?: {
    legalForm?: string;
    capital?: string;
    siret?: string;
    tva?: string;
    rcs?: string;
  };
  tax?: { rate?: number };
}

function v(value: string | undefined, fallback: string): string {
  return value && value.trim() ? value : fallback;
}

function defaultCGV(s: SettingsLite): string {
  const name = v(s.shopName, "[Nom de la boutique]");
  const email = v(s.contactEmail, "[contact@example.com]");
  const phone = v(s.contactPhone, "[Numéro de téléphone]");
  const addr = v(s.address, "[Adresse postale]");
  const form = v(s.legal?.legalForm, "[Forme juridique]");
  const cap = v(s.legal?.capital, "[Capital social]");
  const siret = v(s.legal?.siret, "[Numéro SIRET]");
  const tva = v(s.legal?.tva, "[N° TVA intracommunautaire]");
  const rcs = v(s.legal?.rcs, "[RCS Ville n° ...]");

  return `
<p><em>En vigueur au [date de mise en ligne]</em></p>

<h2>Article 1 : Champ d'application</h2>
<p>Les présentes Conditions Générales de Vente (ci-après « CGV ») régissent, sans restriction ni réserve, l'ensemble des ventes conclues entre <strong>${name}</strong> (ci-après le « Vendeur ») et tout acheteur consommateur non professionnel (ci-après le « Client ») souhaitant acquérir les produits proposés à la vente sur le site <strong>${name}</strong> (ci-après le « Site »).</p>
<p>Toute commande passée sur le Site implique l'acceptation pleine et entière des présentes CGV par le Client. Le Vendeur se réserve la faculté de modifier les CGV à tout moment ; les CGV applicables sont celles en vigueur à la date de la commande.</p>

<h2>Article 2 : Identification du vendeur</h2>
<ul>
  <li><strong>Dénomination :</strong> ${name}</li>
  <li><strong>Forme juridique :</strong> ${form}${cap !== "[Capital social]" ? ` au capital de ${cap}` : ""}</li>
  <li><strong>Siège social :</strong> ${addr}</li>
  <li><strong>SIRET :</strong> ${siret}</li>
  <li><strong>RCS :</strong> ${rcs}</li>
  <li><strong>N° TVA intracommunautaire :</strong> ${tva}</li>
  <li><strong>Email :</strong> ${email}</li>
  <li><strong>Téléphone :</strong> ${phone}</li>
</ul>

<h2>Article 3 : Produits</h2>
<p>Les produits proposés à la vente sont ceux figurant sur le Site au jour de sa consultation par le Client, dans la limite des stocks disponibles. Les caractéristiques essentielles de chaque produit sont décrites sur sa fiche produit (composition, dimensions, conditions d'utilisation, garanties commerciales le cas échéant).</p>
<p>Les photographies illustrant les produits ont une valeur indicative et n'entrent pas dans le champ contractuel. La responsabilité du Vendeur ne saurait être engagée en cas d'erreur ou de différence mineure entre la photographie et le produit livré.</p>

<h2>Article 4 : Prix</h2>
<p>Les prix sont indiqués en euros, toutes taxes comprises (TTC), hors frais de livraison. Le Vendeur se réserve le droit de modifier ses prix à tout moment ; les produits seront facturés sur la base des tarifs en vigueur au moment de la validation de la commande.</p>
<p>Les frais de livraison sont indiqués au Client avant la validation de sa commande. Le montant total à payer (produits + frais de livraison + éventuelle TVA si applicable) est rappelé au Client sur la page récapitulative avant validation.</p>

<h2>Article 5 : Commande</h2>
<p>Le Client passe commande directement sur le Site selon les étapes suivantes : sélection des produits, ajout au panier, identification ou création de compte, choix du mode de livraison, choix du mode de paiement, validation et paiement.</p>
<p>La validation de la commande vaut acceptation pleine et entière des présentes CGV et formation du contrat de vente. Le Vendeur adressera au Client un email de confirmation reprenant les éléments essentiels de la commande.</p>
<p>Le Vendeur se réserve le droit d'annuler ou de refuser toute commande d'un Client avec lequel un litige relatif au paiement d'une commande antérieure serait en cours, ou en cas d'indisponibilité du produit.</p>

<h2>Article 6 : Paiement</h2>
<p>Le paiement est exigible immédiatement à la commande. Les moyens de paiement acceptés sont : carte bancaire, Apple Pay et Google Pay, via la plateforme sécurisée Stripe. Les transactions sont sécurisées par chiffrement SSL/TLS.</p>
<p>${name} ne conserve aucune donnée bancaire ; celles-ci sont traitées directement par les prestataires de paiement.</p>
<p>En cas de défaut de paiement, le Vendeur se réserve le droit de suspendre ou d'annuler la commande.</p>

<h2>Article 7 : Livraison</h2>
<p>Les produits sont livrés à l'adresse indiquée par le Client lors de sa commande, dans les zones géographiques desservies par les transporteurs partenaires.</p>
<p>Le délai de livraison indicatif est précisé sur la fiche produit ou lors du processus de commande. Conformément à l'article L.216-1 du Code de la consommation, en l'absence de date convenue, le Vendeur s'engage à livrer le produit dans un délai maximal de <strong>30 jours</strong> à compter de la conclusion du contrat.</p>
<p>En cas de retard de livraison de plus de 7 jours par rapport à la date convenue, le Client peut, après mise en demeure restée infructueuse, résoudre le contrat. Les sommes versées lui seront alors remboursées dans les 14 jours suivant la résolution.</p>

<h2>Article 8 : Droit de rétractation</h2>
<p>Conformément aux articles L.221-18 et suivants du Code de la consommation, le Client dispose d'un délai de <strong>14 jours</strong> à compter de la réception du produit pour exercer son droit de rétractation, sans avoir à motiver sa décision ni à supporter d'autre coût que les frais de retour.</p>
<p>Pour exercer son droit de rétractation, le Client peut :</p>
<ul>
  <li>utiliser le formulaire type figurant en annexe des présentes ;</li>
  <li>adresser toute autre déclaration dénuée d'ambiguïté exprimant sa volonté de se rétracter, à l'adresse <strong>${email}</strong> ou par courrier postal à l'adresse du siège social ;</li>
  <li><strong>(à compter du 19 juin 2026)</strong> utiliser le mécanisme de rétractation en ligne mis à disposition sur le Site, conformément à l'ordonnance n° 2026-2 du 5 janvier 2026.</li>
</ul>
<p>Le Client est tenu de renvoyer ou de restituer les produits dans un délai de 14 jours suivant la communication de sa décision de rétractation. Les frais directs de retour sont à la charge du Client.</p>
<p>Le Vendeur remboursera au Client la totalité des sommes versées, y compris les frais de livraison standard, dans un délai de 14 jours à compter de la réception de la décision de rétractation, par le même moyen de paiement que celui utilisé pour la transaction initiale, sauf accord exprès du Client. Le Vendeur peut différer le remboursement jusqu'à la récupération des biens ou la preuve de leur expédition par le Client.</p>
<p><strong>Exclusions (article L.221-28 du Code de la consommation) :</strong> le droit de rétractation ne s'applique pas aux biens confectionnés selon les spécifications du Client, aux biens nettement personnalisés, aux biens susceptibles de se détériorer ou de se périmer rapidement, aux biens scellés descellés après livraison ne pouvant être renvoyés pour des raisons d'hygiène ou de protection de la santé, aux biens audiovisuels et logiciels descellés, ni aux contenus numériques fournis sur support immatériel dont l'exécution a commencé avec l'accord exprès du Client.</p>

<h2>Article 9 : Garanties légales</h2>
<p>Tous les produits fournis par le Vendeur bénéficient :</p>
<ul>
  <li>de la <strong>garantie légale de conformité</strong> (articles L.217-3 et suivants du Code de la consommation) : durée de 2 ans à compter de la délivrance du bien, permettant au Client d'obtenir la réparation ou le remplacement du bien non conforme, sans frais ;</li>
  <li>de la <strong>garantie des vices cachés</strong> (articles 1641 et suivants du Code civil) : permettant au Client d'obtenir le remboursement total ou partiel du prix en cas de défaut caché rendant le produit impropre à l'usage auquel il est destiné, dans un délai de 2 ans à compter de la découverte du vice.</li>
</ul>
<p>Le Client est dispensé d'apporter la preuve de l'existence du défaut de conformité du bien durant les 24 mois suivant la délivrance, conformément à l'article L.217-7 du Code de la consommation.</p>

<h2>Article 10 : Responsabilité</h2>
<p>Le Vendeur est responsable de plein droit, à l'égard du Client, de la bonne exécution des obligations résultant du contrat, conformément à l'article L.221-15 du Code de la consommation. La responsabilité du Vendeur ne saurait toutefois être engagée en cas de force majeure ou de fait du Client, ou d'inexécution imputable à un tiers.</p>

<h2>Article 11 : Données personnelles</h2>
<p>Les données personnelles collectées dans le cadre de la commande sont traitées conformément à la Politique de confidentialité accessible sur le Site, dans le respect du Règlement (UE) 2016/679 (RGPD) et de la loi Informatique et Libertés modifiée.</p>

<h2>Article 12 : Propriété intellectuelle</h2>
<p>Tous les éléments du Site (textes, images, photos, logos, marques, vidéos, structure) sont la propriété exclusive du Vendeur ou de ses partenaires et sont protégés par le droit de la propriété intellectuelle. Toute reproduction, représentation ou exploitation, totale ou partielle, sans autorisation écrite préalable est interdite.</p>

<h2>Article 13 : Force majeure</h2>
<p>L'exécution des obligations du Vendeur sera suspendue en cas de survenance d'un cas fortuit ou de force majeure tel que défini à l'article 1218 du Code civil.</p>

<h2>Article 14 : Médiation de la consommation</h2>
<p>Conformément à l'article L.612-1 du Code de la consommation, le Client a la possibilité, en cas de litige avec le Vendeur, de recourir gratuitement au service de médiation de la consommation suivant : <strong>[Nom du médiateur]</strong>, site internet : <strong>[URL du médiateur]</strong>. Le Client doit avoir préalablement tenté de résoudre le litige directement auprès du Vendeur par une réclamation écrite.</p>
<p>En outre, conformément au règlement (UE) n° 524/2013, la Commission européenne met à disposition une plateforme de Règlement en Ligne des Litiges accessible à l'adresse : <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer">https://ec.europa.eu/consumers/odr</a>.</p>

<h2>Article 15 : Droit applicable et juridiction</h2>
<p>Les présentes CGV sont régies par le droit français. En cas de litige et à défaut de résolution amiable, les tribunaux français seront seuls compétents, conformément aux règles de compétence territoriale applicables aux consommateurs.</p>

<h2>Annexe : Formulaire type de rétractation</h2>
<p><em>(À compléter et à renvoyer uniquement si le Client souhaite se rétracter)</em></p>
<p>À l'attention de <strong>${name}</strong>, ${addr}, ${email} :</p>
<p>Je / Nous (*) vous notifie / notifions (*) par la présente ma / notre (*) rétractation du contrat portant sur la vente du bien ci-dessous :</p>
<ul>
  <li>Commandé le ____ / reçu le ____ ;</li>
  <li>Numéro de commande : ____ ;</li>
  <li>Nom du / des consommateur(s) : ____ ;</li>
  <li>Adresse du / des consommateur(s) : ____ ;</li>
  <li>Date : ____ ;</li>
  <li>Signature du / des consommateur(s) (uniquement en cas de notification du présent formulaire sur papier).</li>
</ul>
<p><em>(*) Rayer la mention inutile.</em></p>
`.trim();
}

function defaultMentionsLegales(s: SettingsLite): string {
  const name = v(s.shopName, "[Nom de la boutique]");
  const email = v(s.contactEmail, "[contact@example.com]");
  const phone = v(s.contactPhone, "[Numéro de téléphone]");
  const addr = v(s.address, "[Adresse postale]");
  const form = v(s.legal?.legalForm, "[Forme juridique]");
  const cap = v(s.legal?.capital, "[Capital social]");
  const siret = v(s.legal?.siret, "[Numéro SIRET]");
  const tva = v(s.legal?.tva, "[N° TVA intracommunautaire]");
  const rcs = v(s.legal?.rcs, "[RCS Ville n° ...]");

  return `
<p>Conformément aux dispositions des articles 6-III et 19 de la <strong>Loi n° 2004-575 du 21 juin 2004 pour la Confiance dans l'Économie Numérique</strong> (LCEN) et de la <strong>loi n° 2024-449 du 21 mai 2024 visant à sécuriser et à réguler l'espace numérique</strong> (SREN), il est porté à la connaissance des utilisateurs du présent site les informations suivantes :</p>

<h2>1. Éditeur du site</h2>
<ul>
  <li><strong>Dénomination sociale :</strong> ${name}</li>
  <li><strong>Forme juridique :</strong> ${form}${cap !== "[Capital social]" ? ` au capital de ${cap}` : ""}</li>
  <li><strong>Adresse du siège social :</strong> ${addr}</li>
  <li><strong>SIRET :</strong> ${siret}</li>
  <li><strong>RCS :</strong> ${rcs}</li>
  <li><strong>N° TVA intracommunautaire :</strong> ${tva}</li>
  <li><strong>Email :</strong> ${email}</li>
  <li><strong>Téléphone :</strong> ${phone}</li>
</ul>

<h2>2. Directeur de la publication</h2>
<p>Le directeur de la publication du site, au sens de l'article 93-2 de la loi n° 82-652 du 29 juillet 1982 modifiée, est <strong>[Nom du représentant légal]</strong>, en sa qualité de <strong>[fonction : gérant / président / etc.]</strong>.</p>

<h2>3. Hébergeur</h2>
<p>Le site est hébergé par :</p>
<ul>
  <li><strong>Dénomination :</strong> [Nom de l'hébergeur, par exemple Netlify, Inc.]</li>
  <li><strong>Adresse :</strong> [Adresse complète]</li>
  <li><strong>Téléphone :</strong> [Numéro]</li>
</ul>

<h2>4. Activité réglementée</h2>
<p><em>(Le cas échéant)</em> L'activité de ${name} est réglementée et soumise à <strong>[indiquer l'autorité de tutelle, le numéro d'agrément, etc.]</strong>. À défaut, supprimer cette section.</p>

<h2>5. Médiateur de la consommation</h2>
<p>Conformément à l'article L.612-1 du Code de la consommation, ${name} adhère au service de médiation suivant : <strong>[Nom du médiateur]</strong>, <strong>[URL]</strong>. Tout litige peut faire l'objet d'une procédure de médiation gratuite après tentative préalable de résolution amiable auprès du service client.</p>


<h2>6. Propriété intellectuelle</h2>
<p>L'ensemble des éléments présents sur le site (textes, photographies, illustrations, logos, marques, structure, code source) est la propriété exclusive de ${name} ou de ses partenaires et bénéficie de la protection accordée par les articles L.111-1 et suivants du Code de la propriété intellectuelle.</p>
<p>Toute reproduction, représentation, modification, publication, adaptation ou exploitation, totale ou partielle, des éléments du site, par quelque moyen ou procédé que ce soit, est interdite, sauf autorisation écrite préalable de l'éditeur.</p>

<h2>7. Crédits photos</h2>
<p>Les photographies présentes sur le site sont la propriété de ${name} ou utilisées avec l'autorisation de leurs auteurs. Crédits : <strong>[à compléter]</strong>.</p>

<h2>8. Liens hypertextes</h2>
<p>Le site peut contenir des liens vers d'autres sites internet. ${name} décline toute responsabilité quant au contenu de ces sites tiers et à l'usage qui pourrait en être fait par les utilisateurs.</p>

<h2>9. Données personnelles et cookies</h2>
<p>Le traitement des données personnelles est détaillé dans la <strong>Politique de confidentialité</strong> accessible sur le site. L'utilisation des cookies est encadrée par le bandeau de consentement présenté lors de la première visite.</p>

<h2>10. Loi applicable</h2>
<p>Les présentes mentions légales sont régies par le droit français. Tout litige relatif à leur interprétation ou exécution relève des tribunaux français.</p>
`.trim();
}

function defaultPolitiqueRetour(s: SettingsLite): string {
  const name = v(s.shopName, "[Nom de la boutique]");
  const email = v(s.contactEmail, "[contact@example.com]");
  const addr = v(s.address, "[Adresse postale]");

  return `
<p>La présente politique de retour décrit les modalités d'exercice du droit de rétractation et les conditions de retour des produits achetés sur le site <strong>${name}</strong>, conformément aux articles L.221-18 et suivants du Code de la consommation.</p>

<h2>1. Délai de rétractation</h2>
<p>Vous disposez d'un délai de <strong>14 jours calendaires</strong> à compter de la réception de votre commande pour exercer votre droit de rétractation, sans avoir à motiver votre décision ni à supporter d'autres coûts que les frais directs de retour.</p>
<p>Si la commande comprend plusieurs biens livrés séparément, le délai court à compter de la réception du dernier bien. Si le délai expire un samedi, un dimanche ou un jour férié, il est prorogé jusqu'au premier jour ouvrable suivant.</p>

<h2>2. Comment exercer votre droit de rétractation</h2>
<p>Pour exercer votre droit de rétractation, vous devez nous notifier votre décision de manière non équivoque, avant l'expiration du délai de 14 jours, par l'un des moyens suivants :</p>
<ul>
  <li>en complétant le <strong>formulaire type de rétractation</strong> disponible dans nos CGV ;</li>
  <li>par email à <strong>${email}</strong> ;</li>
  <li>par courrier postal à : ${addr} ;</li>
  <li><strong>(à partir du 19 juin 2026)</strong> via le mécanisme de rétractation en ligne disponible sur le site, conformément à l'ordonnance n° 2026-2.</li>
</ul>

<h2>3. Modalités de retour</h2>
<p>Vous devez nous renvoyer ou nous restituer les produits, sans retard excessif et au plus tard dans les <strong>14 jours suivant votre décision de rétractation</strong>. Ce délai est réputé respecté si vous renvoyez les biens avant son expiration.</p>
<p>Les produits doivent être retournés dans leur emballage d'origine, complets, non utilisés et en parfait état de revente. Vous êtes responsable de la dépréciation du bien résultant de manipulations autres que celles nécessaires pour établir sa nature, ses caractéristiques et son bon fonctionnement.</p>

<h2>4. Frais de retour</h2>
<p>Les frais directs de retour sont à votre charge, sauf mention contraire (gratuité ponctuelle annoncée par ${name} ou retour pour produit non conforme / défectueux, auquel cas les frais sont remboursés par le Vendeur).</p>

<h2>5. Remboursement</h2>
<p>Nous vous rembourserons l'intégralité des sommes versées, y compris les frais de livraison standard, dans un délai de <strong>14 jours</strong> à compter de la réception de votre décision de rétractation, par le même moyen de paiement que celui utilisé lors de la transaction initiale, sauf accord exprès de votre part pour un autre moyen.</p>
<p>Conformément à l'article L.221-24 du Code de la consommation, nous pouvons différer le remboursement jusqu'à la récupération effective des biens ou jusqu'à ce que vous nous ayez fourni la preuve de leur expédition, la date retenue étant celle du premier de ces faits.</p>
<p>Si vous avez expressément choisi un mode de livraison plus coûteux que le mode standard proposé, le surcoût correspondant ne vous sera pas remboursé.</p>

<h2>6. Exceptions au droit de rétractation</h2>
<p>Conformément à l'article L.221-28 du Code de la consommation, le droit de rétractation ne peut être exercé pour :</p>
<ul>
  <li>les biens confectionnés selon vos spécifications ou nettement personnalisés ;</li>
  <li>les biens susceptibles de se détériorer ou de se périmer rapidement ;</li>
  <li>les biens scellés ne pouvant être renvoyés pour des raisons d'hygiène ou de protection de la santé une fois descellés ;</li>
  <li>les biens qui, après avoir été livrés et de par leur nature, sont mélangés de manière indissociable avec d'autres articles ;</li>
  <li>les enregistrements audio, vidéo ou logiciels lorsqu'ils ont été descellés ;</li>
  <li>les contenus numériques fournis sur support immatériel dont l'exécution a commencé avec votre accord exprès et la renonciation expresse à votre droit de rétractation ;</li>
  <li>les journaux, périodiques ou magazines ;</li>
  <li>les services pleinement exécutés avant la fin du délai de rétractation et dont l'exécution a commencé après votre accord préalable exprès et la renonciation expresse à votre droit de rétractation ;</li>
  <li>les biens achetés lors d'une enchère publique.</li>
</ul>

<h2>7. Garanties légales</h2>
<p>Indépendamment du droit de rétractation, vous bénéficiez :</p>
<ul>
  <li>de la <strong>garantie légale de conformité</strong> (articles L.217-3 et suivants du Code de la consommation) : durée de 2 ans à compter de la délivrance du bien ;</li>
  <li>de la <strong>garantie des vices cachés</strong> (articles 1641 et suivants du Code civil) : durée de 2 ans à compter de la découverte du vice.</li>
</ul>
<p>Pour faire valoir ces garanties, contactez-nous à <strong>${email}</strong>.</p>

<h2>8. Produits défectueux ou non conformes</h2>
<p>Si vous recevez un produit défectueux ou non conforme à votre commande, contactez-nous dans les meilleurs délais à <strong>${email}</strong> en joignant des photos. Nous procéderons gratuitement au remplacement, à la réparation ou au remboursement du produit selon votre choix, conformément à la réglementation en vigueur.</p>
`.trim();
}

function defaultPolitiqueConfidentialite(s: SettingsLite): string {
  const name = v(s.shopName, "[Nom de la boutique]");
  const email = v(s.contactEmail, "[contact@example.com]");
  const addr = v(s.address, "[Adresse postale]");

  return `
<p>${name} (ci-après « nous », « notre ») accorde une importance toute particulière à la protection de vos données personnelles. La présente politique de confidentialité a pour objet de vous informer, de manière claire et transparente, des traitements réalisés sur vos données conformément au <strong>Règlement (UE) 2016/679 du 27 avril 2016</strong> (RGPD) et à la <strong>loi n° 78-17 du 6 janvier 1978 modifiée</strong>, dite « Informatique et Libertés ».</p>

<h2>1. Responsable de traitement</h2>
<p>Le responsable du traitement des données collectées sur le site est :</p>
<ul>
  <li><strong>${name}</strong></li>
  <li>${addr}</li>
  <li>Email : ${email}</li>
</ul>
<p><em>(Si applicable)</em> Délégué à la protection des données (DPO) : <strong>[Nom et coordonnées du DPO]</strong>. Si vous n'avez pas désigné de DPO, supprimez cette mention.</p>

<h2>2. Données personnelles collectées</h2>
<p>Nous collectons et traitons les données suivantes :</p>
<ul>
  <li><strong>Données d'identification :</strong> nom, prénom, email, mot de passe (chiffré), téléphone ;</li>
  <li><strong>Données de commande :</strong> adresse de livraison, adresse de facturation, historique d'achats ;</li>
  <li><strong>Données de paiement :</strong> nous ne stockons aucune donnée bancaire. Celles-ci sont traitées par nos prestataires de paiement (Stripe, PayPal) ;</li>
  <li><strong>Données de connexion :</strong> adresse IP, type de navigateur, pages consultées, journaux serveurs ;</li>
  <li><strong>Données issues des cookies :</strong> voir la politique cookies ci-dessous.</li>
</ul>

<h2>3. Finalités du traitement et bases légales</h2>
<table style="width:100%;border-collapse:collapse;margin:1em 0">
  <thead>
    <tr style="background:#f5f5f5">
      <th style="text-align:left;padding:8px;border-bottom:1px solid #ddd">Finalité</th>
      <th style="text-align:left;padding:8px;border-bottom:1px solid #ddd">Base légale (art. 6 RGPD)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="padding:8px;border-bottom:1px solid #eee">Gestion des commandes, livraison, facturation</td>
      <td style="padding:8px;border-bottom:1px solid #eee">Exécution du contrat</td>
    </tr>
    <tr>
      <td style="padding:8px;border-bottom:1px solid #eee">Création et gestion du compte client</td>
      <td style="padding:8px;border-bottom:1px solid #eee">Exécution du contrat</td>
    </tr>
    <tr>
      <td style="padding:8px;border-bottom:1px solid #eee">Service après-vente, gestion des réclamations</td>
      <td style="padding:8px;border-bottom:1px solid #eee">Exécution du contrat</td>
    </tr>
    <tr>
      <td style="padding:8px;border-bottom:1px solid #eee">Conservation des factures (10 ans)</td>
      <td style="padding:8px;border-bottom:1px solid #eee">Obligation légale (Code de commerce)</td>
    </tr>
    <tr>
      <td style="padding:8px;border-bottom:1px solid #eee">Newsletter / prospection commerciale</td>
      <td style="padding:8px;border-bottom:1px solid #eee">Consentement (révocable à tout moment)</td>
    </tr>
    <tr>
      <td style="padding:8px;border-bottom:1px solid #eee">Mesure d'audience et amélioration du site</td>
      <td style="padding:8px;border-bottom:1px solid #eee">Intérêt légitime ou consentement (cookies)</td>
    </tr>
    <tr>
      <td style="padding:8px;border-bottom:1px solid #eee">Lutte contre la fraude</td>
      <td style="padding:8px;border-bottom:1px solid #eee">Intérêt légitime</td>
    </tr>
  </tbody>
</table>

<h2>4. Destinataires des données</h2>
<p>Vos données peuvent être communiquées à :</p>
<ul>
  <li>nos services internes habilités (gestion des commandes, comptabilité, service client) ;</li>
  <li>nos prestataires sous-traitants (hébergeur, transporteurs, prestataires de paiement, prestataires d'envoi d'emails), liés par contrat conforme à l'article 28 du RGPD et soumis à une obligation de confidentialité ;</li>
  <li>les autorités administratives ou judiciaires en cas de réquisition légale.</li>
</ul>
<p>Vos données ne sont jamais vendues ni cédées à des tiers à des fins commerciales sans votre consentement.</p>

<h2>5. Transferts hors Union européenne</h2>
<p>Certains de nos sous-traitants peuvent être situés hors de l'Union européenne. Dans ce cas, les transferts sont encadrés par des garanties appropriées (clauses contractuelles types adoptées par la Commission européenne, décisions d'adéquation, ou autres mécanismes prévus par le RGPD).</p>

<h2>6. Durées de conservation</h2>
<ul>
  <li><strong>Compte client :</strong> conservé tant que le compte est actif, puis supprimé après 3 ans d'inactivité ;</li>
  <li><strong>Données de commande et factures :</strong> 10 ans à compter de la clôture de l'exercice comptable (obligation légale) ;</li>
  <li><strong>Données de prospection :</strong> 3 ans à compter du dernier contact avec le prospect ;</li>
  <li><strong>Cookies :</strong> 13 mois maximum (recommandation CNIL).</li>
</ul>

<h2>7. Vos droits</h2>
<p>Conformément aux articles 15 à 22 du RGPD et aux articles 38 et suivants de la loi Informatique et Libertés, vous disposez des droits suivants :</p>
<ul>
  <li><strong>Droit d'accès</strong> à vos données ;</li>
  <li><strong>Droit de rectification</strong> de vos données inexactes ou incomplètes ;</li>
  <li><strong>Droit à l'effacement</strong> (« droit à l'oubli ») dans les cas prévus par la réglementation ;</li>
  <li><strong>Droit à la limitation</strong> du traitement ;</li>
  <li><strong>Droit d'opposition</strong> au traitement, notamment à des fins de prospection commerciale ;</li>
  <li><strong>Droit à la portabilité</strong> de vos données ;</li>
  <li><strong>Droit de retirer votre consentement</strong> à tout moment lorsque le traitement est fondé sur celui-ci ;</li>
  <li><strong>Droit de définir des directives</strong> relatives au sort de vos données après votre décès.</li>
</ul>
<p>Pour exercer ces droits, contactez-nous à <strong>${email}</strong> en justifiant de votre identité. Nous nous engageons à répondre dans un délai d'un mois.</p>

<h2>8. Droit de réclamation auprès de la CNIL</h2>
<p>Si vous estimez, après nous avoir contactés, que vos droits ne sont pas respectés, vous avez le droit d'introduire une réclamation auprès de la <strong>Commission Nationale de l'Informatique et des Libertés (CNIL)</strong> :</p>
<ul>
  <li>3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07</li>
  <li>Site : <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">www.cnil.fr</a></li>
</ul>

<h2>9. Sécurité des données</h2>
<p>Conformément à l'article 32 du RGPD, nous mettons en œuvre des mesures techniques et organisationnelles appropriées pour garantir un niveau de sécurité adapté au risque (chiffrement TLS, contrôle d'accès, sauvegardes, journalisation, etc.).</p>
<p>En cas de violation de données susceptible de présenter un risque pour vos droits et libertés, nous nous engageons à notifier la CNIL dans un délai de 72 heures et, le cas échéant, à vous en informer dans les meilleurs délais.</p>

<h2>10. Cookies</h2>
<p>Le site utilise des cookies pour assurer son bon fonctionnement (panier, authentification), mesurer son audience et, sous réserve de votre consentement, à des fins de personnalisation et de publicité.</p>
<p>Vous pouvez à tout moment modifier vos préférences via le bandeau de gestion des cookies présenté lors de votre première visite, ou en contactant <strong>${email}</strong>.</p>
<ul>
  <li><strong>Cookies strictement nécessaires :</strong> indispensables au fonctionnement du site ; ne nécessitent pas votre consentement ;</li>
  <li><strong>Cookies de mesure d'audience :</strong> peuvent être exemptés de consentement s'ils sont configurés conformément aux recommandations CNIL ;</li>
  <li><strong>Cookies de personnalisation et publicitaires :</strong> nécessitent votre consentement préalable.</li>
</ul>

<h2>11. Modifications</h2>
<p>La présente politique peut être modifiée à tout moment afin de refléter les évolutions réglementaires ou les changements affectant nos traitements. La dernière mise à jour est indiquée ci-dessous.</p>
<p><em>Dernière mise à jour : [date].</em></p>
`.trim();
}


export const LEGAL_PAGES: Record<LegalSlug, { title: string; description: string; contentKey: string; build: (s: SettingsLite) => string }> = {
  cgv: {
    title: "Conditions générales de vente",
    description: "Conditions générales de vente : commande, paiement, livraison, rétractation et garanties.",
    contentKey: "page_cgv",
    build: defaultCGV,
  },
  "mentions-legales": {
    title: "Mentions légales",
    description: "Mentions légales : éditeur du site, hébergeur, propriété intellectuelle.",
    contentKey: "page_mentions_legales",
    build: defaultMentionsLegales,
  },
  "politique-de-retour": {
    title: "Retours et remboursements",
    description: "Délais, conditions et démarche pour retourner un article et être remboursé.",
    contentKey: "page_politique_retour",
    build: defaultPolitiqueRetour,
  },
  confidentialite: {
    title: "Politique de confidentialité",
    description: "Données personnelles collectées, finalités, durées de conservation et vos droits.",
    contentKey: "page_politique_confidentialite",
    build: defaultPolitiqueConfidentialite,
  },
};

/** Réglages de la boutique au format attendu par les générateurs. */
export function toLegalSettings(s: ShopSettings): SettingsLite {
  return {
    shopName: s.name,
    contactEmail: s.contact.email,
    contactPhone: s.contact.phone,
    address: s.contact.address,
    legal: s.legal,
    tax: { rate: s.tax.rate },
  };
}
