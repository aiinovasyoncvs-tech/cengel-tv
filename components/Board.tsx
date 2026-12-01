'use client';
import { useMemo, type CSSProperties } from 'react';
import type { Content, DutyCard, Gorev, ImamRow, Playlist, ProgramItem, Settings, Soz } from '@/lib/types';
import { DAY_NAMES } from '@/lib/defaults';
import { hhmm, namazWindow, nextPrayer, prayerTimes } from '@/lib/prayer';
import { nextProgram } from '@/lib/schedule';

export interface BoardData {
  settings: Settings;
  playlist: Playlist | null;
  contents: Content[];
  dutyCards: DutyCard[];
  imams: ImamRow[];
  gorevler: Gorev[];
  program: ProgramItem[];
  sozler: Soz[];
}

const W = 1920, H = 1080, PAD = 40, GAP = 28;
const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, '0');

function dateLabel(now: Date) {
  return now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + DAY_NAMES[now.getDay()];
}

type Rect = { x: number; y: number; w: number; h: number };
const pos = (r: Rect): CSSProperties => ({ left: r.x, top: r.y, width: r.w, height: r.h });

export function computeRects(pl: Playlist | null) {
  const layout = pl?.layout;
  const b = layout?.boxes ?? { topbar: true, main: true, vazife: true, countdown: true, note: true, gorevler: true };
  const mainW = layout?.mainW ?? 68;
  const bottomH = layout?.bottomH ?? 200;
  const top = b.topbar ? 124 : PAD;
  const bottom = H - PAD;
  const rightOn = b.vazife || b.note || b.gorevler;
  const inner = W - PAD * 2;
  const leftW = rightOn ? Math.round((inner - GAP) * mainW / 100) : inner;
  const rx = PAD + leftW + GAP, rw = inner - leftW - GAP;
  const rects: Partial<Record<'main' | 'countdown' | 'side' | 'gorevler', Rect>> = {};
  rects.main = { x: PAD, y: top, w: leftW, h: (b.countdown ? bottom - bottomH - GAP : bottom) - top };
  if (b.countdown) rects.countdown = { x: PAD, y: bottom - bottomH, w: leftW, h: bottomH };
  const sideOn = b.vazife || b.note;
  if (sideOn) rects.side = { x: rx, y: top, w: rw, h: (b.gorevler ? bottom - bottomH - GAP : bottom) - top };
  if (b.gorevler) rects.gorevler = sideOn ? { x: rx, y: bottom - bottomH, w: rw, h: bottomH } : { x: rx, y: top, w: rw, h: bottom - top };
  return { rects, boxes: b };
}

/* ───────────── Board ───────────── */

export default function Board({ data, now, preview = false }: { data: BoardData; now: Date; preview?: boolean }) {
  const { settings } = data;
  const nw = useMemo(() => namazWindow(settings, now), [settings, now]);
  if (nw && !(data.playlist && data.playlist.schedule.mode === 'namaz')) {
    return <NamazBoard data={data} now={now} prayerName={nw.prayer.name} at={nw.prayer.time} phase={nw.phase} />;
  }
  return <NormalBoard data={data} now={now} preview={preview} />;
}

function TopBar({ settings, now, extra }: { settings: Settings; now: Date; extra?: React.ReactNode }) {
  const np = nextPrayer(settings, now);
  return (
    <div className="b-top">
      <div className="b-brand">{settings.orgName.toLocaleUpperCase('tr-TR')}</div>
      {extra}
      <div className="b-meta">
        <span>{dateLabel(now)}</span>
        <span className="sep" />
        <span>{np.name} {hhmm(np.time)}</span>
        <span className="sep" />
        <span className="clock">{hhmm(now)}</span>
      </div>
    </div>
  );
}

