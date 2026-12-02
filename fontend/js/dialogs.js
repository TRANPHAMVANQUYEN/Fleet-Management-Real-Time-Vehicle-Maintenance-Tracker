import { icon, toast } from './components.js';
import { modal } from './dom.js';
import { load_data } from './shell.js';
import { e } from './utils/format.js';

// Tạo trường biểu mẫu phù hợp với kiểu dữ liệu và thuộc tính được truyền vào.
function field(name, label, type = 'text', attributes = {}) {
  const { value = '', options = [], wide = false, hint = '', required = true, ...rest } = attributes;
  const attrs = Object.entries(rest).map(([key,val]) => `${e(key)}="${e(val)}"`).join(' ');
  const base = `name="${e(name)}" id="field-${e(name)}" ${required && type !== 'checkbox' ? 'required' : ''} ${hint ? `aria-describedby="hint-${e(name)}"` : ''} ${attrs}`;
  let control;
  if (type === 'select') control = `<select ${base}><option value="">Chọn ${e(label.toLocaleLowerCase('vi'))}</option>${options.map(([key,text]) => `<option value="${e(key)}" ${String(value) === String(key) ? 'selected' : ''}>${e(text)}</option>`).join('')}</select>`;
  else if (type === 'textarea') control = `<textarea ${base} maxlength="3000">${e(value)}</textarea>`;
  else control = `<input type="${e(type)}" ${base} ${type === 'checkbox' ? value ? 'checked' : '' : `value="${e(value)}"`}>`;
  return `<label class="field ${wide ? 'wide' : ''} ${type === 'checkbox' ? 'checkbox' : ''}" for="field-${e(name)}">${type === 'checkbox' ? control + e(label) : `<span class="field-label">${e(label)}</span>` + control}${hint ? `<small id="hint-${e(name)}">${e(hint)}</small>` : ''}</label>`;
}

// Mở hộp thoại biểu mẫu, xử lý gửi dữ liệu và hiển thị lỗi khi lưu thất bại.
function open_form(title, fields, on_submit, submit_label = 'Lưu dữ liệu', extra_init = null) {
  modal.innerHTML = `<form id="modal-form"><div class="modal-header"><h2 id="modal-title">${e(title)}</h2><button type="button" class="button icon" data-action="close_modal" aria-label="Đóng">${icon('close')}</button></div><div class="form-body">${fields}<div class="form-error" role="alert" tabindex="-1"></div></div><div class="modal-footer"><button type="button" class="button" data-action="close_modal">Hủy</button><button type="submit" class="button primary">${e(submit_label)}</button></div></form>`;
  modal.showModal();
  if (extra_init) extra_init(modal);
  document.querySelector('#modal-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    const original_label = submit.innerHTML;
    submit.textContent = 'Đang xử lý…';
    try {
      const input = Object.fromEntries(new FormData(form));
      form.querySelectorAll('[type=checkbox]').forEach(checkbox => { input[checkbox.name] = checkbox.checked; });
      await on_submit(input);
      modal.close();
      await load_data();
      toast('Đã lưu dữ liệu thành công.');
    } catch (error) {
      const target = form.querySelector('.form-error');
      target.textContent = error.message;
      target.focus();
    } finally { submit.disabled = false; submit.innerHTML = original_label; }
  });
}

export { field, open_form };
