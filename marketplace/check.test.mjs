import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passagesFor,findSource,reviewTicket,suggestTicket,supportSamples,
  fixtureDelivery,paymentLedger,receivePayment,webhookKey,
  sampleMetrics,filterMetrics,totalMetrics,exportMetrics,parseMetricsCsv } from './logic.mjs';
test('search preserves title and passage provenance and can abstain',()=>{
  const library=passagesFor('AHU manual','Replace AHU 3 filters every 90 days.\n\nLog the work order.');
  assert.equal(findSource('When should AHU 3 filters be replaced?',library).passage.number,1);
  assert.equal(findSource('How much does a mission to Mars cost?',library),null);
  assert.equal(library[0].source,'Local file');
});
test('a reviewer can edit and decide once without sending a message',()=>{
  const ticket=supportSamples[0], proposal=suggestTicket(ticket);
  assert.equal(proposal.type,'Billing');
  const reviews=reviewTicket([],ticket,proposal,'Review payment with the merchant.','approved');
  assert.equal(reviews[0].reply,'Review payment with the merchant.');
  assert.throws(()=>reviewTicket(reviews,ticket,proposal,'Review again.','approved'),/already/);
});
test('captured payment applies once and rejected body never changes the order', async()=>{
  const ledger=paymentLedger();
  assert.equal((await fixtureDelivery(ledger,'tampered')).http,401);
  assert.equal(ledger.writes,0);
  const raced=await Promise.all([fixtureDelivery(ledger,'valid'),fixtureDelivery(ledger,'duplicate')]);
  assert.deepEqual(raced.map((row)=>row.outcome).sort(),['Applied','Duplicate']);
  assert.equal(ledger.order.status,'paid');
  const injected=await receivePayment(ledger,{eventId:'evt2',raw:'null',signature:'a'.repeat(64)},await webhookKey('fixture-only'));
  assert.equal(injected.http,401);
  assert.equal(ledger.writes,1);
});
test('matching date and project determine totals and exact downloadable rows',()=>{
  const rows=filterMetrics(sampleMetrics,{project:'Monsoon Tactics',month:'2026-12'});
  assert.equal(rows.length,2);
  assert.equal(totalMetrics(rows).plays,289);
  assert.match(exportMetrics(rows,['plays']),/^date,project,plays\n/);
  assert.doesNotMatch(exportMetrics(rows,['plays']),/Paper Pilot/);
  assert.equal(parseMetricsCsv('date,project,views,downloads,plays\r\n2026-12-01,"Paper, Pilot",3,0,1')[0].project,'Paper, Pilot');
  assert.throws(()=>parseMetricsCsv('date,project,views,downloads,plays\n2026-12-01,Paper,three,0,1'));
  assert.match(exportMetrics([{date:'2026-12-01',project:'=A1',views:1,downloads:0,plays:1}]),/"'=A1"/);
});
