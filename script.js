
(() => {
  const translations = {
    en: {
      navProducts: "Products", navAbout: "About",
      tagline: "Because every click is already an effort.",
      heroDescription: "Practical tools that automate repetitive tasks in your DWG workflow.",
      exploreTools: "Explore the tools",
      sectionKicker: "THE CLICK& TOOLBOX",
      sectionTitle: "Four independent tools. Four practical answers.",
      sectionIntro: "Choose the utility that fits your workflow. Each product works independently and is available through Autodesk Marketplace.",
      free: "FREE", trial: "TRIAL AVAILABLE",
      proPrice: "€39 · one-time purchase · lifetime license",
      searchLead: "Find information across your Autodesk files and blocks.",
      searchDetail: "A free entry point for users who need to locate drawing content faster.",
      proLead: "Search and extract information from multiple DWG files.",
      proDetail: "Scan folders and subfolders without opening the AutoCAD interface. Export structured results to Excel. Model Space workflow.",
      proFeature1: "Batch search across DWG files",
      proFeature2: "TEXT, MTEXT and block attributes",
      proFeature3: "Excel reports and configurable parallel processing",
      pdfLead: "Automate batch publishing from DWG files to PDF.",
      pdfDetail: "Process folders of drawings and generate consolidated PDF outputs using AutoCAD's native engine in the background. Model Space only; layouts are not published.",
      pdfFeature1: "Batch publishing with configurable workers",
      pdfFeature2: "Uses Page Setups defined in the template drawing",
      pdfFeature3: "Read-only processing: DWG files are not modified",
      replaceLead: "Replace text across multiple DWG files in a controlled batch workflow.",
      replaceDetail: "Review matches before changes, create automatic backups and validate potentially risky replacement patterns.",
      replaceFeature1: "Mandatory scan and preview before replacement",
      replaceFeature2: "Automatic backups before modifications",
      replaceFeature3: "Detailed reports after processing",
      autodeskPage: "Autodesk Marketplace",
      watchDemo: "Watch demo",
      proCompatibility: "AutoCAD 2020–2026 · Windows 10/11 · 64-bit",
      pdfCompatibility: "AutoCAD 2022–2027 · Windows 10/11 · 64-bit · Model Space workflow",
      replaceCompatibility: "Full AutoCAD 2022–2027 (not LT) · Windows 10/11 · 64-bit",
      independenceNote: "Each Click& utility is an independent product. Choose and use only the tool you need.",
      aboutKicker: "ABOUT CLICK&",
      aboutTitle: "Built around real CAD workflows.",
      aboutText: "Click& is an independent collection of practical utilities designed to simplify repetitive tasks for AutoCAD users. The focus is straightforward: useful features, clear workflows and tools that solve specific problems.",
      aboutStat: "independent tools",
      aboutStat2: "built for drawing workflows",
      footerText: "Independent utilities for Autodesk AutoCAD.",
      footerPrivacy: "Privacy & information"
    },
    fr: {
      navProducts: "Produits", navAbout: "À propos",
      tagline: "Parce que cliquer, c'est déjà un effort.",
      heroDescription: "Des outils pratiques pour automatiser les tâches répétitives de vos flux de travail DWG.",
      exploreTools: "Découvrir les outils",
      sectionKicker: "LES OUTILS CLICK&",
      sectionTitle: "Quatre outils indépendants. Quatre réponses concrètes.",
      sectionIntro: "Choisissez l'outil adapté à votre besoin. Chaque produit fonctionne de manière autonome et est disponible sur Autodesk Marketplace.",
      free: "GRATUIT", trial: "ESSAI DISPONIBLE",
      proPrice: "39 € · paiement unique · licence à vie",
      searchLead: "Retrouvez des informations dans vos fichiers Autodesk et vos blocs.",
      searchDetail: "Un outil gratuit pour retrouver plus rapidement du contenu dans vos dessins.",
      proLead: "Recherchez et extrayez des informations dans plusieurs fichiers DWG.",
      proDetail: "Analysez des dossiers et sous-dossiers sans ouvrir l'interface AutoCAD. Exportez les résultats structurés vers Excel. Fonctionnement sur l'espace Objet.",
      proFeature1: "Recherche par lots dans plusieurs DWG",
      proFeature2: "TEXT, MTEXT et attributs de blocs",
      proFeature3: "Rapports Excel et traitement parallèle configurable",
      pdfLead: "Automatisez la publication par lots de fichiers DWG en PDF.",
      pdfDetail: "Traitez des dossiers de dessins et générez des PDF consolidés avec le moteur natif d'AutoCAD en arrière-plan. Espace Objet uniquement : les présentations ne sont pas publiées.",
      pdfFeature1: "Publication par lots avec nombre de processus configurable",
      pdfFeature2: "Utilise les mises en page définies dans le DWG modèle",
      pdfFeature3: "Traitement en lecture seule : les DWG ne sont pas modifiés",
      replaceLead: "Remplacez du texte dans plusieurs fichiers DWG avec un processus contrôlé.",
      replaceDetail: "Vérifiez les correspondances avant modification, créez des sauvegardes automatiques et contrôlez les remplacements potentiellement risqués.",
      replaceFeature1: "Analyse et prévisualisation obligatoires avant remplacement",
      replaceFeature2: "Sauvegardes automatiques avant modification",
      replaceFeature3: "Rapports détaillés après traitement",
      autodeskPage: "Autodesk Marketplace",
      watchDemo: "Voir la démo",
      proCompatibility: "AutoCAD 2020–2026 · Windows 10/11 · 64 bits",
      pdfCompatibility: "AutoCAD 2022–2027 · Windows 10/11 · 64 bits · Espace Objet",
      replaceCompatibility: "AutoCAD complet 2022–2027 (pas LT) · Windows 10/11 · 64 bits",
      independenceNote: "Chaque outil Click& est un produit indépendant. Choisissez et utilisez uniquement celui dont vous avez besoin.",
      aboutKicker: "À PROPOS DE CLICK&",
      aboutTitle: "Conçu autour des réalités du métier CAO.",
      aboutText: "Click& est une gamme indépendante d'outils pratiques conçus pour simplifier les tâches répétitives des utilisateurs AutoCAD. Notre objectif est simple : des fonctionnalités utiles, des processus clairs et des outils qui répondent à des problèmes précis.",
      aboutStat: "outils indépendants",
      aboutStat2: "pensés pour les flux DWG",
      footerText: "Outils indépendants pour Autodesk AutoCAD.",
      footerPrivacy: "Confidentialité et informations"
    }
  };

  function setLanguage(lang) {
    const dict = translations[lang] || translations.en;
    document.documentElement.lang = lang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });

    document.querySelectorAll(".lang-button").forEach((button) => {
      const active = button.dataset.lang === lang;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    try {
      sessionStorage.setItem("clickand-language", lang);
    } catch (_) {}
  }

  document.querySelectorAll(".lang-button").forEach((button) => {
    button.addEventListener("click", () => setLanguage(button.dataset.lang));
  });

  // Optional analytics hook for outbound product links.
  document.querySelectorAll("a[data-product]").forEach((link) => {
    link.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("clickand:outbound", {
        detail: {
          product: link.dataset.product,
          destination: link.href
        }
      }));
    });
  });

  let initialLanguage = "en";

  try {
    const saved = sessionStorage.getItem("clickand-language");
    if (saved === "fr" || saved === "en") {
      initialLanguage = saved;
    }
  } catch (_) {}

  setLanguage(initialLanguage);
})();
