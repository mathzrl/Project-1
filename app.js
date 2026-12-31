/* State variables */
let allDuels = [];
let currentSeries = [];
let currentIndex = 0;
let userChoices = [];

/* DOM Elements */
const homeScreen = document.getElementById('home-screen');
const gameScreen = document.getElementById('game-screen');
const endScreen = document.getElementById('end-screen');

const startBtn = document.getElementById('start-btn');
const nextBtn = document.getElementById('next-btn');
const replayBtn = document.getElementById('replay-btn');
const copyBtn = document.getElementById('copy-btn');

const progressText = document.getElementById('progress-text');
const progressFill = document.getElementById('progress-fill');
const questionBox = document.getElementById('question-box');

const btnA = document.getElementById('btn-a');
const btnB = document.getElementById('btn-b');
const textA = document.getElementById('text-a');
const textB = document.getElementById('text-b');
const barA = document.getElementById('bar-a');
const barB = document.getElementById('bar-b');
const pctAVal = document.getElementById('pct-a-val');
const pctBVal = document.getElementById('pct-b-val');
const labelAStat = document.getElementById('label-a-stat');
const labelBStat = document.getElementById('label-b-stat');

const feedbackContainer = document.getElementById('feedback-container');
const feedbackPunchline = document.getElementById('feedback-punchline');

const globalProfileCard = document.getElementById('global-profile-card');
const ghostRecapBox = document.getElementById('ghost-recap-box');
const recapList = document.getElementById('recap-list');
const toast = document.getElementById('toast');

async function loadDuels() {
    try {
        const response = await fetch('data/duels.json');
        if (!response.ok) throw new Error('Erreur de chargement du JSON');
        allDuels = await response.json();
    } catch (err) {
        console.error('Impossible de charger les duels:', err);
        questionBox.textContent = "Erreur de chargement des duels. Vérifiez que vous lancez via un serveur local.";
    }
}

function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function getStatLabel(pct) {
    if (pct >= 55) return "Majoritaire";
    if (pct <= 45) return "Minoritaire";
    return "Serré";
}

function startSeries() {
    if (!allDuels || allDuels.length === 0) {
        alert("Les duels ne sont pas encore chargés !");
        return;
    }

    let seenIds = JSON.parse(localStorage.getItem('clashh_seen_ids') || '[]');
    let unseenDuels = allDuels.filter(d => !seenIds.includes(d.id));

    if (unseenDuels.length < 5) {
        seenIds = [];
        unseenDuels = [...allDuels];
    }

    const shuffled = shuffle(unseenDuels);
    currentSeries = shuffled.slice(0, 5);
    currentIndex = 0;
    userChoices = [];

    const newSeenIds = [...seenIds, ...currentSeries.map(d => d.id)];
    localStorage.setItem('clashh_seen_ids', JSON.stringify(newSeenIds));

    homeScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');

    loadDuelCard();
}




function loadDuelCard() {
    const duel = currentSeries[currentIndex];
    
    feedbackContainer.classList.add('hidden');
    nextBtn.classList.add('hidden');
    
    btnA.classList.remove('revealed', 'selected', 'unselected');
    btnB.classList.remove('revealed', 'selected', 'unselected');
    
    btnA.disabled = false;
    btnB.disabled = false;

    progressText.textContent = `Duel ${currentIndex + 1} / 5`;
    progressFill.style.width = `${((currentIndex) / 5) * 100}%`;
    questionBox.textContent = duel.question;
    textA.textContent = duel.optionA;
    textB.textContent = duel.optionB;
}

