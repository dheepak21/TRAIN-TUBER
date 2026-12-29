// Optional URL of the deployed tools/rail.mjs Worker for on-demand lookups.
const liveEndpoint = '';
// Only planned times are bundled here. They remain usable offline.
const reference = [
  ["12676","Kovai Sf Exp",[["Coimbatore Jn","15:15",1],["Tiruppur","16:00",1],["Erode Jn","16:45",1],["Salem Jn","17:40",1],["Morappur","18:30",1],["Jolarpettai","19:25",1],["Ambur","19:52",1],["Katpadi Jn","20:32",1],["Walajah Road Jn","20:52",1],["Arakkonam Jn","21:25",1],["Tiruvallur","21:50",1],["Perambur","22:10",1],["Mgr Chennai Ctl","",null]]],
  ["12675","Kovai Sf Express",[["Mgr Chennai Ctl","06:10",1],["Tiruvallur","06:45",1],["Arakkonam Jn","07:10",1],["Walajah Road Jn","07:37",1],["Katpadi Jn","08:05",1],["Ambur","08:45",1],["Jolarpettai","09:15",1],["Morappur","10:00",1],["Salem Jn","11:05",1],["Erode Jn","12:05",1],["Tiruppur","12:50",1],["Coimbatore Jn","",null]]],
  ["12674","Cheran Sf Exp",[["Coimbatore Jn","22:50",1],["Tiruppur","23:35",1],["Erode Jn","00:30",2],["Salem Jn","01:25",2],["Jolarpettai","03:25",2],["Katpadi Jn","04:25",2],["Arakkonam Jn","05:15",2],["Perambur","06:10",2],["Mgr Chennai Ctl","",null]]],
  ["12671","Nilagiri Sf Exp",[["Mgr Chennai Ctl","21:05",1],["Arakkonam Jn","22:05",1],["Katpadi Jn","22:55",1],["Salem Jn","01:50",2],["Erode Jn","03:00",2],["Tiruppur","03:45",2],["Coimbatore Nrth","04:30",2],["Coimbatore Jn","05:20",2],["Metupalaiyam","",null]]],
  ["06034","Ptj Cgl Special",[["Podanur Jn","14:30",1],["Coimbatore Jn","14:45",1],["Tiruppur","15:12",1],["Erode Jn","16:00",1],["Karur","17:10",1],["Tiruchchirapali","20:10",1],["Srirangam","20:34",1],["Ariyalur","21:15",1],["Vridhachalam Jn","22:20",1],["Villupuram Jn","00:35",2],["Melmaruvattur","01:30",2],["Chengalpattu","",null]]],
  ["12626","Kerala Sf Exp",[["New Delhi","20:10",1],["Mathura Jn","21:40",1],["Agra Cantt","22:30",1],["Gwalior","00:05",2],["V Lakshmibai Jhansi Jhs","01:38",2],["Bina Jn","03:40",2],["Bhopal Jn","05:25",2],["Itarsi Jn","07:15",2],["Nagpur","11:50",2],["Sevagram","12:45",2],["Chandrapur","14:15",2],["Balharshah","15:15",2],["Sirpur Kagazngr","16:10",2],["Ramagundam","17:00",2],["Warangal","18:30",2],["Vijayawada Jn","22:25",2],["Nellore","01:55",3],["Gudur Jn","02:35",3],["Renigunta Jn","04:10",3],["Tirupati","04:40",3],["Chittoor","05:55",3],["Katpadi Jn","06:50",3],["Jolarpettai","08:10",3],["Salem Jn","09:40",3],["Erode Jn","10:55",3],["Tiruppur","11:40",3],["Coimbatore Jn","12:35",3],["Palakkad Jn","13:55",3],["Ottappalam","14:20",3],["Thrisur","15:23",3],["Aluva","16:10",3],["Ernakulam Town","16:35",3],["Vaikom","17:15",3],["Kottayam","17:55",3],["Changanaseri","18:14",3],["Tiruvalla","18:24",3],["Chengannur","18:37",3],["Mavelikara","18:50",3],["Kayankulam Jn","19:20",3],["Kollam Jn","20:02",3],["Varkalasivagiri","20:23",3],["Trivandrum Pett","21:00",3],["Trivandrum Cntl","",null]]],
].map(([number,name,rows]) => ({number,name,stops:rows.map(([station,scheduled,day]) => ({station,scheduled,day}))}));
const $ = selector => document.querySelector(selector);
const search = $('#search');
const panel = $('dialog');
const trains = new Map(reference.map(t => [t.number, t]));
const names = {
  '12675': 'Kovai Express', '12676': 'Kovai Express', '12674': 'Cheran Express',
  '12671': 'Nilgiri Express', '06034': 'Podanur – Chengalpattu Special', '12626': 'Kerala Express'
};
const stations = {
  'Mgr Chennai Ctl': 'Chennai Central', 'Metupalaiyam':'Mettupalayam',
  'Trivandrum Cntl':'Thiruvananthapuram Central', 'Tiruchchirapali':'Tiruchirappalli'
};
const format = new Intl.DateTimeFormat('en-IN', {
  year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit',
  timeZone:'Asia/Kolkata', hourCycle:'h23'
});
const stamp = t => format.format(new Date(t.checked)) + ' IST';
const station = s => stations[s.station] || s.station;
const title = t => names[t.number] || t.name;
const query = () => search?.value.trim().toLowerCase() || '';
const fresh = t => {
  const elapsed = Date.now() - Date.parse(t.checked);
  return elapsed >= -60000 && elapsed < 30 * 60000;
};
const status = t => fresh(t) && t.message ? t.message : 'Timetable only';
const text = (tag, value, cls) => {
  const el = document.createElement(tag);
  el.textContent = value;
  if (cls) el.className = cls;
  return el;
};
let selected = null;
let checking = '';
let failed = false;
let busy = false;

