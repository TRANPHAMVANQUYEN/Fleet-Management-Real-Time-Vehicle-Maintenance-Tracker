import assert from 'node:assert/strict';
import {driver_overview} from '../fontend/js/pages/dashboards/driver-data.js';
import {accounting_overview} from '../fontend/js/pages/dashboards/accountant-data.js';
const context={driver:driver_overview,accountant:accounting_overview};
const data={updated_at:'2026-11-30T18:00:00Z',my_driver:{ma:7},assignments:[
  {ma:1,ma_tai_xe:7,ma_xe:1,trang_thai:'DA_XAC_NHAN',bat_dau:'2026-11-30 22:00:00',ket_thuc:'2026-12-01 02:00:00'},
  {ma:2,ma_tai_xe:7,ma_xe:2,trang_thai:'CHO_XAC_NHAN',bat_dau:'2026-12-02 08:00:00',ket_thuc:'2026-12-02 10:00:00'},
  {ma:3,ma_tai_xe:7,ma_xe:3,trang_thai:'CHO_XAC_NHAN',bat_dau:'2026-11-30 08:00:00',ket_thuc:'2026-11-30 10:00:00'},
  {ma:4,ma_tai_xe:7,ma_xe:3,trang_thai:'DA_HUY',bat_dau:'2026-12-02 08:00:00',ket_thuc:'2026-12-02 10:00:00'},
  {ma:5,ma_tai_xe:8,ma_xe:4,trang_thai:'DA_XAC_NHAN',bat_dau:'2026-11-30 22:00:00',ket_thuc:'2026-12-01 02:00:00'},
],vehicles:[{ma:1},{ma:2},{ma:3},{ma:4}],schedules:[{ma_xe:1,muc_canh_bao:'DEN_HAN'},{ma_xe:4,muc_canh_bao:'QUA_HAN'}],inspections:[{ma_xe:1,da_xu_ly:0},{ma_xe:1,da_xu_ly:1},{ma_xe:4,da_xu_ly:0}],my_requests:[{ma:1,ma_nguoi_tao:77,tao_luc:'2026-12-01 00:01:00'},{ma:2,ma_nguoi_tao:88,tao_luc:'2026-12-01 00:02:00'}]};
const work=context.driver(data,77);
assert.equal(work.today,'2026-12-01');
for(const [key,ids] of Object.entries({active:[1],waiting:[2],upcoming:[2],today_trips:[1],vehicles:[1,2],requests:[1]})) assert.deepEqual(Array.from(work[key],r=>r.ma),ids,key);
assert.equal(work.warnings.length,1);assert.equal(work.incidents.length,1);
assert.equal(context.driver({...data,my_driver:null},77).trips.length,0);
assert.equal(context.driver({...data,assignments:[]},77).active.length,0);
// Tạo dữ liệu khoản chi để kiểm tra tổng hợp và hiển thị kế toán.
const expense=(ma,day,amount,status,vehicle=1,type=1)=>({ma,ma_xe:vehicle,ma_loai:type,phat_sinh_luc:day,so_tien:amount,doi_soat:status});
const finance={expenses:[expense(1,'2026-12-01 00:00:00','100.10',1),expense(2,'2026-12-31 23:59:59','200.20',0),expense(3,'2026-12-02 10:00:00','300.30',0,2,2),expense(4,'2026-11-30 23:59:59','999',1),expense(5,'2027-01-01 00:00:00','999',1)]};
const report=context.accountant(finance,'2026-12-01','2026-12-31');
assert.equal(report.total,600.6);assert.equal(report.reconciled_total,100.1);assert.equal(report.pending_total,500.5);
assert.deepEqual(Array.from(report.pending,r=>r.ma),[3,2]);
assert.deepEqual(Array.from(report.recent,r=>r.ma),[2,3,1]);
assert.equal(report.by_type.length,1);assert.equal(report.by_vehicle.length,1);
assert.equal(report.total,report.reconciled_total+report.pending_total);
const after=context.accountant({expenses:finance.expenses.map(row=>row.ma===3 ? {...row,doi_soat:1}:row)},'2026-12-01','2026-12-31');
assert.equal(after.total,report.total);assert.equal(after.reconciled_total,400.4);assert.equal(after.pending_total,200.2);
assert.equal(context.accountant(finance,'2026-12-03','2026-12-03').total,0);
for(const [from,to] of [['','2026-12-31'],['2026-13-01','2026-12-31'],['2026-02-30','2026-12-31'],['2026-12-31','2026-12-01']]) assert.throws(()=>context.accountant(finance,from,to));
console.log('PASS: driver identity/time windows/overnight trips/expired assignments/own requests; accounting period boundaries, cent amounts, partitions, oldest-first pending list, reconciliation, invalid and empty ranges.');
