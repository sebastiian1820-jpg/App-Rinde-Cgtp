const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../app/src/main/assets/logica.js');

const vacio = () => ({
  sueldos: [], ahorroPct: 10, fondo: 0, aguinaldo: true,
  gastos: [], cuotas: [], ingresos: [], tarjetas: []
});

test('no aplica un sueldo futuro a meses anteriores', () => {
  const estado = { ...vacio(), sueldos: [{ desde: '2026-03', monto: 900000 }] };
  assert.equal(L.sueldoDe(estado, '2026-02'), 0);
  assert.equal(L.sueldoDe(estado, '2026-03'), 900000);
});

test('aplica el último sueldo vigente según el mes', () => {
  const estado = { ...vacio(), sueldos: [
    { desde: '2026-01', monto: 700000 },
    { desde: '2026-05', monto: 850000 }
  ] };
  assert.equal(L.sueldoDe(estado, '2026-04'), 700000);
  assert.equal(L.sueldoDe(estado, '2026-05'), 850000);
});

test('distribuye cuotas y absorbe el redondeo en la última', () => {
  const compra = { total: 100000, n: 3, primera: '2026-01' };
  assert.deepEqual([1, 2, 3].map(k => L.valorCuota(compra, k)), [33333, 33333, 33334]);
  assert.equal([1, 2, 3].reduce((s, k) => s + L.valorCuota(compra, k), 0), 100000);
});

test('no cuenta cuotas fuera de su período', () => {
  const compra = { total: 120000, n: 12, primera: '2026-01' };
  assert.equal(L.cuotaEnMes(compra, '2025-12'), null);
  assert.equal(L.cuotaEnMes(compra, '2027-01'), null);
});

test('respeta el fin de un gasto recurrente', () => {
  const estado = { ...vacio(), gastos: [{ id: 'g1', desc: 'Alquiler', cat: 'alquiler', monto: 200000, fecha: '2026-01-01', repite: true, hasta: '2026-03' }] };
  assert.equal(L.gastosDelMes(estado, '2026-03').length, 1);
  assert.equal(L.gastosDelMes(estado, '2026-04').length, 0);
});

test('el resumen no duplica las cuotas entre gastos y compromisos', () => {
  const estado = {
    ...vacio(), ahorroPct: 0,
    sueldos: [{ desde: '2026-01', monto: 500000 }],
    cuotas: [{ id: 'c1', desc: 'Notebook', cat: 'tecnologia', total: 120000, n: 3, primera: '2026-01' }]
  };
  const r = L.resumen(estado, '2026-01');
  assert.equal(r.gastos, 0);
  assert.equal(r.enCuotas, 40000);
  assert.equal(r.libre, 460000);
});

test('lee importes argentinos con separadores locales', () => {
  assert.equal(L.leerMonto('1.250.000,50'), 1250000.5);
  assert.equal(L.leerMonto('1250000'), 1250000);
});
