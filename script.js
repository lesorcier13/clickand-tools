
(() => {
  const translations = {
    en: {
      navProducts: "Products", navExchange: "Let’s talk", navAbout: "About", skipToContent: "Skip to content",
      tagline: "Because every click is already an effort.",
      heroDescription: "Practical tools that automate repetitive tasks in your DWG workflow.",
      exploreTools: "Explore the tools",
      sectionKicker: "THE CLICK&TEAM TOOLBOX",
      sectionTitle: "Independent tools. Practical answers.",
      sectionIntro: "Choose the utility that fits your workflow. Each product works independently and is available through Autodesk Marketplace.",
      free: "FREE",
      proTrial: "FREE TRIAL · 30 DAYS",
      pdfTrial: "FREE TRIAL · 25 PDF GENERATIONS",
      replaceTrial: "FREE TRIAL · 10 REPLACEMENT RUNS",
      paidPrice: "€39 · one-time payment · lifetime license",
      licenseAfterTrial: "A license key is required after the trial.",
      pdfTrialNote: "Only PDFs actually delivered to their folder count toward the trial. A license key is required after 25 free PDF generations.",
      replaceTrialNote: "The trial includes 10 replacement runs. A license key is required after the trial.",
      searchLead: "Find information across your Autodesk files and blocks.",
      searchDetail: "A free entry point for users who need to locate drawing content faster.",
      proLead: "Search and extract information from multiple DWG files.",
      proDetail: "Scan folders and subfolders without opening the AutoCAD interface. Search across Model Space and layouts. Export structured results to Excel.",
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
      proCompatibility: "AutoCAD 2020–2027 · AutoCAD LT 2024–2027 · Windows 10/11 · 64-bit",
      pdfCompatibility: "AutoCAD 2022–2027 · Windows 10/11 · 64-bit · Model Space workflow",
      replaceCompatibility: "Full AutoCAD 2022–2027 (not LT) · Windows 10/11 · 64-bit",
      independenceNote: "Each Click& utility is an independent product. Choose and use only the tool you need.",
      exchangeKicker: "LET'S TALK",
      exchangeTitle: "A question, an idea? Let's talk.",
      exchangeIntro: "A question about a Click& tool or a need to automate something in AutoCAD? Your feedback is welcome.",
      questionTitle: "A question about a tool?",
      questionText: "Installation, use, compatibility, licensing or how it works: ask your question and specify the tool concerned.",
      questionAction: "ASK A QUESTION ↗",
      ideaTitle: "An idea or a need?",
      ideaText: "A repetitive task to simplify? A feature to suggest or a new tool that would save you time?",
      ideaAction: "SHARE MY IDEA ↗",
      exchangeFootnote: "A simple, direct conversation about the real needs of AutoCAD users.",
      aboutKicker: "ABOUT CLICK&TEAM",
      aboutTitle: "Useful tools, designed for everyday CAD work.",
      aboutText: "Click&Team brings together independent utilities for AutoCAD users. The range addresses specific needs. The goal is to simplify repetitive tasks with focused tools that are easy to use and can be used independently.",
      aboutStat: "independent tools",
      aboutStat2: "built for drawing workflows",
      footerText: "Independent utilities for Autodesk AutoCAD.",
      footerPrivacy: "Privacy & information"
    },
    fr: {
      navProducts: "Produits", navExchange: "Échangeons", navAbout: "À propos", skipToContent: "Aller au contenu",
      tagline: "Parce que cliquer, c'est déjà un effort.",
      heroDescription: "Des outils pratiques pour automatiser les tâches répétitives de vos flux de travail DWG.",
      exploreTools: "Découvrir les outils",
      sectionKicker: "LES OUTILS CLICK&TEAM",
      sectionTitle: "Des outils indépendants. Des réponses concrètes.",
      sectionIntro: "Choisissez l'outil adapté à votre besoin. Chaque produit fonctionne de manière autonome et est disponible sur Autodesk Marketplace.",
      free: "GRATUIT",
      proTrial: "ESSAI GRATUIT · 30 JOURS",
      pdfTrial: "ESSAI GRATUIT · 25 GÉNÉRATIONS PDF",
      replaceTrial: "ESSAI GRATUIT · 10 OPÉRATIONS DE REMPLACEMENT",
      paidPrice: "39 € · paiement unique · licence permanente",
      licenseAfterTrial: "Après les 30 jours d’essai, une clé de licence est nécessaire.",
      pdfTrialNote: "Seuls les PDF effectivement déposés dans leur dossier sont comptabilisés. Après les 25 générations gratuites, une clé de licence est nécessaire.",
      replaceTrialNote: "L’essai comprend 10 exécutions de remplacement. Après l’essai, une clé de licence est nécessaire.",
      searchLead: "Retrouvez des informations dans vos fichiers Autodesk et vos blocs.",
      searchDetail: "Un outil gratuit pour retrouver plus rapidement du contenu dans vos dessins.",
      proLead: "Recherchez et extrayez des informations dans plusieurs fichiers DWG.",
      proDetail: "Analysez des dossiers et sous-dossiers sans ouvrir l'interface AutoCAD. Recherchez dans l'espace Objet et les présentations. Exportez les résultats structurés vers Excel.",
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
      proCompatibility: "AutoCAD 2020–2027 · AutoCAD LT 2024–2027 · Windows 10/11 · 64 bits",
      pdfCompatibility: "AutoCAD 2022–2027 · Windows 10/11 · 64 bits · Espace Objet",
      replaceCompatibility: "AutoCAD complet 2022–2027 (pas LT) · Windows 10/11 · 64 bits",
      independenceNote: "Chaque outil Click& est un produit indépendant. Choisissez et utilisez uniquement celui dont vous avez besoin.",
      exchangeKicker: "ÉCHANGEONS",
      exchangeTitle: "Une question, une idée ? Parlons-en.",
      exchangeIntro: "Une question sur un outil Click& ou un besoin à automatiser dans AutoCAD ? Votre retour est le bienvenu.",
      questionTitle: "Une question sur un outil ?",
      questionText: "Installation, utilisation, compatibilité, licence ou fonctionnement : posez votre question et précisez l’outil concerné.",
      questionAction: "POSER UNE QUESTION ↗",
      ideaTitle: "Une idée ou un besoin ?",
      ideaText: "Une tâche répétitive à simplifier ? Une fonctionnalité à proposer ou un nouvel outil qui vous ferait gagner du temps ?",
      ideaAction: "PARTAGER MON IDÉE ↗",
      exchangeFootnote: "Un échange simple et direct autour des besoins réels des utilisateurs AutoCAD.",
      aboutKicker: "À PROPOS DE CLICK&TEAM",
      aboutTitle: "Des outils utiles, pensés pour le quotidien de la CAO.",
      aboutText: "Click&Team rassemble des utilitaires indépendants dédiés aux utilisateurs d’AutoCAD. La gamme répond à des besoins précis. L’objectif : simplifier les tâches répétitives avec des outils ciblés, simples à prendre en main et utilisables séparément.",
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

  let initialLanguage = "en";

  try {
    const saved = sessionStorage.getItem("clickand-language");
    if (saved === "fr" || saved === "en") {
      initialLanguage = saved;
    }
  } catch (_) {}

  setLanguage(initialLanguage);
})();
