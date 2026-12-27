(() => {
  const config = window.CLICKTEAM_FORUM_CONFIG || {};
  const apiBase = String(config.apiBaseUrl || "").trim().replace(/\/+$/, "");
  const loginPanel = document.getElementById("adminLoginPanel");
  const workspace = document.getElementById("adminWorkspace");
  const loginForm = document.getElementById("adminLoginForm");
  const loginNotice = document.getElementById("adminLoginNotice");
  const loginButton = document.getElementById("adminLoginSubmit");
  const sessionBadge = document.getElementById("adminSessionBadge");
  const logoutButton = document.getElementById("adminLogout");
  const language = "fr";
  let sessionToken = null;
  let activeTopicId = null;
  let activeTopic = null;
  let topicList = [];

  const labels = {
    configuration:"L'API du forum n'est pas encore configurée. La page reste fermée.",
    loginFailed:"Connexion impossible. Vérifiez le mot de passe ou réessayez plus tard.",
    connectionFailed:"Le service est momentanément indisponible. Réessayez plus tard.",
    noTopics:"Aucune discussion à afficher.",
    selectTopic:"Sélectionnez une question dans la liste.",
    noEmail:"Aucune adresse e-mail fournie pour cette question.",
    emailOn:"Notification e-mail activée. Adresse privée et masquée.",
    emailOff:"Pas de notification e-mail. Aucune adresse enregistrée.",
    replyEmpty:"Rédigez une réponse avant de la publier.",
    replyFailed:"La réponse n'a pas pu être publiée.",
    replySuccess:"Réponse publiée.",
    hideConfirm:"Masquer ce sujet de l'espace public ?",
    restoreConfirm:"Rendre ce sujet de nouveau public ?",
    deleteConfirm:"Supprimer définitivement ce sujet et ses données privées ? Cette action est irréversible.",
    deletePrivateContactConfirm:"Supprimer définitivement l'adresse e-mail privée de ce visiteur ? La discussion publique sera conservée. Une notification déjà transmise à Brevo ne peut pas être rappelée.",
    privateContactDeleted:"Adresse e-mail privée supprimée. La discussion publique est conservée.",
    privateContactDeleteFailed:"Impossible de supprimer l'adresse e-mail privée.",
    hidden:"SUJET MASQUÉ",
    published:"SUJET PUBLIC",
    pending:"À RÉPONDRE",
    answered:"RÉPONSE PUBLIÉE",
    unknown:"ÉTAT INCONNU"
  };
  const apiUrl = path => apiBase + "/api" + path;
  function showLoginNotice(message, isError) {
    loginNotice.textContent = message;
    loginNotice.classList.toggle("is-error",Boolean(isError));
    loginNotice.hidden = false;
  }
  function showStatus(message, isError) {
    const target = document.getElementById("adminSettings");
    target.textContent = message;
    target.classList.toggle("is-error",Boolean(isError));
  }
  async function parseResponse(response) {
    const data = await response.json().catch(()=>({}));
    if (response.status === 401 && sessionToken) {
      await endSession(false);
      throw new Error("unauthorized");
    }
    if (!response.ok) throw new Error(data.error || "request_failed");
    return data;
  }
  async function apiFetch(path, options) {
    if (!sessionToken) throw new Error("unauthorized");
    const headers = new Headers(options?.headers || {});
    headers.set("Authorization","Bearer " + sessionToken);
    if (options?.body) headers.set("Content-Type","application/json");
    const response = await fetch(apiUrl(path),{...(options||{}),headers});
    return parseResponse(response);
  }
  function formatDate(timestamp) {
    const date = new Date(Number(timestamp)*1000);
    if (!Number.isFinite(date.getTime())) return "—";
    return new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short"}).format(date);
  }
  function categoryLabel(category) {
    return ({
      installation:"Installation",
      usage:"Utilisation",
      compatibility:"Compatibilité",
      license:"Licence",
      other:"Autre"
    })[category] || category || "—";
  }
  function makeText(tag,className,value) {
    const node=document.createElement(tag);
    if(className) node.className=className;
    node.textContent=value || "";
    return node;
  }
  function renderTopicList() {
    const list=document.getElementById("adminTopicList");
    const count=document.getElementById("adminListCount");
    list.replaceChildren();
    count.textContent=topicList.length+" SUJET"+(topicList.length>1?"S":"");
    if(!topicList.length){
      list.append(makeText("p","admin-footnote",labels.noTopics));
      return;
    }
    for(const topic of topicList){
      const button=document.createElement("button");
      button.type="button";
      button.className="admin-topic-button";
      button.dataset.topic=topic.publicId;
      button.setAttribute("aria-pressed",String(topic.publicId===activeTopicId));
      const state=makeText("span","admin-topic-state",topic.status==="hidden"?"MASQUÉ":(Number(topic.replyCount)>0?labels.answered:labels.pending));
      if(Number(topic.replyCount)>0) state.classList.add("done");
      if(topic.status==="hidden") state.classList.add("is-hidden");
      const title=makeText("strong","",topic.title);
      const meta=makeText("small","", "Visiteur · "+formatDate(topic.createdAt));
      const tag=makeText("span","admin-topic-tag",topic.toolName);
      button.append(state,title,meta,tag);
      button.addEventListener("click",()=>loadTopic(topic.publicId));
      list.append(button);
    }
  }
  function updateStats() {
    const publicTopics=topicList.filter(topic=>topic.status==="published");
    document.getElementById("statTopicsCount").textContent=String(publicTopics.length);
    document.getElementById("statPendingCount").textContent=String(publicTopics.filter(topic=>Number(topic.replyCount)===0).length);
    document.getElementById("statRepliesCount").textContent=String(publicTopics.reduce((sum,topic)=>sum+Number(topic.replyCount||0),0));
  }
  async function loadTopics(keepSelection) {
    const data=await apiFetch("/admin/topics?status=all");
    topicList=data.topics||[];
    updateStats();
    renderTopicList();
    const target=keepSelection && topicList.some(t=>t.publicId===activeTopicId)
      ? activeTopicId
      : (topicList[0]?.publicId || null);
    if(target) await loadTopic(target);
    else clearDetail();
  }
  function clearDetail() {
    activeTopicId=null;
    activeTopic=null;
    document.getElementById("adminThreadTitle").textContent=labels.noTopics;
    document.getElementById("adminToolName").textContent="Outil concerné : —";
    document.getElementById("adminCreated").textContent="—";
    document.getElementById("adminDetailStatus").textContent="—";
    document.getElementById("adminStateChip").textContent="—";
    document.getElementById("adminConversation").replaceChildren(makeText("p","admin-footnote",labels.noTopics));
    document.getElementById("adminEmailEnabled").textContent=labels.noEmail;
    document.getElementById("adminDeletePrivateContact").hidden=true;
    document.getElementById("adminReplyText").value="";
    document.getElementById("adminReplyText").disabled=true;
    document.getElementById("adminHideTopic").disabled=true;
    document.getElementById("adminDeleteTopic").disabled=true;
    document.getElementById("adminPreviewReply").disabled=true;
    document.getElementById("adminPublishReply").disabled=true;
  }
  function appendAdminMessage(container,author,caption,initial,answer){
    const article=document.createElement("article");
    article.className="admin-message" + (answer?" admin-answer":"");
    const head=document.createElement("div");
    head.className="admin-message-head";
    const avatar=makeText("span","admin-message-avatar",initial);
    const identity=document.createElement("span");
    identity.append(makeText("strong","",author),makeText("small","",caption));
    head.append(avatar,identity);
    article.append(head);
    if(answer){
      const body=makeText("p","",caption==="Réponse Click&Team"?"": "");
      body.textContent=answer;
      article.append(body);
    }else{
      article.append(makeText("p","",caption));
    }
    container.append(article);
  }
  async function loadTopic(publicId) {
    activeTopicId=publicId;
    const data=await apiFetch("/admin/topics/"+encodeURIComponent(publicId));
    activeTopic=data.topic;
    document.querySelectorAll("#adminTopicList [data-topic]").forEach(button=>{
      button.setAttribute("aria-pressed",String(button.dataset.topic===publicId));
    });
    document.getElementById("adminThreadTitle").textContent=data.topic.title||"";
    document.getElementById("adminToolName").textContent="Outil concerné : "+(data.topic.toolName||"—")+" · "+categoryLabel(data.topic.category);
    document.getElementById("adminCreated").textContent="Créé le "+formatDate(data.topic.createdAt);
    const replyCount=(data.replies||[]).length;
    const status=data.topic.status==="hidden"?"hidden":(replyCount>0?"answered":"pending");
    const statusLabel=labels[status]||labels.unknown;
    document.getElementById("adminDetailStatus").textContent=statusLabel;
    document.getElementById("adminStateChip").textContent=statusLabel;
    const conversation=document.getElementById("adminConversation");
    conversation.replaceChildren();
    const question=document.createElement("article");
    question.className="admin-message";
    const qhead=document.createElement("div");
    qhead.className="admin-message-head";
    const avatar=makeText("span","admin-message-avatar","V");
    const identity=document.createElement("span");
    identity.append(makeText("strong","","Visiteur"),makeText("small","","Question publique"));
    qhead.append(avatar,identity);
    question.append(qhead,makeText("p","",data.topic.question));
    conversation.append(question);
    for(const reply of data.replies||[]){
      const article=document.createElement("article");
      article.className="admin-message admin-answer";
      const head=document.createElement("div");
      head.className="admin-message-head";
      const replyAvatar=makeText("span","admin-message-avatar","C&");
      const replyIdentity=document.createElement("span");
      replyIdentity.append(makeText("strong","","Click&Team"),makeText("small","","Réponse publiée · "+formatDate(reply.createdAt)));
      head.append(replyAvatar,replyIdentity);
      article.append(head,makeText("p","",reply.message));
      conversation.append(article);
    }
    document.getElementById("adminEmailEnabled").textContent=data.topic.notificationEnabled?labels.emailOn:labels.emailOff;
    document.getElementById("adminDeletePrivateContact").hidden=!data.topic.privateContactExists;
    document.getElementById("adminReplyText").value="";
    document.getElementById("adminReplyText").disabled=data.topic.status!=="published";
    const isHidden=data.topic.status==="hidden";
    document.getElementById("adminHideTopic").textContent=isHidden?"RÉTABLIR":"MASQUER";
    document.getElementById("adminHideTopic").disabled=false;
    document.getElementById("adminDeleteTopic").disabled=false;
    document.getElementById("adminPreviewReply").disabled=data.topic.status!=="published";
    document.getElementById("adminPublishReply").disabled=data.topic.status!=="published";
    document.getElementById("adminReplyPreview").hidden=true;
  }
  async function endSession(callApi) {
    const token=sessionToken;
    sessionToken=null;
    activeTopicId=null;
    activeTopic=null;
    if(callApi && token){
      try{
        await fetch(apiUrl("/admin/session"),{
          method:"DELETE",
          headers:{"Authorization":"Bearer "+token}
        });
      }catch(_){}
    }
    workspace.hidden=true;
    loginPanel.hidden=false;
    logoutButton.hidden=true;
    sessionBadge.textContent="CONNEXION REQUISE";
    document.getElementById("adminPassword").value="";
    document.getElementById("adminLoginSubmit").disabled=!apiBase;
    showLoginNotice(apiBase?"Vous êtes déconnecté.":"L'API n'est pas encore configurée.",false);
  }

  loginForm.addEventListener("submit",async event=>{
    event.preventDefault();
    event.stopImmediatePropagation();
    document.getElementById("adminDeletePrivateContact").addEventListener("click",async()=>{
    if(!activeTopicId||!activeTopic||!activeTopic.privateContactExists)return;
    if(!window.confirm(labels.deletePrivateContactConfirm))return;
    const button=document.getElementById("adminDeletePrivateContact");
    button.disabled=true;
    try{
      await apiFetch("/admin/topics/"+encodeURIComponent(activeTopicId)+"/private-contact",{method:"DELETE"});
      await loadTopics(true);
      showStatus(labels.privateContactDeleted,false);
    }catch(_){
      showStatus(labels.privateContactDeleteFailed,true);
    }finally{
      button.disabled=!activeTopic?.privateContactExists;
    }
  });

  if(!apiBase){showLoginNotice(labels.configuration,true);return;}
    const password=document.getElementById("adminPassword").value;
    if(password.length<14){showLoginNotice("Le mot de passe doit comporter au moins 14 caractères.",true);return;}
    loginButton.disabled=true;
    showLoginNotice("Connexion en cours…",false);
    try{
      const response=await fetch(apiUrl("/admin/session"),{
        method:"POST",
        headers:{"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify({password})
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok || !data.token) throw new Error(data.error||"login_failed");
      sessionToken=data.token; // Memory only. Never persist in web storage.
      document.getElementById("adminPassword").value="";
      loginPanel.hidden=true;
      workspace.hidden=false;
      logoutButton.hidden=false;
      sessionBadge.textContent="SESSION PROTÉGÉE";
      await loadTopics(false);
      showStatus("Session ouverte. Les adresses e-mail restent privées.",false);
    }catch(error){
      if(sessionToken){
        await endSession(true);
      }else{
        workspace.hidden=true;
        loginPanel.hidden=false;
        logoutButton.hidden=true;
        sessionBadge.textContent="CONNEXION REQUISE";
      }
      sessionToken=null;
      showLoginNotice(error.message==="invalid_credentials"?"Mot de passe incorrect.":labels.loginFailed,true);
    }finally{
      loginButton.disabled=!apiBase;
    }
  });

  logoutButton.addEventListener("click",()=>endSession(true));
  document.getElementById("adminPreviewReply").addEventListener("click",()=>{
    const reply=document.getElementById("adminReplyText").value.trim();
    const preview=document.getElementById("adminReplyPreview");
    preview.hidden=false;
    preview.textContent=reply?("Aperçu uniquement — cette réponse n'a pas été publiée :\n\n"+reply):labels.replyEmpty;
  });
  document.getElementById("adminPublishReply").addEventListener("click",async()=>{
    if(!activeTopicId)return;
    const message=document.getElementById("adminReplyText").value.trim();
    if(!message){showStatus(labels.replyEmpty,true);return;}
    const button=document.getElementById("adminPublishReply");
    button.disabled=true;
    try{
      await apiFetch("/admin/topics/"+encodeURIComponent(activeTopicId)+"/replies",{
        method:"POST",body:JSON.stringify({message})
      });
      await loadTopics(true);
      showStatus(labels.replySuccess,false);
    }catch(_){showStatus(labels.replyFailed,true);}
    finally{button.disabled=activeTopic?.status!=="published";}
  });
  document.getElementById("adminHideTopic").addEventListener("click",async()=>{
    if(!activeTopicId||!activeTopic)return;
    const next=activeTopic.status==="hidden"?"published":"hidden";
    if(!window.confirm(next==="hidden"?labels.hideConfirm:labels.restoreConfirm))return;
    try{
      await apiFetch("/admin/topics/"+encodeURIComponent(activeTopicId),{
        method:"PATCH",body:JSON.stringify({status:next})
      });
      await loadTopics(true);
      showStatus("État du sujet mis à jour.",false);
    }catch(_){showStatus("Impossible de modifier l'état du sujet.",true);}
  });
  document.getElementById("adminDeleteTopic").addEventListener("click",async()=>{
    if(!activeTopicId||!window.confirm(labels.deleteConfirm))return;
    try{
      await apiFetch("/admin/topics/"+encodeURIComponent(activeTopicId),{method:"DELETE"});
      activeTopicId=null;
      await loadTopics(false);
      showStatus("Sujet supprimé.",false);
    }catch(_){showStatus("Impossible de supprimer ce sujet.",true);}
  });

  if(!apiBase){
    loginButton.disabled=true;
    showLoginNotice(labels.configuration,false);
  }else{
    loginButton.disabled=false;
    showLoginNotice("Connectez-vous pour accéder au tableau de bord.",false);
  }
})();