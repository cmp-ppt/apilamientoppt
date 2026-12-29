import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ErrorBar,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useAcopio } from '../store/AcopioContext';
import { fmt } from '../utils/format';
import { lerpColor } from '../utils/color';
import { MESES } from '../constants';
import { EMBARQUE_DATA } from '../data/embarqueData';
import KpiIcon from './KpiIcon';

function monthLabelOf(month) {
  const [y, m] = month.split('-').map(Number);
  return `${MESES[m - 1]} ${y}`;
}

const FEEDER_COLOR = ['#1a73e8', '#1f9d55', '#ef9b3a', '#8a5fd6', '#dc2626', '#2bb3c0'];
const CANCHA_COLOR = { pm: '#1a73e8', cnn: '#ef9b3a' };

const MONTH_LABEL = { '01': 'ENE', '02': 'FEB', '03': 'MAR', '04': 'ABR', '05': 'MAY', '06': 'JUN', '07': 'JUL', '08': 'AGO', '09': 'SEP', '10': 'OCT', '11': 'NOV', '12': 'DIC' };

function profileChartData(profile) {
  return profile.map((p) => ({
    feeder: `Feeder ${p.feeder}`,
    avgPct: p.avgPct,
    range: [Math.max(0, p.avgPct - p.sdPct), p.avgPct + p.sdPct],
    color: FEEDER_COLOR[p.feeder - 1] || '#54637a',
    totalTon: p.totalTon,
  }));
}