function NormalBoard({ data, now, preview }: { data: BoardData; now: Date; preview: boolean }) {
  const { settings, playlist } = data;
  const { rects, boxes } = computeRects(playlist);
  const items = (playlist?.items ?? []).filter((i) => data.contents.some((c) => c.id === i.contentId));
  const total = items.reduce((a, i) => a + Math.max(3, i.duration), 0);
  let cur = -1;
  if (total > 0) {
    let t = Math.floor(now.getTime() / 1000) % total;
    for (let i = 0; i < items.length; i++) {
      const d = Math.max(3, items[i].duration);
      if (t < d) { cur = i; break; }
      t -= d;
    }
  }
  const item = cur >= 0 ? items[cur] : null;
  const content = item ? data.contents.find((c) => c.id === item.contentId)! : null;

  if (item?.fullscreen && content) {
    return (
      <div className="board">
        <div className="b-full"><Slide key={item.id + ':' + cur} content={content} now={now} transition={item.transition} w={W} h={H} full /></div>
      </div>
    );
  }

  const note = (playlist?.note || settings.defaultNote || '').trim();
  return (
    <div className="board">
      {boxes.topbar && <TopBar settings={settings} now={now} />}
      {rects.main && (
        <section className="b-tvw" style={pos(rects.main)}>
          <div className="b-tvi">
            {items.length > 1 && (
              <div className="b-dots">{items.map((it, i) => <span key={it.id} className={i === cur ? 'on' : ''} />)}</div>
            )}
            {content && item ? (
              <Slide key={item.id + ':' + cur} content={content} now={now} transition={item.transition} w={rects.main.w - 28} h={rects.main.h - 28} />
            ) : (
              <div className="b-empty"><div className="b-empty-t">{settings.orgName}</div>{preview && <p>Ana içeriğe henüz içerik eklenmedi</p>}</div>
            )}
          </div>
        </section>
      )}
      {rects.side && <SideCard data={data} now={now} rect={rects.side} showVazife={boxes.vazife} note={boxes.note ? note : ''} />}
      {rects.countdown && <CountdownBar data={data} now={now} rect={rects.countdown} />}
      {rects.gorevler && <GorevCard gorevler={data.gorevler} now={now} rect={rects.gorevler} />}
    </div>
  );
}

/* ───────────── Main slides ───────────── */

