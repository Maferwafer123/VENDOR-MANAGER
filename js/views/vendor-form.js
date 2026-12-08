import { go } from '../app.js';
import { esc, icon } from '../ui.js';
import { vendors } from '../data.js';
import { save } from '../store.js';
import { saveVendor, URGENCIES } from '../logic.js';

const LEVELS = ['Main contact', 'Second level', 'Key account manager', 'KAM manager', 'Support'];

const field = (id, label, value = '', { type = 'text', optional, wide } = {}) =>
  `<label class="${wide ? 'wide' : ''}">${label}${optional ? ' <span class="optional">(optional)</span>' : ''}<input id="${id}" type="${type}" value="${esc(value)}"></label>`;
const input = (key, label, value = '', type = 'text', extra = '') =>
  `<label>${label}<input data-k="${key}" type="${type}" value="${esc(value)}" ${extra}></label>`;

const contactCard = (c = { urgencies: [], meetings: false }) => `<fieldset class="item">
  <div class="grid-form">${input('name', 'Name', c.name)}${input('level', 'Escalation level', c.level, 'text', 'list="levels"')}
    ${input('title', 'Job title', c.title)}${input('email', 'Email', c.email, 'email')}${input('phone', 'Phone', c.phone, 'tel')}</div>
  <div class="checks"><span class="muted">Receives tickets:</span>
    ${URGENCIES.map((u) => `<label class="check"><input type="checkbox" data-u="${u}" ${c.urgencies.includes(u) ? 'checked' : ''}><span>${u}</span></label>`).join('')}
    <label class="check"><input type="checkbox" data-k="meetings" ${c.meetings ? 'checked' : ''}><span>Can join meetings</span></label></div>
  <div class="item-actions"><button type="button" data-act="up">Move up</button><button type="button" data-act="remove">Remove contact</button></div></fieldset>`;

const productCard = ([name, version, purpose, clients] = []) => `<fieldset class="item">
  <div class="grid-form">${input('0', 'Product or subproduct', name)}${input('1', 'Version (optional)', version)}
    ${input('2', 'Purpose', purpose)}${input('3', 'Linked clients (optional)', clients)}</div>
  <div class="item-actions"><button type="button" data-act="remove">Remove product</button></div></fieldset>`;

export function vendorForm(container, existing) {
  const v = existing || { keys: {}, contacts: [{ level: 'Main contact', urgencies: ['Medium', 'Critical'], meetings: true }], products: [[]] };
  container.innerHTML = `<button class="back">${icon('back')}${existing ? esc(existing.name) : 'All vendors'}</button>
    <header class="page-head"><h1>${existing ? 'Edit vendor' : 'Add vendor'}</h1><p>Use made-up data. It is saved only in this browser.</p></header>
    <form novalidate>
      <section class="panel"><h2>Vendor</h2><div class="grid-form">${field('name', 'Vendor name', v.name, { wide: true })}
        <label class="wide">Why we chose this vendor <span class="optional">(optional)</span><textarea id="whyChosen">${esc(v.whyChosen || '')}</textarea></label></div></section>
      <section class="panel"><h2>Contacts and escalation path</h2><p class="muted">The order here is the escalation order.</p>
        <datalist id="levels">${LEVELS.map((l) => `<option value="${l}">`).join('')}</datalist>
        <div id="contacts">${v.contacts.map(contactCard).join('')}</div><button type="button" class="secondary" id="add-contact">Add contact</button></section>
      <section class="panel"><h2>Products</h2><div id="products">${v.products.map(productCard).join('')}</div>
        <button type="button" class="secondary" id="add-product">Add product</button></section>
      <section class="panel"><h2>Contract and dates</h2><div class="grid-form">
        ${field('fees', 'Fees', v.fees, { optional: true })}${field('sla', 'SLA', v.sla, { optional: true })}
        ${field('noticeBy', 'Notice due by', v.noticeBy, { type: 'date', optional: true })}${field('renewal', 'Renewal date', v.renewal, { type: 'date', optional: true })}
        ${field('nextKeys', 'Next key rotation', v.keys.next, { type: 'date', optional: true })}</div></section>
      <div id="errors" aria-live="polite"></div>
      <p class="row"><button class="primary">${existing ? 'Save changes' : 'Save vendor'}</button><button type="button" class="secondary" id="cancel">Cancel</button></p></form>`;

  const form = container.querySelector('form');
  const back = () => go('vendors', existing ? { vendorId: existing.id } : {});
  container.querySelector('.back').onclick = back;
  form.querySelector('#cancel').onclick = back;
  form.querySelector('#add-contact').onclick = () => form.querySelector('#contacts').insertAdjacentHTML('beforeend', contactCard());
  form.querySelector('#add-product').onclick = () => form.querySelector('#products').insertAdjacentHTML('beforeend', productCard());
  form.addEventListener('click', (e) => {
    const action = e.target.closest('[data-act]');
    if (!action) return;
    const item = action.closest('.item');
    if (action.dataset.act === 'remove') item.remove();
    else if (item.previousElementSibling) item.parentElement.insertBefore(item, item.previousElementSibling);
  });

  form.onsubmit = (e) => {
    e.preventDefault();
    const values = (item) => Object.fromEntries([...item.querySelectorAll('[data-k]')].map((el) => [el.dataset.k, el.type === 'checkbox' ? el.checked : el.value]));
    const fields = Object.fromEntries(['name', 'whyChosen', 'fees', 'sla', 'noticeBy', 'renewal', 'nextKeys'].map((id) => [id, form.querySelector(`#${id}`).value]));
    fields.contacts = [...form.querySelectorAll('#contacts .item')].map((item) => ({
      ...values(item), urgencies: [...item.querySelectorAll('[data-u]:checked')].map((el) => el.dataset.u) }));
    fields.products = [...form.querySelectorAll('#products .item')].map((item) => { const x = values(item); return [x[0], x[1], x[2], x[3]]; });
    const { vendor, errors } = saveVendor(fields, vendors, existing);
    if (errors.length) {
      const box = form.querySelector('#errors');
      box.innerHTML = `<ul class="errors">${errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (existing) vendors.splice(vendors.indexOf(existing), 1, vendor);
    else vendors.push(vendor);
    save();
    go('vendors', { vendorId: vendor.id });
  };
}
