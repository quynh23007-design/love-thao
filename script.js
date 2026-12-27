const DEFAULT_CONFIG = {
  from: "anh",
  to: "Thảo",
  passcode: "1806",
  padlockFace: "assets/images/nguoi-thuong.jpg",
  songTitle: "Giải Cứu Thế Giới",
  songTitle2: "em khác gì hoa",
  songArtist: "Dành tặng em",
  quote: "Bạn vẫn còn rất nhiều thời gian để trở thành phiên bản bạn mong muốn.",
  letter:
  "Gửi Thảo,\n\nAnh biết hiện tại giữa hai đứa mình vẫn chưa có một danh xưng rõ ràng nào cả, và có lẽ em cũng cần thêm thời gian để lắng nghe cảm xúc của chính mình. Anh viết những dòng này không phải để tạo thêm áp lực hay thúc giục em phải đưa ra câu trả lời ngay lúc này.\n\nAnh chỉ muốn nói với em rằng, dù bây giờ chúng ta chưa là gì của nhau, anh vẫn luôn trân trọng từng cuộc trò chuyện, từng nụ cười và cả những khoảnh khắc bình thường nhất khi có em. Cảm giác được quan tâm em, được lắng nghe những câu chuyện nhỏ bé mỗi ngày của em — với anh đã là một điều rất ấm áp rồi.\n\nEm cứ sống chậm lại, cứ làm những điều em thích và cứ cho bản thân đủ thời gian để cảm nhận mọi thứ theo cách em thấy bình yên nhất. Còn anh, anh sẽ không đi đâu vội cả. Anh vẫn luôn ở ngay đây — kiên nhẫn, chân thành và dịu dàng — chờ đến ngày em thật sự sẵn sàng mở lòng.\n\nDù sau này câu trả lời của em có ra sao, anh vẫn luôn mong em mỗi ngày đều vui vẻ, được yêu thương đúng cách và giữ nụ cười thật rạng rỡ nhé. Cảm ơn Thảo vì đã xuất hiện và trở thành một điều thật đặc biệt trong những ngày bình thường của anh.",
  photos: [
    { src: "assets/images/photo1.jpg", caption: "Chiều cà phê đầy nắng 🌼" },
    { src: "assets/images/photo2.jpg", caption: "Bầu trời lúc hoàng hôn 🌙" },
    { src: "assets/images/photo3.jpg", caption: "Bó tulip vàng & lá thư ✉️" },
    { src: "assets/images/photo4.jpg", caption: "Buổi tối dưới ánh đèn ✨" }
  ],
  cupidExtraPhoto: {
    src: "assets/images/photo5.jpg",
    caption: "cuteee"
  }
};

const SONG_FILES = ["assets/music/bai1.mp3", "assets/music/bai2.mp3"];
const realAudio = new Audio(SONG_FILES[0]);
realAudio.loop = true;

let state = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
try {
  const saved = localStorage.getItem("flower_bloom_scrapbook_v1");
  if (saved) {
    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === "object") {
      state = Object.assign({}, state, parsed);
      if (!Array.isArray(state.photos) || state.photos.length !== 4) {
        state.photos = JSON.parse(JSON.stringify(DEFAULT_CONFIG.photos));
      }
    }
  }
} catch (e) {}

let enteredCode = "", isUnlocking = false, isPlaying = false, currentSongIdx = 0;
let audioCtx = null, petalInterval = null, noClickCount = 0, isOpeningLetter = false;

const loadingScreen = document.getElementById("loading-screen");
const lockScreen = document.getElementById("lock-screen");
const questionScreen = document.getElementById("question-screen");
const questionSub = document.getElementById("question-sub");
const btnYes = document.getElementById("btn-yes");
const btnNo = document.getElementById("btn-no");
const floralTransition = document.getElementById("floral-transition");
const scrapbookScreen = document.getElementById("scrapbook-screen");
const padlockImg = document.getElementById("padlock-img");
const lockSubtitle = document.getElementById("lock-subtitle");
const dotsWrap = document.getElementById("passcode-dots");
const dots = dotsWrap.querySelectorAll(".dot");
const lockHint = document.getElementById("lock-hint");
const toastEl = document.getElementById("toast");

