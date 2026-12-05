// PAY-01 / PAY-02 — designed now, HIDDEN AT LAUNCH (free during the traction phase).
// They are only reachable when the admin feature switch "payments" is on, or from the prototype panel.
// Prices stay as [PRICE] placeholders until the team sets them. No billing is connected.
import { useState } from 'react';
import { Check } from 'lucide-react';
import { useT } from '@/i18n';
import { toast } from '@/store/store';
import { FlowerMark } from '@/components/Avatar';
import { Header, Screen } from '@/components/Layout';
import { Button } from '@/components/ui';

function HiddenBanner() {
  const { t } = useT();
  return <div className="hidden-banner" role="note">{t('pay.hidden')}</div>;
}

export function StudentPlus() {
  const { t } = useT();
  return (
    <Screen header={<Header close title={t('pay.plusTitle')} fallback="/settings" />}
      footer={<Button block onClick={() => toast('pay.notLive', undefined, 'error')}>{t('pay.startPlus')}</Button>}>
      <HiddenBanner />
      <div className="pad stack-lg center" style={{ justifyItems: 'center', display: 'grid' }}>
        <FlowerMark size={120} fg="var(--navy)" bg="#fff" />
        <div className="stack-sm"><h1 className="title-xl">{t('pay.plusTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('pay.plusSub')}</p></div>
        <ul className="check-list" style={{ textAlign: 'start', justifySelf: 'stretch' }}>
          {(['p1', 'p2', 'p3', 'p4'] as const).map((k) => <li key={k}><Check size={18} className="teal" aria-hidden />{t(`pay.${k}`)}</li>)}
        </ul>
        <div className="plan-card on" role="radio" aria-checked="true" style={{ justifySelf: 'stretch', textAlign: 'start' }}>
          <div className="grow"><div className="bold">{t('pay.monthly')}</div><div className="small muted">{t('pay.pricePerMonth')}</div></div>
          <span className="radio-dot on" />
        </div>
      </div>
    </Screen>
  );
}

const PLANS = [
  { k: 'starter', feats: ['s1', 's2', 's3'], free: true },
  { k: 'pro', feats: ['r1', 'r2', 'r3'], popular: true },
  { k: 'business', feats: ['b1', 'b2', 'b3'] },
] as const;

export function RecruiterPlans() {
  const { t } = useT();
  const [plan, setPlan] = useState<'starter' | 'pro' | 'business'>('pro');
  return (
    <Screen header={<Header back title={t('pay.plansTitle')} fallback="/workspace" />}
      footer={<Button block onClick={() => toast('pay.notLive', undefined, 'error')}>{t('pay.choose', { p: t(`pay.plan.${plan}`) })}</Button>}>
      <HiddenBanner />
      <div className="pad stack" role="radiogroup" aria-label={t('pay.plansTitle')}>
        {PLANS.map((p) => (
          <button key={p.k} type="button" role="radio" aria-checked={plan === p.k} className={`plan-card stack-sm ${plan === p.k ? 'on' : ''}`} onClick={() => setPlan(p.k)}>
            <div className="between" style={{ width: '100%' }}><span className="title">{t(`pay.plan.${p.k}`)}</span>{'popular' in p && p.popular ? <span className="tag teal">{t('pay.popular')}</span> : null}</div>
            <div className="small muted">{'free' in p && p.free ? t('pay.freeLaunch') : t('pay.pricePerMonth')}</div>
            <ul className="check-list">{p.feats.map((f) => <li key={f}><Check size={18} className="teal" aria-hidden />{t(`pay.f.${f}`)}</li>)}</ul>
          </button>
        ))}
        <div className="card soft"><div className="bold">{t('pay.billing')}</div><div className="small muted">{t('pay.billingD')}</div></div>
      </div>
    </Screen>
  );
}
