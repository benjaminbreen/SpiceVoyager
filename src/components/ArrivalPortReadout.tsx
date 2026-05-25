import { motion } from 'framer-motion';
import { Anchor, ArrowRight, Compass, Package, Shield, Warehouse } from 'lucide-react';
import { FACTIONS } from '../constants/factions';
import { PORT_FACTION, type Nationality, type Port, type ShipStats } from '../store/gameStore';
import { COMMODITY_DEFS, PORT_TRADE_PROFILES, type Commodity } from '../utils/commodities';
import { formatGameDateLong } from '../utils/gameDate';
import { authorityForPort } from '../utils/portAuthorities';
import { getPortBannerCandidates } from '../utils/portAssets';

const SERIF = '"Fraunces", serif';
const SANS = '"DM Sans", sans-serif';
const MONO = '"SF Mono", "Fira Code", "Cascadia Code", "Consolas", monospace';

interface ArrivalPortReadoutProps {
  port: Port;
  dayCount: number;
  cargo: Record<Commodity, number>;
  provisions: number;
  crewCount: number;
  stats: ShipStats;
  reputation: Partial<Record<Nationality, number>>;
  newlyCharted: boolean;
  fromPortName?: string;
  onVisitPort: () => void;
  onSailAround: () => void;
}

function chooseNotableCommodity(port: Port): Commodity | null {
  const profile = PORT_TRADE_PROFILES[port.id];
  const candidates = profile?.produces.length ? profile.produces : profile?.trades ?? [];
  const stocked = candidates
    .filter((commodity) => (port.inventory[commodity] ?? 0) > 0)
    .sort((a, b) => (port.inventory[b] ?? 0) - (port.inventory[a] ?? 0));
  return stocked[0] ?? candidates[0] ?? null;
}

function tradeStrengthLine(port: Port, notable: Commodity | null): string {
  const profile = PORT_TRADE_PROFILES[port.id];
  if (!profile) return `${port.scale} harbor with mixed coastal traffic.`;
  if (notable && profile.produces.includes(notable)) {
    return `Local supply favors ${notable.toLowerCase()}.`;
  }
  if (profile.produces.length > 0) {
    return `Strong local supply in ${profile.produces.slice(0, 2).join(' and ').toLowerCase()}.`;
  }
  if (profile.trades.length > 0) {
    return `Entrepot traffic in ${profile.trades.slice(0, 2).join(' and ').toLowerCase()}.`;
  }
  return `${port.scale} harbor with limited recorded trade.`;
}

function opportunityLine({
  port,
  cargo,
  provisions,
  crewCount,
  stats,
  reputation,
}: Pick<ArrivalPortReadoutProps, 'port' | 'cargo' | 'provisions' | 'crewCount' | 'stats' | 'reputation'>): { label: string; tone: 'good' | 'warning' | 'danger' } {
  const faction = PORT_FACTION[port.id];
  const factionRep = faction ? reputation[faction] ?? 0 : 0;
  const hullRatio = stats.maxHull > 0 ? stats.hull / stats.maxHull : 1;
  if (hullRatio < 0.35) return { label: 'Hull repairs should come before another long passage.', tone: 'danger' };
  if (provisions <= crewCount * 2) return { label: 'Stores are low enough to shape the next leg.', tone: 'warning' };
  if (factionRep <= -25 && faction) return { label: `${FACTIONS[faction]?.shortName ?? faction} officers may receive you coldly.`, tone: 'warning' };

  const profile = PORT_TRADE_PROFILES[port.id];
  const demand = profile?.demands.find((commodity) => (cargo[commodity] ?? 0) > 0);
  if (demand) return { label: `${demand} in the hold may sell well here.`, tone: 'good' };

  const notable = chooseNotableCommodity(port);
  if (notable) return { label: `Check the market before leaving with ${notable.toLowerCase()}.`, tone: 'good' };
  return { label: 'Harbor conditions look workable for trade and repairs.', tone: 'good' };
}

function toneColor(tone: 'good' | 'warning' | 'danger'): string {
  if (tone === 'danger') return '#e89b9b';
  if (tone === 'warning') return '#e8c872';
  return '#6dc3b0';
}

function Button({
  children,
  variant,
  onClick,
}: {
  children: React.ReactNode;
  variant: 'primary' | 'secondary';
  onClick: () => void;
}) {
  const primary = variant === 'primary';
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[48px] items-center justify-center gap-2 rounded-[5px] border px-4 text-[11px] font-bold uppercase transition-all hover:-translate-y-0.5 active:translate-y-0"
      style={{
        fontFamily: MONO,
        letterSpacing: '0.18em',
        color: primary ? '#f8e6b8' : '#cbd5e1',
        background: primary ? 'rgba(36, 27, 12, 0.94)' : 'rgba(8, 12, 20, 0.82)',
        borderColor: primary ? 'rgba(232,200,114,0.75)' : 'rgba(148,163,184,0.22)',
        boxShadow: primary
          ? '0 0 0 1px rgba(232,200,114,0.24) inset, 0 0 22px rgba(232,200,114,0.16)'
          : '0 0 0 1px rgba(255,255,255,0.03) inset',
      }}
    >
      {children}
    </button>
  );
}

