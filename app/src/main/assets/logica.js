/* Rinde: cálculos puros (sin pantalla). Los meses se manejan como 'AAAA-MM'. */
(function (root) {
  const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

  const CATEGORIAS = {
    alquiler:      { nombre: 'Alquiler',      tipo: 'necesidad' },
    super:         { nombre: 'Súper',         tipo: 'necesidad' },
    servicios:     { nombre: 'Servicios',     tipo: 'necesidad' },
    transporte:    { nombre: 'Transporte',    tipo: 'necesidad' },
    salud:         { nombre: 'Salud',         tipo: 'necesidad' },
    educacion:     { nombre: 'Educación',     tipo: 'necesidad' },
    hogar:         { nombre: 'Hogar',         tipo: 'necesidad' },
    salidas:       { nombre: 'Salidas',       tipo: 'gusto' },
    delivery:      { nombre: 'Delivery',      tipo: 'gusto' },
    ropa:          { nombre: 'Ropa',          tipo: 'gusto' },
    tecnologia:    { nombre: 'Tecnología',    tipo: 'gusto' },
    viajes:        { nombre: 'Viajes',        tipo: 'gusto' },
    suscripciones: { nombre: 'Suscripciones', tipo: 'gusto' },
    otros:         { nombre: 'Otros',         tipo: 'gusto' },
    tarjeta:       { nombre: 'Mantenimiento de tarjetas', tipo: 'necesidad', interna: true }
  };

  const indice = ym => { const [y, m] = ym.split('-').map(Number); return y * 12 + (m - 1); };
  const desdeIndice = i => Math.floor(i / 12) + '-' + String((i % 12) + 1).padStart(2, '0');
  const sumarMeses = (ym, n) => desdeIndice(indice(ym) + n);
  const nombreMes = ym => MESES[Number(ym.slice(5, 7)) - 1];
  const mesAnio = ym => nombreMes(ym) + ' ' + ym.slice(0, 4);
  const enFrase = ym => nombreMes(ym) + ' de ' + ym.slice(0, 4);
  const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);

  const pesos = n => (n < 0 ? '-' : '') + '$\u00a0' + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  /* "1.250.000,50" -> 1250000.5 */
  const leerMonto = txt => {
    const n = Number(String(txt).replace(/[^\d,]/g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  };

  /* Valor de la cuota número k (1..n). La última absorbe el redondeo. */
  function valorCuota(c, k) {
    const base = Math.floor(c.total / c.n);
    return k === c.n ? c.total - base * (c.n - 1) : base;
  }

  const ultimaCuota = c => sumarMeses(c.primera, c.n - 1);

  function cuotaEnMes(c, ym) {
    const k = indice(ym) - indice(c.primera) + 1;
    if (k < 1 || k > c.n) return null;
    return { compra: c, numero: k, monto: valorCuota(c, k) };
  }

  /* estado.cuotas guarda toda compra diferida. Con n = 1 es un pago único con tarjeta, no una "cuota". */
  const pagosDelMes = (estado, ym) => estado.cuotas.map(c => cuotaEnMes(c, ym)).filter(Boolean);
  const cuotasDelMes = (estado, ym) => pagosDelMes(estado, ym).filter(q => q.compra.n > 1);

  /* Mantenimiento mensual de una tarjeta; cambia sin alterar los meses anteriores. */
  function mantenimientoDe(t, ym) {
    if (indice(ym) < indice(t.desde)) return 0;
    let monto = 0;
    for (const x of [...t.costos].sort((a, b) => indice(a.desde) - indice(b.desde))) if (indice(x.desde) <= indice(ym)) monto = x.monto;
    return monto;
  }
  const cargosDelMes = (estado, ym) => (estado.tarjetas || []).map(t => ({ tarjeta: t, monto: mantenimientoDe(t, ym) })).filter(x => x.monto > 0);

  function resumenTarjeta(estado, t, ym) {
    const compras = pagosDelMes(estado, ym).filter(q => q.compra.tarjetaId === t.id);
    const fijos = gastosDelMes(estado, ym).filter(g => g.tarjetaId === t.id);
    const mantenimiento = mantenimientoDe(t, ym);
    const total = compras.reduce((s, q) => s + q.monto, 0) + fijos.reduce((s, g) => s + g.monto, 0) + mantenimiento;
    return { compras, fijos, mantenimiento, total };
  }
  const totalCuotas = (estado, ym) => cuotasDelMes(estado, ym).reduce((s, q) => s + q.monto, 0);

  /* Lo que falta pagar desde el mes dado (inclusive). */
  function pendiente(c, ym) {
    let s = 0;
    for (let k = 1; k <= c.n; k++) if (indice(sumarMeses(c.primera, k - 1)) >= indice(ym)) s += valorCuota(c, k);
    return s;
  }

  function sueldoDe(estado, ym) {
    const lista = [...(estado.sueldos || [])].sort((a, b) => indice(a.desde) - indice(b.desde));
    if (!lista.length) return 0;
    /* No proyectar hacia atrás un sueldo cuyo primer mes todavía no había llegado. */
    let monto = 0;
    for (const s of lista) {
      if (indice(s.desde) > indice(ym)) break;
      monto = s.monto;
    }
    return monto;
  }

  function gastosDelMes(estado, ym) {
    return estado.gastos.filter(g => {
      const inicio = g.fecha.slice(0, 7);
      if (!g.repite) return inicio === ym;
      return indice(ym) >= indice(inicio) && (!g.hasta || indice(ym) <= indice(g.hasta));
    });
  }

  function resumen(estado, ym) {
    const sueldo = sueldoDe(estado, ym);
    const extras = estado.ingresos.filter(i => i.fecha.slice(0, 7) === ym).reduce((s, i) => s + i.monto, 0);
    const ingresos = sueldo + extras;
    const lista = gastosDelMes(estado, ym);
    const cuotas = cuotasDelMes(estado, ym);
    const unicos = pagosDelMes(estado, ym).filter(q => q.compra.n === 1);
    const cargos = cargosDelMes(estado, ym);
    const sumar = l => l.reduce((s, x) => s + x.monto, 0);
    const gastos = sumar(lista) + sumar(unicos) + sumar(cargos);
    const enCuotas = cuotas.reduce((s, q) => s + q.monto, 0);
    const ahorro = Math.round(ingresos * estado.ahorroPct / 100);
    const porCategoria = {};
    const porTipo = { necesidad: 0, gusto: 0 };
    const anotar = (cat, monto) => {
      const c = CATEGORIAS[cat] ? cat : 'otros';
      porCategoria[c] = (porCategoria[c] || 0) + monto;
      porTipo[CATEGORIAS[c].tipo] += monto;
    };
    lista.forEach(g => anotar(g.cat, g.monto));
    [...cuotas, ...unicos].forEach(q => anotar(q.compra.cat, q.monto));
    cargos.forEach(x => anotar('tarjeta', x.monto));
    return { sueldo, extras, ingresos, gastos, enCuotas, ahorro, libre: ingresos - gastos - enCuotas - ahorro, porCategoria, porTipo, lista, cuotas, unicos, cargos };
  }

  /* ¿Cuánto valen hoy n cuotas iguales, con una inflación mensual dada? (1.ª cuota en un mes) */
  function valorHoy(cuota, n, inflacionPct) {
    const i = inflacionPct / 100;
    let s = 0;
    for (let k = 1; k <= n; k++) s += cuota / Math.pow(1 + i, k);
    return s;
  }

  /* Consejos calculados con los datos cargados. nivel: urgente | atencion | idea | bien */
  function consejos(estado, ym) {
    const r = resumen(estado, ym);
    const out = [];
    if (!r.ingresos) return out;
    const pct = x => Math.round(x / r.ingresos * 100);

    if (r.libre < 0) {
      out.push({ nivel: 'urgente', titulo: 'Este mes no te alcanza',
        texto: `Entre gastos, cuotas y ahorro te pasás ${pesos(-r.libre)}. Frená los gustos y no sumes cuotas nuevas hasta cerrar el mes.` });
    }

    const pc = pct(r.enCuotas);
    if (pc > 30) {
      out.push({ nivel: 'urgente', titulo: `Las cuotas se llevan el ${pc}% de lo que ganás`,
        texto: 'Como guía, conviene no pasar del 30%. Evitá compras nuevas en cuotas hasta que termine alguna.' });
    } else if (pc > 20) {
      out.push({ nivel: 'atencion', titulo: `Ojo con las cuotas: ya son el ${pc}%`,
        texto: `Para no pasar del 30% te queda lugar para ${pesos(r.ingresos * 0.3 - r.enCuotas)} más por mes.` });
    }

    /* Próxima vez que baja la carga porque termina una compra */
    for (let i = 0; i < 24; i++) {
      const mes = sumarMeses(ym, i);
      const terminan = estado.cuotas.filter(c => c.n > 1 && ultimaCuota(c) === mes);
      if (terminan.length) {
        const libera = terminan.reduce((s, c) => s + valorCuota(c, c.n), 0);
        const nombres = terminan.map(c => c.desc).join(' y ');
        out.push({ nivel: 'idea', titulo: `Desde ${enFrase(sumarMeses(mes, 1))} se liberan ${pesos(libera)} por mes`,
          texto: `Terminás de pagar: ${nombres}. Si pasás esa plata directo al ahorro, no vas a sentir la diferencia.` });
        break;
      }
    }

    const mesNum = Number(ym.slice(5, 7));
    if (estado.aguinaldo && (mesNum === 6 || mesNum === 12)) {
      out.push({ nivel: 'idea', titulo: 'Mes de aguinaldo: repartilo antes de cobrarlo',
        texto: 'Una opción: 50% a deudas o fondo de emergencia, 30% a gastos que ya sabés que vienen y 20% para disfrutar. Cargalo como ingreso cuando lo cobres.' });
    }

    /* Las cuotas ya comprometidas no se pueden recortar: solo se miran los gastos sueltos y fijos. */
    const sueltos = {};
    [...r.lista, ...r.unicos.map(q => ({ cat: q.compra.cat, monto: q.monto }))]
      .forEach(g => { if (CATEGORIAS[g.cat] && CATEGORIAS[g.cat].tipo === 'gusto') sueltos[g.cat] = (sueltos[g.cat] || 0) + g.monto; });
    const gustos = Object.entries(sueltos).sort((a, b) => b[1] - a[1]);
    if (gustos.length) {
      const [cat, monto] = gustos[0];
      out.push({ nivel: pct(r.porTipo.gusto) > 30 ? 'atencion' : 'idea',
        titulo: `Tu gusto más caro: ${CATEGORIAS[cat].nombre.toLowerCase()}`,
        texto: `Llevás ${pesos(monto)} este mes. Recortando un 20% juntás ${pesos(monto * 0.2 * 12)} en un año.` });
    }

    if (pct(r.porTipo.necesidad) > 50) {
      out.push({ nivel: 'atencion', titulo: `Los gastos básicos son el ${pct(r.porTipo.necesidad)}%`,
        texto: 'La guía 50/30/20 propone hasta 50%. Revisá primero servicios, planes de celular e internet y seguros.' });
    }

    if (estado.ahorroPct < 10) {
      out.push({ nivel: 'atencion', titulo: 'Separá el ahorro el día que cobrás',
        texto: `Empezá con un 10% (${pesos(r.ingresos * 0.1)}). Lo que se aparta primero no se gasta sin querer.` });
    }

    const basicos = r.porTipo.necesidad;
    if (basicos > 0) {
      const meta = basicos * 3;
      const meses = estado.fondo / basicos;
      if (estado.fondo < meta) {
        const falta = meta - estado.fondo;
        const plazo = r.ahorro > 0 ? ` Apartando ${pesos(r.ahorro)} por mes llegás en ${Math.ceil(falta / r.ahorro)} meses.` : '';
        out.push({ nivel: 'idea', titulo: `Tu fondo de emergencia cubre ${meses.toFixed(1).replace('.', ',')} meses`,
          texto: `Para cubrir 3 meses de gastos básicos te faltan ${pesos(falta)}.${plazo}` });
      } else {
        out.push({ nivel: 'bien', titulo: 'Tu fondo de emergencia ya cubre 3 meses',
          texto: 'Lo que ahorres de acá en más puede ir a una meta concreta o a una inversión que compare bien contra la inflación.' });
      }
    }

    if (pc <= 20 && r.libre >= 0) {
      out.push({ nivel: 'bien', titulo: `Cuotas bajo control: ${pc}% de lo que ganás`,
        texto: 'Antes de sumar una nueva, probala en la calculadora de contado o cuotas.' });
    }

    const mant = r.cargos.reduce((s, x) => s + x.monto, 0);
    if (mant > 0) {
      out.push({ nivel: 'atencion', titulo: `Mantener tus tarjetas cuesta ${pesos(mant * 12)} al año`,
        texto: 'Consultá en tu banco si lo bonifican o si hay un plan más barato. Y pagá siempre el total del resumen para no sumar intereses.' });
    }

    /* De lo positivo (verde) a lo negativo (rojo) */
    const orden = { bien: 0, idea: 1, atencion: 2, urgente: 3 };
    return out.sort((a, b) => orden[a.nivel] - orden[b.nivel]);
  }

  /* En Inicio se muestra primero lo que no puede esperar. */
  const destacado = lista => lista.find(c => c.nivel === 'urgente') || lista.find(c => c.nivel === 'atencion') || lista[0];

  const api = { MESES, CATEGORIAS, indice, desdeIndice, sumarMeses, nombreMes, mesAnio, enFrase, mayus, pesos, leerMonto,
    valorCuota, ultimaCuota, cuotaEnMes, pagosDelMes, cuotasDelMes, mantenimientoDe, cargosDelMes, resumenTarjeta, destacado, totalCuotas, pendiente, sueldoDe, gastosDelMes, resumen, valorHoy, consejos };
  if (typeof module !== 'undefined') module.exports = api; else root.L = api;
})(this);
