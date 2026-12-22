(() => {
  'use strict';
  const types = ['demo', 'implementation', 'quote'];
  const fields = {
    name: [2, 100], company: [2, 120], email: [3, 254],
    country: [2, 80], industry: [2, 120], need: [10, 3000],
    company_size: [0, 80]
  };
  // Fixed campaign vocabulary. Never forward arbitrary URL strings, UTM content, terms, or identifiers.
  const allowedCampaign = {
    utm_source: ['linkedin', 'email', 'whatsapp', 'instagram', 'referral', 'google'],
    utm_medium: ['outreach', 'email', 'social', 'referral', 'organic', 'cpc'],
    utm_campaign: ['connect', 'connect-ar', 'connect-latam', 'connect-us', 'connect-eu', 'connect-es', 'connect-global']
  };
  const value = (values, key) => typeof values[key] === 'string' ? values[key].trim() : '';
  function campaign(search) {
    const params = new URLSearchParams(search);
    const result = {};
    for (const [key, allowed] of Object.entries(allowedCampaign)) {
      const entry = params.get(key);
      if (entry && allowed.includes(entry)) result[key] = entry;
    }
    return result;
  }
  function validate(values) {
    const errors = {};
    for (const [key, [min,max]] of Object.entries(fields)) {
      const entry = value(values, key);
      if (entry.length < min || entry.length > max) errors[key] = 'length';
    }
    if (!window.VYB_FORM_HELPERS.emailValid(value(values,'email'))) errors.email = 'email';
    if (!types.includes(values.inquiry)) errors.inquiry = 'choice';
    const employees = value(values,'employees');
    if (employees && (!/^\d{1,7}$/.test(employees) || Number(employees) < 1)) errors.employees = 'number';
    return errors;
  }
  async function send(config, values, search = '', options = {}) {
    const errors = validate(values);
    if (Object.keys(errors).length) return {status:'invalid',errors};
    if (values._gotcha) return {status:'error'};
    const endpoint = window.VYB_FORM_HELPERS.getEndpoint(config);
    if (!endpoint) return {status:'pending'};
    const data = {};
    for (const key of Object.keys(fields)) data[key] = value(values,key);
    data.employees = value(values,'employees');
    data.inquiry = values.inquiry;
    data.product = 'VYB Connect';
    data.language = values.language === 'es' ? 'es' : 'en';
    data._subject = 'VYB Connect — ' + ({demo:'Demo request',implementation:'Implementation enquiry',quote:'Quote request'}[values.inquiry]);
    Object.assign(data,campaign(search));
    return window.VYB_FORM_HELPERS.submitPayload(endpoint,data,options);
  }
  window.VYB_CONNECT_HELPERS = {campaign,validate,send};
  if (typeof document === 'undefined') return;
  const form = document.getElementById('connect-form');
  if (!form) return;

  const es = document.documentElement.lang === 'es';
  const messages = es ? {
    length:'Revisá la longitud de este campo.', email:'Ingresá un correo electrónico válido.',
    choice:'Seleccioná el tipo de consulta.', number:'Ingresá un número entero entre 1 y 9.999.999.',
    invalid:'Revisá los campos señalados.', pending:'El formulario no está disponible. Escribinos por correo.',
    sending:'Enviando…', success:'Gracias. Tu consulta fue aceptada por el servicio de formularios. Te contactaremos por correo.',
    error:'No pudimos enviar tu consulta. Revisá los datos o escribinos por correo.',
    network:'No se pudo confirmar el envío. Tus datos siguen acá; revisá la conexión antes de reintentar.',
    ratelimit:'El servicio alcanzó su límite de envíos. Intentá más tarde o escribinos por correo.'
  } : {
    length:'Check the length of this field.', email:'Enter a valid email address.',
    choice:'Select an enquiry type.', number:'Enter a whole number between 1 and 9,999,999.',
    invalid:'Check the highlighted fields.', pending:'The form is unavailable. Please email us.',
    sending:'Sending…', success:'Thank you. The form service accepted your enquiry. We will contact you by email.',
    error:'We could not send your enquiry. Check your details or email us.',
    network:'Submission could not be confirmed. Your details are still here; check your connection before retrying.',
    ratelimit:'The form service has reached its submission limit. Try later or email us.'
  };
  const status = document.getElementById('connect-status');
  const submit = form.querySelector('button[type=submit]');
  const config = window.VYB_CONFIG;
  const ready = Boolean(window.VYB_FORM_HELPERS.getEndpoint(config));
  let busy = false;
  function displayErrors(errors) {
    for (const key of [...Object.keys(fields),'employees','inquiry']) {
      const input = form.elements[key];
      const error = errors[key];
      input.setAttribute('aria-invalid',String(Boolean(error)));
      document.getElementById('connect-error-'+key).textContent = error ? messages[error] : '';
    }
  }
  function choose(type) {
    if (types.includes(type) && !busy) {
      form.elements.inquiry.value = type;
      form.elements.inquiry.setAttribute('aria-invalid','false');
      document.getElementById('connect-error-inquiry').textContent = '';
    }
  }
  const requested = new URLSearchParams(location.search).get('consulta');
  choose(requested);
  document.addEventListener('click',event => {
    const link = event.target.closest('[data-connect-action]');
    if (!link) return;
    choose(link.dataset.connectAction);
  });
  if (!ready) {
    status.textContent = messages.pending;
    form.hidden = true;
    return;
  }
  form.removeAttribute('inert');
  submit.disabled = false;
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(form));
    values.language = document.documentElement.lang;
    const errors = validate(values);
    displayErrors(errors);
    if (Object.keys(errors).length) {
      status.textContent = messages.invalid;
      form.elements[Object.keys(errors)[0]].focus();
      return;
    }
    busy = true;
    form.setAttribute('aria-busy','true');
    const controls = [...form.elements];
    controls.forEach(control => { control.disabled = true; });
    status.textContent = messages.sending;
    const result = await send(config,values,location.search);
    busy = false;
    controls.forEach(control => { control.disabled = false; });
    form.setAttribute('aria-busy','false');
    status.textContent = messages[result.status] || messages.error;
    if (result.status === 'success') {
      form.reset();
      document.dispatchEvent(new CustomEvent('vyb:connect-success',{detail:{inquiry:values.inquiry}}));
    }
    status.focus({preventScroll:true});
  });
})();
