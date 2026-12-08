// فلاتر الصفحات
let wFilter = "all", gCafe = "", gCon = "الكل";

function drawGames() {
  const list = cafesOf(db.city);
  $("#gcafe").innerHTML = '<option value="">-- اختار الكافيه --</option>' + list.map(c => `<option value="${c.id}" ${c.id == gCafe ? "selected" : ""}>${c.name}</option>`).join("");
  $("#gchips").innerHTML = ["الكل", "PS5", "PS4"].map(k => `<button class="${k === gCon ? "" : "light"}" onclick="gCon='${k}';drawGames()">${k}</button>`).join("");
  const c = list.find(x => x.id == gCafe);
  if (!c) { $("#glist").innerHTML = '<div class="card">اختار المدينة والكافيه عشان تشوف الألعاب المتاحة عندهم.</div>'; return; }
  const g = c.games.map(i => GAMES[i]).filter(x => gCon === "الكل" || x.c.includes(gCon));
  $("#glist").innerHTML = g.map(x => `<div class="card"><h3>🎮 ${x.n}</h3>${x.c.map(k => `<span class="tag ${k === "PS5" ? "blue" : "gray"}">${k}</span>`).join(" ")}</div>`).join("") || '<div class="card">مفيش ألعاب بالنوع ده في الكافيه ده.</div>';
}