const NO_MESSAGES = [
  "Ơ kìa, nghĩ lại đi mà...",
  "Hông thật hả? 🥺",
  "Cho tớ một cơ hội nhỏ thôi...",
  "Nút Hông sắp biến mất rồi nè...",
  "Chỉ còn nút Có thôi đó 💛"
];

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function getSongTitle(idx) {
  return idx === 1 ? (state.songTitle2 || "Bài hát 2") : (state.songTitle || "Bài hát 1");
}

function syncSongUI() {
  const title = getSongTitle(currentSongIdx);
  document.getElementById("song-label-0").textContent = getSongTitle(0);
  document.getElementById("song-label-1").textContent = getSongTitle(1);
  document.getElementById("player-title").textContent = title;
  document.getElementById("vinyl-title").textContent = title;
  document.querySelectorAll(".song-choice-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.songIdx) === currentSongIdx);
  });
}

function applyConfigToDOM() {
  document.getElementById("lock-from").textContent = "Từ: " + state.from;
  document.getElementById("lock-to").textContent = "Gửi: " + state.to;
  document.getElementById("env-from").textContent = "Từ: " + state.from;
  document.getElementById("env-to").textContent = "Gửi: " + state.to;
  document.getElementById("letter-from").textContent = "Từ: " + state.from;
  document.getElementById("letter-to").textContent = "Gửi: " + state.to;
  document.getElementById("letter-body").textContent = state.letter;
  document.getElementById("torn-quote-text").textContent = state.quote;
  document.getElementById("player-artist").textContent = state.songArtist;
  syncSongUI();
  document.getElementById("vinyl-artist").textContent = state.from + " & " + state.to;
  const faceWrap = document.getElementById("padlock-face-wrap");
  const faceImg = document.getElementById("padlock-face-img");
  if (state.padlockFace) {
    faceImg.setAttribute("href", state.padlockFace);
    faceWrap.classList.add("has-photo");
  } else {
    faceImg.setAttribute("href", "");
    faceWrap.classList.remove("has-photo");
  }
  renderPolaroids();
  renderCupidPhotos();
  renderVideoAlbum();
}

window.addEventListener("DOMContentLoaded", () => {
  applyConfigToDOM();
  setTimeout(() => loadingScreen.classList.add("hidden"), 1500);
});

function updateDots(mode) {
  dots.forEach((dot, idx) => {
    dot.classList.remove("filled", "success");
    if (idx < enteredCode.length) dot.classList.add(mode === "success" ? "success" : "filled");
  });
}

function handleKeyInput(val) {
  if (isUnlocking) return;
  if (val === "back") { enteredCode = enteredCode.slice(0, -1); updateDots(); return; }
  if (!/^\d$/.test(val) || enteredCode.length >= 4) return;
  enteredCode += val;
  updateDots();
  if (enteredCode.length === 4) {
    if (enteredCode === state.passcode) triggerUnlock();
    else {
      lockSubtitle.textContent = "Sai mật khẩu rồi, thử lại nhé!";
      dotsWrap.classList.remove("shake");
      void dotsWrap.offsetWidth;
      dotsWrap.classList.add("shake");
      setTimeout(() => { enteredCode = ""; updateDots(); lockSubtitle.textContent = "một bí mật nhỏ..."; }, 600);
    }
  }
}

document.querySelectorAll(".key-btn[data-key]").forEach((btn) => btn.addEventListener("click", () => handleKeyInput(btn.dataset.key)));
window.addEventListener("keydown", (e) => {
  if (document.querySelector(".modal-backdrop.open") || lockScreen.style.display === "none") return;
  if (/^\d$/.test(e.key)) handleKeyInput(e.key);
  if (e.key === "Backspace") handleKeyInput("back");
});

function resetQuestionState() {
  noClickCount = 0;
  questionSub.textContent = "Trả lời thật lòng nhé...";
  btnNo.classList.remove("gone");
  btnNo.style.transform = "scale(1)";
  btnNo.style.opacity = "1";
  btnYes.style.transform = "scale(1)";
}

function triggerUnlock() {
  isUnlocking = true;
  updateDots("success");
  lockSubtitle.textContent = "Đang mở khóa...";
  lockSubtitle.classList.add("opening");
  padlockImg.classList.add("unlocking");
  playChime();
  setTimeout(() => {
    lockScreen.style.display = "none";
    resetQuestionState();
    questionScreen.classList.add("visible");
    window.scrollTo({ top: 0, behavior: "instant" });
    isUnlocking = false;
  }, 650);
}

