(() => {
  const config = window.CLICKTEAM_FORUM_CONFIG || {};
  const apiBase = String(config.apiBaseUrl || "").trim().replace(/\/+$/, "");
  if (!apiBase) return; // Stay in the clearly-labelled static demonstration mode.
  document.body.dataset.liveForum = "true";

  const apiUrl = (path) => apiBase + "/api" + path;
  const form = document.getElementById("publicQuestionForm");
  const notice = document.getElementById("publicFormNotice");
  const lang = () => document.documentElement.lang === "en" ? "en" : "fr";
  const messages = {
    fr: {
      loadError:"Les discussions ne sont pas disponibles pour le moment.",
      empty:"Aucune discussion n'a encore été publiée. Vous pouvez poser la première question.",
      noReply:"Click&Team n'a pas encore publié de réponse. Elle apparaîtra ici.",
      publicCount:n=>n+" discussion"+(n>1?"s":""),
      live:"EN LIGNE",
      preview:"PRÉVISUALISATION",
      turnstileMissing:"La protection anti-robot n'est pas encore configurée.",
      turnstileLoadError:"La vérification anti-robot n'a pas pu être chargée. Rechargez la page ou réessayez sans bloqueur de contenu.",
      turnstileExpired:"La vérification anti-robot a expiré. Veuillez la renouveler.",
      turnstileError:"La vérification anti-robot a rencontré une erreur. Veuillez réessayer.",
      turnstileWaiting:"Veuillez valider la protection anti-robot avant de publier.",
      validation:"Vérifiez les champs obligatoires, l'accord de publication et le consentement e-mail.",
      emailInvalid:"Vérifiez le format de l'adresse e-mail.",
      rateLimit:"Trop de tentatives. Veuillez réessayer un peu plus tard.",
      antiSpam:"La vérification anti-robot a échoué. Veuillez réessayer.",
      generic:"La question n'a pas pu être publiée. Veuillez réessayer.",
      success:"Votre question a été publiée. Conservez ce lien pour retrouver la discussion :"
    },
    en: {
      loadError:"Discussions are not available right now.",
      empty:"No discussions have been published yet. You can ask the first question.",
      noReply:"Click&Team has not replied yet. The answer will appear here.",
      publicCount:n=>n+" discussion"+(n===1?"":"s"),
      live:"LIVE",
      preview:"PREVIEW",
      turnstileMissing:"Anti-spam protection has not been configured yet.",
      turnstileLoadError:"Anti-spam verification could not load. Reload the page or retry with content blockers disabled.",
      turnstileExpired:"Anti-spam verification expired. Please complete it again.",
      turnstileError:"Anti-spam verification encountered an error. Please try again.",
      turnstileWaiting:"Please complete the anti-spam check before publishing.",
      validation:"Check the required fields, public posting agreement and email notification consent.",
      emailInvalid:"Please check the email address format.",
      rateLimit:"Too many attempts. Please try again later.",
      antiSpam:"The anti-spam check failed. Please try again.",
      generic:"Your question could not be published. Please try again.",
      success:"Your question has been published. Keep this link to return to the discussion:"
    }
  };
  const msg = (key, ...args) => {
    const value = messages[lang()][key];
    return typeof value === "function" ? value(...args) : value;
  };
  function showNotice(message, link) {
    if (!notice) return;
    notice.replaceChildren();
    notice.hidden = false;
    notice.append(document.createTextNode(message));
    if (link) {
      notice.append(document.createTextNode(" "));
      const anchor = document.createElement("a");
      anchor.href = link;
      anchor.textContent = link;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      notice.append(anchor);
    }
    notice.scrollIntoView({ behavior:"smooth", block:"nearest" });
  }
  async function getJson(path) {
    const response = await fetch(apiUrl(path), { headers:{ "Accept":"application/json" } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || "request_failed");
      error.status = response.status;
      throw error;
    }
    return data;
  }
  function formatDate(timestamp) {
    const date = new Date(Number(timestamp) * 1000);
    if (!Number.isFinite(date.getTime())) return "";
    return new Intl.DateTimeFormat(lang()==="fr"?"fr-FR":"en-GB", {
      dateStyle:"medium", timeStyle:"short"
    }).format(date);
  }
  function createMessage(author, label, content, answer) {
    const article = document.createElement("article");
    article.className = answer ? "answer-card" : "message-card";
    const head = document.createElement("div");
    head.className = "message-author";
    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden","true");
    avatar.textContent = answer ? "C&" : "V";
    const identity = document.createElement("span");
    const strong = document.createElement("strong");
    strong.textContent = author;
    const small = document.createElement("small");
    small.textContent = label;
    identity.append(strong,small);
    head.append(avatar,identity);
    const paragraph = document.createElement("p");
    paragraph.textContent = content;
    article.append(head,paragraph);
    return article;
  }
  function categoryLabel(category) {
    const labels = {
      installation:{fr:"Installation",en:"Installation"},
      usage:{fr:"Utilisation",en:"Usage"},
      compatibility:{fr:"Compatibilité",en:"Compatibility"},
      license:{fr:"Licence",en:"License"},
      other:{fr:"Autre",en:"Other"}
    };
    return labels[category]?.[lang()] || category || "";
  }
  function renderThread(topic, replies) {
    document.getElementById("threadTitle").textContent = topic.title || "";
    const category = categoryLabel(topic.category);
    document.getElementById("threadTool").textContent =
      (lang()==="fr"?"Outil concerné : ":"Tool: ") + (topic.toolName || "") +
      (category ? (lang()==="fr"?" · Catégorie : ":" · Category: ") + category : "");
    document.getElementById("threadDate").textContent = formatDate(topic.createdAt);
    const status = document.getElementById("threadStatus");
    status.textContent = replies.length
      ? (lang()==="fr"?"RÉPONSE PUBLIÉE":"ANSWER PUBLISHED")
      : (lang()==="fr"?"EN ATTENTE DE RÉPONSE":"AWAITING REPLY");
    const body = document.querySelector(".thread-body");
    body.replaceChildren(createMessage("Visiteur",lang()==="fr"?"Question publique":"Public question",topic.question,false));
    if (replies.length) {
      for (const reply of replies) {
        const card = createMessage("Click&Team",lang()==="fr"?"Réponse officielle":"Official reply",reply.message,true);
        const date = document.createElement("small");
        date.className = "thread-meta";
        date.textContent = formatDate(reply.createdAt);
        card.append(date);
        body.append(card);
      }
    } else {
      const empty = document.createElement("div");
      empty.className = "answer-empty";
      empty.textContent = msg("noReply");
      body.append(empty);
    }
  }
  async function loadTopic(publicId) {
    const data = await getJson("/topics/" + encodeURIComponent(publicId));
    renderThread(data.topic,data.replies || []);
    const url = new URL(window.location.href);
    url.searchParams.set("topic",publicId);
    window.history.replaceState(null,"",url.toString());
    document.querySelectorAll("#publicTopicList [data-topic]").forEach(button => {
      button.setAttribute("aria-pressed",String(button.dataset.topic===publicId));
    });
  }
  function handleTopicsLoadFailure() {
    const list = document.getElementById("publicTopicList");
    if (list) {
      const empty = document.createElement("p");
      empty.className = "answer-empty";
      empty.textContent = msg("loadError");
      list.replaceChildren(empty);
    }
    const topicCount = document.querySelector(".topic-count");
    if (topicCount) topicCount.textContent = "—";
    const count = document.querySelector('[data-i18n="publicCount"]');
    if (count) count.textContent = lang() === "en" ? "Discussions unavailable" : "Discussions indisponibles";
    const chip = document.querySelector('[data-i18n="publicDemoChip"]');
    if (chip) chip.textContent = lang() === "en" ? "UNAVAILABLE" : "INDISPONIBLE";
    const title = document.getElementById("threadTitle");
    if (title) title.textContent = msg("loadError");
    const body = document.querySelector(".thread-body");
    if (body) {
      const empty = document.createElement("p");
      empty.className = "answer-empty";
      empty.textContent = msg("loadError");
      body.replaceChildren(empty);
    }
    if (formSubmit) formSubmit.disabled = true;
  }
  async function loadTopics() {
    const data = await getJson("/topics");
    const items = data.topics || [];
    const list = document.getElementById("publicTopicList");
    list.replaceChildren();
    document.querySelector(".topic-count").textContent = String(items.length).padStart(2,"0");
    const count = document.querySelector('[data-i18n="publicCount"]');
    if (count) count.textContent = msg("publicCount",items.length);
    const liveChip = document.querySelector('[data-i18n="publicDemoChip"]');
    if (liveChip) liveChip.textContent = config.environment === "preview" ? msg("preview") : msg("live");
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "answer-empty";
      empty.textContent = msg("empty");
      list.append(empty);
      document.getElementById("threadTitle").textContent = msg("empty");
      document.querySelector(".thread-body").replaceChildren();
      document.querySelector(".public-preview-note")?.setAttribute("hidden","");
      return;
    }
    for (const item of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "topic-option";
      button.dataset.topic = item.publicId;
      button.setAttribute("aria-pressed","false");
      const title = document.createElement("span");
      title.className = "topic-option-title";
      title.textContent = item.title || "";
      const meta = document.createElement("span");
      meta.className = "topic-option-meta";
      const author = document.createElement("span");
      author.textContent = "Visiteur";
      const date = document.createElement("span");
      date.textContent = formatDate(item.createdAt);
      meta.append(author,date);
      const tool = document.createElement("span");
      tool.className = "topic-tool";
      tool.textContent = item.toolName || "";
      const category = document.createElement("span");
      category.className = "topic-tool";
      category.textContent = categoryLabel(item.category);
      const status = document.createElement("span");
      status.className = "topic-status " + (Number(item.replyCount)>0?"answered":"");
      status.textContent = Number(item.replyCount)>0
        ? (lang()==="fr"?"Répondu":"Answered")
        : (lang()==="fr"?"En attente":"Pending");
      button.append(title,meta,tool,category,status);
      button.addEventListener("click",() => loadTopic(item.publicId).catch(() => showNotice(msg("loadError"))));
      list.append(button);
    }
    const requested = new URLSearchParams(window.location.search).get("topic");
    const selected = items.find(item=>item.publicId===requested) || items[0];
    await loadTopic(selected.publicId);
    document.querySelector(".public-preview-note")?.setAttribute("hidden","");
  }
  const formSubmit = form?.querySelector('[type="submit"]');
  const antiSpamBox = document.getElementById("turnstile-container");
  const antiSpamStatus = document.getElementById("turnstileStatus");
  const siteKey = String(config.turnstileSiteKey || "").trim();
  const setTurnstileStatus = message => {
    if (!antiSpamStatus) return;
    antiSpamStatus.textContent = message || "";
    antiSpamStatus.hidden = !message;
  };
  let turnstileToken = "";
  let turnstileWidget = null;
  const submitFields = {
    tool:document.getElementById("toolName"),
    category:document.getElementById("topicCategory"),
    title:document.getElementById("questionTitle"),
    question:document.getElementById("questionText"),
    email:document.getElementById("visitorEmail"),
    emailConsent:document.getElementById("emailNotificationConsent"),
    publicConsent:document.getElementById("publicConsent")
  };
  const updateSubmitState = () => {
    if (!formSubmit) return;
    const emailValue = submitFields.email?.value.trim() || "";
    const emailConsentValid = emailValue
      ? Boolean(submitFields.emailConsent?.checked)
      : !submitFields.emailConsent?.checked;
    const fieldsValid = Boolean(
      submitFields.tool?.value.trim()
      && submitFields.category?.value
      && (submitFields.title?.value.trim().length || 0) >= 5
      && (submitFields.question?.value.trim().length || 0) >= 10
      && submitFields.publicConsent?.checked
      && emailConsentValid
      && (!emailValue || submitFields.email?.validity.valid)
    );
    formSubmit.disabled = !turnstileToken || !fieldsValid;
  };
  Object.values(submitFields).forEach(field => {
    field?.addEventListener("input", updateSubmitState);
    field?.addEventListener("change", updateSubmitState);
  });
  updateSubmitState();
  if (!siteKey) {
    if (antiSpamBox) antiSpamBox.textContent = msg("turnstileMissing");
    updateSubmitState();
  } else {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (!window.turnstile || !antiSpamBox) {
        setTurnstileStatus(msg("turnstileLoadError"));
        if (formSubmit) formSubmit.disabled = true;
        return;
      }
      try {
        antiSpamBox.replaceChildren();
        turnstileWidget = window.turnstile.render(antiSpamBox, {
          sitekey:siteKey,
          action:"forum_question",
          callback:(token)=>{ turnstileToken = token; setTurnstileStatus(""); updateSubmitState(); },
          "expired-callback":()=>{ turnstileToken=""; updateSubmitState(); setTurnstileStatus(msg("turnstileExpired")); },
          "error-callback":()=>{ turnstileToken=""; updateSubmitState(); setTurnstileStatus(msg("turnstileError")); }
        });
      } catch {
        setTurnstileStatus(msg("turnstileLoadError"));
        if (formSubmit) formSubmit.disabled = true;
      }
    };
    script.onerror = () => {
      setTurnstileStatus(msg("turnstileLoadError"));
      if (formSubmit) formSubmit.disabled = true;
    };
    document.head.append(script);
    if (formSubmit) formSubmit.disabled = true;
  }
  form?.addEventListener("submit",async event=>{
    event.preventDefault();
    event.stopImmediatePropagation();
    const tool = document.getElementById("toolName");
    const category = document.getElementById("topicCategory");
    const title = document.getElementById("questionTitle");
    const question = document.getElementById("questionText");
    const email = document.getElementById("visitorEmail");
    const emailConsent = document.getElementById("emailNotificationConsent");
    const publicConsent = document.getElementById("publicConsent");
    const website = document.getElementById("website");
    const emailValid = email.value.trim() ? emailConsent.checked : !emailConsent.checked;
    if (!tool.value.trim() || !category.value || title.value.trim().length<5
        || question.value.trim().length<10 || !publicConsent.checked
        || !emailValid || (email.value && !email.validity.valid)) {
      showNotice(email.value && !email.validity.valid?msg("emailInvalid"):msg("validation"));
      return;
    }
    if (!turnstileToken) {
      showNotice(msg("turnstileWaiting"));
      return;
    }
    if (formSubmit) formSubmit.disabled = true;
    try {
      const response = await fetch(apiUrl("/topics"), {
        method:"POST",
        headers:{"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify({
          toolName:tool.value.trim(),
          category:category.value,
          title:title.value.trim(),
          question:question.value.trim(),
          email:email.value.trim(),
          emailNotificationConsent:emailConsent.checked,
          publicConsent:publicConsent.checked,
          website:website.value,
          turnstileToken
        })
      });
      const data = await response.json().catch(()=>({}));
      if (!response.ok) {
        if (response.status===429 || data.error==="rate_limited") throw new Error("rate_limited");
        if (data.error==="anti_spam_check_failed") throw new Error("anti_spam_check_failed");
        throw new Error(data.error || "request_failed");
      }
      form.reset();
      turnstileToken="";
      if (window.turnstile && turnstileWidget!==null) window.turnstile.reset(turnstileWidget);
      const url = data.topic?.url || (data.topic?.publicId ? new URL("?topic="+encodeURIComponent(data.topic.publicId),window.location.href).toString() : "");
      showNotice(msg("success"),url);
      if (data.topic?.publicId) await loadTopics().then(()=>loadTopic(data.topic.publicId));
    } catch (error) {
      const key = error.message==="rate_limited"?"rateLimit":error.message==="anti_spam_check_failed"?"antiSpam":"generic";
      if (error.message==="rate_limited" || error.message==="anti_spam_check_failed") {
        turnstileToken="";
        if (window.turnstile && turnstileWidget!==null) window.turnstile.reset(turnstileWidget);
      }
      showNotice(msg(key));
    } finally {
      updateSubmitState();
    }
  },true);

  // Re-render API-backed list statuses after the language switcher updates the document language.
  document.querySelectorAll("[data-lang]").forEach(button => {
    button.addEventListener("click", () => {
      window.setTimeout(() => loadTopics().catch(() => { handleTopicsLoadFailure(); showNotice(msg("loadError")); }), 0);
    });
  });
  loadTopics().catch(()=>{ handleTopicsLoadFailure(); showNotice(msg("loadError")); });
})();