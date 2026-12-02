import assert from 'node:assert/strict';
import {admin_overview} from '../fontend/js/pages/dashboards/admin-data.js';
const context={calculate:admin_overview};
// Tạo dữ liệu tài khoản trong bộ dữ liệu kiểm thử của kịch bản.
const account=(ma,status,ids,extra={})=>({ma,trang_thai:status,role_ids:ids,tao_luc:'2026-11-01 10:00:00',...extra});
const data={accounts:[account(1,'HOAT_DONG','1'),account(2,'CHO_DUYET',null),account(3,'KHOA','2'),account(4,'DA_XOA','1,2'),account(5,'HOAT_DONG',null),account(6,'HOAT_DONG','2'),account(7,'HOAT_DONG','3',{ma_gara:10}),account(8,'HOAT_DONG','2,3',{ma_gara:11}),account(9,'CHO_DUYET',null,{tao_luc:'2026-10-01 10:00:00'})],roles:[{ma:1,ky_hieu:'QUAN_TRI'},{ma:2,ky_hieu:'TAI_XE'},{ma:3,ky_hieu:'GARA'}],account_drivers:[{ma:99,ma_tai_khoan:8}],garages:[{ma:11}],settings:[{khoa:'older',cap_nhat_luc:'2026-10-01 10:00:00'},{khoa:'newer',cap_nhat_luc:'2026-11-01 10:00:00'}],audit:[{ma:1},{ma:3},{ma:2}]};
const result=context.calculate(data);
assert.equal(result.accounts.length,8);assert.equal(result.active.length,5);assert.equal(result.pending.length,2);assert.equal(result.locked.length,1);
assert.deepEqual(Array.from(result.pending,row=>row.ma),[9,2]);
assert.deepEqual(Array.from(result.issues,row=>row.account.ma),[5,6,7]);
assert.deepEqual(Array.from(result.roles,row=>row.count),[1,3,2]);
assert.equal(result.settings[0].khoa,'newer');assert.equal(result.recent[0].ma,3);
assert.equal(result.issues.some(row=>row.account.ma===2 || row.account.ma===4),false,'Pending/deleted accounts are not active-account issues');
assert.equal(context.calculate({}).accounts.length,0);assert.equal(context.calculate({}).issues.length,0);
console.log('PASS: deleted accounts excluded; active/pending/locked partitions; oldest pending first; missing roles/driver/garage links; multi-role counts; recent config/audit sorting; empty state.');
