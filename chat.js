/* Chatbot de demostración por reglas: sin API externa ni claves. */
(function () {
  'use strict';

  var widget = document.getElementById('chat-widget');
  var panel = document.getElementById('chat-panel');
  var toggle = document.getElementById('chat-toggle');
  var closeBtn = document.getElementById('chat-close');
  var log = document.getElementById('chat-log');
  var chips = document.getElementById('chat-chips');
  var form = document.getElementById('chat-form');
  var input = document.getElementById('chat-input');
  if (!widget || !panel || !toggle || !log || !form || !input) return;

  var WA_BASE = 'https://wa.me/5491132423226?text=';
  var MAIL = 'mailto:mauroalbertosaez@hotmail.com?subject=' + encodeURIComponent('Consulta desde el asistente de Recursos AV');
  function wa(text) { return WA_BASE + encodeURIComponent(text); }

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  var rules = [
    {
      re: /hablar\s+con|persona|humano|asesor/,
      html: '¡Claro! Si preferís hablar con una persona real, escribinos por WhatsApp o por mail y te respondemos en el día. El presupuesto es sin cargo.',
      wa: 'Hola, quiero hablar con una persona sobre los servicios de Recursos AV',
      mail: true
    },
    {
      re: /chatbot|whatsapp|bot|respuestas?\s+automaticas/,
      html: '<strong>Landing page + chatbot de WhatsApp: ARS 650.000.</strong> Entrega en 10 a 14 días e incluye 30 días de ajustes. Tu web atiende y tu WhatsApp responde solo: preguntas frecuentes, turnos o pedidos, con derivación a vos cuando hace falta. Presupuesto sin cargo en el día.',
      wa: 'Hola, quiero la Landing page + chatbot de WhatsApp (ARS 650.000)'
    },
    {
      re: /landing|pagina\s+web|sitio\s+web/,
      html: '<strong>Landing page profesional: ARS 350.000</strong>, entrega en 7 días. Diseño exclusivo, textos comerciales, WhatsApp, formulario y mapa integrados, publicación online + SEO básico y 1 ronda de cambios. Si también querés chatbot de WhatsApp, el pack es ARS 650.000 (10 a 14 días, con 30 días de ajustes). Presupuesto sin cargo en el día.',
      wa: 'Hola, quiero una landing page profesional (ARS 350.000)'
    },
    {
      re: /pago|pagar|se[nñ]a|mercadopago|mercado\s+pago|transferencia|cuotas/,
      html: '<strong>Formas de pago:</strong> transferencia o Mercado Pago, con seña del 50% y saldo al entregar. Los productos digitales del catálogo se pagan con Mercado Pago y recibís el archivo por email (en minutos u horas, máximo 24 h). Presupuesto sin cargo en el día.',
      wa: 'Hola, quiero consultar las formas de pago (transferencia o Mercado Pago, seña 50%)'
    },
    {
      re: /entrega|plazo|tiempo|cuando\s+|cuanto\s+tarda|dias/,
      html: '<strong>Tiempos de entrega:</strong> landing page profesional, 7 días; landing + chatbot de WhatsApp, 10 a 14 días (incluye 30 días de ajustes); automatización o planilla a medida, según alcance; productos digitales del catálogo, en minutos u horas por email (máximo 24 h). Presupuesto sin cargo en el día.',
      wa: 'Hola, quiero consultar los tiempos de entrega de los servicios'
    },
    {
      re: /catalogo|productos?\s+digitales|planilla\s+pdf|pdf|prompts|kit|comprar/,
      html: '<strong>Productos digitales del catálogo:</strong> planillas Excel y guías en PDF listas para usar (desde $3.900 ARS, o el pack completo de las 6 herramientas a $14.900 ARS). Están en esta misma tienda, se pagan con Mercado Pago y te llegan por email. Si necesitás algo a medida, también hacemos automatizaciones o planillas desde ARS 180.000.',
      wa: 'Hola, quiero consultar por los productos digitales del catálogo (planillas y PDFs)'
    },
    {
      re: /automatizacion|automatizar|planilla|excel|formulas|tableros?/,
      html: '<strong>Automatización o planilla a medida: desde ARS 180.000.</strong> Pasamos a piloto automático lo que hoy hacés a mano: planillas Excel con fórmulas y tableros, carga de datos, reportes semanales o documentos que se generan solos. Incluye capacitación y manual de uso. Presupuesto sin cargo en el día.',
      wa: 'Hola, necesito una automatización o planilla a medida (desde ARS 180.000)'
    },
    {
      re: /precio|valor|cuanto|presupuesto|costo|tarifa/,
      html: '<strong>Precios cerrados (ARS):</strong> Landing page profesional 350.000 (entrega 7 días); Landing + chatbot de WhatsApp 650.000 (10 a 14 días, incluye 30 días de ajustes); Automatización o planilla a medida desde 180.000. Los productos digitales del catálogo (planillas y PDFs) están en la misma tienda. Pago por transferencia o Mercado Pago con seña 50% y saldo al entregar. Presupuesto sin cargo en el día.',
      wa: 'Hola, quiero un presupuesto sin cargo: precios de landing, chatbot y automatización'
    },
    {
      re: /gracias/,
      html: '¡De nada! Si te queda alguna duda o querés el presupuesto sin cargo en el día, escribinos por WhatsApp y te contestamos.',
      wa: 'Hola, gracias por la info, tengo una consulta sobre Recursos AV'
    },
    {
      re: /hola|buenas|buen\s+dia|hola/,
      html: '¡Hola! Encantado de ayudarte. Contame qué necesitás: landing page, chatbot de WhatsApp, automatización o productos del catálogo, y te paso precio y plazos. Presupuesto sin cargo en el día.',
      wa: 'Hola, vengo desde el asistente de la web de Recursos AV'
    }
  ];

  function answer(text) {
    var q = norm(text);
    for (var i = 0; i < rules.length; i++) {
      if (rules[i].re.test(q)) return rules[i];
    }
    var snippet = norm(text).slice(0, 100);
    return {
      html: 'Todavía no tengo esa respuesta en esta demo, pero te derivo encantado a <strong>WhatsApp</strong> para que te contesten en el día, sin cargo. También podés escribirnos un mail.',
      wa: 'Hola, tengo esta consulta desde el asistente de Recursos AV: ' + (snippet || 'quiero información'),
      mail: true
    };
  }

  function makeActions(rule) {
    var wrap = document.createElement('div');
    wrap.className = 'chat-actions';
    var a = document.createElement('a');
    a.className = 'chat-wa';
    a.href = wa(rule.wa);
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Seguir por WhatsApp ↗';
    wrap.appendChild(a);
    if (rule.mail) {
      var m = document.createElement('a');
      m.className = 'chat-mail';
      m.href = MAIL;
      m.textContent = 'Escribir un mail';
      wrap.appendChild(m);
    }
    return wrap;
  }

  function addUser(text) {
    var el = document.createElement('div');
    el.className = 'chat-msg chat-msg--user';
    var p = document.createElement('p');
    p.textContent = text;
    el.appendChild(p);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  function addBot(rule) {
    var el = document.createElement('div');
    el.className = 'chat-msg chat-msg--bot';
    var p = document.createElement('p');
    p.innerHTML = rule.html;
    el.appendChild(p);
    el.appendChild(makeActions(rule));
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  function send(text) {
    var clean = String(text || '').trim();
    if (!clean) return;
    addUser(clean);
    addBot(answer(clean));
  }

  function setOpen(open) {
    widget.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Cerrar asistente: ¿Te ayudo?' : 'Abrir asistente: ¿Te ayudo?');
    if (open) {
      panel.removeAttribute('inert');
      panel.removeAttribute('aria-hidden');
      input.focus();
    } else {
      panel.setAttribute('inert', '');
      panel.setAttribute('aria-hidden', 'true');
      toggle.focus();
    }
  }

  toggle.addEventListener('click', function () {
    setOpen(!widget.classList.contains('is-open'));
  });
  if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && widget.classList.contains('is-open')) {
      e.preventDefault();
      setOpen(false);
    }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = '';
    send(v);
  });
  if (chips) {
    chips.addEventListener('click', function (e) {
      var chip = e.target.closest('.chat-chip');
      if (!chip) return;
      send(chip.getAttribute('data-q') || chip.textContent);
    });
  }
})();
