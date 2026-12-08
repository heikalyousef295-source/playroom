// ===== أدوات وإعدادات =====
const $ = s => document.querySelector(s);          // اختصار لاختيار عنصر
const MAX_QUEUE = 4;                               // أقصى عدد في الانتظار للروم
const KEY = "playroom_db_v3";                      // مكان تخزين الداتا في المتصفح
const THEME_KEY = "playroom_theme";                // مكان تخزين الدارك مود
const CITIES = ["الزقازيق", "العاشر من رمضان", "بلبيس", "منيا القمح", "فاقوس", "أبو حماد", "ههيا", "ديرب نجم"];

// ===== بيانات البداية (تجريبية) =====
// state: -1 = الروم فاضية ، 0 أو أكتر = مشغولة وده عدد المستنيين
function mkRoom(id, state) {
  const queue = [];
  for (let i = 1; i <= state; i++) queue.push({ name: "عميل " + i, id: "s" + id + "_" + i + Math.random() });
  return { id, name: "روم " + id, console: id % 2 ? "PS5" : "PS4", busy: state >= 0, queue };
}
// الألعاب المتاحة (c = الأجهزة اللي اللعبة بتشتغل عليها)
const GAMES = [
  { n: "FC 26", c: ["PS5", "PS4"] }, { n: "GTA V", c: ["PS4"] }, { n: "Tekken 8", c: ["PS5"] }, { n: "Call of Duty", c: ["PS5", "PS4"] },
  { n: "God of War", c: ["PS4"] }, { n: "Spider-Man 2", c: ["PS5"] }, { n: "Mortal Kombat 1", c: ["PS5", "PS4"] }, { n: "UFC 5", c: ["PS5"] }
];
// games = أرقام الألعاب المتاحة في الكافيه ده (من GAMES) ، status = pending / approved / rejected
function mkCafe(id, name, city, price, states, games) {
  return { id, name, city, price, status: "approved", owner: "", games, rooms: states.map((s, i) => mkRoom(i + 1, s)) };
}
function seed() {
  return { city: "", user: "", users: [], mine: [], cafes: [
    mkCafe(1, "كافيه ليفل أب", "الزقازيق", 40, [2, 1, 4, 0], [0, 1, 2, 3, 4, 5]),   // كامل
    mkCafe(2, "كافيه جيم زون", "الزقازيق", 35, [1, -1, 0, -1], [0, 1, 3, 6]),
    mkCafe(3, "كافيه ستارت", "الزقازيق", 30, [-1, -1, -1, -1], [0, 2, 3, 5, 7]),
    mkCafe(4, "كافيه بلاي هاوس", "العاشر من رمضان", 35, [0, 3, 1, 2], [0, 2, 3, 6, 7]), // كامل
    mkCafe(5, "كافيه بوكس جيم", "العاشر من رمضان", 40, [-1, 0, -1, 1], [0, 1, 4, 5]),
    mkCafe(6, "كافيه جيم سنتر", "بلبيس", 30, [-1, 2, -1, 0], [0, 1, 3]),
    mkCafe(7, "كافيه جيمرز كورنر", "منيا القمح", 30, [0, 0, 0, 0], [0, 3, 6]),   // كامل
    mkCafe(8, "كافيه برو بلاي", "فاقوس", 35, [-1, -1, 1, 0], [0, 2, 5, 7])
  ]};
}

