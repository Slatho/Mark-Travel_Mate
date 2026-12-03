'use strict';

const STORAGE_KEY = 'markTravelMate.demo.v1';
const ADMIN_EMAIL = 'admin@marktravelmate.demo';
const ADMIN_PASSWORD_HASH = 'c852f6f6f219c028d3c6920b43dcaa096bb818d2f9a8bb60d71ca3d14211f14c';
const CITIES = ['Gaborone','Francistown','Palapye','Maun','Serowe','Kanye','Mahalapye','Kasane','Ghanzi','Jwaneng','Mochudi','Lobatse'];
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];

function isoDate(offset=0) {
  const d = new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+offset);
  return d.toISOString().slice(0,10);
}
function makeId(prefix) { return `${prefix}-${Math.random().toString(36).slice(2,7).toUpperCase()}${Date.now().toString(36).slice(-3).toUpperCase()}`; }
function safe(value='') { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function money(value) { return `P ${Number(value||0).toLocaleString('en-BW',{minimumFractionDigits:2,maximumFractionDigits:2})}`; }
function initials(name='MT') { return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase() || 'MT'; }
function hashText(value) {
  if (!window.crypto?.subtle) return Promise.reject(new Error('Secure password hashing is unavailable in this browser. Use a current browser over localhost or HTTPS.'));
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)).then(buf => [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join(''));
}

function seedState() {
  const companyA = {id:'COMP-001',name:'Golden Route Coaches',registration:'BW-COMP-0001',email:'operations@goldenroute.demo',phone:'+267 71 000 001',address:'Gaborone, Botswana',status:'approved',createdAt:new Date().toISOString(),ownerUserId:null,logoName:'',sample:true};
  const companyB = {id:'COMP-002',name:'Northstar Express',registration:'BW-COMP-0002',email:'travel@northstar.demo',phone:'+267 71 000 002',address:'Francistown, Botswana',status:'approved',createdAt:new Date().toISOString(),ownerUserId:null,logoName:'',sample:true};
  const busA = {id:'BUS-001',companyId:companyA.id,plate:'B 123 AAB',make:'Mercedes-Benz',model:'Tourismo',year:2022,colour:'Black / Gold',capacity:50,layout:'2 + 2',photoName:'golden-route-coach.jpg',documentName:'sample-vehicle-doc.pdf',status:'approved',createdAt:new Date().toISOString(),sample:true};
  const busB = {id:'BUS-002',companyId:companyB.id,plate:'B 456 AAC',make:'MAN',model:'Lion’s Coach',year:2023,colour:'Silver',capacity:45,layout:'2 + 2',photoName:'northstar-coach.jpg',documentName:'sample-vehicle-doc.pdf',status:'approved',createdAt:new Date().toISOString(),sample:true};
  return {
    version:1,
    users:[{id:'ADMIN-001',name:'Platform Administrator',email:ADMIN_EMAIL,phone:'',role:'admin',passwordHash:ADMIN_PASSWORD_HASH,createdAt:new Date().toISOString(),sample:true}],
    companies:[companyA,companyB],
    buses:[busA,busB],
    drivers:[],
    trips:[
      {id:'TRIP-GBE-FRW-01',companyId:companyA.id,busId:busA.id,driverId:null,origin:'Gaborone',destination:'Francistown',date:isoDate(1),departure:'07:30',arrival:'13:00',fare:290,seats:50,status:'scheduled',sample:true},
      {id:'TRIP-GBE-PAE-02',companyId:companyB.id,busId:busB.id,driverId:null,origin:'Gaborone',destination:'Palapye',date:isoDate(1),departure:'09:00',arrival:'12:15',fare:150,seats:45,status:'scheduled',sample:true},
      {id:'TRIP-FRW-GBE-03',companyId:companyB.id,busId:busB.id,driverId:null,origin:'Francistown',destination:'Gaborone',date:isoDate(2),departure:'08:00',arrival:'13:30',fare:290,seats:45,status:'scheduled',sample:true},
      {id:'TRIP-GBE-MAUN-04',companyId:companyA.id,busId:busA.id,driverId:null,origin:'Gaborone',destination:'Maun',date:isoDate(3),departure:'06:30',arrival:'15:00',fare:420,seats:50,status:'scheduled',sample:true},
      {id:'TRIP-PAE-FRW-05',companyId:companyA.id,busId:busA.id,driverId:null,origin:'Palapye',destination:'Francistown',date:isoDate(4),departure:'10:00',arrival:'12:30',fare:135,seats:50,status:'scheduled',sample:true}
    ],
    bookings:[],
    currentUserId:null
  };
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return seedState();
    const base = seedState();
    return {...base,...parsed,users:Array.isArray(parsed.users)?parsed.users:base.users,companies:Array.isArray(parsed.companies)?parsed.companies:base.companies,buses:Array.isArray(parsed.buses)?parsed.buses:base.buses,drivers:Array.isArray(parsed.drivers)?parsed.drivers:base.drivers,trips:Array.isArray(parsed.trips)?parsed.trips:base.trips,bookings:Array.isArray(parsed.bookings)?parsed.bookings:base.bookings};
  } catch { return seedState(); }
}
let state = loadState();
let currentView = 'home';
let authMode = 'login';
let bookingTab = 'upcoming';
let activeAdminTab = 'overview';
let bookingTripId = null;
let selectedAdminFilter = 'pending';