function makeChoice(choice) {
    const duel = currentSeries[currentIndex];
    const pctA = duel.pctA;
    const pctB = 100 - pctA;

    userChoices.push({
        id: duel.id,
        question: duel.question,
        choice: choice === 'A' ? duel.optionA : duel.optionB,
        chosenSide: choice,
        badge: duel.badge,
        pctA: pctA,
        pctB: pctB
    });

    btnA.disabled = true;
    btnB.disabled = true;
    btnA.classList.add('revealed');
    btnB.classList.add('revealed');

    if (choice === 'A') {
        btnA.classList.add('selected');
        btnB.classList.add('unselected');
    } else {
        btnB.classList.add('selected');
        btnA.classList.add('unselected');
    }

    pctAVal.textContent = `${pctA}%`;
    pctBVal.textContent = `${pctB}%`;
    barA.style.width = `${pctA}%`;
    barB.style.width = `${pctB}%`;

    labelAStat.textContent = getStatLabel(pctA);
    labelBStat.textContent = getStatLabel(pctB);

    const fullPunchline = choice === 'A' ? duel.punchlineA : duel.punchlineB;
    // Punchline ultra-courte (max 8 mots)
    const words = fullPunchline ? fullPunchline.trim().split(/\s+/) : [];
    const shortPunchline = words.length > 8 ? words.slice(0, 8).join(' ') + '…' : (fullPunchline || '');

    if (shortPunchline) {
        feedbackPunchline.textContent = shortPunchline;
        feedbackContainer.classList.remove('hidden');
    } else {
        feedbackContainer.classList.add('hidden');
    }
    
    nextBtn.classList.remove('hidden');

    progressFill.style.width = `${((currentIndex + 1) / 5) * 100}%`;
}

function handleNext() {
    currentIndex++;
    if (currentIndex < 5) {
        loadDuelCard();
    } else {
        showEndScreen();
    }
}

function getGhostChoice(duel) {
    const hash = (duel.id * 2654435761) % 100;
    return hash < duel.pctA ? 'A' : 'B';
}

function calculateGlobalProfile() {
    const badgeCounts = {};
    userChoices.forEach(item => {
        badgeCounts[item.badge] = (badgeCounts[item.badge] || 0) + 1;
    });

    let topBadge = "Pragmatique";
    let maxCount = -1;
    for (const [badge, count] of Object.entries(badgeCounts)) {
        if (count > maxCount) {
            maxCount = count;
            topBadge = badge;
        }
    }

    const profiles = {
        "Mauvaise foi assumée": {
            name: "L'Avocat du Diable de Mauvaise Foi",
            desc: "Vous assumez pleinement vos contradictions et vos choix les plus discutables avec brio."
        },
        "Pragmatique": {
            name: "Le Pragmatique Efficace",
            desc: "Les pieds sur terre, vous tranchez toujours avec bon sens et pragmatisme redoutable."
        },
        "Zéro filtre": {
            name: "L'Esprit Libre sans Filtre",
            desc: "Aucun tabou, aucune concession : vous vivez vos duels à 100% selon vos envies."
        }
    };

    return profiles[topBadge] || {
        name: "Le Stratège du Quotidien",
        desc: "Un profil équilibré et imprévisible qui navigue avec aisance entre toutes les situations."
    };
}

let lastCompatibilityScore = 0;
let lastDivergencesCount = 0;

