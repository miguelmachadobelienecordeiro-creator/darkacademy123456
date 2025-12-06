// ----------------- CONFIG FIREBASE -----------------
const firebaseConfig = {
  apiKey: "AIzaSyCkmqu60VH5bsHE4c8J0fZesiPGBFJprw0",
  authDomain: "dark-academy-dc5f4.firebaseapp.com",
  databaseURL: "https://dark-academy-dc5f4-default-rtdb.firebaseio.com",
  projectId: "dark-academy-dc5f4",
  storageBucket: "dark-academy-dc5f4.firebasestorage.app",
  messagingSenderId: "182340690460",
  appId: "1:182340690460:web:ee84ca564efb931a7535d9",
  measurementId: "G-66Q9VXG8CE"
};
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// ----------------- LOGIN -----------------
function login(){
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    if(!email || !password){
        alert("Preencha todos os campos!");
        return;
    }

    database.ref("users").once("value").then(snap=>{
        let loggedIn = false;
        snap.forEach(userSnap=>{
            const user = userSnap.val();
            if(user.email===email && user.password===password){
                loggedIn = true;
                localStorage.setItem("currentUser", userSnap.key);
                localStorage.setItem("currentNick", user.nick);
                window.location.href = "dashboard.html";
            }
        });
        if(!loggedIn){
            alert("Email ou senha incorretos!");
        }
    });
}

// ----------------- REGISTRO -----------------
function register(){
    const nick = document.getElementById("register-nick").value;
    const email = document.getElementById("register-email").value;
    const password = document.getElementById("register-password").value;

    if(!nick || !email || !password){
        alert("Preencha todos os campos!");
        return;
    }

    const userId = 'user_'+Date.now();

    database.ref("users/" + userId).set({
        nick: nick,
        email: email,
        password: password,
        profilePic: "default-profile.png",
        stats: {}
    }).then(()=>{
        alert("Cadastro realizado com sucesso!");
        localStorage.setItem("currentUser", userId);
        localStorage.setItem("currentNick", nick);
        window.location.href = "dashboard.html";
    }).catch((err)=>{
        alert("Erro ao cadastrar: "+err);
    });
}

// ----------------- DASHBOARD -----------------
let currentUserId = localStorage.getItem("currentUser");
let currentUserNick = localStorage.getItem("currentNick");
if(currentUserId && document.getElementById("welcome")){
    database.ref("users/" + currentUserId).once("value").then(snap=>{
        const user = snap.val();
        if(user){
            document.getElementById("welcome").innerText = `Bem-vindo, ${user.nick}`;
            document.getElementById("profile-pic").src = user.profilePic || "default-profile.png";
            updateRanking();
            loadPendingValidations();
        } else {
            localStorage.removeItem("currentUser");
            window.location.href = "index.html";
        }
    });
}

// ----------------- EDITAR PERFIL -----------------
function editProfile(){
    const newNick = prompt("Digite seu novo nick:", "");
    if(newNick){
        database.ref(`users/${currentUserId}/nick`).set(newNick).then(()=>{
            alert("Nick atualizado!");
            document.getElementById("welcome").innerText = `Bem-vindo, ${newNick}`;
            currentUserNick = newNick;
            updateRanking();
        });
    }

    const newPic = prompt("URL da nova foto de perfil:", "");
    if(newPic){
        database.ref(`users/${currentUserId}/profilePic`).set(newPic).then(()=>{
            document.getElementById("profile-pic").src = newPic;
            alert("Foto de perfil atualizada!");
        });
    }
}

// ----------------- MODOS -----------------
let currentMode = "bedwars";
let chattingWith = null;
const allowedVideoUsers = ["DARK","ARTHUR","60k"];
const modeContainer = document.getElementById("mode-container");
const rankingContainer = document.getElementById("ranking-container");