btnNo.addEventListener("click", () => {
  if (noClickCount >= 5) return;
  noClickCount++;
  questionSub.textContent = NO_MESSAGES[noClickCount - 1];
  btnYes.style.transform = `scale(${(1 + noClickCount * 0.1).toFixed(2)})`;
  if (noClickCount >= 5) btnNo.classList.add("gone");
  else {
    btnNo.style.transform = `scale(${Math.max(0, 1 - noClickCount * 0.2).toFixed(2)})`;
    btnNo.style.opacity = String(Math.max(0.28, 1 - noClickCount * 0.16));
  }
});

btnYes.addEventListener("click", () => {
  if (isUnlocking) return;
  isUnlocking = true;
  playChime();
  floralTransition.classList.add("active");
  requestAnimationFrame(() => floralTransition.classList.add("bloom-in"));
  setTimeout(() => {
    questionScreen.classList.remove("visible");
    scrapbookScreen.classList.add("visible");
    window.scrollTo({ top: 0, behavior: "instant" });
    initScratchCanvases();
    startPetals();
  }, 1150);
  setTimeout(() => floralTransition.classList.add("bloom-out"), 1450);
  setTimeout(() => { floralTransition.classList.remove("active", "bloom-in", "bloom-out"); isUnlocking = false; }, 2350);
});

document.getElementById("btn-relock").addEventListener("click", () => {
  enteredCode = ""; updateDots();
  lockSubtitle.textContent = "một bí mật nhỏ...";
  lockSubtitle.classList.remove("opening");
  padlockImg.classList.remove("unlocking");
  resetQuestionState();
  questionScreen.classList.remove("visible");
  scrapbookScreen.classList.remove("visible");
  lockScreen.style.display = "flex";
  stopPetals();
  window.scrollTo({ top: 0, behavior: "instant" });
});

function playChime() {
  try {
    if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    if (!audioCtx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = "sine"; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.07, audioCtx.currentTime + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.08 + 0.45);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + i * 0.08); osc.stop(audioCtx.currentTime + i * 0.08 + 0.5);
    });
  } catch (e) {}
}

realAudio.addEventListener("timeupdate", () => {
  if (realAudio.duration) document.getElementById("player-bar").style.width = (realAudio.currentTime / realAudio.duration) * 100 + "%";
});

function toggleMusic() {
  const vinyl = document.getElementById("vinyl-disc");
  const playBtn = document.getElementById("mini-play-btn");
  const target = SONG_FILES[currentSongIdx];
  if (!realAudio.src.endsWith(target)) { realAudio.src = target; realAudio.currentTime = 0; }
  if (isPlaying) {
    isPlaying = false; realAudio.pause();
    vinyl.classList.remove("spinning"); playBtn.textContent = "▶";
  } else {
    isPlaying = true;
    realAudio.play().catch(() => showToast("Kiểm tra lại file " + target + " nhé!"));
    vinyl.classList.add("spinning"); playBtn.textContent = "❚❚";
  }
}

document.getElementById("vinyl-disc").addEventListener("click", toggleMusic);
document.getElementById("mini-player").addEventListener("click", (e) => { e.stopPropagation(); toggleMusic(); });

document.querySelectorAll(".song-choice-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentSongIdx = Number(btn.dataset.songIdx);
    document.getElementById("player-bar").style.width = "0%";
    syncSongUI();
    realAudio.src = SONG_FILES[currentSongIdx];
    realAudio.currentTime = 0;
    isPlaying = false;
    toggleMusic();
    showToast("Đang phát: " + getSongTitle(currentSongIdx) + " ♪");
  });
});

function startPetals() {
  stopPetals();
  const icons = ["🌼", "🌸", "✨", "💛"];
  petalInterval = setInterval(() => {
    const p = document.createElement("span");
    p.className = "petal-particle";
    p.textContent = icons[Math.floor(Math.random() * icons.length)];
    p.style.left = Math.random() * 100 + "vw";
    p.style.fontSize = 12 + Math.random() * 10 + "px";
    p.style.animationDuration = 6 + Math.random() * 4 + "s";
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 10500);
  }, 1400);
}
function stopPetals() { clearInterval(petalInterval); petalInterval = null; }

function renderPolaroids() {
  const grid = document.getElementById("polaroid-grid");
  grid.innerHTML = "";
  state.photos.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "polaroid-card";
    card.innerHTML = `<div class="polaroid-media-wrap" data-idx="${idx}"><img class="polaroid-photo" src="${item.src}" alt="${item.caption}" /><canvas class="scratch-canvas" data-idx="${idx}"></canvas></div><div class="polaroid-caption">${item.caption}</div>`;
    grid.appendChild(card);
  });
  if (scrapbookScreen.classList.contains("visible")) initScratchCanvases();
}

