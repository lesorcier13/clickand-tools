(() => {
  const page = document.body.dataset.page;
  const liveForum = document.body.dataset.liveForum === "true";
  const translations = {
    fr: {
      backSite:"← Retour au site",publicKicker:"ESPACE D'ÉCHANGE CLICK&TEAM",publicTitle:"Questions & réponses",
      publicIntro:"Consultez les discussions existantes ou posez votre question. Les échanges publiés restent accessibles à tous.",
      publicCount:"3 discussions d'exemple",publicRule:"Auteur public : Visiteur",demoTitle:"Aperçu de démonstration",
      demoPublicText:"Les discussions affichées sont fictives. Le formulaire ne transmet encore aucune question.",
      topicsKicker:"COMMUNAUTÉ",topicsTitle:"Discussions publiques",sampleTopic1:"Installation de Click&PDF",
      sampleTopic2:"Recherche dans les présentations",sampleTopic3:"Remplacer un attribut sur plusieurs plans",
      todayTime:"Aujourd'hui · 09:42",yesterdayTime:"Hier · 16:18",olderTime:"24 déc. · 11:06",
      threadKicker:"SUJET PUBLIC",answeredStatus:"RÉPONSE PUBLIÉE",questionAuthor:"Question publique",officialReply:"Réponse officielle",
      askKicker:"PARTICIPER",askTitle:"Poser une question",publicDemoChip:"DÉMO",
      askIntro:"Votre question sera publiée sous le nom « Visiteur » et restera consultable par tous.",
      toolLabel:"Outil concerné",toolPlaceholder:"Ex. : Click&PDF",categoryLabel:"Sujet",
      categoryPlaceholder:"Choisissez un sujet",categoryInstall:"Installation",categoryUsage:"Utilisation",
      categoryCompatibility:"Compatibilité",categoryLicense:"Licence",categoryOther:"Autre",
      titleLabel:"Titre de la question",titlePlaceholder:"Résumez votre question en quelques mots",
      questionLabel:"Votre question",questionPlaceholder:"Décrivez votre besoin ou le problème rencontré…",
      emailLabel:"Adresse e-mail (facultative)",emailPlaceholder:"vous@exemple.fr",
      emailHelp:"Pour recevoir une notification lorsqu'une réponse sera publiée.", emailConsent:"J'accepte de recevoir un e-mail lorsque Click&Team répondra à ma question. Cette adresse ne sera utilisée que pour cette notification.", emailConsentRequired:"Cochez l'accord de notification pour recevoir une réponse par e-mail, ou laissez l'adresse e-mail vide.",
      emailPrivate:"Votre adresse restera privée. Elle ne sera jamais visible dans la discussion publique.",
      antiSpam:"La protection anti-robot sera activée ici lors de la mise en service.",turnstileLoading:"Chargement du contrôle anti-robot…",
      publicConsent:"J'accepte que ma question soit publiée publiquement sous le nom « Visiteur ».",
      publicReminder:"Ne publiez aucune donnée personnelle ou information confidentielle dans le texte de votre question.",
      submitQuestion:"PUBLIER LA QUESTION",awaitingReply:"Click&Team n'a pas encore publié de réponse. La réponse apparaîtra ici dans cette discussion.",publicFooter:"Click&Team · Espace public de questions-réponses",
      privacyLink:"Confidentialité et informations",environmentPreviewTitle:"ENVIRONNEMENT DE PRÉVISUALISATION",environmentPreviewText:"Site de test isolé. Les questions et réponses publiées ici ne sont pas visibles sur le forum de production.",formDemoOnly:"Aucune question n'a été envoyée. Ceci est une simulation de l'interface.",
      formRequired:"Veuillez remplir les champs obligatoires et accepter la publication publique.",
      emailInvalid:"Vérifiez le format de l'adresse e-mail.",
      adminPrivate:"ESPACE PRIVÉ",adminPreview:"APERÇU",adminDemoTitle:"MAQUETTE INTERNE —",
      adminDemoText:"données fictives, aucune connexion sécurisée ni publication réelle. Cette page ne doit pas être ouverte au public en l'état.",
      adminNavigation:"NAVIGATION",adminDashboard:"Tableau de bord",adminQuestions:"Questions",adminReplies:"Réponses",
      adminSettings:"Paramètres",adminSessionDemo:"◈ Session de démonstration",
      adminSessionInfo:"Connexion réelle à configurer avant toute ouverture.",adminTitle:"Questions & réponses",
      adminSubtitle:"Gérez les sujets publics et répondez aux visiteurs depuis un espace privé.",
      statTopics:"SUJETS PUBLICS",statTotal:"au total",statPending:"À TRAITER",statAwaiting:"en attente de réponse",
      statReplies:"RÉPONSES PUBLIÉES",statInThreads:"dans les discussions",adminListTitle:"QUESTIONS À TRAITER",
      adminPendingCount:"3 EN ATTENTE",statusToReply:"À RÉPONDRE",statusAnswered:"RÉPONSE PUBLIÉE",
      adminDetailLabel:"DÉTAIL DU SUJET",adminCreated:"Créé le 26 décembre 2026 à 09:42",
      adminReplyNeeded:"À RÉPONDRE",adminPublicQuestion:"Question publique",
      adminEmailActive:"◆ Notification e-mail activée",adminEmailHidden:"Adresse privée et masquée",
      adminReplyLabel:"VOTRE RÉPONSE PUBLIQUE",adminReplyPlaceholder:"Rédigez votre réponse ici…",
      adminHide:"MASQUER",adminDelete:"SUPPRIMER",adminPreviewButton:"PRÉVISUALISER",
      adminPublish:"PUBLIER LA RÉPONSE",adminSettingsFootnote:"Les actions de gestion seront activées après connexion de l'API et sécurisation de l'accès administrateur.",
      replyEmpty:"Rédigez une réponse avant de lancer la prévisualisation.",
      replyPreviewLabel:"Aperçu uniquement — cette réponse n'a pas été publiée :"
    },
    en: {
      backSite:"← Back to website",publicKicker:"CLICK&TEAM COMMUNITY",publicTitle:"Questions & Answers",
      publicIntro:"Browse existing discussions or ask your own question. Published exchanges remain available to everyone.",
      publicCount:"3 sample discussions",publicRule:"Public author: Visitor",demoTitle:"Demonstration preview",
      demoPublicText:"The discussions shown are examples. The form does not submit any question yet.",
      topicsKicker:"COMMUNITY",topicsTitle:"Public discussions",sampleTopic1:"Installing Click&PDF",
      sampleTopic2:"Searching layouts",sampleTopic3:"Replacing an attribute across drawings",
      todayTime:"Today · 09:42",yesterdayTime:"Yesterday · 16:18",olderTime:"24 Dec · 11:06",
      threadKicker:"PUBLIC TOPIC",answeredStatus:"ANSWER PUBLISHED",questionAuthor:"Public question",officialReply:"Official reply",
      askKicker:"JOIN IN",askTitle:"Ask a question",publicDemoChip:"DEMO",
      askIntro:"Your question will appear under the name “Visitor” and remain publicly accessible.",
      toolLabel:"Tool concerned",toolPlaceholder:"e.g. Click&PDF",categoryLabel:"Topic",
      categoryPlaceholder:"Choose a topic",categoryInstall:"Installation",categoryUsage:"Usage",
      categoryCompatibility:"Compatibility",categoryLicense:"License",categoryOther:"Other",
      titleLabel:"Question title",titlePlaceholder:"Summarise your question in a few words",
      questionLabel:"Your question",questionPlaceholder:"Describe what you need or the issue you encountered…",
      emailLabel:"Email address (optional)",emailPlaceholder:"you@example.com",
      emailHelp:"To receive a notification when a reply is published.", emailConsent:"I agree to receive an email when Click&Team replies. This address will only be used for that notification.", emailConsentRequired:"Tick the notification consent box to receive an email reply, or leave the email field empty.",
      emailPrivate:"Your email address will remain private. It will never appear in the public discussion.",
      antiSpam:"Anti-spam verification will appear here when the forum is connected.",turnstileLoading:"Loading anti-spam verification…",
      publicConsent:"I agree to have my question published publicly under the name “Visitor”.",
      publicReminder:"Do not include personal data or confidential information in your question.",
      submitQuestion:"PUBLISH QUESTION",awaitingReply:"Click&Team has not published a reply yet. A reply will appear here in this discussion.",publicFooter:"Click&Team · Public questions and answers",
      privacyLink:"Privacy and information",environmentPreviewTitle:"PREVIEW ENVIRONMENT",environmentPreviewText:"Isolated test site. Questions and replies published here do not appear on the production forum.",formDemoOnly:"No question was sent. This is an interface simulation.",
      formRequired:"Complete the required fields and accept public publication.",
      emailInvalid:"Please check the email address format.",
      adminPrivate:"PRIVATE AREA",adminPreview:"PREVIEW",adminDemoTitle:"INTERNAL MOCK-UP —",
      adminDemoText:"sample data only; no secure login or real publication is active. This page must not be opened to the public as it is.",
      adminNavigation:"NAVIGATION",adminDashboard:"Dashboard",adminQuestions:"Questions",adminReplies:"Replies",
      adminSettings:"Settings",adminSessionDemo:"◈ Demonstration session",
      adminSessionInfo:"Real authentication must be configured before opening.",adminTitle:"Questions & Answers",
      adminSubtitle:"Manage public topics and reply to visitors from a private workspace.",
      statTopics:"PUBLIC TOPICS",statTotal:"in total",statPending:"TO REVIEW",statAwaiting:"awaiting a reply",
      statReplies:"PUBLISHED REPLIES",statInThreads:"in discussions",adminListTitle:"QUESTIONS TO REVIEW",
      adminPendingCount:"3 PENDING",statusToReply:"TO REPLY",statusAnswered:"ANSWER PUBLISHED",
      adminDetailLabel:"TOPIC DETAILS",adminCreated:"Created 26 December 2026 at 09:42",
      adminReplyNeeded:"TO REPLY",adminPublicQuestion:"Public question",
      adminEmailActive:"◆ Email notification enabled",adminEmailHidden:"Private address hidden",
      adminReplyLabel:"YOUR PUBLIC REPLY",adminReplyPlaceholder:"Write your reply here…",
      adminHide:"HIDE",adminDelete:"DELETE",adminPreviewButton:"PREVIEW REPLY",
      adminPublish:"PUBLISH REPLY",adminSettingsFootnote:"Management actions will be enabled after the API is connected and administrator access is secured.",
      replyEmpty:"Write a reply before previewing it.",
      replyPreviewLabel:"Preview only — this reply has not been published:"
    }
  };

  const topics = {
    pdf: {
      tool:"Click&PDF",title:{fr:"Installation de Click&PDF",en:"Installing Click&PDF"},
      question:{fr:"Bonjour, est-il possible d’utiliser un gabarit différent selon le dossier de dessins ?",en:"Hello, is it possible to use a different template depending on the drawing folder?"},
      reply:{fr:"Merci pour votre question. Cet exemple montre comment une réponse Click&Team sera rattachée au sujet public. La réponse définitive apparaîtra ici dans la discussion.",en:"Thank you for your question. This sample shows how a Click&Team reply will be attached to the public topic. The actual answer will appear here in the discussion."},
      date:"26 décembre 2026 · 09:42",status:"pending"
    },
    search: {
      tool:"Click&Search Pro",title:{fr:"Recherche dans les présentations",en:"Searching layouts"},
      question:{fr:"Bonjour, la recherche prend-elle également en compte le contenu des présentations ?",en:"Hello, does the search also include content in layouts?"},
      reply:{fr:"Oui. Click&Search Pro 1.1.0 inclut les recherches dans les présentations (Layouts).",en:"Yes. Click&Search Pro 1.1.0 includes searches in layouts."},
      date:"25 décembre 2026 · 16:18",status:"answered"
    },
    replace: {
      tool:"Click&Replace",title:{fr:"Remplacer un attribut sur plusieurs plans",en:"Replacing an attribute across drawings"},
      question:{fr:"Je dois remplacer la valeur d’un attribut sur plusieurs plans. Peut-on vérifier les changements avant de les appliquer ?",en:"I need to replace an attribute value across several drawings. Can I review changes before applying them?"},
      reply:{fr:"Cet exemple illustre une discussion sans réponse publiée pour le moment.",en:"This sample illustrates a discussion with no reply published yet."},
      date:"24 décembre 2026 · 11:06",status:"pending"
    }
  };

  let currentLang = "fr";
  try {
    const saved = sessionStorage.getItem("clickand-language");
    if (saved === "fr" || saved === "en") currentLang = saved;
  } catch (_) {}

  function applyLanguage(lang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    const dict = translations[lang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.dataset.i18nPlaceholder;
      if (dict[key]) el.placeholder = dict[key];
    });
    document.querySelectorAll("[data-lang]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    });
    try { sessionStorage.setItem("clickand-language", lang); } catch (_) {}
    if (page === "public" && selectedTopic && !liveForum) renderPublicTopic(selectedTopic);
    if (page === "admin" && selectedAdminTopic) renderAdminTopic(selectedAdminTopic);
  }

  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.addEventListener("click", () => applyLanguage(button.dataset.lang));
  });

  let selectedTopic = "pdf";
  function renderPublicTopic(id) {
    const item = topics[id];
    if (!item) return;
    selectedTopic = id;
    const title = document.getElementById("threadTitle");
    if (!title) return;
    title.textContent = item.title[currentLang];
    document.getElementById("threadTool").textContent = (currentLang === "fr" ? "Outil concerné : " : "Tool: ") + item.tool;
    document.getElementById("threadDate").textContent = item.date;
    document.getElementById("threadQuestion").textContent = item.question[currentLang];
    document.getElementById("threadReply").textContent = item.reply[currentLang];
    document.getElementById("threadAnswer").hidden = item.status !== "answered";
    document.getElementById("threadAwaiting").hidden = item.status === "answered";
    const status = document.getElementById("threadStatus");
    status.textContent = item.status === "answered" ? translations[currentLang].answeredStatus : (currentLang === "fr" ? "EN ATTENTE DE RÉPONSE" : "AWAITING REPLY");
    document.querySelectorAll("#publicTopicList [data-topic]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.topic === id));
    });
  }

  if (!liveForum) {
    document.querySelectorAll("#publicTopicList [data-topic]").forEach((button) => {
      button.addEventListener("click", () => renderPublicTopic(button.dataset.topic));
    });
  }

  const questionForm = document.getElementById("publicQuestionForm");
  if (questionForm && !liveForum) {
    questionForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const notice = document.getElementById("publicFormNotice");
      const title = document.getElementById("questionTitle");
      const question = document.getElementById("questionText");
      const category = document.getElementById("topicCategory");
      const consent = document.getElementById("publicConsent");
      const email = document.getElementById("visitorEmail");
      const emailNotificationConsent = document.getElementById("emailNotificationConsent");
      const tool = document.getElementById("toolName");
      const emailConsentValid = email.value.trim() ? emailNotificationConsent.checked : !emailNotificationConsent.checked;
      const valid = tool.value.trim().length >= 1 && title.value.trim().length >= 5 && question.value.trim().length >= 10 && category.value && consent.checked && emailConsentValid && (!email.value || email.validity.valid);
      notice.hidden = false;
      notice.textContent = !valid
        ? (!email.value || email.validity.valid
            ? (emailConsentValid ? translations[currentLang].formRequired : translations[currentLang].emailConsentRequired)
            : translations[currentLang].emailInvalid)
        : translations[currentLang].formDemoOnly;
      if (!valid) {
        notice.scrollIntoView({behavior:"smooth",block:"nearest"});
        (!tool.value.trim() ? tool : (!category.value ? category : (!consent.checked ? consent : (!emailConsentValid ? (emailNotificationConsent.checked ? email : emailNotificationConsent) : (!title.value.trim() ? title : question))))).focus();
      }
    });
  }

  let selectedAdminTopic = "pdf";
  function renderAdminTopic(id) {
    const item = topics[id];
    if (!item) return;
    selectedAdminTopic = id;
    const title = document.getElementById("adminThreadTitle");
    if (!title) return;
    title.textContent = item.title[currentLang];
    document.getElementById("adminToolName").textContent = (currentLang === "fr" ? "Outil concerné : " : "Tool: ") + item.tool;
    document.getElementById("adminQuestionText").textContent = item.question[currentLang];
    const statusText = item.status === "answered" ? translations[currentLang].statusAnswered : translations[currentLang].statusToReply;
    document.getElementById("adminDetailStatus").textContent = statusText;
    document.querySelector(".admin-detail-state").textContent = statusText;
    document.querySelectorAll("#adminTopicList [data-topic]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.topic === id));
    });
    const answerState = document.querySelector(".admin-email-state");
    answerState.hidden = false;
  }

  document.querySelectorAll("#adminTopicList [data-topic]").forEach((button) => {
    button.addEventListener("click", () => renderAdminTopic(button.dataset.topic));
  });

  const previewReply = document.getElementById("adminPreviewReply");
  if (previewReply) {
    previewReply.addEventListener("click", () => {
      const text = document.getElementById("adminReplyText").value.trim();
      const target = document.getElementById("adminReplyPreview");
      target.hidden = false;
      target.textContent = text
        ? translations[currentLang].replyPreviewLabel + "\n\n" + text
        : translations[currentLang].replyEmpty;
    });
  }

  applyLanguage(currentLang);
  if (page === "public" && !liveForum) renderPublicTopic("pdf");
  if (page === "admin") renderAdminTopic("pdf");
})();