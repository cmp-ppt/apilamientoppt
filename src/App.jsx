import { AcopioProvider, useAcopio } from './store/AcopioContext';
import { AuthProvider, useAuth } from './store/AuthContext';
import { useCanchaView, useSFView } from './hooks/useDerived';
import Header from './components/Header';
import TabBar from './components/TabBar';
import KpiStrip from './components/KpiStrip';
import EstadoMatrix from './components/EstadoMatrix';
import ValueMatrix from './components/ValueMatrix';
import SinterFeedPanel from './components/SinterFeedPanel';
import EmbarquePanel from './components/EmbarquePanel';
import AlarmPanel from './components/AlarmPanel';
import VesselPanel from './components/VesselPanel';
import ShiftLogPanel from './components/ShiftLogPanel';
import PrintShiftSummary from './components/PrintShiftSummary';
import ModalRoot from './components/modals/ModalRoot';
import LoginScreen from './components/LoginScreen';

function Dashboard() {
  const { cancha } = useAcopio();
  const isSF = cancha === 'SF';
  const isEmbarque = cancha === 'EMB';
  const cancha_ = useCanchaView();
  const sf = useSFView();

  return (
    <div id="dash" style={{ minHeight: '100vh', background: '#eef1f6', padding: '16px 20px 32px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Header />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <TabBar />
      </div>

      {!isSF && !isEmbarque && <KpiStrip kpis={cancha_.kpis} columns={6} />}
      {isSF && <KpiStrip kpis={sf.sfKpis} columns={6} />}
      {isSF && <KpiStrip kpis={sf.sfKpisMonth} columns={6} />}

      {isEmbarque ? (
        <EmbarquePanel />
      ) : (
        <div className="main-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: 14, alignItems: 'stretch' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
            {!isSF && <EstadoMatrix />}
            {!isSF && (
              <div className="print-pair" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ValueMatrix mode="humedad" />
                <ValueMatrix mode="fe" />
              </div>
            )}
            {!isSF && (
              <div className="print-pair" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ValueMatrix mode="azu" />
                <ValueMatrix mode="al" />
              </div>
            )}
            {isSF && <SinterFeedPanel />}
          </div>

          <div className="side-col" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <AlarmPanel />
            <ShiftLogPanel />
            <VesselPanel />
          </div>
        </div>
      )}

      {!isSF && !isEmbarque && <PrintShiftSummary />}

      <footer className="no-print" style={{ textAlign: 'center', padding: '14px 0 6px', fontSize: 13, color: '#54637a' }}>
        Dashboard Apilamiento y Embarque v2.5 — Diseñado por Héctor Garrido Pérez
      </footer>

      <ModalRoot />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}

function AuthGate() {
  const { session, loading } = useAuth();

  if (loading) {
    return <div style={{ minHeight: '100vh', background: '#eef1f6' }} />;
  }
  if (!session) {
    return <LoginScreen />;
  }
  return (
    <AcopioProvider accessToken={session.access_token} userEmail={session.user?.email} userName={session.user?.user_metadata?.full_name || session.user?.user_metadata?.name}>
      <Dashboard />
    </AcopioProvider>
  );
}
