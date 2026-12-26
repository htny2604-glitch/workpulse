'use strict';
const $ = id => document.getElementById(id);
let report, review, selected, request = 0;
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function button(text, fn, cls) {
  const b = el('button',text,cls); b.onclick = fn; return b;
}
function table(id, headings, rows) {
  const mount = $(id);
  mount.replaceChildren();
  if (!rows.length) { mount.append(el('small','Không có bản ghi phù hợp.'));return; }
  const t=el('table'),head=t.createTHead().insertRow(),body=t.createTBody();
  for(const name of headings) head.append(el('th',name));
  for (const row of rows) {
    const tr=body.insertRow();
    if(row.removed) tr.className='removed';
    for (const v of row) {
      const td=tr.insertCell();
      if (v instanceof Node) td.append(v);
      else td.textContent=v;
    }
  }
  mount.append(t);
}
function message(text,error=false) {
  $('message').className=error?'err':'';
  $('message').textContent=text;
}
function analyzeInput() {
  request++;
  report=analyze($('csv').value);
  review=null; selected=null;
  $('report').hidden=true;
  if(!report.ok) {message(report.structureError,true);return}
  review=createReview(report);
  $('report').hidden=false;
  message(report.records.length ? 'Đã phân tích '+report.records.length+' bản ghi. Đơn vị thời gian là phút.' : 'CSV chỉ có header, chưa có bản ghi.');
  draw();
}
function trace(label, test) {
  selected = test ? {label,test} : null;
  drawRecords(review.totals());
  $('detail').scrollIntoView({block:'nearest'});
}
function draw() {
  const summary=report.summary, approved=review.totals();
  $('stats').replaceChildren();
  for (const [name,n] of [['Phút gốc',summary.minutes],['Phút bỏ trùng',summary.minutesNoDup],['Phút đã duyệt',approved.minutes],['Hợp lệ',summary.valid],['Lỗi',summary.errors],['Nhóm cảnh báo',summary.warnings]]) {
    const card=el('article');
    card.append(el('small',name),el('strong',n)); $('stats').append(card);
  }
  for (const [id,field,name] of [['owners','owner','Người'],['projects','project','Dự án']]) {
    const rows=report[id].map(g=>{
      const k=g.label.toLowerCase();
      const b=button(g.label,()=>trace(name+' · '+g.label,r=>r.result!=='ERROR'&&r[field].toLowerCase()===k),'link');
      return [b,g.count,g.minutes,g.minutesNoDup,approved[id].get(k)];
    });
    table(id,[name,'Số dòng','Gốc','Bỏ trùng','Đã duyệt'],rows);
  }
  $('groups').replaceChildren();
  if(!report.warnings.length) $('groups').append(el('small','Không có cảnh báo.'));
  for(const w of report.warnings) {
    const label={DUPLICATE:'Trùng',CONFLICT:'Xung đột',OVERLOAD:'Quá tải'}[w.type];
    const refs=w.records.map(n=>'#'+n).join(', ');
    const title=label+' · '+refs+(w.first?' (gốc #'+w.first+')':'');
    const ids=new Set(w.records);
    if(w.first) ids.add(w.first);
    $('groups').append(button(title,()=>trace(title,r=>ids.has(r.no))));
  }
  drawRecords(approved);
}
function drawRecords(approved) {
  const excluded=new Map(approved.log.map(e=>[e.no,e.reason]));
  const rows=report.records.filter(r=>!selected||selected.test(r,excluded));
  $('trace').textContent=(selected?selected.label:'Tất cả')+' · '+rows.length+' bản ghi';
  table('records',['#','Kết quả','Duyệt','Ngày','Người','Công việc','Phút','Trạng thái','Dự án','Lý do'],rows.map(r=>{
    const reason=excluded.get(r.no);
    let action=r.result==='ERROR'?'Không tính':'Giữ';
    if (r.result==='WARNING') {
      action=reason ? button('Hoàn tác',()=>{review.undo(r.no);draw()}) : button('Loại',()=>{
        const why=prompt('Nhập lý do loại bản ghi #'+r.no+' ('+r.minutes+' phút)');
        if(why===null)return;
        try{review.exclude(r.no,why);draw()}catch(err){alert(err.message)}
      },'danger');
    }
    const text=[...r.reasons];
    if(r.duplicateOf)text.push('Trùng #'+r.duplicateOf);
    if(reason)text.push('Đã loại · '+reason);
    if(r.result==='ERROR')text.push('Gốc '+JSON.stringify(r.fields));
    const values=[r.no,el('span',r.result,'badge '+r.result),action,r.date,r.owner,el('div',r.task,'wrap'),r.minutes,r.status,r.project,el('div',text.join(' · ')||'—','wrap')];
    values.removed=!!reason;return values;
  }));
}
function exportCSV(filename,rows) {
  const quote=v=>'"'+String(v).replace(/"/g,'""')+'"';
  const csv=rows.map(row=>row.map(quote).join(',')).join('\r\n');
  const a=el('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
$('issues').onclick=()=>exportCSV('loi_canh_bao.csv',[
  ['no','date','owner','task','minutes','status','project','result','reasons','original_fields'],
  ...report.records.filter(r=>r.result!=='VALID').map(r=>[r.no,r.date,r.owner,r.task,r.minutes,r.status,r.project,r.result,r.reasons.join(' | '),JSON.stringify(r.fields)])
]);
$('log').onclick=()=>exportCSV('nhat_ky_loai.csv',[
  ['no','minutes','reason'], ...review.totals().log.map(e=>[e.no,e.minutes,e.reason])
]);
$('all').onclick=()=>trace();
$('errors').onclick=()=>trace('Lỗi',r=>r.result==='ERROR');
$('warn').onclick=()=>trace('Cảnh báo',r=>r.result==='WARNING');
$('excluded').onclick=()=>trace('Đã loại',(r,excluded)=>excluded.has(r.no));
$('go').onclick=analyzeInput;
$('demo').onclick=()=>{$('csv').value=$('sample').textContent;analyzeInput()};
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value='';const id=++request;
  try{const txt=await f.text();if(id!==request)return;$('csv').value=txt;analyzeInput()}
  catch{if(id===request)message('Không đọc được tệp CSV.',true)}
};
$('csv').oninput=()=>{request++;message('Nội dung đã thay đổi. Bấm Phân tích để cập nhật kết quả.');$('report').hidden=true};
$('clear').onclick=()=>{
  request++;report=review=selected=null;$('csv').value='';$('report').hidden=true;
  for(const id of ['owners','projects','stats','records','groups','trace'])$(id).replaceChildren();
  message('Đã xóa dữ liệu và các quyết định.');
};