function initScratchCanvases() {
  document.querySelectorAll(".scratch-canvas").forEach((canvas) => {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width)), h = Math.max(160, Math.round(rect.height));
    canvas.width = w; canvas.height = h; canvas.classList.remove("revealed");
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#d7cfbc"); grad.addColorStop(0.3, "#efe9da"); grad.addColorStop(0.6, "#c2b8a3"); grad.addColorStop(1, "#e0d8c5");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.28)" : "rgba(110,95,70,0.12)";
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    ctx.fillStyle = "#6c593d"; ctx.font = "italic 600 22px 'Cormorant Garamond', serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Scratch me", w / 2, h / 2);

    let scratching = false, scratchedDone = false;
    function scratchAt(evt) {
      if (scratchedDone) return;
      evt.preventDefault();
      const r = canvas.getBoundingClientRect(), pt = evt.touches ? evt.touches[0] : evt;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath(); ctx.arc(((pt.clientX - r.left) / r.width) * w, ((pt.clientY - r.top) / r.height) * h, 22, 0, Math.PI * 2); ctx.fill();
    }
    function checkPercent() {
      if (scratchedDone) return;
      const pixels = ctx.getImageData(0, 0, w, h).data;
      let cleared = 0, total = 0;
      for (let i = 3; i < pixels.length; i += 64) { total++; if (pixels[i] < 128) cleared++; }
      if (total > 0 && cleared / total > 0.42) { scratchedDone = true; canvas.classList.add("revealed"); showToast("Bạn vừa mở được một kỷ niệm ✨"); }
    }
    canvas.addEventListener("pointerdown", (e) => { scratching = true; scratchAt(e); });
    canvas.addEventListener("pointermove", (e) => { if (scratching) scratchAt(e); });
    window.addEventListener("pointerup", () => { if (scratching) { scratching = false; checkPercent(); } });
    canvas.addEventListener("touchstart", (e) => { scratching = true; scratchAt(e); }, { passive: false });
    canvas.addEventListener("touchmove", (e) => { if (scratching) scratchAt(e); }, { passive: false });
    canvas.addEventListener("touchend", () => { if (scratching) { scratching = false; checkPercent(); } });
    canvas.parentElement.addEventListener("click", () => {
      if (canvas.classList.contains("revealed")) { const idx = Number(canvas.dataset.idx); openLightbox(state.photos[idx].src, state.photos[idx].caption); }
    });
  });
}

const envelopeCard = document.getElementById("envelope-card");
const letterFlowerBurst = document.getElementById("letter-flower-burst");
const letterModal = document.getElementById("letter-modal");
function spawnFlowerShower() {
  const blooms = ["🌸", "🌼", "🌻", "🌷", "🌹", "✨", "💛"];
  for (let i = 0; i < 20; i++) {
    setTimeout(() => {
      const p = document.createElement("span");
      p.className = "petal-particle"; p.textContent = blooms[Math.floor(Math.random() * blooms.length)];
      p.style.left = (5 + Math.random() * 90) + "vw"; p.style.fontSize = (18 + Math.random() * 14) + "px";
      p.style.animationDuration = (2.6 + Math.random() * 1.6) + "s"; p.style.zIndex = "98";
      document.body.appendChild(p); setTimeout(() => p.remove(), 4500);
    }, i * 55);
  }
}
envelopeCard.addEventListener("click", () => {
  if (isOpeningLetter) return; isOpeningLetter = true; playChime(); spawnFlowerShower();
  letterFlowerBurst.classList.add("active");
  requestAnimationFrame(() => letterFlowerBurst.classList.add("bloom-in"));
  setTimeout(() => letterModal.classList.add("open"), 950);
  setTimeout(() => letterFlowerBurst.classList.add("bloom-out"), 1150);
  setTimeout(() => { letterFlowerBurst.classList.remove("active", "bloom-in", "bloom-out"); isOpeningLetter = false; }, 1850);
});
document.getElementById("close-letter").addEventListener("click", () => letterModal.classList.remove("open"));
letterModal.addEventListener("click", (e) => { if (e.target === letterModal) letterModal.classList.remove("open"); });

