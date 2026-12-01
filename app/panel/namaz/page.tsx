'use client';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading, Switch } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import LivePreview from '@/components/panel/LivePreview';
import { useNow } from '@/components/useNow';
import { hhmm, prayerTimes, PRAYER_ORDER, PRAYER_NAMES } from '@/lib/prayer';
import { CITIES } from '@/lib/cities';
import { uid } from '@/lib/id';

export default function Namaz() {
  const { db, update } = useDb();
  const now = useNow(1000);
  if (!db) return <Loading />;
  const s = db.settings;
  const times = prayerTimes(s, now);
  const nextKey = times.find((t) => t.time > now)?.key;
  const preview = db.playlists.find((p) => p.status === 'published') || null;
  return (
    <>
      <PageHead title="Namaz Vakitleri" crumb={`${s.cityName} · Diyanet hesaplama yöntemi`} />
      <div className="page grid2">
        <div className="stack">
          <div className="card">
            <div className="ch"><h2>Bugünün vakitleri</h2><span className="sub">{now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</span></div>
            <div className="ptimes">{times.map((t) => <div key={t.key} className={t.key === nextKey ? 'on' : ''}><span>{t.name}</span><b>{hhmm(t.time)}</b></div>)}</div>
            <p className="muted" style={{ fontSize: 12.5, marginTop: 12 }}>Vakitler konuma göre hesaplanır. Diyanet takviminden bir iki dakika farklıysa aşağıdaki düzeltme kutularından ekleyip çıkarabilirsiniz.</p>
          </div>
          <div className="card">
            <div className="ch"><h2>Konum</h2></div>
            <div className="fg">
              <div className="f w"><label>Şehir</label>
                <select className="sel" value={CITIES.some((c) => c[0] === s.cityName) ? s.cityName : ''} onChange={(e) => { const c = CITIES.find((x) => x[0] === e.target.value); if (c) update((d) => { d.settings.cityName = c[0]; d.settings.lat = c[1]; d.settings.lng = c[2]; }); }}>
                  <option value="">Özel konum</option>
                  {CITIES.map((c) => <option key={c[0]} value={c[0]}>{c[0]}</option>)}
                </select>
              </div>
              <div className="f"><label>Enlem</label><input className="in" type="number" step="0.0001" value={s.lat} onChange={(e) => update((d) => { d.settings.lat = Number(e.target.value); })} /></div>
              <div className="f"><label>Boylam</label><input className="in" type="number" step="0.0001" value={s.lng} onChange={(e) => update((d) => { d.settings.lng = Number(e.target.value); })} /></div>
              <div className="f w"><label>Konum adı (ekranda görünmez)</label><input className="in" value={s.cityName} onChange={(e) => update((d) => { d.settings.cityName = e.target.value; })} /></div>
            </div>
            <div className="lab" style={{ margin: '16px 0 8px' }}>Dakika düzeltmesi (+/−)</div>
            <div className="ptimes">
              {PRAYER_ORDER.map((k) => (
                <div key={k}><span>{PRAYER_NAMES[k]}</span><input className="in sm" style={{ textAlign: 'center', marginTop: 4 }} type="number" value={s.offsets[k]} onChange={(e) => update((d) => { d.settings.offsets[k] = Number(e.target.value) || 0; })} /></div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="ch"><h2>Namaz vakti modu</h2><div className="r"><Switch on={s.namazModeEnabled} onChange={(v) => update((d) => { d.settings.namazModeEnabled = v; })} label="Namaz vakti modu" /></div></div>
            <p className="muted" style={{ fontSize: 12.5, marginTop: -6 }}>Vakte belirlenen süre kala bütün ekranlar büyük geri sayıma geçer: solda günün sözü, ortada sayaç, sağda günün imam ve müezzini, altta vakitler. Namaz vakti modundaki bir playlist o vakitte yayındaysa onun yerine o gösterilir.</p>
            <div className="fg">
              <div className="f"><label>Vakte kaç dakika kala başlasın?</label><input className="in" type="number" min={1} value={s.namazBefore} onChange={(e) => update((d) => { d.settings.namazBefore = Math.max(1, Number(e.target.value) || 1); })} /></div>
              <div className="f"><label>Vakit girdikten sonra kaç dakika kalsın?</label><input className="in" type="number" min={0} value={s.namazAfter} onChange={(e) => update((d) => { d.settings.namazAfter = Math.max(0, Number(e.target.value) || 0); })} /></div>
              <div className="f w"><label>Alt mesaj</label><input className="in" value={s.namazMessage} onChange={(e) => update((d) => { d.settings.namazMessage = e.target.value; })} /></div>
            </div>
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <div className="ch"><h2>Namaz modu önizlemesi</h2></div>
            <LivePreview db={db} playlist={preview} forceNamaz />
          </div>
          <div className="card">
            <div className="ch"><h2>Günün sözü / hadis</h2><span className="sub">Namaz modunda solda, 20 sn’de bir döner</span>
              <div className="r"><button className="btn sm" onClick={() => update((d) => { d.sozler.push({ id: uid('s'), text: '', source: '' }); })}><Icon n="plus" size={14} />Söz ekle</button></div></div>
            {db.sozler.map((z, i) => (
              <div key={z.id} style={{ borderTop: i ? '1px solid var(--line)' : 0, padding: '10px 0', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 36px', gap: 8 }}>
                <div className="stack" style={{ gap: 6 }}>
                  <textarea className="ta" style={{ minHeight: 60 }} placeholder="Söz veya hadis metni" value={z.text} onChange={(e) => update((d) => { d.sozler[i].text = e.target.value; })} />
                  <input className="in sm" placeholder="Kaynak (ör. Hadis-i Şerif, Buhârî)" value={z.source} onChange={(e) => update((d) => { d.sozler[i].source = e.target.value; })} />
                </div>
                <button className="btn icon d" aria-label="Sil" onClick={() => update((d) => { d.sozler.splice(i, 1); })}><Icon n="trash" size={15} /></button>
              </div>
            ))}
            {!db.sozler.length && <div className="muted">Henüz söz eklenmedi.</div>}
          </div>
        </div>
      </div>
    </>
  );
}