function showMode(mode){
    currentMode = mode;
    modeContainer.innerHTML="";

    const kills = document.createElement("input");
    kills.placeholder="Kills"; kills.id="stat-kills";

    const wins = document.createElement("input");
    wins.placeholder="Vitórias"; wins.id="stat-wins";
    if(mode==="fortnite" || mode==="freefire" || mode==="clashroyale") wins.style.display="none";

    const partidas = document.createElement("input");
    partidas.placeholder="Partidas"; partidas.id="stat-partidas";

    let serverInput=null;
    if(mode==="bedwars"){
        serverInput = document.createElement("select"); serverInput.id="stat-server";
        ["Hylex","Mush","Hypixel"].forEach(s=>{
            const option=document.createElement("option");
            option.value=s; option.text=s;
            serverInput.appendChild(option);
        });
    }

    // Inputs específicos Free Fire e Clash Royale
    if(mode==="freefire"){
        const dano = document.createElement("input"); dano.placeholder="Dano"; dano.id="stat-dano";
        const modoJogo = document.createElement("input"); modoJogo.placeholder="Modo de jogo"; modoJogo.id="stat-modo";
        kills.placeholder="Kills"; partidas.placeholder="Partidas";
        modeContainer.appendChild(kills);
        modeContainer.appendChild(partidas);
        modeContainer.appendChild(dano);
        modeContainer.appendChild(modoJogo);
    } else if(mode==="clashroyale"){
        const trofeus = document.createElement("input"); trofeus.placeholder="Troféus"; trofeus.id="stat-trofeus";
        modeContainer.appendChild(trofeus);
    } else {
        modeContainer.appendChild(kills);
        if(wins.style.display!=="none") modeContainer.appendChild(wins);
        modeContainer.appendChild(partidas);
        if(serverInput) modeContainer.appendChild(serverInput);
    }

    const video = document.createElement("input");
    video.placeholder="URL do vídeo"; video.id="stat-video";

    const submitBtn=document.createElement("button");
    submitBtn.innerText="Enviar"; submitBtn.onclick=()=>submitStats();

    modeContainer.appendChild(video);
    modeContainer.appendChild(submitBtn);
}

// ----------------- ENVIO DE STATS -----------------
function submitStats(){
    const kills = Number(document.getElementById("stat-kills")?.value)||0;
    const wins = Number(document.getElementById("stat-wins")?.value)||0;
    const partidas = Number(document.getElementById("stat-partidas")?.value)||0;
    const server = document.getElementById("stat-server")?.value||"";
    const videoURL = document.getElementById("stat-video")?.value||"";

    const dano = Number(document.getElementById("stat-dano")?.value)||0;
    const modoJogo = document.getElementById("stat-modo")?.value||"";
    const trofeus = Number(document.getElementById("stat-trofeus")?.value)||0;

    const pendingRef = database.ref(`pendingValidations/${currentMode}/${currentUserId}`);
    const newData = {
        nick: currentUserNick,
        kills,
        wins,
        partidas,
        server,
        video: videoURL,
        dano,
        modoJogo,
        trofeus
    };

    pendingRef.set(newData).then(()=>{
        alert("Stats enviados para validação!");
        modeContainer.innerHTML="";
    });
}

// ----------------- PENDENTES PARA VALIDAR -----------------
function loadPendingValidations(){
    if(!["DARK","ARTHUR","60k"].includes(currentUserNick)) return;

    let container=document.getElementById("validation-container");
    if(!container){
        container=document.createElement("div");
        container.id="validation-container";
        document.body.appendChild(container);
    }

    database.ref("pendingValidations").on("value",snap=>{
        container.innerHTML="<h2>Validações Pendentes</h2>";
        snap.forEach(modeSnap=>{
            const mode = modeSnap.key;
            modeSnap.forEach(userSnap=>{
                const data = userSnap.val();
                const div = document.createElement("div");
                div.style.background="#1a001a"; div.style.margin="5px"; div.style.padding="10px"; div.style.borderRadius="10px"; div.style.color="#fff";
                div.innerHTML=`
                    <strong>${data.nick}</strong> (${mode}) - Kills: ${data.kills}, Vitórias: ${data.wins}, Partidas: ${data.partidas} 
                    <button>Validar</button>
                    <button>Não Validar</button>
                    ${data.video ? `<a href="${data.video}" target="_blank">Vídeo</a>` : ""}
                `;
                const btnValidar = div.querySelector("button:first-of-type");
                btnValidar.onclick = ()=>{
                    database.ref(`users/${userSnap.key}/stats/${mode}`).set(data).then(()=>{
                        database.ref(`pendingValidations/${mode}/${userSnap.key}`).remove();
                        alert(`${data.nick} validado e atualizado no ranking!`);
                        notifyUser(data.nick,"validado");
                        updateRanking();
                    });
                };
                const btnNao = div.querySelector("button:last-of-type");
                btnNao.onclick = ()=>{
                    database.ref(`pendingValidations/${mode}/${userSnap.key}`).remove();
                    notifyUser(data.nick,"não validado");
                };
                container.appendChild(div);
            });
        });
    });
}

