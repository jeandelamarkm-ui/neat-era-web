/* NEAT · El edificio de la luz.
   Un solo fondo fijo (.mundo) con las salas del edificio. Cada capítulo (data-sala) dice qué sala se ve;
   al bajar, la sala se acerca (caminas hacia la luz) y la siguiente entra suave. Solo se animan transform y opacity. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var salas = Array.prototype.slice.call(document.querySelectorAll('.sala'));
  var caps = Array.prototype.slice.call(document.querySelectorAll('[data-sala]'));
  var velos = { izq: document.querySelector('.velo-izq'), abajo: document.querySelector('.velo-abajo'), todo: document.querySelector('.velo-todo') };
  var tarde = document.querySelector('.tarde');
  var barra = document.querySelector('.barra');
  var monumento = document.querySelector('.monumento');
  var listas = salas.map(function () { return false; });
  listas[0] = true;
  var vh = window.innerHeight, pendiente = false;
  var proto = document.querySelector('.c-protocolo');
  var escalones = Array.prototype.slice.call(document.querySelectorAll('.escalon'));
  var riel = document.querySelector('.riel');
  var enlacesRiel = riel ? Array.prototype.slice.call(riel.querySelectorAll('a')) : [];
  var etapas = Array.prototype.slice.call(document.querySelectorAll('.c-etapa'));

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function suave(v) { v = clamp(v); return v * v * (3 - 2 * v); }

  /* Cargar las demás salas cuando la página ya terminó de cargar, y mostrarlas solo ya decodificadas. */
  function cargarSalas() {
    salas.forEach(function (s, i) {
      if (i === 0) return;
      var img = s.querySelector('img');
      var fuente = s.querySelector('source');
      if (fuente && fuente.dataset.srcset) fuente.srcset = fuente.dataset.srcset;
      img.src = img.dataset.src;
      var listo = function () { listas[i] = true; pedir(); };
      if (img.decode) img.decode().then(listo, listo); else img.onload = listo;
    });
  }

  function medir() {
    vh = window.innerHeight;
    caps.concat(etapas.filter(function (x) { return caps.indexOf(x) < 0; })).forEach(function (c) {
      var r = c.getBoundingClientRect();
      c._top = r.top + window.scrollY;
      c._alto = r.height;
    });
  }

  function pintar() {
    pendiente = false;
    var y = window.scrollY;
    var entrada = salas.map(function () { return 0; });
    var camino = salas.map(function () { return { ini: Infinity, fin: -Infinity }; });
    var v = { izq: 0, abajo: 0, todo: 0 }, luz = 0;

    caps.forEach(function (c, k) {
      var s = +c.dataset.sala;
      var top = c._top - y;
      /* la sala entra cuando el capítulo sube del 70 % al 20 % de la pantalla */
      var f = k === 0 ? 1 : suave((vh * .7 - top) / (vh * .5));
      if (camino[s].ini === Infinity) entrada[s] = f; /* solo el primer capítulo de cada sala la hace entrar */
      camino[s].ini = Math.min(camino[s].ini, c._top);
      camino[s].fin = Math.max(camino[s].fin, c._top + c._alto);
      /* velos y luz: mezcla del capítulo anterior al actual con el mismo peso */
      var peso = k === 0 ? 1 : f;
      ['izq', 'abajo', 'todo'].forEach(function (n) {
        var valor = +(c.dataset['velo' + n.charAt(0).toUpperCase() + n.slice(1)] || 0);
        v[n] = v[n] * (1 - peso) + valor * peso;
      });
      luz = luz * (1 - peso) + (+(c.dataset.luz || 0)) * peso;
    });

    /* la sala que viene después de la visible se prepara desde antes (invisible) para que no frene al entrar */
    var actual = 0;
    salas.forEach(function (s, i) { if (listas[i] && entrada[i] > 0) actual = i; });
    salas.forEach(function (s, i) {
      var op = listas[i] ? entrada[i] : (i === 0 ? 1 : 0);
      if (i === actual + 1 && listas[i] && op <= 0.001) { s.style.visibility = 'visible'; s.style.opacity = '0'; return; }
      /* una sala tapada del todo por la siguiente se esconde */
      var tapada = false;
      for (var j = i + 1; j < salas.length; j++) if (listas[j] && entrada[j] >= 1) { tapada = true; break; }
      var visible = op > 0.001 && !tapada;
      s.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) return;
      s.style.opacity = i === 0 ? 1 : op.toFixed(3);
      if (quieto) return;
      var cam = camino[i];
      var avance = clamp((y + vh - cam.ini) / Math.max(1, cam.fin - cam.ini));
      var escala = (1.05 - 0.05 * op) * (1 + 0.12 * avance);
      s.firstElementChild.lastElementChild.style.transform = 'scale(' + escala.toFixed(4) + ')';
    });

    Object.keys(velos).forEach(function (n) { if (velos[n]) velos[n].style.opacity = v[n].toFixed(3); });
    if (tarde) tarde.style.opacity = luz.toFixed(3);

    /* entrada: el logo monumental se aleja y aparece en la barra */
    var p = clamp(y / (vh * .8));
    if (monumento && !quieto) {
      monumento.style.transform = 'translateY(' + (-p * 60).toFixed(1) + 'px) scale(' + (1 - p * .22).toFixed(4) + ')';
      monumento.style.opacity = (1 - p * 1.3).toFixed(3);
    }
    if (barra && monumento) barra.classList.toggle('con-marca', p > .55);

    /* riel del protocolo: visible mientras se recorren las etapas, con la etapa actual marcada */
    if (riel && etapas.length) {
      var ini = etapas[0]._top - y, fin = etapas[etapas.length - 1]._top + etapas[etapas.length - 1]._alto - y;
      riel.classList.toggle('ver', ini < vh * .5 && fin > vh * .5);
      var cual = -1;
      etapas.forEach(function (et, i) { if (et._top - y < vh * .5) cual = i; });
      enlacesRiel.forEach(function (l, i) { if (i === cual) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); });
    }

    /* protocolo fijo en computador: cada escalón se enciende a medida que avanzas */
    if (proto && window.innerWidth > 760) {
      var r = proto.getBoundingClientRect();
      var av = clamp(-r.top / Math.max(1, r.height - vh));
      escalones.forEach(function (el, i) { el.classList.toggle('listo', quieto || av > i / 6 + .02 || (i === 0 && r.top < vh * .4)); });
    }
  }

  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }

  /* aparecer al bajar */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.aparece').forEach(function (el) { io.observe(el); });
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && window.innerWidth <= 760) e.target.classList.add('listo'); });
    }, { rootMargin: '0px 0px -30% 0px' });
    document.querySelectorAll('.escalon').forEach(function (el) { io2.observe(el); });
  } else {
    document.querySelectorAll('.aparece,.escalon').forEach(function (el) { el.classList.add('visible', 'listo'); });
  }

  /* dos rutas: por necesidad y por industria, con los hilos que las unen */
  var rutas = document.querySelector('.rutas');
  if (rutas) {
    var botones = Array.prototype.slice.call(rutas.querySelectorAll('button[data-id]'));
    var hilos = rutas.querySelector('.hilos');
    var detalle = document.querySelector('.detalle');
    var textoInicial = detalle ? detalle.innerHTML : '';
    var activo = null;
    function dibujarHilos(b) {
      if (!hilos) return;
      hilos.innerHTML = '';
      if (!b || window.innerWidth <= 1080) return;
      var caja = rutas.getBoundingClientRect();
      hilos.setAttribute('viewBox', '0 0 ' + caja.width + ' ' + caja.height);
      var ligados = (b.dataset.liga || '').split(' ');
      botones.forEach(function (o) {
        if (ligados.indexOf(o.dataset.id) < 0) return;
        var izq = b.dataset.tipo === 'necesidad' ? b : o, der = b.dataset.tipo === 'necesidad' ? o : b;
        var a = izq.getBoundingClientRect(), d = der.getBoundingClientRect();
        var x1 = a.right - caja.left + 8, y1 = a.top + a.height / 2 - caja.top;
        var x2 = d.left - caja.left - 8, y2 = d.top + d.height / 2 - caja.top;
        var m = (x1 + x2) / 2;
        var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C ' + m + ' ' + y1 + ', ' + m + ' ' + y2 + ', ' + x2 + ' ' + y2);
        hilos.appendChild(p);
        requestAnimationFrame(function () { p.classList.add('on'); });
      });
    }
    function elegir(b) {
      if (activo === b) b = null;
      activo = b;
      botones.forEach(function (o) {
        o.setAttribute('aria-pressed', o === b ? 'true' : 'false');
        o.classList.toggle('ligado', !!b && (b.dataset.liga || '').split(' ').indexOf(o.dataset.id) >= 0);
      });
      rutas.classList.toggle('activo', !!b);
      dibujarHilos(b);
      if (detalle) detalle.innerHTML = b ? b.querySelector('template').innerHTML : textoInicial;
    }
    botones.forEach(function (b) { b.addEventListener('click', function () { elegir(b); }); });
    window.addEventListener('resize', function () { dibujarHilos(activo); });
  }

  /* work: cada flujo pasa de «antes» (piezas sueltas) a «con NEAT» (alineadas y conectadas) */
  var flujos = Array.prototype.slice.call(document.querySelectorAll('.flujo'));
  function verFlujo(f, estado) {
    f.dataset.estado = estado;
    f.querySelectorAll('[data-ver]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.ver === estado ? 'true' : 'false'); });
  }
  flujos.forEach(function (f) {
    f.querySelectorAll('[data-ver]').forEach(function (b) {
      b.addEventListener('click', function () { f._tocado = true; verFlujo(f, b.dataset.ver); });
    });
  });
  if (flujos.length && 'IntersectionObserver' in window) {
    var io3 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io3.unobserve(e.target);
        setTimeout(function () { if (!e.target._tocado) verFlujo(e.target, 'despues'); }, quieto ? 0 : 700);
      });
    }, { threshold: .55 });
    flujos.forEach(function (f) { io3.observe(f); });
  }

  /* menú del celular */
  var abrir = document.querySelector('.abrir-menu'), menu = document.querySelector('.menu');
  if (abrir && menu) {
    abrir.addEventListener('click', function () {
      var a = menu.classList.toggle('abierto');
      abrir.setAttribute('aria-expanded', a ? 'true' : 'false');
      abrir.textContent = a ? abrir.dataset.cerrar : abrir.dataset.abrir;
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) { menu.classList.remove('abierto'); abrir.setAttribute('aria-expanded', 'false'); abrir.textContent = abrir.dataset.abrir; } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('abierto')) { abrir.click(); abrir.focus(); } });
  }

  var anchoPrevio = window.innerWidth;
  window.addEventListener('resize', function () {
    /* en el celular la barra de Safari cambia el alto: solo medir de nuevo */
    medir(); pedir();
    if (window.innerWidth !== anchoPrevio) { anchoPrevio = window.innerWidth; }
  });
  window.addEventListener('scroll', pedir, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(function () { medir(); pedir(); }).observe(document.body);
  medir(); pintar();
  if (document.readyState === 'complete') setTimeout(cargarSalas, 60);
  else window.addEventListener('load', function () { setTimeout(cargarSalas, 60); });
})();
