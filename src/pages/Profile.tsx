import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { applyUpdate, checkForUpdate, type UpdateCheck } from '@/services/updates';
import { refreshCatalog, type CatalogRefresh } from '@/services/catalogRefresh';
import { InstallSection } from '@/components/InstallPrompt';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { ShareSection } from '@/components/ShareSection';
import { AccountSection } from '@/components/AccountSection';
import { useTheme, type ThemeMode } from '@/hooks/useTheme';
import { FoodPattern } from '@/components/FoodPattern';
import { FoodIcon } from '@/components/FoodIcon';
import { levelInfo } from '@/utils/foodTheme';
import { Percorso } from '@/pages/Percorso';
import { choosesMapApp, getSavedMapApp, saveMapApp } from '@/utils/navigation';
import { MAP_APPS, type MapApp } from '@/utils/directions';
import { ChangelogSheet } from '@/components/WhatsNew';
import { CHANGELOG } from '@/data/changelog';
import { Icon } from '@/components/ui/Icon';
import { SecondaryButton } from '@/components/ui/primitives';

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; icon: 'monitor' | 'sun' | 'moon' }> = [
  { value: 'system', label: 'Sistema', icon: 'monitor' },
  { value: 'light', label: 'Chiaro', icon: 'sun' },
  { value: 'dark', label: 'Scuro', icon: 'moon' },
];