function showTrain(train) {
  const available = fresh(train) && !!train.message;
  const details = $('#stamp');
  $('#number').textContent = 'Train ' + train.number;
  $('#title').textContent = title(train);
  $('#report').textContent = status(train);
  if (train.checked) {
    details.textContent = 'Checked ' + stamp(train) + '. ';
    if (!fresh(train)) details.textContent += 'This schedule is saved. Running updates have expired.';
    else if (!train.message) details.textContent += 'No running report for this service.';
    else if (train.ageAtCheck) details.textContent += 'Source at that check: ' + train.ageAtCheck + '.';
  } else {
    details.textContent = 'Saved schedule. No running report available.';
  }
  if (failed) details.textContent += ' Refresh failed.';
  const body = $('tbody');
  body.replaceChildren();
  const labels = ['Station', 'Plan', ...(available ? ['Report', 'Delay'] : []), ...(fresh(train) ? ['PF'] : [])];
  $('thead tr').replaceChildren(...labels.map(label => text('th', label)));
  train.stops.forEach((stop, i) => {
    const tr = body.insertRow();
    const name = tr.insertCell();
    name.textContent = station(stop);
    const note = !i ? 'Origin' : i === train.stops.length - 1 ? 'Destination' :
      [stop.day && 'Day ' + stop.day, stop.halt && stop.halt + ' halt'].filter(Boolean).join(' · ');
    name.append(text('small', note));
    tr.insertCell().textContent = stop.scheduled || '—';
    if (available) {
      tr.insertCell().textContent = stop.reported || '—';
      const delay = tr.insertCell();
      delay.textContent = stop.delay || '—';
      if (stop.delay && stop.delay !== 'On Time') delay.className = 'late';
    }
    if (fresh(train)) tr.insertCell().textContent = stop.platform || '—';
  });
  $('#caption').textContent = 'Plan = scheduled time in IST. ' +
    (available ? 'Report includes estimates for upcoming stops. ' : '') +
    (fresh(train) ? 'PF = platform. ' : '') + 'A dash means no time or platform was supplied.';
}