const pages = {
  home() {
    fillCities($("#citySelect"));
    $("#items").innerHTML = Object.keys(ITEMS).map(k => `<div class="card center"><img class="room-img" src="${itemImg(k)}" alt="${ITEMS[k]}"><h3>${ITEMS[k]}</h3></div>`).join("");
    $("#startBtn").onclick = () => {
      const v = $("#citySelect").value;
      if (!v) { $("#cityMsg").textContent = "اختار مدينتك الأول"; return; }
      setCity(v); go("cafes.html");
    };
    if (!db.city) { $("#stats").innerHTML = ""; return; }
    const list = cafesOf(db.city);
    const free = list.reduce((s, c) => s + freeCount(c), 0);
    const wait = list.reduce((s, c) => s + c.rooms.reduce((x, r) => x + r.queue.length, 0), 0);
    $("#stats").innerHTML = `<div class="card"><h3>${list.length}</h3>كافيه في ${db.city}</div><div class="card"><h3>${free}</h3>روم فاضية دلوقتي</div><div class="card"><h3>${wait}</h3>عميل في الانتظار</div>`;
  },
  cafes() {
    fillCities($("#citySel"));
    $("#citySel").onchange = e => { setCity(e.target.value); pages.cafes(); };
    const list = cafesOf(db.city);
    $("#cityTitle").textContent = db.city ? "كافيهات " + db.city : "اختار مدينتك عشان تشوف الكافيهات";
    $("#list").innerHTML = !db.city ? "" : !list.length ? '<div class="card">لسه مفيش كافيهات في المدينة دي، قريبًا إن شاء الله.</div>' :
      list.map(c => `<div class="card"><h3>${c.name}</h3>${row("سعر الساعة", c.price + " جنيه")}${row("الرومات الفاضية", freeCount(c) + " من " + c.rooms.length)}${row("الحالة", badge(c))}<a class="btn" href="cafe.html?id=${c.id}">شوف الرومات</a></div>`).join("");
  },
  cafe() {
    const c = getCafe(param("id"));
    $("#title").textContent = c.name;
    $("#sub").textContent = c.city + " — " + c.price + " جنيه/ساعة";
    $("#badge").innerHTML = badge(c);
    $("#gamesLink").href = "games.html?cafe=" + c.id;
    $("#rooms").innerHTML = c.rooms.map(r => `<div class="card"><img class="room-img" src="${roomImg(r.id)}" onerror="this.onerror=null;this.src=fallbackImg(${r.id})" alt="${r.name}"><h3>${r.name} (${r.console})</h3>${row("الحالة", roomTag(r))}${row("في الانتظار", queueHtml(r))}<small>${waitText(r)}</small>${itemsHtml(roomItems(r))}` +
      `<a class="btn" href="booking.html?cafe=${c.id}&room=${r.id}">${r.busy ? "انضم للانتظار" : "احجز الآن"}</a><br>` +
      `<button class="light" onclick="finish(${c.id},${r.id})">انتهى العميل (تجربة)</button></div>`).join("");
  },
  booking() {
    if (!me()) { needLogin($("#bookBox")); return; }
    if (me().role === "service") { $("#bookBox").innerHTML = '<div class="card center">الحجز متاح لحسابات العملاء بس.</div>'; return; }          // الحجز للمسجلين بس
    const c = getCafe(param("cafe"));
    const r = c.rooms.find(x => x.id == param("room")) || c.rooms[0];
    const st = r.busy ? `<span class="tag orange">مشغولة — في الانتظار ${r.queue.length}</span>` : '<span class="tag green">فاضية</span>';
    $("#info").innerHTML = `<img class="room-img" src="${roomImg(r.id)}" onerror="this.onerror=null;this.src=fallbackImg(${r.id})" alt="${r.name}">` + row("المدينة", c.city) + row("الكافيه", c.name) + row("الروم", r.name + " (" + r.console + ")") + row("الحالة", st) + row("سعر الساعة", c.price + " جنيه") + itemsHtml(roomItems(r));
    $("#name").value = me().name;
    const total = () => { $("#total").textContent = "الإجمالي: " + $("#hours").value * c.price + " جنيه"; };
    $("#hours").onchange = total; total();
    $("#btn").textContent = r.busy ? "انضم للانتظار" : "أكد الحجز";
    $("#btn").onclick = () => {
      const name = $("#name").value.trim(), phone = $("#phone").value.trim(), hours = +$("#hours").value, id = Date.now();
      if (!name || phone.length < 10) { $("#msg").textContent = "اكتب الاسم ورقم موبايل صحيح"; return; }
      if (r.busy) {
        if (r.queue.length >= MAX_QUEUE) { $("#msg").textContent = "قائمة الانتظار كاملة"; return; }
        r.queue.push({ name, id });
        db.mine.push({ type: "waiting", cafe: c.id, room: r.id, id, name, hours, user: db.user });
      } else {
        r.busy = true;
        db.mine.push({ type: "booking", cafe: c.id, room: r.id, id, name, hours, user: db.user });
      }
      save(); go("my-bookings.html");
    };
  },
  waiting() {
    $("#wTitle").textContent = db.city ? "لوحة الانتظار — " + db.city : "اختار مدينتك الأول من الصفحة الرئيسية";
    const list = cafesOf(db.city), rooms = list.flatMap(c => c.rooms);
    const waitN = rooms.reduce((s, r) => s + r.queue.length, 0), busyN = rooms.filter(r => r.busy).length;
    $("#wStats").innerHTML = `<div class="card center"><div class="big" data-n="${waitN}">0</div>👥 منتظر دلوقتي</div><div class="card center"><div class="big" data-n="${busyN}">0</div>روم مشغولة</div><div class="card center"><div class="big" data-n="${rooms.length - busyN}">0</div>روم فاضية</div>`;
    document.querySelectorAll(".big").forEach(countUp);
    $("#chips").innerHTML = [["all", "الكل"], ["busy", "مشغولة"], ["free", "فاضية"]].map(f => `<button class="${wFilter === f[0] ? "" : "light"}" onclick="wFilter='${f[0]}';pages.waiting()">${f[1]}</button>`).join("");
    $("#wList").innerHTML = list.map(c => {
      const rs = c.rooms.filter(r => wFilter === "all" || (wFilter === "busy") === r.busy);
      return rs.length ? `<div class="card wcafe"><h3>${c.name} ${badge(c)}</h3>` + rs.map(r => `<div class="wroom"><span><b>${r.name}</b> (${r.console}) ${roomTag(r)}</span>${queueHtml(r)}<a class="btn" href="booking.html?cafe=${c.id}&room=${r.id}">${r.busy ? "انضم للانتظار" : "احجز"}</a><small>${waitText(r)}</small></div>`).join("") + "</div>" : "";
    }).join("");
  },
  games() {
    fillCities($("#gcity"));
    if (param("cafe")) {                                   // جاي من صفحة كافيه
      const c = getCafe(param("cafe")); gCafe = String(c.id);
      if (db.city !== c.city) { setCity(c.city); fillCities($("#gcity")); }
    }
    $("#gcity").onchange = e => { setCity(e.target.value); gCafe = ""; drawGames(); };
    $("#gcafe").onchange = e => { gCafe = e.target.value; drawGames(); };
    drawGames();
  },
  prices() {
    $("#ptable").innerHTML = "<tr><th>الكافيه</th><th>المدينة</th><th>سعر الساعة</th></tr>" +
      db.cafes.filter(c => c.status === "approved").map(c => `<tr><td>${c.name}</td><td>${c.city}</td><td>${c.price} جنيه</td></tr>`).join("");
  },
  mine() {
    if (!me()) { needLogin($("#mine")); return; }
    const my = db.mine.filter(m => m.user === db.user);
    if (!my.length) { $("#mine").innerHTML = '<div class="card">مفيش حجوزات لسه.</div>'; return; }
    $("#mine").innerHTML = my.map(m => {
      const c = getCafe(m.cafe), r = c.rooms.find(x => x.id == m.room);
      const pos = r.queue.findIndex(q => q.id == m.id);
      const st = m.type == "booking" ? '<span class="tag green">حجز مؤكد</span>' :
        pos >= 0 ? `<span class="tag orange">في الانتظار — ترتيبك ${pos + 1}</span>` : '<span class="tag green">جه دورك — الروم بتاعتك</span>';
      return `<div class="card"><h3>${c.name}</h3>${row("المدينة", c.city)}${row("الروم", r.name)}${row("الاسم", m.name)}${row("المدة", m.hours + " ساعة")}${row("الإجمالي", m.hours * c.price + " جنيه")}${row("الحالة", st)}<button onclick="cancel('${m.id}')">إلغاء</button></div>`;
    }).join("");
  },
  login() {
    if (me()) { go(landing(me())); return; }          // لو مسجل قبل كده يروح على صفحته
    let up = false, role = "client";
    const draw = () => {
      $("#upBox").hidden = !up; $("#go").textContent = up ? "إنشاء حساب" : "دخول";
      $("#tabIn").className = up ? "light" : ""; $("#tabUp").className = up ? "" : "light";
      $("#rClient").className = role === "client" ? "" : "light"; $("#rService").className = role === "service" ? "" : "light";
    };
    $("#tabIn").onclick = () => { up = false; draw(); }; $("#tabUp").onclick = () => { up = true; draw(); };
    $("#rClient").onclick = () => { role = "client"; draw(); }; $("#rService").onclick = () => { role = "service"; draw(); };
    draw();
    $("#go").onclick = () => {
      const email = $("#email").value.trim().toLowerCase(), pass = $("#pass").value, name = $("#lname").value.trim(), phone = $("#lphone").value.trim();
      if (!email.includes("@") || pass.length < 4) { $("#lmsg").textContent = "اكتب إيميل صحيح وكلمة سر (4 حروف على الأقل)"; return; }
      if (up) {
        if (!name || phone.length < 10) { $("#lmsg").textContent = "اكتب اسمك ورقم موبايل صحيح"; return; }
        if (email === ADMIN.email || db.users.some(u => u.email === email)) { $("#lmsg").textContent = "الإيميل ده مسجل قبل كده"; return; }
        db.users.push({ name, email, pass, phone, role, date: new Date().toLocaleDateString("ar-EG") });   // الأدمن بيشوف البيانات دي
      } else {
        const u = email === ADMIN.email ? ADMIN : db.users.find(x => x.email === email);
        if (!u || u.pass !== pass) { $("#lmsg").textContent = "الإيميل أو كلمة السر غلط"; return; }
      }
      db.user = email; save(); go(landing(me()));
    };
  },
  apply() {
    if (!me()) { needLogin($("#applyBox")); $("#myApps").innerHTML = ""; return; }
    if (me().role !== "service") { $("#applyBox").innerHTML = '<div class="card center">الصفحة دي لأصحاب الكافيهات بس ☕<br>سجّل حساب "صاحب كافيه" من صفحة التسجيل.</div>'; $("#myApps").innerHTML = ""; return; }
    fillCities($("#acity"));
    $("#agames").innerHTML = GAMES.map((g, i) => `<label class="chk"><input type="checkbox" value="${i}"> ${g.n} (${g.c.join("/")})</label>`).join("");
    $("#asend").onclick = () => {
      const name = $("#aname").value.trim(), city = $("#acity").value, price = +$("#aprice").value, n = +$("#arooms").value;
      const games = [...document.querySelectorAll("#agames input:checked")].map(x => +x.value);
      if (!name || !city || price <= 0 || !games.length) { $("#amsg").className = "msg"; $("#amsg").textContent = "كمّل كل البيانات (الاسم، المدينة، السعر، لعبة على الأقل)"; return; }
      db.cafes.push({ id: Date.now(), name, city, price, status: "pending", owner: db.user, games, rooms: Array.from({ length: n }, (_, i) => mkRoom(i + 1, -1)) });
      save(); pages.apply();
      $("#amsg").className = "ok"; $("#amsg").textContent = "تم إرسال الطلب ✅ هيظهر في الموقع بعد موافقة الأدمن";
    };
    $("#myApps").innerHTML = db.cafes.filter(c => c.owner === db.user).map(c => `<div class="card"><h3>${c.name}</h3>${row("المدينة", c.city)}${row("الحالة", statusTag(c.status))}</div>`).join("") || '<div class="card">لسه ما قدمتش طلبات.</div>';
  },
  admin() {
    if (!isAdmin()) { $("#adminBox").innerHTML = '<div class="card center">الصفحة دي للأدمن بس 🔒<br><a class="btn" href="index.html">تسجيل الدخول</a></div>'; return; }
    const pend = db.cafes.filter(c => c.status === "pending"), rest = db.cafes.filter(c => c.status !== "pending");
    $("#adminBox").innerHTML = `<div class="grid"><div class="card center"><div class="big">${pend.length}</div>طلبات منتظرة</div><div class="card center"><div class="big">${db.cafes.filter(c => c.status === "approved").length}</div>كافيهات معتمدة</div><div class="card center"><div class="big">${db.users.filter(u => u.role !== "service").length}</div>عملاء</div><div class="card center"><div class="big">${db.users.filter(u => u.role === "service").length}</div>أصحاب كافيهات</div><div class="card center"><div class="big">${db.mine.length}</div>حجوزات وانتظار</div></div>` +
      `<h3>طلبات انضمام الكافيهات</h3><div class="grid">` + (pend.map(c => `<div class="card"><h3>${c.name}</h3>${row("المدينة", c.city)}${row("صاحب الطلب", c.owner)}${row("عدد الرومات", c.rooms.length)}${row("سعر الساعة", c.price + " جنيه")}${row("الألعاب", c.games.map(i => GAMES[i].n).join("، "))}<button onclick="setStatus(${c.id},'approved')">✅ موافقة</button><button class="red" onclick="setStatus(${c.id},'rejected')">❌ رفض</button></div>`).join("") || '<div class="card">مفيش طلبات جديدة.</div>') + "</div>" +
      usersHtml() + `<h3>كل الكافيهات</h3><div class="card"><table><tr><th>الكافيه</th><th>المدينة</th><th>الحالة</th><th>إجراء</th></tr>` +
      rest.map(c => `<tr><td>${c.name}</td><td>${c.city}</td><td>${statusTag(c.status)}</td><td>${c.status === "approved" ? `<button class="red" onclick="setStatus(${c.id},'rejected')">إيقاف</button>` : `<button onclick="setStatus(${c.id},'approved')">تفعيل</button>`}</td></tr>`).join("") + "</table></div>";
  },
  contact() {
    $("#send").onclick = () => { $("#cmsg").textContent = "شكراً، وصلتنا رسالتك ✅"; };
  }
};