export function Profile() {
  const { user, getVisitedCount, mcdonalds, catalogInfo, openOnboarding } = useMcdonaldStore();
  const { mode, setMode } = useTheme();
  const level = levelInfo(getVisitedCount());
  const [mapApp, setMapApp] = useState<MapApp | null>(getSavedMapApp);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [updateCheck, setUpdateCheck] = useState<UpdateCheck | 'checking' | null>(null);
  const [catalogCheck, setCatalogCheck] = useState<CatalogRefresh | null>(null);
  const [roadmapOpen, setRoadmapOpen] = useState(false);

  const openCount = mcdonalds.filter(mc => mc.opened).length;
  const catalogDate = new Date(catalogInfo.generatedAt).toLocaleDateString('it-IT', { dateStyle: 'short' });

  const buildLabel = `${new Date(__BUILD_DATE__).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })} · ${__BUILD_ID__}`;

  const handleCheckUpdate = async () => {
    setUpdateCheck('checking');
    setCatalogCheck(null);
    const [app, data] = await Promise.all([checkForUpdate(), refreshCatalog()]);
    setUpdateCheck(app);
    setCatalogCheck(data);
  };

  return (
    <div className="flex flex-col gap-6 px-5 pb-8 pt-5">
      {/* You: greeting and level. Niente conteggio ripetuto (DESIGN.md): quello sta in Home e in Stats */}
      <section className="relative flex flex-col items-center gap-1 overflow-hidden rounded-hero bg-mz-red p-6 text-center text-white">
        <FoodPattern />
        <div className="relative mb-1 flex h-16 w-16 items-center justify-center rounded-full bg-mz-yellow">
          <FoodIcon name={level.level.icon} size={38} />
        </div>
        <p className="relative font-display text-lg font-bold">{user?.name ? `Ciao, ${user.name}` : 'Ciao!'}</p>
        <p className="relative font-display text-sm font-semibold text-[#FFE9E4]">
          Livello {level.number} · {level.level.name}
        </p>
      </section>

      <button
        onClick={() => setRoadmapOpen(true)}
        className="flex items-center gap-3.5 rounded-card border border-mz-line bg-mz-surface p-3.5 text-left"
      >
        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#4A1D18]" style={{ border: '3px solid #FFC72C', boxShadow: '0 0 0 4px rgba(255,199,44,.18)' }}>
          <FoodIcon name={level.level.icon} size={24} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-display text-lg font-semibold text-mz-text">Strada dei livelli</span>
          <span className="text-sm text-mz-muted">12 livelli da sbloccare</span>
        </span>
        <Icon name="chevronRight" size={20} className="flex-none text-mz-muted" />
      </button>
      {roadmapOpen && <Percorso visited={getVisitedCount()} onBack={() => setRoadmapOpen(false)} />}

      <ShareSection />

      <AccountSection />

      {/* Theme */}
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-[21px] font-semibold text-mz-text">Aspetto</h2>
        <div className="grid grid-cols-3 gap-2">
          {THEME_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => setMode(opt.value)}
              className={`flex flex-col items-center gap-1.5 rounded-card border-2 py-3.5 transition-all active:scale-[0.97] ${
                mode === opt.value ? 'border-mz-red bg-mz-chosen-bg text-mz-red' : 'border-mz-line bg-mz-surface text-mz-muted'
              }`}
            >
              <Icon name={opt.icon} size={20} />
              <span className="text-xs font-bold">{opt.label}</span>
            </button>
          ))}
        </div>
      </section>

      {choosesMapApp() && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[21px] font-semibold text-mz-text">App per le indicazioni</h2>
          <div className="grid grid-cols-3 gap-2">
            {MAP_APPS.map(app => (
              <button
                key={app.value}
                onClick={() => {
                  saveMapApp(app.value);
                  setMapApp(app.value);
                }}
                className={`flex flex-col items-center gap-1.5 rounded-card border-2 py-3.5 transition-all active:scale-[0.97] ${
                  mapApp === app.value ? 'border-mz-red bg-mz-chosen-bg text-mz-red' : 'border-mz-line bg-mz-surface text-mz-muted'
                }`}
              >
                <span className="text-xl">{app.icon}</span>
                <span className="text-xs font-bold">{app.label}</span>
              </button>
            ))}
          </div>
          {!mapApp && <p className="text-xs text-mz-muted">Non ancora scelta: te lo chiederò al primo «Portami lì».</p>}
        </section>
      )}

      <InstallSection />

      {/* About */}
      <section className="flex flex-col items-center gap-1 rounded-card bg-mz-surface-2 p-4 text-center text-sm text-mz-muted">
        <p className="font-display font-semibold text-mz-text">McDonaldz Tracker · versione {CHANGELOG[0].version}</p>
        <p className="text-xs">Build {buildLabel}</p>
        <p className="text-xs">
          Elenco: {openCount} aperti su {mcdonalds.length} · {catalogInfo.source === 'downloaded' ? 'aggiornato il' : "incluso nell'app,"} {catalogDate}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <SecondaryButton size="md" onClick={handleCheckUpdate} disabled={updateCheck === 'checking'} className="text-xs">
            <Icon name="refresh" size={14} /> Aggiornamenti
          </SecondaryButton>
          <SecondaryButton size="md" onClick={openOnboarding} className="text-xs">
            <Icon name="book" size={14} /> Guida
          </SecondaryButton>
          <SecondaryButton size="md" onClick={() => setChangelogOpen(true)} className="text-xs">
            <Icon name="star" size={14} /> Novità
          </SecondaryButton>
        </div>
        {changelogOpen && <ChangelogSheet entries={CHANGELOG} title="Tutte le novità" onClose={() => setChangelogOpen(false)} />}
        {updateCheck && (
          <p className="mt-1 text-xs font-semibold" role="status">
            {updateCheck === 'checking' && 'Controllo in corso…'}
            {updateCheck === 'current' && "Hai già l'ultima versione"}
            {updateCheck === 'available' && (
              <>
                Nuova versione disponibile.{' '}
                <button onClick={applyUpdate} className="underline text-mz-red-light font-bold">
                  Aggiorna ora
                </button>
              </>
            )}
            {updateCheck === 'unavailable' &&
              (Capacitor.isNativePlatform() ? "L'app Android si aggiorna installando il nuovo APK." : 'Impossibile controllare: sei offline?')}
          </p>
        )}
        {catalogCheck === 'updated' && (
          <p className="text-xs font-semibold" role="status">Elenco ristoranti aggiornato</p>
        )}
        {catalogCheck === 'rejected' && (
          <p className="text-xs font-semibold" role="status">Nuovo elenco non applicato: non ha superato i controlli di sicurezza</p>
        )}
        <p className="mt-2 text-xs">I McDonald's che hai visitato in Italia, uno per uno</p>
      </section>
    </div>
  );
}