export function ArrivalPortReadout({
  port,
  dayCount,
  cargo,
  provisions,
  crewCount,
  stats,
  reputation,
  newlyCharted,
  fromPortName,
  onVisitPort,
  onSailAround,
}: ArrivalPortReadoutProps) {
  const authority = authorityForPort(port.id);
  const faction = PORT_FACTION[port.id];
  const factionInfo = faction ? FACTIONS[faction] : null;
  const notable = chooseNotableCommodity(port);
  const opportunity = opportunityLine({ port, cargo, provisions, crewCount, stats, reputation });
  const banner = getPortBannerCandidates(port.id)[0];
  const notableDef = notable ? COMMODITY_DEFS[notable] : null;

  return (
    <motion.div
      className="fixed inset-0 z-[9997] flex items-center justify-center p-3 pointer-events-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      style={{ background: 'rgba(3, 5, 10, 0.58)', backdropFilter: 'blur(4px)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.99 }}
        transition={{ duration: 0.32, ease: [0.2, 0.8, 0.25, 1] }}
        className="relative grid w-full max-w-[760px] overflow-hidden rounded-xl border text-slate-100 shadow-2xl md:grid-cols-[280px_minmax(0,1fr)]"
        style={{
          borderColor: 'rgba(232,200,114,0.28)',
          background: 'rgba(9, 11, 15, 0.96)',
          boxShadow: '0 28px 80px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.05)',
        }}
      >
        <div className="relative min-h-[180px] md:min-h-full">
          <img
            src={banner}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            style={{ filter: 'sepia(0.1) contrast(1.08) brightness(0.72) saturate(1.05)' }}
            onError={(event) => { event.currentTarget.style.display = 'none'; }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent md:bg-gradient-to-r md:from-black/75 md:via-black/30 md:to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-amber-200/80">
              Landfall
            </div>
            <div
              className="mt-1 text-[34px] leading-none text-amber-50"
              style={{ fontFamily: SERIF, fontVariationSettings: '"opsz" 72' }}
            >
              {port.name}
            </div>
            <div className="mt-2 text-[11px] italic tracking-[0.08em] text-slate-300/80" style={{ fontFamily: SERIF }}>
              {fromPortName ? `from ${fromPortName} · ` : ''}{formatGameDateLong(dayCount)}
            </div>
          </div>
        </div>

        <div className="px-5 py-5 sm:px-6 sm:py-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500" style={{ fontFamily: SANS }}>
                <Shield size={12} />
                Authority
              </div>
              <div className="mt-1 text-[17px] leading-tight text-slate-100" style={{ fontFamily: SERIF }}>
                {authority?.label ?? factionInfo?.displayName ?? 'Local harbor authority'}
              </div>
              <div className="mt-1 text-[11px] leading-snug text-slate-400" style={{ fontFamily: SANS }}>
                {authority?.office ?? factionInfo?.shortName ?? port.culture}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500" style={{ fontFamily: SANS }}>
                <Anchor size={12} />
                Faction
              </div>
              <div className="mt-1 text-[17px] leading-tight text-slate-100" style={{ fontFamily: SERIF }}>
                {factionInfo?.displayName ?? faction ?? port.culture}
              </div>
              <div className="mt-1 text-[11px] leading-snug text-slate-400" style={{ fontFamily: SANS }}>
                Reputation {faction ? `${(reputation[faction] ?? 0) >= 0 ? '+' : ''}${reputation[faction] ?? 0}` : 'unrecorded'}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500" style={{ fontFamily: SANS }}>
                <Warehouse size={12} />
                Trade
              </div>
              <div className="mt-1 text-[17px] leading-tight text-slate-100" style={{ fontFamily: SERIF }}>
                {notable ?? 'Mixed cargo'}
              </div>
              <div className="mt-1 text-[11px] leading-snug text-slate-400" style={{ fontFamily: SANS }}>
                {tradeStrengthLine(port, notable)}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500" style={{ fontFamily: SANS }}>
                <Package size={12} />
                Opportunity
              </div>
              <div className="mt-1 text-[17px] leading-tight" style={{ fontFamily: SERIF, color: toneColor(opportunity.tone) }}>
                {opportunity.tone === 'danger' ? 'Attend now' : opportunity.tone === 'warning' ? 'Use care' : 'Worth a look'}
              </div>
              <div className="mt-1 text-[11px] leading-snug text-slate-400" style={{ fontFamily: SANS }}>
                {opportunity.label}
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-white/[0.07] pt-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400" style={{ fontFamily: SANS }}>
              <span className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-1">
                {newlyCharted ? 'Route newly charted' : 'Route in the log'}
              </span>
              {notableDef && (
                <span className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-1">
                  {notableDef.tier <= 2 ? 'drug and spice cargo' : 'trade cargo'}
                </span>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <Button variant="primary" onClick={onVisitPort}>
              Visit Port
              <ArrowRight size={14} />
            </Button>
            <Button variant="secondary" onClick={onSailAround}>
              <Compass size={14} />
              Sail Around
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