function render() {
  const q = query();
  const list = $('#results');
  list.replaceChildren();
  const rows = Array.from(trains.values()).filter(t =>
    !q || [t.number, title(t), t.name, ...t.stops.flatMap(s => [s.station, station(s)])]
      .some(value => value.toLowerCase().includes(q))
  );
  const shown = search ? rows : rows.slice(0, 4);
  for (const train of shown) {
    const button = document.createElement('button');
    button.type = 'button';
    const stops = train.stops;
    const name = text('span', title(train));
    name.append(text('small', station(stops[0]) + ' → ' + station(stops.at(-1))));
    name.append(text('small', status(train), fresh(train) && train.message ? 'reported' : 'planned'));
    button.append(text('b', train.number), name, text('time', stops[0].scheduled || '—'), text('span', '→', 'arrow'));
    button.onclick = () => {
      selected = train.number;
      showTrain(train);
      panel.showModal();
      panel.scrollTop = 0;
      if (liveEndpoint) refresh(selected);
    };
    list.append(button);
  }
  if (!shown.length) {
    list.textContent = checking === q ? 'Looking up this train…' :
      liveEndpoint && /^\d{5}$/.test(q) ? 'No report available. Check the number or try again.' :
      'No matching service. Try Kovai, Salem or 12671.';
  }
  const checked = shown.filter(t => t.checked).sort((a,b) => a.checked.localeCompare(b.checked));
  const last = checked.at(-1);
  $('#asof').textContent = busy ? 'Checking train times…' : failed ? 'Update unavailable. Showing saved information.' :
    !shown.length ? 'No results' : !last ? 'Saved timetables' :
    (fresh(last) ? 'Last checked ' : 'Saved timetable · ') + stamp(last);
  if (panel.open && selected) showTrain(trains.get(selected));
  document.querySelectorAll('.refresh').forEach(b => b.disabled = busy);
}

function remember(t) {
  if (!/^\d{5}$/.test(t?.number) || !Array.isArray(t.stops) || t.stops.length < 2 ||
      typeof t.name !== 'string' || !Number.isFinite(Date.parse(t.checked)) ||
      t.stops.some(s => typeof s?.station !== 'string')) return false;
  const old = trains.get(t.number);
  if (!old?.checked || old.checked <= t.checked) trains.set(t.number, t);
  return true;
}

let request;
async function refresh(number = '') {
  request?.abort();
  const controller = request = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);
  checking = number;
  busy = true;
  failed = false;
  render();
  try {
    const url = number && liveEndpoint ? liveEndpoint + '?train=' + number : 'rail-data.json';
    const response = await fetch(url, {cache:'no-store', signal:controller.signal});
    if (!response.ok) throw new Error('Feed unavailable');
    const result = await response.json();
    if (controller !== request) return;
    if (number && liveEndpoint) {
      if (result.number !== number || !remember(result)) throw new Error('Train unavailable');
    } else if (!Array.isArray(result) || !result.map(remember).some(Boolean)) throw new Error('Empty feed');
  } catch {
    if (controller === request) failed = true;
  } finally {
    clearTimeout(timer);
    if (controller === request) {
      busy = false;
      checking = '';
      render();
    }
  }
}

function update() {
  const q = selected || query();
  refresh(liveEndpoint && /^\d{5}$/.test(q) ? q : '');
}

if (search) {
  if (liveEndpoint) $('#scope').textContent = 'Find any service by five-digit number, or search featured trains by name or station.';
  search.value = new URLSearchParams(location.search).get('q') || '';
  search.oninput = () => {
    if (liveEndpoint && /^\d{5}$/.test(query())) update();
    else render();
  };
}
$('#close').onclick = () => panel.close();
panel.onclick = e => { if (e.target === panel) panel.close(); };
panel.onclose = () => {
  const number = selected;
  selected = null;
  Array.from($('#results').children).find(b => b.querySelector('b')?.textContent === number)?.focus({preventScroll:true});
};
document.querySelectorAll('.refresh').forEach(b => b.onclick = update);
update();
setInterval(() => {
  if (!document.hidden && !busy) update();
}, 5 * 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
