import assert from 'node:assert/strict';
import {garage_workload} from '../fontend/js/pages/dashboards/garage-data.js';
const context={calculate:garage_workload};
// Tạo bản ghi đầu vào cho các trường hợp kiểm thử của kịch bản.
const row=(ma,status,order,extra={})=>({ma,ma_gara:1,trang_thai:status,trang_thai_lenh:order,ma_lenh:order ? ma : null,trang_thai_lich_hen:'DA_XAC_NHAN',muc_do:'BINH_THUONG',bat_dau:'2026-12-01 00:00:00',ket_thuc:'2026-12-01 02:00:00',...extra});
// UTC is still November, but garage reporting uses the Vietnam December boundary.
const data={updated_at:'2026-11-30T17:05:00Z',requests:[
  row(1,'DA_DAT_LICH',null),
  row(2,'DANG_THUC_HIEN','DANG_THUC_HIEN',{ket_thuc:'2026-11-30 23:59:00'}),
  row(3,'DANG_THUC_HIEN','CHO_BAN_GIAO',{hoan_thanh_luc:'2026-12-01 00:01:00',muc_do:'MAT_AN_TOAN'}),
  row(4,'HOAN_TAT','HOAN_TAT',{hoan_thanh_luc:'2026-11-30 23:55:00',ban_giao_luc:'2026-12-01 00:02:00'}),
  row(5,'HOAN_TAT','HOAN_TAT',{ban_giao_luc:'2026-11-30 23:59:00'}),
  row(6,'HOAN_TAT','HOAN_TAT',{ban_giao_luc:'2027-01-01 00:00:00'}),
  row(7,'DA_DAT_LICH',null,{ma_gara:2,muc_do:'MAT_AN_TOAN'}),
  row(8,'DA_DAT_LICH',null,{bat_dau:'2026-12-02 08:00:00',ket_thuc:'2026-12-02 10:00:00'}),
  row(9,'DA_HUY',null,{muc_do:'KHAN_CAP'}),
  row(10,'DA_DAT_LICH',null,{trang_thai_lich_hen:'DE_XUAT'}),
]};
const work=context.calculate(data,1);
assert.equal(work.month,'2026-12');
for(const [key,ids] of Object.entries({waiting:[1,8],working:[2],handover:[3],completed:[4]})) assert.deepEqual(Array.from(work[key],r=>r.ma),ids,key);
assert.equal(work.attention.length,3,'Only overdue/urgent active work requires attention');
assert.equal(work.attention[0].row.ma,3,'Unsafe work comes first');
assert.equal(work.attention.find(item=>item.row.ma===1).reasons.length,1);
assert.equal(work.attention.find(item=>item.row.ma===2).reasons.length,1);
for(const key of ['waiting','working','handover','completed','attention']) assert.equal(context.calculate({...data,requests:[]},1)[key].length,0);
assert.equal(context.calculate(data,null).waiting.length,0);
console.log('PASS: distinct work stages; real handover month at Vietnam timezone boundary; excludes previous/future month, other garage, cancelled/unconfirmed jobs; overdue priority and empty state.');
