
const view = document.getElementById('view');
const routes = {};
const SETTINGS_KEY = "AT_SETTINGS_v2";
const STORE = {
  orders: "AT_ORDERS",
  drivers:"AT_DRIVERS",
  vehicles:"AT_VEHICLES",
  companies:"AT_COMPANIES"
};

// Seed or load
function load(key, fallback){ try{ return JSON.parse(localStorage.getItem(key)||"null")||fallback; }catch(e){ return fallback; } }
function save(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

// Initial demo data
if(!localStorage.getItem(STORE.orders)){
  save(STORE.orders,[
    {id:1001, company:"مطاعم السعادة", code:"A-101", status:"pending", amount:3.500, date:"2025-08-08", driver:null},
    {id:1002, company:"بقالة الشفاء", code:"A-102", status:"done", amount:2.000, date:"2025-08-10", driver:2},
    {id:1003, company:"مطاعم السعادة", code:"A-103", status:"in-progress", amount:1.750, date:"2025-08-11", driver:1}
  ]);
}
if(!localStorage.getItem(STORE.drivers)){
  save(STORE.drivers,[
    {id:1,name:"محمود المصري",phone:"50000001",vehicle:"Toyota Yaris"},
    {id:2,name:"سالم الدارمي",phone:"50000002",vehicle:"Kia Rio"},
    {id:3,name:"علي حمزة",phone:"50000003",vehicle:"Hyundai Accent"}
  ]);
}
if(!localStorage.getItem(STORE.vehicles)){
  save(STORE.vehicles,[
    {id:1,plate:"KUW-101",make:"Toyota",model:"Yaris",year:2021, nextService:"2025-09-15", odometer:65000, status:"OK"},
    {id:2,plate:"KUW-103",make:"Kia",model:"Rio",year:2020, nextService:"2025-08-25", odometer:72000, status:"OK"},
    {id:3,plate:"KUW-102",make:"Hyundai",model:"Accent",year:2019, nextService:"2025-08-20", odometer:88000, status:"Due"}
  ]);
}
if(!localStorage.getItem(STORE.companies)){
  save(STORE.companies,[
    {id:1,name:"مطاعم السعادة",contact:"99887766",contract:"شهري"},
    {id:2,name:"بقالة الشفاء",contact:"99776655",contract:"بالطلب"}
  ]);
}

// Settings
function loadSettings(){ try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"); } catch(e){ return {}; } }
function saveSettings(s){ localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); }
function applyTheme(){
  const s = loadSettings();
  const style = document.getElementById('theme-vars');
  const vars = [];
  if(s.brand) vars.push(`--brand:${s.brand}`);
  if(s.brand2) vars.push(`--brand2:${s.brand2}`);
  if(s.bg) vars.push(`--bg:${s.bg}`);
  if(s.card) vars.push(`--card:${s.card}`);
  if(s.text) vars.push(`--text:${s.text}`);
  if(vars.length) style.innerHTML = `:root{${vars.join(';')}}`;
  if(typeof s.blurStrength!=="undefined"){
    const px = Number(s.blurStrength)||10;
    const bg = (s.blurDark?"rgba(2,6,23,.6)":"rgba(255,255,255,.65)");
    const el = document.querySelector('.splash-rect');
    if(el){ el.style.backdropFilter = `blur(${px}px)`; el.style.background = `radial-gradient(900px 500px at 50% -10%, rgba(99,102,241,.12), transparent 60%), ${bg}`; }
  }
  if(s.menu){
    document.querySelectorAll('.sidebar .item').forEach(it=>{
      const key = it.getAttribute('data-key');
      if(s.menu[key]?.hidden){ it.style.display='none'; }
      if(s.menu[key]?.label){ it.querySelector('button').lastChild.textContent = s.menu[key].label; }
    });
  }
}

// Notifications
const Notif = { push(msg){ const box=document.getElementById('notifItems'); const it=document.createElement('div'); it.className='item'; it.textContent=msg; box.prepend(it); document.getElementById('bellDot').style.display='block'; } };
document.getElementById('bellBtn').onclick = ()=>{ const p=document.getElementById('notifPanel'); p.style.display = (p.style.display==='block'?'none':'block'); document.getElementById('bellDot').style.display='none'; };

function card(title, body){ return `<div class="card"><div class="hd">${title}</div><div class="bd">${body}</div></div>`; }
function badge(state){
  if(state==="done") return `<span class="st-ok">تم التسليم</span>`;
  if(state==="in-progress") return `<span class="st-warn">قيد التنفيذ</span>`;
  return `<span class="st-bad">معلّق</span>`;
}

// DASHBOARD + MAP
function dashboard(){
  const orders=load(STORE.orders,[]);
  const total=orders.length, done=orders.filter(x=>x.status==='done').length;
  const inprog=orders.filter(x=>x.status==='in-progress').length, hold=orders.filter(x=>x.status!=='done' && x.status!=='in-progress').length;
  view.innerHTML = `
    <div class="kpis">
      <div class="kpi"><div class="t">إجمالي الطلبات</div><div class="v">${total}</div></div>
      <div class="kpi"><div class="t">تم التسليم</div><div class="v">${done}</div></div>
      <div class="kpi"><div class="t">قيد التنفيذ</div><div class="v">${inprog}</div></div>
      <div class="kpi"><div class="t">معلّق</div><div class="v">${hold}</div></div>
    </div>
    ${card("الخريطة", `<div id='dashMap' style='height:360px;border-radius:12px;border:1px solid var(--line)'></div>`)}
    ${card("اختصارات التقارير", `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" onclick="openReport('today')">تقارير اليوم</button>
        <button class="btn" onclick="openReport('range')">تقرير من تاريخ إلى تاريخ</button>
        <button class="btn" onclick="openReport('drivers')">آداء السائقين</button>
        <button class="btn" onclick="openReport('companies')">تعاقدات الشركات</button>
      </div>
    `)}
  `;
  const s = loadSettings();
  const tile = (s.mapStyle==='toner')
    ? 'https://tile.stamen.com/toner/{z}/{x}/{y}.png'
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const m = L.map('dashMap').setView([29.3759,47.9774], 11);
  L.tileLayer(tile,{attribution:'© OSM / Stamen'}).addTo(m);
  const veh=load(STORE.vehicles,[]);
  veh.forEach(v=>{
    const lat=29.3759+(Math.random()-0.5)*0.12, lng=47.9774+(Math.random()-0.5)*0.12;
    L.marker([lat,lng]).addTo(m).bindPopup(`${v.make} ${v.model} — ${v.plate}`);
  });
}
function openReport(type){ location.hash="#/reports"; Notif.push("تم فتح التقارير ("+type+")"); }

// Pagination helper
function paginate(arr, page, size){ const start=(page-1)*size; return arr.slice(start, start+size); }
function pagerControls(total, page, size, cb){
  const pages = Math.ceil(total/size)||1;
  let html = `<div style='display:flex;gap:8px;align-items:center;margin:8px 0'>`;
  html += `<button class='btn' ${page<=1?'disabled':''} onclick='${cb}(${page-1})'>السابق</button>`;
  html += `<span>صفحة ${page} من ${pages}</span>`;
  html += `<button class='btn' ${page>=pages?'disabled':''} onclick='${cb}(${page+1})'>التالي</button>`;
  html += `</div>`;
  return html;
}

// ASSIGN ORDERS
let assignPage=1;
function assign(){
  const drivers=load(STORE.drivers,[]);
  const orders=load(STORE.orders,[]);
  renderAssign(orders, drivers);
}
function renderAssign(orders, drivers){
  const size=7;
  const rows = paginate(orders, assignPage, size).map(o=>`
    <tr>
      <td>${o.id}</td><td>${o.company}</td><td>${o.code}</td>
      <td>${badge(o.status)}</td><td>${o.driver?drivers.find(d=>d.id===o.driver)?.name||'-':'-'}</td>
      <td><button class="btn" onclick="openAssign(${o.id})">إسناد</button></td>
    </tr>`).join('');
  view.innerHTML = `
    ${card("إسناد الطلبات", `
      <div class="filters">
        <input id="qRest" placeholder="ابحث باسم المطعم" oninput="searchAssign()">
        <select id="qDriver"><option value="">اختر السائق</option>${drivers.map(d=>`<option value='${d.id}'>${d.name}</option>`).join('')}</select>
        <select id="qState"><option value="">كل الحالات</option><option value="pending">معلّق</option><option value="in-progress">قيد التنفيذ</option><option value="done">تم التسليم</option></select>
        <input type="date" id="qFrom"><input type="date" id="qTo">
        <button class="btn pri" onclick="bulkAssign()">إسناد سريع</button>
      </div>
      <table class="tbl"><thead><tr><th>#</th><th>الشركة</th><th>الطلب</th><th>الحالة</th><th>السائق</th><th>تحكم</th></tr></thead>
        <tbody id="assignRows">${rows}</tbody>
      </table>
      ${pagerControls(orders.length, assignPage, size, 'gotoAssign')}
    `)}
  `;
}
function gotoAssign(p){ assignPage=p; assign(); }
function searchAssign(){
  const rest=(document.getElementById('qRest').value||'').trim();
  const state=document.getElementById('qState').value;
  const from=document.getElementById('qFrom').value, to=document.getElementById('qTo').value;
  const orders=load(STORE.orders,[]).filter(o=>(!rest||o.company.includes(rest)) && (!state||o.status===state) && (!from||o.date>=from)&&(!to||o.date<=to));
  const drivers=load(STORE.drivers,[]);
  renderAssign(orders, drivers);
}
function openAssign(id){
  const o = load(STORE.orders,[]).find(x=>x.id===id);
  const drivers=load(STORE.drivers,[]);
  showModal("إسناد الطلب #"+id, `
    <div class="field"><span>السائق</span><select id="selDriver">${drivers.map(d=>`<option value='${d.id}' ${o.driver===d.id?'selected':''}>${d.name}</option>`).join('')}</select></div>
    <div class="field"><span>الحالة</span><select id="selState">
      <option value="pending" ${o.status==='pending'?'selected':''}>معلّق</option>
      <option value="in-progress" ${o.status==='in-progress'?'selected':''}>قيد التنفيذ</option>
      <option value="done" ${o.status==='done'?'selected':''}>تم التسليم</option>
    </select></div>
    <button class="btn pri" onclick="saveAssign(${id})">حفظ</button>
  `);
}
function saveAssign(id){
  const d=Number(document.getElementById('selDriver').value);
  const s=document.getElementById('selState').value;
  const arr=load(STORE.orders,[]);
  const i=arr.findIndex(x=>x.id===id); if(i>-1){ arr[i].driver=d; arr[i].status=s; save(STORE.orders, arr); }
  closeModal(); Notif.push("تم حفظ إسناد الطلب #"+id); assign();
}
function bulkAssign(){
  const driverId=Number(document.getElementById('qDriver').value||0);
  if(!driverId){ Notif.push("اختر السائق أولاً"); return; }
  const arr=load(STORE.orders,[]).map(o=> (o.status!=='done' && !o.driver)?({...o, driver:driverId}):o );
  save(STORE.orders, arr); Notif.push("تم إسناد الدفعة للسائق المختار"); assign();
}

// ORDERS CRUD
let ordersPage=1;
function orders(){
  const arr=load(STORE.orders,[]);
  renderOrders(arr);
}
function renderOrders(arr){
  const size=8;
  const rows = paginate(arr, ordersPage, size).map(o=>`
    <tr>
      <td>${o.id}</td><td>${o.company}</td><td>${o.code}</td>
      <td>${badge(o.status)}</td><td>${o.amount.toFixed(3)}</td><td>${o.date}</td>
      <td><button class="btn" onclick="editOrder(${o.id})">تعديل</button> <button class="btn" onclick="delOrder(${o.id})">حذف</button></td>
    </tr>`).join('');
  view.innerHTML = `
    ${card("الطلبات", `
      <div class="filters">
        <input id="oCompany" placeholder="الشركة">
        <input id="oCode" placeholder="كود الطلب">
        <select id="oState"><option value="">الحالة</option><option value="pending">معلّق</option><option value="in-progress">قيد التنفيذ</option><option value="done">تم التسليم</option></select>
        <input id="oAmount" placeholder="المبلغ">
        <input type="date" id="oDate">
        <button class="btn pri" onclick="addOrder()">إضافة</button>
      </div>
      <table class="tbl"><thead><tr><th>#</th><th>الشركة</th><th>الكود</th><th>الحالة</th><th>المبلغ</th><th>التاريخ</th><th>تحكم</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${pagerControls(arr.length, ordersPage, size, 'gotoOrders')}
    `)}
  `;
}
function gotoOrders(p){ ordersPage=p; orders(); }
function addOrder(){
  const c=document.getElementById('oCompany').value.trim();
  const code=document.getElementById('oCode').value.trim();
  const s=document.getElementById('oState').value||'pending';
  const amt=parseFloat(document.getElementById('oAmount').value||'0');
  const d=document.getElementById('oDate').value||new Date().toISOString().slice(0,10);
  if(!c||!code) return alert("أدخل الشركة والكود");
  const arr=load(STORE.orders,[]); const id=(arr.at(-1)?.id||1000)+1;
  arr.push({id, company:c, code, status:s, amount:amt, date:d, driver:null}); save(STORE.orders, arr);
  Notif.push("تم إضافة الطلب #"+id); orders();
}
function editOrder(id){
  const o = load(STORE.orders,[]).find(x=>x.id===id);
  showModal("تعديل الطلب #"+id, `
    <div class="field"><span>الشركة</span><input id="eCompany" value="${o.company}"></div>
    <div class="field"><span>الكود</span><input id="eCode" value="${o.code}"></div>
    <div class="field"><span>الحالة</span><select id="eState">
      <option value="pending" ${o.status==='pending'?'selected':''}>معلّق</option>
      <option value="in-progress" ${o.status==='in-progress'?'selected':''}>قيد التنفيذ</option>
      <option value="done" ${o.status==='done'?'selected':''}>تم التسليم</option>
    </select></div>
    <div class="field"><span>المبلغ</span><input id="eAmount" value="${o.amount}"></div>
    <div class="field"><span>التاريخ</span><input type="date" id="eDate" value="${o.date}"></div>
    <button class="btn pri" onclick="saveOrder(${id})">حفظ</button>
  `);
}
function saveOrder(id){
  const arr=load(STORE.orders,[]);
  const i=arr.findIndex(x=>x.id===id); if(i>-1){
    arr[i].company=document.getElementById('eCompany').value.trim();
    arr[i].code=document.getElementById('eCode').value.trim();
    arr[i].status=document.getElementById('eState').value;
    arr[i].amount=parseFloat(document.getElementById('eAmount').value||'0');
    arr[i].date=document.getElementById('eDate').value;
    save(STORE.orders, arr);
  }
  closeModal(); Notif.push("تم حفظ التعديلات"); orders();
}
function delOrder(id){
  if(!confirm("حذف الطلب؟")) return;
  save(STORE.orders, load(STORE.orders,[]).filter(x=>x.id!==id));
  Notif.push("تم حذف الطلب #"+id); orders();
}

// DRIVERS CRUD
let driversPage=1;
function drivers(){
  const arr=load(STORE.drivers,[]);
  renderDrivers(arr);
}
function renderDrivers(arr){
  const size=8;
  const rows = paginate(arr, driversPage, size).map(d=>`
    <tr><td>${d.id}</td><td>${d.name}</td><td>${d.phone}</td><td>${d.vehicle||'-'}</td>
    <td><button class="btn" onclick="editDriver(${d.id})">تعديل</button> <button class="btn" onclick="delDriver(${d.id})">حذف</button></td></tr>`).join('');
  view.innerHTML = `
    ${card("السائقون", `
      <div class="filters">
        <input id="dName" placeholder="اسم السائق">
        <input id="dPhone" placeholder="رقم الهاتف">
        <input id="dVeh" placeholder="المركبة">
        <button class="btn pri" onclick="addDriver()">إضافة</button>
      </div>
      <table class="tbl"><thead><tr><th>#</th><th>الاسم</th><th>الهاتف</th><th>المركبة</th><th>تحكم</th></tr></thead><tbody>${rows}</tbody></table>
      ${pagerControls(arr.length, driversPage, size, 'gotoDrivers')}
    `)}
  `;
}
function gotoDrivers(p){ driversPage=p; drivers(); }
function addDriver(){
  const name=document.getElementById('dName').value.trim();
  const phone=document.getElementById('dPhone').value.trim();
  const veh=document.getElementById('dVeh').value.trim();
  if(!name) return alert("أدخل اسم السائق");
  const arr=load(STORE.drivers,[]); const id=(arr.at(-1)?.id||0)+1; arr.push({id,name,phone,vehicle:veh});
  save(STORE.drivers, arr); Notif.push("تمت إضافة السائق"); drivers();
}
function editDriver(id){
  const d=load(STORE.drivers,[]).find(x=>x.id===id);
  showModal("تعديل السائق", `
    <div class="field"><span>الاسم</span><input id="dn" value="${d.name}"></div>
    <div class="field"><span>الهاتف</span><input id="dp" value="${d.phone}"></div>
    <div class="field"><span>المركبة</span><input id="dv" value="${d.vehicle||''}"></div>
    <button class="btn pri" onclick="saveDriver(${id})">حفظ</button>
  `);
}
function saveDriver(id){
  const arr=load(STORE.drivers,[]);
  const i=arr.findIndex(x=>x.id===id); if(i>-1){
    arr[i].name=document.getElementById('dn').value.trim();
    arr[i].phone=document.getElementById('dp').value.trim();
    arr[i].vehicle=document.getElementById('dv').value.trim();
    save(STORE.drivers, arr);
  }
  closeModal(); Notif.push("تم حفظ بيانات السائق"); drivers();
}
function delDriver(id){
  if(!confirm("حذف السائق؟")) return;
  save(STORE.drivers, load(STORE.drivers,[]).filter(x=>x.id!==id));
  Notif.push("تم حذف السائق"); drivers();
}

// VEHICLES & MAINTENANCE
let vehiclesPage=1;
function vehicles(){
  const arr=load(STORE.vehicles,[]);
  renderVehicles(arr);
}
function renderVehicles(arr){
  const size=8;
  const rows = paginate(arr, vehiclesPage, size).map(v=>`
    <tr><td>${v.plate}</td><td>${v.make} ${v.model}</td><td>${v.year}</td><td>${v.odometer}</td>
    <td>${v.nextService}</td><td>${v.status}</td>
    <td><button class="btn" onclick="editVehicle(${v.id})">تعديل</button></td></tr>`).join('');
  view.innerHTML = `
    ${card("المركبات والصيانة", `
      <div class="filters">
        <input id="vPlate" placeholder="رقم اللوحة">
        <input id="vMake" placeholder="الشركة/الموديل">
        <input id="vYear" placeholder="السنة">
        <input id="vOdo" placeholder="العداد">
        <input type="date" id="vNext">
        <button class="btn pri" onclick="addVehicle()">إضافة مركبة</button>
      </div>
      <table class="tbl"><thead><tr><th>اللوحة</th><th>المركبة</th><th>السنة</th><th>العداد</th><th>الصيانة القادمة</th><th>الحالة</th><th>تحكم</th></tr></thead><tbody>${rows}</tbody></table>
      ${pagerControls(arr.length, vehiclesPage, size, 'gotoVehicles')}
    `)}
  `;
}
function gotoVehicles(p){ vehiclesPage=p; vehicles(); }
function addVehicle(){
  const plate=document.getElementById('vPlate').value.trim();
  const mk=document.getElementById('vMake').value.trim();
  const year=Number(document.getElementById('vYear').value||'0');
  const odo=Number(document.getElementById('vOdo').value||'0');
  const next=document.getElementById('vNext').value||new Date().toISOString().slice(0,10);
  if(!plate||!mk) return alert("أدخل اللوحة والمركبة");
  const arr=load(STORE.vehicles,[]); const id=(arr.at(-1)?.id||0)+1;
  const [make,model]=(mk.split(" ",2).concat(["",""]));
  arr.push({id,plate,make,model,year,odometer:odo,nextService:next,status:"OK"}); save(STORE.vehicles, arr);
  Notif.push("تمت إضافة مركبة"); vehicles();
}
function editVehicle(id){
  const v=load(STORE.vehicles,[]).find(x=>x.id===id);
  showModal("تعديل مركبة", `
    <div class="field"><span>اللوحة</span><input id="vp" value="${v.plate}"></div>
    <div class="field"><span>الشركة</span><input id="vmk" value="${v.make}"></div>
    <div class="field"><span>الموديل</span><input id="vmd" value="${v.model}"></div>
    <div class="field"><span>السنة</span><input id="vy" value="${v.year}"></div>
    <div class="field"><span>العداد</span><input id="vo" value="${v.odometer}"></div>
    <div class="field"><span>الصيانة القادمة</span><input type="date" id="vn" value="${v.nextService}"></div>
    <div class="field"><span>الحالة</span><select id="vs"><option ${v.status==='OK'?'selected':''}>OK</option><option ${v.status==='Due'?'selected':''}>Due</option></select></div>
    <button class="btn pri" onclick="saveVehicle(${id})">حفظ</button>
  `);
}
function saveVehicle(id){
  const arr=load(STORE.vehicles,[]);
  const i=arr.findIndex(x=>x.id===id); if(i>-1){
    arr[i].plate=gid('vp').value; arr[i].make=gid('vmk').value; arr[i].model=gid('vmd').value;
    arr[i].year=Number(gid('vy').value||'0'); arr[i].odometer=Number(gid('vo').value||'0'); arr[i].nextService=gid('vn').value; arr[i].status=gid('vs').value;
    save(STORE.vehicles, arr);
  }
  closeModal(); Notif.push("تم حفظ المركبة"); vehicles();
}

// COMPANIES
let companiesPage=1;
function companies(){
  const arr=load(STORE.companies,[]);
  renderCompanies(arr);
}
function renderCompanies(arr){
  const size=8;
  const rows = paginate(arr, companiesPage, size).map(c=>`
    <tr><td>${c.id}</td><td>${c.name}</td><td>${c.contact}</td><td>${c.contract}</td>
    <td><button class="btn" onclick="editCompany(${c.id})">تعديل</button></td></tr>`).join('');
  view.innerHTML = `
    ${card("الشركات والتعاقدات", `
      <div class="filters">
        <input id="cName" placeholder="اسم الشركة">
        <input id="cContact" placeholder="هاتف/تواصل">
        <select id="cType"><option value="شهري">شهري</option><option value="بالطلب">بالطلب</option><option value="نسبة">نسبة</option></select>
        <button class="btn pri" onclick="addCompany()">إضافة شركة</button>
      </div>
      <table class="tbl"><thead><tr><th>#</th><th>الاسم</th><th>التواصل</th><th>نوع العقد</th><th>تحكم</th></tr></thead><tbody>${rows}</tbody></table>
      ${pagerControls(arr.length, companiesPage, size, 'gotoCompanies')}
    `)}
  `;
}
function gotoCompanies(p){ companiesPage=p; companies(); }
function addCompany(){
  const name=gid('cName').value.trim(); const contact=gid('cContact').value.trim(); const type=gid('cType').value;
  if(!name) return alert("أدخل اسم الشركة");
  const arr=load(STORE.companies,[]); const id=(arr.at(-1)?.id||0)+1; arr.push({id,name,contact,contract:type});
  save(STORE.companies, arr); Notif.push("تمت إضافة شركة"); companies();
}
function editCompany(id){
  const c=load(STORE.companies,[]).find(x=>x.id===id);
  showModal("تعديل شركة", `
    <div class="field"><span>الاسم</span><input id="cn" value="${c.name}"></div>
    <div class="field"><span>التواصل</span><input id="cc" value="${c.contact}"></div>
    <div class="field"><span>نوع العقد</span><select id="ct"><option ${c.contract==='شهري'?'selected':''}>شهري</option><option ${c.contract==='بالطلب'?'selected':''}>بالطلب</option><option ${c.contract==='نسبة'?'selected':''}>نسبة</option></select></div>
    <button class="btn pri" onclick="saveCompany(${id})">حفظ</button>
  `);
}
function saveCompany(id){
  const arr=load(STORE.companies,[]);
  const i=arr.findIndex(x=>x.id===id); if(i>-1){
    arr[i].name=gid('cn').value.trim(); arr[i].contact=gid('cc').value.trim(); arr[i].contract=gid('ct').value;
    save(STORE.companies, arr);
  }
  closeModal(); Notif.push("تم حفظ الشركة"); companies();
}

// ACCOUNTING (filters + CSV export)
function accounting(){
  const today = new Date().toISOString().slice(0,10);
  const start = new Date(Date.now()-7*86400000).toISOString().slice(0,10);
  view.innerHTML = `
    ${card("المحاسبة", `
      <div class="filters">
        <input type="date" id="from" value="${start}">
        <input type="date" id="to" value="${today}">
        <select id="state"><option value="">كل الحالات</option><option value="pending">معلّق</option><option value="in-progress">قيد التنفيذ</option><option value="done">تم التسليم</option></select>
        <input id="minAmt" placeholder="حد أدنى للمبلغ">
        <input id="maxAmt" placeholder="حد أقصى للمبلغ">
        <button class="btn" onclick="filterReport()">عرض</button>
      </div>
      <div style="display:flex;gap:8px;margin:8px 0">
        <button class="btn pri" onclick="exportCSV()">تصدير CSV</button>
      </div>
      <table class="tbl" id="repTbl"><thead><tr><th>التاريخ</th><th>الشركة</th><th>الكود</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody></tbody></table>
    `)}
  `;
  filterReport();
}
function filterReport(){
  const f=gid('from').value, t=gid('to').value, s=gid('state').value, min=parseFloat(gid('minAmt').value||'0'), max=parseFloat(gid('maxAmt').value||'999999');
  const rows = load(STORE.orders,[]).filter(o=>(!s||o.status===s)&&o.date>=f&&o.date<=t && o.amount>=min && o.amount<=max);
  const tbody=document.querySelector('#repTbl tbody');
  tbody.innerHTML = rows.map(o=>`<tr><td>${o.date}</td><td>${o.company}</td><td>${o.code}</td><td>${o.status}</td><td>${o.amount.toFixed(3)}</td></tr>`).join('');
}
function exportCSV(){
  const rows=[["التاريخ","الشركة","الكود","الحالة","المبلغ"]];
  document.querySelectorAll('#repTbl tbody tr').forEach(tr=>{ rows.push(Array.from(tr.children).map(td=>td.textContent)); });
  const csv = rows.map(r=>r.join(",")).join("\n");
  const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download="accounting.csv"; a.click();
}

// REPORTS (simple KPIs summaries)
function reports(){
  const orders=load(STORE.orders,[]);
  const byState = orders.reduce((a,o)=>{ a[o.status]=(a[o.status]||0)+1; return a; },{});
  view.innerHTML = `
    ${card("التقارير المختصرة", `
      <div class="kpis">
        <div class="kpi"><div class="t">إجمالي الطلبات</div><div class="v">${orders.length}</div></div>
        <div class="kpi"><div class="t">تم التسليم</div><div class="v">${byState['done']||0}</div></div>
        <div class="kpi"><div class="t">قيد التنفيذ</div><div class="v">${byState['in-progress']||0}</div></div>
        <div class="kpi"><div class="t">معلّق</div><div class="v">${byState['pending']||0}</div></div>
      </div>
      <div style="margin-top:10px">اختر تقريرًا من الاختصارات في الرئيسية لمزيد من التفاصيل.</div>
    `)}
  `;
}

// Developer settings (full control)
function dev(){
  const u=(sessionStorage.getItem("AT_USER")||"");
  if(u.toLowerCase()!=="ahmedallam"){ view.innerHTML=card("إعدادات المطوّر","هذه الصفحة متاحة للمبرمج فقط."); return; }
  const s = loadSettings();
  view.innerHTML = `
    <h3>إعدادات المطوّر — تحكم كامل</h3>

    ${card("الثيم والمظهر",`
      <div class="filters">
        <label>لون رئيسي<input type="color" id="brand" value="${s.brand||'#6366f1'}"></label>
        <label>لون ثانوي<input type="color" id="brand2" value="${s.brand2||'#3b82f6'}"></label>
        <label>خلفية<input type="color" id="bg" value="${s.bg||'#eef2f7'}"></label>
        <label>البطاقات<input type="color" id="card" value="${s.card||'#ffffff'}"></label>
        <label>النص<input type="color" id="text" value="${s.text||'#0f172a'}"></label>
        <label>قوة البلر<input type="range" id="blurStrength" min="0" max="20" value="${s.blurStrength??10}"></label>
        <label><input type="checkbox" id="blurDark" ${s.blurDark?'checked':''}> خلفية سبلاش غامقة</label>
        <label>نمط الخريطة
          <select id="mapStyle">
            <option value="osm" ${s.mapStyle!=='toner'?'selected':''}>OSM</option>
            <option value="toner" ${s.mapStyle==='toner'?'selected':''}>Toner</option>
          </select>
        </label>
        <button class="btn pri" onclick="saveTheme()">حفظ الثيم</button>
      </div>
    `)}

    ${card("إدارة القائمة",`
      <div style="display:grid;gap:8px">
        ${['dashboard','assign','orders','drivers','vehicles','companies','accounting','reports','dev'].map(k=>`
          <div style="display:flex;gap:8px;align-items:center">
            <code style="min-width:140px">#${k}</code>
            <input id="lbl_${k}" placeholder="تسمية مخصصة" value="${(s.menu&&s.menu[k]&&s.menu[k].label)||''}">
            <label><input type="checkbox" id="hid_${k}" ${(s.menu&&s.menu[k]&&s.menu[k].hidden)?'checked':''}> إخفاء</label>
          </div>
        `).join('')}
        <div><button class="btn pri" onclick="saveMenu()">حفظ القائمة</button></div>
      </div>
    `)}

    ${card("إدارة المستخدمين",`
      <div class='filters'>
        <input id='usrDisp' placeholder='الاسم الظاهر'>
        <input id='usrName' placeholder='اسم المستخدم'>
        <input id='usrPass' placeholder='كلمة المرور'>
        <select id='usrRole'><option value='user'>مستخدم</option><option value='admin'>مدير</option><option value='developer'>مطور</option></select>
        <button class='btn pri' id='usrAdd'>إضافة</button>
      </div>
      <table class='tbl'><thead><tr><th>#</th><th>الاسم</th><th>اسم المستخدم</th><th>الدور</th><th>تحكم</th></tr></thead><tbody id='usrT'></tbody></table>
    `)}

    ${card("بيانات تجريبية سريعة",`
      <div class='filters' style='grid-template-columns:3fr 1fr'>
        <input id='seedDrivers' placeholder='أدخل أسماء سائقين مفصولة بفواصل'>
        <button class='btn' onclick='seedAddDrivers()'>إضافة سائقين</button>
      </div>
      <div style='display:flex;gap:8px;flex-wrap:wrap'>
        <button class='btn' onclick='resetSeed(\"drivers\")'>إعادة سائقين</button>
        <button class='btn' onclick='resetSeed(\"orders\")'>إعادة طلبات</button>
        <button class='btn' onclick='resetSeed(\"vehicles\")'>إعادة مركبات</button>
      </div>
    `)}

    ${card("استيراد/تصدير الإعدادات",`
      <div style='display:flex;gap:8px;flex-wrap:wrap'>
        <button class='btn' onclick='exportSettings()'>تصدير JSON</button>
        <input type='file' id='settingsFile' accept='.json' onchange='importSettings(event)'>
        <button class='btn' onclick='clearSettings()'>مسح الإعدادات</button>
      </div>
    `)}
  `;
  paintUsers();
  document.getElementById('usrAdd').onclick=()=>{
    const nu={display:val('usrDisp'),username:val('usrName'),password:val('usrPass'),role:val('usrRole'),active:true};
    if(!nu.username||!nu.password){ alert("أدخل اسم مستخدم وكلمة مرور"); return; }
    const arr=Users.all(); nu.id=(arr.at(-1)?.id||0)+1; arr.push(nu);
    localStorage.setItem('AT_USERS', JSON.stringify(arr)); paintUsers();
  };
  function val(id){return document.getElementById(id).value.trim();}
  function paintUsers(){
    const t=document.getElementById('usrT'); const arr=Users.all();
    t.innerHTML = arr.map(u=>`<tr><td>${u.id}</td><td>${u.display||'-'}</td><td>${u.username}</td><td>${u.role}</td>
    <td><button class='btn' onclick='resetPw(${u.id})'>كلمة مرور</button> <button class='btn' onclick='delUser(${u.id})'>حذف</button></td></tr>`).join('');
  }
}
function saveTheme(){
  const s = loadSettings();
  Object.assign(s, {
    brand: gid('brand').value, brand2: gid('brand2').value,
    bg: gid('bg').value, card: gid('card').value, text: gid('text').value,
    blurStrength: Number(gid('blurStrength').value)||10,
    blurDark: gid('blurDark').checked,
    mapStyle: gid('mapStyle').value
  });
  saveSettings(s); applyTheme(); Notif.push("تم حفظ الثيم والمظهر");
}
function saveMenu(){
  const s = loadSettings(); s.menu = s.menu || {};
  ['dashboard','assign','orders','drivers','vehicles','companies','accounting','reports','dev'].forEach(k=>{
    s.menu[k] = s.menu[k] || {};
    s.menu[k].label = gid('lbl_'+k).value || undefined;
    s.menu[k].hidden = gid('hid_'+k).checked || undefined;
  });
  saveSettings(s); applyTheme(); Notif.push("تم حفظ إعدادات القائمة");
}
function exportSettings(){
  const blob = new Blob([JSON.stringify(loadSettings(),null,2)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download="settings.json"; a.click();
}
function importSettings(ev){
  const f=ev.target.files[0]; if(!f) return;
  const fr=new FileReader(); fr.onload=()=>{ try{ saveSettings(JSON.parse(fr.result)); applyTheme(); Notif.push('تم استيراد الإعدادات'); }catch(e){ alert('ملف غير صالح'); } };
  fr.readAsText(f);
}
function clearSettings(){ localStorage.removeItem(SETTINGS_KEY); applyTheme(); Notif.push("تم مسح الإعدادات"); }
function seedAddDrivers(){
  const v = (document.getElementById('seedDrivers').value||"").split(",").map(x=>x.trim()).filter(Boolean);
  let arr=load(STORE.drivers,[]); let next = (arr.at(-1)?.id||0)+1;
  v.forEach(n=>arr.push({id:next++, name:n, phone:"", vehicle:""}));
  save(STORE.drivers, arr); Notif.push("تمت إضافة "+v.length+" سائق"); drivers();
}
function resetSeed(which){
  if(which==="drivers"){ localStorage.removeItem(STORE.drivers); }
  if(which==="orders"){ localStorage.removeItem(STORE.orders); }
  if(which==="vehicles"){ localStorage.removeItem(STORE.vehicles); }
  Notif.push("تمت إعادة تعيين بيانات "+which); location.reload();
}

// Modal helpers
function showModal(title, body){ gid('modalTitle').textContent=title; gid('modalBody').innerHTML=body; gid('modal').style.display='grid'; }
function closeModal(){ gid('modal').style.display='none'; }

// Users helpers
window.Users = window.Users || { all:()=>JSON.parse(localStorage.getItem("AT_USERS")||"[]"),
  find:(u)=>Users.all().find(x=>x.username.toLowerCase()===String(u||'').toLowerCase())
};
window.resetPw=(id)=>{ const pw=prompt("كلمة المرور الجديدة:",""); if(!pw) return;
  const arr=Users.all(); const i=arr.findIndex(x=>x.id==id); if(i>-1){arr[i].password=pw; localStorage.setItem('AT_USERS', JSON.stringify(arr)); dev();}};
window.delUser=(id)=>{ if(!confirm("تأكيد حذف المستخدم؟"))return;
  const arr=Users.all().filter(x=>x.id!=id); localStorage.setItem('AT_USERS', JSON.stringify(arr)); dev();};

// Routes
routes["#/dashboard"]=dashboard;
routes["#/assign"]=assign;
routes["#/orders"]=orders;
routes["#/drivers"]=drivers;
routes["#/vehicles"]=vehicles;
routes["#/companies"]=companies;
routes["#/accounting"]=accounting;
routes["#/reports"]=reports;
routes["#/dev"]=dev;

function nav(hash){ (routes[hash]||dashboard)(); }
window.addEventListener('hashchange',()=>nav(location.hash));

// Init
(function(){
  applyTheme();
  const u=(sessionStorage.getItem("AT_USER")||"");
  if(u && u.toLowerCase()==="ahmedallam") document.getElementById('dev-item').style.display='block';
  if(!location.hash) location.hash="#/dashboard";
  nav(location.hash);
})();

function gid(id){return document.getElementById(id);}
