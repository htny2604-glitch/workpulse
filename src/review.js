(function(root) {
  'use strict';
  const key = s => s.toLowerCase().trim().replace(/\s+/g,' ');
  function createReview(report) {
    function subtract(a,b) {
      const n = BigInt(a) - BigInt(b);
      return n <= Number.MAX_SAFE_INTEGER ? Number(n) : String(n);
    }
    if (!report.ok) throw Error('Cần dữ liệu hợp lệ để duyệt.');
    const removed = new Map();
    function exclude(no, reason) {
      const r = report.records[no-1];
      if (!r || r.no !== no || r.result !== 'WARNING') throw Error('Chỉ được loại bản ghi WARNING.');
      if (typeof reason !== 'string' || !reason.trim()) throw Error('Hãy ghi lý do loại.');
      removed.set(no, {no, minutes:r.minutes, reason:reason.trim()});
    }
    function undo(no) { removed.delete(no); }
    function totals() {
      const owners = new Map(report.owners.map(g=>[key(g.label), g.minutes]));
      const projects = new Map(report.projects.map(g=>[key(g.label), g.minutes]));
      let minutes = report.summary.minutes;
      for (const entry of removed.values()) {
        const r = report.records[entry.no-1];
        const a = key(r.owner), b = key(r.project);
        minutes = subtract(minutes,r.minutes);
        owners.set(a, subtract(owners.get(a),r.minutes));
        projects.set(b, subtract(projects.get(b),r.minutes));
      }
      return {minutes, owners, projects, log:[...removed.values()].map(e=>({...e}))};
    }
    return {exclude,undo,totals};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {createReview};
  else root.createReview = createReview;
})(globalThis);
