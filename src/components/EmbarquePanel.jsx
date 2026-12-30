import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ErrorBar, Legend,
} from 'recharts';
import { useAcopio } from '../store/AcopioContext';
import { fmt } from '../utils/format';
import { lerpColor, shade } from '../utils/color';
import { MESES } from '../constants';
import { EMBARQUE_DATA, SHIFT_DETAIL } from '../data/embarqueData';
import KpiIcon from './KpiIcon';
import FeederIcon from './FeederIcon';
import { useState, useEffect } from 'react';

function monthLabelOf(month) {
  const [y, m] = month.split('-').map(Number);
  return `${MESES[m - 1]} ${y}`;
}

const CANCHA_COLOR = { pm: '#1a73e8', cnn: '#ef9b3a' };

const MONTH_LABEL = { '01': 'ENE', '02': 'FEB', '03': 'MAR', '04': 'ABR', '05': 'MAY', '06': 'JUN', '07': 'JUL', '08': 'AGO', '09': 'SEP', '10': 'OCT', '11': 'NOV', '12': 'DIC' };

function profileChartData(profile, monthPctByFeeder) {
  return profile.map((p) => ({
    feeder: `F${p.feeder}`,
    avgPct: p.avgPct,
    range: [Math.max(0, p.avgPct - p.sdPct), p.avgPct + p.sdPct],
    totalTon: p.totalTon,
    monthPct: monthPctByFeeder ? (monthPctByFeeder[p.feeder] ?? 0) : null,
  }));
}

// Same feeder glyph already used in the Acopio/Secado pile view — reused
// here (not a new drawing) so the two tabs read as one visual language.
function FeederAxisTick({ x, y, payload, color }) {
  return (
    <g>
      <text x={x} y={y + 12} textAnchor="middle" fontSize={11} fontFamily="JetBrains Mono, monospace" fill="#54637a">
        {payload.value}
      </text>
      <FeederIcon x={x} y={y + 20} size={20} color={color} running />
    </g>
  );
}

