import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ErrorBar,
  AreaChart, Area, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { fmt } from '../utils/format';
import { EMBARQUE_DATA } from '../data/embarqueData';
import KpiIcon from './KpiIcon';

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

function monthlyPctSeries(monthly, cancha, feederCount) {
  return monthly.map((m) => {
    const vals = m[cancha];
    const total = Object.values(vals).reduce((a, b) => a + b, 0) || 1;
    const row = { month: MONTH_LABEL[m.month.slice(5)] };
    for (let f = 1; f <= feederCount; f++) row[`f${f}`] = (vals[f] || 0) / total * 100;
    return row;
  });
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

function MonthlyTrendChart({ title, monthly, cancha, feederCount }) {
  const data = monthlyPctSeries(monthly, cancha, feederCount);
  return (
    <div>
      <div className="scada-label" style={{ marginBottom: 8 }}>{title}</div>
      <div style={{ height: 210 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 10, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#e2e7ef" strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: '#54637a', fontSize: 9, fontFamily: 'JetBrains Mono, monospace' }} axisLine={{ stroke: '#e2e7ef' }} tickLine={false} />
            <YAxis
              domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`}
              tick={{ fill: '#54637a', fontSize: 9, fontFamily: 'JetBrains Mono, monospace' }} axisLine={{ stroke: '#e2e7ef' }} tickLine={false} width={40}
            />
            <Tooltip
              contentStyle={{ background: '#f6f8fb', border: '1px solid #e2e7ef', borderRadius: 4, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              labelStyle={{ color: '#54637a' }}
              formatter={(v, name) => [`${v.toFixed(1)}%`, `Feeder ${name.slice(1)}`]}
            />
            {Array.from({ length: feederCount }, (_, i) => i + 1).map((f) => (
              <Area
                key={f} type="monotone" dataKey={`f${f}`} stackId="1"
                stroke={FEEDER_COLOR[f - 1]} fill={FEEDER_COLOR[f - 1]} fillOpacity={0.75}
                strokeWidth={1} isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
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
  const { pmProfile, cnnProfile, monthly, vessels, grandTotal, generatedFrom } = EMBARQUE_DATA;
  const total = grandTotal.pm + grandTotal.cnn;

  const kpis = [
    { label: 'TOTAL EMBARCADO 2026', value: `${fmt(Math.round(total))} t`, sub: `${generatedFrom.validVessels} naves reconciliadas`, color: '#1a73e8', icon: 'ship' },
    { label: 'ORIGEN MAGNETITA', value: `${(grandTotal.pm / total * 100).toFixed(1)}%`, sub: `${fmt(Math.round(grandTotal.pm))} t`, color: CANCHA_COLOR.pm, icon: 'stockpile' },
    { label: 'ORIGEN CNN', value: `${(grandTotal.cnn / total * 100).toFixed(1)}%`, sub: `${fmt(Math.round(grandTotal.cnn))} t`, color: CANCHA_COLOR.cnn, icon: 'ore' },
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
        <div className="scada-label" style={{ color: '#182a44', fontSize: 11, marginBottom: 4 }}>MODELO ESTADÍSTICO DE ORIGEN DE CARGA EMBARCADA</div>
        <div style={{ fontSize: 10.5, color: '#54637a', marginBottom: 10, maxWidth: 820 }}>
          Para cada nave, el detalle de baldadas por feeder (×11,2 = toneladas) se reescala proporcionalmente para calzar
          exacto con el tonelaje oficial embarcado por turno de esa misma nave. Los % de cada feeder abajo son el promedio
          y rango observado a lo largo de {generatedFrom.validVessels} naves del año 2026 — no un dato puntual.
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 18 }}>
          <ProfileChart title="% ORIGEN POR FEEDER — CANCHA MAGNETITA" profile={pmProfile} feederCount={5} />
          <ProfileChart title="% ORIGEN POR FEEDER — CANCHA CNN" profile={cnnProfile} feederCount={6} />
          <SplitDonut grandTotal={grandTotal} />
        </div>
      </div>

      <div className="scada-panel" style={{ padding: '12px 14px' }}>
        <div className="scada-label" style={{ color: '#182a44', fontSize: 11, marginBottom: 10 }}>EVOLUCIÓN MENSUAL DE LA COMPOSICIÓN POR FEEDER</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          <MonthlyTrendChart title="CANCHA MAGNETITA" monthly={monthly} cancha="pm" feederCount={5} />
          <MonthlyTrendChart title="CANCHA CNN" monthly={monthly} cancha="cnn" feederCount={6} />
        </div>
      </div>

      <div className="scada-panel" style={{ padding: '12px 14px' }}>
        <div className="scada-label" style={{ color: '#182a44', fontSize: 11, marginBottom: 10 }}>DETALLE POR NAVE — {generatedFrom.validVessels} EMBARQUES RECONCILIADOS</div>
        <div className="matrix-scroll scada-scroll" style={{ overflowX: 'auto' }}>
          <table className="font-mono-scada" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 10.5 }}>
            <thead>
              <tr style={{ color: '#54637a', textAlign: 'right' }}>
                <th style={{ textAlign: 'left', padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>Nave</th>
                <th style={{ textAlign: 'left', padding: '4px 8px', borderBottom: '1px solid #e2e7ef' }}>Fechas</th>
                {[1, 2, 3, 4, 5].map((f) => <th key={f} style={{ padding: '4px 6px', borderBottom: '1px solid #e2e7ef' }}>PM-F{f}</th>)}
                {[1, 2, 3, 4, 5, 6].map((f) => <th key={f} style={{ padding: '4px 6px', borderBottom: '1px solid #e2e7ef' }}>CNN-F{f}</th>)}
                <th style={{ padding: '4px 8px', borderBottom: '1px solid #e2e7ef', color: '#1a73e8' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {vessels.map((v) => (
                <tr key={v.embNumber + v.name} style={{ textAlign: 'right' }}>
                  <td style={{ textAlign: 'left', padding: '3px 8px', borderBottom: '1px solid #f0f2f6', fontWeight: 600 }}>
                    {v.name}{v.incompleteTurno && <span title="Informe de turno incompleto para el rango de fechas" style={{ color: '#ef9b3a' }}> *</span>}
                  </td>
                  <td style={{ textAlign: 'left', padding: '3px 8px', borderBottom: '1px solid #f0f2f6', color: '#54637a' }}>{v.dateFrom} → {v.dateTo}</td>
                  {[1, 2, 3, 4, 5].map((f) => <td key={f} style={{ padding: '3px 6px', borderBottom: '1px solid #f0f2f6' }}>{fmt(Math.round(v.pm[f] || 0))}</td>)}
                  {[1, 2, 3, 4, 5, 6].map((f) => <td key={f} style={{ padding: '3px 6px', borderBottom: '1px solid #f0f2f6' }}>{fmt(Math.round(v.cnn[f] || 0))}</td>)}
                  <td style={{ padding: '3px 8px', borderBottom: '1px solid #f0f2f6', fontWeight: 700, color: '#1a73e8' }}>{fmt(Math.round(v.pmTotal + v.cnnTotal))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {vessels.some((v) => v.incompleteTurno) && (
          <div style={{ fontSize: 9.5, color: '#ef9b3a', marginTop: 6 }}>* informe de turno incompleto para alguna fecha del rango (sin embarque registrado ese día o datos aún no disponibles)</div>
        )}
      </div>
    </div>
  );
}
