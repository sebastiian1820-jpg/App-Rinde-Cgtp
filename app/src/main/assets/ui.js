/* Rinde: pantallas. Los datos quedan solo en el teléfono (localStorage). */
(function () {
  const L = window.L;
  const CLAVE = 'rinde';

  const trazos = {
    inicio: 'M4 11l8-7 8 7M6 10v10h12V10',
    lista: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    mas: 'M12 5v14M5 12h14',
    calendario: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
    idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
    ajustes: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
    izq: 'M15 5l-7 7 7 7',
    der: 'M9 5l7 7-7 7',
    cerrar: 'M6 6l12 12M18 6L6 18',
    alerta: 'M12 4l9 16H3zM12 10v4M12 17h.01',
    ok: 'M5 12l5 5 9-10',
    alquiler: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
    super: 'M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01',
    servicios: 'M13 3L5 14h6l-1 7 9-12h-6z',
    transporte: 'M5 5h14v11H5zM5 11h14M8 19v-3M16 19v-3',
    salud: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z',
    educacion: 'M3 9l9-5 9 5-9 5zM7 12v5c3 2 7 2 10 0v-5',
    hogar: 'M5 20V9h14v11M3 20h18M9 9V5h6v4',
    salidas: 'M5 4h14l-7 8zM12 12v8M8 20h8',
    delivery: 'M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0',
    ropa: 'M9 4l-6 4 3 4 1-1v9h10v-9l1 1 3-4-6-4c-1 3-5 3-6 0z',
    tecnologia: 'M8 3h8v18H8zM11 18h2',
    viajes: 'M3 13l18-8-6 15-3-6z',
    suscripciones: 'M4 6h16v12H4zM10 9l5 3-5 3z',
    otros: 'M6 12h.01M12 12h.01M18 12h.01',
    tarjeta: 'M3 6h18v12H3zM3 10h18M7 15h4',
    ingreso: 'M12 4v12M7 11l5 5 5-5M5 20h14'
  };
  const ico = (n, t = 20) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${trazos[n] || trazos.otros}"/></svg>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const mesHoy = () => hoy().slice(0, 7);

  const vacio = () => ({ sueldos: [], ahorroPct: 10, fondo: 0, aguinaldo: true, gastos: [], cuotas: [], ingresos: [], tarjetas: [] });
  let estado = vacio();
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) estado = Object.assign(vacio(), g); } catch (e) { /* sin datos guardados */ }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { avisar('No se pudo guardar en el teléfono'); } };

  const v = { sub: 'anio', mesTj: mesHoy(), vista: 'inicio', mes: mesHoy(), anio: Number(mesHoy().slice(0, 4)), barra: mesHoy(), filtro: 'todos', calc: { contado: '', cuota: '', n: 12, inf: '' } };
  let f = null; /* formulario abierto */
  let tj = null; /* alta o edición de tarjeta */
  const tarjetaPorId = id => estado.tarjetas.find(t => t.id === id);
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const $ = s => document.querySelector(s);
  function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove('ver'), 2200); }

  const selectorMes = () => `<div class="mes">
      <button class="icono-btn" data-a="mes" data-v="-1" aria-label="Mes anterior">${ico('izq')}</button>
      <strong>${L.mayus(L.mesAnio(v.mes))}</strong>
      <button class="icono-btn" data-a="mes" data-v="1" aria-label="Mes siguiente">${ico('der')}</button></div>`;

  const nivelNombre = { urgente: 'Urgente', atencion: 'Para revisar', idea: 'Idea', bien: 'Vas bien' };
  const consejoTarjeta = c => `<section class="tarjeta t-${c.nivel}">${consejoHTML(c)}</section>`;
  const consejoHTML = c => `<div class="consejo ${c.nivel}"><div class="marca">${ico(c.nivel === 'bien' ? 'ok' : c.nivel === 'idea' ? 'idea' : 'alerta')}</div>
      <div><span class="nivel">${nivelNombre[c.nivel]}</span><h3>${esc(c.titulo)}</h3><p>${esc(c.texto)}</p></div></div>`;

  /* ---------- Inicio ---------- */
  function inicio() {
    const r = L.resumen(estado, v.mes);
    const actual = v.mes === mesHoy();
    const futuro = L.indice(v.mes) > L.indice(mesHoy());
    const [y, m] = v.mes.split('-').map(Number);
    const finMes = new Date(y, m, 0).getDate();
    const diasQuedan = finMes - Number(hoy().slice(8)) + 1;
    const etiqueta = r.libre < 0 ? 'Te falta este mes' : actual ? 'Te quedan para gastar' : futuro ? 'Te quedarían libres' : 'Te quedaron libres';
    const nota = r.libre < 0 ? 'Revisá los consejos para este mes'
      : actual ? `Unos ${L.pesos(r.libre / diasQuedan)} por día hasta el ${finMes}`
      : futuro ? 'Contando tus gastos fijos y cuotas' : 'Después de gastos, cuotas y ahorro';

    const base = Math.max(r.ingresos, r.gastos + r.enCuotas + r.ahorro) || 1;
    const partes = [['Libre', Math.max(r.libre, 0), 'var(--s-libre)'], ['Ahorro', r.ahorro, 'var(--s-ahorro)'], ['Gastos', r.gastos, 'var(--s-gastos)'], ['Cuotas', r.enCuotas, 'var(--s-cuotas)']];
    const peso = x => !r.ingresos || x / r.ingresos > 0.25 ? 'alto' : x / r.ingresos >= 0.05 ? 'medio' : 'bajo';
    const pct = x => r.ingresos ? Math.round(x / r.ingresos * 100) : 0;

    const cats = Object.entries(r.porCategoria).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const max = cats.length ? cats[0][1] : 1;
    const top = L.destacado(L.consejos(estado, v.mes));

    return `<header class="cab ${r.libre < 0 ? 'rojo' : 'verde'}">
        <div class="cab-fila">${selectorMes()}<button class="icono-btn" data-a="ajustes" aria-label="Mi sueldo y ajustes">${ico('ajustes')}</button></div>
        <p class="cab-etiqueta">${etiqueta}</p>
        <p class="monto-grande">${L.pesos(Math.abs(r.libre))}</p>
        <p class="cab-nota">${nota}</p>
      </header>
      <div class="cuerpo montado">
        <section class="tarjeta">
          <div class="titulo-fila"><h2>${r.extras ? 'Tus ingresos' : 'Tu sueldo'}</h2><h2>${L.pesos(r.ingresos)}</h2></div>
          <div class="reparto" role="img" aria-label="Reparto del sueldo">${partes.filter(p => p[1] > 0).map(p => `<i style="width:${p[1] / base * 100}%;background:${p[2]}"></i>`).join('')}</div>
          <div class="leyenda">${partes.map(p => `<div><i class="punto" style="background:${p[2]}"></i><span>${p[0]} ${pct(p[1])}%</span><b>${L.pesos(p[1])}</b></div>`).join('')}</div>
        </section>
        ${top ? `<section class="tarjeta t-${top.nivel}">${consejoHTML(top)}<p style="margin:10px 0 0 50px"><button class="enlace" data-a="ir" data-v="consejos">Ver todos los consejos</button></p></section>` : ''}
        <section class="tarjeta">
          <div class="titulo-fila"><h2>En qué se te va</h2><button class="enlace" data-a="ir" data-v="gastos">Ver gastos</button></div>
          ${cats.length ? cats.map(([c, m2]) => `<div class="cat-fila"><div class="ficha">${ico(c)}</div><div>
              <div class="cat-top"><span>${L.CATEGORIAS[c].nombre}</span><b>${L.pesos(m2)}</b></div>
              <div class="pista"><i class="${peso(m2)}" style="width:${m2 / max * 100}%"></i></div></div></div>`).join('') + '<p class="sub" style="margin-top:6px">Color según lo que pesa en tu sueldo: verde menos de 5%, amarillo hasta 25%, rojo más.</p>'
          : '<p class="vacio">Todavía no cargaste gastos. Tocá el botón + para anotar el primero.</p>'}
        </section>
      </div>`;
  }

  /* ---------- Gastos ---------- */
  function gastos() {
    const r = L.resumen(estado, v.mes);
    const fecha = d => `${Number(d.slice(8))} de ${L.nombreMes(d.slice(0, 7))}`;
    const nombreTj = id => (tarjetaPorId(id) || {}).nombre;
    const conTj = (txt, id) => nombreTj(id) ? `${txt}, ${esc(nombreTj(id))}` : txt;
    let filas = [
      ...r.unicos.map(q => ({ clase: 'variables', id: q.compra.id, tipo: 'cuota', cat: q.compra.cat, desc: q.compra.desc, det: conTj('1 pago', q.compra.tarjetaId), monto: q.monto, orden: v.mes + '-00', sello: '' })),
      ...r.cargos.map(x => ({ clase: 'fijos', id: x.tarjeta.id, tipo: 'tarjeta', cat: 'tarjeta', desc: 'Mantenimiento ' + x.tarjeta.nombre, det: 'Todos los meses', monto: x.monto, orden: v.mes + '-00', sello: '<span class="sello">Fijo</span>' })),
      ...r.lista.map(g => ({ clase: g.repite ? 'fijos' : 'variables', id: g.id, tipo: 'gasto', cat: g.cat, desc: g.desc, det: conTj(g.repite ? 'Todos los meses' : fecha(g.fecha), g.tarjetaId), monto: g.monto, orden: g.repite ? v.mes + '-00' : g.fecha, sello: g.repite ? '<span class="sello">Fijo</span>' : '' })),
      ...r.cuotas.map(q => ({ clase: 'cuotas', id: q.compra.id, tipo: 'cuota', cat: q.compra.cat, desc: q.compra.desc, det: conTj(L.CATEGORIAS[q.compra.cat].nombre, q.compra.tarjetaId), monto: q.monto, orden: v.mes + '-00', sello: `<span class="sello cuota">Cuota ${q.numero} de ${q.compra.n}</span>` })),
      ...estado.ingresos.filter(i => i.fecha.slice(0, 7) === v.mes).map(i => ({ clase: 'ingresos', id: i.id, tipo: 'ingreso', cat: 'ingreso', desc: i.desc, det: fecha(i.fecha), monto: i.monto, orden: i.fecha, sello: '' }))
    ];
    if (v.filtro !== 'todos') filas = filas.filter(x => x.clase === v.filtro);
    filas.sort((a, b) => b.orden.localeCompare(a.orden) || b.monto - a.monto);
    const total = filas.filter(x => x.tipo !== 'ingreso').reduce((s, x) => s + x.monto, 0);

    return `<header class="cab corta rojo">
        <div class="cab-fila">${selectorMes()}</div>
        <p class="cab-etiqueta">Gastado este mes</p>
        <p class="monto-grande">${L.pesos(r.gastos + r.enCuotas)}</p>
      </header>
      <div class="cuerpo">
        <div class="filtros">${[['todos', 'Todos'], ['variables', 'Del día'], ['fijos', 'Fijos'], ['cuotas', 'Cuotas']].map(([k, t]) => `<button data-a="filtro" data-v="${k}" aria-pressed="${v.filtro === k}">${t}</button>`).join('')}</div>
        <section class="tarjeta">
          ${v.filtro !== 'todos' ? `<div class="titulo-fila"><span class="sub">Subtotal</span><b>${L.pesos(total)}</b></div>` : ''}
          ${filas.length ? filas.map(x => `<button class="mov" data-a="editar" data-v="${x.tipo}:${x.id}">
              <span class="ficha">${ico(x.cat)}</span>
              <span><strong>${esc(x.desc)}</strong><span class="sub">${x.det}</span>${x.sello}</span>
              <span class="monto ${x.tipo === 'ingreso' ? 'entra' : ''}">${x.tipo === 'ingreso' ? '+ ' : ''}${L.pesos(x.monto)}</span></button>`).join('')
          : '<p class="vacio">No hay gastos de este tipo en el mes. Tocá + para cargar uno.</p>'}
        </section>
      </div>`;
  }

  /* ---------- Cuotas del año ---------- */
  function tira(c, anio, marcarActual = true) {
    return `<div class="tira">${L.MESES.map((_, i) => {
      const ym = `${anio}-${String(i + 1).padStart(2, '0')}`;
      const q = L.cuotaEnMes(c, ym);
      const actual = marcarActual && ym === mesHoy() ? ' actual' : '';
      if (!q) return `<span class="${actual.trim()}"></span>`;
      const paga = L.indice(ym) < L.indice(mesHoy());
      return `<span class="${paga ? 'paga' : 'falta'}${actual}" title="${L.mesAnio(ym)}: cuota ${q.numero}, ${L.pesos(q.monto)}">${q.numero}</span>`;
    }).join('')}</div>`;
  }
  const ejeMeses = anio => `<div class="meses-eje">${L.MESES.map((m, i) => `<span class="${`${anio}-${String(i + 1).padStart(2, '0')}` === mesHoy() ? 'hoy' : ''}">${m[0].toUpperCase()}</span>`).join('')}</div>`;

  const segmentoCuotas = () => `<div class="segmento"><button data-a="sub" data-v="anio" aria-pressed="${v.sub === 'anio'}">Cuotas del año</button><button data-a="sub" data-v="tarjetas" aria-pressed="${v.sub === 'tarjetas'}">Tarjetas</button></div>`;

  function tarjetas() {
    const total = estado.tarjetas.reduce((s, t) => s + L.resumenTarjeta(estado, t, v.mesTj).total, 0);
    return `<header class="cab corta rojo">
        <div class="cab-fila"><h1>Cuotas</h1></div>
        ${segmentoCuotas()}
        <div class="cab-fila" style="margin-top:12px"><div class="mes">
          <button class="icono-btn" data-a="mestj" data-v="-1" aria-label="Mes anterior">${ico('izq')}</button>
          <strong>${L.mayus(L.mesAnio(v.mesTj))}</strong>
          <button class="icono-btn" data-a="mestj" data-v="1" aria-label="Mes siguiente">${ico('der')}</button></div></div>
        <p class="cab-etiqueta">Total entre tus tarjetas</p>
        <p class="monto-grande">${L.pesos(total)}</p>
      </header>
      <div class="cuerpo">
        ${estado.tarjetas.length ? estado.tarjetas.map(t => {
          const r = L.resumenTarjeta(estado, t, v.mesTj);
          const linea = (accion, nombre, detalle, monto) => `<button class="tj-linea" data-a="editar" data-v="${accion}"><span><strong>${esc(nombre)}</strong><br><span class="sub">${detalle}</span></span><b>${L.pesos(monto)}</b></button>`;
          return `<section class="tarjeta">
            <div class="tj-cab"><h2>${esc(t.nombre)}</h2><span class="ficha">${ico('tarjeta')}</span></div>
            <p class="tj-total">${L.pesos(r.total)}</p>
            <p class="sub" style="margin-bottom:10px">A pagar en ${L.enFrase(v.mesTj)}</p>
            ${r.compras.map(q => linea('cuota:' + q.compra.id, q.compra.desc, q.compra.n > 1 ? `Cuota ${q.numero} de ${q.compra.n}` : '1 pago', q.monto)).join('')}
            ${r.fijos.map(g => linea('gasto:' + g.id, g.desc, 'Todos los meses', g.monto)).join('')}
            ${linea('tarjeta:' + t.id, 'Mantenimiento', r.mantenimiento ? 'Todos los meses' : L.indice(v.mesTj) < L.indice(t.desde) ? 'Todavía no la habías agregado' : 'Sin costo', r.mantenimiento)}
            <div class="tj-botones"><button class="secundario" data-a="gastotj" data-v="${t.id}">Agregar gasto</button><button class="secundario" data-a="editartj" data-v="${t.id}" style="padding:12px 16px">Editar</button></div>
          </section>`;
        }).join('') : '<section class="tarjeta"><p class="vacio">Todavía no tenés tarjetas. Para agregar una vas a necesitar su costo de mantenimiento.</p></section>'}
        <button class="principal" data-a="nuevatj">Agregar tarjeta</button>
      </div>`;
  }

  function cuotas() {
    if (v.sub === 'tarjetas') return tarjetas();
    const compras = estado.cuotas.filter(c => c.n > 1);
    const actual = Number(mesHoy().slice(0, 4));
    const anios = new Set([actual, actual + 1]);
    compras.forEach(c => { for (let a = Number(c.primera.slice(0, 4)); a <= Number(L.ultimaCuota(c).slice(0, 4)); a++) anios.add(a); });
    const meses = L.MESES.map((_, i) => `${v.anio}-${String(i + 1).padStart(2, '0')}`);
    if (!meses.includes(v.barra)) v.barra = meses.includes(mesHoy()) ? mesHoy() : meses[0];
    const totales = meses.map(m => L.totalCuotas(estado, m));
    const max = Math.max(...totales, 1);
    const delAnio = compras.filter(c => meses.some(m => L.cuotaEnMes(c, m)))
      .sort((a, b) => L.indice(L.ultimaCuota(a)) - L.indice(L.ultimaCuota(b)));
    const deuda = compras.reduce((s, c) => s + L.pendiente(c, mesHoy()), 0);
    const fin = compras.map(L.ultimaCuota).sort().pop();
    const enBarra = L.cuotasDelMes(estado, v.barra);
    const verbo = v.anio < actual ? 'pagaste' : v.anio > actual ? 'vas a pagar' : 'pagás';

    return `<header class="cab corta rojo">
        <div class="cab-fila"><h1>Cuotas</h1></div>
        ${segmentoCuotas()}
        <div class="anios">${[...anios].sort().map(a => `<button data-a="anio" data-v="${a}" aria-pressed="${a === v.anio}">${a}</button>`).join('')}</div>
        <p class="cab-etiqueta">En ${v.anio} ${verbo} en cuotas</p>
        <p class="monto-grande">${L.pesos(totales.reduce((s, x) => s + x, 0))}</p>
        <p class="cab-nota">${deuda > 0 ? `Te falta pagar ${L.pesos(deuda)} en total. Terminás en ${L.enFrase(fin)}.` : 'No tenés cuotas pendientes.'}</p>
      </header>
      <div class="cuerpo">
        <section class="tarjeta">
          <div class="titulo-fila"><h2>Mes por mes</h2><span class="sub">Tocá una barra</span></div>
          <div class="grafico">${meses.map((m, i) => `<button data-a="barra" data-v="${m}" aria-pressed="${m === v.barra}" aria-label="${L.mesAnio(m)}: ${L.pesos(totales[i])}"><i class="${L.indice(m) < L.indice(mesHoy()) ? 'paga' : ''}" style="height:${totales[i] / max * 100}%"></i></button>`).join('')}</div>
          ${ejeMeses(v.anio)}
          <div class="detalle-mes"><span>${L.mayus(L.nombreMes(v.barra))}, ${enBarra.length} ${enBarra.length === 1 ? 'cuota' : 'cuotas'}</span><b>${L.pesos(L.totalCuotas(estado, v.barra))}</b></div>
        </section>
        <div class="claves">
          <span><i class="punto" style="background:var(--paga)"></i>Pagada</span>
          <span><i class="punto" style="background:var(--pend)"></i>Pendiente</span>
          ${v.anio === actual ? '<span><i class="punto" style="box-shadow:inset 0 0 0 2px var(--tinta)"></i>Este mes</span>' : ''}
          <span>El número es la cuota</span>
        </div>
        ${delAnio.length ? delAnio.map(c => {
          const hoyQ = L.cuotaEnMes(c, mesHoy());
          const falta = L.pendiente(c, mesHoy());
          const estadoTxt = falta === 0 ? 'Terminada' : hoyQ ? `Va ${hoyQ.numero} de ${c.n}` : `Empieza en ${L.nombreMes(c.primera)}`;
          return `<section class="tarjeta"><button class="compra" data-a="editar" data-v="cuota:${c.id}">
            <div class="compra-top"><strong>${esc(c.desc)}</strong><span><b>${L.pesos(L.valorCuota(c, 1))}</b> <span class="sub">por mes</span></span></div>
            ${tarjetaPorId(c.tarjetaId) ? `<p class="sub">${esc(tarjetaPorId(c.tarjetaId).nombre)}</p>` : ''}${tira(c, v.anio)}${ejeMeses(v.anio)}
            <div class="compra-top" style="margin-top:8px"><span class="sub">${estadoTxt}, termina en ${L.mesAnio(L.ultimaCuota(c))}</span><span class="sub" style="white-space:nowrap">${falta ? `Faltan ${L.pesos(falta)}` : ''}</span></div>
          </button></section>`;
        }).join('') : `<section class="tarjeta"><p class="vacio">No hay cuotas en ${v.anio}. Al cargar un gasto, activá "Es en cuotas" o elegí una tarjeta.</p></section>`}
      </div>`;
  }

  /* ---------- Consejos ---------- */
  function resultadoCalc() {
    const contado = L.leerMonto(v.calc.contado), cuota = L.leerMonto(v.calc.cuota), n = v.calc.n, inf = Number(String(v.calc.inf).replace(',', '.'));
    if (!contado || !cuota || !Number.isInteger(n) || n < 1 || n > 120 || v.calc.inf === '' || !Number.isFinite(inf) || inf < 0) return 'Completá los cuatro datos para comparar.';
    const hoyVale = L.valorHoy(cuota, n, inf);
    const dif = Math.abs(contado - hoyVale);
    return `En cuotas pagás ${L.pesos(cuota * n)}, que en plata de hoy son unos <b>${L.pesos(hoyVale)}</b>. ` +
      (hoyVale < contado ? `<b>Convienen las cuotas</b> por ${L.pesos(dif)}, si podés pagarlas sin atrasarte.` : `<b>Conviene pagar al contado</b>: ahorrás ${L.pesos(dif)}.`);
  }

  function consejosVista() {
    const r = L.resumen(estado, mesHoy());
    const p = x => r.ingresos ? Math.round(x / r.ingresos * 100) : 0;
    const guia = [['Necesidades', p(r.porTipo.necesidad), 50, 'hasta'], ['Gustos', p(r.porTipo.gusto), 30, 'hasta'], ['Ahorro', p(r.ahorro), 20, 'meta']];
    const lista = L.consejos(estado, mesHoy());
    const c = v.calc;
    const color = (n, real) => n === 'Ahorro' ? (real >= 20 ? 'bajo' : real >= 10 ? 'medio' : 'alto')
      : (real <= (n === 'Gustos' ? 30 : 50) ? 'bajo' : real <= (n === 'Gustos' ? 40 : 60) ? 'medio' : 'alto');
    return `<header class="cab corta">
        <div class="cab-fila"><h1>Consejos</h1></div>
        <p class="cab-nota">Calculados con tus datos de ${L.enFrase(mesHoy())}</p>
      </header>
      <div class="cuerpo">
        <section class="tarjeta">
          <div class="titulo-fila"><h2>Tu reparto contra la guía 50/30/20</h2></div>
          ${guia.map(([n, real, g, palabra]) => `<div class="guia"><div class="cat-top"><span>${n} <b>${real}%</b></span><span class="sub">${palabra} ${g}%</span></div>
              <div class="pista"><i class="${color(n, real)}" style="width:${Math.min(real, 100)}%"></i><em style="left:${g}%"></em></div></div>`).join('')}
        </section>
        ${lista.map(consejoTarjeta).join('')}
        <section class="tarjeta" id="calc">
          <div class="titulo-fila"><h2>¿Contado o en cuotas?</h2></div>
          <div class="apilado">
            <div class="dos">
              <div class="campo"><label for="c1">Precio al contado</label><input id="c1" data-calc="contado" inputmode="numeric" value="${esc(c.contado)}"></div>
              <div class="campo"><label for="c2">Valor de cada cuota</label><input id="c2" data-calc="cuota" inputmode="numeric" value="${esc(c.cuota)}"></div>
              <div class="campo"><label for="c3">Cantidad de cuotas</label><input id="c3" data-calc="n" inputmode="numeric" value="${c.n || ''}"></div>
              <div class="campo"><label for="c4">Inflación por mes (%)</label><input id="c4" data-calc="inf" inputmode="decimal" value="${esc(c.inf)}"></div>
            </div>
          </div>
          <p class="resultado" id="res">${resultadoCalc()}</p>
        </section>
        <p class="sub" style="padding:0 4px">Son guías generales, no asesoramiento financiero profesional.</p>
      </div>`;
  }

  /* ---------- Formulario de gasto ---------- */
  const nuevoForm = () => ({ modo: 'gasto', tarjetaId: '', id: null, monto: '', cat: 'super', desc: '', fecha: hoy(), repite: false, enCuotas: false, n: 12, otra: false, esTotal: true, primera: L.sumarMeses(mesHoy(), 1) });

  function previa() {
    const m = L.leerMonto(f.monto);
    const n = Math.floor(Number(f.n));
    if (m && n === 1) return `<p><b>Un pago de ${L.pesos(m)}</b></p><p class="sub">Lo pagás en ${L.enFrase(f.primera)}.</p>`;
    if (!m || !n || n < 2) return '<p class="sub">Poné el monto y la cantidad de cuotas para ver el detalle.</p>';
    const c = { n, total: f.esTotal ? m : m * n, primera: f.primera };
    const a1 = Number(c.primera.slice(0, 4)), a2 = Number(L.ultimaCuota(c).slice(0, 4));
    let tiras = '';
    for (let a = a1; a <= a2; a++) tiras += `<p class="sub" style="margin-top:8px">${a}</p>${tira(c, a, false)}`;
    return `<p><b>${n} cuotas de ${L.pesos(L.valorCuota(c, 1))}</b></p>
      <p class="sub">De ${L.enFrase(c.primera)} a ${L.enFrase(L.ultimaCuota(c))}. Total ${L.pesos(c.total)}.</p>${tiras}${ejeMeses(0)}`;
  }

  function formulario() {
    const esGasto = f.modo === 'gasto';
    const primeras = [];
    for (let i = -36; i <= 6; i++) primeras.push(L.sumarMeses(mesHoy(), i));
    if (!primeras.includes(f.primera)) primeras.unshift(f.primera);
    const conTj = esGasto && !!f.tarjetaId;
    const conCuotas = conTj ? !(Number(f.n) === 1 && f.repite) : f.enCuotas;
    const llave = (accion, valor, titulo, detalle) => `<button class="interruptor" role="switch" aria-checked="${valor}" data-a="${accion}"><span><strong>${titulo}</strong><span class="sub">${detalle}</span></span><i class="llave"></i></button>`;
    const numeros = conTj ? [1, 3, 6, 9, 12, 18] : [3, 6, 9, 12, 18];
    const campoFecha = `<div class="campo"><label for="fecha">Fecha</label><input id="fecha" type="date" data-f="fecha" value="${f.fecha}"></div>`;
    return `<div class="hoja-in">
      <div class="hoja-cab"><h1>${f.id ? 'Editar' : esGasto ? 'Nuevo gasto' : 'Nuevo ingreso'}</h1><button class="icono-btn" data-a="cerrar" aria-label="Cerrar">${ico('cerrar', 22)}</button></div>
      ${f.id ? '' : `<div class="segmento"><button data-a="modo" data-v="gasto" aria-pressed="${esGasto}">Gasto</button><button data-a="modo" data-v="ingreso" aria-pressed="${!esGasto}">Ingreso extra</button></div>`}
      <div><label class="etiqueta" for="monto">${esGasto && conCuotas && Number(f.n) !== 1 ? (f.esTotal ? 'Precio total' : 'Valor de cada cuota') : 'Monto'}</label>
        <div class="monto-input"><span>$</span><input id="monto" data-f="monto" inputmode="numeric" placeholder="0" value="${esc(f.monto)}" autocomplete="off"></div></div>
      <div class="campo"><label for="desc">Descripción</label><input id="desc" data-f="desc" value="${esc(f.desc)}" placeholder="${esGasto ? 'Ej.: Lavarropas' : 'Ej.: Aguinaldo'}" maxlength="40"></div>
      ${esGasto ? `
      <div><span class="etiqueta">Categoría</span><div class="cats">${Object.entries(L.CATEGORIAS).filter(([, c]) => !c.interna).map(([k, c]) => `<button data-a="cat" data-v="${k}" aria-pressed="${f.cat === k}">${ico(k, 16)}${c.nombre}</button>`).join('')}</div></div>
      <div><span class="etiqueta">Pagado con</span><div class="cats">
        <button data-a="pago" data-v="" aria-pressed="${!f.tarjetaId}">Efectivo o débito</button>
        ${estado.tarjetas.map(t => `<button data-a="pago" data-v="${t.id}" aria-pressed="${f.tarjetaId === t.id}">${ico('tarjeta', 16)}${esc(t.nombre)}</button>`).join('')}
        <button data-a="nuevatj">${ico('mas', 16)}Nueva tarjeta</button></div></div>
      ${!conTj && !(f.id && f.enCuotas) ? `<section class="tarjeta apilado">
        ${f.id ? '' : llave('encuotas', f.enCuotas, 'Es en cuotas', 'Aparece cada mes hasta terminar de pagar')}
        ${f.enCuotas ? '' : llave('repite', f.repite, 'Se repite todos los meses', 'Alquiler, internet, gimnasio')}
      </section>` : ''}
      ${conTj || f.enCuotas ? `<section class="tarjeta apilado">
        <div><span class="etiqueta">Cantidad de cuotas${conTj ? ' (1 es un solo pago)' : ''}</span><div class="numeros ${conTj ? 'siete' : ''}">${numeros.map(n => `<button data-a="n" data-v="${n}" aria-pressed="${!f.otra && Number(f.n) === n}">${n}</button>`).join('')}<button data-a="otra" aria-pressed="${f.otra}">Otra</button></div></div>
        ${f.otra ? `<div class="campo"><label for="nn">¿Cuántas?</label><input id="nn" data-f="n" inputmode="numeric" value="${f.n}"></div>` : ''}
        ${conTj && Number(f.n) === 1 ? llave('repite', f.repite, 'Se repite todos los meses', 'Débito automático en la tarjeta') : ''}
        ${conCuotas ? `${Number(f.n) === 1 ? '' : `<div class="segmento"><button data-a="estotal" data-v="1" aria-pressed="${f.esTotal}">Cargo el total</button><button data-a="estotal" data-v="0" aria-pressed="${!f.esTotal}">Cargo la cuota</button></div>`}
        <div class="campo"><label for="primera">${Number(f.n) === 1 ? 'Mes en que lo pagás' : 'Mes de la primera cuota (puede ser pasado)'}</label><select id="primera" data-f="primera">${primeras.map(m => `<option value="${m}" ${m === f.primera ? 'selected' : ''}>${L.mayus(L.mesAnio(m))}</option>`).join('')}</select></div>
        <div class="vista-previa" id="previa">${previa()}</div>` : campoFecha}
      </section>` : campoFecha}
      ` : campoFecha}
      ${f.id ? `<button class="secundario peligro" data-a="borrar">${f.confirmar ? 'Tocá de nuevo para borrar' : 'Borrar'}</button>` : ''}
      ${f.id && f.repite && f.fecha.slice(0, 7) < v.mes ? `<button class="secundario" data-a="cortar">Dejar de repetir desde ${L.nombreMes(v.mes)}</button>` : ''}
    </div>
    <div class="pie"><div><button class="principal" data-a="guardar">${f.id ? 'Guardar cambios' : esGasto ? 'Guardar gasto' : 'Guardar ingreso'}</button></div></div>`;
  }

  function guardarForm() {
    const monto = L.leerMonto(f.monto);
    if (!monto) return avisar('Falta el monto');
    const tarjetaId = f.modo === 'gasto' && tarjetaPorId(f.tarjetaId) ? f.tarjetaId : '';
    const diferido = tarjetaId ? !(Number(f.n) === 1 && f.repite) : f.enCuotas;
    const lista = f.modo === 'ingreso' ? 'ingresos' : diferido ? 'cuotas' : 'gastos';
    const id = f.id || nuevoId();
    const desc = f.desc.trim() || (f.modo === 'ingreso' ? 'Ingreso extra' : L.CATEGORIAS[f.cat].nombre);
    let dato;
    if (lista === 'cuotas') {
      const n = Math.floor(Number(f.n));
      if (!n || n < (tarjetaId ? 1 : 2) || n > 120) return avisar(tarjetaId ? 'Poné entre 1 y 120 cuotas' : 'Poné entre 2 y 120 cuotas');
      dato = { id, desc, cat: f.cat, n, total: f.esTotal || n === 1 ? monto : monto * n, primera: f.primera };
    } else {
      if (!f.fecha) return avisar('Falta la fecha');
      dato = lista === 'ingresos' ? { id, desc, monto, fecha: f.fecha } : { id, desc, cat: f.cat, monto, fecha: f.fecha, repite: f.repite };
      if (lista === 'gastos' && f.repite && f.hasta) dato.hasta = f.hasta;
    }
    if (tarjetaId) dato.tarjetaId = tarjetaId;
    /* Si al editar cambió de tipo (p. ej. de efectivo a tarjeta), sale de la lista anterior. */
    ['gastos', 'cuotas', 'ingresos'].filter(k => k !== lista).forEach(k => { estado[k] = estado[k].filter(x => x.id !== id); });
    const i = estado[lista].findIndex(x => x.id === id);
    const antes = estado[lista][i];
    if (lista === 'gastos' && antes && antes.repite && dato.repite && antes.monto !== dato.monto && antes.fecha.slice(0, 7) < v.mes) {
      /* Un fijo que cambia de precio (p. ej. alquiler) conserva el valor viejo en los meses pasados. */
      antes.hasta = L.sumarMeses(v.mes, -1);
      estado.gastos.push(Object.assign({}, dato, { id: id + 'x' + L.indice(v.mes), fecha: v.mes + '-01' }));
    } else if (i >= 0) estado[lista][i] = dato; else estado[lista].push(dato);
    guardar(); cerrar(); avisar('Guardado');
  }

  /* ---------- Tarjetas ---------- */
  function formTarjeta() {
    return `<div class="hoja-in">
      <div class="hoja-cab"><h1>${tj.id ? 'Editar tarjeta' : 'Nueva tarjeta'}</h1><button class="icono-btn" data-a="cerrartj" aria-label="Cerrar">${ico('cerrar', 22)}</button></div>
      <div class="campo"><label for="tjnombre">Nombre de la tarjeta <span class="obligatorio">obligatorio</span></label><input id="tjnombre" data-tj="nombre" value="${esc(tj.nombre)}" placeholder="Ej.: Visa del banco" maxlength="30"></div>
      <div class="campo"><label for="tjcosto">Costo de mantenimiento por mes <span class="obligatorio">obligatorio</span></label><input id="tjcosto" data-tj="costo" inputmode="numeric" value="${esc(tj.costo)}" placeholder="$"></div>
      <p class="sub">Está en tu resumen. Si no te cobran nada, escribí 0. Si te lo cobran una vez al año, dividilo por 12.</p>
      ${tj.id ? `<p class="sub">Si cambia el precio, el nuevo cuenta desde este mes.</p>
        <button class="secundario peligro" data-a="borrartj">${tj.confirmar ? 'Tocá de nuevo: sus gastos quedan sin tarjeta' : 'Borrar tarjeta'}</button>` : ''}
    </div>
    <div class="pie"><div><button class="principal" data-a="guardartj">${tj.id ? 'Guardar cambios' : 'Guardar tarjeta'}</button></div></div>`;
  }

  function abrirTarjeta(id) {
    const t = id && tarjetaPorId(id);
    const costo = t ? t.costos[t.costos.length - 1].monto : null;
    tj = { id: t ? t.id : null, nombre: t ? t.nombre : '', costo: t ? (costo ? L.pesos(costo).slice(2) : '0') : '', volver: hojaTipo === 'form' };
    abrir('tarjeta');
  }

  function cerrarTarjeta() {
    const volver = tj.volver; tj = null;
    if (volver && f) abrir('form'); else cerrar();
  }

  function guardarTarjeta() {
    const nombre = tj.nombre.trim();
    if (!nombre) { $('#tjnombre').classList.add('falta-dato'); return avisar('Falta el nombre de la tarjeta'); }
    if (!/\d/.test(tj.costo)) { $('#tjcosto').classList.add('falta-dato'); return avisar('Falta el costo de mantenimiento'); }
    const monto = L.leerMonto(tj.costo);
    let t = tj.id && tarjetaPorId(tj.id);
    if (!t) {
      t = { id: nuevoId(), nombre, desde: mesHoy(), costos: [{ desde: mesHoy(), monto }] };
      estado.tarjetas.push(t);
      if (tj.volver && f) { f.tarjetaId = t.id; if (!f.enCuotas) f.n = 1; }
    } else {
      t.nombre = nombre;
      if (L.mantenimientoDe(t, mesHoy()) !== monto) t.costos = [...t.costos.filter(x => x.desde !== mesHoy()), { desde: mesHoy(), monto }];
    }
    guardar(); cerrarTarjeta(); avisar('Tarjeta guardada');
  }

  /* ---------- Sueldo y ajustes ---------- */
  function ajustesHTML(primeraVez) {
    const s = L.sueldoDe(estado, mesHoy());
    return `<div class="hoja-in">
      <div class="hoja-cab"><h1>${primeraVez ? 'Empecemos por tu sueldo' : 'Mi sueldo'}</h1>${primeraVez ? '' : `<button class="icono-btn" data-a="cerrar" aria-label="Cerrar">${ico('cerrar', 22)}</button>`}</div>
      <div><label class="etiqueta" for="sueldo">Sueldo neto por mes (lo que te depositan)</label><div class="monto-input"><span>$</span><input id="sueldo" inputmode="numeric" placeholder="0" value="${s ? L.pesos(s).slice(2) : ''}"></div>
        ${primeraVez ? '' : '<p class="sub" style="margin-top:6px">Si te aumentan, el valor nuevo cuenta desde este mes. Los meses anteriores no cambian.</p>'}</div>
      <div class="dos">
        <div class="campo"><label for="pct">Cuánto querés ahorrar (%)</label><input id="pct" inputmode="numeric" value="${estado.ahorroPct}"></div>
        <div class="campo"><label for="fondo">Ahorro que ya tenés</label><input id="fondo" inputmode="numeric" value="${estado.fondo ? L.pesos(estado.fondo).slice(2) : ''}" placeholder="0"></div>
      </div>
      <section class="tarjeta"><button class="interruptor" role="switch" aria-checked="${estado.aguinaldo}" data-a="aguinaldo"><span><strong>Cobro aguinaldo</strong><span class="sub">Te aviso en junio y diciembre</span></span><i class="llave"></i></button></section>
      ${primeraVez ? '' : `<section class="tarjeta apilado"><h2>Copia de seguridad</h2>
        <p class="sub">Tus datos quedan solo en este teléfono. Copiá este texto y guardalo para no perderlos.</p>
        <div class="campo"><textarea id="respaldo" rows="3" placeholder="Para recuperar, pegá acá tu copia"></textarea></div>
        <button class="secundario" data-a="exportar">Crear copia</button>
        <button class="secundario" data-a="importar">Recuperar desde el texto pegado</button></section>`}
    </div>
    <div class="pie"><div><button class="principal" data-a="guardarajustes">${primeraVez ? 'Empezar' : 'Guardar cambios'}</button></div></div>`;
  }

  let hojaTipo = null;
  function abrir(tipo) { hojaTipo = tipo; pintarHoja(); $('#hoja').hidden = false; $('#hoja').scrollTop = 0; document.body.style.overflow = 'hidden'; }
  function pintarHoja() { const h = $('#hoja'); const s = h.scrollTop; h.innerHTML = hojaTipo === 'form' ? formulario() : hojaTipo === 'tarjeta' ? formTarjeta() : ajustesHTML(hojaTipo === 'inicio'); h.scrollTop = s; }
  function cerrar() { hojaTipo = null; f = null; tj = null; $('#hoja').hidden = true; document.body.style.overflow = ''; pintar(); }

  function pintar() {
    $('#pantalla').innerHTML = { inicio, gastos, cuotas, consejos: consejosVista }[v.vista]();
    let ordenNav = ['inicio', 'gastos', 'cuotas', 'consejos'];
    try {
      const pref = JSON.parse(localStorage.getItem('rinde_extras_v2') || 'null');
      if (pref && Array.isArray(pref.orden)) ordenNav = pref.orden.filter(x => ordenNav.includes(x));
      if (!ordenNav.includes('inicio')) ordenNav.unshift('inicio');
      if (pref && pref.anclado) ordenNav = ['inicio', ...ordenNav.filter(x => x !== 'inicio')];
    } catch (_) {}
    const metaNav = { inicio: ['inicio', 'Inicio'], gastos: ['lista', 'Gastos'], cuotas: ['calendario', 'Cuotas'], consejos: ['idea', 'Consejos'] };
    const botonesNav = ordenNav.map(k => [k, ...metaNav[k]]);
    botonesNav.splice(Math.min(2, botonesNav.length), 0, null);
    $('#barra').style.gridTemplateColumns = 'repeat(6, 1fr)';
    $('#barra').innerHTML = botonesNav.map(b => b ? `<button data-a="ir" data-v="${b[0]}" ${v.vista === b[0] ? 'aria-current="page"' : ''}>${ico(b[1], 22)}${b[2]}</button>`
        : `<button data-a="nuevo" aria-label="Agregar gasto"><span class="mas">${ico('mas', 26)}</span></button>`).join('') + `<button id="rinde-extra-btn" data-a="rinde-extra" aria-label="Más herramientas">⋯<small>Más</small></button>`;
  }

  const acciones = {
    ir: x => { v.vista = x; window.scrollTo(0, 0); },
    mes: x => { v.mes = L.sumarMeses(v.mes, Number(x)); },
    filtro: x => { v.filtro = x; },
    anio: x => { v.anio = Number(x); },
    barra: x => { v.barra = x; },
    sub: x => { v.sub = x; },
    mestj: x => { v.mesTj = L.sumarMeses(v.mesTj, Number(x)); }
  };
  const enForm = {
    modo: x => { f.modo = x; }, cat: x => { f.cat = x; }, encuotas: () => { f.enCuotas = !f.enCuotas; f.repite = false; }, repite: () => { f.repite = !f.repite; },
    n: x => { f.n = Number(x); f.otra = false; if (f.tarjetaId) { f.enCuotas = f.n > 1; if (f.enCuotas) f.repite = false; } },
    pago: x => {
      f.tarjetaId = x;
      if (x && !f.enCuotas) f.n = 1;
      if (!x && Number(f.n) < 2) { f.n = 12; f.enCuotas = false; }
    }, otra: () => { f.otra = true; }, estotal: x => { f.esTotal = x === '1'; }
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a, x = b.dataset.v;
    if (acciones[a]) { acciones[a](x); pintar(); }
    else if (enForm[a]) { enForm[a](x); pintarHoja(); }
    else if (a === 'nuevo') { f = nuevoForm(); abrir('form'); }
    else if (a === 'rinde-extra') { if (typeof window.abrirHerramientasRinde === 'function') window.abrirHerramientasRinde(); }
    else if (a === 'nuevatj') abrirTarjeta();
    else if (a === 'editartj') abrirTarjeta(x);
    else if (a === 'cerrartj') cerrarTarjeta();
    else if (a === 'guardartj') guardarTarjeta();
    else if (a === 'borrartj') {
      if (!tj.confirmar) { tj.confirmar = true; return pintarHoja(); }
      estado.tarjetas = estado.tarjetas.filter(t => t.id !== tj.id);
      /* Los pagos únicos pasan a ser gastos comunes del mes en que se pagaban. */
      estado.cuotas.filter(y => y.tarjetaId === tj.id && y.n === 1).forEach(y => estado.gastos.push({ id: y.id, desc: y.desc, cat: y.cat, monto: y.total, fecha: y.primera + '-01', repite: false }));
      estado.cuotas = estado.cuotas.filter(y => !(y.tarjetaId === tj.id && y.n === 1));
      [...estado.cuotas, ...estado.gastos].forEach(y => { if (y.tarjetaId === tj.id) delete y.tarjetaId; });
      guardar(); cerrar(); avisar('Tarjeta borrada');
    }
    else if (a === 'gastotj') { f = Object.assign(nuevoForm(), { tarjetaId: x, n: 1 }); abrir('form'); }
    else if (a === 'editar') {
      const [tipo, id] = x.split(':');
      if (tipo === 'tarjeta') return abrirTarjeta(id);
      const d = estado[{ gasto: 'gastos', cuota: 'cuotas', ingreso: 'ingresos' }[tipo]].find(y => y.id === id);
      if (!d) return;
      f = Object.assign(nuevoForm(), d, { modo: tipo === 'ingreso' ? 'ingreso' : 'gasto', enCuotas: tipo === 'cuota' && d.n > 1, monto: L.pesos(tipo === 'cuota' ? d.total : d.monto).slice(2), esTotal: true });
      if (tipo === 'cuota') f.otra = ![1, 3, 6, 9, 12, 18].includes(d.n);
      if (tipo === 'gasto' && d.tarjetaId) f.n = 1;
      abrir('form');
    }
    else if (a === 'cerrar') cerrar();
    else if (a === 'guardar') guardarForm();
    else if (a === 'borrar') {
      if (!f.confirmar) { f.confirmar = true; return pintarHoja(); }
      ['gastos', 'cuotas', 'ingresos'].forEach(k => { estado[k] = estado[k].filter(y => y.id !== f.id); });
      guardar(); cerrar(); avisar('Borrado');
    }
    else if (a === 'cortar') { estado.gastos.find(y => y.id === f.id).hasta = L.sumarMeses(v.mes, -1); guardar(); cerrar(); avisar('Ya no se repite'); }
    else if (a === 'ajustes') abrir('ajustes');
    else if (a === 'aguinaldo') { estado.aguinaldo = !estado.aguinaldo; b.setAttribute('aria-checked', estado.aguinaldo); }
    else if (a === 'guardarajustes') {
      const s = L.leerMonto($('#sueldo').value);
      if (!s) return avisar('Poné tu sueldo para seguir');
      if (s !== L.sueldoDe(estado, mesHoy())) {
        estado.sueldos = estado.sueldos.filter(y => y.desde !== mesHoy());
        estado.sueldos.push({ desde: mesHoy(), monto: s });
      }
      estado.ahorroPct = Math.min(Math.max(Number($('#pct').value) || 0, 0), 90);
      estado.fondo = L.leerMonto($('#fondo').value);
      guardar(); cerrar();
    }
    else if (a === 'exportar') { const t = $('#respaldo'); t.value = JSON.stringify(estado); t.select(); try { document.execCommand('copy'); avisar('Copia creada y copiada'); } catch (err) { avisar('Copia creada'); } }
    else if (a === 'importar') {
      try {
            const d = JSON.parse($('#respaldo').value);
        const esMes = x => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
        const esFecha = x => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x);
        const montoValido = x => Number.isFinite(x) && x >= 0;
        const listaValida = (lista, fn) => Array.isArray(lista) && lista.every(fn);
        const registroBase = x => x && typeof x === 'object' && typeof x.id === 'string' && x.id.length > 0 && !x.id.includes(':') && typeof x.desc === 'string';
        const categoriaValida = x => typeof x === 'string' && Object.prototype.hasOwnProperty.call(L.CATEGORIAS, x) && !L.CATEGORIAS[x].interna;
        const valido = d && typeof d === 'object' &&
          listaValida(d.sueldos, x => x && esMes(x.desde) && montoValido(x.monto)) &&
          listaValida(d.gastos, x => registroBase(x) && esFecha(x.fecha) && montoValido(x.monto) && categoriaValida(x.cat) && (x.repite === undefined || typeof x.repite === 'boolean') && (!x.hasta || esMes(x.hasta))) &&
          listaValida(d.cuotas, x => registroBase(x) && esMes(x.primera) && montoValido(x.total) && Number.isInteger(x.n) && x.n >= 1 && x.n <= 120 && categoriaValida(x.cat)) &&
          listaValida(d.ingresos, x => registroBase(x) && esFecha(x.fecha) && montoValido(x.monto)) &&
          (d.tarjetas === undefined || listaValida(d.tarjetas, x => x && typeof x.id === 'string' && typeof x.nombre === 'string' && esMes(x.desde) && Array.isArray(x.costos) && x.costos.length > 0 && listaValida(x.costos, c => c && esMes(c.desde) && montoValido(c.monto))));
        if (!valido) throw new Error('formato');
        const ahorroPct = d.ahorroPct === undefined ? 10 : Number(d.ahorroPct);
        const fondo = d.fondo === undefined ? 0 : Number(d.fondo);
        if ((d.aguinaldo !== undefined && typeof d.aguinaldo !== 'boolean') || !Number.isFinite(ahorroPct) || ahorroPct < 0 || ahorroPct > 90 || !montoValido(fondo)) throw new Error('ajustes');
        estado = Object.assign(vacio(), d, { ahorroPct, fondo, tarjetas: d.tarjetas || [] });
        guardar(); cerrar(); avisar('Datos recuperados');
      } catch (err) { avisar('Ese texto no es una copia válida'); }
    }
  });

  const miles = el => {
    const limpio = el.value.replace(/[^\d,]/g, '');
    const [ent, dec] = limpio.split(',');
    el.value = ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec !== undefined ? ',' + dec.slice(0, 2) : '');
  };

  document.addEventListener('input', e => {
    const el = e.target;
    if (['monto', 'sueldo', 'fondo', 'c1', 'c2', 'tjcosto'].includes(el.id)) miles(el);
    if (el.dataset.tj && tj) { tj[el.dataset.tj] = el.value; el.classList.remove('falta-dato'); }
    if (el.dataset.f && f) {
      f[el.dataset.f] = el.value;
      const p = $('#previa');

      if (p) p.innerHTML = previa();
    }
    if (el.dataset.calc) {
      v.calc[el.dataset.calc] = el.dataset.calc === 'n' ? Math.max(0, Math.min(Math.floor(Number(el.value)) || 0, 120)) : el.value;
      $('#res').innerHTML = resultadoCalc();
    }
  });

  /* El botón "atrás" de Android llamará a esta función desde la APK. */
  window.atras = () => {
    if (hojaTipo === 'inicio') return false;
    if (hojaTipo === 'tarjeta') { cerrarTarjeta(); return true; }
    if (hojaTipo) { cerrar(); return true; }
    if (v.vista !== 'inicio') { v.vista = 'inicio'; pintar(); return true; }
    return false;
  };

  pintar();
  if (!estado.sueldos.length) abrir('inicio');
})();