// Grouped (paired) 2D bars, never 3D: perspective on a 3D bar makes the back
// bar read shorter than it is, which is exactly the "can't tell them apart"
// problem this chart exists to solve. Two bars per feeder, same baseline,
// same axis — año (solid) vs mes activo (tinted), directly comparable.
function ProfileChart({ title, profile, monthPctByFeeder, monthLabel, hasMonthData, baseColor }) {
  const data = profileChartData(profile, hasMonthData ? monthPctByFeeder : null);
  const lightTone = shade(baseColor, 0.62);
  return (
    <div>
      <div className="scada-label" style={{ marginBottom: 8 }}>{title}</div>
      <div style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 14, bottom: 0, left: 0 }} barGap={3} barCategoryGap="16%">
            <CartesianGrid stroke="#e2e7ef" strokeDasharray="2 4" vertical={false} />
            <XAxis
              dataKey="feeder" height={46} interval={0}
              tick={(props) => <FeederAxisTick {...props} color={baseColor} />}
              axisLine={{ stroke: '#e2e7ef' }} tickLine={false}
            />
            <YAxis
              domain={[0, 'auto']} tickFormatter={(v) => `${v}%`}
              tick={{ fill: '#54637a', fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace' }} axisLine={{ stroke: '#e2e7ef' }} tickLine={false} width={38}
            />
            <Tooltip
              contentStyle={{ background: '#f6f8fb', border: '1px solid #e2e7ef', borderRadius: 4, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              labelStyle={{ color: '#54637a' }}
              formatter={(v, name, props) => {
                const d = props.payload;
                if (name === 'avgPct') {
                  return [`${v}% promedio (±${(d.range[1] - v).toFixed(1)}pp) · ${fmt(Math.round(d.totalTon))} t`, 'Año completo 2026'];
                }
                if (name === 'monthPct') {
                  return [`${v.toFixed(1)}%`, monthLabel];
                }
                return null;
              }}
            />
            {hasMonthData && (
              <Legend
                verticalAlign="top" align="right" height={22} iconType="square" iconSize={9}
                formatter={(value) => <span style={{ fontSize: 10, color: '#54637a', fontFamily: 'JetBrains Mono, monospace' }}>{value}</span>}
              />
            )}
            <Bar dataKey="avgPct" name="Año completo 2026" fill={baseColor} radius={[3, 3, 0, 0]} maxBarSize={38}>
              <ErrorBar dataKey="range" width={6} strokeWidth={1.75} stroke="#54637a" />
            </Bar>
            {hasMonthData && <Bar dataKey="monthPct" name={monthLabel} fill={lightTone} radius={[3, 3, 0, 0]} maxBarSize={38} />}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function MonthlyHeatmap({ title, monthly, cancha, feederCount, baseColor, activeMonth }) {
  const rows = Array.from({ length: feederCount }, (_, i) => i + 1).map((f) => {
    const cells = monthly.map((m) => {
      const vals = m[cancha];
      const total = Object.values(vals).reduce((a, b) => a + b, 0) || 1;
      return (vals[f] || 0) / total * 100;
    });
    return { feeder: f, cells };
  });
  const max = Math.max(...rows.flatMap((r) => r.cells));
  const activeIdx = monthly.findIndex((m) => m.month === activeMonth);
  return (
    <div>
      <div className="scada-label" style={{ marginBottom: 8 }}>{title}</div>
      <table className="font-mono-scada" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 10.5 }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', padding: '3px 6px', color: '#54637a' }}></th>
            {monthly.map((m, i) => (
              <th key={m.month} style={{
                padding: '3px 4px', color: i === activeIdx ? '#182a44' : '#54637a', fontWeight: i === activeIdx ? 800 : 600,
                borderBottom: i === activeIdx ? '2px solid #182a44' : 'none',
              }}>
                {MONTH_LABEL[m.month.slice(5)]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.feeder}>
              <td style={{ padding: '3px 6px', color: '#1a73e8', fontWeight: 700 }}>F{r.feeder}</td>
              {r.cells.map((v, i) => {
                const t = max ? v / max : 0;
                const bg = lerpColor('#ffffff', baseColor, t);
                const fg = t > 0.55 ? '#ffffff' : '#182a44';
                const isActive = i === activeIdx;
                return (
                  <td
                    key={i} title={`${v.toFixed(1)}%`}
                    style={{
                      padding: '4px 2px', textAlign: 'center', background: bg, color: fg, borderRadius: 2,
                      boxShadow: isActive ? 'inset 0 0 0 1.5px #182a44' : 'none',
                    }}
                  >
                    {v.toFixed(0)}%
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Schematic dock + shiploader + bulk carrier, drawn to sit on the Hero's
// dark gradient without its own background — context for "origen del
// embarque", scaled like a real ore carrier (boxy hull, flat deck, raked bow
// only — a symmetric taper at both ends is what reads as a submarine).
// Falling dots echo the PM/CNN colors from the split bar below.
function ShipCraneArt() {
  return (
    <svg viewBox="0 0 280 108" style={{ width: 300, height: 'auto', display: 'block', flex: 'none', overflow: 'visible' }}>
      {/* dock */}
      <rect x="0" y="60" width="72" height="9" rx="1" fill="#9db2d6" opacity="0.35" stroke="#6f87ad" strokeWidth={1.4} />
      <g stroke="#6f87ad" strokeWidth={2.2} strokeLinecap="round">
        <line x1="12" y1="69" x2="12" y2="98" />
        <line x1="36" y1="69" x2="36" y2="98" />
        <line x1="60" y1="69" x2="60" y2="98" />
      </g>
      <g stroke="#6f87ad" strokeWidth={1} opacity="0.55">
        <line x1="12" y1="82" x2="36" y2="88" />
        <line x1="36" y1="88" x2="60" y2="82" />
      </g>
      <circle cx="20" cy="58" r="3.2" fill="none" stroke="#9db2d6" strokeWidth={1.6} />
      <line x1="20" y1="61" x2="20" y2="69" stroke="#9db2d6" strokeWidth={1.6} />

      {/* shiploader mast + boom + chute */}
      <rect x="44" y="14" width="6" height="47" fill="#1c3156" stroke="#9db2d6" strokeWidth={1.4} />
      <rect x="35" y="14" width="8" height="11" fill="#1c3156" stroke="#9db2d6" strokeWidth={1.2} />
      <path d="M50 18 L222 46 L222 51 L50 24 Z" fill="#9db2d6" opacity="0.9" />
      <line x1="221" y1="48" x2="221" y2="64" stroke="#9db2d6" strokeWidth={1.8} strokeLinecap="round" />
      <circle cx="222" cy="67" r="1.9" fill="#3f8ef5" />
      <circle cx="226" cy="72" r="1.6" fill="#f7bb6c" />
      <circle cx="217" cy="71" r="1.4" fill="#3f8ef5" opacity="0.75" />

      {/* bulk carrier: flat deck + raked bow only (no stern taper, so it reads as a ship, not a sub) */}
      <path d="M80 40 L230 40 L258 60 L258 86 L80 86 Z" fill="#c9d6ea" stroke="#6f87ad" strokeWidth={1.8} strokeLinejoin="round" />
      <rect x="80" y="76" width="178" height="10" fill="#6f87ad" opacity="0.3" />
      <line x1="76" y1="86" x2="264" y2="86" stroke="#3f77e8" strokeWidth={1} opacity="0.5" />
      {[252, 257, 262].map((x, i) => (
        <line key={x} x1={x} y1={70 + i * 4} x2={x + 5} y2={70 + i * 4} stroke="#6f87ad" strokeWidth={1} opacity="0.6" />
      ))}

      {/* bridge + funnel at stern */}
      <rect x="84" y="14" width="32" height="26" rx="1" fill="#1c3156" stroke="#6f87ad" strokeWidth={1.6} />
      {[90, 99, 108].map((x) => <rect key={x} x={x} y="21" width="5" height="6" rx="0.6" fill="#9db2d6" opacity="0.85" />)}
      <rect x="104" y="5" width="9" height="10" fill="#1c3156" stroke="#6f87ad" strokeWidth={1.4} />
      <line x1="99" y1="14" x2="99" y2="5" stroke="#9db2d6" strokeWidth={1.2} />

      {/* hatch covers along the main deck */}
      {[123, 146, 169, 192, 212].map((x) => (
        <rect key={x} x={x} y="32" width="16" height="9" rx="1" fill="#0a1322" opacity="0.5" stroke="#6f87ad" strokeWidth={0.8} />
      ))}
    </svg>
  );
}

function Hero({ grandTotal, generatedFrom, vessels }) {
  const total = grandTotal.pm + grandTotal.cnn;
  const pmPct = total ? (grandTotal.pm / total) * 100 : 0;
  const cnnPct = 100 - pmPct;
  const dates = vessels.flatMap((v) => [v.dateFrom, v.dateTo]).sort();
  const span = dates.length ? `${dates[0]} → ${dates[dates.length - 1]}` : '—';

  return (
    <div
      className="font-mono-scada"
      style={{
        position: 'relative', overflow: 'hidden', borderRadius: 6,
        background: 'linear-gradient(135deg, #0a1322 0%, #15253e 48%, #1c3156 100%)',
        padding: '22px 26px 20px',
      }}
    >
      <div
        style={{
          position: 'absolute', right: -60, top: -60, width: 260, height: 260, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(63,119,232,0.22), transparent 70%)', pointerEvents: 'none',
        }}
      />
      <div className="scada-label" style={{ color: '#8ea4c7', marginBottom: 14, position: 'relative' }}>
        ORIGEN DEL EMBARQUE — PELLET FEED — AÑO 2026
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 34, flexWrap: 'wrap', position: 'relative' }}>
        <div style={{ flex: 'none' }}>
          <div style={{ fontSize: 36, fontWeight: 700, lineHeight: 1, color: '#f3f6fb', textShadow: '0 0 24px rgba(63,119,232,0.4)' }}>
            {fmt(Math.round(total))}<span style={{ fontSize: 16, color: '#8ea4c7', fontWeight: 600, marginLeft: 6 }}>t</span>
          </div>
          <div style={{ fontSize: 10.5, color: '#7d93b8', marginTop: 8 }}>
            {generatedFrom.validVessels} naves reconciliadas · {span}
          </div>
        </div>

        <div style={{ flex: '1 1 320px', minWidth: 280, paddingBottom: 2 }}>
          <div style={{ display: 'flex', height: 16, borderRadius: 8, overflow: 'hidden', boxShadow: '0 0 0 1px rgba(255,255,255,0.1)' }}>
            <div style={{ width: `${pmPct}%`, background: 'linear-gradient(90deg, #175bc4, #3f8ef5)' }} />
            <div style={{ width: `${cnnPct}%`, background: 'linear-gradient(90deg, #ef9b3a, #f7bb6c)' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 9, fontSize: 11.5 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: '#3f8ef5', display: 'inline-block' }} />
              <span style={{ color: '#c9d6ea' }}>Magnetita</span>
              <span style={{ color: '#f3f6fb', fontWeight: 700 }}>{pmPct.toFixed(1)}%</span>
              <span style={{ color: '#7d93b8' }}>· {fmt(Math.round(grandTotal.pm))} t</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: '#7d93b8' }}>{fmt(Math.round(grandTotal.cnn))} t ·</span>
              <span style={{ color: '#f3f6fb', fontWeight: 700 }}>{cnnPct.toFixed(1)}%</span>
              <span style={{ color: '#c9d6ea' }}>Pellet Feed</span>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: '#f7bb6c', display: 'inline-block' }} />
            </div>
          </div>
        </div>

        <div style={{ marginLeft: -64, position: 'relative' }}>
          <ShipCraneArt />
        </div>
      </div>
    </div>
  );
}

const SHIFT_HOURS = 12;

function rateColor(t) {
  // t in [0,1] relative to the max rate seen in this vessel's table
  return lerpColor('#f6f8fb', '#1a73e8', t * 0.85);
}

function ShiftRateTable({ vesselKey, vesselName }) {
  const shifts = SHIFT_DETAIL[vesselKey];
  if (!shifts || !shifts.length) {
    return <div style={{ fontSize: 11, color: '#54637a', padding: '12px 0' }}>Sin detalle de turno disponible para esta nave.</div>;
  }

  const pmFeeders = [1, 2, 3, 4, 5];
  const cnnFeeders = [1, 2, 3, 4, 5, 6];
  const rateRows = shifts.map((s) => ({
    date: s.date, shift: s.shift,
    pmRate: Object.fromEntries(pmFeeders.map((f) => [f, (s.pm[f] || 0) / SHIFT_HOURS])),
    cnnRate: Object.fromEntries(cnnFeeders.map((f) => [f, (s.cnn[f] || 0) / SHIFT_HOURS])),
    pmOficial: s.pm, cnnOficial: s.cnn,
    pmCrudo: s.pmRaw || {}, cnnCrudo: s.cnnRaw || {},
    noDetailPm: s.noDetailPm, noDetailCnn: s.noDetailCnn,
  }));

  const allRates = rateRows.flatMap((r) => [...Object.values(r.pmRate), ...Object.values(r.cnnRate)]);
  const maxRate = Math.max(...allRates, 1);

  // Promedio por feeder (solo turnos con detalle real, para no promediar con el reparto parejo artificial)
  const avg = (feeders, key, noDetailKey) => Object.fromEntries(feeders.map((f) => {
    const vals = rateRows.filter((r) => !r[noDetailKey]).map((r) => r[key][f]).filter((v) => v > 0);
    return [f, vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0];
  }));
  const pmAvg = avg(pmFeeders, 'pmRate', 'noDetailPm');
  const cnnAvg = avg(cnnFeeders, 'cnnRate', 'noDetailCnn');

  const nonZeroRates = allRates.filter((v) => v > 0.5);
  const overallAvgRate = nonZeroRates.length ? nonZeroRates.reduce((a, b) => a + b, 0) / nonZeroRates.length : 0;
  const baldadasPerHour = overallAvgRate / 11.2;
  const cycleSeconds = baldadasPerHour > 0 ? 3600 / baldadasPerHour : 0;

  const cell = (v, noDetail, crudoTon, oficialTon) => {
    const t = maxRate ? Math.min(v / maxRate, 1) : 0;
    let title;
    if (noDetail) {
      title = 'Turno sin detalle por feeder en la planilla de la nave — reparto parejo estimado del tonelaje oficial';
    } else {
      const diffPct = crudoTon > 0 ? ((oficialTon - crudoTon) / crudoTon) * 100 : 0;
      title = `crudo (baldadas × 11.2): ${crudoTon.toFixed(1)} t\noficial (turno reconciliado): ${oficialTon.toFixed(1)} t  (${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(0)}%)\nt/h mostrado: ${v.toFixed(1)}`;
    }
    return (
      <td
        key={Math.random()}
        title={title}
        style={{
          padding: '3px 5px', textAlign: 'center',
          background: noDetail ? '#f6f8fb' : rateColor(t),
          color: noDetail ? '#9aa7b8' : (t > 0.55 ? '#ffffff' : '#182a44'),
          fontStyle: noDetail ? 'italic' : 'normal',
          borderRadius: 2,
        }}
      >
        {v > 0 ? v.toFixed(0) : '—'}
      </td>
    );
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 10, fontSize: 10.5, color: '#54637a' }}>
        <span><strong style={{ color: '#182a44' }}>{vesselName}</strong></span>
        <span>Ritmo promedio global: <strong style={{ color: '#1a73e8' }}>{fmt(Math.round(overallAvgRate))} t/h</strong></span>
        <span>≈ <strong style={{ color: '#1a73e8' }}>{baldadasPerHour.toFixed(1)}</strong> baldadas/h</span>
        <span>≈ <strong style={{ color: '#1a73e8' }}>{cycleSeconds.toFixed(0)}</strong> s/baldada (rendimiento implícito del cargador)</span>
      </div>
      <div className="matrix-scroll scada-scroll" style={{ overflowX: 'auto' }}>
        <table className="font-mono-scada" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 10.3 }}>
          <thead>
            <tr style={{ color: '#54637a' }}>
              <th style={{ textAlign: 'left', padding: '3px 6px', borderBottom: '1px solid #e2e7ef' }}>Fecha</th>
              <th style={{ textAlign: 'left', padding: '3px 6px', borderBottom: '1px solid #e2e7ef' }}>Turno</th>
              {pmFeeders.map((f) => <th key={f} style={{ padding: '3px 4px', borderBottom: '1px solid #e2e7ef' }}>PM-F{f}</th>)}
              {cnnFeeders.map((f) => <th key={f} style={{ padding: '3px 4px', borderBottom: '1px solid #e2e7ef' }}>CNN-F{f}</th>)}
            </tr>
          </thead>
          <tbody>
            {rateRows.map((r, i) => (
              <tr key={i}>
                <td style={{ padding: '3px 6px', borderBottom: '1px solid #f0f2f6', color: '#54637a' }}>{r.date}</td>
                <td style={{ padding: '3px 6px', borderBottom: '1px solid #f0f2f6', color: '#54637a' }}>{r.shift}</td>
                {pmFeeders.map((f) => cell(r.pmRate[f], r.noDetailPm, r.pmCrudo[f] || 0, r.pmOficial[f] || 0))}
                {cnnFeeders.map((f) => cell(r.cnnRate[f], r.noDetailCnn, r.cnnCrudo[f] || 0, r.cnnOficial[f] || 0))}
              </tr>
            ))}
            <tr>
              <td colSpan={2} style={{ padding: '4px 6px', fontWeight: 700, color: '#1a73e8' }}>PROMEDIO (t/h)</td>
              {pmFeeders.map((f) => <td key={f} style={{ padding: '4px 4px', textAlign: 'center', fontWeight: 700, color: '#1a73e8' }}>{pmAvg[f] ? pmAvg[f].toFixed(0) : '—'}</td>)}
              {cnnFeeders.map((f) => <td key={f} style={{ padding: '4px 4px', textAlign: 'center', fontWeight: 700, color: '#1a73e8' }}>{cnnAvg[f] ? cnnAvg[f].toFixed(0) : '—'}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 9, color: '#54637a', marginTop: 6 }}>
        t/h = toneladas reconciliadas del turno ÷ 12 horas (no es una medición minuto a minuto, es el ritmo promedio del turno). Celdas en gris cursiva: el turno no tenía detalle por feeder en la planilla de la nave, se estimó repartiendo el tonelaje oficial en partes iguales entre los feeders activos — no se promedia con el resto.
      </div>
    </div>
  );
}

export default function EmbarquePanel() {
  const { month } = useAcopio();
  const { pmProfile, cnnProfile, monthly, vessels, grandTotal, generatedFrom } = EMBARQUE_DATA;
  const total = grandTotal.pm + grandTotal.cnn;

  const monthEntry = monthly.find((m) => m.month === month);
  const vesselsInMonth = vessels.filter((v) => v.dateFrom.slice(0, 7) === month || v.dateTo.slice(0, 7) === month);
  const vesselKeyOf = (v) => `${v.embNumber}|${v.name}`;

  const [selectedVessel, setSelectedVessel] = useState(vesselsInMonth[0] ? vesselKeyOf(vesselsInMonth[0]) : null);
  useEffect(() => {
    if (!vesselsInMonth.some((v) => vesselKeyOf(v) === selectedVessel)) {
      setSelectedVessel(vesselsInMonth[0] ? vesselKeyOf(vesselsInMonth[0]) : null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);
  const monthPm = monthEntry ? Object.values(monthEntry.pm).reduce((a, b) => a + b, 0) : 0;
  const monthCnn = monthEntry ? Object.values(monthEntry.cnn).reduce((a, b) => a + b, 0) : 0;
  const monthTotal = monthPm + monthCnn;
  const hasMonthData = monthTotal > 0;

  const pctByFeeder = (vals, total) => Object.fromEntries(
    Object.entries(vals).map(([f, t]) => [f, total ? (t / total) * 100 : 0])
  );
  const monthPmPct = monthEntry ? pctByFeeder(monthEntry.pm, monthPm) : {};
  const monthCnnPct = monthEntry ? pctByFeeder(monthEntry.cnn, monthCnn) : {};

  const kpis = [
    {
      label: `TOTAL EMBARCADO · ${monthLabelOf(month).toUpperCase()}`,
      value: hasMonthData ? `${fmt(Math.round(monthTotal))} t` : '—',
      sub: `${vesselsInMonth.length} nave${vesselsInMonth.length === 1 ? '' : 's'} ese mes`,
      color: '#1a73e8', icon: 'ship',
    },
    {
      label: 'ORIGEN MAGNETITA · MES',
      value: hasMonthData ? `${(monthPm / monthTotal * 100).toFixed(1)}%` : '—',
      sub: hasMonthData ? `${fmt(Math.round(monthPm))} t` : 'sin embarques',
      color: CANCHA_COLOR.pm, icon: 'stockpile',
    },
    {
      label: 'ORIGEN CNN · MES',
      value: hasMonthData ? `${(monthCnn / monthTotal * 100).toFixed(1)}%` : '—',
      sub: hasMonthData ? `${fmt(Math.round(monthCnn))} t` : 'sin embarques',
      color: CANCHA_COLOR.cnn, icon: 'ore',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Hero grandTotal={grandTotal} generatedFrom={generatedFrom} vessels={vessels} />

      <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {kpis.map((k, i) => (
          <div key={i} className="scada-panel kpi-card" style={{ padding: '10px 12px 10px 15px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: k.color }} />
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <div className="scada-label" style={{ paddingTop: 2 }}>{k.label}</div>
              <div style={{ width: 34, height: 34, borderRadius: 8, flex: 'none', background: `${k.color}22`, color: k.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <KpiIcon name={k.icon} size={21} />
              </div>
            </div>
            <div className="font-mono-scada kpi-value-glow" style={{ fontWeight: 700, fontSize: 20, lineHeight: 1.15, marginTop: 4, color: k.color }}>{k.value}</div>
            <div style={{ fontSize: 10, color: '#54637a', marginTop: 2, fontWeight: 500 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="scada-panel" style={{ padding: '12px 14px' }}>
        <div className="scada-label" style={{ color: '#182a44', fontSize: 11, marginBottom: 4 }}>MODELO ESTADÍSTICO DE ORIGEN DE CARGA EMBARCADA — AÑO COMPLETO 2026</div>
        <div style={{ fontSize: 10.5, color: '#54637a', marginBottom: 10, maxWidth: 820 }}>
          Para cada nave, el detalle de baldadas por feeder (×11,2 = toneladas) se reescala proporcionalmente para calzar
          exacto con el tonelaje oficial embarcado por turno de esa misma nave. La barra oscura es el promedio ± rango
          observado a lo largo de {generatedFrom.validVessels} naves del año 2026 (no cambia con el mes); la barra clara
          junto a ella es la participación real de {monthLabelOf(month)}, para comparar ambas de un vistazo.
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <ProfileChart
            title="% ORIGEN POR FEEDER — CANCHA MAGNETITA" profile={pmProfile}
            monthPctByFeeder={monthPmPct} monthLabel={monthLabelOf(month)} hasMonthData={hasMonthData}
            baseColor={CANCHA_COLOR.pm}
          />
          <ProfileChart
            title="% ORIGEN POR FEEDER — CANCHA CNN" profile={cnnProfile}
            monthPctByFeeder={monthCnnPct} monthLabel={monthLabelOf(month)} hasMonthData={hasMonthData}
            baseColor={CANCHA_COLOR.cnn}
          />
        </div>
      </div>

      <div className="scada-panel" style={{ padding: '12px 14px' }}>
        <div className="scada-label" style={{ color: '#182a44', fontSize: 11, marginBottom: 4 }}>EVOLUCIÓN MENSUAL DE LA COMPOSICIÓN POR FEEDER</div>
        <div style={{ fontSize: 10, color: '#54637a', marginBottom: 10 }}>% de participación de cada feeder dentro de su cancha, mes a mes — más oscuro = mayor participación ese mes. La columna resaltada es el mes seleccionado arriba.</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          <MonthlyHeatmap title="CANCHA MAGNETITA" monthly={monthly} cancha="pm" feederCount={5} baseColor={CANCHA_COLOR.pm} activeMonth={month} />
          <MonthlyHeatmap title="CANCHA CNN" monthly={monthly} cancha="cnn" feederCount={6} baseColor={CANCHA_COLOR.cnn} activeMonth={month} />
        </div>
      </div>

      <div className="scada-panel" style={{ padding: '12px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <div className="scada-label" style={{ color: '#182a44', fontSize: 11 }}>
            DETALLE POR NAVE — {monthLabelOf(month).toUpperCase()} ({vesselsInMonth.length} embarque{vesselsInMonth.length === 1 ? '' : 's'})
          </div>
          <div style={{ fontSize: 9.5, color: '#54637a' }}>usa las flechas del mes arriba para cambiar el período</div>
        </div>
        {vesselsInMonth.length === 0 ? (
          <div style={{ fontSize: 11, color: '#54637a', padding: '18px 0', textAlign: 'center' }}>Sin embarques registrados en {monthLabelOf(month)}.</div>
        ) : (
        <div className="matrix-scroll scada-scroll" style={{ overflowX: 'auto' }}>
          <table className="font-mono-scada" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 11.2 }}>
            <thead>
              <tr style={{ color: '#54637a', textAlign: 'right' }}>
                <th style={{ textAlign: 'left', padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>Nave</th>
                <th style={{ textAlign: 'left', padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>Fechas</th>
                {[1, 2, 3, 4, 5].map((f) => <th key={f} style={{ padding: '4px 6px', borderBottom: '1px solid #e2e7ef' }}>PM-F{f}</th>)}
                {[1, 2, 3, 4, 5, 6].map((f) => <th key={f} style={{ padding: '4px 6px', borderBottom: '1px solid #e2e7ef' }}>CNN-F{f}</th>)}
                <th style={{ padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>% PM</th>
                <th style={{ padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>% CNN</th>
                <th style={{ padding: '4px 8px', borderBottom: '1px solid #e2e7ef', color: '#1a73e8' }}>Total (t)</th>
              </tr>
            </thead>
            <tbody>
              {vesselsInMonth.map((v) => {
                const vTotal = v.pmTotal + v.cnnTotal;
                return (
                <tr key={v.embNumber + v.name} style={{ textAlign: 'right' }}>
                  <td style={{ textAlign: 'left', padding: '3px 8px', borderBottom: '1px solid #f0f2f6', fontWeight: 600 }}>
                    {v.name}{v.incompleteTurno && <span title="Informe de turno incompleto para el rango de fechas" style={{ color: '#ef9b3a' }}> *</span>}
                  </td>
                  <td style={{ textAlign: 'left', padding: '3px 8px', borderBottom: '1px solid #f0f2f6', color: '#54637a' }}>{v.dateFrom} → {v.dateTo}</td>
                  {[1, 2, 3, 4, 5].map((f) => <td key={f} style={{ padding: '3px 6px', borderBottom: '1px solid #f0f2f6' }}>{fmt(Math.round(v.pm[f] || 0))}</td>)}
                  {[1, 2, 3, 4, 5, 6].map((f) => <td key={f} style={{ padding: '3px 6px', borderBottom: '1px solid #f0f2f6' }}>{fmt(Math.round(v.cnn[f] || 0))}</td>)}
                  <td style={{ padding: '3px 8px', borderBottom: '1px solid #f0f2f6', color: CANCHA_COLOR.pm, fontWeight: 600 }}>{vTotal ? (v.pmTotal / vTotal * 100).toFixed(1) : '0.0'}%</td>
                  <td style={{ padding: '3px 8px', borderBottom: '1px solid #f0f2f6', color: CANCHA_COLOR.cnn, fontWeight: 600 }}>{vTotal ? (v.cnnTotal / vTotal * 100).toFixed(1) : '0.0'}%</td>
                  <td style={{ padding: '3px 8px', borderBottom: '1px solid #f0f2f6', fontWeight: 700, color: '#1a73e8' }}>{fmt(Math.round(vTotal))} t</td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
        {vesselsInMonth.some((v) => v.incompleteTurno) && (
          <div style={{ fontSize: 9.5, color: '#ef9b3a', marginTop: 6 }}>* informe de turno incompleto para alguna fecha del rango (sin embarque registrado ese día o datos aún no disponibles)</div>
        )}
      </div>

      <div className="scada-panel" style={{ padding: '12px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
          <div>
            <div className="scada-label" style={{ color: '#182a44', fontSize: 11 }}>TONELAJE HORARIO POR FEEDER — RITMO DE ALIMENTACIÓN POR TURNO</div>
            <div style={{ fontSize: 10, color: '#54637a', marginTop: 2 }}>Para extrapolar el rendimiento del cargador. El dato fuente es por turno de 12h, no por hora real.</div>
          </div>
          {vesselsInMonth.length > 0 && (
            <select
              value={selectedVessel || ''}
              onChange={(e) => setSelectedVessel(e.target.value)}
              className="font-mono-scada"
              style={{ border: '1px solid #e2e7ef', background: '#f6f8fb', color: '#182a44', borderRadius: 4, padding: '6px 10px', fontSize: 11, fontWeight: 600 }}
            >
              {vesselsInMonth.map((v) => (
                <option key={vesselKeyOf(v)} value={vesselKeyOf(v)}>{v.name} ({v.dateFrom} → {v.dateTo})</option>
              ))}
            </select>
          )}
        </div>
        {vesselsInMonth.length === 0 ? (
          <div style={{ fontSize: 11, color: '#54637a', padding: '18px 0', textAlign: 'center' }}>Sin naves en {monthLabelOf(month)} para mostrar ritmo por turno.</div>
        ) : (
          <ShiftRateTable vesselKey={selectedVessel} vesselName={vesselsInMonth.find((v) => vesselKeyOf(v) === selectedVessel)?.name} />
        )}
      </div>
    </div>
  );
}