// ----------------- NOTIFICAÇÕES -----------------
function notifyUser(nick,status){
    if(nick===currentUserNick){
        const notif = document.createElement("div");
        notif.classList.add("notification");
        notif.innerText = status==="validado" ? "Seu stat foi validado!" : "Seu stat não foi validado!";
        document.body.appendChild(notif);
        setTimeout(()=>notif.remove(),4000);
    }
}

// ----------------- RANKING -----------------
let chatListener=null;

function updateRanking(){
    if(!rankingContainer) return;
    rankingContainer.innerHTML="";

    database.ref("users").once("value").then(snap=>{
        const users=[];
        snap.forEach(u=>{
            const userData = u.val();
            const stats = userData.stats ? userData.stats[currentMode] : null;
            if(stats) users.push({nick:userData.nick, id:u.key, stats, profilePic:userData.profilePic||"default-profile.png"});
        });

        users.sort((a,b)=>b.stats.kills - a.stats.kills);
        users.slice(0,100).forEach((u,index)=>{
            const div=document.createElement("div");
            div.classList.add("rank-card");
            div.innerHTML=`
                <div class="rank-number">#${index+1}</div>
                <img class="rank-pic" src="${u.profilePic}" alt="Foto">
                <div class="rank-info">
                    <span>${u.nick}</span>
                    <span>Kills: ${u.stats.kills}</span>
                    <span>Vitórias: ${u.stats.wins}</span>
                    <span>Partidas: ${u.stats.partidas}</span>
                </div>
            `;

            // Botão remover do rank para usuários específicos
            if(["DARK","ARTHUR","60k"].includes(currentUserNick)){
                const removeBtn = document.createElement("button");
                removeBtn.innerText = "Remover do Rank";
                removeBtn.classList.add("btn","futuristic-btn");
                removeBtn.style.marginLeft="10px";
                removeBtn.onclick = () => {
                    if(confirm(`Deseja remover ${u.nick} do ranking?`)){
                        database.ref(`users/${u.id}/stats/${currentMode}`).remove().then(()=>{
                            alert(`${u.nick} removido do ranking!`);
                            updateRanking();
                        });
                    }
                };
                div.appendChild(removeBtn);
            }

            div.onclick = ()=> openChat(u.id,u.nick);
            rankingContainer.appendChild(div);
        });
    });
}

// ----------------- CHAT -----------------
function openChat(userId,nick){
    chattingWith=userId;
    document.getElementById("chat-with").innerText=nick;
    document.getElementById("chat-container").style.display="flex";

    if(chatListener) chatListener.off();

    const messagesDiv=document.getElementById("chat-messages");
    chatListener=database.ref(`chats/${currentUserId}/${chattingWith}`);
    chatListener.on("value",snap=>{
        messagesDiv.innerHTML="";
        snap.forEach(s=>{
            const m=s.val();
            const div=document.createElement("div");
            div.innerText=`${m.from===currentUserId ? "Você" : "Outro"}: ${m.text}`;
            messagesDiv.appendChild(div);
        });
        messagesDiv.scrollTop=messagesDiv.scrollHeight;
    });
}

function closeChat(){
    if(chatListener) chatListener.off();
    chattingWith=null;
    document.getElementById("chat-container").style.display="none";
}

function sendMessage(){
    const msgInput=document.getElementById("chat-input");
    if(!chattingWith || msgInput.value==="") return;
    const msg={from:currentUserId,text:msgInput.value,timestamp:Date.now()};
    database.ref(`chats/${currentUserId}/${chattingWith}`).push(msg);
    database.ref(`chats/${chattingWith}/${currentUserId}`).push(msg);
    msgInput.value="";
}