function showEndScreen() {
    gameScreen.classList.add('hidden');
    endScreen.classList.remove('hidden');

    const profile = calculateGlobalProfile();
    globalProfileCard.innerHTML = `
        <span class="profile-title">Profil Global</span>
        <span class="profile-name">${profile.name}</span>
        <span class="profile-desc">${profile.desc}</span>
    `;

    let matches = 0;
    let divergences = [];
    let pillsHtml = `<div class="ghost-badges-row">`;

    userChoices.forEach((item, index) => {
        const duel = currentSeries[index];
        const ghostChoice = getGhostChoice(duel);
        if (item.chosenSide === ghostChoice) {
            matches++;
            pillsHtml += `<span class="ghost-pill match" title="Duel #${index + 1}: Accord">✓</span>`;
        } else {
            const ghostChoiceText = ghostChoice === 'A' ? duel.optionA : duel.optionB;
            divergences.push(`Duel #${index + 1} (${duel.question}) : Vous avez choisi <b>${item.choice}</b> vs Ghost <b>${ghostChoiceText}</b>`);
            pillsHtml += `<span class="ghost-pill diff" title="Duel #${index + 1}: Écart">✕</span>`;
        }
    });
    pillsHtml += `</div>`;

    lastCompatibilityScore = matches;
    lastDivergencesCount = divergences.length;

    let ghostHtml = `
        <div class="ghost-header">
            <span>👻 Adversaire Ghost (Compatibilité : ${matches} / 5)</span>
            ${pillsHtml}
        </div>
    `;
    if (divergences.length > 0) {
        ghostHtml += `<div class="ghost-divergences"><b>Divergences notables :</b><br>` + divergences.join('<br>') + `</div>`;
    } else {
        ghostHtml += `<div class="ghost-divergences">Impressionnant ! Vous avez eu exactement les mêmes choix que Ghost sur tous les duels !</div>`;
    }
    ghostRecapBox.innerHTML = ghostHtml;

    recapList.innerHTML = '';
    userChoices.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'recap-item';
        div.innerHTML = `
            <span class="recap-question">#${index + 1} - ${item.question}</span>
            <span class="recap-choice">👉 ${item.choice}</span>
        `;
        recapList.appendChild(div);
    });

    const history = JSON.parse(localStorage.getItem('clashh_history') || '[]');
    history.push({
        date: new Date().toISOString(),
        choices: userChoices,
        compatibility: matches
    });
    localStorage.setItem('clashh_history', JSON.stringify(history));
}

function copySummary() {
    let text = `💥 Mes choix sur Clashh (Score Ghost : ${lastCompatibilityScore}/5) :\n`;
    userChoices.forEach((item, index) => {
        text += `${index + 1}. ${item.question} ➔ ${item.choice}\n`;
    });
    text += `\nProfil : ${globalProfileCard.querySelector('.profile-name').textContent}\nEt toi, t'aurais choisi quoi ?`;

    navigator.clipboard.writeText(text).then(() => {
        showToast();
    }).catch(err => {
        console.error('Erreur lors de la copie :', err);
    });
}

function showToast() {
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

startBtn.addEventListener('click', startSeries);
btnA.addEventListener('click', () => makeChoice('A'));
btnB.addEventListener('click', () => makeChoice('B'));
nextBtn.addEventListener('click', handleNext);
replayBtn.addEventListener('click', startSeries);
copyBtn.addEventListener('click', copySummary);

loadDuels();


function showEndScreen() {
    gameScreen.classList.add('hidden');
    endScreen.classList.remove('hidden');

    recapList.innerHTML = '';
    userChoices.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'recap-item';
        div.innerHTML = `
            <span class="recap-question">#${index + 1} - ${item.question}</span>
            <span class="recap-choice">👉 ${item.choice}</span>
        `;
        recapList.appendChild(div);
    });

    const history = JSON.parse(localStorage.getItem('duelizz_history') || '[]');
    history.push({
        date: new Date().toISOString(),
        choices: userChoices
    });
    localStorage.setItem('duelizz_history', JSON.stringify(history));
}

function copySummary() {
    let text = "🔥 Mes choix sur Duelizz :\n";
    userChoices.forEach((item, index) => {
        text += `${index + 1}. ${item.question} ➔ ${item.choice}\n`;
    });
    text += "\nEt toi, t'aurais choisi quoi ?";

    navigator.clipboard.writeText(text).then(() => {
        showToast();
    }).catch(err => {
        console.error('Erreur lors de la copie :', err);
    });
}

function showToast() {
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

startBtn.addEventListener('click', startSeries);
btnA.addEventListener('click', () => makeChoice('A'));
btnB.addEventListener('click', () => makeChoice('B'));
nextBtn.addEventListener('click', handleNext);
replayBtn.addEventListener('click', startSeries);
copyBtn.addEventListener('click', copySummary);

loadDuels();
