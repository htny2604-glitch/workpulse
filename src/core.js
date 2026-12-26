(function (root) {
  'use strict';
  const columns = ['date', 'owner', 'task', 'minutes', 'status', 'project'];
  const statuses = ['Todo', 'In Progress', 'Done', 'Blocked'];
  const clean = s => s.trim().replace(/\s+/gu, ' ');
  const key = s => clean(s).toLowerCase();
  // Chỉ dùng chuỗi thập phân khi kết quả vượt giới hạn số nguyên an toàn.
  function exact(n) {
    return n <= Number.MAX_SAFE_INTEGER ? Number(n) : String(n);
  }
  function plus(a,b) {
    const sum = a + b;
    return Number.isSafeInteger(sum) ? sum : exact(BigInt(a) + BigInt(b));
  }

  // Đọc từng ký tự để phân biệt xuống dòng thật và xuống dòng bên trong ô.
  function parseCSV(input) {
    const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const rows = [];
    let row = [], cell = '', quoted = false, closed = false, hasData = false;
    function finishCell() {
      row.push(cell);
      cell = '';
      closed = false;
    }
    for (let i = 0; i <= text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === undefined) throw Error('Trường có ngoặc kép chưa đóng.');
        if (c !== '"') cell += c;
        else if (text[i+1] === '"') { cell += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (c === '\n' || c === undefined) {
        if (hasData) { finishCell(); rows.push(row); }
        row = []; cell = ''; closed = false; hasData = false;
      } else if (c === ',') {
        hasData = true;
        finishCell();
      } else if (c === '"' && !cell.trim() && !closed) {
        cell = ''; quoted = true; hasData = true;
      } else {
        if (c === '"' || (closed && c.trim())) throw Error('Ngoặc kép sai vị trí ở hàng dữ liệu CSV.');
        if (!closed) cell += c;
        if (c.trim()) hasData = true;
      }
    }
    return rows;
  }

  function realDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
    const d = new Date(value + 'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value;
  }
  function empty(message) {
    return {ok:!message, structureError:message || null,
      summary:{minutes:0, minutesNoDup:0, valid:0, errors:0, warnings:0},
      owners:[], projects:[], warnings:[], records:[]};
  }

  function makeRecord(fields, index, no) {
    const [date, owner, task, mins, status, project] = index.map(i => fields[i] ?? '');
    const reasons = [];
    if (fields.length !== 6) reasons.push('Có '+fields.length+' trường, cần 6.');
    if (!realDate(date.trim())) reasons.push('Ngày sai định dạng hoặc không tồn tại.');
    if (!clean(owner)) reasons.push('Thiếu owner.');
    if (!clean(task)) reasons.push('Thiếu task.');
    if (!clean(project)) reasons.push('Thiếu project.');
    const numeric = /^\d+$/.test(mins.trim());
    if (!numeric) reasons.push('Minutes phải là số nguyên không âm, chỉ gồm chữ số.');
    const label = statuses.find(s => key(s) === key(status));
    if (!label) reasons.push('Status ngoài danh sách.');
    return {no, date:date.trim(), owner:clean(owner), task:clean(task),
      minutes:numeric ? exact(BigInt(mins.trim())) : mins, status:label || clean(status),
      project:clean(project), result:reasons.length ? 'ERROR' : 'VALID', reasons, fields};
  }

  function group(map, tuple, record) {
    const k = JSON.stringify(tuple);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(record);
  }
  function flag(out, type, members, first) {
    const warning = {type, records:members.map(r => r.no)};
    if (first) warning.first = first.no;
    out.warnings.push(warning);
    for (const r of members) {
      r.result = 'WARNING';
      r.reasons.push(type);
      if (first) r.duplicateOf = first.no;
    }
  }
  function addGroup(map, label, r) {
    const id = key(label);
    if (!map.has(id)) map.set(id, {label,count:0,minutes:0,minutesNoDup:0});
    const g = map.get(id);
    g.count++;
    g.minutes = plus(g.minutes,r.minutes);
    if (!r.duplicateOf) g.minutesNoDup = plus(g.minutesNoDup,r.minutes);
  }

  function analyze(csv) {
    if (typeof csv !== 'string') return empty('Cần chuỗi CSV.');
    let rows;
    try { rows = parseCSV(csv); } catch (err) { return empty(err.message); }
    if (!rows.length) return empty('Không tìm thấy header.');
    const header = rows.shift().map(key);
    const missing = columns.filter(c => !header.includes(c));
    const extra = header.filter(c => !columns.includes(c));
    const repeat = header.filter((c,i) => header.indexOf(c) !== i);
    if (missing.length || extra.length || repeat.length) {
      const issues = [];
      if (missing.length) issues.push('thiếu '+missing.join(', '));
      if (extra.length) issues.push('thừa '+extra.map(x=>x||'(trống)').join(', '));
      if (repeat.length) issues.push('trùng '+repeat.join(', '));
      return empty('Header không hợp lệ, '+issues.join(' / ')+'.');
    }
    const index = columns.map(c => header.indexOf(c));
    const out = empty(), s = out.summary;
    const same = new Map(), tasks = new Map(), days = new Map();
    const owners = new Map(), projects = new Map();
    rows.forEach((fields,i) => {
      const r = makeRecord(fields,index,i+1);
      out.records.push(r);
      if (r.result === 'ERROR') { s.errors++; return; }
      s.valid++;
      const base = [r.date,key(r.owner),key(r.task),key(r.project)];
      group(same,[...base,r.minutes,r.status],r);
      group(tasks,base,r);
      group(days,[r.date,key(r.owner)],r);
    });
    for (const list of same.values()) {
      if (list.length > 1) flag(out,'DUPLICATE',list.slice(1),list[0]);
    }
    for (const list of tasks.values()) {
      if (new Set(list.map(r=>r.minutes)).size > 1) flag(out,'CONFLICT',list);
    }
    for (const list of days.values()) {
      if (list.reduce((n,r)=>plus(n,r.minutes),0) > 480) flag(out,'OVERLOAD',list);
    }
    s.warnings = out.warnings.length;
    for (const r of out.records) {
      if (r.result === 'ERROR') continue;
      s.minutes = plus(s.minutes,r.minutes);
      if (!r.duplicateOf) s.minutesNoDup = plus(s.minutesNoDup,r.minutes);
      addGroup(owners,r.owner,r);
      addGroup(projects,r.project,r);
    }
    out.owners = [...owners.values()];
    out.projects = [...projects.values()];
    return out;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = analyze;
    module.exports.analyze = analyze;
  } else root.analyze = analyze;
})(globalThis);
