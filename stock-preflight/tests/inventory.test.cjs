const test=require('node:test');
const assert=require('node:assert/strict');
const stock=require('../public/inventory.js');

test('preserves line numbers across quoted line breaks, quotes and BOM',()=>{
  const records=stock.records('\uFEFFSKU,name,qty,price\r\nA,"Town, ""blue""\r\ntote",2,149\r\nB,Cotton,3,0.33');
  assert.equal(records[1].cells[1],'Town, "blue"\ntote');
  assert.deepEqual(records.map(row=>row.line),[1,2,4]);
});
test('rejects malformed records and ambiguous header aliases',()=>{
  assert.throws(()=>stock.fromFile('x.csv','SKU,name,qty,price\nA,B,3',1),/Expected 4/);
  assert.throws(()=>stock.records('a,"oops'),/Unclosed/);
  assert.throws(()=>stock.fromFile('x.csv','SKU,name,qty,stock,price\nA,B,3,3,149',1),/Multiple columns/);
});
test('blocks export, retains human-selected row, records changes and normalizes prices',()=>{
  const rows=[];
  for(const source of stock.samples)rows.push(...stock.fromFile(source.name,source.text,rows.length+1));
  assert.deepEqual(stock.issues(rows).map(issue=>issue.kind),['duplicate','field','field']);
  assert.throws(()=>stock.cleaned(rows),/Resolve/);
  const log=[];
  stock.keep(stock.issues(rows)[0].rows,1,log);
  assert.throws(()=>stock.fix(rows[1],'stock','-7',log),/zero or more/);
  stock.fix(rows[1],'stock','6',log);
  stock.fix(rows[2],'price','₹1,299.50',log);
  assert.equal(stock.issues(rows).length,0);
  const output=stock.records(stock.cleaned(rows));
  assert.equal(output.length,5);
  assert.deepEqual(output[1].cells,['IKAT-01','Indigo tote, large','18','699.00']);
  assert.deepEqual(output[3].cells,['SCARF-02','Printed scarf','12','1299.50']);
  assert.equal(stock.records(stock.changelog(log)).length,4);
  assert.match(stock.changelog(log),/supplier-sheet\.csv/);
});
test('neutralizes formula-like product names in spreadsheet exports',()=>{
  const rows=stock.fromFile('x.csv','SKU,name,qty,price\nA,=a1,1,1',1);
  assert.equal(stock.records(stock.cleaned(rows))[1].cells[1],"'=a1");
});
