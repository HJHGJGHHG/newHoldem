import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { buildPreflopReference, QUICK_POSITIONS } from '../shared/preflopQuickReference';
import { normalizeToGtoPosition, type GtoPosition } from '../shared/gtoPreflopRanges';

interface Props {
  currentPosition?: string;
  heroHand: string | null;
  playerCount: number;
  onClose: () => void;
}

export function PreflopQuickReference({ currentPosition, heroHand, playerCount, onClose }: Props) {
  const [manualPosition, setManualPosition] = useState<GtoPosition | null>(null);
  const [scenario, setScenario] = useState(0);
  const [selectedHand, setSelectedHand] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const headsUp = playerCount === 2;
  const selectedPosition = manualPosition ?? normalizeToGtoPosition(currentPosition ?? 'UTG');
  const position = headsUp && selectedPosition !== 'BB' ? 'SB' : selectedPosition;
  const cells = useMemo(() => buildPreflopReference(position, scenario, headsUp), [position, scenario, headsUp]);
  const active = cells.find(cell => cell.hand === (selectedHand ?? heroHand)) ?? cells[0];
  const raiseLabel = scenario === 0 ? (position === 'BB' ? 'ISO RAISE' : 'RAISE') : scenario === 1 ? '3-BET' : '4-BET';
  const passiveLabel = position === 'SB' && scenario === 0 ? 'LIMP' : 'CALL';

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const controls = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), select');
      if (!controls?.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [onClose]);

  return (
    <div className="pointer-events-auto fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-3" onClick={onClose}>
      <div ref={panel} role="dialog" aria-modal="true" aria-label="翻前 GTO 速查"
        className="max-h-[calc(var(--app-height,100dvh)*0.94)] w-full max-w-[500px] overflow-y-auto rounded-xl border border-white/15 bg-[#0B0F11] p-4 text-[#E4EAE6] shadow-2xl"
        onClick={event => event.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">翻前 GTO 速查</h2>
          <button ref={closeButton} type="button" aria-label="关闭翻前速查" onClick={onClose} className="rounded p-2 hover:bg-white/10"><X size={16} /></button>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <button type="button" onClick={() => setManualPosition(null)} aria-pressed={manualPosition === null}
            className="rounded border border-[#D4A853]/50 px-2 py-1.5 text-[#E8CF96]">
            我的位置{currentPosition ? ' · ' + currentPosition : ' · 暂未入座'}
          </button>
          <label>查看位置 <select aria-label="速查位置" value={position} onChange={event => setManualPosition(event.target.value as GtoPosition)}
            className="rounded border border-white/20 bg-[#151B1E] p-1.5">
            {(headsUp ? ['SB', 'BB'] as GtoPosition[] : QUICK_POSITIONS).map(pos => <option key={pos}>{pos}</option>)}
          </select></label>
          <label>场景 <select aria-label="速查场景" value={scenario} onChange={event => setScenario(Number(event.target.value))}
            className="rounded border border-white/20 bg-[#151B1E] p-1.5">
            <option value={0}>{position === 'BB' ? '面对 LIMP' : '无人加注 · RFI'}</option>
            <option value={1}>面对 OPEN · 2.5BB</option>
            <option value={2}>面对 3-BET · 8BB</option>
          </select></label>
        </div>
        <p className="mb-2 text-[11px] leading-relaxed text-[#9AA5A0]">
          {headsUp ? '单挑' : '6 人桌'} · 100BB · 内置近似参考范围。面对加注的表格未细分对手位置或抽水。
          当前牌局的筹码深度、下注尺度与多人入池情况可能不同。
          {currentPosition && normalizeToGtoPosition(currentPosition) !== currentPosition && ' 当前座位按 ' + normalizeToGtoPosition(currentPosition) + ' 近似映射。'}
        </p>
        <div className="mb-2 flex flex-wrap gap-3 text-[11px]">
          <span className="text-[#E49A9A]">{raiseLabel}</span>
          <span className="text-[#8CC9AA]">{passiveLabel}</span>
          <span className="text-[#9AB5CC]">CHECK</span>
          <span className="text-[#98A19C]">FOLD</span>
          <span className="text-[#98A19C]">右上同花 s · 左下非同花 o</span>
        </div>
        <div data-testid="preflop-quick-grid" className="grid gap-px bg-white/10" style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}>
          {cells.map(cell => (
            <button key={cell.hand} type="button" data-testid={'quick-hand-' + cell.hand}
              onClick={() => setSelectedHand(cell.hand)}
              title={cell.hand + ': ' + raiseLabel + ' ' + cell.raise + '% / ' + passiveLabel + ' ' + cell.call + '% / CHECK ' + cell.check + '% / FOLD ' + cell.fold + '%'}
              style={{ background: `linear-gradient(90deg,#A74E4E 0% ${cell.raise}%,#367653 ${cell.raise}% ${cell.raise + cell.call}%,#436680 ${cell.raise + cell.call}% ${cell.raise + cell.call + cell.check}%,#191E22 ${cell.raise + cell.call + cell.check}% 100%)` }}
              className={`aspect-square text-[9px] sm:text-[11px] focus-visible:outline focus-visible:outline-white ${cell.hand === heroHand ? 'ring-2 ring-inset ring-[#E8BD63] font-bold' : cell.hand === active.hand ? 'ring-1 ring-inset ring-white' : ''}`}>
              {cell.hand}
            </button>
          ))}
        </div>
        <div data-testid="quick-hand-details" className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          <b className="text-[#E8CF96]">{active.hand}{active.hand === heroHand ? ' · 我的底牌' : ''}</b>
          <span>{raiseLabel} {active.raise}%</span><span>{passiveLabel} {active.call}%</span>
          {active.check > 0 && <span>CHECK {active.check}%</span>}<span>FOLD {active.fold}%</span>
        </div>
        <p className="mt-2 text-[11px] text-[#9AA5A0]">点击手牌查看频率，金框标记你的底牌。查看期间行动倒计时继续。</p>
      </div>
    </div>
  );
}