function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function currentUser() { return state.users.find(u=>u.id===state.currentUserId) || null; }
function companyFor(user) { return user?.companyId ? state.companies.find(c=>c.id===user.companyId) : state.companies.find(c=>c.ownerUserId===user?.id); }
function getCompany(id) { return state.companies.find(c=>c.id===id); }
function getBus(id) { return state.buses.find(b=>b.id===id); }
function getDriver(id) { return state.drivers.find(d=>d.id===id); }
function getTrip(id) { return state.trips.find(t=>t.id===id); }
function getUser(id) { return state.users.find(u=>u.id===id); }
function availableSeats(trip) { const used=state.bookings.filter(b=>b.tripId===trip.id && b.status==='confirmed').reduce((n,b)=>n+Number(b.passengers),0); return Math.max(0,Number(trip.seats)-used); }
function tripCompanyName(trip) { return getCompany(trip.companyId)?.name || 'Transport operator'; }
function tripBus(trip) { return getBus(trip.busId); }
function tripIsVisible(trip) { const c=getCompany(trip.companyId), b=getBus(trip.busId); return trip.status==='scheduled' && c?.status==='approved' && b?.status==='approved' && availableSeats(trip)>0; }
function toast(message) { const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),3200); }
function statusPill(status) { const s=String(status||'pending').toLowerCase(); return `<span class="status-pill ${s}">${safe(s)}</span>`; }
function go(view) {
  const user=currentUser();
  if (['profile','trips'].includes(view) && !user) { openAuth('login'); toast('Sign in to view your travel space.'); return; }
  if (view==='driver' && user && user.role!=='driver' && user.role!=='admin') { toast('Driver portal is for registered drivers.'); view='driver'; }
  if (view==='operator' && user && user.role!=='operator' && user.role!=='admin') { toast('Operator portal is for transport companies.'); }
  if (view==='admin' && user?.role!=='admin') { toast('Administrator sign-in is required.'); openAuth('login'); return; }
  currentView=view;
  $$('.view').forEach(el=>el.classList.toggle('active',el.id===`view-${view}`));
  $$('[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===view));
  $('.desktop-nav')?.classList.remove('mobile-open');
  $('#menu-toggle').textContent='☰';
  renderView(view);
  window.scrollTo({top:0,behavior:'smooth'});
}
function renderView(view) {
  if(view==='book') renderTrips();
  if(view==='trips') renderBookings();
  if(view==='profile') renderProfile();
  if(view==='driver') renderDriverPortal();
  if(view==='operator') renderOperatorPortal();
  if(view==='admin') renderAdmin();
}
function populateCitySelects() {
  const options=CITIES.map(c=>`<option value="${safe(c)}">${safe(c)}</option>`).join('');
  ['home-from','home-to','search-from','search-to'].forEach(id=>{
    const el=$(`#${id}`); if(!el) return;
    const first=el.options[0]?.outerHTML||'<option value="">Choose</option>';
    const selected=el.value; el.innerHTML=first+options; if(selected) el.value=selected;
  });
}
function setDefaultDates() {
  const min=isoDate(0);
  ['home-date','search-date'].forEach(id=>{const el=$(`#${id}`);el.min=min;if(!el.value)el.value=isoDate(1);});
}
function renderTrips(filter={}) {
  const from=filter.origin ?? $('#search-from')?.value ?? '';
  const to=filter.destination ?? $('#search-to')?.value ?? '';
  const date=filter.date ?? $('#search-date')?.value ?? '';
  const found=state.trips.filter(t=>tripIsVisible(t) && (!from||t.origin===from) && (!to||t.destination===to) && (!date||t.date===date)).sort((a,b)=>(a.date+a.departure).localeCompare(b.date+b.departure));
  $('#results-title').textContent=(from&&to)?`${from} to ${to}`:'Discover bus trips';
  $('#result-count').textContent=`${found.length} ${found.length===1?'trip':'trips'}`;
  if(!found.length){$('#trip-list').innerHTML=`<div class="empty-state"><strong>No departures found</strong><p>Try another date or route. Approved operators will appear here when they publish available services.</p><button class="btn btn-outline" data-clear-search>Clear filters</button></div>`;return;}
  $('#trip-list').innerHTML=found.map(t=>{
    const bus=tripBus(t), company=getCompany(t.companyId), driver=getDriver(t.driverId);
    return `<article class="trip-card">
      <div class="trip-company"><span class="operator-logo">${safe(initials(company?.name||'MT'))}</span><div><strong>${safe(company?.name||'Transport operator')}</strong><small>${safe(bus?.make||'Coach')} ${safe(bus?.model||'')}</small></div></div>
      <div class="trip-meta"><strong>${safe(t.departure)} <span class="muted">→ ${safe(t.arrival)}</span></strong><small>${safe(t.origin)} to ${safe(t.destination)}</small><small>${safe(new Date(t.date+'T12:00:00').toLocaleDateString('en-BW',{weekday:'short',day:'numeric',month:'short'}))}</small></div>
      <div class="trip-meta"><strong>${availableSeats(t)} seats left</strong><small>${bus?`${safe(bus.layout||'Standard')} seating`: 'Coach service'}</small><small>${driver?'Driver assigned':'Driver to be assigned'}</small></div>
      <div class="trip-price"><strong>${money(t.fare)}</strong><small>per passenger</small></div>
      <button class="btn btn-gold btn-book" data-book-trip="${safe(t.id)}">Book seat <span>→</span></button>
    </article>`;
  }).join('');
}
function renderBookings() {
  const user=currentUser();
  if(!user){$('#booking-list').innerHTML=`<div class="empty-state"><strong>Sign in to see your trips</strong><p>Your confirmed reservations will appear here.</p><button class="btn btn-gold" id="booking-signin">Sign in</button></div>`;return;}
  const today=isoDate(0);
  const list=state.bookings.filter(b=>b.userId===user.id && (bookingTab==='cancelled'?b.status==='cancelled':bookingTab==='past'?b.status==='confirmed'&&b.date<today:b.status==='confirmed'&&b.date>=today)).sort((a,b)=>(a.date+a.departure).localeCompare(b.date+b.departure));
  if(!list.length){$('#booking-list').innerHTML=`<div class="empty-state"><strong>No ${bookingTab} bookings yet</strong><p>When you book a trip, your reservation details and reference will be shown here.</p><button class="btn btn-gold" data-view="book">Find a trip ↗</button></div>`;return;}
  $('#booking-list').innerHTML=list.map(b=>`<article class="booking-card"><div class="booking-main"><span class="booking-stamp">${safe(b.date.slice(8,10))}<small>${safe(new Date(b.date+'T12:00:00').toLocaleDateString('en-BW',{month:'short'}).toUpperCase())}</small></span><div><strong>${safe(b.origin)} <span style="color:var(--gold)">→</span> ${safe(b.destination)}</strong><small>${safe(tripCompanyName({companyId:b.companyId}))} · ${safe(b.departure)} · Ref ${safe(b.reference)}</small><small>${safe(b.passengers)} passenger(s) · ${safe(b.paymentMethod)}</small></div></div><div class="booking-side"><div><strong>${money(b.total)}</strong><small>${safe(b.paymentStatus||'Payment due at station')}</small></div>${statusPill(b.status)}${bookingTab==='upcoming'?`<button class="btn-mini reject" style="margin-top:8px" data-cancel-booking="${safe(b.id)}">Cancel booking</button>`:''}</div></article>`).join('');
}
function renderProfile() {
  const user=currentUser();
  if(!user){$('#profile-content').innerHTML='<div class="empty-state">Sign in to view your profile.</div>';return;}
  const company=companyFor(user), driver=state.drivers.find(d=>d.userId===user.id);
  $('#profile-content').innerHTML=`<section class="panel"><div class="account-summary"><span class="avatar">${safe(initials(user.name))}</span><div><strong>${safe(user.name)}</strong><small>${safe(user.email)} · ${safe(user.role.toUpperCase())}</small></div></div><div class="info-row"><span>Mobile / WhatsApp</span><strong>${safe(user.phone||'Not added')}</strong></div><div class="info-row"><span>Account created</span><strong>${safe(new Date(user.createdAt).toLocaleDateString('en-BW'))}</strong></div><div class="info-row"><span>Account type</span><strong>${safe(user.role)}</strong></div>${company?`<div class="info-row"><span>Company</span><strong>${safe(company.name)} · ${safe(company.status)}</strong></div>`:''}${driver?`<div class="info-row"><span>Driver vetting</span><strong>${safe(driver.status)}</strong></div>`:''}<div class="panel-actions"><button class="btn btn-outline" id="profile-edit">Edit contact details</button><button class="btn btn-quiet" id="signout">Sign out</button></div></section><section class="panel"><h3>Quick access</h3><p>Continue to the part of Mark Travel Mate that matches your account.</p><div class="panel-actions"><button class="btn btn-outline" data-view="trips">My bookings</button>${user.role==='driver'?'<button class="btn btn-outline" data-view="driver">Driver portal</button>':''}${user.role==='operator'?'<button class="btn btn-outline" data-view="operator">Operator dashboard</button>':''}${user.role==='admin'?'<button class="btn btn-gold" data-view="admin">Admin centre</button>':''}</div></section>`;
}
function renderDriverPortal() {
  const user=currentUser();
  if(!user){$('#driver-content').innerHTML=`<div class="empty-state"><strong>Driver registration</strong><p>Sign in or create a driver account to submit your details for verification.</p><button class="btn btn-gold" id="driver-register">Create driver account</button></div>`;return;}
  if(user.role!=='driver'&&user.role!=='admin'){$('#driver-content').innerHTML=`<div class="empty-state"><strong>This is a driver account area</strong><p>Sign out and register a dedicated driver account to apply.</p><button class="btn btn-outline" id="driver-switch">Sign out</button></div>`;return;}
  const driver=state.drivers.find(d=>d.userId===user.id);
  if(!driver){$('#driver-content').innerHTML=`<div class="panel"><h3>Driver application</h3><p>Your account is registered, but a driver vetting application has not been submitted.</p><button class="btn btn-gold" id="driver-application-open">Complete driver application</button></div>`;return;}
  const trips=state.trips.filter(t=>t.driverId===driver.id);
  $('#driver-content').innerHTML=`<div class="portal-grid"><section class="panel"><div class="account-summary"><span class="avatar">${safe(initials(user.name))}</span><div><strong>${safe(user.name)}</strong><small>Driver profile · ${safe(driver.licenseNumber)}</small></div></div><div class="info-row"><span>Verification status</span>${statusPill(driver.status)}</div><div class="info-row"><span>Driver's licence</span><strong>${safe(driver.licenseFile||'File not listed')}</strong></div><div class="info-row"><span>Licence expiry</span><strong>${safe(driver.licenseExpiry)}</strong></div><div class="info-row"><span>Vehicle registration</span><strong>${safe(driver.plate)}</strong></div><div class="info-row"><span>Vehicle</span><strong>${safe(driver.make)} ${safe(driver.model)} · ${safe(driver.colour)}</strong></div><div class="status-explainer">${driver.status==='pending'?'<strong>Under review.</strong> Your profile is awaiting administrator verification. You cannot be assigned to published trips yet.':driver.status==='approved'?'<strong>Approved.</strong> Your driver profile has passed the platform review. An operator may now assign you to a trip.':'<strong>Action required.</strong> Your application was not approved. Contact platform support and resubmit accurate information.'}</div></section><section class="panel"><h3>Assigned trips</h3><p>Trips assigned to your driver profile by an approved transport operator.</p>${trips.length?trips.map(t=>`<div class="info-row"><span>${safe(t.date)} · ${safe(t.departure)}</span><strong>${safe(t.origin)} → ${safe(t.destination)}</strong></div>`).join(''):'<div class="empty-state">No trips have been assigned yet.</div>'}</section></div>`;
}
function renderOperatorPortal() {
  const user=currentUser();
  if(!user){$('#operator-content').innerHTML=`<div class="portal-grid"><section class="panel"><h3>Already an operator?</h3><p>Sign in to manage your company's fleet and scheduled trips.</p><button class="btn btn-gold" id="operator-signin">Sign in</button></section><section class="panel"><h3>New transport company</h3><p>Register your company and submit supporting documents for verification.</p><button class="btn btn-outline" id="operator-register">Register company</button></section></div>`;return;}
  if(user.role!=='operator'&&user.role!=='admin'){$('#operator-content').innerHTML=`<div class="empty-state"><strong>Operator account required</strong><p>Use a company operator account to register fleets and manage trips.</p><button class="btn btn-outline" id="operator-switch">Sign out</button></div>`;return;}
  const company=companyFor(user);
  if(!company){$('#operator-content').innerHTML=`<div class="empty-state"><strong>No company profile found</strong><p>Submit a transport company registration to continue.</p><button class="btn btn-gold" id="operator-register">Register company</button></div>`;return;}
  const buses=state.buses.filter(b=>b.companyId===company.id), trips=state.trips.filter(t=>t.companyId===company.id), bookings=state.bookings.filter(b=>b.companyId===company.id);
  let html=`<div class="operator-banner"><div class="mini-label">COMPANY WORKSPACE</div><strong>${safe(company.name)}</strong><p>${safe(company.registration)} · ${safe(company.address)}</p><div class="status-explainer">Company verification: ${statusPill(company.status)} ${company.status==='approved'?'Your company can publish trips using approved vehicles.':'Your company profile is awaiting review. Fleet and trip publishing controls unlock after approval.'}</div></div>`;
  if(company.status!=='approved') { html+=`<div class="panel"><h3>Application submitted</h3><p>Mark Travel Mate administrators will review the company registration information and supporting documents. You can sign in and check status here.</p><div class="info-row"><span>Registration document</span><strong>${safe(company.documentName||'Not listed')}</strong></div><div class="info-row"><span>Submitted on</span><strong>${safe(new Date(company.createdAt).toLocaleDateString('en-BW'))}</strong></div></div>`; $('#operator-content').innerHTML=html; return; }
  html+=`<div class="stat-grid"><div class="stat-card"><small>Registered buses</small><strong>${buses.length}</strong><span>${buses.filter(b=>b.status==='approved').length} approved</span></div><div class="stat-card"><small>Published trips</small><strong>${trips.filter(t=>t.status==='scheduled').length}</strong><span>Scheduled services</span></div><div class="stat-card"><small>Bookings</small><strong>${bookings.length}</strong><span>All reservations</span></div><div class="stat-card"><small>Drivers assigned</small><strong>${new Set(trips.map(t=>t.driverId).filter(Boolean)).size}</strong><span>Across company trips</span></div></div>`;
  html+=`<div class="portal-grid"><section class="panel"><h3>Register a bus</h3><p>Add a vehicle to your fleet. New vehicle records are reviewed before they can be assigned to public trips.</p><form id="bus-form" class="form-grid"><label class="field"><span>PLATE / REGISTRATION</span><input name="plate" required placeholder="e.g. B 123 ABC"></label><label class="field"><span>MAKE</span><input name="make" required placeholder="Mercedes-Benz"></label><label class="field"><span>MODEL</span><input name="model" required placeholder="Tourismo"></label><label class="field"><span>YEAR</span><input name="year" type="number" min="1990" max="2035" required placeholder="2024"></label><label class="field"><span>COLOUR</span><input name="colour" required placeholder="White / Gold"></label><label class="field"><span>SEATING CAPACITY</span><input name="capacity" type="number" min="1" max="100" required placeholder="50"></label><label class="field"><span>SEAT CONFIGURATION</span><select name="layout"><option>2 + 2</option><option>2 + 1</option><option>1 + 1</option><option>Other</option></select></label><label class="field"><span>VEHICLE PHOTO</span><input class="file-input" name="photo" type="file" accept="image/*" required></label><label class="field full"><span>VEHICLE DOCUMENT / ROADWORTHY RECORD</span><input class="file-input" name="document" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label><div class="form-actions full"><button class="btn btn-gold" type="submit">Add bus to fleet ↗</button></div></form><p class="helper-text">Prototype note: file names are recorded locally for demonstration; actual document uploads require secure server-side storage.</p></section>`;
  const approvedDrivers=state.drivers.filter(d=>d.status==='approved');
  const approvedBuses=buses.filter(b=>b.status==='approved');
  html+=`<section class="panel"><h3>Publish a trip</h3><p>Schedule an intercity service using an approved bus. Approved drivers can be assigned to the trip.</p>${approvedBuses.length?`<form id="trip-form" class="form-grid"><label class="field full"><span>BUS</span><select name="busId" required>${approvedBuses.map(b=>`<option value="${safe(b.id)}">${safe(b.plate)} · ${safe(b.make)} ${safe(b.model)} · ${b.capacity} seats</option>`).join('')}</select></label><label class="field"><span>FROM</span><select name="origin" required>${CITIES.map(c=>`<option>${safe(c)}</option>`).join('')}</select></label><label class="field"><span>TO</span><select name="destination" required>${CITIES.filter(c=>c!=='Gaborone').map(c=>`<option>${safe(c)}</option>`).join('')}</select></label><label class="field"><span>TRAVEL DATE</span><input name="date" type="date" min="${isoDate(0)}" value="${isoDate(1)}" required></label><label class="field"><span>FARE (BWP)</span><input name="fare" type="number" min="1" step="0.01" required placeholder="250"></label><label class="field"><span>DEPARTURE</span><input name="departure" type="time" required></label><label class="field"><span>ARRIVAL</span><input name="arrival" type="time" required></label><label class="field full"><span>ASSIGN DRIVER (OPTIONAL)</span><select name="driverId"><option value="">Assign later</option>${approvedDrivers.map(d=>`<option value="${safe(d.id)}">${safe(getUser(d.userId)?.name||'Driver')} · ${safe(d.plate)}</option>`).join('')}</select></label><div class="form-actions full"><button class="btn btn-gold" type="submit">Publish trip ↗</button></div></form>`:`<div class="empty-state"><strong>No approved bus yet</strong><p>Add your fleet above. An administrator must approve a vehicle before you can schedule it.</p></div>`}</section></div>`;
  html+=`<section class="panel panel-wide" style="margin-top:16px"><h3>Your fleet</h3><div class="table-wrap"><table><thead><tr><th>BUS</th><th>VEHICLE</th><th>CAPACITY</th><th>DOCUMENT</th><th>STATUS</th></tr></thead><tbody>${buses.map(b=>`<tr><td>${safe(b.plate)}</td><td>${safe(b.make)} ${safe(b.model)}<small>${safe(b.colour)} · ${safe(b.year)}</small></td><td>${safe(b.capacity)}</td><td>${safe(b.documentName||'—')}</td><td>${statusPill(b.status)}</td></tr>`).join('')||'<tr><td colspan="5">No buses registered yet.</td></tr>'}</tbody></table></div></section>`;
  html+=`<section class="panel panel-wide" style="margin-top:16px"><h3>Scheduled services</h3><div class="table-wrap"><table><thead><tr><th>ROUTE</th><th>DATE / TIME</th><th>VEHICLE</th><th>FARE</th><th>BOOKINGS</th><th>STATUS</th></tr></thead><tbody>${trips.map(t=>{const bus=getBus(t.busId);return `<tr><td>${safe(t.origin)} → ${safe(t.destination)}</td><td>${safe(t.date)}<small>${safe(t.departure)} – ${safe(t.arrival)}</small></td><td>${safe(bus?.plate||'—')}</td><td>${money(t.fare)}</td><td>${state.bookings.filter(b=>b.tripId===t.id&&b.status==='confirmed').length}</td><td>${statusPill(t.status)}</td></tr>`;}).join('')||'<tr><td colspan="6">No trips published yet.</td></tr>'}</tbody></table></div></section>`;
  html+=`<section class="panel panel-wide" style="margin-top:16px"><h3>Passenger bookings</h3><div class="table-wrap"><table><thead><tr><th>REFERENCE</th><th>PASSENGER</th><th>ROUTE</th><th>DATE</th><th>PASSENGERS</th><th>TOTAL</th></tr></thead><tbody>${bookings.map(b=>`<tr><td>${safe(b.reference)}</td><td>${safe(getUser(b.userId)?.name||'Passenger')}</td><td>${safe(b.origin)} → ${safe(b.destination)}</td><td>${safe(b.date)}</td><td>${safe(b.passengers)}</td><td>${money(b.total)}</td></tr>`).join('')||'<tr><td colspan="6">No passenger bookings yet.</td></tr>'}</tbody></table></div></section>`;
  $('#operator-content').innerHTML=html;
}
function renderAdmin() {
  const user=currentUser();
  if(!user||user.role!=='admin') { $('#admin-content').innerHTML=`<div class="empty-state"><strong>Administrator access only</strong><p>Sign in with the demo administrator account shown on the sign-in panel.</p><button class="btn btn-gold" id="admin-signin">Administrator sign in</button></div>`;return; }
  const pendingCompanies=state.companies.filter(c=>c.status==='pending').length,pendingDrivers=state.drivers.filter(d=>d.status==='pending').length,pendingBuses=state.buses.filter(b=>b.status==='pending').length;
  const bookings=state.bookings.filter(b=>b.status==='confirmed');
  let html=`<div class="stat-grid"><div class="stat-card"><small>Registered users</small><strong>${state.users.filter(u=>u.role!=='admin').length}</strong><span>All account types</span></div><div class="stat-card"><small>Companies awaiting review</small><strong>${pendingCompanies}</strong><span>Transport operators</span></div><div class="stat-card"><small>Drivers awaiting review</small><strong>${pendingDrivers}</strong><span>Driver applications</span></div><div class="stat-card"><small>Confirmed bookings</small><strong>${bookings.length}</strong><span>Demo reservations</span></div></div>`;
  html+=`<div class="admin-nav">${[['overview','Overview'],['companies','Companies'],['drivers','Drivers'],['vehicles','Vehicles'],['trips','Trips'],['bookings','Bookings'],['users','Users']].map(([id,label])=>`<button class="${activeAdminTab===id?'active':''}" data-admin-tab="${id}">${label}${id==='companies'&&pendingCompanies?` · ${pendingCompanies}`:''}${id==='drivers'&&pendingDrivers?` · ${pendingDrivers}`:''}${id==='vehicles'&&pendingBuses?` · ${pendingBuses}`:''}</button>`).join('')}</div>`;
  html+=`<section class="admin-section ${activeAdminTab==='overview'?'active':''}" data-admin-section="overview"><div class="portal-grid"><div class="panel"><h3>Applications needing attention</h3><div class="info-row"><span>Company registrations</span><strong>${pendingCompanies}</strong></div><div class="info-row"><span>Driver vetting applications</span><strong>${pendingDrivers}</strong></div><div class="info-row"><span>Vehicle documents</span><strong>${pendingBuses}</strong></div></div><div class="panel"><h3>Platform snapshot</h3><div class="info-row"><span>Approved operators</span><strong>${state.companies.filter(c=>c.status==='approved').length}</strong></div><div class="info-row"><span>Approved drivers</span><strong>${state.drivers.filter(d=>d.status==='approved').length}</strong></div><div class="info-row"><span>Published trips</span><strong>${state.trips.filter(t=>t.status==='scheduled').length}</strong></div><div class="info-row"><span>Fleet vehicles</span><strong>${state.buses.length}</strong></div></div></div><section class="panel" style="margin-top:16px"><h3>Review queue</h3><p>Applications and vehicles are not visible to customers as available services until they are approved.</p><div class="info-row"><span>Company approvals</span><button class="btn-mini" data-admin-tab="companies">Review ${pendingCompanies}</button></div><div class="info-row"><span>Driver vetting</span><button class="btn-mini" data-admin-tab="drivers">Review ${pendingDrivers}</button></div><div class="info-row"><span>Vehicle approvals</span><button class="btn-mini" data-admin-tab="vehicles">Review ${pendingBuses}</button></div></section></section>`;
  html+=adminCompanySection();
  html+=adminDriverSection();
  html+=adminVehicleSection();
  html+=adminTripsSection();
  html+=adminBookingsSection();
  html+=adminUsersSection();
  $('#admin-content').innerHTML=html;
}
function adminCompanySection(){return `<section class="admin-section ${activeAdminTab==='companies'?'active':''}" data-admin-section="companies"><div class="panel"><h3>Transport company applications</h3><p>Review business identity and supporting registration information.</p><div class="table-wrap"><table><thead><tr><th>COMPANY</th><th>REGISTRATION</th><th>CONTACT</th><th>DOCUMENT</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>${state.companies.map(c=>`<tr><td>${safe(c.name)}</td><td>${safe(c.registration)}</td><td>${safe(c.email)}<small>${safe(c.phone)}</small></td><td>${safe(c.documentName||'Sample / not uploaded')}</td><td>${statusPill(c.status)}</td><td><div class="table-actions">${c.status==='pending'?`<button class="btn-mini approve" data-approve-company="${safe(c.id)}">Approve</button><button class="btn-mini reject" data-reject-company="${safe(c.id)}">Reject</button>`:'—'}</div></td></tr>`).join('')||'<tr><td colspan="6">No companies registered.</td></tr>'}</tbody></table></div></div></section>`;}
function adminDriverSection(){return `<section class="admin-section ${activeAdminTab==='drivers'?'active':''}" data-admin-section="drivers"><div class="panel"><h3>Driver vetting applications</h3><p>Check the driver's licence details and the submitted vehicle information before approval.</p><div class="table-wrap"><table><thead><tr><th>DRIVER</th><th>LICENCE</th><th>VEHICLE</th><th>DOCUMENTS</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>${state.drivers.map(d=>`<tr><td>${safe(getUser(d.userId)?.name||'Driver')}<small>${safe(getUser(d.userId)?.phone||'')}</small></td><td>${safe(d.licenseNumber)}<small>Expires ${safe(d.licenseExpiry)}</small></td><td>${safe(d.plate)}<small>${safe(d.make)} ${safe(d.model)} · ${safe(d.colour)}</small></td><td>${safe(d.licenseFile)}<small>${safe(d.photoName)}</small></td><td>${statusPill(d.status)}</td><td>${d.status==='pending'?`<div class="table-actions"><button class="btn-mini approve" data-approve-driver="${safe(d.id)}">Approve</button><button class="btn-mini reject" data-reject-driver="${safe(d.id)}">Reject</button></div>`:'—'}</td></tr>`).join('')||'<tr><td colspan="6">No driver applications submitted yet.</td></tr>'}</tbody></table></div></div></section>`;}
function adminVehicleSection(){return `<section class="admin-section ${activeAdminTab==='vehicles'?'active':''}" data-admin-section="vehicles"><div class="panel"><h3>Fleet vehicle reviews</h3><p>Only approved buses can be included in published trips.</p><div class="table-wrap"><table><thead><tr><th>PLATE</th><th>COMPANY</th><th>VEHICLE</th><th>CAPACITY</th><th>DOCUMENT</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>${state.buses.map(b=>`<tr><td>${safe(b.plate)}</td><td>${safe(getCompany(b.companyId)?.name||'—')}</td><td>${safe(b.make)} ${safe(b.model)}<small>${safe(b.colour)} · ${safe(b.year)}</small></td><td>${safe(b.capacity)}</td><td>${safe(b.documentName||'—')}</td><td>${statusPill(b.status)}</td><td>${b.status==='pending'?`<div class="table-actions"><button class="btn-mini approve" data-approve-bus="${safe(b.id)}">Approve</button><button class="btn-mini reject" data-reject-bus="${safe(b.id)}">Reject</button></div>`:'—'}</td></tr>`).join('')||'<tr><td colspan="7">No vehicles registered.</td></tr>'}</tbody></table></div></div></section>`;}
function adminTripsSection(){return `<section class="admin-section ${activeAdminTab==='trips'?'active':''}" data-admin-section="trips"><div class="panel"><h3>Platform trips</h3><div class="table-wrap"><table><thead><tr><th>ROUTE</th><th>OPERATOR</th><th>DATE / TIME</th><th>VEHICLE</th><th>FARE</th><th>STATUS</th></tr></thead><tbody>${state.trips.map(t=>`<tr><td>${safe(t.origin)} → ${safe(t.destination)}</td><td>${safe(tripCompanyName(t))}</td><td>${safe(t.date)}<small>${safe(t.departure)} – ${safe(t.arrival)}</small></td><td>${safe(getBus(t.busId)?.plate||'—')}</td><td>${money(t.fare)}</td><td>${statusPill(t.status)}</td></tr>`).join('')||'<tr><td colspan="6">No trips published.</td></tr>'}</tbody></table></div></div></section>`;}
function adminBookingsSection(){return `<section class="admin-section ${activeAdminTab==='bookings'?'active':''}" data-admin-section="bookings"><div class="panel"><h3>Passenger bookings</h3><div class="table-wrap"><table><thead><tr><th>REFERENCE</th><th>PASSENGER</th><th>OPERATOR</th><th>ROUTE</th><th>DATE</th><th>PASSENGERS</th><th>TOTAL</th></tr></thead><tbody>${state.bookings.map(b=>`<tr><td>${safe(b.reference)}<small>${safe(b.status)}</small></td><td>${safe(getUser(b.userId)?.name||'Passenger')}</td><td>${safe(tripCompanyName({companyId:b.companyId}))}</td><td>${safe(b.origin)} → ${safe(b.destination)}</td><td>${safe(b.date)}</td><td>${safe(b.passengers)}</td><td>${money(b.total)}</td></tr>`).join('')||'<tr><td colspan="7">No bookings yet.</td></tr>'}</tbody></table></div></div></section>`;}
function adminUsersSection(){return `<section class="admin-section ${activeAdminTab==='users'?'active':''}" data-admin-section="users"><div class="panel"><h3>Registered accounts</h3><div class="table-wrap"><table><thead><tr><th>NAME</th><th>EMAIL</th><th>PHONE</th><th>ROLE</th><th>JOINED</th></tr></thead><tbody>${state.users.map(u=>`<tr><td>${safe(u.name)}</td><td>${safe(u.email)}</td><td>${safe(u.phone||'—')}</td><td>${safe(u.role)}</td><td>${safe(new Date(u.createdAt).toLocaleDateString('en-BW'))}</td></tr>`).join('')}</tbody></table></div></div></section>`;}

function openAuth(mode='login') { authMode=mode; $('#auth-modal').classList.add('open'); $('#auth-modal').setAttribute('aria-hidden','false'); renderAuthForm(); }
function closeAuth(){ $('#auth-modal').classList.remove('open'); $('#auth-modal').setAttribute('aria-hidden','true'); $('#auth-error').textContent=''; }
function renderAuthForm() {
  $$('.auth-tab').forEach(t=>t.classList.toggle('active',t.dataset.authTab===authMode));
  $('#auth-title').innerHTML=authMode==='login'?'Welcome <em>back.</em>':'Start your <em>journey.</em>';
  $('#auth-intro').textContent=authMode==='login'?'Sign in to manage your bookings and travel profile.':'Choose the account type that best describes how you will use Mark Travel Mate.';
  const register=authMode==='register';
  $('#auth-form').innerHTML=register?`<label class="field"><span>ACCOUNT TYPE</span><select id="register-role" required><option value="customer">Customer / Passenger</option><option value="driver">Driver</option><option value="operator">Bus company / Transport operator</option></select></label><div id="registration-fields"></div><button class="btn btn-gold" type="submit">Create account <span>→</span></button>`:`<label class="field"><span>EMAIL ADDRESS</span><input name="email" type="email" autocomplete="username" required placeholder="you@example.com"></label><label class="field"><span>PASSWORD</span><input name="password" type="password" autocomplete="current-password" required placeholder="Enter your password"></label><button class="btn btn-gold" type="submit">Sign in <span>→</span></button>`;
  $('#auth-error').textContent='';
  if(register) renderRegistrationFields('customer');
}
function renderRegistrationFields(role) {
  const base=`<label class="field"><span>FULL NAME</span><input name="name" required maxlength="80" autocomplete="name" placeholder="Your full name"></label><label class="field"><span>EMAIL ADDRESS</span><input name="email" type="email" required maxlength="120" autocomplete="email" placeholder="you@example.com"></label><label class="field"><span>MOBILE / WHATSAPP</span><input name="phone" type="tel" required maxlength="30" autocomplete="tel" placeholder="+267 ..."></label><label class="field"><span>PASSWORD</span><input name="password" type="password" required minlength="8" autocomplete="new-password" placeholder="At least 8 characters"></label>`;
  let extra='';
  if(role==='driver') extra=`<div class="status-explainer full"><strong>Driver vetting:</strong> your account remains pending until an administrator reviews your licence and vehicle information.</div><label class="field"><span>DRIVER'S LICENCE NUMBER</span><input name="licenseNumber" required placeholder="Licence number"></label><label class="field"><span>LICENCE EXPIRY DATE</span><input name="licenseExpiry" type="date" required min="${isoDate(1)}"></label><label class="field full"><span>DRIVER'S LICENCE IMAGE / PDF</span><input class="file-input" name="licenseFile" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label><label class="field"><span>VEHICLE REGISTRATION / PLATE</span><input name="plate" required placeholder="B 123 ABC"></label><label class="field"><span>VEHICLE MAKE</span><input name="make" required placeholder="Toyota"></label><label class="field"><span>VEHICLE MODEL</span><input name="model" required placeholder="Coaster"></label><label class="field"><span>YEAR</span><input name="year" type="number" min="1990" max="2035" required placeholder="2022"></label><label class="field"><span>VEHICLE COLOUR</span><input name="colour" required placeholder="White"></label><label class="field"><span>PASSENGER CAPACITY</span><input name="capacity" type="number" min="1" max="100" required placeholder="15"></label><label class="field full"><span>VEHICLE PHOTO</span><input class="file-input" name="photo" type="file" accept="image/*" required></label>`;
  if(role==='operator') extra=`<div class="status-explainer full"><strong>Company verification:</strong> submit your registered business details. Your operator dashboard unlocks trip publishing after approval.</div><label class="field"><span>REGISTERED COMPANY NAME</span><input name="companyName" required placeholder="Company name"></label><label class="field"><span>COMPANY REGISTRATION NUMBER</span><input name="registration" required placeholder="Business registration number"></label><label class="field"><span>BUSINESS EMAIL</span><input name="companyEmail" type="email" required placeholder="office@company.co.bw"></label><label class="field"><span>BUSINESS TELEPHONE</span><input name="companyPhone" required placeholder="+267 ..."></label><label class="field full"><span>BUSINESS ADDRESS</span><input name="address" required placeholder="Town / physical business address"></label><label class="field full"><span>COMPANY REGISTRATION DOCUMENT</span><input class="file-input" name="companyDocument" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label><label class="field full"><span>COMPANY LOGO (OPTIONAL)</span><input class="file-input" name="companyLogo" type="file" accept="image/*"></label>`;
  $('#registration-fields').innerHTML=`<div class="form-grid">${base}${extra}</div>`;
}
async function submitAuth(form) {
  const fd=new FormData(form);
  if(authMode==='login') {
    const email=String(fd.get('email')||'').trim().toLowerCase(), pass=String(fd.get('password')||'');
    if(!email||!pass){$('#auth-error').textContent='Enter your email and password.';return;}
    try {
      const hashed=await hashText(pass);
      const user=state.users.find(u=>u.email.toLowerCase()===email && u.passwordHash===hashed);
      if(!user){$('#auth-error').textContent='Those sign-in details were not recognised.';return;}
      state.currentUserId=user.id;saveState();closeAuth();updateHeader();
      const target=user.role==='admin'?'admin':user.role==='driver'?'driver':user.role==='operator'?'operator':'home';
      go(target);toast(`Welcome, ${user.name.split(' ')[0]}.`);
    } catch(e) { $('#auth-error').textContent=e.message; }
    return;
  }
  const role=String(fd.get('role')||$('#register-role').value),name=String(fd.get('name')||'').trim(),email=String(fd.get('email')||'').trim().toLowerCase(),phone=String(fd.get('phone')||'').trim(),password=String(fd.get('password')||'');
  if(state.users.some(u=>u.email.toLowerCase()===email)){ $('#auth-error').textContent='An account with this email already exists. Sign in instead.';return; }
  try {
    const user={id:makeId(role.toUpperCase()),name,email,phone,role,passwordHash:await hashText(password),createdAt:new Date().toISOString()};
    if(role==='driver') {
      const licenseFile=fd.get('licenseFile'),photo=fd.get('photo');
      const driver={id:makeId('DRV'),userId:user.id,licenseNumber:String(fd.get('licenseNumber')),licenseExpiry:String(fd.get('licenseExpiry')),licenseFile:licenseFile?.name||'',plate:String(fd.get('plate')).trim().toUpperCase(),make:String(fd.get('make')),model:String(fd.get('model')),year:Number(fd.get('year')),colour:String(fd.get('colour')),capacity:Number(fd.get('capacity')),photoName:photo?.name||'',status:'pending',createdAt:new Date().toISOString()};
      state.drivers.push(driver);user.driverId=driver.id;
    }
    if(role==='operator') {
      const company={id:makeId('COMP'),name:String(fd.get('companyName')).trim(),registration:String(fd.get('registration')).trim(),email:String(fd.get('companyEmail')).trim(),phone:String(fd.get('companyPhone')).trim(),address:String(fd.get('address')).trim(),documentName:fd.get('companyDocument')?.name||'',logoName:fd.get('companyLogo')?.name||'',status:'pending',createdAt:new Date().toISOString(),ownerUserId:user.id};
      state.companies.push(company);user.companyId=company.id;
    }
    state.users.push(user);state.currentUserId=user.id;saveState();closeAuth();updateHeader();
    if(role==='driver'){go('driver');toast('Driver application submitted for review.');}
    else if(role==='operator'){go('operator');toast('Company registration submitted for review.');}
    else {go('home');toast('Your customer account is ready.');}
  } catch(e) { $('#auth-error').textContent=e.message; }
}
function updateHeader(){const user=currentUser(),login=$('#login-open'),reg=$('#register-open');if(user){login.textContent=user.name.split(' ')[0];login.title=`Signed in as ${user.role}`;reg.textContent='My profile ↗';reg.dataset.view='profile';}else{login.textContent='Sign in';login.title='Sign in';reg.textContent='Create account ↗';delete reg.dataset.view;}}
function openBooking(tripId){
  const user=currentUser();
  if(!user){openAuth('login');toast('Sign in before reserving a seat.');return;}
  if(user.role!=='customer'){toast('Customer accounts are used to book passenger seats.');return;}
  const trip=getTrip(tripId);if(!trip||!tripIsVisible(trip)){toast('This departure is no longer available.');renderTrips();return;}
  bookingTripId=tripId;
  $('#booking-modal-body').innerHTML=`<div class="booking-summary"><strong>${safe(trip.origin)} <span style="color:var(--gold)">→</span> ${safe(trip.destination)}</strong><small>${safe(tripCompanyName(trip))} · ${safe(trip.date)} · ${safe(trip.departure)} departure</small><small>${safe(getBus(trip.busId)?.plate||'Coach service')} · ${availableSeats(trip)} seats remaining</small></div><form id="confirm-booking-form" class="auth-form"><label class="field"><span>PASSENGER COUNT</span><select name="passengers">${Array.from({length:Math.min(5,availableSeats(trip))},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}</select></label><label class="field"><span>PAYMENT METHOD (DEMO)</span><select name="paymentMethod"><option>Pay at station</option><option>Mobile money (demo only)</option><option>Card payment (demo only)</option></select></label><div class="info-row"><span>Fare per passenger</span><strong>${money(trip.fare)}</strong></div><p class="helper-text">This is a demonstration booking only. No payment will be collected and no real ticket is issued.</p><button class="btn btn-gold" type="submit">Confirm demo reservation <span>→</span></button></form>`;
  $('#booking-error').textContent='';$('#booking-modal').classList.add('open');$('#booking-modal').setAttribute('aria-hidden','false');
}
function closeBooking(){ $('#booking-modal').classList.remove('open');$('#booking-modal').setAttribute('aria-hidden','true');bookingTripId=null; }
function confirmBooking(form){
  const user=currentUser(),trip=getTrip(bookingTripId);if(!user||!trip||!tripIsVisible(trip)){ $('#booking-error').textContent='This departure is no longer available.';return; }
  const count=Number(new FormData(form).get('passengers'));
  if(!Number.isInteger(count)||count<1||count>availableSeats(trip)){ $('#booking-error').textContent='Please choose a valid passenger count.';return; }
  const booking={id:makeId('BKG'),reference:makeId('MTM'),tripId:trip.id,userId:user.id,companyId:trip.companyId,origin:trip.origin,destination:trip.destination,date:trip.date,departure:trip.departure,passengers:count,total:Number(trip.fare)*count,paymentMethod:String(new FormData(form).get('paymentMethod')),paymentStatus:'Payment not collected · demo',status:'confirmed',createdAt:new Date().toISOString()};
  state.bookings.push(booking);saveState();closeBooking();toast(`Demo reservation confirmed · ${booking.reference}`);bookingTab='upcoming';go('trips');
}
function registerBus(form){const user=currentUser(),company=companyFor(user);if(!user||!company||company.status!=='approved'){toast('An approved company account is required.');return;}const fd=new FormData(form);const plate=String(fd.get('plate')).trim().toUpperCase();if(state.buses.some(b=>b.plate.toUpperCase()===plate)){toast('That vehicle registration is already listed.');return;}const bus={id:makeId('BUS'),companyId:company.id,plate,make:String(fd.get('make')).trim(),model:String(fd.get('model')).trim(),year:Number(fd.get('year')),colour:String(fd.get('colour')).trim(),capacity:Number(fd.get('capacity')),layout:String(fd.get('layout')),photoName:fd.get('photo')?.name||'',documentName:fd.get('document')?.name||'',status:'pending',createdAt:new Date().toISOString()};state.buses.push(bus);saveState();renderOperatorPortal();toast('Bus added. Awaiting vehicle document review.');}
function publishTrip(form){const user=currentUser(),company=companyFor(user);if(!user||!company||company.status!=='approved'){toast('Company approval is required before publishing trips.');return;}const fd=new FormData(form),bus=getBus(String(fd.get('busId')));if(!bus||bus.companyId!==company.id||bus.status!=='approved'){toast('Select an approved vehicle from your fleet.');return;}const origin=String(fd.get('origin')),destination=String(fd.get('destination')),date=String(fd.get('date')),departure=String(fd.get('departure')),arrival=String(fd.get('arrival')),driverId=String(fd.get('driverId')||'')||null;if(origin===destination){toast('Departure and destination must be different.');return;}if(date<isoDate(0)){toast('Select a future travel date.');return;}if(driverId){const d=getDriver(driverId);if(!d||d.status!=='approved'){toast('Only approved drivers can be assigned.');return;}}const trip={id:makeId('TRIP'),companyId:company.id,busId:bus.id,driverId,origin,destination,date,departure,arrival,fare:Number(fd.get('fare')),seats:Number(bus.capacity),status:'scheduled',createdAt:new Date().toISOString()};state.trips.push(trip);saveState();renderOperatorPortal();toast('Your trip is now published in the demo marketplace.');}
function updateApproval(type,id,status){const map={company:state.companies,bus:state.buses,driver:state.drivers};const item=map[type]?.find(x=>x.id===id);if(!item)return;item.status=status;item.reviewedAt=new Date().toISOString();saveState();renderAdmin();toast(`${type[0].toUpperCase()+type.slice(1)} ${status}.`);}
function adminTab(tab){activeAdminTab=tab;renderAdmin();}
function profileEdit(){const user=currentUser();if(!user)return;const name=prompt('Full name',user.name);if(name===null)return;const phone=prompt('Mobile / WhatsApp',user.phone||'');if(phone===null)return;user.name=name.trim()||user.name;user.phone=phone.trim();saveState();renderProfile();updateHeader();toast('Profile updated.');}
function signOut(){state.currentUserId=null;saveState();updateHeader();go('home');toast('You have signed out.');}

// Global event delegation keeps all dynamically rendered controls active.
document.addEventListener('click',e=>{
  const viewBtn=e.target.closest('[data-view]');if(viewBtn){e.preventDefault();go(viewBtn.dataset.view);return;}
  const bookBtn=e.target.closest('[data-book-trip]');if(bookBtn){openBooking(bookBtn.dataset.bookTrip);return;}
  const tab=e.target.closest('[data-booking-tab]');if(tab){bookingTab=tab.dataset.bookingTab;$$('[data-booking-tab]').forEach(x=>x.classList.toggle('active',x===tab));renderBookings();return;}
  const admin=e.target.closest('[data-admin-tab]');if(admin){adminTab(admin.dataset.adminTab);return;}
  const close=e.target.closest('[data-close-modal]');if(close){closeAuth();return;}
  if(e.target.closest('[data-close-booking]')){closeBooking();return;}
  if(e.target.closest('#login-open')){openAuth('login');return;}
  if(e.target.closest('#register-open')){if(currentUser())go('profile');else openAuth('register');return;}
  if(e.target.closest('#driver-register')||e.target.closest('#operator-register')){openAuth('register');return;}
  if(e.target.closest('#operator-signin')||e.target.closest('#admin-signin')||e.target.closest('#booking-signin')){openAuth('login');return;}
  if(e.target.closest('#driver-application-open')){openAuth('register');$('#register-role').value='driver';renderRegistrationFields('driver');return;}
  if(e.target.closest('#operator-switch')||e.target.closest('#driver-switch')){signOut();return;}
  if(e.target.closest('#signout')){signOut();return;}
  if(e.target.closest('#profile-edit')){profileEdit();return;}
  if(e.target.closest('[data-clear-search]')){$('#search-from').value='';$('#search-to').value='';$('#search-date').value='';renderTrips();return;}
  const cancel=e.target.closest('[data-cancel-booking]');if(cancel){const booking=state.bookings.find(b=>b.id===cancel.dataset.cancelBooking);if(booking&&booking.userId===currentUser()?.id&&booking.status==='confirmed'){if(confirm('Cancel this demo reservation?')){booking.status='cancelled';saveState();renderBookings();toast('Booking cancelled.');}}return;}
  const approve=e.target.closest('[data-approve-company]');if(approve){updateApproval('company',approve.dataset.approveCompany,'approved');return;}
  const reject=e.target.closest('[data-reject-company]');if(reject){updateApproval('company',reject.dataset.rejectCompany,'rejected');return;}
  const ad=e.target.closest('[data-approve-driver]');if(ad){updateApproval('driver',ad.dataset.approveDriver,'approved');return;}
  const rd=e.target.closest('[data-reject-driver]');if(rd){updateApproval('driver',rd.dataset.rejectDriver,'rejected');return;}
  const ab=e.target.closest('[data-approve-bus]');if(ab){updateApproval('bus',ab.dataset.approveBus,'approved');return;}
  const rb=e.target.closest('[data-reject-bus]');if(rb){updateApproval('bus',rb.dataset.rejectBus,'rejected');return;}
  const route=e.target.closest('[data-route]');if(route){const [from,to]=route.dataset.route.split('|');$('#search-from').value=from;$('#search-to').value=to;$('#search-date').value=isoDate(1);go('book');renderTrips({origin:from,destination:to,date:isoDate(1)});return;}
});

document.addEventListener('change',e=>{
  if(e.target.id==='register-role')renderRegistrationFields(e.target.value);
});
document.addEventListener('submit',e=>{
  if(e.target.id==='auth-form'){e.preventDefault();submitAuth(e.target);return;}
  if(e.target.id==='confirm-booking-form'){e.preventDefault();confirmBooking(e.target);return;}
  if(e.target.id==='bus-form'){e.preventDefault();registerBus(e.target);return;}
  if(e.target.id==='trip-form'){e.preventDefault();publishTrip(e.target);return;}
  if(e.target.id==='home-search'){e.preventDefault();$('#search-from').value=$('#home-from').value;$('#search-to').value=$('#home-to').value;$('#search-date').value=$('#home-date').value;go('book');renderTrips({origin:$('#home-from').value,destination:$('#home-to').value,date:$('#home-date').value});return;}
  if(e.target.id==='trip-search'){e.preventDefault();renderTrips();return;}
});
$$('[data-auth-tab]').forEach(btn=>btn.addEventListener('click',()=>{authMode=btn.dataset.authTab;renderAuthForm();}));
$('#swap-routes').addEventListener('click',()=>{const a=$('#home-from'),b=$('#home-to'),v=a.value;a.value=b.value;b.value=v;});
$('#menu-toggle').addEventListener('click',()=>{const nav=$('.desktop-nav');const open=nav.classList.toggle('mobile-open');nav.style.display=open?'flex':'';nav.style.position=open?'absolute':'';nav.style.top=open?'68px':'';nav.style.left=open?'0':'';nav.style.right=open?'0':'';nav.style.flexDirection=open?'column':'';nav.style.padding=open?'18px':'';nav.style.background=open?'#111413':'';nav.style.borderBottom=open?'1px solid var(--line)':'';$('#menu-toggle').textContent=open?'×':'☰';});
$('#auth-modal').addEventListener('click',e=>{if(e.target.id==='auth-modal')closeAuth();});
$('#booking-modal').addEventListener('click',e=>{if(e.target.id==='booking-modal')closeBooking();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeAuth();closeBooking();}});
$('#year').textContent=new Date().getFullYear();
populateCitySelects();setDefaultDates();updateHeader();
