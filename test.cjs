const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('./src/core.js');
const analyze = engine.analyze || engine;
const header = 'date,owner,task,minutes,status,project';
const row = (m=30,o='Alice',t='Report',p='Alpha',s='Done',d='2026-12-01') =>
  [d,o,t,m,s,p].join(',');
const run = (...rows) => analyze([header,...rows].join('\n'));
const nums = r => [r.summary.minutes,r.summary.minutesNoDup,r.summary.valid,r.summary.errors,r.summary.warnings];
function invalid(csv) {
  const r=analyze(csv);
  assert.equal(r.ok,false);
  assert.ok(typeof r.structureError==='string' && r.structureError.trim().length);
  assert.deepEqual(nums(r),[0,0,0,0,0]);
  for (const k of ['records','owners','projects','warnings']) assert.deepEqual(r[k],[]);
}
test('01. Toàn bộ mẫu trang 2',()=>{
  const r=analyze(require('node:fs').readFileSync(__dirname+'/sample.csv','utf8'));
  assert.equal(r.ok,true); assert.equal(r.structureError,null);
  assert.deepEqual(nums(r),[720,690,8,4,2]);
  assert.deepEqual(r.records.map(x=>x.result),['VALID','VALID','VALID','VALID','VALID','WARNING','VALID','ERROR','ERROR','ERROR','ERROR','WARNING']);
  for(const g of [...r.owners,...r.projects]){
    assert.deepEqual([g.count,g.minutes,g.minutesNoDup],{Alice:[4,585,555],Bob:[2,105,105],Carol:[2,30,30],Alpha:[5,630,600],Beta:[3,90,90]}[g.label]);
  }
  assert.equal(r.owners.length,3);assert.equal(r.projects.length,2);
});
test('02. Đổi thứ tự, trim và hoa thường của header',()=>{
  const a=analyze(' PROJECT ,sTatus,Minutes, TASK ,OWNER,Date\nBeta,Done,17,Call,Bob,2026-02-01');
  assert.equal(a.ok,true); assert.deepEqual(nums(a),[17,17,1,0,0]);
  assert.equal(a.owners[0].label,'Bob'); assert.equal(a.projects[0].label,'Beta'); assert.equal(a.records[0].task,'Call');
});
test('03. Header thiếu',()=>invalid('date,owner,task,minutes,status\n'+row()));
test('04. Header thừa',()=>invalid(header+',extra\n'+row()+',x'));
test('05. Header trùng sau chuẩn hóa',()=>invalid('date,owner,task,minutes,status, Owner \n'+row()));
test('06. Ngoặc chưa đóng hủy cả các dòng đã đọc',()=>invalid(header+'\n'+row()+'\n"open'));
test('07. Dấu phẩy, ngoặc kép kép và CRLF trong ô',()=>{
  const a=analyze(header+'\r\n'+row(10,'Bob','"Call, ""A""\r\nnext"')+'\r\n'+row());
  assert.deepEqual(nums(a),[40,40,2,0,0]);assert.equal(a.records[1].no,2);
  assert.match(a.records[0].task,/Call, "A"\s+next/);
});
test('08. Dòng trống không chiếm số thứ tự',()=>{
  const r=run('',row(),'','',row(1,'Bob'),'');
  assert.deepEqual(r.records.map(x=>x.no),[1,2]);
});
test('09. Dòng thiếu hoặc thừa trường chỉ lỗi cục bộ',()=>{
  const r=run(row(),row().split(',').slice(0,5).join(','),row()+',more');
  assert.deepEqual(nums(r),[30,30,1,2,0]);
  for(const x of r.records.slice(1)){assert.equal(x.result,'ERROR');assert.ok(x.reasons.length)}
});
test('10. Ngày nhuận và ngày không tồn tại',()=>{
  const r=run(...['2024-02-29','2026-02-29','2026-02-30','2026-04-31','2026-13-01','2026-1-02'].map(d=>row(1,'A','T','P','Done',d)));
  assert.deepEqual(nums(r),[1,1,1,5,0]); assert.equal(r.records[0].result,'VALID');
});
test('11. Thiếu từng trường bắt buộc',()=>{
  assert.deepEqual(nums(run(row(30,' '),row(30,'B',' '),row(30,'C','T',' '))),[0,0,0,3,0]);
});
test('12. Kiểm cú pháp phút trước khi chuyển số',()=>{
  const r=run(...['-5','15.5','30.0','+30','1e2','','  ','12abc','0',' 30 '].map((m,i)=>row(m,'A','T'+i)));
  assert.deepEqual(nums(r),[30,30,2,8,0]);assert.equal(r.records[8].minutes,0);
});
test('13. Status chuẩn hóa và giá trị lạ',()=>{
  const r=run(...[' tOdO ','In   PROGRESS','done','Blocked','Closed'].map((s,i)=>row(2,'A','T'+i,'P',s)));
  assert.deepEqual(nums(r),[8,8,4,1,0]);assert.equal(r.records[4].result,'ERROR');
});
test('14. Nhãn từ bản ghi hợp lệ đầu tiên',()=>{
  const r=run(row(-2,'JO SMITH','T','NEW PROJECT'),row(10,' Jo  Smith ','T',' New   Project '),row(20,'jo smith','U','new project'));
  assert.equal(r.owners.length,1);assert.equal(r.projects.length,1);
  assert.equal(r.owners[0].label,'Jo Smith');assert.equal(r.projects[0].label,'New Project');assert.equal(r.owners[0].count,2);
});
test('15. Ba bản trùng chỉ tạo một nhóm, giữ đầu',()=>{
  const r=run(row(15,'Alice','My Task'),row(15,' ALICE ','my   TASK',' ALPHA ','DONE'),row(15,'alice','my task'));
  assert.deepEqual(nums(r),[45,15,3,0,1]);
  assert.deepEqual(r.records.map(x=>x.result),['VALID','WARNING','WARNING']);
  assert.equal(r.warnings[0].type,'DUPLICATE');
  assert.deepEqual(r.warnings[0].records,[2,3]);
  assert.equal(r.owners[0].minutesNoDup,15);assert.equal(r.projects[0].minutesNoDup,15);
});
test('16. Khác status nhưng cùng phút',()=>{
  assert.deepEqual(nums(run(row(),row(30,'Alice','Report','Alpha','Todo'))),[60,60,2,0,0]);
});
test('17. Xung đột bỏ qua status và đánh dấu cả nhóm',()=>{
  const r=run(row(),row(45,'alice','REPORT','alpha','Todo'),row(75,'ALICE','Report','Alpha','Blocked'));
  assert.deepEqual(nums(r),[150,150,3,0,1]);assert.equal(r.warnings[0].type,'CONFLICT');
  assert.deepEqual(r.warnings[0].records,[1,2,3]);assert.ok(r.records.every(x=>x.result==='WARNING'));
});
test('18. 480 chưa quá tải',()=>assert.deepEqual(nums(run(row(300),row(180,'Alice','Other'))),[480,480,2,0,0]));
test('19. 481 quá tải, tính xuyên dự án',()=>{
  const r=run(row(300),row(181,'alice','Other','Beta'));
  assert.deepEqual(nums(r),[481,481,2,0,1]);assert.equal(r.warnings[0].type,'OVERLOAD');
  assert.deepEqual(r.warnings[0].records,[1,2]); assert.ok(r.records.every(x=>x.result==='WARNING'));
});
test('20. Dòng lỗi không tham gia bất kỳ phép tính nào',()=>{
  const r=run(row(480),row(500,'Alice','Report','Alpha','Invalid'));
  assert.deepEqual(nums(r),[480,480,1,1,0]);assert.equal(r.owners[0].count,1);
  assert.equal(r.projects[0].minutes,480);assert.equal(r.records[0].result,'VALID');
});
test('21. Quá tải trên tổng gốc, một dòng có ba cảnh báo',()=>{
  const r=run(row(230),row(230),row(21));
  assert.deepEqual(nums(r),[481,251,3,0,3]);assert.equal(r.records[1].reasons.length,3);
  assert.deepEqual(r.warnings.map(x=>x.type).sort(),['CONFLICT','DUPLICATE','OVERLOAD']);
});
test('22. Phân tách người, ngày, dự án',()=>{
  const r=run(row(300),row(300,'Bob'),row(100,'Alice','Report','Beta'),row(300,'Alice','Report','Alpha','Done','2026-12-02'));
  assert.deepEqual(nums(r),[1000,1000,4,0,0]);
});
test('23. Hai nhóm trùng độc lập',()=>{
  const r=run(row(),row(20,'Bob'),row(),row(20,'Bob'));
  assert.deepEqual(nums(r),[100,50,4,0,2]);assert.equal(r.projects[0].minutesNoDup,50);
});
test('24. Chỉ có header',()=>{const r=run();assert.equal(r.ok,true);assert.deepEqual(nums(r),[0,0,0,0,0])});
