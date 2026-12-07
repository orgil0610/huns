'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { fmt, STAGES, STAGE_LABEL, FULFIL } from '@/lib/format';
import { Loading, ErrorBox, Empty, Pill } from '@/components/ui';

export default function Orders() {
  const { data, error, loading, reload } = useApi(() => api.herderOrders(), []);
  const [err, setErr] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const advance = async (id) => { setErr(''); try { await api.advanceOrder(id); reload(); } catch (x) { setErr(x.message); } };
  return (
    <section>
      <h1>Захиалга, борлуулалт</h1>
      {err && <div className="alert bad" role="alert">{err}</div>}
      {data.orders.length === 0 ? <Empty>Захиалга алга.</Empty> : data.orders.map((o) => {
        const i = STAGES.indexOf(o.status);
        return (
          <div className="card" key={o.id} style={{ marginBottom: 12 }}>
            <div className="row between"><div><b>#{o.order_no}</b> · {o.items.map((x) => `${x.name} × ${x.quantity}`).join(', ')}<br /><span className="mute small">{o.customer_name} · {FULFIL[o.fulfilment] || o.fulfilment} · {fmt(o.total_mnt)}</span></div>
              {i < 3 && <button className="btn" onClick={() => advance(o.id)}>“{STAGE_LABEL[STAGES[i + 1]]}” болгох</button>}</div>
            <div className="row tight">{STAGES.map((s, k) => <Pill key={s} k={k <= i ? 'ok' : ''}>{STAGE_LABEL[s]}</Pill>)}</div>
          </div>);
      })}
    </section>
  );
}