function ProfileChart({ title, profile, feederCount }) {
  const data = profileChartData(profile);
  return (
    <div>
      <div className="scada-label" style={{ marginBottom: 8 }}>{title}</div>
      <div style={{ height: 190 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 14, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#e2e7ef" strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="feeder" tick={{ fill: '#54637a', fontSize: 9.5, fontFamily: 'JetBrains Mono, monospace' }} axisLine={{ stroke: '#e2e7ef' }} tickLine={false} />
            <YAxis
              domain={[0, 'auto']} tickFormatter={(v) => `${v}%`}
              tick={{ fill: '#54637a', fontSize: 9, fontFamily: 'JetBrains Mono, monospace' }} axisLine={{ stroke: '#e2e7ef' }} tickLine={false} width={34}
            />
            <Tooltip
              contentStyle={{ background: '#f6f8fb', border: '1px solid #e2e7ef', borderRadius: 4, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              labelStyle={{ color: '#54637a' }}
              formatter={(v, name, props) => {
                if (name !== 'avgPct') return null;
                const d = props.payload;
                return [`${v}% promedio (±${(d.range[1] - v).toFixed(1)}pp) · ${fmt(Math.round(d.totalTon))} t año`, 'Participación'];
              }}
            />
            <Bar dataKey="avgPct" radius={[3, 3, 0, 0]}>
              {data.map((d, i) => <Cell key={i} fill={d.color} />)}
              <ErrorBar dataKey="range" width={4} strokeWidth={1.5} stroke="#54637a" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function MonthlyHeatmap({ title, monthly, cancha, feederCount, baseColor }) {
  const rows = Array.from({ length: feederCount }, (_, i) => i + 1).map((f) => {
    const cells = monthly.map((m) => {
      const vals = m[cancha];
      const total = Object.values(vals).reduce((a, b) => a + b, 0) || 1;
      return (vals[f] || 0) / total * 100;
    });
    return { feeder: f, cells };
  });
  const max = Math.max(...rows.flatMap((r) => r.cells));
  return (
    <div>
      <div className="scada-label" style={{ marginBottom: 8 }}>{title}</div>
      <table className="font-mono-scada" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 9.5 }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', padding: '3px 6px', color: '#54637a' }}></th>
            {monthly.map((m) => <th key={m.month} style={{ padding: '3px 4px', color: '#54637a', fontWeight: 600 }}>{MONTH_LABEL[m.month.slice(5)]}</th>)}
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
                return (
                  <td key={i} title={`${v.toFixed(1)}%`} style={{ padding: '4px 2px', textAlign: 'center', background: bg, color: fg, borderRadius: 2 }}>
                    {v.toFixed(0)}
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

function SplitDonut({ grandTotal }) {
  const total = grandTotal.pm + grandTotal.cnn;
  const data = [
    { name: 'Magnetita', value: grandTotal.pm, color: CANCHA_COLOR.pm },
    { name: 'CNN', value: grandTotal.cnn, color: CANCHA_COLOR.cnn },
  ];
  return (
    <div>
      <div className="scada-label" style={{ marginBottom: 8 }}>ORIGEN DEL EMBARQUE 2026 — POR CANCHA</div>
      <div style={{ height: 190, display: 'flex', alignItems: 'center' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={2} isAnimationActive={false}>
              {data.map((d, i) => <Cell key={i} fill={d.color} />)}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#f6f8fb', border: '1px solid #e2e7ef', borderRadius: 4, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              formatter={(v, name) => [`${fmt(Math.round(v))} t (${(v / total * 100).toFixed(1)}%)`, name]}
            />
            <Legend
              iconType="square" iconSize={10}
              formatter={(name) => <span style={{ fontSize: 10.5, color: '#54637a', fontFamily: 'JetBrains Mono, monospace' }}>{name}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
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
  const monthPm = monthEntry ? Object.values(monthEntry.pm).reduce((a, b) => a + b, 0) : 0;
  const monthCnn = monthEntry ? Object.values(monthEntry.cnn).reduce((a, b) => a + b, 0) : 0;
  const monthTotal = monthPm + monthCnn;
  const hasMonthData = monthTotal > 0;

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
          exacto con el tonelaje oficial embarcado por turno de esa misma nave. Los % de cada feeder abajo son el promedio
          y rango observado a lo largo de {generatedFrom.validVessels} naves del año 2026 — no cambian con el mes
          seleccionado arriba, para mantener la base estadística completa.
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 18 }}>
          <ProfileChart title="% ORIGEN POR FEEDER — CANCHA MAGNETITA" profile={pmProfile} feederCount={5} />
          <ProfileChart title="% ORIGEN POR FEEDER — CANCHA CNN" profile={cnnProfile} feederCount={6} />
          <SplitDonut grandTotal={grandTotal} />
        </div>
      </div>

      <div className="scada-panel" style={{ padding: '12px 14px' }}>
        <div className="scada-label" style={{ color: '#182a44', fontSize: 11, marginBottom: 4 }}>EVOLUCIÓN MENSUAL DE LA COMPOSICIÓN POR FEEDER</div>
        <div style={{ fontSize: 10, color: '#54637a', marginBottom: 10 }}>% de participación de cada feeder dentro de su cancha, mes a mes — más oscuro = mayor participación ese mes.</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          <MonthlyHeatmap title="CANCHA MAGNETITA" monthly={monthly} cancha="pm" feederCount={5} baseColor={CANCHA_COLOR.pm} />
          <MonthlyHeatmap title="CANCHA CNN" monthly={monthly} cancha="cnn" feederCount={6} baseColor={CANCHA_COLOR.cnn} />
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
          <table className="font-mono-scada" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 10.5 }}>
            <thead>
              <tr style={{ color: '#54637a', textAlign: 'right' }}>
                <th style={{ textAlign: 'left', padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>Nave</th>
                <th style={{ textAlign: 'left', padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>Fechas</th>
                {[1, 2, 3, 4, 5].map((f) => <th key={f} style={{ padding: '4px 6px', borderBottom: '1px solid #e2e7ef' }}>PM-F{f}</th>)}
                {[1, 2, 3, 4, 5, 6].map((f) => <th key={f} style={{ padding: '4px 6px', borderBottom: '1px solid #e2e7ef' }}>CNN-F{f}</th>)}
                <th style={{ padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>% PM</th>
                <th style={{ padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>% CNN</th>
                <th style={{ padding: '4px 8px', borderBottom: '1px solid #e2e7ef', color: '#1a73e8' }}>Total</th>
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
                  <td style={{ padding: '3px 8px', borderBottom: '1px solid #f0f2f6', fontWeight: 700, color: '#1a73e8' }}>{fmt(Math.round(vTotal))}</td>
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
    </div>
  );
}