// جدول كل المسجلين (للأدمن بس)
function usersHtml() {
  return `<h3>المسجلين في الموقع</h3><div class="card"><table><tr><th>الاسم</th><th>الإيميل</th><th>الموبايل</th><th>النوع</th><th>تاريخ التسجيل</th><th></th></tr>` +
    (db.users.map(u => `<tr><td>${u.name}</td><td>${u.email}</td><td>${u.phone || "-"}</td><td>${roleTag(u.role || "client")}</td><td>${u.date || "-"}</td><td><button class="red" onclick="deleteUser('${u.email}')">حذف</button></td></tr>`).join("") || '<tr><td colspan="6">مفيش حد سجّل لسه.</td></tr>') + "</table></div>";
}
function deleteUser(e) { db.users = db.users.filter(u => u.email !== e); save(); run(); }
function setStatus(id, s) { db.cafes.find(c => c.id == id).status = s; save(); run(); }   // موافقة أو رفض من الأدمن
function finish(cid, rid) { freeRoom(getCafe(cid).rooms.find(r => r.id == rid)); save(); run(); }
function cancel(id) {
  const m = db.mine.find(x => String(x.id) === id);
  const r = getCafe(m.cafe).rooms.find(x => x.id == m.room);
  const pos = r.queue.findIndex(q => String(q.id) === id);
  if (pos >= 0) r.queue.splice(pos, 1); else freeRoom(r);   // لو مش في الطابور يبقى ماسك الروم
  db.mine = db.mine.filter(x => String(x.id) !== id);
  save(); run();
}
const OPEN = ["login", "about", "contact"];          // الصفحات المسموحة من غير تسجيل
function run() {
  const p = document.body.dataset.page;
  if (!me() && !OPEN.includes(p)) { go("index.html"); return; }   // أي حد مش مسجل يرجع لصفحة الدخول
  if (pages[p]) pages[p]();
}
renderLayout(); run();
