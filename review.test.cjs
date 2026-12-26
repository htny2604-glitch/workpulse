const test = require('node:test');
const assert = require('node:assert/strict');
const analyze = require('./src/core.js');
const {createReview} = require('./src/review.js');
const sample = require('node:fs').readFileSync(__dirname+'/sample.csv','utf8');
function setup(){ const a=analyze(sample);return [a,createReview(a)]; }
test('Duyệt mặc định giữ cả cảnh báo',()=>{
  const [,v]=setup();assert.equal(v.totals().minutes,720);assert.deepEqual(v.totals().log,[]);
});
test('Cấm loại VALID, ERROR và số thứ tự không tồn tại',()=>{
  const [,v]=setup();for(const no of [1,8,9,10,11,13])assert.throws(()=>v.exclude(no,'Lý do'));
  assert.equal(v.totals().minutes,720);
});
test('Bắt buộc lý do có nội dung',()=>{
  const [,v]=setup();for(const reason of [undefined,'','   '])assert.throws(()=>v.exclude(12,reason));
});
test('Loại #12 và kiểm tra từng tổng, không sửa dữ liệu gốc',()=>{
  const [a,v]=setup(), before=JSON.stringify(a);v.exclude(12,' Trùng #1 ');
  const t=v.totals();assert.equal(t.minutes,690);assert.equal(t.owners.get('alice'),555);
  assert.equal(t.projects.get('alpha'),600);assert.equal(t.projects.get('beta'),90);
  assert.deepEqual(t.log,[{no:12,minutes:30,reason:'Trùng #1'}]);assert.equal(JSON.stringify(a),before);
});
test('Loại hai dòng, hoàn tác và không trừ một dòng hai lần',()=>{
  const [,v]=setup();v.exclude(12,'A');v.exclude(12,'B');v.exclude(6,'C');
  assert.equal(v.totals().minutes,180);v.undo(12);assert.equal(v.totals().minutes,210);
  v.undo(6);assert.equal(v.totals().minutes,720);assert.equal(v.totals().log.length,0);
});
test('Dữ liệu mới không mang theo quyết định cũ',()=>{
  const [,v]=setup();v.exclude(12,'A');const [,next]=setup();assert.equal(next.totals().minutes,720);
});
test('Một dòng có ba cảnh báo chỉ bị trừ một lần',()=>{
  const a=analyze('date,owner,task,minutes,status,project\n'+[230,230,21].map(m=>'2026-01-01,A,X,'+m+',Done,P').join('\n'));
  const v=createReview(a);v.exclude(2,'Trùng');assert.equal(v.totals().minutes,251);assert.equal(a.summary.warnings,3);
});