function Slide({ content, now, transition, w, h, full }: { content: Content; now: Date; transition: string; w: number; h: number; full?: boolean }) {
  const cls = `b-slide tr-${transition || 'fade'}`;
  const f = Math.min(w / 1208, h / 672);
  if (content.kind === 'image' && content.url) {
    return <div className={cls}><img className={full ? 'b-media contain' : 'b-media'} src={content.url} alt="" /></div>;
  }
  if (content.kind === 'video' && content.url) {
    return <div className={cls}><video className={full ? 'b-media contain' : 'b-media'} src={content.url} autoPlay muted loop playsInline /></div>;
  }
  if (content.kind === 'countdown') {
    const target = content.target ? new Date(content.target) : now;
    let s = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const hh = Math.floor(s / 3600); s -= hh * 3600;
    const mm = Math.floor(s / 60); const ss = s % 60;
    const parts = d > 0 ? [[d, 'gün'], [hh, 'saat'], [mm, 'dakika']] : [[hh, 'saat'], [mm, 'dakika'], [ss, 'saniye']];
    return (
      <div className={cls}>
        <div className="b-text" style={{ ['--f' as string]: f } as CSSProperties}>
          {content.pill && <span className="b-pill">{content.pill}</span>}
          {content.title && <h3 className="b-cd-title">{content.title}</h3>}
          <div className="b-cd">
            {parts.map(([v, l]) => (
              <div key={l as string}><b>{pad2(v as number)}</b><small>{l}</small></div>
            ))}
          </div>
          {content.body && <p>{content.body}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className={cls}>
      <div className="b-text" style={{ ['--f' as string]: f } as CSSProperties}>
        {content.pill && <span className="b-pill">{content.pill}</span>}
        <h2>{(content.title || content.name).split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}</h2>
        {content.body && <p>{content.body}</p>}
        {!!content.info?.filter((x) => x.value).length && (
          <div className="b-info">
            {content.info!.filter((x) => x.value).map((x, i) => <div key={i}><b>{x.label}</b>{x.value}</div>)}
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────── Side: duty cards + note ───────────── */

interface SidePage { title: string; rows: { time: string; label: string; names: string }[] }

function sidePages(data: BoardData, now: Date): SidePage[] {
  const day = now.getDay();
  const pages: SidePage[] = data.dutyCards
    .filter((c) => !c.days.length || c.days.includes(day))
    .filter((c) => c.rows.length)
    .map((c) => ({ title: c.title, rows: c.rows }));
  const im = data.imams.find((r) => r.day === day);
  if (im && (im.imam || im.muezzin)) {
    pages.push({ title: 'İmam ve Müezzin', rows: [
      ...(im.imam ? [{ time: 'İmam', label: 'Günün imamı', names: im.imam }] : []),
      ...(im.muezzin ? [{ time: 'Müezzin', label: 'Günün müezzini', names: im.muezzin }] : []),
    ] });
  }
  return pages;
}

function SideCard({ data, now, rect, showVazife, note }: { data: BoardData; now: Date; rect: Rect; showVazife: boolean; note: string }) {
  const pages = showVazife ? sidePages(data, now) : [];
  const per = Math.max(5, data.settings.vazifeRotateSeconds || 15);
  const idx = pages.length ? Math.floor(now.getTime() / 1000 / per) % pages.length : 0;
  const page = pages[idx];
  const dayLabel = DAY_NAMES[now.getDay()] + ', ' + now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  if (!showVazife) {
    return (
      <aside className="b-card b-noteonly" style={pos(rect)}>
        <div className="b-note big"><b>Hatırlatma</b>{note || '—'}</div>
      </aside>
    );
  }
  const maxRows = Math.max(1, Math.floor((rect.h - 120 - (note ? 110 : 20)) / 78));
  return (
    <aside className="b-card b-side" style={pos(rect)}>
      <div className="b-th">
        <div><small>{dayLabel}</small><h3>{page?.title || 'Günün Vazifeleri'}</h3></div>
        {pages.length > 1 && <div className="b-pg">{pages.map((_, i) => <span key={i} className={i === idx ? 'on' : ''} />)}</div>}
      </div>
      <div className="b-rows" key={idx}>
        {page ? page.rows.slice(0, maxRows).map((r, i) => (
          <div className="b-row" key={i}>
            <div className={`b-tm ${r.time.length > 5 ? 'wide' : ''}`}>{r.time}</div>
            <div><div className="t">{r.label}</div><div className="n">{r.names}</div></div>
          </div>
        )) : <div className="b-row-empty">Bugün için vazife girilmedi</div>}
      </div>
      {note && <div className="b-note"><b>Hatırlatma</b>{note}</div>}
    </aside>
  );
}

/* ───────────── Countdown bar ───────────── */

function CountdownBar({ data, now, rect }: { data: BoardData; now: Date; rect: Rect }) {
  const np = nextProgram(data.program, now);
  const pr = nextPrayer(data.settings, now, false);
  let name: string, at: Date, sub: string;
  if (np && np.at.getTime() <= pr.time.getTime() + 1) {
    name = np.item.name; at = np.at; sub = [np.item.place, np.item.desc].filter(Boolean).join(' · ');
  } else {
    name = pr.name + ' Namazı'; at = pr.time; sub = 'Mescit';
  }
  let s = Math.max(0, Math.floor((at.getTime() - now.getTime()) / 1000));
  const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); const sec = s % 60;
  const f = Math.max(0.5, Math.min(1, rect.h / 200, (rect.w / 1236) * 1.08));
  return (
    <section className="b-card b-bar" style={{ ...pos(rect), ['--f' as string]: f } as CSSProperties}>
      <div className="b-cdbox" style={{ width: Math.round(440 * f) + 24, padding: `0 ${Math.round(30 * f)}px` }}>
        <div className="lbl">Sıradaki programa kalan</div>
        <div className="b-nums">
          <div><b>{pad2(h)}</b><small>sa</small></div><div><b>{pad2(m)}</b><small>dk</small></div><div><b>{pad2(sec)}</b><small>sn</small></div>
        </div>
      </div>
      {rect.w > 700 && (
        <div className="b-arrow" style={{ width: Math.round(110 * f) }}><div><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#A98243" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6" /></svg></div></div>
      )}
      <div className="b-next">
        <div className="lbl">Sıradaki program</div>
        <h4>{name}</h4>
        <div className="sub"><b>{hhmm(at)}</b>{sub && <span>{sub}</span>}</div>
      </div>
    </section>
  );
}

/* ───────────── Günün görevleri ───────────── */

function activeGorevler(list: Gorev[], now: Date) {
  const today = now.toISOString().slice(0, 10);
  return list.filter((g) => g.active && g.title && (!g.endDate || g.endDate >= today));
}

function GorevCard({ gorevler, now, rect }: { gorevler: Gorev[]; now: Date; rect: Rect }) {
  const list = activeGorevler(gorevler, now);
  const idx = list.length ? Math.floor(now.getTime() / 1000 / 10) % list.length : 0;
  const g = list[idx];
  return (
    <aside className="b-card b-gorev" style={pos(rect)}>
      <div className="lbl">Günün görevi{list.length > 1 ? ` · ${idx + 1}/${list.length}` : ''}</div>
      {g ? (
        <div key={g.id} className="b-gorev-in">
          <h4>{g.title}</h4>
          {g.until && <span className="b-until">{g.until}</span>}
        </div>
      ) : <h4 className="muted">Bugün için görev yok</h4>}
    </aside>
  );
}

/* ───────────── Namaz modu ───────────── */

function NamazBoard({ data, now, prayerName, at, phase }: { data: BoardData; now: Date; prayerName: string; at: Date; phase: 'before' | 'after' }) {
  const { settings } = data;
  const times = prayerTimes(settings, now);
  const nextKey = times.find((t) => t.time > now)?.key;
  const s = Math.max(0, Math.floor((at.getTime() - now.getTime()) / 1000));
  const m = Math.floor(s / 60); const sec = s % 60;
  const sozler = data.sozler.filter((x) => x.text.trim());
  const soz = sozler.length ? sozler[Math.floor(now.getTime() / 1000 / 20) % sozler.length] : null;
  const im = data.imams.find((r) => r.day === now.getDay());
  return (
    <div className="board namaz">
      <div className="b-top">
        <div className="b-brand">{settings.orgName.toLocaleUpperCase('tr-TR')}</div>
        <div className="b-mode"><i />Namaz vakti modu</div>
        <div className="b-meta"><span>{dateLabel(now)}</span><span className="sep" /><span className="clock">{hhmm(now)}</span></div>
      </div>
      <aside className="b-card n-soz">
        <div className="lbl">Günün sözü</div>
        {soz ? (<><blockquote>{soz.text}</blockquote>{soz.source && <cite>{soz.source}</cite>}</>) : <blockquote className="muted">Söz eklenmedi</blockquote>}
      </aside>
      <section className="b-tvw n-tv">
        <div className="b-tvi"><div className="n-in">
          {phase === 'before' ? (
            <>
              <span className="b-pill">{prayerName} namazına kalan süre</span>
              <h2>{prayerName} Namazı · {hhmm(at)}</h2>
              <div className="n-big">{m >= 60
                ? <><div><b>{pad2(Math.floor(m / 60))}</b><small>sa</small></div><div><b>{pad2(m % 60)}</b><small>dk</small></div></>
                : <><div><b>{pad2(m)}</b><small>dk</small></div><div><b>{pad2(sec)}</b><small>sn</small></div></>}</div>
            </>
          ) : (
            <>
              <span className="b-pill">Vakit girdi</span>
              <h2 className="n-now">{prayerName} Namazı</h2>
              <div className="n-big"><div><b>{hhmm(at)}</b></div></div>
            </>
          )}
          {settings.namazMessage && <p>{settings.namazMessage}</p>}
        </div></div>
      </section>
      <aside className="b-card n-imam">
        <div className="n-imam-h"><small>{DAY_NAMES[now.getDay()]}</small><h3>Günün İmam ve Müezzini</h3></div>
        <div className="n-imam-b">
          <div><span>İmam</span><b>{im?.imam || '—'}</b></div>
          <div><span>Müezzin</span><b>{im?.muezzin || '—'}</b></div>
        </div>
      </aside>
      <section className="b-card n-times">
        {times.map((t) => (
          <div key={t.key} className={`t ${t.key === nextKey ? 'on' : t.time < now ? 'past' : ''}`}>
            <span>{t.name}{t.key === nextKey ? ' · sıradaki' : ''}</span><b>{hhmm(t.time)}</b>
          </div>
        ))}
      </section>
    </div>
  );
}