// ===== حفظ وتحميل =====
function load() {
  try { const d = localStorage.getItem(KEY); if (d) return JSON.parse(d); } catch (e) {}
  return seed();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
let db = load();

// ===== دوال مساعدة =====
function param(n) { return (window.__q || new URLSearchParams(location.search)).get(n); } // قراءة ?id=1
function getCafe(id) { return db.cafes.find(c => c.id == id) || db.cafes[0]; }
function cafesOf(city) { return db.cafes.filter(c => c.city === city && c.status === "approved"); } // الكافيهات المعتمدة في المدينة
function freeCount(c) { return c.rooms.filter(r => !r.busy).length; }
function isFull(c) { return freeCount(c) === 0; }                           // كامل = كل الرومات مشغولة
function badge(c) {
  return isFull(c) ? '<span class="tag red">كامل</span>' : '<span class="tag green">متاح ' + freeCount(c) + ' روم</span>';
}
function roomTag(r) { return r.busy ? '<span class="tag red">مشغولة</span>' : '<span class="tag green">فاضية</span>'; }
// صورة الروم: بيدوّر على صورة حقيقية images/room1.jpg (وكده لباقي الرومات)
function roomImg(id) { return "images/room" + id + ".jpg"; }
// لو الصورة الحقيقية مش موجودة بيعرض الرسمة الاحتياطية بدالها
function fallbackImg(id) { return "images/room" + id + ".svg"; }
// ===== مكونات الروم (كل مكوّن ليه صورة في images) =====
const ITEMS = { tv: "شاشة 55 بوصة", sofa: "كنبة مريحة", ps5: "PS5", ps4: "PS4", controller: "دراعين", headset: "سماعة" };
function itemImg(k) { return "images/" + k + ".svg"; }
function roomItems(r) { return ["tv", r.console.toLowerCase(), "controller", "sofa", "headset"]; } // الجهاز حسب نوع الروم
function itemsHtml(keys) {
  return '<div class="items">' + keys.map(k => `<div class="item"><img src="${itemImg(k)}" alt="${ITEMS[k]}">${ITEMS[k]}</div>`).join("") + "</div>";
}
// ===== تسجيل الدخول =====
const ADMIN = { name: "الأدمن", email: "admin@playroom.com", pass: "admin123", role: "admin" };
function me() { return db.user === ADMIN.email ? ADMIN : db.users.find(u => u.email === db.user); }  // المستخدم الحالي
function isAdmin() { const u = me(); return !!u && u.role === "admin"; }
const ROLE_NAMES = { client: "عميل", service: "صاحب كافيه", admin: "أدمن" };
function roleTag(r) { return `<span class="tag ${r === "service" ? "orange" : "blue"}">${ROLE_NAMES[r]}</span>`; }
function landing(u) { return u.role === "admin" ? "admin.html" : u.role === "service" ? "apply.html" : "home.html"; } // أول صفحة بعد الدخول
function logout() { db.user = ""; save(); go("index.html"); }
function needLogin(box) { box.innerHTML = '<div class="card center">لازم تسجّل دخولك الأول 🔒<br><a class="btn" href="index.html">تسجيل الدخول</a></div>'; }
function statusTag(s) { const t = { pending: ["orange", "قيد المراجعة"], approved: ["green", "معتمد"], rejected: ["red", "مرفوض"] }[s]; return `<span class="tag ${t[0]}">${t[1]}</span>`; }

// ===== شكل قايمة الانتظار (أيقونات أشخاص) =====
const USER_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg>';
function queueHtml(r) {                    // أيقونة لكل مكان في الانتظار: الملونة = واحد منتظر ، الفاضية = مكان متاح
  let s = "";
  for (let i = 0; i < MAX_QUEUE; i++) s += `<span class="slot ${i < r.queue.length ? "on" : ""}" style="animation-delay:${i * 0.12}s">${USER_SVG}</span>`;
  return `<span class="queue">${s}<b>${r.queue.length}/${MAX_QUEUE}</b></span>`;
}
function waitText(r) {
  if (!r.busy) return "فاضية دلوقتي ✅";
  if (r.queue.length >= MAX_QUEUE) return "الانتظار كامل";
  return r.queue.length ? `في الانتظار ${r.queue.length} — دورك هيبقى رقم ${r.queue.length + 1}` : "مفيش حد منتظر — هتكون أول واحد";
}
function countUp(el) {                     // عدّاد بيزيد من 0 للرقم (أنيميشن)
  const n = +el.dataset.n; if (!n) { el.textContent = 0; return; }
  let i = 0; const t = setInterval(() => { el.textContent = ++i; if (i >= n) clearInterval(t); }, 500 / n);
}
function row(label, value) { return `<div class="row"><span>${label}</span><b>${value}</b></div>`; }
function freeRoom(r) { if (r.queue.length) r.queue.shift(); else r.busy = false; } // أول واحد في الانتظار ياخد الروم
function go(url) { location.href = url; }
function setCity(c) { db.city = c; save(); renderLayout(); }
function fillCities(sel) {
  sel.innerHTML = '<option value="">-- اختار المدينة --</option>' + CITIES.map(c => `<option ${c === db.city ? "selected" : ""}>${c}</option>`).join("");
}

// ===== الدارك مود =====
function getTheme() {
  try { const t = localStorage.getItem(THEME_KEY); if (t) return t; } catch (e) {}
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function applyTheme(t) {
  document.documentElement.dataset.theme = t;      // بيحط data-theme على <html> والـ CSS بيغير الألوان
  const b = $("#themeBtn"); if (b) b.textContent = t === "dark" ? "☀️ فاتح" : "🌙 داكن";
}
function toggleTheme() {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  applyTheme(t);
}

// ===== الهيدر والفوتر =====
// [الرابط, الاسم, مين يشوفه]
const LINKS = [["home.html", "الرئيسية", "client admin service"], ["cafes.html", "الكافيهات", "client admin service"], ["waiting.html", "الانتظار", "client admin service"], ["games.html", "الألعاب", "client admin"], ["prices.html", "الأسعار", "client admin"], ["my-bookings.html", "حجوزاتي", "client"], ["apply.html", "سجّل كافيهك", "service"]];
function renderLayout() {
  const u = me();
  let nav = "";                                   // الزائر (من غير تسجيل) مش بيشوف قايمة
  if (u) {
    nav = LINKS.filter(l => l[2].includes(u.role)).map(l => `<a href="${l[0]}">${l[1]}</a>`).join("") +
      `<a class="city" href="home.html">📍 ${db.city || "اختار مدينتك"}</a>` +
      (isAdmin() ? '<a href="admin.html">⚙️ لوحة الأدمن</a>' : "") +
      `<span class="city">${u.role === "service" ? "☕" : "👤"} ${u.name}</span><a href="#" onclick="logout();return false">خروج</a>`;
  }
  $("#header").innerHTML = "<h1>🎮 PlayRoom</h1><nav>" + nav + '<button id="themeBtn" onclick="toggleTheme()"></button></nav>';
  $("#footer").innerHTML = '<a href="about.html">عنّا</a> · <a href="contact.html">تواصل معنا</a>';
  applyTheme(getTheme());
}