function renderCupidPhotos() {
  const container = document.getElementById("cupid-banner-photos");
  if (!container) return; container.innerHTML = "";
  const extra = state.cupidExtraPhoto || DEFAULT_CONFIG.cupidExtraPhoto;
  state.photos.slice(0, 4).concat([extra]).forEach((p) => {
    const card = document.createElement("div"); card.className = "cupid-mini-card"; card.title = p.caption;
    card.innerHTML = `<img src="${p.src}" alt="${p.caption}" />`;
    card.addEventListener("click", () => openLightbox(p.src, p.caption));
    container.appendChild(card);
  });
}
const cupidTrain = document.getElementById("cupid-train"), btnToggleCupid = document.getElementById("btn-toggle-cupid");
btnToggleCupid.addEventListener("click", () => { const p = cupidTrain.classList.toggle("paused"); btnToggleCupid.textContent = p ? "▶ Cho bay tiếp" : "⏸ Tạm dừng"; });

const videoItems = [
  { id: "vid-1", title: "Video kỷ niệm 1", thumb: "assets/images/photo1.jpg", caption: "", src: "assets/videos/video1.mp4", isSample: false },
  { id: "vid-2", title: "Video kỷ niệm 2", thumb: "assets/images/photo4.jpg", caption: "", src: "assets/videos/video2.mp4", isSample: false }
];

function renderVideoAlbum() {
  const grid = document.getElementById("video-album-grid");
  if (!grid) return; grid.innerHTML = "";
  videoItems.forEach((item, idx) => {
    const card = document.createElement("div"); card.className = "video-card";
    const mediaHtml = item.src ? `<video src="${item.src}" muted playsinline preload="metadata"></video>` : `<img src="${item.thumb}" alt="${item.title}" />`;
    card.innerHTML = `<div class="video-thumb-box" data-idx="${idx}">${mediaHtml}<div class="video-play-overlay"><span class="video-play-circle">▶</span></div></div><div class="video-card-meta"><span class="video-card-name">${item.title}</span><button type="button" class="video-del-btn" data-del="${idx}" title="Xóa video">✕</button></div>`;
    card.querySelector(".video-thumb-box").addEventListener("click", () => openVideoModal(item));
    card.querySelector(".video-del-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      if (item.src && item.src.startsWith("blob:")) URL.revokeObjectURL(item.src);
      videoItems.splice(idx, 1); renderVideoAlbum(); showToast("Đã xóa video khỏi album");
    });
    grid.appendChild(card);
  });
}

const videoModal = document.getElementById("video-modal"), videoModalStage = document.getElementById("video-modal-stage");
function openVideoModal(item) {
  document.getElementById("video-modal-title").textContent = item.title;
  videoModalStage.innerHTML = `<video class="video-modal-player" src="${item.src}" controls autoplay playsinline></video>`;
  videoModal.classList.add("open");
}
function closeVideoModal() { videoModal.classList.remove("open"); videoModalStage.innerHTML = ""; }
document.getElementById("close-video-modal").addEventListener("click", closeVideoModal);
videoModal.addEventListener("click", (e) => { if (e.target === videoModal) closeVideoModal(); });
document.getElementById("inp-add-video").addEventListener("change", (e) => {
  const file = e.target.files[0]; if (!file) return;
  const url = URL.createObjectURL(file);
  videoItems.unshift({ id: "vid-" + Date.now(), title: file.name.replace(/\.[^/.]+$/, "") || ("Video #" + (videoItems.length + 1)), thumb: "", caption: "", src: url, isSample: false });
  renderVideoAlbum(); e.target.value = ""; showToast("Đã thêm video vào Album 🎬");
});

const lightboxModal = document.getElementById("lightbox-modal");
function openLightbox(src, caption) { document.getElementById("lightbox-img").src = src; document.getElementById("lightbox-caption").textContent = caption; lightboxModal.classList.add("open"); }
document.getElementById("close-lightbox").addEventListener("click", () => lightboxModal.classList.remove("open"));
lightboxModal.addEventListener("click", (e) => { if (e.target === lightboxModal) lightboxModal.classList.remove("open"); });

document.getElementById("quick-padlock-input").addEventListener("change", (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => { state.padlockFace = reader.result; try { localStorage.setItem("flower_bloom_scrapbook_v1", JSON.stringify(state)); } catch (err) {} applyConfigToDOM(); showToast("Đã gắn ảnh lên mặt ổ khóa 💛"); };
  reader.readAsDataURL(file);
});
