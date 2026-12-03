
    const appStorage = window.WTTStorage || window.localStorage;
    const DISPLAY_LOCALE = 'en-US';
    const SESSION_TRACKER_KEY = 'sessionTrackerStateV1';
    const SESSION_HISTORY_KEY = 'sessionHistoryV1';
    const SESSION_RPG_STATS_KEY = 'wtt_session_rpg_stats_v1';

    // ============================================
    // VERSION & CHANGELOG
    // ============================================
    const APP_VERSION = '1.8.8';
    // The release history now lives in CHANGELOG.md (single source of truth).
    // assets/js/changelog-data.js is generated from it with: npm run changelog
    const CHANGELOG = Array.isArray(window.WTT_CHANGELOG) ? window.WTT_CHANGELOG : [];

// ============================================
// WHAT'S NEW (CHANGELOG) MODAL
// ============================================
const changelogModal = document.getElementById('changelog-modal');
const changelogContent = document.getElementById('changelog-content');
const closeChangelogModalBtn = document.getElementById('close-changelog-modal');
const closeChangelogBtn = document.getElementById('close-changelog-btn');

function renderChangelog() {
  if (!Array.isArray(CHANGELOG) || CHANGELOG.length === 0) {
    changelogContent.innerHTML = `<p class="text-sm text-gray-600 dark:text-gray-300">No changelog available.</p>`;
    return;
  }

  // Newest entries first.
  const sorted = [...CHANGELOG].sort((a, b) => {
    // Prefer release date when available; otherwise sort by version.
    const da = Date.parse(a.date || '');
    const db = Date.parse(b.date || '');
    if (Number.isFinite(da) && Number.isFinite(db)) return db - da;
    return String(b.version).localeCompare(String(a.version), undefined, { numeric: true });
  });

  changelogContent.innerHTML = sorted.map(entry => {
    const version = escapeHTML(entry.version || '');
    const date = escapeHTML(entry.date || '');
    const changes = Array.isArray(entry.changes) ? entry.changes : [];

    const changesHTML = changes.length
      ? `<ul class="list-disc pl-6 mt-2 space-y-1 text-sm text-gray-700 dark:text-gray-200">
          ${changes.map(c => `<li>${escapeHTML(c)}</li>`).join('')}
        </ul>`
      : `<p class="text-sm text-gray-600 dark:text-gray-300 mt-2">No notes.</p>`;

    return `
      <div class="mb-5 pb-5 border-b border-gray-200 dark:border-gray-700">
        <div class="flex items-baseline justify-between gap-3 flex-wrap">
          <div class="text-lg font-semibold text-gray-900 dark:text-gray-100">
            v${version}
            ${version === APP_VERSION ? `<span class="ml-2 text-xs bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 px-2 py-1 rounded-full">Current</span>` : ''}
          </div>
          <div class="text-xs text-gray-500 dark:text-gray-400">${date}</div>
        </div>
        ${changesHTML}
      </div>
    `;
  }).join('');
}

function openChangelogModal() {
  renderChangelog();
  ModalManager.open(changelogModal);
}

function createRafScheduler(fn) {
  let rafId = null;
  return () => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      fn();
    });
  };
}

function closeChangelogModal() {
  ModalManager.close(changelogModal);
}

function isStandaloneDisplayMode() {
    try {
        return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
    } catch (error) {
        return false;
    }
}

function isNativeAppShell() {
    try {
        const protocol = String(window.location?.protocol || '');
        return Boolean(window.Capacitor) || protocol === 'capacitor:' || protocol === 'ionic:' || isStandaloneDisplayMode();
    } catch (error) {
        return isStandaloneDisplayMode();
    }
}

function applyAppShellMode() {
    const root = document.documentElement;
    if (!root) return;
    root.classList.toggle('native-app-shell', isNativeAppShell());
    // The installed apps (Windows, Android, installed web app) hide the "get the app" buttons.
    root.classList.toggle('installed-app', isNativeAppShell() || Boolean(window.WTTEnv?.isTauri));
    root.style.setProperty('--app-shell-vh', `${window.innerHeight * 0.01}px`);
}

const scheduleAppShellRefresh = createRafScheduler(applyAppShellMode);
    const scheduleDesktopOverlayRefresh = () => {};
    const APP_ACTIVE_SECTION_KEY = 'wtt_active_section_v1';
    const SIDEBAR_COLLAPSED_KEY = 'wtt_sidebar_collapsed_v1';
    const RESOURCES_ACTIVE_KEY = 'wtt_resources_active_v1';
    const TERM_ASSISTANT_RECENTS_KEY = 'wtt_term_assistant_recents_v1';
    const ADDRESS_LOOKUP_HISTORY_KEY = 'wtt_address_lookup_history_v1';
    const resourcesData = window.WTTResourcesData || {};
    const resourcesHelpers = window.WTTResourcesHelpers || {};
    const medicalGlossaryData = window.WTTMedicalGlossary || {};
    const LANGUAGE_OPTIONS = Array.isArray(resourcesData.LANGUAGE_OPTIONS) ? resourcesData.LANGUAGE_OPTIONS : [];
    const MEDICAL_GLOSSARY_ENTRIES = Array.isArray(medicalGlossaryData.entries) ? medicalGlossaryData.entries : [];
    const US_STATE_ABBREVIATIONS = resourcesData.US_STATE_ABBREVIATIONS || {};
    const normalizeSearchText = resourcesHelpers.normalizeSearchText || ((value) => String(value || '').trim());
    const trimUsCountrySuffix = resourcesHelpers.trimUsCountrySuffix || ((value) => String(value || '').trim());
    const normalizeStateToken = resourcesHelpers.normalizeStateToken || ((value) => String(value || '').trim().toUpperCase());
    const parseCityStateQuery = resourcesHelpers.parseCityStateQuery || (() => null);
    const detectLookupIntent = resourcesHelpers.detectLookupIntent || (() => 'Location');
    const isInvalidTranslationText = resourcesHelpers.isInvalidTranslationText || (() => false);
    const normalizeTermMatches = resourcesHelpers.normalizeTermMatches || ((matches) => Array.isArray(matches) ? matches : []);
    const normalizeDictionaryEntry = resourcesHelpers.normalizeDictionaryEntry || ((data) => Array.isArray(data) ? data[0] || null : null);
    const normalizeSemanticHints = resourcesHelpers.normalizeSemanticHints || (() => []);
    const rankAddressMatches = resourcesHelpers.rankAddressMatches || ((matches) => Array.isArray(matches) ? matches : []);
    let sidebarCollapsedPreference = false;
    const RESOURCE_DEFINITIONS = Array.isArray(resourcesData.RESOURCE_DEFINITIONS) ? resourcesData.RESOURCE_DEFINITIONS : [];
    let activeResourceIds = [];
    const zipLookupState = {
        query: '',
        loading: false,
        error: '',
        resultCards: [],
        resultSummary: '',
        suggestions: [],
        suggestionsLoading: false,
        recentQueries: []
    };
    const termAssistantState = {
        query: '',
        sourceLang: 'en',
        targetLang: 'es',
        loading: false,
        error: '',
        translationResult: null,
        definitionResult: null,
        definitionMeta: null,
        selectedCandidateIndex: 0,
        definitionLoading: false,
        frequentLookups: [],
        semanticHints: []
    };
    let addressSuggestionDebounceId = 0;
    let addressSuggestionRequestId = 0;
    let smartLookupRequestId = 0;
    let termLookupRequestId = 0;
    let addressSuggestionAbortController = null;
    let smartLookupAbortController = null;
    let termLookupAbortController = null;
    const SMART_ADDRESS_RESULT_CACHE = new Map();
    const SMART_ADDRESS_SUGGESTION_CACHE = new Map();
    const TERM_TRANSLATION_CACHE = new Map();
    const TERM_DEFINITION_CACHE = new Map();
    const TERM_SEMANTIC_CACHE = new Map();
    const TERM_MEANING_CACHE = new Map();
    const MEDICAL_GLOSSARY_INDEX = new Map();

function normalizeAppSection(value) {
    const normalized = String(value || '').trim().toLowerCase();
    return ['work', 'call-log', 'analytics', 'progress', 'resources', 'settings'].includes(normalized)
        ? normalized
        : 'work';
}

let achievementsOpenedTracked = false;
function setActiveAppSection(section, options = {}) {
    const normalized = normalizeAppSection(section);
    const persist = options.persist !== false;
    const shouldScroll = options.scroll !== false;

    appViewSections.forEach((sectionEl) => {
        sectionEl.classList.toggle('is-active', sectionEl.getAttribute('data-app-view') === normalized);
    });

    appNavButtons.forEach((button) => {
        const isActive = button.getAttribute('data-app-nav') === normalized;
        button.classList.toggle('is-active', isActive);
        if (button.hasAttribute('data-app-nav')) {
            button.setAttribute('aria-current', isActive ? 'page' : 'false');
        }
    });

    document.body.setAttribute('data-app-section', normalized);
    if (normalized === 'progress' && !achievementsOpenedTracked) {
        achievementsOpenedTracked = true;
        trackEvent('achievements-opened');
    }
    if (persist) {
        try { appStorage.setItem(APP_ACTIVE_SECTION_KEY, normalized); } catch {}
    }
    if (shouldScroll) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    requestAnimationFrame(() => {
        try {
            if (normalized === 'analytics') updateStatistics();
            if (normalized === 'call-log') displayCalls();
            if (normalized === 'analytics' || normalized === 'settings') renderPaymentCycles();
            if (normalized === 'progress') {
                updateRpgProgress();
                renderAchievementsModal();
            }
            if (normalized === 'resources') renderResourcesView();
            if (normalized === 'settings') updateStorageInfo();
            if (normalized === 'work') {
                renderSessionTracker();
                queueWorkstripSync();
            }
        } catch (error) {
            console.error('Failed to refresh app section view:', normalized, error);
        }
    });
}

function initializeAppNavigation() {
    appNavButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const targetSection = button.getAttribute('data-app-nav');
            setActiveAppSection(targetSection);
        });
    });

    const savedSection = normalizeAppSection(appStorage.getItem(APP_ACTIVE_SECTION_KEY));
    setActiveAppSection(savedSection, { scroll: false });
}

function canUseCollapsibleSidebar() {
    return window.innerWidth > 1100;
}

function extractSidebarButtonLabel(button) {
    if (!button) return '';
    const explicit = String(button.getAttribute('aria-label') || '').trim();
    if (explicit) return explicit;
    const text = button.querySelector('span')?.textContent || button.textContent;
    return String(text || '').replace(/\s+/g, ' ').trim();
}

function syncSidebarButtonTitles() {
    [...appNavButtons, settingsToggleBtn, darkToggleBtn, sidebarDonateBtn].forEach((button) => {
        if (!button) return;
        const label = extractSidebarButtonLabel(button);
        if (!label) return;
        button.setAttribute('title', label);
        if (!button.getAttribute('aria-label')) {
            button.setAttribute('aria-label', label);
        }
    });
}

function applySidebarCollapsedState() {
    const collapsed = sidebarCollapsedPreference && canUseCollapsibleSidebar();
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    document.body.setAttribute('data-sidebar-collapsed', collapsed ? 'true' : 'false');
    if (appSidebarToggleBtn) {
        const actionLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
        appSidebarToggleBtn.setAttribute('aria-label', actionLabel);
        appSidebarToggleBtn.setAttribute('title', actionLabel);
        appSidebarToggleBtn.setAttribute('aria-pressed', collapsed ? 'true' : 'false');
    }
}

function setSidebarCollapsedPreference(nextCollapsed, options = {}) {
    sidebarCollapsedPreference = !!nextCollapsed;
    if (options.persist !== false) {
        try {
            appStorage.setItem(SIDEBAR_COLLAPSED_KEY, sidebarCollapsedPreference ? '1' : '0');
        } catch {}
    }
    applySidebarCollapsedState();
}

function initializeSidebarCollapse() {
    syncSidebarButtonTitles();
    try {
        sidebarCollapsedPreference = appStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
    } catch {
        sidebarCollapsedPreference = false;
    }
    applySidebarCollapsedState();
    if (appSidebarToggleBtn) {
        appSidebarToggleBtn.addEventListener('click', () => {
            setSidebarCollapsedPreference(!sidebarCollapsedPreference);
        });
    }
    window.addEventListener('resize', applySidebarCollapsedState, { passive: true });
}

function markAppUiReady() {
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            document.body?.classList.remove('app-booting');
        });
    });
}

function formatLocalTimeForInput(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (!Number.isFinite(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return ss === '00' ? `${hh}:${mm}` : `${hh}:${mm}:${ss}`;
}

function findMatchingRate(rawValue) {
  const raw = String(rawValue || '').trim();
  if (!raw) return null;
  const byName = rates.find((rate) => String(rate.name).trim().toLowerCase() === raw.toLowerCase());
  if (byName) return { amount: Number(byName.amount) || 0, rateName: byName.name, source: 'name' };

  const numeric = raw.replace(/[^0-9.\-]/g, '');
  const amount = Number(numeric);
  if (Number.isFinite(amount) && amount > 0) {
    const byAmount = rates.find((rate) => Math.abs((Number(rate.amount) || 0) - amount) < 0.0001);
    return {
      amount,
      rateName: byAmount ? byAmount.name : '',
      source: byAmount ? 'matched_amount' : 'numeric'
    };
  }
  return null;
}

function formatPreviewDate(dateObj) {
  if (!(dateObj instanceof Date) || !Number.isFinite(dateObj.getTime())) return '--';
  return formatDateForInput(dateObj);
}

function formatPreviewTime(dateObj) {
  if (!(dateObj instanceof Date) || !Number.isFinite(dateObj.getTime())) return '--';
  return formatLocalTimeForInput(dateObj.toISOString());
}

function formatCallDateTimeForExport(isoString, timeZone) {
  const date = new Date(isoString);
  if (!Number.isFinite(date.getTime())) return { date: '', time: '' };
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = formatter.formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value || '';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}:${get('second')}`
  };
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

const tauriInvoke = window.WTTEnv?.isTauri && typeof window.__TAURI_INTERNALS__?.invoke === 'function'
    ? window.__TAURI_INTERNALS__.invoke
    : null;
const tauriTransformCallback = window.WTTEnv?.isTauri && typeof window.__TAURI_INTERNALS__?.transformCallback === 'function'
    ? window.__TAURI_INTERNALS__.transformCallback
    : null;
const isDesktopTauri = !!(window.WTTEnv?.isTauri && !window.Capacitor);
const UPDATE_MANIFEST_URLS = [
    'https://untopo.github.io/work-time-tracker/version.json',
    './version.json'
];
const RELEASES_API_BASE = 'https://api.github.com/repos/untopo/work-time-tracker/releases';
const OFFICIAL_RELEASE_ASSET_PREFIX = 'https://github.com/untopo/work-time-tracker/releases/download/';
const UPDATE_DISMISSED_VERSION_KEY = 'dismissedUpdateVersion';
const RELEASE_SPOTLIGHT_SEEN_PREFIX = 'releaseSpotlightSeen:';
const GOATCOUNTER_SITE_CODE_KEY = 'wtt_goatcounter_site_code';
const GOATCOUNTER_SCRIPT_ID = 'wtt-goatcounter-script';
const GOATCOUNTER_DEFAULT_SITE_CODE = 'untopo';
const updateAvailableBanner = document.getElementById('update-available-banner');
const storageWriteErrorBanner = document.getElementById('storage-write-error-banner');

function setStoragePersistenceWarningVisible(visible) {
    if (!storageWriteErrorBanner) return;
    storageWriteErrorBanner.classList.toggle('hidden', !visible);
}
const updateCurrentVersionLabel = document.getElementById('update-current-version');
const updateLatestVersionLabel = document.getElementById('update-latest-version');
const updateNotesLabel = document.getElementById('update-notes');
const openUpdateReleaseBtn = document.getElementById('open-update-release-btn');
const laterUpdateBannerBtn = document.getElementById('later-update-banner-btn');
const dismissUpdateBannerBtn = document.getElementById('dismiss-update-banner-btn');
let releaseSpotlightBannerEl = null;
let androidWidgetBridgeTimerId = null;
const NATIVE_WIDGET_CALLS_KEY = '__wtt_native_widget_calls';
const NATIVE_WIDGET_ACTIVE_SESSION_KEY = '__wtt_native_widget_active_session';
let lastAndroidWidgetDefaultRateSnapshot = null;
let lastAndroidWidgetActiveSessionSnapshot = null;
let androidWidgetBridgeInFlight = false;
const updateUtils = window.WTTUpdateUtils || {};
const updateManagerFactory = window.WTTUpdateManager || {};
const normalizeVersionString = updateUtils.normalizeVersionString || ((version) => String(version || '').trim().replace(/^v/i, ''));
const isRemoteVersionNewer = updateUtils.isRemoteVersionNewer || (() => false);
let updateManager = null;

function createTauriEventTarget(label) {
    return typeof label === 'string' && label
        ? { kind: 'AnyLabel', label }
        : { kind: 'Any' };
}

async function tauriEmitTo(label, event, payload) {
    if (!tauriInvoke) return;
    await tauriInvoke('plugin:event|emit_to', {
        target: createTauriEventTarget(label),
        event,
        payload
    });
}

async function tauriListen(event, handler, targetLabel) {
    if (!tauriInvoke || !tauriTransformCallback) return null;
    return tauriInvoke('plugin:event|listen', {
        event,
        target: createTauriEventTarget(targetLabel),
        handler: tauriTransformCallback(handler)
    });
}

function getFileNameFromPath(filePath) {
    const parts = String(filePath || '').split(/[\\/]/);
    return parts[parts.length - 1] || '';
}

function shouldCheckForInstalledAppUpdates() {
    return isDesktopTauri || Boolean(window.Capacitor);
}

function isAndroidCapacitorApp() {
    try {
        return Boolean(window.Capacitor)
            && typeof window.Capacitor.getPlatform === 'function'
            && window.Capacitor.getPlatform() === 'android';
    } catch (error) {
        return false;
    }
}

function getLiveCallWidgetPlugin() {
    if (!isAndroidCapacitorApp()) return null;
    return window.Capacitor?.Plugins?.LiveCallWidget || null;
}

function getAndroidInAppUpdaterPlugin() {
    if (!isAndroidCapacitorApp()) return null;
    return window.Capacitor?.Plugins?.InAppUpdater || null;
}

function resolvePreferredAndroidWidgetRate() {
    if (!Array.isArray(rates) || rates.length === 0) return null;
    const selectedRateName = String(rateSelect?.value || '').trim();
    const selectedRate = rates.find((rate) => String(rate.name || '').trim() === selectedRateName);
    if (selectedRate) return selectedRate;

    const storedRateName = String(lastSelectedRate || '').trim();
    const storedRate = rates.find((rate) => String(rate.name || '').trim() === storedRateName);
    if (storedRate) return storedRate;

    return rates[0] || null;
}

function buildAndroidWidgetDefaultRateSnapshot(preferredRate = resolvePreferredAndroidWidgetRate()) {
    return JSON.stringify({
        rateName: preferredRate?.name || '',
        rateAmount: Number(preferredRate?.amount) || 0
    });
}

function buildAndroidWidgetActiveSessionSnapshot(session = LiveCallSession.getState()) {
    if (!session) return JSON.stringify({ active: false });
    return JSON.stringify({
        active: true,
        start: Number(session.start) || 0,
        rateName: String(session.rateName || rateSelect?.value || '').trim(),
        rateAmount: Number(session.rate) || 0
    });
}

async function syncAndroidWidgetDefaultRate() {
    const plugin = getLiveCallWidgetPlugin();
    if (!plugin?.setDefaultRate) return;
    try {
        const preferredRate = resolvePreferredAndroidWidgetRate();
        const nextSnapshot = buildAndroidWidgetDefaultRateSnapshot(preferredRate);
        if (nextSnapshot === lastAndroidWidgetDefaultRateSnapshot) return;
        await plugin.setDefaultRate({
            rateName: preferredRate?.name || '',
            rateAmount: Number(preferredRate?.amount) || 0
        });
        lastAndroidWidgetDefaultRateSnapshot = nextSnapshot;
    } catch (error) {
        console.warn('Failed to sync Android widget default rate.', error);
    }
}

async function syncAndroidWidgetActiveSession() {
    const plugin = getLiveCallWidgetPlugin();
    if (!plugin?.syncActiveSession) return;
    try {
        const session = LiveCallSession.getState();
        if (!session) {
            const inactiveSnapshot = buildAndroidWidgetActiveSessionSnapshot(null);
            if (inactiveSnapshot === lastAndroidWidgetActiveSessionSnapshot) return;
            await plugin.syncActiveSession({ active: false });
            lastAndroidWidgetActiveSessionSnapshot = inactiveSnapshot;
            return;
        }

        const rateName = String(session.rateName || rateSelect?.value || '').trim();
        const rateAmount = Number(session.rate) || 0;
        if (!rateName || rateAmount <= 0) {
            const inactiveSnapshot = buildAndroidWidgetActiveSessionSnapshot(null);
            if (inactiveSnapshot === lastAndroidWidgetActiveSessionSnapshot) return;
            await plugin.syncActiveSession({ active: false });
            lastAndroidWidgetActiveSessionSnapshot = inactiveSnapshot;
            return;
        }

        const nextSnapshot = buildAndroidWidgetActiveSessionSnapshot({
            ...session,
            rateName,
            rate: rateAmount
        });
        if (nextSnapshot === lastAndroidWidgetActiveSessionSnapshot) return;
        await plugin.syncActiveSession({
            active: true,
            start: session.start,
            rateName,
            rateAmount
        });
        lastAndroidWidgetActiveSessionSnapshot = nextSnapshot;
    } catch (error) {
        console.warn('Failed to sync Android widget active session.', error);
    }
}

async function consumeAndroidWidgetCompletedCalls() {
    const plugin = getLiveCallWidgetPlugin();
    if (!plugin?.consumeCompletedCalls) return;
    try {
        const result = await plugin.consumeCompletedCalls();
        const rawCalls = String(result?.callsJson || '').trim();
        if (!rawCalls) return;

        let parsedCalls = [];
        try {
            parsedCalls = JSON.parse(rawCalls);
        } catch (parseError) {
            console.warn('Failed to parse Android widget completed calls.', parseError);
            return;
        }

        if (!Array.isArray(parsedCalls) || parsedCalls.length === 0) return;

        const importedCalls = parsedCalls.map(normalizeCall);
        const existingCalls = readCallsFromStorage();
        const mergeResult = mergeCallsWithExisting(existingCalls, importedCalls);
        if (mergeResult.addedCount === 0) return;

        // The widget has already stopped this session natively. If the app restored
        // the same session while it was open, clear the local runtime state so it
        // does not keep ticking or get re-synced back to Android.
        LiveCallSession.clear();
        clearActiveCallState();
        clearActiveCallClosedExplicitly();
        resetLiveCallUiToIdle();

        calls = mergeResult.merged;
        saveCalls();
        showToast(`Imported ${mergeResult.addedCount} widget call${mergeResult.addedCount === 1 ? '' : 's'}.`);
    } catch (error) {
        console.warn('Failed to import completed calls from Android widget.', error);
    }
}

async function processNativeAndroidWidgetSyncPayload() {
    if (!isAndroidCapacitorApp()) return false;

    const rawCalls = String(window.localStorage.getItem(NATIVE_WIDGET_CALLS_KEY) || '').trim();
    const rawSession = String(window.localStorage.getItem(NATIVE_WIDGET_ACTIVE_SESSION_KEY) || '').trim();
    if (!rawCalls && !rawSession) return false;

    let importedAny = false;

    if (rawCalls) {
        try {
            const parsedCalls = JSON.parse(rawCalls);
            if (Array.isArray(parsedCalls) && parsedCalls.length > 0) {
                const importedCalls = parsedCalls.map(normalizeCall);
                const existingCalls = readCallsFromStorage();
                const mergeResult = mergeCallsWithExisting(existingCalls, importedCalls);
                if (mergeResult.addedCount > 0) {
                    calls = mergeResult.merged;
                    saveCalls();
                    markSessionActivityAt(Math.max(...importedCalls.map((call) => getCallEndMs(call)).filter(Number.isFinite)));
                    LiveCallSession.clear();
                    clearActiveCallState();
                    clearActiveCallClosedExplicitly();
                    resetLiveCallUiToIdle();
                    showToast(`Imported ${mergeResult.addedCount} widget call${mergeResult.addedCount === 1 ? '' : 's'}.`);
                    importedAny = true;
                }
            }
        } catch (error) {
            console.warn('Failed to process native Android widget calls payload.', error);
        }
    }

    if (rawSession) {
        try {
            const parsedSession = JSON.parse(rawSession);
            const normalizedSession = normalizeActiveCallSession(parsedSession);
            if (normalizedSession && !LiveCallSession.isActive() && !readActiveCallState()) {
                autoRestoreRecoveredActiveCall(normalizedSession);
                importedAny = true;
            }
        } catch (error) {
            console.warn('Failed to process native Android widget session payload.', error);
        }
    }

    window.localStorage.removeItem(NATIVE_WIDGET_CALLS_KEY);
    window.localStorage.removeItem(NATIVE_WIDGET_ACTIVE_SESSION_KEY);

    try {
        await consumeAndroidWidgetCompletedCalls();
    } catch (error) {
        console.warn('Failed to clear consumed Android widget payload.', error);
    }

    return importedAny;
}

async function reconcileAndroidWidgetSession() {
    const plugin = getLiveCallWidgetPlugin();
    if (!plugin?.getWidgetState) return;
    try {
        if (LiveCallSession.isActive()) {
            await syncAndroidWidgetActiveSession();
            return;
        }

        const currentStoredState = readActiveCallState();
        if (currentStoredState) return;

        const result = await plugin.getWidgetState();
        const rawSession = String(result?.activeSessionJson || '').trim();
        if (!rawSession) return;

        let parsedSession = null;
        try {
            parsedSession = JSON.parse(rawSession);
        } catch (parseError) {
            console.warn('Failed to parse Android widget active session.', parseError);
            return;
        }

        const normalizedSession = normalizeActiveCallSession(parsedSession);
        if (!normalizedSession) return;

        autoRestoreRecoveredActiveCall(normalizedSession);
    } catch (error) {
        console.warn('Failed to reconcile Android widget session.', error);
    }
}

async function initializeAndroidWidgetBridge() {
    if (!isAndroidCapacitorApp()) return;
    if (androidWidgetBridgeInFlight) return;
    androidWidgetBridgeInFlight = true;
    try {
    await processNativeAndroidWidgetSyncPayload();
    await consumeAndroidWidgetCompletedCalls();
    await reconcileAndroidWidgetSession();
    await syncAndroidWidgetDefaultRate();
    if (LiveCallSession.isActive()) {
        await syncAndroidWidgetActiveSession();
    }
    } finally {
        androidWidgetBridgeInFlight = false;
    }
}

function scheduleAndroidWidgetBridgeRefresh(delayMs = 0) {
    if (!isAndroidCapacitorApp()) return;
    const normalizedDelay = Math.max(0, Number(delayMs) || 0);
    window.setTimeout(() => {
        void initializeAndroidWidgetBridge();
    }, normalizedDelay);
}

window.addEventListener('wtt-live-call-widget-sync', () => {
    void processNativeAndroidWidgetSyncPayload();
});

async function openExternalUrl(url) {
    const safeUrl = String(url || '').trim();
    if (!/^https?:\/\//i.test(safeUrl)) return;
    if (isDesktopTauri && tauriInvoke) {
        try {
            await tauriInvoke('open_external_url', { url: safeUrl });
            return;
        } catch (error) {
            console.error('Failed to open external URL via Tauri:', error);
        }
    }
    window.open(safeUrl, '_blank', 'noopener,noreferrer');
}

function sanitizeGoatCounterSiteCode(value) {
    const code = String(value || '').trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(code)) return '';
    return code;
}

function readGoatCounterSiteCode() {
    const stored = sanitizeGoatCounterSiteCode(appStorage.getItem(GOATCOUNTER_SITE_CODE_KEY));
    if (stored) return stored;
    return sanitizeGoatCounterSiteCode(GOATCOUNTER_DEFAULT_SITE_CODE);
}

function persistGoatCounterSiteCode(code) {
    const safeCode = sanitizeGoatCounterSiteCode(code);
    if (!safeCode) {
        appStorage.removeItem(GOATCOUNTER_SITE_CODE_KEY);
        return '';
    }
    appStorage.setItem(GOATCOUNTER_SITE_CODE_KEY, safeCode);
    return safeCode;
}

function applyGoatCounterUrlOverrides() {
    let changed = false;
    try {
        const params = new URLSearchParams(window.location.search);
        const setSite = params.get('wtt_gc_site');

        if (setSite !== null) {
            persistGoatCounterSiteCode(setSite);
            changed = true;
        }
    } catch (error) {
        console.warn('Could not parse GoatCounter URL overrides', error);
    }
    return changed;
}

function loadGoatCounterScript(siteCode) {
    if (!siteCode) return false;
    if (document.getElementById(GOATCOUNTER_SCRIPT_ID)) return true;

    const script = document.createElement('script');
    script.id = GOATCOUNTER_SCRIPT_ID;
    script.async = true;
    script.src = 'https://gc.zgo.at/count.js';
    script.dataset.goatcounter = `https://${siteCode}.goatcounter.com/count`;
    script.onerror = () => {
        console.warn('GoatCounter script failed to load.');
    };
    document.head.appendChild(script);
    return true;
}

// Anonymous usage counts are on by default (as before) and can be switched off in
// Settings -> Features. This uses its own storage key, so saved calls, rates,
// goals and feature flags are never read or rewritten by this setting.
const ANALYTICS_ENABLED_KEY = 'wtt_analytics_enabled';

function isAnalyticsEnabled() {
    try {
        return appStorage.getItem(ANALYTICS_ENABLED_KEY) !== '0';
    } catch {
        return true;
    }
}

function setAnalyticsEnabled(enabled) {
    try {
        appStorage.setItem(ANALYTICS_ENABLED_KEY, enabled ? '1' : '0');
    } catch (error) {
        console.warn('Could not persist analytics preference', error);
    }
}

// Sends only the name of an action (for example "call-started"). Never any
// call, earnings, rate, note or history data.
function trackEvent(name) {
    try {
        if (isDesktopTauri || Boolean(window.Capacitor)) return false;
        if (!isAnalyticsEnabled()) return false;
        const counter = window.goatcounter;
        if (!counter || typeof counter.count !== 'function') return false;
        counter.count({ path: `event/${name}`, title: name, event: true });
        return true;
    } catch (error) {
        // Analytics must never affect the app.
        return false;
    }
}

// Once per day (web only, only if anonymous counts are on): which optional features are
// switched on, and the call-count and hours RANGES of the most recent finished day.
// Own storage keys, so saved calls, rates and goals are never read back or rewritten.
const USAGE_FEATURES_DAY_KEY = 'wtt_usage_features_day';
const USAGE_SUMMARY_DAY_KEY = 'wtt_usage_summary_day';
const USAGE_PROFILE_DAY_KEY = 'wtt_usage_profile_day';
const USAGE_FIRST_DAY_KEY = 'wtt_usage_first_day';
const USAGE_PENDING_ERROR_KEY = 'wtt_usage_pending_error';
const sentErrorKinds = new Set();

// Sends one of a fixed list of error names (never details), once per page load. If the
// counter is not ready yet, the name is kept and sent with the next daily metrics.
function trackErrorOnce(kind) {
    try {
        const name = buildErrorEvent(kind);
        if (!name || sentErrorKinds.has(kind)) return;
        sentErrorKinds.add(kind);
        if (!trackEvent(name)) appStorage.setItem(USAGE_PENDING_ERROR_KEY, kind);
    } catch (error) {
        // Analytics must never affect the app.
    }
}

function sendDailyUsageMetrics() {
    try {
        if (isDesktopTauri || Boolean(window.Capacitor) || !isAnalyticsEnabled()) return;
        if (typeof window.goatcounter?.count !== 'function') return; // not loaded: try again next time
        const today = getLocalDateKey(new Date());

        if (appStorage.getItem(USAGE_FEATURES_DAY_KEY) !== today) {
            const events = buildFeatureUsageEvents({
                'focus-mode': isFocusModeEnabled(),
                'payment-cycles': !!paymentCyclesEnabled,
                'notes': featureFlags?.notes === true,
                'rpg': featureFlags?.rpg === true,
                'floating-controls': featureFlags?.floatingCallControls === true,
                'daily-goal': Number(dailyGoal?.amount) > 0 || Number(dailyGoal?.minutes) > 0,
                'backup-done': !!appStorage.getItem('wtt_last_backup_at'),
                'session-automation': sessionAutomationSettings?.enabled === true,
                'payment-cycles-per-rate': !!paymentCyclesEnabled && Array.isArray(paymentCycles) && paymentCycles.some((cycle) => getPaymentCycleScopeNames(cycle).length > 0)
            });
            events.forEach((eventName) => trackEvent(eventName));
            appStorage.setItem(USAGE_FEATURES_DAY_KEY, today);
        }

        if (appStorage.getItem(USAGE_PROFILE_DAY_KEY) !== today) {
            let firstDay = appStorage.getItem(USAGE_FIRST_DAY_KEY);
            if (!firstDay) {
                const earliestCall = Array.isArray(calls) && calls.length
                    ? calls.map((call) => getLocalDateKey(getCallStartMs(call))).filter(Boolean).sort()[0]
                    : '';
                firstDay = earliestCall && earliestCall < today ? earliestCall : today;
                appStorage.setItem(USAGE_FIRST_DAY_KEY, firstDay);
            }
            buildProfileEvents({
                version: APP_VERSION,
                daysUsing: daysSinceKey(firstDay, today),
                rateCount: Array.isArray(rates) ? rates.length : 0,
                theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light'
            }).forEach((eventName) => trackEvent(eventName));
            appStorage.setItem(USAGE_PROFILE_DAY_KEY, today);
        }

        const pendingError = appStorage.getItem(USAGE_PENDING_ERROR_KEY);
        if (pendingError) {
            const errorName = buildErrorEvent(pendingError);
            if (errorName) trackEvent(errorName);
            appStorage.removeItem(USAGE_PENDING_ERROR_KEY);
        }

        const summary = buildDailyUsageSummary(
            calls,
            appStorage.getItem(USAGE_SUMMARY_DAY_KEY) || '',
            today,
            (call) => getLocalDateKey(getCallStartMs(call))
        );
        if (summary) {
            summary.events.forEach((eventName) => trackEvent(eventName));
            appStorage.setItem(USAGE_SUMMARY_DAY_KEY, summary.dayKey);
        }
    } catch (error) {
        // Analytics must never affect the app.
    }
}

function setupAnalyticsToggle() {
    const row = document.getElementById('analytics-setting-row');
    const toggle = document.getElementById('feature-analytics-toggle');
    if (!row || !toggle) return;
    if (isDesktopTauri || Boolean(window.Capacitor)) {
        row.style.display = 'none';
        return;
    }
    toggle.checked = isAnalyticsEnabled();
    toggle.addEventListener('change', () => {
        setAnalyticsEnabled(toggle.checked);
        showToast(toggle.checked
            ? 'Anonymous usage counts are on.'
            : 'Anonymous usage counts are off. Takes full effect on next reload.');
    });
}

function setupGoatCounterAnalytics() {
    if (isDesktopTauri || Boolean(window.Capacitor)) return;
    if (!isAnalyticsEnabled()) return;
    applyGoatCounterUrlOverrides();
    const siteCode = readGoatCounterSiteCode();
    if (!siteCode) return;
    loadGoatCounterScript(siteCode);
}

function registerGoatCounterDebugApi() {
    if (window.WTTGoatCounter) return;
    window.WTTGoatCounter = {
        setSiteCode(siteCode) {
            const safeCode = persistGoatCounterSiteCode(siteCode);
            if (!safeCode) {
                throw new Error('Invalid GoatCounter site code. Example: "untopo"');
            }
            loadGoatCounterScript(safeCode);
            return this.status();
        },
        status() {
            return {
                siteCode: readGoatCounterSiteCode(),
                activeInPage: !!document.getElementById(GOATCOUNTER_SCRIPT_ID)
            };
        }
    };
}

function getReleaseSpotlightSeenKey(version = APP_VERSION) {
    return `${RELEASE_SPOTLIGHT_SEEN_PREFIX}${normalizeVersionString(version)}`;
}

function hasSeenReleaseSpotlight(version = APP_VERSION) {
    try {
        return appStorage.getItem(getReleaseSpotlightSeenKey(version)) === '1';
    } catch {
        return false;
    }
}

function markReleaseSpotlightSeen(version = APP_VERSION) {
    try {
        appStorage.setItem(getReleaseSpotlightSeenKey(version), '1');
    } catch (error) {
        console.warn('Could not persist release spotlight state', error);
    }
}

function hideReleaseSpotlightBanner({ markSeen = true } = {}) {
    if (releaseSpotlightBannerEl && releaseSpotlightBannerEl.parentNode) {
        releaseSpotlightBannerEl.parentNode.removeChild(releaseSpotlightBannerEl);
    }
    releaseSpotlightBannerEl = null;
    if (markSeen) markReleaseSpotlightSeen(APP_VERSION);
}

function getCurrentReleaseEntry() {
    const currentVersion = normalizeVersionString(APP_VERSION);
    return CHANGELOG.find((entry) => normalizeVersionString(entry?.version) === currentVersion) || null;
}

function shouldShowReleaseSpotlightBanner() {
    if (isDesktopTauri || Boolean(window.Capacitor)) return false;
    if (isNativeAppShell()) return false;
    if (hasSeenReleaseSpotlight(APP_VERSION)) return false;
    const releaseEntry = getCurrentReleaseEntry();
    return !!releaseEntry;
}

// The banner shows one short line per change; "View details" has the full text.
function shortenReleaseChange(text, maxLength = 110) {
    let line = String(text || '').replace(/\s+/g, ' ').trim();
    const sentenceEnd = line.search(/[.!?](\s|$)/);
    if (sentenceEnd > 0) line = line.slice(0, sentenceEnd);
    if (line.length > maxLength) {
        const colon = line.indexOf(':');
        if (colon > 20 && colon <= maxLength) {
            line = line.slice(0, colon);
        } else {
            const cut = line.lastIndexOf(' ', maxLength - 1);
            line = `${line.slice(0, cut > 40 ? cut : maxLength).replace(/[,;:\s]+$/, '')}\u2026`;
        }
    }
    return line;
}

function renderReleaseSpotlightBanner() {
    if (releaseSpotlightBannerEl || !shouldShowReleaseSpotlightBanner()) return;
    const releaseEntry = getCurrentReleaseEntry();
    if (!releaseEntry) return;

    const topChanges = Array.isArray(releaseEntry.changes) ? releaseEntry.changes.slice(0, 3) : [];
    const summary = topChanges.length
        ? topChanges.map((change) => shortenReleaseChange(change)).filter(Boolean).join(' \u00B7 ')
        : 'This release includes improvements and fixes.';

    const wrapper = document.createElement('div');
    wrapper.className = 'release-spotlight-banner';
    wrapper.setAttribute('role', 'status');
    wrapper.setAttribute('aria-live', 'polite');
    wrapper.innerHTML = `
        <div class="release-spotlight-content">
            <div>
                <div class="release-spotlight-title">What's New in v${escapeHTML(normalizeVersionString(APP_VERSION))}</div>
                <p class="release-spotlight-text">${escapeHTML(summary)}</p>
                <div class="release-spotlight-actions">
                    <button type="button" class="release-spotlight-btn release-spotlight-btn-primary" data-release-action="details">View details</button>
                    <button type="button" class="release-spotlight-btn release-spotlight-btn-muted" data-release-action="dismiss">Got it</button>
                </div>
            </div>
            <button type="button" class="release-spotlight-close" aria-label="Close release notice" data-release-action="close">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    const handleAction = (action) => {
        if (action === 'details') {
            hideReleaseSpotlightBanner({ markSeen: true });
            openChangelogModal();
            return;
        }
        hideReleaseSpotlightBanner({ markSeen: true });
    };

    wrapper.querySelectorAll('[data-release-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
            handleAction(btn.getAttribute('data-release-action'));
        });
    });

    document.body.appendChild(wrapper);
    releaseSpotlightBannerEl = wrapper;
}

function scheduleReleaseSpotlightBanner() {
    if (!shouldShowReleaseSpotlightBanner()) return;
    window.setTimeout(() => {
        if (onboardingModal && ModalManager.isOpen(onboardingModal)) {
            window.setTimeout(() => renderReleaseSpotlightBanner(), 1400);
            return;
        }
        renderReleaseSpotlightBanner();
    }, 650);
}

async function pickNativeImportFile(mode) {
    if (!tauriInvoke) return null;
    const path = await tauriInvoke('pick_import_file', { fileKind: mode === 'csv' ? 'csv' : 'json' });
    if (!path) return null;
    const text = await tauriInvoke('read_text_file', { path });
    return {
        path,
        name: getFileNameFromPath(path),
        text: String(text || '')
    };
}

async function saveTextWithNativeDialog(fileKind, suggestedFileName, text) {
    if (!tauriInvoke) return false;
    const path = await tauriInvoke('pick_export_file', {
        defaultName: suggestedFileName,
        fileKind: fileKind === 'csv' ? 'csv' : 'json'
    });
    if (!path) return false;
    await tauriInvoke('write_text_file', { path, content: text });
    return true;
}

function getCurrentExportScope() {
    if (exportScopeRangeInput?.checked) return 'range';
    if (exportScopeDateInput?.checked) return 'date';
    if (exportScopeCurrentInput?.checked) return 'current';
    return 'all';
}

function getCurrentCallLogViewLabel() {
    const anchorDate = getCallLogAnchorDate();
    const todayDate = parseDateInput(getTodayDateString()) || new Date();
    if (callLogFilter === 'today') {
        return getDayStartMs(anchorDate) === getDayStartMs(todayDate)
            ? 'Today'
            : anchorDate.toLocaleDateString(DISPLAY_LOCALE, { month: 'short', day: 'numeric', year: 'numeric' });
    }
    if (callLogFilter === 'week') {
        const { start, end } = getCallLogRangeForFilter('week', anchorDate);
        const startLabel = start.toLocaleDateString(DISPLAY_LOCALE, { month: 'short', day: 'numeric' });
        const endLabel = addDays(end, -1).toLocaleDateString(DISPLAY_LOCALE, { month: 'short', day: 'numeric', year: 'numeric' });
        return `Week (${startLabel} - ${endLabel})`;
    }
    if (callLogFilter === 'month') {
        return anchorDate.toLocaleDateString(DISPLAY_LOCALE, { month: 'long', year: 'numeric' });
    }
    if (callLogFilter === 'date') {
        return `Date (${formatDateForInput(anchorDate)})`;
    }
    return 'Current View';
}

function getCallsForExportScope(scope, specificDateValue = '') {
    const storedCalls = readCallsFromStorage();
    if (scope === 'current') {
        return getFilteredCallsCached().map(normalizeCall);
    }
    if (scope === 'date') {
        const selectedDate = parseDateInput(specificDateValue);
        if (!selectedDate) return [];
        const startMs = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()).getTime();
        const endMs = startMs + (24 * 60 * 60 * 1000);
        return storedCalls.filter((call) => {
            const callStartMs = getCallStartMs(call);
            return callStartMs >= startMs && callStartMs < endMs;
        });
    }
    if (scope === 'range') {
        const startDate = parseDateInput(exportRangeStartInput?.value || '');
        const endDate = parseDateInput(exportRangeEndInput?.value || '');
        if (!startDate || !endDate) return [];
        const startMs = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime();
        const endMs = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() + 1).getTime();
        return storedCalls.filter((call) => {
            const callStartMs = getCallStartMs(call);
            return callStartMs >= startMs && callStartMs < endMs;
        });
    }
    return storedCalls;
}

function getExportFileDateSuffix() {
    return new Date().toISOString().slice(0, 10);
}

function getSelectedExportCsvFields() {
    return [
        { key: 'date', label: 'Call Date', enabled: !!exportFieldDate?.checked },
        { key: 'start', label: 'Start Time', enabled: !!exportFieldStart?.checked },
        { key: 'end', label: 'End Time', enabled: !!exportFieldEnd?.checked },
        { key: 'duration', label: 'Duration', enabled: !!exportFieldDuration?.checked },
        { key: 'rateName', label: 'Rate Name', enabled: !!exportFieldRateName?.checked },
        { key: 'rateAmount', label: 'Rate Amount', enabled: !!exportFieldRateAmount?.checked },
        { key: 'earnings', label: 'Earnings', enabled: !!exportFieldEarnings?.checked },
        { key: 'id', label: 'Call ID', enabled: !!exportFieldCallId?.checked }
    ];
}

async function exportCallsAsCsv(exportCalls) {
    const userTimeZone = getUserTimeZone();
    const selectedFields = getSelectedExportCsvFields().filter((field) => field.enabled);
    const csvRows = [
        selectedFields.map((field) => field.label)
    ];

    exportCalls
        .slice()
        .sort((a, b) => getCallStartMs(a) - getCallStartMs(b))
        .forEach((call) => {
            const start = formatCallDateTimeForExport(call.startTime, userTimeZone);
            const end = formatCallDateTimeForExport(call.endTime, userTimeZone);
            const valueMap = {
                date: start.date,
                start: start.time,
                end: end.time,
                duration: msToHMS(Number(call.duration) || 0),
                rateName: call.rateName || '',
                rateAmount: Number(call.rate || 0).toFixed(2),
                earnings: Number(getCallEarnings(call) || 0).toFixed(2),
                id: call.id || ''
            };
            csvRows.push(selectedFields.map((field) => valueMap[field.key] ?? ''));
        });

    const csvText = csvRows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const fileName = `work-time-tracker-call-log-${getExportFileDateSuffix()}.csv`;
    if (tauriInvoke) {
        return saveTextWithNativeDialog('csv', fileName, csvText);
    }
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, fileName);
    return true;
}

// ---- Data protection (web only): persistent storage and backup reminder ----------
// The web version keeps everything in this browser. Two safety nets:
//  1) ask the browser to mark our storage as persistent, so it is not cleared when space runs low;
//  2) remind the user, gently and rarely, to export a backup file.
// Nothing here reads, changes, or deletes calls, rates, goals, or any other saved data.
const LAST_BACKUP_KEY = 'wtt_last_backup_at';
const BACKUP_REMINDER_SNOOZE_KEY = 'wtt_backup_reminder_snooze_until';
const BACKUP_REMINDER_OFF_KEY = 'wtt_backup_reminder_off';
const PERSIST_ATTEMPTS_KEY = 'wtt_persist_attempts';
const BACKUP_REMINDER_AFTER_MS = 14 * 24 * 60 * 60 * 1000;
const BACKUP_REMINDER_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const BACKUP_REMINDER_MIN_CALLS = 10;
const PERSIST_MAX_ATTEMPTS = 3;
let persistentStorageRequestedThisSession = false;

function readSafetySetting(key) {
    try {
        return appStorage.getItem(key);
    } catch (error) {
        return null;
    }
}

function writeSafetySetting(key, value) {
    try {
        appStorage.setItem(key, String(value));
    } catch (error) {
        // These are conveniences only; never interrupt the user if they cannot be saved.
    }
}

function readSafetyNumber(key) {
    const value = Number(readSafetySetting(key));
    return Number.isFinite(value) ? value : 0;
}

function hideBackupReminder() {
    const banner = document.getElementById('backup-reminder-banner');
    if (banner) banner.classList.add('hidden');
}

function updateLastBackupLine() {
    const el = document.getElementById('data-hub-last-backup');
    const age = describeBackupAge(readSafetyNumber(LAST_BACKUP_KEY), Date.now());
    if (el) el.textContent = `Last full backup: ${age}`;
    const settingsEl = document.getElementById('settings-last-backup');
    if (settingsEl) settingsEl.textContent = age;
}

function setupSettingsPage() {
    updateLastBackupLine();
    const exportBtn = document.getElementById('settings-export-backup-btn');
    if (exportBtn) exportBtn.addEventListener('click', () => openExportOptionsModal('json'));
    const toggle = document.getElementById('settings-toggle');
    if (toggle) toggle.addEventListener('click', updateLastBackupLine);
    const links = Array.from(document.querySelectorAll('[data-st-link]'));
    if (!links.length) return;
    const setActive = (id) => links.forEach((a) => a.classList.toggle('active', a.dataset.stLink === id));
    let lockUntil = 0;
    links.forEach((a) => a.addEventListener('click', (event) => {
        event.preventDefault();
        lockUntil = Date.now() + 900;
        const target = document.getElementById(a.dataset.stLink);
        if (!target) return;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActive(a.dataset.stLink);
    }));
    if (typeof IntersectionObserver !== 'function') return;
    const observer = new IntersectionObserver((entries) => {
        if (Date.now() < lockUntil) return;
        const visible = entries.filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
    }, { rootMargin: '-10% 0px -70% 0px' });
    links.forEach((a) => {
        const section = document.getElementById(a.dataset.stLink);
        if (section) observer.observe(section);
    });
}

function markBackupCompleted() {
    writeSafetySetting(LAST_BACKUP_KEY, Date.now());
    hideBackupReminder();
    updateLastBackupLine();
}

async function requestPersistentStorageOnce() {
    if (persistentStorageRequestedThisSession || isNativeAppShell()) return;
    persistentStorageRequestedThisSession = true;
    try {
        const storage = navigator.storage;
        if (!storage || typeof storage.persist !== 'function' || typeof storage.persisted !== 'function') return;
        if (await storage.persisted()) return;
        const attempts = readSafetyNumber(PERSIST_ATTEMPTS_KEY);
        if (attempts >= PERSIST_MAX_ATTEMPTS) return;
        writeSafetySetting(PERSIST_ATTEMPTS_KEY, attempts + 1);
        await storage.persist();
    } catch (error) {
        // Not supported or refused: the app keeps working exactly as before.
    }
}


// ---- Data recovery -------------------------------------------------------------
// A damaged saved value never wipes the rest. Before anything is overwritten or erased, a
// copy of the original text is kept here until the person downloads or removes it.
const RECOVERY_SNAPSHOT_KEY = 'wtt_recovery_snapshot_v1';
const RECOVERY_SUPPORT_EMAIL = 'worktimetrackertool@gmail.com';
let activeRecoverySnapshot = null;

function captureAllStoredData() {
    const raw = {};
    try {
        const total = Number(appStorage.length) || 0;
        for (let i = 0; i < total; i += 1) {
            const key = appStorage.key(i);
            if (!key || key === RECOVERY_SNAPSHOT_KEY) continue;
            const value = appStorage.getItem(key);
            if (value !== null) raw[key] = value;
        }
    } catch (error) {
        console.warn('Could not read all saved data for a recovery copy', error);
    }
    return raw;
}

// Keeps the copy in memory (so it can always be downloaded while the page is open) and, when
// there is room, in the browser. Returns true only when it was stored in the browser.
function saveRecoverySnapshot(snapshot) {
    try {
        const previous = JSON.parse(appStorage.getItem(RECOVERY_SNAPSHOT_KEY) || 'null');
        if (isRecoverySnapshot(previous)) {
            const alreadyKept = JSON.stringify(previous.raw) === JSON.stringify(snapshot.raw);
            if (!alreadyKept) snapshot.older = [{ ...previous, older: undefined }];
            else snapshot.downloaded = previous.downloaded === true;
        }
    } catch (error) {
        // an unreadable older copy is simply not carried over
    }
    activeRecoverySnapshot = snapshot;
    try {
        appStorage.setItem(RECOVERY_SNAPSHOT_KEY, JSON.stringify(snapshot));
        return true;
    } catch (error) {
        console.warn('Could not store the recovery copy in the browser', error);
        return false;
    }
}

function loadRecoverySnapshot() {
    if (activeRecoverySnapshot) return activeRecoverySnapshot;
    try {
        const parsed = JSON.parse(appStorage.getItem(RECOVERY_SNAPSHOT_KEY) || 'null');
        activeRecoverySnapshot = isRecoverySnapshot(parsed) ? parsed : null;
    } catch (error) {
        activeRecoverySnapshot = null;
    }
    return activeRecoverySnapshot;
}

function removeRecoverySnapshot() {
    activeRecoverySnapshot = null;
    try { appStorage.removeItem(RECOVERY_SNAPSHOT_KEY); } catch (error) { /* ignore */ }
    renderRecoveryBanner();
}

function downloadRecoveryFile() {
    const snapshot = loadRecoverySnapshot();
    const file = buildRecoveryFile(snapshot);
    if (!file) return;
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlob(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }), `wtt-recovery-${stamp}.json`);
    snapshot.downloaded = true;
    try { appStorage.setItem(RECOVERY_SNAPSHOT_KEY, JSON.stringify(snapshot)); } catch (error) { /* ignore */ }
    renderRecoveryBanner();
}

// Puts every saved value back exactly as it was in the copy, then reloads.
function restoreFromRecoverySnapshot() {
    const snapshot = loadRecoverySnapshot();
    if (!isRestorableSnapshot(snapshot)) return;
    try {
        Object.keys(snapshot.raw).forEach((key) => {
            if (key !== RECOVERY_SNAPSHOT_KEY) appStorage.setItem(key, snapshot.raw[key]);
        });
        appStorage.removeItem(RECOVERY_SNAPSHOT_KEY);
    } catch (error) {
        console.error('Restore failed', error);
        showToast('Could not restore. Download the recovery file instead.');
        return;
    }
    window.location.reload();
}

let recoveryBannerHiddenThisSession = false;
function renderRecoveryBanner() {
    const banner = document.getElementById('data-recovery-banner');
    if (!banner) return;
    const snapshot = loadRecoverySnapshot();
    if (!snapshot || recoveryBannerHiddenThisSession) {
        banner.classList.add('hidden');
        return;
    }
    banner.classList.remove('hidden');
    const text = document.getElementById('data-recovery-text');
    if (text) text.textContent = describeRecovery(snapshot);
    const restoreBtn = document.getElementById('data-recovery-restore-btn');
    if (restoreBtn) restoreBtn.classList.toggle('hidden', !isRestorableSnapshot(snapshot));
    const removeBtn = document.getElementById('data-recovery-remove-btn');
    if (removeBtn) removeBtn.classList.toggle('hidden', snapshot.downloaded !== true && !isRestorableSnapshot(snapshot));
    const mail = document.getElementById('data-recovery-help-link');
    if (mail) mail.href = `mailto:${RECOVERY_SUPPORT_EMAIL}?subject=${encodeURIComponent('Work Time Tracker: recovering my data')}`;
}

function setupRecoveryBanner() {
    document.getElementById('data-recovery-download-btn')?.addEventListener('click', downloadRecoveryFile);
    document.getElementById('data-recovery-restore-btn')?.addEventListener('click', restoreFromRecoverySnapshot);
    document.getElementById('data-recovery-remove-btn')?.addEventListener('click', removeRecoverySnapshot);
    document.getElementById('data-recovery-later-btn')?.addEventListener('click', () => {
        recoveryBannerHiddenThisSession = true;
        renderRecoveryBanner();
    });
    renderRecoveryBanner();
}

function shouldShowBackupReminder() {
    if (isNativeAppShell()) return false;
    if (readSafetySetting(BACKUP_REMINDER_OFF_KEY) === '1') return false;
    if (!Array.isArray(calls) || calls.length < BACKUP_REMINDER_MIN_CALLS) return false;
    const now = Date.now();
    if (now < readSafetyNumber(BACKUP_REMINDER_SNOOZE_KEY)) return false;
    return now - readSafetyNumber(LAST_BACKUP_KEY) >= BACKUP_REMINDER_AFTER_MS;
}

// Called right after a call is saved: the best moment to ask the browser to keep our data.
// (The reminder itself is not shown here, so it never covers the "Call saved / Undo" strip.)
function afterCallSavedSafetyChecks() {
    void requestPersistentStorageOnce();
}

// Shown a moment after the app opens, never over What's New and never during a live call.
function maybeShowBackupReminderOnLoad() {
    if (!shouldShowBackupReminder()) return;
    if (releaseSpotlightBannerEl && document.body.contains(releaseSpotlightBannerEl)) return;
    if (typeof LiveCallSession !== 'undefined' && LiveCallSession.isActive && LiveCallSession.isActive()) return;
    const banner = document.getElementById('backup-reminder-banner');
    if (!banner) return;
    const countEl = document.getElementById('backup-reminder-count');
    if (countEl) countEl.textContent = `${calls.length.toLocaleString('en-US')}`;
    banner.classList.remove('hidden');
    trackEvent('backup-reminder/shown');
}

function setupBackupReminderBanner() {
    const nowBtn = document.getElementById('backup-reminder-now-btn');
    const laterBtn = document.getElementById('backup-reminder-later-btn');
    const offBtn = document.getElementById('backup-reminder-off-btn');
    if (nowBtn) {
        nowBtn.addEventListener('click', () => {
            trackEvent('backup-reminder/now');
            hideBackupReminder();
            writeSafetySetting(BACKUP_REMINDER_SNOOZE_KEY, Date.now() + BACKUP_REMINDER_SNOOZE_MS);
            openExportOptionsModal('json');
        });
    }
    if (laterBtn) {
        laterBtn.addEventListener('click', () => {
            trackEvent('backup-reminder/later');
            writeSafetySetting(BACKUP_REMINDER_SNOOZE_KEY, Date.now() + BACKUP_REMINDER_SNOOZE_MS);
            hideBackupReminder();
        });
    }
    if (offBtn) {
        offBtn.addEventListener('click', () => {
            trackEvent('backup-reminder/off');
            writeSafetySetting(BACKUP_REMINDER_OFF_KEY, '1');
            hideBackupReminder();
            showToast('Backup reminders turned off. You can still export a backup any time from Settings.');
        });
    }
}

function getCurrentBackupProgress() {
    try {
        computeTotalXp(calls); // refreshes the highest-level floor before it is saved
        flushPendingStorageWrites();
        return buildBackupProgress(getRpgProgressState(), getAchievementState(), getSessionRpgStatsState());
    } catch (e) {
        return buildBackupProgress({}, {}, {});
    }
}

async function exportCallsAsJson(exportCalls) {
    const exportCallsClone = exportCalls.map((call) => ({ ...call }));
    try {
        const flags = loadFeatureFlags();
        if (!flags.notes) {
            exportCallsClone.forEach((call) => { delete call.notes; });
        }
    } catch (e) {}

    const data = {
        calls: exportCallsClone,
        rates: rates,
        dailyGoal: dailyGoal,
        paymentCyclesEnabled: paymentCyclesEnabled,
        paymentCycles: paymentCycles,
        // Backup format 2: finished sessions and portable settings travel with the backup.
        backupVersion: BACKUP_FORMAT_VERSION,
        exportedAt: new Date().toISOString(),
        sessionHistory: normalizeSessionHistoryEntries(sessionHistoryEntries),
        settings: buildBackupSettings((key) => appStorage.getItem(key)),
        // RPG level, XP rewards and achievements cannot be rebuilt from calls, so they travel too.
        progress: getCurrentBackupProgress()
    };
    const jsonText = JSON.stringify(data, null, 2);
    const fileName = `work-time-tracker-data-${getExportFileDateSuffix()}.json`;
    if (tauriInvoke) {
        return saveTextWithNativeDialog('json', fileName, jsonText);
    }
    const blob = new Blob([jsonText], { type: 'application/json' });
    downloadBlob(blob, fileName);
    return true;
}

function openDataHubModal() {
    updateLastBackupLine();
    ModalManager.open(dataHubModal, { focusSelector: '#data-hub-export-json-btn' });
}

function closeDataHubModal() {
    if (dataHubModal) ModalManager.close(dataHubModal);
}

async function processImportedText(fileName, text) {
    const lowerName = String(fileName || '').toLowerCase();
    try {
        const expectedMode = pendingImportMode;
        const isCsv = lowerName.endsWith('.csv');
        const isJson = lowerName.endsWith('.json');
        if (expectedMode === 'csv' && !isCsv) {
            throw new Error('Please choose a CSV call log file.');
        }
        if (expectedMode === 'json' && !isJson) {
            throw new Error('Please choose a JSON backup file.');
        }
        if (isCsv) {
            const csvImportData = parseCsvImportFile(text);
            closeDataHubModal();
            openCsvImportPreviewModal(csvImportData);
        } else {
            closeDataHubModal();
            const importedData = JSON.parse(String(text || ''));
            importJsonBackup(importedData);
        }
    } catch (error) {
        showAlertModal('Import Failed', String(error?.message || '').includes('choose a')
            ? String(error.message)
            : lowerName.endsWith('.csv')
                ? 'Failed to parse the CSV file. Please check the file format and required columns.'
                : 'Failed to import file. Please ensure it is a valid JSON file from this app.');
        console.error('Import error:', error);
        trackErrorOnce(lowerName.endsWith('.csv') ? 'import-csv' : 'import-json');
    } finally {
        pendingImportMode = null;
        if (importFile) importFile.value = '';
    }
}

async function openImportFilePicker(mode) {
    pendingImportMode = mode;
    if (tauriInvoke) {
        const nativeFile = await pickNativeImportFile(mode);
        if (!nativeFile) {
            pendingImportMode = null;
            return;
        }
        await processImportedText(nativeFile.name, nativeFile.text);
        return;
    }
    if (!importFile) return;
    if (mode === 'json') {
        importFile.accept = '.json,application/json';
    } else {
        importFile.accept = '.csv,text/csv';
    }
    importFile.value = '';
    importFile.click();
}

function refreshExportOptionsModalState() {
    if (!exportSpecificDateInput) return;
    const scope = getCurrentExportScope();
    exportSpecificDateInput.disabled = scope !== 'date';
    if (exportRangeStartInput) exportRangeStartInput.disabled = scope !== 'range';
    if (exportRangeEndInput) exportRangeEndInput.disabled = scope !== 'range';
    if (scope === 'date' && !exportSpecificDateInput.value) {
        exportSpecificDateInput.value = statsDatePicker?.value || getTodayDateString();
    }
    if (scope === 'range') {
        if (exportRangeStartInput && !exportRangeStartInput.value) exportRangeStartInput.value = statsDatePicker?.value || getTodayDateString();
        if (exportRangeEndInput && !exportRangeEndInput.value) exportRangeEndInput.value = statsDatePicker?.value || getTodayDateString();
    }
    if (exportCurrentViewLabel) {
        exportCurrentViewLabel.textContent = `Use the same calls shown by your current ${getCurrentCallLogViewLabel()} filter.`;
    }
    if (exportFieldsCard) {
        exportFieldsCard.style.display = pendingExportFormat === 'csv' ? '' : 'none';
    }
    if (exportOptionsWarning) {
        exportOptionsWarning.style.display = 'none';
        exportOptionsWarning.textContent = '';
    }
}

function openExportOptionsModal(format) {
    pendingExportFormat = format === 'csv' ? 'csv' : 'json';
    closeDataHubModal();
    if (exportOptionsTitle) {
        exportOptionsTitle.innerHTML = pendingExportFormat === 'csv'
            ? '<i class="fas fa-file-csv text-emerald-500 mr-2"></i>Export Call Log CSV'
            : '<i class="fas fa-download text-green-500 mr-2"></i>Export Backup JSON';
    }
    if (exportOptionsDescription) {
        exportOptionsDescription.textContent = pendingExportFormat === 'csv'
            ? 'Choose how much call history you want to export into a spreadsheet-friendly CSV.'
            : 'Choose how much call history you want to include in the backup JSON. Rates and settings are still included.';
    }
    if (confirmExportOptionsBtn) {
        confirmExportOptionsBtn.textContent = pendingExportFormat === 'csv' ? 'Export CSV' : 'Export JSON';
    }
    if (exportScopeAllInput) exportScopeAllInput.checked = true;
    if (exportScopeCurrentInput) exportScopeCurrentInput.checked = false;
    if (exportScopeDateInput) exportScopeDateInput.checked = false;
    if (exportScopeRangeInput) exportScopeRangeInput.checked = false;
    if (exportSpecificDateInput) {
        exportSpecificDateInput.max = getTodayDateString();
        exportSpecificDateInput.value = statsDatePicker?.value || getTodayDateString();
    }
    if (exportRangeStartInput) {
        exportRangeStartInput.max = getTodayDateString();
        exportRangeStartInput.value = statsDatePicker?.value || getTodayDateString();
    }
    if (exportRangeEndInput) {
        exportRangeEndInput.max = getTodayDateString();
        exportRangeEndInput.value = statsDatePicker?.value || getTodayDateString();
    }
    [exportFieldDate, exportFieldStart, exportFieldEnd, exportFieldDuration, exportFieldRateName, exportFieldRateAmount, exportFieldEarnings, exportFieldCallId]
        .filter(Boolean)
        .forEach((checkbox) => { checkbox.checked = true; });
    refreshExportOptionsModalState();
    ModalManager.open(exportOptionsModal, { focusSelector: '#confirm-export-options-btn' });
}

function closeExportOptionsModal() {
    if (exportOptionsModal) ModalManager.close(exportOptionsModal);
    pendingExportFormat = null;
    if (exportOptionsWarning) {
        exportOptionsWarning.style.display = 'none';
        exportOptionsWarning.textContent = '';
    }
}

async function confirmExportOptions() {
    const scope = getCurrentExportScope();
    const specificDateValue = exportSpecificDateInput?.value || '';
    const exportCalls = getCallsForExportScope(scope, specificDateValue);
    const selectedCsvFields = getSelectedExportCsvFields().filter((field) => field.enabled);

    if (scope === 'date' && !parseDateInput(specificDateValue)) {
        if (exportOptionsWarning) {
            exportOptionsWarning.style.display = '';
            exportOptionsWarning.textContent = 'Choose a valid specific date before exporting.';
        }
        return;
    }
    if (scope === 'range') {
        const startDate = parseDateInput(exportRangeStartInput?.value || '');
        const endDate = parseDateInput(exportRangeEndInput?.value || '');
        if (!startDate || !endDate) {
            if (exportOptionsWarning) {
                exportOptionsWarning.style.display = '';
                exportOptionsWarning.textContent = 'Choose a valid start and end date for the custom range.';
            }
            return;
        }
        if (endDate < startDate) {
            if (exportOptionsWarning) {
                exportOptionsWarning.style.display = '';
                exportOptionsWarning.textContent = 'Custom range end date cannot be before the start date.';
            }
            return;
        }
    }

    if (pendingExportFormat === 'csv' && exportCalls.length === 0) {
        if (exportOptionsWarning) {
            exportOptionsWarning.style.display = '';
            exportOptionsWarning.textContent = 'There are no calls in the selected scope to export as CSV.';
        }
        return;
    }
    if (pendingExportFormat === 'csv' && selectedCsvFields.length === 0) {
        if (exportOptionsWarning) {
            exportOptionsWarning.style.display = '';
            exportOptionsWarning.textContent = 'Choose at least one CSV field to export.';
        }
        return;
    }

    if (pendingExportFormat === 'csv') {
        const didExport = await exportCallsAsCsv(exportCalls);
        if (!didExport) return;
        showToast(`Call Log CSV exported with ${exportCalls.length} call${exportCalls.length === 1 ? '' : 's'}.`);
    } else {
        const didExport = await exportCallsAsJson(exportCalls);
        if (!didExport) return;
        // Only a backup of every call counts as "backed up" (a date-range export does not).
        if (Array.isArray(calls) && exportCalls.length >= calls.length) markBackupCompleted();
        showToast(`Backup JSON exported with ${exportCalls.length} call${exportCalls.length === 1 ? '' : 's'} in scope.`);
    }

    closeExportOptionsModal();
}

    // Global variables
    const startCallBtn = document.getElementById('start-call-btn');
    const endCallBtn = document.getElementById('end-call-btn');
    const floatingCallControls = document.getElementById('floating-call-controls');
    const floatingCallDock = document.getElementById('floating-call-dock');
    const floatingDockDragHandle = document.getElementById('floating-dock-drag-handle');
    const floatingDockMiniBtn = document.getElementById('floating-dock-mini-btn');
    const floatingDockMiniIcon = document.getElementById('floating-dock-mini-icon');
    const floatingStartCallBtn = document.getElementById('floating-start-call-btn');
    const floatingEndCallBtn = document.getElementById('floating-end-call-btn');
    const floatingSecondaryActionBtn = document.getElementById('floating-secondary-action-btn');
    const floatingSecondaryActionIcon = document.getElementById('floating-secondary-action-icon');
    const floatingSecondaryActionLabel = document.getElementById('floating-secondary-action-label');
    const floatingActiveCard = document.getElementById('floating-active-card');
    const floatingActiveRate = document.getElementById('floating-active-rate');
    const floatingActiveTimer = document.getElementById('floating-active-timer');
    const floatingActiveEarnings = document.getElementById('floating-active-earnings');
    const floatingActiveAdjustControls = document.getElementById('floating-active-adjust-controls');
    const floatingMinusSecondBtn = document.getElementById('floating-minus-second-btn');
    const floatingPlusSecondBtn = document.getElementById('floating-plus-second-btn');
    const callControlsCard = document.getElementById('call-controls-card');
    const liveCallInfo = document.getElementById('live-call-info');
    const liveCallTimerDisplay = document.getElementById('live-call-timer');
    const liveCallEarningsDisplay = document.getElementById('live-call-earnings');
    const liveCallNotesInput = document.getElementById('live-call-notes');
    const focusWorkstrip = document.getElementById('focus-workstrip');
    const focusWorkstripStatus = document.getElementById('focus-workstrip-status');
    const focusWorkstripRate = document.getElementById('focus-workstrip-rate');
    const focusWorkstripTimer = document.getElementById('focus-workstrip-timer');
    const focusWorkstripPlusSecondBtn = document.getElementById('focus-workstrip-plus-second-btn');
    const focusWorkstripMinusSecondBtn = document.getElementById('focus-workstrip-minus-second-btn');
    const focusWorkstripTimerAdjust = document.querySelector('.focus-workstrip-timer-adjust');
    const focusWorkstripEarnings = document.getElementById('focus-workstrip-earnings');
    const focusWorkstripSession = document.getElementById('focus-workstrip-session');
    const focusWorkstripReminder = document.getElementById('focus-workstrip-reminder');
    const focusWorkstripGoalProgress = document.getElementById('focus-workstrip-goal-progress');
    const focusWorkstripGoalBar = document.getElementById('focus-workstrip-goal-bar');
    const focusWorkstripGoalSummary = document.getElementById('focus-workstrip-goal-summary');
    const appSidebarToggleBtn = document.getElementById('app-sidebar-toggle-btn');
    const workstripAddCallBtn = document.getElementById('workstrip-add-call-btn');
    const workstripStartCallBtn = document.getElementById('workstrip-start-call-btn');
    const workstripEndCallBtn = document.getElementById('workstrip-end-call-btn');
    const workstripSessionToggleBtn = document.getElementById('workstrip-session-toggle-btn');
    const workstripSessionPauseBtn = document.getElementById('workstrip-session-pause-btn');
    const appNavButtons = Array.from(document.querySelectorAll('[data-app-nav]'));
    const appViewSections = Array.from(document.querySelectorAll('[data-app-view]'));
    const openPaymentCyclesSettingsBtn = document.getElementById('open-payment-cycles-settings-btn');
    const sidebarAppVersionLabel = document.getElementById('sidebar-app-version');
    const mobileAppVersionLabel = document.getElementById('mobile-app-version');
    const mobileSettingsOpenBtn = document.getElementById('mobile-settings-open-btn');
    const sidebarDonateBtn = document.getElementById('sidebar-donate-btn');
    const resourcesCatalog = document.getElementById('resources-catalog');
    const resourcesActiveGrid = document.getElementById('resources-active-grid');
    const resourcesEmptyState = document.getElementById('resources-empty-state');
    const resourcesActiveCount = document.getElementById('resources-active-count');
    const mobileDonateBtn = document.getElementById('mobile-donate-btn');
    const postCallReviewStrip = document.getElementById('post-call-review-strip');
    const postCallReviewSummary = document.getElementById('post-call-review-summary');
    const postCallUndoBtn = document.getElementById('post-call-undo-btn');
    const postCallEditBtn = document.getElementById('post-call-edit-btn');
    const postCallDismissBtn = document.getElementById('post-call-dismiss-btn');
    const liveCallMinusSecondBtn = document.getElementById('live-call-minus-second-btn');
    const liveCallPlusSecondBtn = document.getElementById('live-call-plus-second-btn');
    const callLogTableBody = document.getElementById('call-log');
    const callLogMobileList = document.getElementById('call-log-mobile');
    const callLogSortableHeaders = Array.from(document.querySelectorAll('.call-log-sortable[data-sort-key]'));
    const callLogScrollContainer = callLogTableBody?.closest('.scrollable-table') || null;
    const callLogSearchInput = document.getElementById('call-log-search');
    const callLogRateFilterSelect = document.getElementById('call-log-rate-filter');
    const callLogResetViewBtn = document.getElementById('call-log-reset-view');
    const callLogResultsSummary = document.getElementById('call-log-results-summary');
    const callLogDatePicker = document.getElementById('call-log-date-picker');
    const callLogPrevPeriodBtn = document.getElementById('call-log-prev-period-btn');
    const callLogNextPeriodBtn = document.getElementById('call-log-next-period-btn');
    let floatingVisibilityObserver = null;
    let observedFloatingPrimaryButton = null;
    let callControlsVisibleInViewport = false;
    let activeCallButtonVisibleInViewport = false;
    const totalMinutesDisplay = document.getElementById('total-minutes');
    const totalEarningsDisplay = document.getElementById('total-earnings');
    const rateSelect = document.getElementById('select-call-rate');
    const ratesList = document.getElementById('rates-list');
    const addCallBtn = document.getElementById('add-call-btn');
    const callModal = document.getElementById('call-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const callForm = document.getElementById('call-form');
    const cancelCallBtn = document.getElementById('cancel-call');
    const callDateInput = document.getElementById('call-date');
    const callStartTimeInput = document.getElementById('call-start-time');
    const callEndTimeInput = document.getElementById('call-end-time');
    const callRateSelect = document.getElementById('call-rate');
    const callDurationInput = document.getElementById('call-duration');
    const callNotesInput = document.getElementById('call-notes');
    const darkToggleBtn = document.getElementById('dark-toggle');
    const themeToggleLabel = document.getElementById('theme-toggle-label');
    const mobileThemeToggleBtn = document.getElementById('mobile-theme-toggle-btn');
    const mobileThemeToggleLabel = document.getElementById('mobile-theme-toggle-label');
    const showRateAddBtn = document.getElementById('show-rate-add');
    const rateForm = document.getElementById('rate-form');
    const cancelRateAddBtn = document.getElementById('cancel-rate-add');
    const settingsToggleBtn = document.getElementById('settings-toggle');
    const footerCollapsiblePanels = Array.from(document.querySelectorAll('.app-footer-collapsible[data-footer-collapsible]'));
    const settingsView = document.getElementById('view-settings');
    const openDataHubBtn = document.getElementById('open-data-hub-btn');
    const exportDataBtn = document.getElementById('export-data');
    const exportCallLogCsvBtn = document.getElementById('export-call-log-csv');
    const dataHubModal = document.getElementById('data-hub-modal');
    const closeDataHubModalBtn = document.getElementById('close-data-hub-modal');
    const doneDataHubBtn = document.getElementById('done-data-hub-btn');
    const dataHubExportJsonBtn = document.getElementById('data-hub-export-json-btn');
    const dataHubImportJsonBtn = document.getElementById('data-hub-import-json-btn');
    const dataHubExportCsvBtn = document.getElementById('data-hub-export-csv-btn');
    const dataHubImportCsvBtn = document.getElementById('data-hub-import-csv-btn');
    const exportOptionsModal = document.getElementById('export-options-modal');
    const closeExportOptionsModalBtn = document.getElementById('close-export-options-modal');
    const cancelExportOptionsBtn = document.getElementById('cancel-export-options-btn');
    const confirmExportOptionsBtn = document.getElementById('confirm-export-options-btn');
    const exportOptionsTitle = document.getElementById('export-options-title');
    const exportOptionsDescription = document.getElementById('export-options-description');
    const exportOptionsWarning = document.getElementById('export-options-warning');
    const exportCurrentViewLabel = document.getElementById('export-current-view-label');
    const exportSpecificDateInput = document.getElementById('export-specific-date');
    const exportRangeStartInput = document.getElementById('export-range-start');
    const exportRangeEndInput = document.getElementById('export-range-end');
    const exportScopeAllInput = document.getElementById('export-scope-all');
    const exportScopeCurrentInput = document.getElementById('export-scope-current');
    const exportScopeDateInput = document.getElementById('export-scope-date');
    const exportScopeRangeInput = document.getElementById('export-scope-range');
    const exportFieldsCard = document.getElementById('export-fields-card');
    const exportFieldDate = document.getElementById('export-field-date');
    const exportFieldStart = document.getElementById('export-field-start');
    const exportFieldEnd = document.getElementById('export-field-end');
    const exportFieldDuration = document.getElementById('export-field-duration');
    const exportFieldRateName = document.getElementById('export-field-rate-name');
    const exportFieldRateAmount = document.getElementById('export-field-rate-amount');
    const exportFieldEarnings = document.getElementById('export-field-earnings');
    const exportFieldCallId = document.getElementById('export-field-call-id');
    const importFile = document.getElementById('import-file');
    const csvImportPreviewModal = document.getElementById('csv-import-preview-modal');
    const closeCsvImportPreviewModalBtn = document.getElementById('close-csv-import-preview-modal');
    const cancelCsvImportPreviewBtn = document.getElementById('cancel-csv-import-preview-btn');
    const confirmCsvImportBtn = document.getElementById('confirm-csv-import-btn');
    const csvImportSummary = document.getElementById('csv-import-summary');
    const csvImportPreviewBody = document.getElementById('csv-import-preview-body');
    const csvImportDateColumnSelect = document.getElementById('csv-import-date-column');
    const csvImportStartColumnSelect = document.getElementById('csv-import-start-column');
    const csvImportEndColumnSelect = document.getElementById('csv-import-end-column');
    const csvImportDurationColumnSelect = document.getElementById('csv-import-duration-column');
    const csvImportRateColumnSelect = document.getElementById('csv-import-rate-column');
    const csvImportMappingWarning = document.getElementById('csv-import-mapping-warning');
    const csvImportPreviewMeta = document.getElementById('csv-import-preview-meta');
    const csvFilterAllBtn = document.getElementById('csv-filter-all');
    const csvFilterReadyBtn = document.getElementById('csv-filter-ready');
    const csvFilterDuplicateBtn = document.getElementById('csv-filter-duplicate');
    const csvFilterInvalidBtn = document.getElementById('csv-filter-invalid');
    const csvSelectReadyBtn = document.getElementById('csv-select-ready');
    const csvClearSelectedBtn = document.getElementById('csv-clear-selected');
    const csvImportRateSelect = document.getElementById('csv-import-rate-select');
    const csvImportOverrideRateToggle = document.getElementById('csv-import-override-rate');
    const csvImportRequireRateToggle = document.getElementById('csv-import-require-rate');
    const csvImportWarning = document.getElementById('csv-import-warning');
    const resetCallsBtn = document.getElementById('reset-calls');
    const resetAllBtn = document.getElementById('reset-all');
    const statsDatePicker = document.getElementById('stats-date-picker');
    const statsPrevDayBtn = document.getElementById('stats-prev-day-btn');
    const statsNextDayBtn = document.getElementById('stats-next-day-btn');
    const currentDateBtn = document.getElementById('current-date-btn');
    const statsSnapshotHeading = document.getElementById('stats-snapshot-heading');
    const avgDurationDisplay = document.getElementById('avg-duration');
    const avgDurationDeltaDisplay = document.getElementById('avg-duration-delta');
    const todayEarningsTitleDisplay = document.getElementById('today-earnings-title');
    const todayEarningsDisplay = document.getElementById('today-earnings');
    const todayEarningsDeltaDisplay = document.getElementById('today-earnings-delta');
    const goalEstimateDisplay = document.getElementById('goal-estimate');
    const goalEstimateDeltaDisplay = document.getElementById('goal-estimate-delta');
    const rhythmAvgGapDisplay = document.getElementById('rhythm-avg-gap');
    const rhythmFastestGapDisplay = document.getElementById('rhythm-fastest-gap');
    const rhythmVsPreviousDayDisplay = document.getElementById('rhythm-vs-previous-day');
    const hourlyHeatmapGrid = document.getElementById('hourly-heatmap-grid');
    const hourlyHeatmapSummary = document.getElementById('hourly-heatmap-summary');
    const hourlyHeatmapTopHours = document.getElementById('hourly-heatmap-top-hours');
    const hourlyHeatmapPrevBtn = document.getElementById('hourly-heatmap-prev-btn');
    const hourlyHeatmapNextBtn = document.getElementById('hourly-heatmap-next-btn');
    const hourlyHeatmapRangeLabel = document.getElementById('hourly-heatmap-range-label');
    const hourlyHeatmapSummaryInline = document.getElementById('hourly-heatmap-summary-inline');
    const trendAnalyticsGrid = document.getElementById('trend-analytics-grid');
    const patternsPanelSummary = document.getElementById('patterns-panel-summary');
    const hourlyHeatmapCard = document.getElementById('hourly-heatmap-card');
    const hourlyHeatmapMetricToggle = document.getElementById('hourly-heatmap-metric-toggle');
    const trendCard = document.getElementById('trend-card');
    const patternsModeHourlyBtn = document.getElementById('patterns-mode-hourly-btn');
    const hourlyHeatmapMetricCallsBtn = document.getElementById('hourly-heatmap-metric-calls-btn');
    const hourlyHeatmapMetricMinutesBtn = document.getElementById('hourly-heatmap-metric-minutes-btn');
    const hourlyHeatmapMetricEarningsBtn = document.getElementById('hourly-heatmap-metric-earnings-btn');
    const weeklyTrendBars = document.getElementById('weekly-trend-bars');
    const weeklyTrendSummary = document.getElementById('weekly-trend-summary');
    const weeklyTrendBestDay = document.getElementById('weekly-trend-best-day');
    const monthlyTrendCanvas = document.getElementById('monthly-trend-canvas');
    const monthlyTrendWeekdays = document.getElementById('monthly-trend-weekdays');
    const monthlyTrendHeatmap = document.getElementById('monthly-trend-heatmap');
    const trendModeWeeklyBtn = document.getElementById('trend-mode-weekly-btn');
    const trendModeMonthlyBtn = document.getElementById('trend-mode-monthly-btn');
    const trendPrevBtn = document.getElementById('trend-prev-btn');
    const trendNextBtn = document.getElementById('trend-next-btn');
    const trendRangeLabel = document.getElementById('trend-range-label');
    const trendSummaryInline = document.getElementById('trend-summary-inline');
    let heatmapHoverTooltipEl = null;
    let heatmapHoverActiveTarget = null;
    let heatmapHoverPinned = false;
    let heatmapTooltipGlobalsBound = false;
    const firstHalfEarningsDisplay = document.getElementById('first-half-earnings');
    const secondHalfEarningsDisplay = document.getElementById('second-half-earnings');
    const monthlyTotalEarningsDisplay = document.getElementById('monthly-total-earnings');
    const rpgLevelSummary = document.getElementById('rpg-level-summary');
    const rpgLevelProgressBar = document.getElementById('rpg-level-progress-bar');
    const rpgLevelProgressText = document.getElementById('rpg-level-progress-text');
    const rpgLevelNextText = document.getElementById('rpg-level-next-text');
    const rpgBreakdownToggleBtn = document.getElementById('rpg-breakdown-toggle');
    const rpgXpBreakdownWrap = document.getElementById('rpg-xp-breakdown-wrap');
    const rpgCallXpDisplay = document.getElementById('rpg-call-xp');
    const rpgAchievementXpDisplay = document.getElementById('rpg-achievement-xp');
    const rpgDailyQuestXpDisplay = document.getElementById('rpg-daily-quest-xp');
    const rpgWeeklyArcXpDisplay = document.getElementById('rpg-weekly-arc-xp');
    const rpgStreakMultiplierDisplay = document.getElementById('rpg-streak-multiplier');
    const rpgStreakShieldsDisplay = document.getElementById('rpg-streak-shields');
    const rpgDailyFocusMeta = document.getElementById('rpg-daily-focus-meta');
    const rpgDailyFocusDesc = document.getElementById('rpg-daily-focus-desc');
    const rpgDailyFocusBar = document.getElementById('rpg-daily-focus-bar');
    const rpgWeeklyArcCard = document.getElementById('rpg-weekly-arc-card');
    const rpgWeeklyArcRange = document.getElementById('rpg-weekly-arc-range');
    const rpgWeeklyArcSteps = document.getElementById('rpg-weekly-arc-steps');
    const rpgWeeklyArcStatus = document.getElementById('rpg-weekly-arc-status');
    const rpgStreakShieldRow = document.getElementById('rpg-streak-shield-row');
    const rpgStreakShieldHint = document.getElementById('rpg-streak-shield-hint');
    const rpgUseShieldBtn = document.getElementById('rpg-use-shield-btn');
    const goalForm = document.getElementById('goal-form');
    const goalAmountInput = document.getElementById('goal-amount');
    const goalMinutesInput = document.getElementById('goal-minutes');
    const goalProgressText = document.getElementById('goal-progress-text');
    const goalAmountDisplay = document.getElementById('goal-amount-display');
    const goalMinutesDisplay = document.getElementById('goal-minutes-display');
    const goalProgressBar = document.getElementById('goal-progress-bar');
    const paymentCyclesToggle = document.getElementById('payment-cycles-toggle');
    const paymentCyclesConfig = document.getElementById('payment-cycles-config');
    const paymentCyclesList = document.getElementById('payment-cycles-list');
    const paymentCyclesSection = document.getElementById('payment-cycles-section');
    const showAddCycleBtn = document.getElementById('show-add-cycle-btn');
    const cycleEarningsDisplay = document.getElementById('cycle-earnings');
    const cycleEarningsMetaDisplay = document.getElementById('cycle-earnings-meta');
    const cycleEarningsTrendDisplay = document.getElementById('cycle-earnings-trend');
    const cyclePreviousPayDayDisplay = document.getElementById('cycle-previous-payday');
    const cycleStateChipDisplay = document.getElementById('cycle-state-chip');
    const cycleProgressBarDisplay = document.getElementById('cycle-progress-bar');
    const cycleProgressMetaDisplay = document.getElementById('cycle-progress-meta');
    const cycleStartDateDisplay = document.getElementById('cycle-start-date');
    const cycleEndDateDisplay = document.getElementById('cycle-end-date');
    const daysUntilEndDisplay = document.getElementById('days-until-end');
    const payDateDisplay = document.getElementById('pay-date');
    const daysUntilPayDisplay = document.getElementById('days-until-pay');
    const payCountdownHeadlineDisplay = document.getElementById('pay-countdown-headline');
    const nextPayCycleContextDisplay = document.getElementById('next-pay-cycle-context');
    const nextPayAmountDisplay = document.getElementById('next-pay-amount');
    const monthlyEarningsCards = document.getElementById('monthly-earnings-cards');
    const paymentCycleEarningsCards = document.getElementById('payment-cycle-earnings-cards');
    const storageUsedDisplay = document.getElementById('storage-used');
    const storageBar = document.getElementById('storage-bar');
    const localTimeDisplay = document.getElementById('local-time');
    const userTimeZoneDisplay = document.getElementById('user-time-zone');
    const mobileLocalTimeDisplay = document.getElementById('mobile-local-time');
    const mobileUserTimeZoneDisplay = document.getElementById('mobile-user-time-zone');
    const tzSelect = document.getElementById('timezone-select');
    const resetTzBtn = document.getElementById('reset-timezone');
    const editCycleModal = document.getElementById('edit-cycle-modal');
    const closeEditCycleModalBtn = document.getElementById('close-edit-cycle-modal');
    const cancelEditCycleBtn = document.getElementById('cancel-edit-cycle');
    const editCycleForm = document.getElementById('edit-cycle-form');
    const cycleStartDateInput = document.getElementById('cycle-start-date-input');
    const cycleEndDateInput = document.getElementById('cycle-end-date-input');
    const cyclePayDateInput = document.getElementById('cycle-pay-date-input');
    const paymentCycleTemplateStartDateInput = document.getElementById('payment-cycle-template-start-date');
    const paymentCycleTemplateCountInput = document.getElementById('payment-cycle-template-count');
    const paymentCycleTemplatePayOffsetInput = document.getElementById('payment-cycle-template-pay-offset');
    const paymentCycleTemplateReplaceToggle = document.getElementById('payment-cycle-template-replace');
    const generatePaymentCyclesBtn = document.getElementById('generate-payment-cycles-btn');
    const paymentCyclesCurrentSummary = document.getElementById('payment-cycles-current-summary');
    const paymentCyclesCurrentRange = document.getElementById('payment-cycles-current-range');
    const paymentCyclesCurrentPay = document.getElementById('payment-cycles-current-pay');
    const paymentCyclesCurrentDays = document.getElementById('payment-cycles-current-days');
    const paymentCyclesToggleAllBtn = document.getElementById('payment-cycles-toggle-all-btn');
    const paymentCyclesAllListWrap = document.getElementById('payment-cycles-all-list-wrap');
    const viewAllPaymentCyclesBtn = document.getElementById('view-all-payment-cycles-btn');
    const sessionStartTimeInput = document.getElementById('session-start-time');
    const sessionEndTimeInput = document.getElementById('session-end-time');
    const sessionStartBtn = document.getElementById('session-start-btn');
    const sessionPauseBtn = document.getElementById('session-pause-btn');
    const sessionEndBtn = document.getElementById('session-end-btn');
    const sessionLivePanel = document.getElementById('session-live-panel');
    const sessionLiveState = document.getElementById('session-live-state');
    const sessionLiveElapsed = document.getElementById('session-live-elapsed');
    const sessionLiveTalk = document.getElementById('session-live-talk');
    const sessionLiveCallCount = document.getElementById('session-live-call-count');
    const sessionLiveIdle = document.getElementById('session-live-idle');
    const sessionLiveUtilization = document.getElementById('session-live-utilization');
    const sessionLiveUtilizationBar = document.getElementById('session-live-utilization-bar');
    const sessionLiveUtilizationHint = document.getElementById('session-live-utilization-hint');
    const openSessionHistoryBtn = document.getElementById('open-session-history-btn');
    const sessionHistoryCountLabel = document.getElementById('session-history-count-label');
    const sessionHistoryList = document.getElementById('session-history-list');
    const sessionHistoryClearBtn = document.getElementById('session-history-clear-btn');
    const reportModal = document.getElementById('report-modal');
    const openReportBtn = document.getElementById('open-report-btn');
    const closeReportBtn = document.getElementById('close-report-modal');
    const reportBody = document.getElementById('report-body');
    const reportScroll = document.getElementById('report-scroll');
    const reportMonthLabel = document.getElementById('report-month-label');
    const reportPrevBtn = document.getElementById('report-prev-btn');
    const reportNextBtn = document.getElementById('report-next-btn');
    const reportPrintBtn = document.getElementById('report-print-btn');
    const reportPrintHint = document.getElementById('report-print-hint');
    const reportThemeDarkBtn = document.getElementById('report-theme-dark-btn');
    const reportThemeLightBtn = document.getElementById('report-theme-light-btn');
    const reportShareCardBtn = document.getElementById('report-share-card-btn');
    const openShareCardBtn = document.getElementById('open-share-card-btn');
    const shareModal = document.getElementById('share-modal');
    const closeShareBtn = document.getElementById('close-share-modal');
    const shareCanvas = document.getElementById('share-canvas');
    const shareMonthLabel = document.getElementById('share-month-label');
    const sharePrevBtn = document.getElementById('share-prev-btn');
    const shareNextBtn = document.getElementById('share-next-btn');
    const shareShowEarnings = document.getElementById('share-show-earnings');
    const shareNativeBtn = document.getElementById('share-native-btn');
    const shareDownloadBtn = document.getElementById('share-download-btn');
    const shareEmpty = document.getElementById('share-empty');
    const shareNote = document.getElementById('share-note');
    const shareThemeDarkBtn = document.getElementById('share-theme-dark-btn');
    const shareThemeLightBtn = document.getElementById('share-theme-light-btn');
    const shareReportBtn = document.getElementById('share-report-btn');
    const syncSurveyModal = document.getElementById('sync-survey-modal');
    const syncSurveyDialog = document.getElementById('sync-survey-dialog');
    const sessionHistoryAddBtn = document.getElementById('session-history-add-btn');
    const sessionHistoryEditorModal = document.getElementById('session-history-editor-modal');
    const closeSessionHistoryEditorModalBtn = document.getElementById('close-session-history-editor-modal');
    const cancelSessionHistoryEditorBtn = document.getElementById('cancel-session-history-editor-btn');
    const saveSessionHistoryEditorBtn = document.getElementById('save-session-history-editor-btn');
    const sessionHistoryEditorTitle = document.getElementById('session-history-editor-title');
    const sessionHistoryEditorStartInput = document.getElementById('session-history-editor-start');
    const sessionHistoryEditorEndInput = document.getElementById('session-history-editor-end');
    const sessionHistoryEditorPreviewBody = document.getElementById('session-history-editor-preview-body');
    const sessionHistoryEditorError = document.getElementById('session-history-editor-error');
    const patternsDetailModal = document.getElementById('patterns-detail-modal');
    const closePatternsDetailModalBtn = document.getElementById('close-patterns-detail-modal');
    const donePatternsDetailBtn = document.getElementById('done-patterns-detail-btn');
    const patternsDetailTitle = document.getElementById('patterns-detail-title');
    const patternsDetailSubtitle = document.getElementById('patterns-detail-subtitle');
    const patternsDetailPrevBtn = document.getElementById('patterns-detail-prev-btn');
    const patternsDetailNextBtn = document.getElementById('patterns-detail-next-btn');
    const patternsDetailSummary = document.getElementById('patterns-detail-summary');
    const patternsDetailCallsTitle = document.getElementById('patterns-detail-calls-title');
    const patternsDetailSessionsTitle = document.getElementById('patterns-detail-sessions-title');
    const patternsDetailCallsList = document.getElementById('patterns-detail-calls-list');
    const patternsDetailSessionsList = document.getElementById('patterns-detail-sessions-list');
    
    
    const filterTodayBtn = document.getElementById('filter-today');
    const filterWeekBtn = document.getElementById('filter-week');
    const filterMonthBtn = document.getElementById('filter-month');

// Feature toggles (optional features section)
const featureNotesToggle = document.getElementById('feature-notes-toggle');
const featurePaymentCyclesToggle = document.getElementById('feature-payment-cycles-toggle');
const featureFloatingControlsToggle = document.getElementById('feature-floating-controls-toggle');
const featureFocusModeToggle = document.getElementById('feature-focus-mode-toggle');
const featureRpgToggle = document.getElementById('feature-rpg-toggle');
const liveCallFocusBtn = document.getElementById('live-call-focus-btn');
const openFloatingControlsSettingsBtn = document.getElementById('open-floating-controls-settings-btn');
const floatingControlsSettingsModal = document.getElementById('floating-controls-settings-modal');
const closeFloatingControlsSettingsBtn = document.getElementById('close-floating-controls-settings-modal');
const doneFloatingControlsSettingsBtn = document.getElementById('done-floating-controls-settings-btn');
const paymentCyclesManagerPanel = document.getElementById('payment-cycles-settings-modal');
const closePaymentCyclesSettingsModalBtn = document.getElementById('close-payment-cycles-settings-modal');
const donePaymentCyclesSettingsBtn = document.getElementById('done-payment-cycles-settings-btn');
const achievementsSettingsModal = document.getElementById('achievements-settings-modal');
const closeAchievementsSettingsModalBtn = document.getElementById('close-achievements-settings-modal');
const doneAchievementsSettingsBtn = document.getElementById('done-achievements-settings-btn');
const achievementsSummary = document.getElementById('achievements-summary');
const achievementsGrid = document.getElementById('achievements-grid');
const dailyQuestsSection = document.getElementById('daily-quests-section');
const dailyQuestsDate = document.getElementById('daily-quests-date');
const dailyQuestsSummary = document.getElementById('daily-quests-summary');
const dailyQuestsGrid = document.getElementById('daily-quests-grid');
const achievementDetailModal = document.getElementById('achievement-detail-modal');
const closeAchievementDetailModalBtn = document.getElementById('close-achievement-detail-modal');
const doneAchievementDetailBtn = document.getElementById('done-achievement-detail-btn');
const achievementDetailTitle = document.getElementById('achievement-detail-title');
const achievementDetailTier = document.getElementById('achievement-detail-tier');
const achievementDetailDescription = document.getElementById('achievement-detail-description');
const achievementDetailProgressLabel = document.getElementById('achievement-detail-progress-label');
const achievementDetailProgressText = document.getElementById('achievement-detail-progress-text');
const achievementDetailProgressBar = document.getElementById('achievement-detail-progress-bar');
const achievementDetailEarnedRow = document.getElementById('achievement-detail-earned-row');
const achievementDetailEarnedAt = document.getElementById('achievement-detail-earned-at');
const rpgProgressCard = document.getElementById('rpg-progress-card');
const floatingControlsCustomization = document.getElementById('floating-controls-customization');
const floatingControlsSizeModeSelect = document.getElementById('floating-controls-size-mode');
const floatingSecondaryActionSelect = document.getElementById('floating-secondary-action-select');
const floatingShowActiveCardToggle = document.getElementById('floating-show-active-card-toggle');
const floatingActiveCardCustomization = document.getElementById('floating-active-card-customization');
const floatingActiveShowTimerToggle = document.getElementById('floating-active-show-timer-toggle');
const floatingActiveShowEarningsToggle = document.getElementById('floating-active-show-earnings-toggle');
const floatingActiveShowRateToggle = document.getElementById('floating-active-show-rate-toggle');
const floatingActiveShowAdjustToggle = document.getElementById('floating-active-show-adjust-toggle');
const floatingOneHandedToggle = document.getElementById('floating-one-handed-toggle');
const floatingPreviewEnabledToggle = document.getElementById('floating-preview-enabled-toggle');
const floatingPreviewRandomizeBtn = document.getElementById('floating-preview-randomize-btn');
const floatingResetPositionBtn = document.getElementById('floating-reset-position-btn');
const floatingResetDefaultsBtn = document.getElementById('floating-reset-defaults-btn');
const floatingPreviewContainer = document.getElementById('floating-preview-lab');
const floatingPreviewHint = document.getElementById('floating-preview-hint');
const floatingFeatureStateNote = document.getElementById('floating-feature-state-note');
const previewFloatingDocks = Array.from(document.querySelectorAll('[data-preview-state]'));

const ENABLE_FLOATING_PREVIEW_TESTING = true;
let floatingPreviewSample = null;
let floatingPreviewAutoRefreshTimer = null;
let selectedAchievementId = null;
let pendingCsvImport = null;
const ACTIVE_CALL_IDLE_REMINDER_MS = 10 * 60 * 1000;
const ACTIVE_CALL_REMINDER_COOLDOWN_MS = 8 * 60 * 1000;
let lastUserActivityAt = Date.now();
let lastActiveCallReminderAt = 0;
let workstripSyncQueued = false;
let postCallReviewState = null;

function markUserActivity() {
    lastUserActivityAt = Date.now();
    if (focusWorkstripReminder) {
        focusWorkstripReminder.style.display = 'none';
    }
}

function isUiRefreshEnabled(flags) {
    return true;
}

function queueWorkstripSync() {
    if (workstripSyncQueued) return;
    workstripSyncQueued = true;
    requestAnimationFrame(() => {
        workstripSyncQueued = false;
        syncWorkstripSummary();
    });
}

function hidePostCallReview(clearState = false) {
    if (postCallReviewStrip) postCallReviewStrip.style.display = 'none';
    if (clearState) postCallReviewState = null;
}

function showPostCallReview(callData, elapsedMs, earnedAmount) {
    if (!postCallReviewStrip || !isUiRefreshEnabled(featureFlags) || !callData?.id) return;
    const safeRateName = String(callData.rateName || 'Rate removed');
    if (postCallReviewSummary) {
        postCallReviewSummary.textContent = `Duration ${formatTime(elapsedMs)} | Earnings ${formatEarnings(earnedAmount)} | ${safeRateName}`;
    }
    postCallReviewState = {
        callId: callData.id,
        shownAt: Date.now()
    };
    postCallReviewStrip.style.display = '';
}

function getLatestCallId() {
    if (!Array.isArray(calls) || !calls.length) return null;
    let latest = null;
    let latestMs = -Infinity;
    for (let i = 0; i < calls.length; i += 1) {
        const endMs = getCallEndMs(calls[i]);
        if (!Number.isFinite(endMs)) continue;
        if (endMs > latestMs) {
            latestMs = endMs;
            latest = calls[i];
        }
    }
    return latest?.id || null;
}

function editLatestCallEntry(triggerEl = null) {
    calls = readCallsFromStorage();
    const callId = getLatestCallId();
    if (!callId) {
        showToast('No calls available to edit.', { variant: 'warning' });
        return;
    }
    editCall(callId);
    openCallModal(triggerEl);
}

function undoPostCallReviewEntry() {
    const targetId = postCallReviewState?.callId;
    if (!targetId) return;
    calls = readCallsFromStorage();
    const idx = calls.findIndex((call) => call.id === targetId);
    if (idx < 0) {
        hidePostCallReview(true);
        showToast('That call was already changed.', { variant: 'warning' });
        return;
    }
    calls.splice(idx, 1);
    saveCalls();
    hidePostCallReview(true);
    showToast('Last saved call removed.');
}

function checkActiveCallIdleReminder(nowTs = Date.now()) {
    if (!LiveCallSession.isActive()) {
        lastActiveCallReminderAt = 0;
        if (focusWorkstripReminder) focusWorkstripReminder.style.display = 'none';
        return;
    }

    const idleFor = Math.max(0, nowTs - (lastUserActivityAt || nowTs));
    const canNotifyAgain = (nowTs - lastActiveCallReminderAt) >= ACTIVE_CALL_REMINDER_COOLDOWN_MS;
    if (idleFor >= ACTIVE_CALL_IDLE_REMINDER_MS && canNotifyAgain) {
        lastActiveCallReminderAt = nowTs;
        if (focusWorkstripReminder && isUiRefreshEnabled(featureFlags)) {
            focusWorkstripReminder.style.display = '';
        }
        showToast('Active call is still running. Review before ending.', { variant: 'warning', durationMs: 5000 });
    }
}

function syncWorkstripSummary() {
    if (!focusWorkstrip) return;
    const uiRefresh = isUiRefreshEnabled(featureFlags);
    focusWorkstrip.style.display = uiRefresh ? '' : 'none';
    if (!uiRefresh) {
        hidePostCallReview(false);
        return;
    }

    const currentRateName = String(rateSelect?.value || '').trim();
    const selectedRate = rates.find((rate) => rate.name === currentRateName);
    if (focusWorkstripRate) {
        focusWorkstripRate.textContent = selectedRate
            ? `${selectedRate.name} - $${Number(selectedRate.amount).toFixed(2)}/min`
            : (currentRateName || 'No rate selected');
    }

    const activeState = LiveCallSession.getState(Date.now());
    const isActive = !!activeState;
    if (focusWorkstripStatus) {
        focusWorkstripStatus.textContent = isActive ? 'Call Running' : 'Idle';
        focusWorkstripStatus.classList.toggle('is-active', isActive);
    }
    if (focusWorkstripTimer) {
        focusWorkstripTimer.textContent = isActive ? String(activeState.elapsedLabel || '00:00:00') : '00:00:00';
    }
    if (focusWorkstripTimerAdjust) {
        focusWorkstripTimerAdjust.classList.toggle('is-visible', isActive);
    }
    if (focusWorkstripPlusSecondBtn) focusWorkstripPlusSecondBtn.disabled = !isActive;
    if (focusWorkstripMinusSecondBtn) focusWorkstripMinusSecondBtn.disabled = !isActive;
    if (focusWorkstripEarnings) {
        if (isActive) {
            focusWorkstripEarnings.textContent = String(activeState.earningsLabel || '$0.00');
        } else if (todayEarningsDisplay) {
            focusWorkstripEarnings.textContent = todayEarningsDisplay.textContent || '$0.00';
        } else {
            focusWorkstripEarnings.textContent = '$0.00';
        }
    }
    if (focusWorkstripSession) {
        if (sessionTrackerState?.active) {
            focusWorkstripSession.textContent = sessionTrackerState.paused ? 'Paused' : 'Running';
        } else {
            focusWorkstripSession.textContent = 'Ready';
        }
    }
    if (workstripStartCallBtn) workstripStartCallBtn.style.display = isActive ? 'none' : '';
    if (workstripEndCallBtn) workstripEndCallBtn.style.display = isActive ? '' : 'none';

    checkActiveCallIdleReminder(Date.now());
}

// ============================================
// FOCUS MODE (optional live-call workspace)
// ============================================
let focusModeActive = false;
const FOCUS_RING_RADIUS = 150;
const FOCUS_RING_CIRCUMFERENCE = 2 * Math.PI * FOCUS_RING_RADIUS;

function isFocusModeEnabled() {
    return featureFlags?.focusMode !== false && isUiRefreshEnabled(featureFlags);
}

function getFocusSavedTodayEarnings() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const dayStartMs = startOfDay.getTime();
    let total = 0;
    for (let i = 0; i < calls.length; i += 1) {
        const call = calls[i];
        if (!call) continue;
        const startMs = Number.isFinite(call._startMs)
            ? call._startMs
            : Date.parse(call.startTime || '');
        if (!Number.isFinite(startMs) || startMs < dayStartMs) continue;
        const savedEarnings = Number(call.earnings);
        if (Number.isFinite(savedEarnings)) {
            total += savedEarnings;
            continue;
        }
        const savedEarned = Number(call.earned);
        if (Number.isFinite(savedEarned)) {
            total += savedEarned;
            continue;
        }
        const rate = Number(call.rate) || 0;
        const endMs = Date.parse(call.endTime || '');
        const durationSeconds = Number.isFinite(endMs) && endMs > startMs
            ? Math.round((endMs - startMs) / 1000)
            : (Number(call.duration) || 0);
        total += (durationSeconds / 60) * rate;
    }
    return total;
}

function getFocusLiveEarnings() {
    if (!liveCallStart) return 0;
    const elapsedMs = Math.max(0, Date.now() - liveCallStart);
    return calculateEarnings(elapsedMs, currentCallRate);
}

function getFocusGoalProgress() {
    const goalAmount = Number(dailyGoal?.amount) || 0;
    if (goalAmount <= 0) return null;
    const earned = getFocusSavedTodayEarnings() + getFocusLiveEarnings();
    const progress = Math.min((earned / goalAmount) * 100, 100);
    return { earned, goalAmount, progress };
}

function buildFocusModeOverlay() {
    if (document.getElementById('wtt-focus-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'wtt-focus-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Focus Mode');
    overlay.innerHTML = `
        <div class="wtt-focus-card">
            <span class="wtt-focus-eyebrow"><span class="wtt-focus-dot"></span> On call</span>
            <div class="wtt-focus-rate" id="wtt-focus-rate"></div>
            <div class="wtt-focus-ringwrap">
                <svg width="360" height="360" viewBox="0 0 360 360" aria-hidden="true">
                    <defs>
                        <linearGradient id="wtt-focus-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#10b981"/>
                            <stop offset="100%" stop-color="#059669"/>
                        </linearGradient>
                    </defs>
                    <circle cx="180" cy="180" r="${FOCUS_RING_RADIUS}" fill="none" class="wtt-focus-ring-track" stroke-width="16"/>
                    <circle cx="180" cy="180" r="${FOCUS_RING_RADIUS}" fill="none" stroke="url(#wtt-focus-ring-grad)" stroke-width="16"
                        stroke-linecap="round" id="wtt-focus-ring-fill"
                        stroke-dasharray="${FOCUS_RING_CIRCUMFERENCE.toFixed(1)}"
                        stroke-dashoffset="${FOCUS_RING_CIRCUMFERENCE.toFixed(1)}"
                        transform="rotate(-90 180 180)"/>
                </svg>
                <div class="wtt-focus-center">
                    <div class="wtt-focus-timer" id="wtt-focus-timer">00:00:00</div>
                    <div class="wtt-focus-earnings" id="wtt-focus-earnings">$0.00</div>
                    <div class="wtt-focus-sublabel">Earned this call</div>
                </div>
            </div>
            <div class="wtt-focus-goal">
                <div class="wtt-focus-goal-top">
                    <span>Daily goal</span>
                    <span id="wtt-focus-goal-text"></span>
                </div>
                <div class="wtt-focus-goal-track"><div class="wtt-focus-goal-fill" id="wtt-focus-goal-fill"></div></div>
            </div>
            <div class="wtt-focus-actions">
                <button type="button" class="wtt-focus-adjust" id="wtt-focus-minus-btn" data-adjust-ms="-1000" aria-label="Subtract one second"><i class="fas fa-minus"></i></button>
                <button type="button" class="wtt-focus-end" id="wtt-focus-end-btn"><i class="fas fa-stop"></i>&nbsp; End Call</button>
                <button type="button" class="wtt-focus-adjust" id="wtt-focus-plus-btn" data-adjust-ms="1000" aria-label="Add one second"><i class="fas fa-plus"></i></button>
            </div>
        </div>
        <button type="button" id="wtt-focus-exit-btn" aria-label="Exit Focus Mode"><i class="fas fa-eye"></i> Exit Focus</button>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#wtt-focus-exit-btn').addEventListener('click', () => {
        // Exiting focus never touches the live call; it only restores the workspace.
        exitFocusMode();
    });
    overlay.querySelector('#wtt-focus-end-btn').addEventListener('click', () => {
        runWithViewportLock(endLiveCall);
    });
    // The +/- second buttons here are handled by the shared hold-to-adjust logic (data-adjust-ms).
}

function syncFocusModeOverlay() {
    if (!focusModeActive) return;
    const overlay = document.getElementById('wtt-focus-overlay');
    if (!overlay) {
        focusModeActive = false;
        return;
    }
    const activeState = LiveCallSession.getState(Date.now());
    if (!activeState) {
        exitFocusMode();
        return;
    }
    if (liveCallStart) {
        const timerEl = overlay.querySelector('#wtt-focus-timer');
        if (timerEl) timerEl.textContent = formatTime(Math.max(0, Date.now() - liveCallStart));
    }
    // Auto-ajuste: el texto debe caber dentro del anillo en cualquier pantalla
    const fitEnAnillo = (el, basePx) => {
        if (!el) return;
        const svg = overlay.querySelector('.wtt-focus-ringwrap svg');
        if (!svg) return;
        el.style.fontSize = '';
        const escala = svg.getBoundingClientRect().width / 360 || 1;
        const diametroInterior = 2 * (FOCUS_RING_RADIUS - 8) * escala;
        const maxW = diametroInterior - 24 * escala;
        const ancho = el.scrollWidth;
        if (ancho > maxW && ancho > 0) {
            el.style.fontSize = Math.max(26, Math.floor(basePx * maxW / ancho)) + 'px';
        }
    };
    fitEnAnillo(overlay.querySelector('#wtt-focus-timer'), 54);
    fitEnAnillo(overlay.querySelector('#wtt-focus-earnings'), 34);
    const earningsEl = overlay.querySelector('#wtt-focus-earnings');
    if (earningsEl) earningsEl.textContent = formatEarnings(getFocusLiveEarnings());
    const rateEl = overlay.querySelector('#wtt-focus-rate');
    if (rateEl) {
        const label = (focusWorkstripRate?.textContent || '').trim();
        rateEl.textContent = label
            || (rateSelect?.value ? `${rateSelect.value} - $${Number(currentCallRate || 0).toFixed(2)}/min` : 'Live call');
    }
    const goal = getFocusGoalProgress();
    const goalText = overlay.querySelector('#wtt-focus-goal-text');
    const goalFill = overlay.querySelector('#wtt-focus-goal-fill');
    const ringFill = overlay.querySelector('#wtt-focus-ring-fill');
    if (goal) {
        if (goalText) goalText.textContent = `$${goal.earned.toFixed(2)} / $${goal.goalAmount.toFixed(2)} - ${goal.progress.toFixed(0)}%`;
        if (goalFill) goalFill.style.width = `${goal.progress}%`;
        if (ringFill) ringFill.style.strokeDashoffset = (FOCUS_RING_CIRCUMFERENCE * (1 - goal.progress / 100)).toFixed(1);
    } else {
        if (goalText) goalText.textContent = 'No goal set';
        if (goalFill) goalFill.style.width = '0%';
        if (ringFill) ringFill.style.strokeDashoffset = FOCUS_RING_CIRCUMFERENCE.toFixed(1);
    }
}

function enterFocusMode() {
    if (!isFocusModeEnabled()) return;
    if (!LiveCallSession.getState(Date.now())) return;
    if (focusModeActive) {
        syncFocusModeOverlay();
        return;
    }
    focusModeActive = true;
    trackEvent('focus-mode');
    buildFocusModeOverlay();
    syncFocusModeOverlay();
}

function exitFocusMode() {
    focusModeActive = false;
    const overlay = document.getElementById('wtt-focus-overlay');
    if (overlay) overlay.remove();
}

function syncFocusModeButtonVisibility() {
    if (liveCallFocusBtn) {
        liveCallFocusBtn.style.display = isFocusModeEnabled() ? '' : 'none';
    }
    if (!isFocusModeEnabled() && focusModeActive) exitFocusMode();
}

function isEditableShortcutTarget(target) {
    if (!target) return false;
    if (target.isContentEditable) return true;
    const tagName = String(target.tagName || '').toLowerCase();
    return tagName === 'input' || tagName === 'textarea' || tagName === 'select';
}

function handleGlobalProductivityShortcuts(event) {
    if (!isUiRefreshEnabled(featureFlags)) return;
    if (event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isEditableShortcutTarget(event.target)) return;
    if (isAnyAppModalOpen()) return;

    const key = String(event.key || '').toLowerCase();
    if (key === 'n') {
        event.preventDefault();
        addCallBtn?.click();
        return;
    }
    if (key === 's') {
        event.preventDefault();
        if (LiveCallSession.isActive()) {
            endLiveCall();
        } else {
            startLiveCall();
        }
        return;
    }
    if (key === 'e') {
        event.preventDefault();
        editLatestCallEntry();
    }
}

function loadFeatureFlags() {
    try {
        const raw = appStorage.getItem('featureFlags');
        if (!raw) return {
            notes: true,
            paymentCycles: paymentCyclesEnabled,
            floatingCallControls: true,
            focusMode: true,
            rpg: true,
            uiRefresh: true,
            floatingControlsSizeMode: 'auto',
            floatingSecondaryAction: 'add',
            floatingShowActiveCard: true,
            floatingActiveShowTimer: true,
            floatingActiveShowEarnings: true,
            floatingActiveShowRate: false,
            floatingActiveShowAdjust: false,
            floatingOneHanded: false,
            floatingPreviewEnabled: true
        };
        const parsed = JSON.parse(raw);
        return {
            notes: typeof parsed.notes === 'boolean' ? parsed.notes : true,
            paymentCycles: typeof parsed.paymentCycles === 'boolean' ? parsed.paymentCycles : paymentCyclesEnabled,
            floatingCallControls: typeof parsed.floatingCallControls === 'boolean' ? parsed.floatingCallControls : true,
            focusMode: typeof parsed.focusMode === 'boolean' ? parsed.focusMode : true,
            rpg: typeof parsed.rpg === 'boolean' ? parsed.rpg : true,
            uiRefresh: true,
            floatingControlsSizeMode: ['auto', 'full', 'compact', 'icon'].includes(parsed.floatingControlsSizeMode) ? parsed.floatingControlsSizeMode : 'auto',
            floatingSecondaryAction: ['add', 'goto', 'none'].includes(parsed.floatingSecondaryAction) ? parsed.floatingSecondaryAction : 'add',
            floatingShowActiveCard: typeof parsed.floatingShowActiveCard === 'boolean' ? parsed.floatingShowActiveCard : true,
            floatingActiveShowTimer: typeof parsed.floatingActiveShowTimer === 'boolean' ? parsed.floatingActiveShowTimer : true,
            floatingActiveShowEarnings: typeof parsed.floatingActiveShowEarnings === 'boolean' ? parsed.floatingActiveShowEarnings : true,
            floatingActiveShowRate: typeof parsed.floatingActiveShowRate === 'boolean' ? parsed.floatingActiveShowRate : false,
            floatingActiveShowAdjust: typeof parsed.floatingActiveShowAdjust === 'boolean' ? parsed.floatingActiveShowAdjust : false,
            floatingOneHanded: typeof parsed.floatingOneHanded === 'boolean' ? parsed.floatingOneHanded : false,
            floatingPreviewEnabled: typeof parsed.floatingPreviewEnabled === 'boolean' ? parsed.floatingPreviewEnabled : true
        };
    } catch (e) {
        return {
            notes: true,
            paymentCycles: paymentCyclesEnabled,
            floatingCallControls: true,
            focusMode: true,
            rpg: true,
            uiRefresh: true,
            floatingControlsSizeMode: 'auto',
            floatingSecondaryAction: 'add',
            floatingShowActiveCard: true,
            floatingActiveShowTimer: true,
            floatingActiveShowEarnings: true,
            floatingActiveShowRate: false,
            floatingActiveShowAdjust: false,
            floatingOneHanded: false,
            floatingPreviewEnabled: true
        };
    }
}

function saveFeatureFlags(flags) {
    try {
        queueStorageWrite('featureFlags', JSON.stringify(flags));
    } catch (e) {
        console.warn('Could not save feature flags', e);
    }
}

function getFloatingPreviewSecondaryMeta(action) {
    if (action === 'goto') return { icon: 'fas fa-arrow-up', label: 'Go to Controls' };
    if (action === 'none') return { icon: 'fas fa-minus', label: 'Disabled' };
    return { icon: 'fas fa-plus', label: 'Add Call' };
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice(arr) {
    return arr[randomInt(0, arr.length - 1)];
}

function formatPreviewElapsed(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

function generateFloatingPreviewSample() {
    const labelPool = ['Medical EN-ES', 'Legal EN-PT', 'Insurance EN-ES', 'Support EN-FR', 'Telehealth EN-ES'];
    const rate = Number((Math.random() * 0.22 + 0.06).toFixed(2));
    const seconds = randomInt(95, 4400);
    const earnings = Number((((seconds / 60) * rate) + Math.random() * 0.22).toFixed(2));
    return {
        rateLabel: randomChoice(labelPool),
        ratePerMin: rate,
        elapsedSeconds: seconds,
        earnings
    };
}

function updatePreviewDockElement(dockEl, flags, mode) {
    if (!dockEl) return;

    const state = dockEl.dataset.previewState === 'active' ? 'active' : 'idle';
    const onCall = state === 'active';

    dockEl.classList.remove('preview-mode-full', 'preview-mode-compact', 'preview-mode-icon');
    dockEl.classList.add(mode === 'icon' ? 'preview-mode-icon' : mode === 'compact' ? 'preview-mode-compact' : 'preview-mode-full');
    dockEl.classList.toggle('preview-left', false);
    dockEl.classList.toggle('preview-right', true);
    dockEl.classList.toggle('preview-one-handed', !!flags.floatingOneHanded);

    const primaryBtn = dockEl.querySelector('.preview-primary-btn');
    const primaryIcon = dockEl.querySelector('.preview-primary-icon');
    const primaryLabel = dockEl.querySelector('.preview-primary-label');
    if (primaryIcon) primaryIcon.className = onCall ? 'preview-primary-icon fas fa-stop' : 'preview-primary-icon fas fa-play';
    if (primaryLabel) primaryLabel.textContent = onCall ? 'End Call' : 'Start Call';
    if (primaryBtn) {
        primaryBtn.classList.toggle('bg-green-500', !onCall);
        primaryBtn.classList.toggle('hover:bg-green-600', !onCall);
        primaryBtn.classList.toggle('bg-red-500', onCall);
        primaryBtn.classList.toggle('hover:bg-red-600', onCall);
    }

    const secondaryAction = flags.floatingSecondaryAction || 'add';
    const secondaryMeta = getFloatingPreviewSecondaryMeta(secondaryAction);
    const secondaryBtn = dockEl.querySelector('.preview-secondary-btn');
    const secondaryIcon = dockEl.querySelector('.preview-secondary-icon');
    const secondaryLabel = dockEl.querySelector('.preview-secondary-label');
    const showSecondary = secondaryAction !== 'none' && mode !== 'icon';
    if (secondaryBtn) secondaryBtn.style.display = showSecondary ? 'flex' : 'none';
    if (secondaryIcon) secondaryIcon.className = `preview-secondary-icon ${secondaryMeta.icon}`;
    if (secondaryLabel) secondaryLabel.textContent = secondaryMeta.label;

    const activeCard = dockEl.querySelector('.preview-active-card');
    const iconDetailsEnabled = mode === 'icon'
        && onCall
        && !!flags.floatingShowActiveCard
        && (!!flags.floatingActiveShowTimer || !!flags.floatingActiveShowEarnings || !!flags.floatingActiveShowRate);
    dockEl.classList.toggle('preview-show-icon-details', iconDetailsEnabled);
    const showCard = !!flags.floatingShowActiveCard && onCall && mode !== 'icon';
    if (activeCard) activeCard.style.display = (showCard || iconDetailsEnabled) ? '' : 'none';

    const activeTimer = dockEl.querySelector('.preview-active-timer');
    const activeEarnings = dockEl.querySelector('.preview-active-earnings');
    const activeRate = dockEl.querySelector('.preview-active-rate');
    if (activeTimer) activeTimer.style.display = flags.floatingActiveShowTimer ? '' : 'none';
    if (activeEarnings) activeEarnings.style.display = flags.floatingActiveShowEarnings ? '' : 'none';
    if (activeRate) activeRate.style.display = flags.floatingActiveShowRate ? '' : 'none';
    const activeAdjust = dockEl.querySelector('.floating-active-adjust-controls');
    if (activeAdjust) activeAdjust.style.display = flags.floatingActiveShowAdjust ? '' : 'none';

    const sample = floatingPreviewSample || generateFloatingPreviewSample();
    if (activeRate) activeRate.textContent = `Rate: ${sample.rateLabel} - $${sample.ratePerMin.toFixed(2)}/min`;
    if (activeTimer) activeTimer.textContent = onCall ? formatPreviewElapsed(sample.elapsedSeconds) : '00:00:00';
    if (activeEarnings) activeEarnings.textContent = onCall ? `$${sample.earnings.toFixed(2)}` : '$0.00';
}

function updateFloatingPreview(flags = featureFlags, options = {}) {
    if (!ENABLE_FLOATING_PREVIEW_TESTING || !floatingPreviewContainer || !previewFloatingDocks.length) return;
    const shouldRandomize = options.randomize !== false;

    const previewEnabled = !!flags.floatingPreviewEnabled;
    floatingPreviewContainer.style.display = previewEnabled ? '' : 'none';
    if (!previewEnabled) return;

    if (shouldRandomize || !floatingPreviewSample) {
        floatingPreviewSample = generateFloatingPreviewSample();
    }

    const mode = resolveDockMode(flags.floatingControlsSizeMode || 'auto');
    previewFloatingDocks.forEach((dockEl) => updatePreviewDockElement(dockEl, flags, mode));

    if (floatingPreviewHint) {
        const visibleFields = [];
        if (flags.floatingActiveShowRate) visibleFields.push('rate');
        if (flags.floatingActiveShowTimer) visibleFields.push('timer');
        if (flags.floatingActiveShowEarnings) visibleFields.push('earnings');
        if (flags.floatingActiveShowAdjust) visibleFields.push('adjust');
        const fieldsText = visibleFields.length ? visibleFields.join(', ') : 'none';
        const secondaryText = (flags.floatingSecondaryAction || 'add') === 'none' ? 'hidden' : (flags.floatingSecondaryAction || 'add');
        floatingPreviewHint.textContent = `Preview: size ${mode} | secondary ${secondaryText} | active fields ${fieldsText}`;
    }
}

async function showMainWindowNative() {
    if (!isDesktopTauri || !tauriInvoke) return;
    try {
        await tauriInvoke('show_main_window');
    } catch (error) {
        console.error('Failed to focus the main desktop window:', error);
    }
}

function stopFloatingPreviewAutoRefresh() {
    if (floatingPreviewAutoRefreshTimer) {
        clearInterval(floatingPreviewAutoRefreshTimer);
        floatingPreviewAutoRefreshTimer = null;
    }
}

function startFloatingPreviewAutoRefresh(flags = featureFlags) {
    stopFloatingPreviewAutoRefresh();
    if (!ENABLE_FLOATING_PREVIEW_TESTING || !flags.floatingPreviewEnabled) return;
    floatingPreviewAutoRefreshTimer = setInterval(() => {
        if (!floatingControlsSettingsModal || !ModalManager.isOpen(floatingControlsSettingsModal)) {
            stopFloatingPreviewAutoRefresh();
            return;
        }
        updateFloatingPreview(flags, { randomize: true });
    }, 5000);
}

function detailModals() {
    return [];
}

function getSettingsMainPanel() {
    return settingsView?.querySelector('.settings-main-modal-panel') || null;
}

function computeDetailPanelLayout() {
    const gap = 16;
    const margin = 16;
    const minWidth = 360;
    const maxWidth = 860;
    const leftPanelWidth = Math.min(window.innerWidth * 0.40, 560);
    const left = Math.max(margin, Math.round(margin + leftPanelWidth + gap));
    const width = Math.max(minWidth, Math.min(maxWidth, window.innerWidth - left - margin));

    const mainPanel = getSettingsMainPanel();
    const mainRect = mainPanel ? mainPanel.getBoundingClientRect() : null;
    const top = (mainRect && Number.isFinite(mainRect.top))
        ? Math.max(margin, Math.round(mainRect.top))
        : margin;

    return { left, top, width };
}

function positionDetailModal(modalEl) {
    if (!modalEl) return;
    const layout = computeDetailPanelLayout();
    if (!layout) return;
    modalEl.style.setProperty('--settings-detail-left', `${layout.left}px`);
    modalEl.style.setProperty('--settings-detail-top', `${layout.top}px`);
    modalEl.style.setProperty('--settings-detail-width', `${layout.width}px`);
}

function setDetailPanelOrigin(modalEl, triggerEl) {
    if (!modalEl || !triggerEl) return;
    const panel = modalEl.querySelector('.modal');
    if (!panel) return;
    const panelRect = panel.getBoundingClientRect();
    const triggerRect = triggerEl.getBoundingClientRect();
    const originX = Math.max(20, Math.min(panelRect.width - 20, (triggerRect.left + triggerRect.width / 2) - panelRect.left));
    const originY = Math.max(20, Math.min(panelRect.height - 20, (triggerRect.top + triggerRect.height / 2) - panelRect.top));
    panel.style.setProperty('--settings-origin-x', `${originX}px`);
    panel.style.setProperty('--settings-origin-y', `${originY}px`);
}

function closeOtherDetailModals(exceptModal = null) {
    detailModals().forEach((modalEl) => {
        if (!modalEl || modalEl === exceptModal) return;
        if (ModalManager.isOpen(modalEl)) {
            ModalManager.close(modalEl);
            if (modalEl === floatingControlsSettingsModal && openFloatingControlsSettingsBtn) {
                openFloatingControlsSettingsBtn.setAttribute('aria-expanded', 'false');
            }
        }
    });
}

function isPaymentCyclesManagerOpen() {
    if (!paymentCyclesManagerPanel) return false;
    return paymentCyclesManagerPanel.style.display !== 'none';
}

function updateSettingsSplitState() {
    if (!settingsView) return;
    const anySideOpen = detailModals().some((modalEl) => modalEl
        && modalEl.classList.contains('settings-side-modal-anchored')
        && (ModalManager.isOpen(modalEl) || modalEl.classList.contains('is-open')));
    settingsView.classList.toggle('settings-split-active', anySideOpen);
}

function applyDetailModalPresentation(modalEl) {
    if (!modalEl || !settingsView) return;
    const canSplit = document.body.getAttribute('data-app-section') === 'settings' && window.innerWidth > 1100;
    modalEl.classList.toggle('settings-side-modal', canSplit);
    modalEl.classList.toggle('settings-side-modal-anchored', canSplit);
    if (!canSplit) {
        modalEl.style.removeProperty('--settings-detail-left');
        modalEl.style.removeProperty('--settings-detail-top');
        modalEl.style.removeProperty('--settings-detail-width');
    }
    updateSettingsSplitState();
}

function clearDetailModalPresentation(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('settings-side-modal');
    modalEl.classList.remove('settings-side-modal-anchored');
    modalEl.style.removeProperty('--settings-detail-left');
    modalEl.style.removeProperty('--settings-detail-top');
    modalEl.style.removeProperty('--settings-detail-width');
    const panel = modalEl.querySelector('.modal');
    if (panel) {
        panel.style.removeProperty('--settings-origin-x');
        panel.style.removeProperty('--settings-origin-y');
    }
    updateSettingsSplitState();
}

function applyFeatureFlags(flags) {
    settingsManager?.applyFeatureFlags(flags);
}

// initialize feature flags (will be applied on DOMContentLoaded too)
// don't call loadFeatureFlags() at module-eval time because it may
// reference `paymentCyclesEnabled` which is initialized later.
let featureFlags = {
    notes: true,
    paymentCycles: false,
    floatingCallControls: true,
    focusMode: true,
    rpg: true,
    uiRefresh: true,
    floatingControlsSizeMode: 'auto',
    floatingSecondaryAction: 'add',
    floatingShowActiveCard: true,
    floatingActiveShowTimer: true,
    floatingActiveShowEarnings: true,
    floatingActiveShowRate: false,
    floatingActiveShowAdjust: false,
    floatingOneHanded: false,
    floatingPreviewEnabled: true
};

let settingsManager = null;

    // Recovery modal (v1.0.5)
const recoveryModal = document.getElementById('recovery-modal');
const recoveryRateName = document.getElementById('recovery-rate-name');
const recoveryElapsed = document.getElementById('recovery-elapsed');
const recoveryNotes = document.getElementById('recovery-notes');
const recoveryResumeBtn = document.getElementById('recovery-resume-btn');
const recoverySummarizeBtn = document.getElementById('recovery-summarize-btn');
const recoveryDiscardBtn = document.getElementById('recovery-discard-btn');
const activeCallRecoveryBanner = document.getElementById('active-call-recovery-banner');
const activeCallRecoveryMessage = document.getElementById('active-call-recovery-message');
const activeCallSummarizeBtn = document.getElementById('active-call-summarize-btn');
const activeCallDiscardBtn = document.getElementById('active-call-discard-btn');
let recoveredActiveCallState = null;

function closeRecoveryModal() {
    ModalManager.close(recoveryModal);
}
    
    // Confirmation modal (v1.1.x)
const confirmationModal = document.getElementById('confirmation-modal');
const confirmationModalTitle = document.getElementById('confirmation-modal-title');
const confirmationModalMessage = document.getElementById('confirmation-modal-message');
const confirmationConfirmBtn = document.getElementById('confirmation-confirm-btn');
const confirmationCancelBtn = document.getElementById('confirmation-cancel-btn');
const confirmationCloseBtn = document.getElementById('confirmation-close-btn');
const confirmationVerifyGroup = document.getElementById('confirmation-verify-group');
const confirmationVerifyLabel = document.getElementById('confirmation-verify-label');
const confirmationVerifyInput = document.getElementById('confirmation-verify-input');
const confirmationModalStatus = document.getElementById('confirmation-modal-status');
let pendingConfirmAction = null; // callback to execute if user confirms
let isConfirmActionRunning = false;
let pendingConfirmOptions = {};

    // Season 1.1.x: centralized modal behavior manager
    const ModalManager = (() => {
        const modalConfigs = new Map();
        const focusState = new Map();
        const modalStack = [];
        const transitionGuard = new Map();
        let activeModalDrag = null;
        let keydownBound = false;
        let lastBodyPaddingRight = '';

        function isOpen(modalEl) {
            return !!modalEl && modalEl.style.display === 'flex';
        }

        function getOpenModals() {
            return Array.from(modalConfigs.keys())
                .map(id => document.getElementById(id))
                .filter(el => isOpen(el));
        }

        function applyBodyScrollLock() {
            const hasOpen = getOpenModals().length > 0;
            if (hasOpen) {
                const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
                if (document.body.style.overflow !== 'hidden') {
                    lastBodyPaddingRight = document.body.style.paddingRight || '';
                }
                document.body.style.overflow = 'hidden';
                if (scrollbarWidth > 0) {
                    document.body.style.paddingRight = `${scrollbarWidth}px`;
                }
            } else {
                document.body.style.overflow = '';
                document.body.style.paddingRight = lastBodyPaddingRight;
            }
        }

        function getFocusableElements(modalEl) {
            if (!modalEl) return [];
            const selector = [
                'button:not([disabled])',
                '[href]',
                'input:not([disabled])',
                'select:not([disabled])',
                'textarea:not([disabled])',
                '[tabindex]:not([tabindex="-1"])'
            ].join(', ');

            return Array.from(modalEl.querySelectorAll(selector))
                .filter(el => !el.hasAttribute('hidden') && getComputedStyle(el).display !== 'none');
        }

        function inferAria(modalEl) {
            const dialogPanel = modalEl.querySelector('.modal');
            const heading = dialogPanel?.querySelector('h1, h2, h3');
            const desc = dialogPanel?.querySelector('p');
            if (!dialogPanel) return;

            dialogPanel.setAttribute('role', 'dialog');
            dialogPanel.setAttribute('aria-modal', 'true');

            if (heading) {
                if (!heading.id) heading.id = `${modalEl.id}-title`;
                dialogPanel.setAttribute('aria-labelledby', heading.id);
            }

            if (desc) {
                if (!desc.id) desc.id = `${modalEl.id}-description`;
                dialogPanel.setAttribute('aria-describedby', desc.id);
            }

            dialogPanel.setAttribute('tabindex', '-1');
        }

        function syncModalStack() {
            const openIds = new Set(getOpenModals().map(m => m.id));
            for (let i = modalStack.length - 1; i >= 0; i -= 1) {
                if (!openIds.has(modalStack[i])) modalStack.splice(i, 1);
            }

            const baseZ = 60;
            modalStack.forEach((id, idx) => {
                const modalEl = document.getElementById(id);
                if (!modalEl) return;
                modalEl.style.zIndex = String(baseZ + (idx * 2));
                const panel = modalEl.querySelector('.modal');
                if (panel) panel.style.zIndex = String(baseZ + (idx * 2) + 1);
            });
        }

        function bringToFront(modalEl) {
            const idx = modalStack.indexOf(modalEl.id);
            if (idx >= 0) {
                modalStack.splice(idx, 1);
                modalStack.push(modalEl.id);
                syncModalStack();
            }
        }

        function markTransition(modalEl) {
            transitionGuard.set(modalEl.id, performance.now());
        }

        function isTransitionGuarded(modalEl) {
            const at = transitionGuard.get(modalEl.id);
            return Number.isFinite(at) && (performance.now() - at) < 120;
        }

        function getModalPanel(modalEl) {
            return modalEl?.querySelector('.modal') || null;
        }

        function resetModalDragOffset(panel) {
            if (!panel) return;
            panel.style.removeProperty('--modal-drag-x');
            panel.style.removeProperty('--modal-drag-y');
            panel.style.removeProperty('position');
            panel.style.removeProperty('left');
            panel.style.removeProperty('top');
            panel.style.removeProperty('width');
            panel.style.removeProperty('margin');
            panel.classList.remove('is-dragging');
        }

        function clamp(value, min, max) {
            return Math.min(max, Math.max(min, value));
        }

        function clampModalFixedPosition(panel, proposedLeft, proposedTop) {
            if (!panel) return { left: 0, top: 0 };
            const safeMargin = 12;
            const rect = panel.getBoundingClientRect();
            const minLeft = safeMargin;
            const maxLeft = Math.max(minLeft, window.innerWidth - safeMargin - rect.width);
            const minTop = safeMargin;
            const maxTop = Math.max(minTop, window.innerHeight - safeMargin - rect.height);
            return {
                left: clamp(proposedLeft, minLeft, maxLeft),
                top: clamp(proposedTop, minTop, maxTop)
            };
        }

        function getDragPoint(event) {
            if (!event) return null;
            if (typeof event.clientX === 'number' && typeof event.clientY === 'number') {
                return { x: event.clientX, y: event.clientY };
            }
            const touch = event.touches?.[0] || event.changedTouches?.[0];
            if (touch && typeof touch.clientX === 'number' && typeof touch.clientY === 'number') {
                return { x: touch.clientX, y: touch.clientY };
            }
            return null;
        }

        function stopModalDrag() {
            if (!activeModalDrag) return;
            const { modalEl, panel, moveHandler, endHandler, mouseUpHandler } = activeModalDrag;
            window.removeEventListener('mousemove', moveHandler, true);
            window.removeEventListener('touchmove', moveHandler, true);
            window.removeEventListener('mouseup', mouseUpHandler || endHandler, true);
            window.removeEventListener('touchend', endHandler, true);
            window.removeEventListener('touchcancel', endHandler, true);
            if (modalEl) modalEl.classList.remove('is-dragging');
            if (panel) panel.classList.remove('is-dragging');
            activeModalDrag = null;
        }

        function startModalDrag(event, modalEl) {
            if (!modalEl) return;
            if (event.type === 'mousedown' && event.button !== 0) return;
            const panel = getModalPanel(modalEl);
            if (!panel || modalEl.classList.contains('settings-side-modal')) return;
            const startPoint = getDragPoint(event);
            if (!startPoint) return;

            stopModalDrag();
            bringToFront(modalEl);

            const startRect = panel.getBoundingClientRect();
            panel.style.position = 'fixed';
            panel.style.left = `${Math.round(startRect.left)}px`;
            panel.style.top = `${Math.round(startRect.top)}px`;
            panel.style.width = `${Math.round(startRect.width)}px`;
            panel.style.margin = '0';

            modalEl.classList.add('is-dragging');
            panel.classList.add('is-dragging');
            event.preventDefault();

            const moveHandler = (moveEvent) => {
                const movePoint = getDragPoint(moveEvent);
                if (!movePoint) return;
                if (typeof moveEvent.preventDefault === 'function') moveEvent.preventDefault();
                const deltaX = movePoint.x - startPoint.x;
                const deltaY = movePoint.y - startPoint.y;
                const nextPosition = clampModalFixedPosition(panel, startRect.left + deltaX, startRect.top + deltaY);
                panel.style.left = `${Math.round(nextPosition.left)}px`;
                panel.style.top = `${Math.round(nextPosition.top)}px`;
            };

            const endHandler = () => {
                stopModalDrag();
            };

            const mouseUpHandler = () => stopModalDrag();
            activeModalDrag = { modalEl, panel, moveHandler, endHandler, mouseUpHandler };
            window.addEventListener('mousemove', moveHandler, true);
            window.addEventListener('touchmove', moveHandler, { capture: true, passive: false });
            window.addEventListener('mouseup', mouseUpHandler, true);
            window.addEventListener('touchend', endHandler, true);
            window.addEventListener('touchcancel', endHandler, true);
        }

        function ensureModalDragHandle(modalEl) {
            const panel = getModalPanel(modalEl);
            if (!panel || panel.dataset.dragHandleInitialized === 'true' || modalEl.classList.contains('settings-side-modal')) return;

            let handle = panel.querySelector('[data-modal-drag-handle]') || panel.querySelector('.modal-drag-handle');
            if (!handle) {
                handle = document.createElement('div');
                handle.className = 'modal-drag-handle';
                handle.setAttribute('aria-hidden', 'true');
                handle.innerHTML = '<span class="modal-drag-pill"></span>';
                panel.prepend(handle);
            }

            handle.addEventListener('mousedown', (event) => startModalDrag(event, modalEl));
            handle.addEventListener('touchstart', (event) => startModalDrag(event, modalEl), { passive: false });
            panel.dataset.dragHandleInitialized = 'true';
        }

        function fitModalToViewport(modalEl) {
            if (!modalEl) return;
            const panel = getModalPanel(modalEl);
            if (!panel) return;
            const safeMargin = 16;
            const maxHeight = Math.max(220, window.innerHeight - (safeMargin * 2));
            panel.style.maxHeight = `${maxHeight}px`;
            if (modalEl.classList.contains('settings-side-modal-anchored')) return;
            if (panel.style.position === 'fixed') {
                const currentLeft = parseFloat(panel.style.left);
                const currentTop = parseFloat(panel.style.top);
                const nextPosition = clampModalFixedPosition(
                    panel,
                    Number.isFinite(currentLeft) ? currentLeft : safeMargin,
                    Number.isFinite(currentTop) ? currentTop : safeMargin
                );
                panel.style.left = `${Math.round(nextPosition.left)}px`;
                panel.style.top = `${Math.round(nextPosition.top)}px`;
            }
        }

        function register(modalEl, config = {}) {
            if (!modalEl || !modalEl.id) return;
            modalEl.classList.add('app-modal');
            modalEl.setAttribute('aria-hidden', isOpen(modalEl) ? 'false' : 'true');
            inferAria(modalEl);
            ensureModalDragHandle(modalEl);

            const mergedConfig = {
                dismissOnOverlay: true,
                escClosable: true,
                focusSelector: null,
                ...config
            };

            modalConfigs.set(modalEl.id, mergedConfig);

            modalEl.addEventListener('click', (e) => {
                const modalConfig = modalConfigs.get(modalEl.id);
                if (!modalConfig?.dismissOnOverlay) return;
                if (e.target !== modalEl) return;
                close(modalEl);
            });
        }

        function updateConfig(modalEl, partialConfig = {}) {
            if (!modalEl || !modalEl.id) return;
            const existing = modalConfigs.get(modalEl.id) || {};
            modalConfigs.set(modalEl.id, { ...existing, ...partialConfig });
        }

        function open(modalEl, options = {}) {
            if (!modalEl || !modalEl.id) return;
            if (isTransitionGuarded(modalEl)) return;
            const alreadyOpen = isOpen(modalEl);
            const config = modalConfigs.get(modalEl.id) || {};
            const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            focusState.set(modalEl.id, previousFocus);

            if (!alreadyOpen) {
                modalEl.style.display = 'flex';
                modalEl.setAttribute('aria-hidden', 'false');
            } else {
                bringToFront(modalEl);
            }

            const panel = modalEl.querySelector('.modal');
            resetModalDragOffset(panel);
            const sourceEl = options.sourceEl instanceof HTMLElement ? options.sourceEl : null;
            if (panel && sourceEl) {
                const panelRect = panel.getBoundingClientRect();
                const triggerRect = sourceEl.getBoundingClientRect();
                const originX = Math.max(20, Math.min(panelRect.width - 20, (triggerRect.left + triggerRect.width / 2) - panelRect.left));
                const originY = Math.max(20, Math.min(panelRect.height - 20, (triggerRect.top + triggerRect.height / 2) - panelRect.top));
                panel.style.setProperty('--modal-origin-x', `${originX}px`);
                panel.style.setProperty('--modal-origin-y', `${originY}px`);
            } else if (panel) {
                panel.style.removeProperty('--modal-origin-x');
                panel.style.removeProperty('--modal-origin-y');
            }

            if (!modalStack.includes(modalEl.id)) modalStack.push(modalEl.id);
            syncModalStack();
            fitModalToViewport(modalEl);
            markTransition(modalEl);

            requestAnimationFrame(() => {
                if (modalEl.style.display === 'flex') {
                    modalEl.classList.add('is-open');
                }
            });

            const targetSelector = options.focusSelector || config.focusSelector;
            const explicitTarget = targetSelector ? modalEl.querySelector(targetSelector) : null;
            const focusables = getFocusableElements(modalEl);
            const fallbackTarget = modalEl.querySelector('.modal') || modalEl;
            const target = explicitTarget || focusables[0] || fallbackTarget;
            if (target && typeof target.focus === 'function') target.focus();

            applyBodyScrollLock();
            scheduleFloatingControlsRefresh();
        }

        function close(modalEl, options = {}) {
            if (!modalEl || !modalEl.id || !isOpen(modalEl)) return;
            if (isTransitionGuarded(modalEl)) return;
            if (activeModalDrag?.modalEl === modalEl) stopModalDrag();
            markTransition(modalEl);

            modalEl.style.display = 'none';
            modalEl.setAttribute('aria-hidden', 'true');
            modalEl.classList.remove('is-open');
            modalEl.style.removeProperty('z-index');
            const panel = modalEl.querySelector('.modal');
            if (panel) {
                panel.style.removeProperty('--modal-origin-x');
                panel.style.removeProperty('--modal-origin-y');
                panel.style.removeProperty('z-index');
                resetModalDragOffset(panel);
            }

            const idx = modalStack.indexOf(modalEl.id);
            if (idx >= 0) modalStack.splice(idx, 1);
            syncModalStack();
            applyBodyScrollLock();

            if (options.restoreFocus === false) return;
            const previousFocus = focusState.get(modalEl.id);
            if (previousFocus && document.contains(previousFocus) && typeof previousFocus.focus === 'function') {
                previousFocus.focus();
            }
            scheduleFloatingControlsRefresh();
        }

        function getActiveModal() {
            if (modalStack.length) {
                const id = modalStack[modalStack.length - 1];
                const top = document.getElementById(id);
                if (isOpen(top)) return top;
            }
            const openModals = getOpenModals();
            return openModals[openModals.length - 1] || null;
        }

        function refreshLayout() {
            getOpenModals().forEach((modalEl) => fitModalToViewport(modalEl));
            syncModalStack();
        }

        function setupGlobalKeyboard() {
            if (keydownBound) return;
            keydownBound = true;
            document.addEventListener('keydown', (e) => {
                const activeModal = getActiveModal();
                if (!activeModal) return;
                const config = modalConfigs.get(activeModal.id) || {};

                if (e.key === 'Escape' && config.escClosable !== false) {
                    e.preventDefault();
                    close(activeModal);
                    return;
                }

                if (e.key === 'Enter' && activeModal.id === 'confirmation-modal') {
                    const activeElement = document.activeElement;
                    const tagName = activeElement?.tagName?.toLowerCase?.() || '';
                    if (tagName !== 'textarea') {
                        const confirm = document.getElementById('confirmation-confirm-btn');
                        if (confirm && !confirm.disabled) {
                            e.preventDefault();
                            confirm.click();
                            return;
                        }
                    }
                }

                if (e.key === 'Tab') {
                    const focusables = getFocusableElements(activeModal);
                    if (!focusables.length) {
                        e.preventDefault();
                        const panel = activeModal.querySelector('.modal');
                        if (panel) panel.focus();
                        return;
                    }

                    const first = focusables[0];
                    const last = focusables[focusables.length - 1];
                    const current = document.activeElement;

                    if (e.shiftKey && current === first) {
                        e.preventDefault();
                        last.focus();
                    } else if (!e.shiftKey && current === last) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            });
        }

        return {
            register,
            updateConfig,
            open,
            close,
            isOpen,
            hasOpen: () => getOpenModals().length > 0,
            setupGlobalKeyboard,
            refreshLayout
        };
    })();

settingsManager = window.WTTSettingsManager?.create({
    appStorage,
    modalManager: ModalManager,
    elements: {
        callNotesInput,
        liveCallNotesInput,
        closeFloatingControlsSettingsBtn,
        closePaymentCyclesSettingsModalBtn,
        dailyQuestsSection,
        doneFloatingControlsSettingsBtn,
        donePaymentCyclesSettingsBtn,
        featureFloatingControlsToggle,
        featureFocusModeToggle,
        featureNotesToggle,
        featurePaymentCyclesToggle,
        featureRpgToggle,
        floatingControlsSettingsModal,
        focusWorkstrip,
        mobileSettingsOpenBtn,
        openDataHubBtn,
        openFloatingControlsSettingsBtn,
        openPaymentCyclesSettingsBtn,
        paymentCyclesConfig,
        paymentCyclesManagerPanel,
        paymentCyclesSection,
        paymentCyclesToggle,
        paymentCyclesToggleAllBtn,
        rpgProgressCard,
        settingsToggleBtn,
        settingsView,
        storageBar,
        storageUsedDisplay,
        tzSelect,
        resetTzBtn,
        achievementDetailModal,
        viewAllPaymentCyclesBtn
    },
    floatingControls: {
        activeCardCustomization: floatingActiveCardCustomization,
        activeShowAdjustToggle: floatingActiveShowAdjustToggle,
        activeShowEarningsToggle: floatingActiveShowEarningsToggle,
        activeShowRateToggle: floatingActiveShowRateToggle,
        activeShowTimerToggle: floatingActiveShowTimerToggle,
        featureStateNote: floatingFeatureStateNote,
        oneHandedToggle: floatingOneHandedToggle,
        previewContainer: floatingPreviewContainer,
        previewEnabledToggle: floatingPreviewEnabledToggle,
        previewRandomizeBtn: floatingPreviewRandomizeBtn,
        resetDefaultsBtn: floatingResetDefaultsBtn,
        resetPositionBtn: floatingResetPositionBtn,
        secondaryActionSelect: floatingSecondaryActionSelect,
        showActiveCardToggle: floatingShowActiveCardToggle,
        sizeModeSelect: floatingControlsSizeModeSelect
    },
    callbacks: {
        clearDetailModalPresentation,
        closeAchievementDetailModal,
        closeOtherDetailModals,
        detailModals,
        displayCalls,
        exitFocusMode,
        syncFocusModeButtonVisibility,
        getAchievementById,
        getFeatureFlags: () => featureFlags,
        getPaymentCyclesCount: () => Array.isArray(paymentCycles) ? paymentCycles.length : 0,
        getPaymentCyclesListExpanded: () => paymentCyclesListExpanded,
        getSelectedAchievementId: () => selectedAchievementId,
        getStorageData: () => ({
            rates,
            calls,
            dailyGoal,
            paymentCyclesEnabled,
            paymentCycles,
            sessionHistoryEntries,
            theme: appStorage.getItem('theme'),
            timeZone: appStorage.getItem('timeZone')
        }),
        isPaymentCyclesManagerOpen,
        markOnboardingSettingsSeen: () => {
            const state = loadOnboardingState();
            state.dismissed.settings = true;
            state.seen = true;
            if (!state.completed || typeof state.completed !== 'object') {
                state.completed = { rate: false, call: false, settings: false };
            }
            state.completed.settings = true;
            saveOnboardingState(state);
        },
        openDataHubModal,
        queueWorkstripSync,
        renderAchievementsModal,
        renderPaymentCycles,
        saveFeatureFlags,
        saveFloatingDockManualPosition,
        savePaymentCycles,
        setActiveAppSection: (section) => setActiveAppSection(section),
        setFloatingDockManualPosition: (value) => { floatingDockManualPosition = value; },
        setPaymentCyclesEnabled: (value) => { paymentCyclesEnabled = value; },
        setPaymentCyclesListExpanded: (expanded, count) => {
            if (typeof count === 'number') {
                setPaymentCyclesListExpanded(expanded, count);
                return;
            }
            paymentCyclesListExpanded = !!expanded;
        },
        setUserTimeZone,
        showToast,
        startFloatingPreviewAutoRefresh,
        stopFloatingPreviewAutoRefresh,
        updateFloatingCallControls,
        updateFloatingPreview,
        updateLocalTime,
        updateOnboardingCues,
        updateRpgProgress,
        updateStatistics,
        ensurePaymentCyclesDataLoaded: () => {
            if (Array.isArray(paymentCycles)) return;
            try {
                const stored = JSON.parse(appStorage.getItem('paymentCycles'));
                paymentCycles = Array.isArray(stored) ? stored : [];
            } catch (error) {
                paymentCycles = [];
            }
        }
    },
    state: {
        enableFloatingPreviewTesting: ENABLE_FLOATING_PREVIEW_TESTING
    }
});

function isAnyAppModalOpen() {
    return Array.from(document.querySelectorAll('.app-modal')).some(el => el.style.display === 'flex');
}

function getModalQaSnapshot() {
    const modals = Array.from(document.querySelectorAll('.app-modal'));
    return modals.map((modalEl) => {
        const panel = modalEl.querySelector('.modal');
        const titleId = panel?.getAttribute('aria-labelledby') || '';
        const descId = panel?.getAttribute('aria-describedby') || '';
        return {
            id: modalEl.id,
            open: modalEl.style.display === 'flex',
            ariaHidden: modalEl.getAttribute('aria-hidden'),
            hasDialogRole: panel?.getAttribute('role') === 'dialog',
            hasAriaModal: panel?.getAttribute('aria-modal') === 'true',
            hasTitleRef: !!titleId,
            hasDescRef: !!descId
        };
    });
}

function isDockActuallyVisible() {
    return !!floatingCallControls && floatingCallControls.style.display === 'flex';
}

function clampFloatingDockManualPosition(pos) {
    const fallback = { x: 16, y: 16 };
    const candidateX = Number(pos?.x);
    const candidateY = Number(pos?.y);
    if (!Number.isFinite(candidateX) || !Number.isFinite(candidateY)) return fallback;
    if (!floatingCallControls) return { x: candidateX, y: candidateY };

    const viewportW = Math.max(window.innerWidth || 0, 320);
    const viewportH = Math.max(window.innerHeight || 0, 320);
    const rect = floatingCallControls.getBoundingClientRect();
    const width = Math.max(rect.width || 0, 56);
    const height = Math.max(rect.height || 0, 56);
    const maxX = Math.max(8, viewportW - width - 8);
    const maxY = Math.max(8, viewportH - height - 8);
    return {
        x: Math.min(maxX, Math.max(8, candidateX)),
        y: Math.min(maxY, Math.max(8, candidateY))
    };
}

function saveFloatingDockManualPosition(pos) {
    try {
        if (!pos) {
            pendingStorageWrites.delete(FLOATING_DOCK_POSITION_KEY);
            appStorage.removeItem(FLOATING_DOCK_POSITION_KEY);
            return;
        }
        queueStorageWrite(FLOATING_DOCK_POSITION_KEY, JSON.stringify(pos));
    } catch (error) {
        console.warn('Could not save floating dock position', error);
    }
}

function loadFloatingDockManualPosition() {
    try {
        const raw = appStorage.getItem(FLOATING_DOCK_POSITION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        const clamped = clampFloatingDockManualPosition(parsed);
        return Number.isFinite(clamped.x) && Number.isFinite(clamped.y) ? clamped : null;
    } catch {
        return null;
    }
}

function applyFloatingDockManualPosition(pos) {
    if (!floatingCallControls || !pos) return;
    const clamped = clampFloatingDockManualPosition(pos);
    floatingDockManualPosition = clamped;
    floatingCallControls.style.left = `${Math.round(clamped.x)}px`;
    floatingCallControls.style.top = `${Math.round(clamped.y)}px`;
    floatingCallControls.style.right = 'auto';
    floatingCallControls.style.bottom = 'auto';
}

function startFloatingDockDrag(event) {
    if (!floatingCallControls || !event) return;
    const pointerId = Number(event.pointerId);
    if (!Number.isFinite(pointerId)) return;
    if (event.button !== undefined && event.button !== 0) return;
    if (!isDockActuallyVisible()) return;

    const rect = floatingCallControls.getBoundingClientRect();
    floatingDockManualPosition = clampFloatingDockManualPosition({ x: rect.left, y: rect.top });
    applyFloatingDockManualPosition(floatingDockManualPosition);

    floatingDockDragState = {
        pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: floatingDockManualPosition.x,
        originY: floatingDockManualPosition.y
    };

    floatingCallControls.classList.add('dragging');
    try {
        event.currentTarget?.setPointerCapture?.(pointerId);
    } catch {}
    event.preventDefault();
}

function handleFloatingDockPointerMove(event) {
    if (!floatingDockDragState || !floatingCallControls) return;
    if (event.pointerId !== floatingDockDragState.pointerId) return;
    const deltaX = event.clientX - floatingDockDragState.startX;
    const deltaY = event.clientY - floatingDockDragState.startY;
    const nextPos = clampFloatingDockManualPosition({
        x: floatingDockDragState.originX + deltaX,
        y: floatingDockDragState.originY + deltaY
    });
    applyFloatingDockManualPosition(nextPos);
}

function endFloatingDockDrag(event) {
    if (!floatingDockDragState) return;
    if (event && event.pointerId !== floatingDockDragState.pointerId) return;
    floatingDockDragState = null;
    if (floatingCallControls) floatingCallControls.classList.remove('dragging');
    if (floatingDockManualPosition) {
        const clamped = clampFloatingDockManualPosition(floatingDockManualPosition);
        applyFloatingDockManualPosition(clamped);
        saveFloatingDockManualPosition(clamped);
    }
}

function clampFloatingDockPositionToViewport() {
    if (!floatingDockManualPosition || !floatingCallControls) return;
    const clamped = clampFloatingDockManualPosition(floatingDockManualPosition);
    applyFloatingDockManualPosition(clamped);
    saveFloatingDockManualPosition(clamped);
}

function shouldAutoCollapseFloatingDock() {
    return window.innerWidth > 768 && !isStandaloneDisplayMode();
}

function setFloatingDockCollapsed(collapsed) {
    floatingDockCollapsed = shouldAutoCollapseFloatingDock() ? !!collapsed : false;
    if (!floatingCallControls) return;
    floatingCallControls.classList.toggle('dock-collapsed', floatingDockCollapsed);
    if (floatingDockMiniBtn) floatingDockMiniBtn.style.display = floatingDockCollapsed ? 'inline-flex' : 'none';
}

function scheduleFloatingDockAutoHide() {
    if (floatingDockIdleTimer) clearTimeout(floatingDockIdleTimer);
    if (!isDockActuallyVisible()) return;
    if (!shouldAutoCollapseFloatingDock()) {
        setFloatingDockCollapsed(false);
        return;
    }
    floatingDockIdleTimer = setTimeout(() => {
        if (isDockActuallyVisible() && !isAnyAppModalOpen()) {
            setFloatingDockCollapsed(true);
        }
    }, 4500);
}

function expandFloatingDockWithAnimation() {
    if (!floatingCallControls) return;
    if (floatingDockExpandTimer) clearTimeout(floatingDockExpandTimer);
    setFloatingDockCollapsed(false);
    floatingCallControls.classList.add('dock-animate-expand');
    floatingDockExpandTimer = setTimeout(() => {
        floatingCallControls.classList.remove('dock-animate-expand');
    }, 220);
    if (shouldAutoCollapseFloatingDock()) {
        scheduleFloatingDockAutoHide();
    }
}

function resolveDockMode(modePreference) {
    if (modePreference !== 'auto') return modePreference;
    if (window.innerWidth <= 700) return 'compact';
    if (window.innerWidth <= 1150) return 'compact';
    return 'full';
}

function updateFloatingActiveCard(flags, liveCallActive) {
    if (!floatingActiveCard || !floatingActiveTimer || !floatingActiveEarnings || !floatingActiveRate) return;
    const showCard = !!flags.floatingShowActiveCard && liveCallActive;
    floatingActiveCard.style.display = showCard ? '' : 'none';
    if (!showCard) return;

    const elapsed = liveCallStart ? Math.max(0, Date.now() - liveCallStart) : 0;
    floatingActiveTimer.textContent = formatTime(elapsed);
    floatingActiveEarnings.textContent = formatEarnings(calculateEarnings(elapsed, currentCallRate || getSelectedRateAmount()));
    floatingActiveRate.textContent = `Rate: ${rateSelect.value || '--'}`;

    floatingActiveTimer.style.display = flags.floatingActiveShowTimer ? '' : 'none';
    floatingActiveEarnings.style.display = flags.floatingActiveShowEarnings ? '' : 'none';
    floatingActiveRate.style.display = flags.floatingActiveShowRate ? '' : 'none';
    if (floatingActiveAdjustControls) {
        const inIconMode = !!floatingCallControls?.classList.contains('floating-icon');
        floatingActiveAdjustControls.style.display = (flags.floatingActiveShowAdjust && !inIconMode) ? '' : 'none';
    }
}

function animateFloatingPrimaryTransition() {
    if (!floatingCallControls) return;
    floatingCallControls.classList.add('dock-animate-expand');
    if (floatingDockExpandTimer) clearTimeout(floatingDockExpandTimer);
    floatingDockExpandTimer = setTimeout(() => {
        floatingCallControls.classList.remove('dock-animate-expand');
    }, 220);
}

function updateFloatingSecondaryAction(flags) {
    if (!floatingSecondaryActionBtn || !floatingSecondaryActionIcon || !floatingSecondaryActionLabel) return;
    const action = flags.floatingSecondaryAction || 'add';
    if (action === 'none') {
        floatingSecondaryActionBtn.style.display = 'none';
        return;
    }
    floatingSecondaryActionBtn.style.display = 'flex';
    if (action === 'goto') {
        floatingSecondaryActionIcon.className = 'fas fa-arrow-up';
        floatingSecondaryActionLabel.textContent = 'Go to Controls';
        floatingSecondaryActionBtn.setAttribute('aria-label', 'Go to Call Controls');
    } else {
        floatingSecondaryActionIcon.className = 'fas fa-plus';
        floatingSecondaryActionLabel.textContent = 'Add Call';
        floatingSecondaryActionBtn.setAttribute('aria-label', 'Add Call');
    }
}

function computeFloatingDockOffset() {
    let bottomOffset = window.innerWidth <= 640 ? 12 : 16;

    const footer = document.querySelector('footer');
    if (footer) {
        const r = footer.getBoundingClientRect();
        if (r.top < window.innerHeight) {
            bottomOffset += Math.max(0, window.innerHeight - r.top) + 8;
        }
    }

    const toast = document.querySelector('.app-toast');
    if (toast && getComputedStyle(toast).opacity !== '0') {
        const r = toast.getBoundingClientRect();
        if (r.top < window.innerHeight) {
            bottomOffset += Math.max(0, window.innerHeight - r.top) + 8;
        }
    }

    return bottomOffset;
}

function avoidFocusedInputOverlap(side) {
    const activeEl = document.activeElement;
    if (!activeEl || !(activeEl instanceof HTMLElement)) return side;
    const tag = activeEl.tagName.toLowerCase();
    if (!['input', 'textarea', 'select'].includes(tag)) return side;
    const rect = activeEl.getBoundingClientRect();
    const nearRight = rect.right > window.innerWidth * 0.62;
    const nearLeft = rect.left < window.innerWidth * 0.38;
    if (side === 'right' && nearRight) return 'left';
    if (side === 'left' && nearLeft) return 'right';
    return side;
}

function isElementVisibleInViewport(el, minVisibleRatio = 0.2) {
    if (!el || !(el instanceof HTMLElement)) return false;
    const rect = el.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;

    if (rect.width <= 0 || rect.height <= 0) return false;
    if (rect.bottom <= 0 || rect.top >= viewportHeight) return false;
    if (rect.right <= 0 || rect.left >= viewportWidth) return false;

    const visibleHeight = Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0);
    const visibleWidth = Math.min(rect.right, viewportWidth) - Math.max(rect.left, 0);
    if (visibleHeight <= 0 || visibleWidth <= 0) return false;

    const visibleArea = visibleHeight * visibleWidth;
    const totalArea = rect.width * rect.height;
    if (totalArea <= 0) return false;

    return (visibleArea / totalArea) >= minVisibleRatio;
}

function refreshFloatingVisibilityObservers() {
    if (!('IntersectionObserver' in window)) return;
    if (!floatingVisibilityObserver || !callControlsCard) return;

    const activeMainButton = endCallBtn.style.display === 'none' ? startCallBtn : endCallBtn;
    if (observedFloatingPrimaryButton === activeMainButton) return;

    if (observedFloatingPrimaryButton) {
        floatingVisibilityObserver.unobserve(observedFloatingPrimaryButton);
    }

    observedFloatingPrimaryButton = activeMainButton || null;
    activeCallButtonVisibleInViewport = false;

    if (observedFloatingPrimaryButton) {
        floatingVisibilityObserver.observe(observedFloatingPrimaryButton);
    }
}

function setupFloatingVisibilityObservers() {
    if (!('IntersectionObserver' in window)) return;
    if (!callControlsCard || floatingVisibilityObserver) return;

    floatingVisibilityObserver = new IntersectionObserver((entries) => {
        let shouldRefresh = false;
        entries.forEach((entry) => {
            const ratio = Number(entry.intersectionRatio || 0);
            if (entry.target === callControlsCard) {
                const nextVisible = entry.isIntersecting && ratio >= 0.18;
                if (nextVisible !== callControlsVisibleInViewport) {
                    callControlsVisibleInViewport = nextVisible;
                    shouldRefresh = true;
                }
                return;
            }

            if (entry.target === observedFloatingPrimaryButton) {
                const nextVisible = entry.isIntersecting && ratio >= 0.45;
                if (nextVisible !== activeCallButtonVisibleInViewport) {
                    activeCallButtonVisibleInViewport = nextVisible;
                    shouldRefresh = true;
                }
            }
        });

        if (shouldRefresh) {
            scheduleFloatingControlsRefresh();
        }
    }, {
        threshold: [0, 0.18, 0.45, 1]
    });

    floatingVisibilityObserver.observe(callControlsCard);
    refreshFloatingVisibilityObservers();
}

function updateFloatingCallControls(flags = featureFlags) {
    queueWorkstripSync();
    flushPendingLiveCallInfoVisibilityIfVisible();
    if (!floatingCallControls || !floatingStartCallBtn || !floatingEndCallBtn || !callControlsCard) return;

    refreshFloatingVisibilityObservers();

    const enabled = !!flags?.floatingCallControls;
    if (!enabled) {
        floatingCallControls.style.display = 'none';
        floatingCallControls.classList.remove('dock-visible');
        floatingCallControls.classList.remove('show-icon-details');
        return;
    }

    if (isAnyAppModalOpen()) {
        floatingCallControls.style.display = 'none';
        floatingCallControls.classList.remove('dock-visible');
        floatingCallControls.classList.remove('show-icon-details');
        return;
    }

    const activeMainButton = endCallBtn.style.display === 'none' ? startCallBtn : endCallBtn;
    const controlsCardVisible = floatingVisibilityObserver
        ? callControlsVisibleInViewport
        : isElementVisibleInViewport(callControlsCard, 0.18);
    const mainButtonVisible = floatingVisibilityObserver
        ? activeCallButtonVisibleInViewport
        : isElementVisibleInViewport(activeMainButton, 0.45);

    if (controlsCardVisible || mainButtonVisible) {
        floatingCallControls.style.display = 'none';
        floatingCallControls.classList.remove('dock-visible');
        floatingCallControls.classList.remove('show-icon-details');
        return;
    }

    const effectiveMode = resolveDockMode(flags?.floatingControlsSizeMode || 'auto');

    floatingCallControls.classList.remove('floating-compact', 'floating-icon');
    if (effectiveMode === 'compact') floatingCallControls.classList.add('floating-compact');
    if (effectiveMode === 'icon') floatingCallControls.classList.add('floating-icon');
    floatingCallControls.classList.toggle('one-handed', !!flags.floatingOneHanded && window.innerWidth <= 900);

    if (floatingDockManualPosition) {
        applyFloatingDockManualPosition(floatingDockManualPosition);
    } else {
        const side = avoidFocusedInputOverlap('right');
        const bottomOffset = computeFloatingDockOffset();
        floatingCallControls.style.top = 'auto';
        floatingCallControls.style.bottom = `${bottomOffset}px`;
        if (side === 'left') {
            floatingCallControls.style.left = '1rem';
            floatingCallControls.style.right = 'auto';
        } else {
            floatingCallControls.style.right = '1rem';
            floatingCallControls.style.left = 'auto';
        }
    }

    const liveCallActive = !!liveCallStart || endCallBtn.style.display !== 'none';
    floatingStartCallBtn.style.display = liveCallActive ? 'none' : 'flex';
    floatingEndCallBtn.style.display = liveCallActive ? 'flex' : 'none';
    if (floatingDockMiniIcon) {
        floatingDockMiniIcon.className = liveCallActive ? 'fas fa-stop' : 'fas fa-play';
    }

    const showDenseExtras = effectiveMode !== 'icon';
    const iconDetailsEnabled = effectiveMode === 'icon'
        && liveCallActive
        && !!flags.floatingShowActiveCard
        && (!!flags.floatingActiveShowTimer || !!flags.floatingActiveShowEarnings || !!flags.floatingActiveShowRate);
    if (floatingSecondaryActionBtn) {
        floatingSecondaryActionBtn.style.display = showDenseExtras ? '' : 'none';
    }
    if (showDenseExtras) {
        updateFloatingSecondaryAction(flags);
    }
    updateFloatingActiveCard(flags, liveCallActive);

    if (floatingCallControls) {
        floatingCallControls.classList.toggle('show-icon-details', iconDetailsEnabled);
    }
    if (!showDenseExtras && !iconDetailsEnabled && floatingActiveCard) {
        floatingActiveCard.style.display = 'none';
    }

    const firstShow = floatingCallControls.style.display !== 'flex';
    floatingCallControls.style.display = 'flex';
    floatingCallControls.classList.add('dock-visible');
    if (!shouldAutoCollapseFloatingDock()) {
        setFloatingDockCollapsed(false);
        return;
    }
    if (firstShow) {
        setFloatingDockCollapsed(false);
        scheduleFloatingDockAutoHide();
    }
}

const scheduleFloatingControlsRefresh = createRafScheduler(() => {
    updateFloatingCallControls(featureFlags);
});

const scheduleDetailPanelsReflow = createRafScheduler(() => {
    detailModals().forEach((modalEl) => {
        if (modalEl && ModalManager.isOpen(modalEl)) {
            applyDetailModalPresentation(modalEl);
            positionDetailModal(modalEl);
        } else if (modalEl) {
            clearDetailModalPresentation(modalEl);
        }
    });
    ModalManager.refreshLayout();
});

const scheduleModalLayoutRefresh = createRafScheduler(() => {
    ModalManager.refreshLayout();
});
    
    // Load from appStorage
    let rates, calls, dailyGoal, paymentCyclesEnabled, paymentCycles, lastSelectedRate;
    let damagedStoredData = null;
    try {
        // Each saved value is read on its own. A damaged one never wipes the others.
        const storedData = loadCoreStoredData((key) => appStorage.getItem(key));
        rates = storedData.rates;
        calls = storedData.calls.filter((call) => call && typeof call === 'object' && !Array.isArray(call));
        // Daily goal: primary source is 'dailyGoal'. Fallback to legacy keys if needed.
        if (storedData.dailyGoal && typeof storedData.dailyGoal === 'object') {
            dailyGoal = storedData.dailyGoal;
        } else {
            const legacyAmount = Number(appStorage.getItem('dailyGoalUSD')) || 0;
            const legacyMinutes = Number(appStorage.getItem('dailyGoalMinutes')) || 0;
            dailyGoal = { amount: legacyAmount, minutes: legacyMinutes };
        }
        paymentCyclesEnabled = storedData.paymentCyclesEnabled;
        if (Object.keys(storedData.damaged).length) damagedStoredData = storedData;
        // Load payment cycles safely, prefer primary key but fallback to backup if primary is missing or corrupt
        (function() {
            try {
                const raw = appStorage.getItem('paymentCycles');
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed)) {
                        paymentCycles = parsed;
                        return;
                    }
                }
            } catch (e) {
                console.warn('Failed to parse paymentCycles from storage, will try backup.', e);
            }
            // try backup key
            try {
                const bak = appStorage.getItem('paymentCycles_backup');
                if (bak) {
                    const parsedBak = JSON.parse(bak);
                    if (Array.isArray(parsedBak)) {
                        paymentCycles = parsedBak;
                        console.info('Restored paymentCycles from backup.');
                        return;
                    }
                }
            } catch (e2) {
                console.warn('Failed to parse paymentCycles backup.', e2);
            }
            paymentCycles = [];
        })();
        lastSelectedRate = appStorage.getItem('lastSelectedRate') || null;

        // Migration: Add IDs to existing calls that don't have them
        calls = calls.map(call => ({
            ...call,
            id: call.id || generateUUID()
        }));
    } catch (e) {
        // Something unexpected. Nothing is erased: a full copy of what is saved is kept first.
        console.error('Could not read saved data. Keeping a copy and starting from what can be read.', e);
        saveRecoverySnapshot(buildRecoverySnapshot({
            reason: 'damaged-data',
            rawByKey: captureAllStoredData(),
            appVersion: APP_VERSION,
            summary: { unexpected: { status: 'unreadable', recovered: 0, dropped: 0 } }
        }));
        try { appStorage.setItem(USAGE_PENDING_ERROR_KEY, 'data-reset'); } catch (markError) { /* ignore */ }
        rates = [];
        calls = [];
        dailyGoal = { amount: 0, minutes: 0 };
        paymentCyclesEnabled = false;
        paymentCycles = [];
        lastSelectedRate = null;
    }
    dailyGoal = normalizeDailyGoal(dailyGoal);
    if (damagedStoredData) {
        // Keep the original text first. Only when that copy is safely stored are the damaged
        // values replaced by what could be read; otherwise they stay exactly as they were.
        // The copy holds everything that was saved, so the recovery file is complete. If the
        // browser has no room for that, a smaller copy with only the damaged values is kept.
        const damagedOnly = {};
        Object.keys(damagedStoredData.damaged).forEach((key) => { damagedOnly[key] = damagedStoredData.damaged[key].raw; });
        const everything = { ...captureAllStoredData(), ...damagedOnly };
        const makeCopy = (rawByKey) => buildRecoverySnapshot({
            reason: 'damaged-data',
            rawByKey,
            appVersion: APP_VERSION,
            summary: damagedStoredData.summary
        });
        let stored = saveRecoverySnapshot(makeCopy(everything));
        if (!stored) stored = saveRecoverySnapshot(makeCopy(damagedOnly));
        try { appStorage.setItem(USAGE_PENDING_ERROR_KEY, 'data-damaged'); } catch (markError) { /* ignore */ }
        if (stored) {
            try {
                if (damagedStoredData.damaged.rates) appStorage.setItem('rates', JSON.stringify(rates));
                if (damagedStoredData.damaged.calls) appStorage.setItem('calls', JSON.stringify(calls));
                if (damagedStoredData.damaged.dailyGoal) appStorage.setItem('dailyGoal', JSON.stringify(dailyGoal));
                if (damagedStoredData.damaged.paymentCyclesEnabled) appStorage.setItem('paymentCyclesEnabled', JSON.stringify(paymentCyclesEnabled));
            } catch (writeError) {
                console.warn('Could not rewrite repaired data', writeError);
            }
        }
    }

    let activeTimers = new Set();
    let liveCallTimerId = null;
    let sessionTrackerTimerId = null;
    let liveCallStart = null;
    let currentCallRate = null;
    let currentCallRateName = null;
    let isEditingCall = false;
    let callFormLastEdited = null;
    let callFormRateTouched = false;
    let editingCallId = null;
    let isEditingCycle = false;
    let editingCycleIndex = null;
    let callLogFilter = 'today';
    let callLogAnchorDate = new Date();
    let floatingDockCollapsed = false;
    let floatingDockIdleTimer = null;
    let floatingDockExpandTimer = null;
    let floatingDockManualPosition = null;
    let floatingDockDragState = null;
    let lastActiveCallPersistAt = 0;
    let cachedTimeZoneFormatters = { tz: null, date: null, time: null };
    let callsDatasetVersion = 0;
    let filteredCallsCache = { key: '', rows: [] };
    let callLogSort = { key: 'startTime', direction: 'desc' };
    let callLogSearchQuery = '';
    let callLogRateFilter = '';
    let callLogSearchDebounceTimer = null;
    let openCallLogActionsMenu = null;
    let callLogRenderTicket = 0;
    let callLogRenderState = null;
    let sessionHistoryEditingId = null;
    let sessionCalendarMonth = (() => { const now = new Date(); return { year: now.getFullYear(), month: now.getMonth() }; })();
    let sessionCalendarDay = null; // 'YYYY-MM-DD' or null (= recent sessions)
    let pendingStorageWrites = new Map();
    let storageWriteTimer = null;
    let pendingCsvImportFilter = 'all';
    let pendingExportFormat = null;
    let pendingImportMode = null;
    let paymentCyclesListExpanded = false;
    let trendMode = normalizeTrendMode(appStorage.getItem('trendMode'));
    let patternsMode = normalizePatternsMode(appStorage.getItem('patternsMode') || trendMode || 'hourly');
    let hourlyHeatmapMetric = normalizeHourlyHeatmapMetric(appStorage.getItem('hourlyHeatmapMetric'));
    let hourlyHeatmapAnchorDate = getHourlyHeatmapAnchorStorageDate();
    let trendAnchorDate = getTrendAnchorStorageDate();
    let patternsDetailState = null;
    let hourlyHeatmapWindowStartMs = 0;
    let hourlyHeatmapWindowEndMs = 0;
    let rpgXpBreakdownExpanded = appStorage.getItem('rpgXpBreakdownExpanded') === '1';
    if (trendMode === 'weekly') {
        trendAnchorDate = clampTrendAnchorToToday(new Date());
    }
    let sessionTrackerState = loadSessionTrackerState();
    let sessionHistoryEntries = loadSessionHistoryState();
    let sessionAutomationSettings = loadSessionAutomationSettings();
    const CALL_LOG_RENDER_CHUNK_SIZE = 120;
    const CALL_LOG_RENDER_AHEAD_PX = 180;
    const RPG_CALL_ELIGIBILITY_MIGRATION_KEY = 'wtt_rpg_call_eligibility_migrated_v1';
    const FLOATING_DOCK_POSITION_KEY = 'floatingDockManualPosition';

    function getTrendAnchorStorageDate() {
        const raw = parseDateInput(appStorage.getItem('trendAnchorDate') || '');
        return clampTrendAnchorToToday(raw || new Date());
    }

    function getHourlyHeatmapAnchorStorageDate() {
        const raw = parseDateInput(appStorage.getItem('hourlyHeatmapAnchorDate') || '');
        return clampTrendAnchorToToday(raw || new Date());
    }

    function saveTrendPreferences() {
        queueStorageWrite('trendMode', trendMode);
        queueStorageWrite('trendAnchorDate', formatDateForInput(trendAnchorDate));
    }

    function savePatternsPreference() {
        queueStorageWrite('patternsMode', patternsMode);
    }

    function saveHourlyHeatmapMetricPreference() {
        queueStorageWrite('hourlyHeatmapMetric', hourlyHeatmapMetric);
    }

    function saveHourlyHeatmapAnchorPreference() {
        queueStorageWrite('hourlyHeatmapAnchorDate', formatDateForInput(hourlyHeatmapAnchorDate));
    }

    function loadSessionTrackerState() {
        try {
            const raw = JSON.parse(appStorage.getItem(SESSION_TRACKER_KEY) || '{}');
            return normalizeSessionTrackerState(raw);
        } catch (error) {
            return getSessionDefaultState();
        }
    }

    function saveSessionTrackerState() {
        const normalized = normalizeSessionTrackerState(sessionTrackerState);
        sessionTrackerState = normalized;
        queueStorageWrite(SESSION_TRACKER_KEY, JSON.stringify(normalized));
    }

    function loadSessionAutomationSettings() {
        try {
            return normalizeSessionAutomationSettings(JSON.parse(appStorage.getItem(SESSION_AUTOMATION_KEY) || '{}'));
        } catch (error) {
            return getSessionAutomationDefaults();
        }
    }

    function saveSessionAutomationSettings() {
        sessionAutomationSettings = normalizeSessionAutomationSettings(sessionAutomationSettings);
        queueStorageWrite(SESSION_AUTOMATION_KEY, JSON.stringify(sessionAutomationSettings));
    }

    function loadSessionHistoryState() {
        try {
            const raw = JSON.parse(appStorage.getItem(SESSION_HISTORY_KEY) || '[]');
            return normalizeSessionHistoryEntries(raw);
        } catch {
            return [];
        }
    }

    function saveSessionHistoryState() {
        sessionHistoryEntries = normalizeSessionHistoryEntries(sessionHistoryEntries);
        queueStorageWrite(SESSION_HISTORY_KEY, JSON.stringify(sessionHistoryEntries));
    }

    function clearSessionHistoryState() {
        sessionHistoryEntries = [];
        saveSessionHistoryState();
    }

    function getSessionEarningsBetween(startMs, endMs) {
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return 0;
        let total = 0;
        for (const call of calls) {
            const callStartMs = getCallStartMs(call);
            const callEndMs = getCallEndMs(call);
            if (!Number.isFinite(callStartMs) || !Number.isFinite(callEndMs) || callEndMs <= callStartMs) continue;
            if (callEndMs > startMs && callStartMs < endMs) {
                total += Number(call?.earned) || 0;
            }
        }
        return Math.max(0, total);
    }

    function countSessionCallsBetween(startMs, endMs) {
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return 0;
        let count = 0;
        for (const call of calls) {
            const callStartMs = getCallStartMs(call);
            const callEndMs = getCallEndMs(call);
            if (!Number.isFinite(callStartMs) || !Number.isFinite(callEndMs) || callEndMs <= callStartMs) continue;
            if (callEndMs > startMs && callStartMs < endMs) {
                count += 1;
            }
        }
        return Math.max(0, count);
    }

    function getSessionTalkTimeBetween(startMs, endMs) {
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return 0;
        let talkMs = 0;
        for (const call of calls) {
            const callStartMs = getCallStartMs(call);
            const callEndMs = getCallEndMs(call);
            if (!Number.isFinite(callStartMs) || !Number.isFinite(callEndMs) || callEndMs <= callStartMs) continue;
            const overlapStart = Math.max(startMs, callStartMs);
            const overlapEnd = Math.min(endMs, callEndMs);
            if (overlapEnd > overlapStart) {
                talkMs += overlapEnd - overlapStart;
            }
        }
        return Math.max(0, talkMs);
    }

    function computeCompletedSessionMetricsForWindow(startMs, endMs, pauses = []) {
        const safeStartMs = Number(startMs);
        const safeEndMs = Number(endMs);
        if (!Number.isFinite(safeStartMs) || !Number.isFinite(safeEndMs) || safeEndMs <= safeStartMs) return null;
        // Time the session was paused inside this window does not count as available time.
        const pausedMs = getSessionPausedMsBetween(pauses, safeStartMs, safeEndMs);
        const availableMs = Math.max(0, safeEndMs - safeStartMs - pausedMs);
        const rawTalkMs = getSessionTalkTimeBetween(safeStartMs, safeEndMs);
        const talkMs = Math.max(0, Math.min(rawTalkMs, availableMs));
        const callCount = countSessionCallsBetween(safeStartMs, safeEndMs);
        const idleMs = Math.max(0, availableMs - talkMs);
        const utilization = availableMs > 0 ? (talkMs / availableMs) * 100 : 0;
        const earned = getSessionEarningsBetween(safeStartMs, safeEndMs);
        return {
            startedAtMs: safeStartMs,
            endedAtMs: safeEndMs,
            availableMs,
            talkMs,
            callCount,
            idleMs,
            utilization,
            earned,
            pauseCount: 0
        };
    }

    function upsertSessionHistoryEntry(entry) {
        if (!entry || typeof entry !== 'object') return;
        const existingEntries = Array.isArray(sessionHistoryEntries) ? sessionHistoryEntries : [];
        const filtered = existingEntries.filter((item) => String(item?.id || '') !== String(entry.id || ''));
        sessionHistoryEntries = [entry, ...filtered];
        saveSessionHistoryState();
    }

    function removeSessionHistoryEntry(entryId) {
        const safeId = String(entryId || '').trim();
        if (!safeId) return;
        sessionHistoryEntries = normalizeSessionHistoryEntries(sessionHistoryEntries)
            .filter((entry) => String(entry?.id || '') !== safeId);
        saveSessionHistoryState();
    }

    function buildCompletedSessionHistoryEntry(metrics, endedAtMs = Date.now(), pauseCount = 0, endedBy = 'manual') {
        const startedFromState = Number(sessionTrackerState?.startMs);
        const fallbackStart = endedAtMs - Math.max(0, Number(metrics?.elapsedMs) || 0);
        const startedAtMs = Number.isFinite(startedFromState) && startedFromState > 0
            ? startedFromState
            : Math.max(0, fallbackStart);
        const safeEndedAtMs = Math.max(startedAtMs, endedAtMs);
        const earned = getSessionEarningsBetween(startedAtMs, safeEndedAtMs);
        return {
            id: `${safeEndedAtMs}-${Math.random().toString(16).slice(2, 8)}`,
            startedAtMs,
            endedAtMs: safeEndedAtMs,
            talkMs: Math.max(0, Number(metrics?.talkMs) || 0),
            idleMs: Math.max(0, Number(metrics?.idleMs) || 0),
            availableMs: Math.max(0, Number(metrics?.availableMs) || 0),
            utilization: Math.max(0, Math.min(100, Number(metrics?.utilization) || 0)),
            callCount: Math.max(0, Math.round(Number(metrics?.callCount) || 0)),
            pauseCount: Math.max(0, Math.round(Number(pauseCount) || 0)),
            pauses: getSessionPausesForHistory(sessionTrackerState, safeEndedAtMs),
            startedBy: normalizeSessionActor(sessionTrackerState?.origin),
            endedBy: normalizeSessionActor(endedBy),
            earned
        };
    }

    function appendSessionHistoryEntry(entry) {
        if (!entry || typeof entry !== 'object') return;
        sessionHistoryEntries = [entry, ...(Array.isArray(sessionHistoryEntries) ? sessionHistoryEntries : [])];
        saveSessionHistoryState();
    }

    // Analytics > Time: stats from finished work sessions of the last 30 days.
    function renderAnalyticsTime(entries) {
        const grid = document.getElementById('analytics-time-grid');
        if (!grid) return;
        const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
        const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const recent = entries.filter((entry) => entry.endedAtMs >= since);
        document.getElementById('analytics-time-empty')?.classList.toggle('hidden', recent.length > 0);
        const sum = (key) => recent.reduce((total, entry) => total + (Number(entry[key]) || 0), 0);
        const talk = sum('talkMs');
        const idle = sum('idleMs');
        const available = sum('availableMs');
        const calls = sum('callCount');
        const earned = sum('earned');
        const pauses = sum('pauseCount');
        const lengths = recent.reduce((total, entry) => total + Math.max(0, entry.endedAtMs - entry.startedAtMs), 0);
        const autoStarted = recent.filter((entry) => entry.startedBy === 'auto').length;
        const autoEnded = recent.filter((entry) => entry.endedBy === 'auto').length;
        const n = recent.length;
        setText('time-stat-sessions', String(n));
        setText('time-stat-sessions-meta', n === 0 ? '--' : `${calls} call${calls === 1 ? '' : 's'} in total`);
        setText('time-stat-utilization', formatSessionPercent(available > 0 ? Math.min(100, (talk / available) * 100) : 0));
        setText('time-stat-talk', formatTime(talk));
        setText('time-stat-idle', `Idle ${formatTime(idle)}`);
        setText('time-stat-avg-length', formatTime(n > 0 ? lengths / n : 0));
        setText('time-stat-calls-per-session', n > 0 ? `${(calls / n).toFixed(1)} calls per session` : '-- calls per session');
        setText('time-stat-per-hour', formatEarnings(available > 0 ? earned / (available / 3600000) : 0));
        setText('time-stat-pauses', String(pauses));
        setText('time-stat-automation', n === 0 ? '--' : `${autoStarted} started and ${autoEnded} ended automatically`);

        const days = [0, 0, 0, 0, 0, 0, 0].map(() => ({ talk: 0, available: 0 }));
        recent.forEach((entry) => {
            const day = new Date(entry.startedAtMs).getDay();
            days[day].talk += Number(entry.talkMs) || 0;
            days[day].available += Number(entry.availableMs) || 0;
        });
        const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const order = [1, 2, 3, 4, 5, 6, 0];
        const wrap = document.getElementById('time-stat-weekdays');
        if (wrap) {
            wrap.innerHTML = order.map((i) => {
                const pct = days[i].available > 0 ? Math.min(100, (days[i].talk / days[i].available) * 100) : 0;
                return `<div class="analytics-time-day"><span class="analytics-time-day-name">${names[i]}</span>
                    <span class="analytics-time-day-track"><span class="analytics-time-day-fill" style="width:${pct.toFixed(1)}%"></span></span>
                    <span class="analytics-time-day-value">${days[i].available > 0 ? `${pct.toFixed(0)}%` : '--'}</span></div>`;
            }).join('');
        }
    }

    function setupAnalyticsTabs() {
        const tabs = { calls: document.getElementById('analytics-tab-calls'), time: document.getElementById('analytics-tab-time') };
        const panels = { calls: document.getElementById('analytics-calls-panel'), time: document.getElementById('analytics-time-panel') };
        if (!tabs.calls || !tabs.time || !panels.calls || !panels.time) return;
        const select = (name) => {
            Object.keys(tabs).forEach((key) => {
                const on = key === name;
                tabs[key].classList.toggle('is-active', on);
                tabs[key].setAttribute('aria-selected', String(on));
                panels[key].classList.toggle('hidden', !on);
            });
            try { sessionStorage.setItem('analyticsTab', name); } catch (error) { /* optional convenience */ }
        };
        tabs.calls.addEventListener('click', () => select('calls'));
        tabs.time.addEventListener('click', () => select('time'));
        let saved = 'calls';
        try { saved = sessionStorage.getItem('analyticsTab') === 'time' ? 'time' : 'calls'; } catch (error) { /* ignore */ }
        select(saved);
    }

    function getSessionDayKey(ms) {
        const d = new Date(ms);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function renderSessionDetails(entry) {
        const clock = (ms) => new Date(ms).toLocaleTimeString(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit' });
        const who = (value) => (value === 'auto' ? 'automatically' : 'by you');
        const pauses = Array.isArray(entry.pauses) ? entry.pauses : [];
        const pauseLines = pauses.length === 0
            ? '<li>No pauses.</li>'
            : pauses.map((pause) => `<li>Paused ${escapeHTML(clock(pause.startMs))} - ${escapeHTML(clock(pause.endMs))} (${escapeHTML(formatTime(Math.max(0, pause.endMs - pause.startMs)))}), ${pause.by === 'auto' ? 'automatic' : 'manual'}</li>`).join('');
        return `<div class="session-details-line">Started ${who(entry.startedBy)} at ${escapeHTML(clock(entry.startedAtMs))}; ended ${who(entry.endedBy)} at ${escapeHTML(clock(entry.endedAtMs))}.</div>
            <ul class="session-details-pauses">${pauseLines}</ul>`;
    }

    // Month calendar: each day with sessions shows how many, shaded by utilization. Clicking a day lists its sessions.
    function renderSessionCalendar(entries) {
        const wrap = document.getElementById('session-calendar');
        if (!wrap) return;
        const { year, month } = sessionCalendarMonth;
        const first = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const lead = (first.getDay() + 6) % 7; // Monday first
        const perDay = new Map();
        entries.forEach((entry) => {
            const key = getSessionDayKey(entry.startedAtMs);
            const slot = perDay.get(key) || { count: 0, talk: 0, available: 0 };
            slot.count += 1;
            slot.talk += Number(entry.talkMs) || 0;
            slot.available += Number(entry.availableMs) || 0;
            perDay.set(key, slot);
        });
        const label = first.toLocaleDateString(DISPLAY_LOCALE, { month: 'long', year: 'numeric' });
        const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n) => `<span class="session-cal-dow">${n}</span>`).join('');
        let cells = '';
        for (let i = 0; i < lead; i += 1) cells += '<span class="session-cal-empty"></span>';
        for (let day = 1; day <= daysInMonth; day += 1) {
            const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const slot = perDay.get(key);
            const util = slot && slot.available > 0 ? (slot.talk / slot.available) * 100 : 0;
            const level = !slot ? 0 : util >= 60 ? 3 : util >= 30 ? 2 : 1;
            const selected = key === sessionCalendarDay ? ' is-selected' : '';
            cells += `<button type="button" class="session-cal-day level-${level}${selected}" data-session-cal-day="${key}" aria-pressed="${key === sessionCalendarDay}" aria-label="${slot ? `${slot.count} session${slot.count === 1 ? '' : 's'}, ` : ''}${key}">
                <span class="session-cal-num">${day}</span>${slot ? `<span class="session-cal-count">${slot.count}</span>` : ''}</button>`;
        }
        wrap.setAttribute('title', sessionCalendarDay ? 'Press the selected day again to see recent sessions.' : 'Press a day to see its sessions. Darker days had more time spent talking.');
        wrap.innerHTML = `<div class="session-cal-head">
                <button type="button" class="session-cal-nav" data-session-cal-nav="-1" aria-label="Previous month"><i class="fas fa-chevron-left"></i></button>
                <span class="session-cal-title">${escapeHTML(label)}</span>
                <button type="button" class="session-cal-nav" data-session-cal-nav="1" aria-label="Next month"><i class="fas fa-chevron-right"></i></button>
            </div>
            <div class="session-cal-grid">${names}${cells}</div>
`;
    }

    function setupSessionCalendar() {
        const wrap = document.getElementById('session-calendar');
        if (!wrap) return;
        wrap.addEventListener('click', (event) => {
            const nav = event.target?.closest?.('[data-session-cal-nav]');
            if (nav) {
                const step = Number(nav.getAttribute('data-session-cal-nav')) || 0;
                const d = new Date(sessionCalendarMonth.year, sessionCalendarMonth.month + step, 1);
                sessionCalendarMonth = { year: d.getFullYear(), month: d.getMonth() };
                renderSessionHistory();
                return;
            }
            const dayBtn = event.target?.closest?.('[data-session-cal-day]');
            if (dayBtn) {
                const key = dayBtn.getAttribute('data-session-cal-day');
                sessionCalendarDay = sessionCalendarDay === key ? null : key;
                renderSessionHistory();
            }
        });
    }

    function renderSessionHistory() {
        const entries = normalizeSessionHistoryEntries(sessionHistoryEntries);
        sessionHistoryEntries = entries;
        renderAnalyticsTime(entries);
        if (sessionHistoryCountLabel) {
            sessionHistoryCountLabel.textContent = entries.length === 0
                ? 'No sessions yet'
                : `${entries.length} session${entries.length === 1 ? '' : 's'} logged`;
        }
        if (!sessionHistoryList) return;
        if (sessionHistoryClearBtn) {
            sessionHistoryClearBtn.disabled = entries.length === 0;
            sessionHistoryClearBtn.classList.toggle('opacity-60', entries.length === 0);
            sessionHistoryClearBtn.classList.toggle('cursor-not-allowed', entries.length === 0);
        }

        if (entries.length === 0) {
            sessionHistoryList.innerHTML = '<p class="session-history-empty">No completed sessions yet.</p>';
            return;
        }

        renderSessionCalendar(entries);
        const heading = document.getElementById('session-history-heading');
        const dayEntries = sessionCalendarDay ? entries.filter((entry) => getSessionDayKey(entry.startedAtMs) === sessionCalendarDay) : null;
        if (heading) {
            heading.textContent = dayEntries
                ? `Sessions on ${new Date(`${sessionCalendarDay}T12:00:00`).toLocaleDateString(DISPLAY_LOCALE, { weekday: 'long', month: 'long', day: 'numeric' })}`
                : 'Recent sessions';
        }
        if (dayEntries && dayEntries.length === 0) {
            sessionHistoryList.innerHTML = '<p class="session-history-empty">No sessions on this day.</p>';
            return;
        }
        const rows = (dayEntries || entries.slice(0, 12)).map((entry) => {
            const started = new Date(entry.startedAtMs);
            const ended = new Date(entry.endedAtMs);
            const dateLabel = started.toLocaleDateString(DISPLAY_LOCALE, { weekday: 'short', month: 'short', day: 'numeric' });
            const startTime = started.toLocaleTimeString(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit' });
            const endTime = ended.toLocaleTimeString(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit' });
            const sessionLength = Math.max(0, entry.endedAtMs - entry.startedAtMs);
            return `
                <div class="session-history-item" data-session-history-id="${escapeHTML(entry.id)}">
                    <div class="session-history-row">
                        <span class="session-history-date">${escapeHTML(dateLabel)}</span>
                        <span class="session-history-range">${escapeHTML(startTime)} - ${escapeHTML(endTime)}</span>
                    </div>
                    <div class="session-history-row">
                        <span class="session-history-chip">Len ${formatTime(sessionLength)}</span>
                        <span class="session-history-chip">Calls ${entry.callCount}</span>
                        <span class="session-history-chip">Talk ${formatTime(entry.talkMs)}</span>
                        <span class="session-history-chip">Idle ${formatTime(entry.idleMs)}</span>
                        <span class="session-history-chip">Util ${formatSessionPercent(entry.utilization)}</span>
                        <span class="session-history-chip">Earned ${formatEarnings(entry.earned)}</span>
                    </div>
                    <div class="session-history-details hidden" data-session-history-details-for="${escapeHTML(entry.id)}">${renderSessionDetails(entry)}</div>
                    <div class="session-history-row session-history-row-actions">
                        <button type="button" class="session-history-details-btn" data-session-history-details="${escapeHTML(entry.id)}" aria-expanded="false">
                            <i class="fas fa-list mr-1"></i>Details
                        </button>
                        <button type="button" class="session-history-edit-btn" data-session-history-edit="${escapeHTML(entry.id)}">
                            <i class="fas fa-pen mr-1"></i>Edit
                        </button>
                        <button type="button" class="session-history-delete-btn" data-session-history-delete="${escapeHTML(entry.id)}">
                            <i class="fas fa-trash mr-1"></i>Delete
                        </button>
                    </div>
                </div>
            `;
        });
        sessionHistoryList.innerHTML = rows.join('');
    }

    function clearSessionTrackerTimer() {
        if (!sessionTrackerTimerId) return;
        clearInterval(sessionTrackerTimerId);
        activeTimers.delete(sessionTrackerTimerId);
        sessionTrackerTimerId = null;
    }

    function ensureSessionTrackerTimer() {
        if (!sessionTrackerState?.active) {
            clearSessionTrackerTimer();
            return;
        }
        if (sessionTrackerTimerId) return;
        sessionTrackerTimerId = setInterval(() => {
            runSessionAutomationTick();
            renderSessionTracker();
        }, 1000);
        activeTimers.add(sessionTrackerTimerId);
    }

    function getSessionCallCount(state, now = Date.now()) {
        if (!state?.active || !Number.isFinite(state.startMs) || state.startMs <= 0) return 0;
        const windowStart = state.startMs;
        const windowEnd = Math.max(windowStart, now);
        let count = 0;

        for (const call of calls) {
            const callStartMs = getCallStartMs(call);
            const callEndMs = getCallEndMs(call);
            if (!Number.isFinite(callStartMs) || !Number.isFinite(callEndMs) || callEndMs <= callStartMs) continue;
            if (callEndMs > windowStart && callStartMs < windowEnd) {
                count += 1;
            }
        }

        const activeCallState = LiveCallSession.getState(now);
        if (activeCallState && Number.isFinite(activeCallState.start) && activeCallState.start > 0) {
            if (now > windowStart && activeCallState.start < windowEnd) {
                count += 1;
            }
        }

        return Math.max(0, count);
    }

    function getSessionTalkTimeMs(state, now = Date.now()) {
        if (!state?.active || !Number.isFinite(state.startMs) || state.startMs <= 0) return 0;
        const windowStart = state.startMs;
        const windowEnd = Math.max(windowStart, now);
        let talkMs = 0;

        for (const call of calls) {
            const callStartMs = getCallStartMs(call);
            const callEndMs = getCallEndMs(call);
            if (!Number.isFinite(callStartMs) || !Number.isFinite(callEndMs) || callEndMs <= callStartMs) continue;
            const overlapStart = Math.max(windowStart, callStartMs);
            const overlapEnd = Math.min(windowEnd, callEndMs);
            if (overlapEnd > overlapStart) {
                talkMs += overlapEnd - overlapStart;
            }
        }

        const activeCallState = LiveCallSession.getState(now);
        if (activeCallState && Number.isFinite(activeCallState.start) && activeCallState.start > 0) {
            const overlapStart = Math.max(windowStart, activeCallState.start);
            const overlapEnd = windowEnd;
            if (overlapEnd > overlapStart) {
                talkMs += overlapEnd - overlapStart;
            }
        }

        return Math.max(0, talkMs);
    }

    function getSessionComputedMetrics(now = Date.now()) {
        const state = normalizeSessionTrackerState(sessionTrackerState);
        if (!state.active) {
            return {
                state,
                status: 'idle',
                elapsedMs: 0,
                pausedMs: 0,
                availableMs: 0,
                talkMs: 0,
                callCount: 0,
                idleMs: 0,
                utilization: 0
            };
        }

        const elapsedMs = Math.max(0, now - state.startMs);
        const pausedMs = Math.max(0, state.pausedTotalMs + (state.paused && state.pauseStartedMs > 0 ? (now - state.pauseStartedMs) : 0));
        const availableMs = Math.max(0, elapsedMs - pausedMs);
        const rawTalkMs = getSessionTalkTimeMs(state, now);
        const callCount = getSessionCallCount(state, now);
        const talkMs = Math.max(0, Math.min(rawTalkMs, availableMs));
        const idleMs = Math.max(0, availableMs - talkMs);
        const utilization = availableMs > 0 ? (talkMs / availableMs) * 100 : 0;

        return {
            state,
            status: state.paused ? 'paused' : 'active',
            elapsedMs,
            pausedMs,
            availableMs,
            talkMs,
            callCount,
            idleMs,
            utilization
        };
    }

    function renderSessionTracker(now = Date.now()) {
        if (!sessionLivePanel) return;
        if (!sessionTrackerState) sessionTrackerState = loadSessionTrackerState();

        if (sessionStartTimeInput && document.activeElement !== sessionStartTimeInput) {
            sessionStartTimeInput.value = sessionTrackerState.scheduleStart || '';
        }
        if (sessionEndTimeInput && document.activeElement !== sessionEndTimeInput) {
            sessionEndTimeInput.value = sessionTrackerState.scheduleEnd || '';
        }

        const metrics = getSessionComputedMetrics(now);
        const isActive = metrics.status === 'active';
        const isPaused = metrics.status === 'paused';
        const statusLabel = isActive ? 'Active' : (isPaused ? 'Paused' : 'Idle');

        sessionLivePanel.classList.remove('is-idle', 'is-active', 'is-paused');
        sessionLivePanel.classList.add(isActive ? 'is-active' : (isPaused ? 'is-paused' : 'is-idle'));

        if (sessionLiveState) {
            sessionLiveState.classList.remove('is-idle', 'is-active', 'is-paused');
            sessionLiveState.classList.add(isActive ? 'is-active' : (isPaused ? 'is-paused' : 'is-idle'));
            const stateLabel = sessionLiveState.querySelector('.session-state-label');
            if (stateLabel) stateLabel.textContent = statusLabel;
        }

        if (sessionLiveElapsed) sessionLiveElapsed.textContent = formatTime(metrics.elapsedMs);
        if (sessionLiveTalk) sessionLiveTalk.textContent = formatTime(metrics.talkMs);
        if (sessionLiveCallCount) sessionLiveCallCount.textContent = `${metrics.callCount}`;
        if (sessionLiveIdle) sessionLiveIdle.textContent = formatTime(metrics.idleMs);
        if (sessionLiveUtilization) sessionLiveUtilization.textContent = formatSessionPercent(metrics.utilization);
        if (sessionLiveUtilizationBar) {
            const width = Math.max(0, Math.min(100, metrics.utilization));
            sessionLiveUtilizationBar.style.width = `${width}%`;
        }
        if (sessionLiveUtilizationHint) {
            sessionLiveUtilizationHint.textContent = `Available ${formatTime(metrics.availableMs)} | Paused ${formatTime(metrics.pausedMs)}`;
        }

        if (sessionStartBtn) sessionStartBtn.disabled = metrics.state.active;
        if (sessionPauseBtn) {
            sessionPauseBtn.disabled = !metrics.state.active;
            sessionPauseBtn.innerHTML = metrics.state.paused
                ? '<i class="fas fa-play mr-1"></i> Resume'
                : '<i class="fas fa-pause mr-1"></i> Pause';
        }
        if (sessionEndBtn) sessionEndBtn.disabled = !metrics.state.active;
        if (workstripSessionToggleBtn) {
            workstripSessionToggleBtn.innerHTML = metrics.state.active
                ? '<i class="fas fa-stop"></i><span>End Session</span>'
                : '<i class="fas fa-business-time"></i><span>Start Session</span>';
            workstripSessionToggleBtn.classList.toggle('focus-workstrip-action-session-main', !metrics.state.active);
            workstripSessionToggleBtn.classList.toggle('focus-workstrip-action-end', metrics.state.active);
            workstripSessionToggleBtn.setAttribute('aria-label', metrics.state.active ? 'End session' : 'Start session');
            workstripSessionToggleBtn.setAttribute('title', metrics.state.active ? 'End session' : 'Start session');
        }
        if (workstripSessionPauseBtn) {
            workstripSessionPauseBtn.disabled = !metrics.state.active;
            workstripSessionPauseBtn.innerHTML = metrics.state.paused
                ? '<i class="fas fa-play"></i><span>Resume</span>'
                : '<i class="fas fa-pause"></i><span>Pause</span>';
            workstripSessionPauseBtn.setAttribute('aria-label', metrics.state.paused ? 'Resume session' : 'Pause session');
            workstripSessionPauseBtn.setAttribute('title', metrics.state.paused ? 'Resume session' : 'Pause session');
        }
        if (sessionStartTimeInput) {
            sessionStartTimeInput.disabled = false;
            sessionStartTimeInput.readOnly = true;
        }
        if (sessionEndTimeInput) {
            sessionEndTimeInput.disabled = false;
            sessionEndTimeInput.readOnly = true;
        }

        queueWorkstripSync();
    }

    function startWorkSession() {
        startWorkSessionAt({ startMs: Date.now(), origin: 'manual' });
    }

    // Starts a session at a given moment. A manual start uses "now"; the automation uses the real
    // start of the call that triggered it.
    function startWorkSessionAt({ startMs, origin }) {
        if (!sessionTrackerState) sessionTrackerState = getSessionDefaultState();
        if (sessionTrackerState.active) return;
        const autoStart = getCurrentSessionClockTime(startMs);
        sessionTrackerState.scheduleStart = autoStart;
        sessionTrackerState.scheduleEnd = '';
        if (sessionStartTimeInput) sessionStartTimeInput.value = autoStart;
        if (sessionEndTimeInput) sessionEndTimeInput.value = '';
        sessionTrackerState.active = true;
        sessionTrackerState.paused = false;
        sessionTrackerState.startMs = startMs;
        sessionTrackerState.lastActivityMs = startMs;
        sessionTrackerState.pausedTotalMs = 0;
        sessionTrackerState.pauseStartedMs = 0;
        sessionTrackerState.pauseCount = 0;
        sessionTrackerState.pauseBy = 'manual';
        sessionTrackerState.pauseLog = [];
        sessionTrackerState.origin = normalizeSessionActor(origin);
        saveSessionTrackerState();
        ensureSessionTrackerTimer();
        renderSessionTracker();
        showToast(origin === 'auto' ? 'Session started automatically with your call.' : 'Session started.');
    }

    function toggleWorkSessionPause() {
        if (!sessionTrackerState?.active) return;
        const now = Date.now();
        if (!sessionTrackerState.paused && LiveCallSession.isActive()) {
            showToast('End the active call before pausing your session.');
            return;
        }

        if (sessionTrackerState.paused) {
            sessionTrackerState = markSessionActivity(endSessionPause(sessionTrackerState, now), now);
            showToast('Session resumed.');
        } else {
            sessionTrackerState = startSessionPause(sessionTrackerState, now, 'manual');
            showToast('Session paused.');
        }

        saveSessionTrackerState();
        ensureSessionTrackerTimer();
        renderSessionTracker();
    }

    // ---- Session automation (optional; off unless the user turns it on in Settings) ----
    function hasLiveCallInProgress() {
        return LiveCallSession.isActive() || Boolean(readActiveCallState());
    }

    function markSessionActivityAt(atMs) {
        if (!sessionTrackerState?.active) return;
        sessionTrackerState = markSessionActivity(sessionTrackerState, atMs);
        saveSessionTrackerState();
    }

    // Applies whatever should already have happened by "now". Safe to call as often as we like:
    // it only acts when a threshold has been crossed, and stamps the real time it was crossed.
    function runSessionAutomationTick(nowMs = Date.now()) {
        if (!sessionAutomationSettings.enabled || !sessionTrackerState?.active) return;
        const plan = planSessionAutomation(sessionTrackerState, sessionAutomationSettings, nowMs, hasLiveCallInProgress());
        if (!plan) return;
        if (plan.action === 'pause') {
            sessionTrackerState = startSessionPause(sessionTrackerState, plan.atMs, 'auto');
            saveSessionTrackerState();
            ensureSessionTrackerTimer();
            renderSessionTracker();
            showToast(`Session paused automatically after ${sessionAutomationSettings.pauseAfterMin} minutes without calls.`);
        } else if (plan.action === 'end') {
            endWorkSessionAutomatically(plan.atMs);
        }
    }

    // A live call just started: begin the session with it, or bring a paused one back.
    function handleSessionAutomationOnCallStart() {
        if (!sessionAutomationSettings.enabled) return;
        const callStartMs = Number(LiveCallSession.getState(Date.now())?.start) || Date.now();
        if (!sessionTrackerState?.active) {
            startWorkSessionAt({ startMs: callStartMs, origin: 'auto' });
            return;
        }
        if (sessionTrackerState.paused) {
            sessionTrackerState = endSessionPause(sessionTrackerState, callStartMs);
            showToast('Session resumed automatically.');
        }
        sessionTrackerState = markSessionActivity(sessionTrackerState, callStartMs);
        saveSessionTrackerState();
        ensureSessionTrackerTimer();
        renderSessionTracker();
    }

    // Ends the session at a past moment (where its pause began). A session that never had a call
    // is simply closed and not saved, so empty sessions do not fill the history.
    function endWorkSessionAutomatically(endMs) {
        if (!sessionTrackerState?.active) return;
        if (sessionTrackerState.paused) {
            // The session ends where this pause began, so the open pause is not part of it.
            sessionTrackerState = {
                ...sessionTrackerState,
                paused: false,
                pauseStartedMs: 0,
                pauseCount: Math.max(0, (Number(sessionTrackerState.pauseCount) || 0) - 1)
            };
        }
        const metrics = getSessionComputedMetrics(endMs);
        const pauseCount = Number(sessionTrackerState.pauseCount) || 0;
        const hadCalls = metrics.callCount > 0;
        if (hadCalls) {
            const historyEntry = buildCompletedSessionHistoryEntry(metrics, endMs, pauseCount, 'auto');
            recordCompletedSessionForRpg(metrics, endMs, pauseCount);
            appendSessionHistoryEntry(historyEntry);
        }
        const scheduleStart = sessionTrackerState.scheduleStart;
        const scheduleEnd = getCurrentSessionClockTime(endMs);
        sessionTrackerState = getSessionDefaultState();
        sessionTrackerState.scheduleStart = scheduleStart;
        sessionTrackerState.scheduleEnd = scheduleEnd;
        if (sessionEndTimeInput) sessionEndTimeInput.value = scheduleEnd;
        saveSessionTrackerState();
        clearSessionTrackerTimer();
        renderSessionTracker();
        renderSessionHistory();
        showToast(hadCalls
            ? 'Session ended automatically and saved to your history.'
            : 'Session closed automatically. It had no calls, so it was not saved.');
        if (hadCalls) evaluateAchievements({ notify: true });
    }

    function formatSessionAutomationMinutes(minutes) {
        return minutes >= 120 ? `${minutes / 60} hours` : `${minutes} minutes`;
    }

    function syncSessionAutomationControls() {
        const toggle = document.getElementById('session-automation-toggle');
        const options = document.getElementById('session-automation-options');
        const pauseSelect = document.getElementById('session-automation-pause-select');
        const endSelect = document.getElementById('session-automation-end-select');
        if (!toggle || !options || !pauseSelect || !endSelect) return;
        toggle.checked = sessionAutomationSettings.enabled;
        options.classList.toggle('hidden', !sessionAutomationSettings.enabled);
        pauseSelect.value = String(sessionAutomationSettings.pauseAfterMin);
        endSelect.value = String(sessionAutomationSettings.endAfterMin);
    }

    function setupSessionAutomationControls() {
        const toggle = document.getElementById('session-automation-toggle');
        const pauseSelect = document.getElementById('session-automation-pause-select');
        const endSelect = document.getElementById('session-automation-end-select');
        if (!toggle || !pauseSelect || !endSelect) return;
        const fill = (select, values) => {
            select.innerHTML = values
                .map((minutes) => `<option value="${minutes}">${formatSessionAutomationMinutes(minutes)}</option>`)
                .join('');
        };
        fill(pauseSelect, SESSION_AUTOMATION_PAUSE_OPTIONS_MIN);
        fill(endSelect, SESSION_AUTOMATION_END_OPTIONS_MIN);
        syncSessionAutomationControls();

        toggle.addEventListener('change', () => {
            sessionAutomationSettings = { ...sessionAutomationSettings, enabled: toggle.checked };
            saveSessionAutomationSettings();
            // Turning it on starts counting quiet time from now, so a session that was already
            // running is never paused for time that passed while the feature was off.
            if (sessionAutomationSettings.enabled) markSessionActivityAt(Date.now());
            syncSessionAutomationControls();
            showToast(sessionAutomationSettings.enabled ? 'Session automation is on.' : 'Session automation is off.');
        });
        [[pauseSelect, 'pauseAfterMin'], [endSelect, 'endAfterMin']].forEach(([select, key]) => {
            select.addEventListener('change', () => {
                sessionAutomationSettings = { ...sessionAutomationSettings, [key]: Number(select.value) };
                saveSessionAutomationSettings();
                syncSessionAutomationControls();
            });
        });

        // The same session can be open in two tabs: follow the other tab's changes so an action is
        // never applied twice.
        window.addEventListener('storage', (event) => {
            if (event.key === SESSION_TRACKER_KEY) {
                sessionTrackerState = loadSessionTrackerState();
                ensureSessionTrackerTimer();
                renderSessionTracker();
            } else if (event.key === SESSION_HISTORY_KEY) {
                sessionHistoryEntries = loadSessionHistoryState();
                renderSessionHistory();
            } else if (event.key === SESSION_AUTOMATION_KEY) {
                sessionAutomationSettings = loadSessionAutomationSettings();
                syncSessionAutomationControls();
            }
        });
    }

    function scheduleSessionAutomationTick() {
        // On Android, calls taken with the widget while the app was closed are imported a moment
        // after the app opens; wait for them so they count as activity.
        const delay = isAndroidCapacitorApp() ? 2600 : 0;
        window.setTimeout(() => runSessionAutomationTick(), delay);
    }

    function endWorkSession() {
        if (!sessionTrackerState?.active) return;
        if (LiveCallSession.isActive()) {
            showToast('End the active call before ending your session.');
            return;
        }

        const autoEnd = getCurrentSessionClockTime();
        sessionTrackerState.scheduleEnd = autoEnd;
        if (sessionEndTimeInput) sessionEndTimeInput.value = autoEnd;

        const now = Date.now();
        const metrics = getSessionComputedMetrics(now);
        const pauseCount = Number(sessionTrackerState.pauseCount) || 0;
        const historyEntry = buildCompletedSessionHistoryEntry(metrics, now, pauseCount);
        recordCompletedSessionForRpg(metrics, now, pauseCount);
        appendSessionHistoryEntry(historyEntry);
        const scheduleStart = sessionTrackerState.scheduleStart;
        const scheduleEnd = sessionTrackerState.scheduleEnd;
        sessionTrackerState = getSessionDefaultState();
        sessionTrackerState.scheduleStart = scheduleStart;
        sessionTrackerState.scheduleEnd = scheduleEnd;
        saveSessionTrackerState();
        clearSessionTrackerTimer();
        renderSessionTracker();
        renderSessionHistory();
        showToast(`Session ended. Talk ${formatTime(metrics.talkMs)} | Idle ${formatTime(metrics.idleMs)} | Utilization ${formatSessionPercent(metrics.utilization)}.`);
        evaluateAchievements({ notify: true });
    }

    function getSessionRpgStatsState() {
        try {
            const raw = JSON.parse(appStorage.getItem(SESSION_RPG_STATS_KEY) || '{}');
            return normalizeSessionRpgStatsState(raw);
        } catch {
            return getDefaultSessionRpgStatsState();
        }
    }

    function saveSessionRpgStatsState(state) {
        const normalized = normalizeSessionRpgStatsState(state);
        queueStorageWrite(SESSION_RPG_STATS_KEY, JSON.stringify(normalized));
    }

    function clearSessionRpgStatsState() {
        pendingStorageWrites.delete(SESSION_RPG_STATS_KEY);
        appStorage.removeItem(SESSION_RPG_STATS_KEY);
    }

    function recordCompletedSessionForRpg(metrics, endedAtMs = Date.now(), pauseCount = 0) {
        if (!metrics || !Number.isFinite(metrics.availableMs) || metrics.availableMs <= 0) return;
        const state = getSessionRpgStatsState();
        state.sessionsCompleted += 1;
        state.totalTalkMs += Math.max(0, Number(metrics.talkMs) || 0);
        state.totalIdleMs += Math.max(0, Number(metrics.idleMs) || 0);
        state.totalAvailableMs += Math.max(0, Number(metrics.availableMs) || 0);
        if ((Number(metrics.utilization) || 0) >= 70) state.highUtilSessions += 1;
        if ((Number(metrics.availableMs) || 0) >= 30 * 60 * 1000 && (Number(metrics.idleMs) || 0) <= 5 * 60 * 1000) {
            state.focusedSessions += 1;
        }
        if ((Number(metrics.availableMs) || 0) >= 4 * 60 * 60 * 1000) state.longSessions4h += 1;
        if ((Number(pauseCount) || 0) > 0) state.pauseAwareSessions += 1;
        if (!state.daysWorked || typeof state.daysWorked !== 'object') state.daysWorked = {};
        const dayKey = formatDateForInput(new Date(endedAtMs));
        state.daysWorked[dayKey] = true;
        saveSessionRpgStatsState(state);
    }

    function getSelectedRateAmount() {
        const selectedName = rateSelect.value;
        const selectedRate = rates.find(rate => rate.name === selectedName);
        return selectedRate ? selectedRate.amount : 0;
    }

    const LEVEL_CURVE = buildLevelCurve(100);

    function isRpgEnabled() {
        return !!featureFlags.rpg;
    }

    function getCallXpForDurationWithStreak(durationMs, currentStreak = 0) {
        if (!isRpgEnabled()) return 0;
        const base = getBaseXpForCallDuration(durationMs);
        return Math.max(0, Math.round(base * getStreakRewardMultiplier(currentStreak)));
    }

    const RPG_PROGRESS_STATE_KEY = 'wtt_rpg_progress_state_v1';
    const STREAK_SHIELD_MAX = 2;
    const WEEKLY_ARC_REWARD_XP = 90;
    const WEEKLY_ARC_STEPS = [
        {
            id: 'calls',
            label: 'Calls',
            metric: 'calls',
            target: 12,
            format: (v) => `${Math.round(v)}`
        },
        {
            id: 'minutes',
            label: 'Minutes',
            metric: 'minutes',
            target: 180,
            format: (v) => `${Math.round(v)} min`
        },
        {
            id: 'earnings',
            label: 'Earnings',
            metric: 'earnings',
            target: 60,
            format: (v) => `$${Number(v).toFixed(2)}`
        }
    ];

    function getRpgProgressState() {
        try {
            const raw = JSON.parse(appStorage.getItem(RPG_PROGRESS_STATE_KEY) || '{}');
            const legacyBonus = Math.max(0, Number(raw.bonusXp) || 0);
            return {
                achievementXp: Math.max(0, Number(raw.achievementXp) || legacyBonus),
                dailyQuestXp: Math.max(0, Number(raw.dailyQuestXp) || 0),
                weeklyArcXp: Math.max(0, Number(raw.weeklyArcXp) || 0),
                streakShields: Math.max(0, Math.min(STREAK_SHIELD_MAX, Number(raw.streakShields) || 0)),
                peakXp: Math.max(0, Number(raw.peakXp) || 0),
                xpModelMigrated: !!raw.xpModelMigrated,
                achievementRewards: raw.achievementRewards && typeof raw.achievementRewards === 'object' ? raw.achievementRewards : {},
                dailyQuestRewards: raw.dailyQuestRewards && typeof raw.dailyQuestRewards === 'object' ? raw.dailyQuestRewards : {},
                weeklyArcRewards: raw.weeklyArcRewards && typeof raw.weeklyArcRewards === 'object' ? raw.weeklyArcRewards : {},
                streakShieldUses: raw.streakShieldUses && typeof raw.streakShieldUses === 'object' ? raw.streakShieldUses : {}
            };
        } catch {
            return {
                achievementXp: 0,
                dailyQuestXp: 0,
                weeklyArcXp: 0,
                streakShields: 0,
                peakXp: 0,
                xpModelMigrated: false,
                achievementRewards: {},
                dailyQuestRewards: {},
                weeklyArcRewards: {},
                streakShieldUses: {}
            };
        }
    }

    function saveRpgProgressState(state) {
        try {
            queueStorageWrite(RPG_PROGRESS_STATE_KEY, JSON.stringify(state));
        } catch (e) {
            console.warn('Could not save RPG progress state', e);
        }
    }

    function clearRpgProgressState() {
        pendingStorageWrites.delete(RPG_PROGRESS_STATE_KEY);
        appStorage.removeItem(RPG_PROGRESS_STATE_KEY);
    }

    // Each call is boosted by the streak of its own day (see computeCallXpByDay), so the
    // current streak no longer matters here and a broken streak cannot lower earned XP.
    function computeCallXpTotal(callRows) {
        if (!isRpgEnabled()) return 0;
        return computeCallXpByDay(callRows, getShieldProtectedDayStamps());
    }

    function computeTotalXp(callRows, currentStreak = 0) {
        if (!isRpgEnabled()) {
            return {
                callXp: 0,
                achievementXp: 0,
                dailyQuestXp: 0,
                weeklyArcXp: 0,
                totalXp: 0
            };
        }
        const callXp = computeCallXpTotal(callRows);
        const progressState = getRpgProgressState();
        const rewardXp = progressState.achievementXp + progressState.dailyQuestXp + progressState.weeklyArcXp;
        const earnedXp = callXp + rewardXp;
        if (!progressState.xpModelMigrated) {
            // One-time: keep whatever total the previous XP model showed, so nobody drops a level on update.
            const stamps = Array.from(new Set([...getRpgEligibleCalls(callRows).map(getCallLocalDayStamp), ...getShieldProtectedDayStamps()].filter(Number.isFinite))).sort((x, y) => x - y);
            const legacyCallXp = Math.round(computeBaseXpFromCalls(getRpgEligibleCalls(callRows)) * getStreakRewardMultiplier(computeCurrentStreak(stamps)));
            progressState.peakXp = Math.max(progressState.peakXp, legacyCallXp + rewardXp);
            progressState.xpModelMigrated = true;
            saveRpgProgressState(progressState);
        }
        // Level never retreats: the highest total ever reached is kept as a floor.
        if (earnedXp > progressState.peakXp) {
            progressState.peakXp = earnedXp;
            saveRpgProgressState(progressState);
        }
        return {
            callXp,
            achievementXp: progressState.achievementXp,
            dailyQuestXp: progressState.dailyQuestXp,
            weeklyArcXp: progressState.weeklyArcXp,
            totalXp: Math.max(earnedXp, progressState.peakXp)
        };
    }

    function getLevelState(totalXp) {
        let levelState = LEVEL_CURVE[0];
        for (let i = 0; i < LEVEL_CURVE.length; i += 1) {
            if (totalXp >= LEVEL_CURVE[i].xpToReach) levelState = LEVEL_CURVE[i];
            else break;
        }
        const currentLevel = levelState.level;
        const maxLevel = LEVEL_CURVE.length;
        const isMaxLevel = currentLevel >= maxLevel;
        const currentBaseXp = levelState.xpToReach;
        const xpToNext = isMaxLevel ? 0 : levelState.xpToNext;
        const currentIntoLevel = Math.max(0, totalXp - currentBaseXp);
        const progressPct = isMaxLevel ? 100 : (xpToNext > 0 ? Math.min((currentIntoLevel / xpToNext) * 100, 100) : 100);
        const nextLevel = isMaxLevel ? currentLevel : currentLevel + 1;
        const remaining = isMaxLevel ? 0 : Math.max(0, xpToNext - currentIntoLevel);
        return {
            currentLevel,
            maxLevel,
            isMaxLevel,
            totalXp,
            currentIntoLevel,
            xpToNext,
            nextLevel,
            remaining,
            progressPct
        };
    }

    function getWeekRangeLabelFromStartStamp(weekStartStamp) {
        if (!Number.isFinite(weekStartStamp)) return 'This week';
        const startDate = new Date(weekStartStamp);
        const endDate = new Date(weekStartStamp + (6 * 24 * 60 * 60 * 1000));
        const startLabel = startDate.toLocaleDateString(DISPLAY_LOCALE, { month: 'short', day: 'numeric' });
        const endLabel = endDate.toLocaleDateString(DISPLAY_LOCALE, { month: 'short', day: 'numeric' });
        return `${startLabel} - ${endLabel}`;
    }

    function getCurrentWeekRpgProgress(now = new Date()) {
        if (!isRpgEnabled()) return null;
        const weekStartStamp = getWeekStartStampFromDate(now);
        const weekEndStamp = weekStartStamp + (6 * 24 * 60 * 60 * 1000);
        const weekKey = formatDateForInput(new Date(weekStartStamp));

        let callsCount = 0;
        let minutesTotal = 0;
        let earningsTotal = 0;
        const eligibleCalls = getRpgEligibleCalls(calls);
        eligibleCalls.forEach((call) => {
            const stamp = getCallLocalDayStamp(call);
            if (!Number.isFinite(stamp) || stamp < weekStartStamp || stamp > weekEndStamp) return;
            callsCount += 1;
            minutesTotal += Math.max(0, (Number(call.duration) || 0) / (1000 * 60));
            earningsTotal += Number(call.earned) || Number(call.earnings) || 0;
        });

        const values = {
            calls: callsCount,
            minutes: minutesTotal,
            earnings: earningsTotal
        };

        const steps = WEEKLY_ARC_STEPS.map((step) => {
            const current = Math.max(0, Number(values[step.metric]) || 0);
            const target = Math.max(1, Number(step.target) || 1);
            const pct = Math.max(0, Math.min(100, (Math.min(current, target) / target) * 100));
            return {
                ...step,
                current,
                target,
                pct,
                done: current >= target
            };
        });

        return {
            weekKey,
            weekStartStamp,
            weekEndStamp,
            rangeLabel: getWeekRangeLabelFromStartStamp(weekStartStamp),
            steps,
            completedCount: steps.filter((s) => s.done).length
        };
    }

    function getShieldProtectedDayStamps() {
        if (!isRpgEnabled()) return [];
        const state = getRpgProgressState();
        const uses = state.streakShieldUses && typeof state.streakShieldUses === 'object' ? state.streakShieldUses : {};
        const todayStamp = parseDateInput(getCurrentLocalDayKey())?.getTime() || Date.now();
        return Object.keys(uses)
            .map((dayKey) => parseDateInput(dayKey))
            .filter((dateObj) => dateObj instanceof Date && Number.isFinite(dateObj.getTime()))
            .map((dateObj) => new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()).getTime())
            .filter((stamp) => stamp <= todayStamp);
    }

    function getStreakShieldState(statsInput = null, stateInput = null) {
        const stats = statsInput || computeAchievementStats();
        const state = stateInput || getRpgProgressState();
        const shields = Math.max(0, Number(state.streakShields) || 0);
        const todayKey = getCurrentLocalDayKey();
        const todayStamp = parseDateInput(todayKey)?.getTime();
        const oneDayMs = 24 * 60 * 60 * 1000;
        const yesterdayStamp = Number.isFinite(todayStamp) ? todayStamp - oneDayMs : NaN;
        let hasTodayCall = false;
        let hasYesterdayCall = false;
        const eligibleCalls = getRpgEligibleCalls(calls);
        eligibleCalls.forEach((call) => {
            const stamp = getCallLocalDayStamp(call);
            if (!Number.isFinite(stamp)) return;
            if (stamp === todayStamp) hasTodayCall = true;
            if (stamp === yesterdayStamp) hasYesterdayCall = true;
        });
        const alreadyProtectedToday = !!(state.streakShieldUses && state.streakShieldUses[todayKey]);
        const canUse = shields > 0 && !hasTodayCall && !alreadyProtectedToday && hasYesterdayCall;

        let reason = 'Protect one no-call day to keep continuity.';
        if (shields <= 0) reason = 'No shields available yet.';
        else if (hasTodayCall) reason = 'You already have calls today.';
        else if (alreadyProtectedToday) reason = 'Today is already protected.';
        else if (!hasYesterdayCall) reason = 'Need at least one call yesterday to bridge continuity.';

        return {
            shields,
            canUse,
            reason,
            todayKey
        };
    }

    function renderWeeklyArcCard(arcInput = null, stateInput = null, statsInput = null) {
        if (!rpgWeeklyArcSteps || !rpgWeeklyArcStatus || !rpgWeeklyArcRange) return;
        const arc = arcInput || getCurrentWeekRpgProgress();
        const state = stateInput || getRpgProgressState();
        const stats = statsInput || computeAchievementStats();
        if (!arc) return;

        rpgWeeklyArcRange.textContent = arc.rangeLabel;
        rpgWeeklyArcSteps.innerHTML = arc.steps.map((step) => {
            const currentLabel = typeof step.format === 'function' ? step.format(step.current) : `${Math.round(step.current)}`;
            const targetLabel = typeof step.format === 'function' ? step.format(step.target) : `${Math.round(step.target)}`;
            return `
                <div class="ach-arc-step${step.pct >= 100 ? ' ach-arc-step-done' : ''}">
                    <div class="ach-arc-step-label">${step.label}</div>
                    <div class="ach-arc-bar"><div class="ach-arc-bar-fill" style="width:${step.pct}%"></div></div>
                    <div class="ach-arc-step-text">${currentLabel} / ${targetLabel}</div>
                </div>
            `;
        }).join('');

        const completed = arc.completedCount;
        const total = arc.steps.length;
        const hasReward = !!(state.weeklyArcRewards && state.weeklyArcRewards[arc.weekKey]);
        if (hasReward) {
            rpgWeeklyArcStatus.textContent = `${completed}/${total} milestones completed | Reward claimed`;
        } else {
            rpgWeeklyArcStatus.textContent = `${completed}/${total} milestones completed`;
        }

        if (rpgStreakShieldsDisplay) {
            rpgStreakShieldsDisplay.textContent = `${Math.max(0, Number(state.streakShields) || 0)}`;
        }
        const shieldState = getStreakShieldState(stats, state);
        if (rpgStreakShieldHint) {
            rpgStreakShieldHint.textContent = shieldState.reason;
        }
        if (rpgUseShieldBtn) {
            rpgUseShieldBtn.disabled = !shieldState.canUse;
            rpgUseShieldBtn.classList.toggle('opacity-60', !shieldState.canUse);
            rpgUseShieldBtn.classList.toggle('cursor-not-allowed', !shieldState.canUse);
        }
    }

    function grantWeeklyArcRewardIfEligible(arcInput = null, stateInput = null, { notify = true } = {}) {
        const arc = arcInput || getCurrentWeekRpgProgress();
        const state = stateInput || getRpgProgressState();
        if (!arc || !state) return false;
        if (!state.weeklyArcRewards || typeof state.weeklyArcRewards !== 'object') state.weeklyArcRewards = {};
        if (!Number.isFinite(state.weeklyArcXp)) state.weeklyArcXp = 0;
        if (!Number.isFinite(state.streakShields)) state.streakShields = 0;
        if (!state.streakShieldUses || typeof state.streakShieldUses !== 'object') state.streakShieldUses = {};
        if (arc.completedCount < arc.steps.length) return false;
        if (state.weeklyArcRewards[arc.weekKey]) return false;

        state.weeklyArcRewards[arc.weekKey] = {
            xp: WEEKLY_ARC_REWARD_XP,
            awardedAt: new Date().toISOString()
        };
        state.weeklyArcXp += WEEKLY_ARC_REWARD_XP;
        state.streakShields = Math.min(STREAK_SHIELD_MAX, state.streakShields + 1);
        if (notify) {
            showToast(`Weekly arc completed | XP gained: +${WEEKLY_ARC_REWARD_XP}`);
            showToast('Streak shield earned (+1)');
        }
        return true;
    }

    function evaluateWeeklyArc({ notify = true } = {}) {
        if (!isRpgEnabled()) return;
        const arc = getCurrentWeekRpgProgress();
        const state = getRpgProgressState();
        const changed = grantWeeklyArcRewardIfEligible(arc, state, { notify });
        if (changed) {
            saveRpgProgressState(state);
        }
        renderWeeklyArcCard(arc, state, computeAchievementStats());
        if (changed) {
            updateRpgProgress();
        }
    }

    function applyStreakShieldForToday() {
        if (!isRpgEnabled()) return;
        const state = getRpgProgressState();
        const stats = computeAchievementStats();
        const shieldState = getStreakShieldState(stats, state);
        if (!shieldState.canUse) {
            showToast(shieldState.reason);
            return;
        }
        if (!state.streakShieldUses || typeof state.streakShieldUses !== 'object') {
            state.streakShieldUses = {};
        }
        state.streakShields = Math.max(0, (Number(state.streakShields) || 0) - 1);
        state.streakShieldUses[shieldState.todayKey] = new Date().toISOString();
        saveRpgProgressState(state);
        showToast('Streak shield applied for today.');
        evaluateAchievements({ notify: false });
        updateRpgProgress();
    }

    function getDailyFocusQuest(statsInput = null) {
        if (!isRpgEnabled()) return null;
        const stats = statsInput || computeDailyQuestStats();
        const dailyState = ensureDailyQuestRotation();
        const dayKey = dailyState.activeDayKey || getCurrentLocalDayKey();
        const activeQuests = getActiveDailyQuests();
        const completedToday = dailyState.completedByDay?.[dayKey] || {};

        const pending = activeQuests
            .filter((q) => !completedToday[q.id])
            .map((q) => {
                const current = Math.max(0, Number(q.getCurrent(stats)) || 0);
                const target = Math.max(1, Number(q.target) || 1);
                const remaining = Math.max(0, target - current);
                const pct = Math.max(0, Math.min(100, (Math.min(current, target) / target) * 100));
                return { ...q, current, target, remaining, pct };
            });

        if (!pending.length) {
            return {
                dayKey,
                done: true,
                completedCount: activeQuests.length,
                activeCount: activeQuests.length
            };
        }

        pending.sort((a, b) => {
            if (b.pct !== a.pct) return b.pct - a.pct;
            if (a.remaining !== b.remaining) return a.remaining - b.remaining;
            return (Number(b.rewardXp) || 0) - (Number(a.rewardXp) || 0);
        });

        return {
            dayKey,
            done: false,
            completedCount: activeQuests.length - pending.length,
            activeCount: activeQuests.length,
            quest: pending[0]
        };
    }

    function updateRpgProgress() {
        if (!rpgLevelSummary || !rpgLevelProgressBar || !rpgLevelProgressText || !rpgLevelNextText) return;
        if (!isRpgEnabled()) return;
        const stats = computeAchievementStats();
        const progressState = getRpgProgressState();
        const arc = getCurrentWeekRpgProgress();
        const arcChanged = grantWeeklyArcRewardIfEligible(arc, progressState, { notify: false });
        if (arcChanged) {
            saveRpgProgressState(progressState);
        }
        const xpTotals = computeTotalXp(calls);
        const streakMult = getStreakRewardMultiplier(stats.currentStreak);
        const level = getLevelState(xpTotals.totalXp);
        rpgLevelSummary.textContent = `Level ${level.currentLevel} \u00b7 ${getLevelTitle(level.currentLevel)}`;
        const levelBadge = document.getElementById('rpg-level-badge');
        if (levelBadge) levelBadge.textContent = String(level.currentLevel);
        const streakText = document.getElementById('achievements-streak-text');
        if (streakText) streakText.textContent = `Current streak: ${stats.currentStreak} day(s)`;
        rpgLevelProgressBar.style.width = `${level.progressPct}%`;
        if (level.isMaxLevel) {
            rpgLevelProgressText.textContent = 'Max level reached';
            rpgLevelNextText.textContent = `Level cap: ${level.maxLevel}`;
        } else {
            rpgLevelProgressText.textContent = `${level.currentIntoLevel.toLocaleString(DISPLAY_LOCALE)} / ${level.xpToNext.toLocaleString(DISPLAY_LOCALE)} XP`;
            rpgLevelNextText.textContent = `${level.remaining.toLocaleString(DISPLAY_LOCALE)} XP to level ${level.nextLevel} \u00b7 ${level.totalXp.toLocaleString(DISPLAY_LOCALE)} XP total`;
        }

        if (rpgCallXpDisplay) {
            rpgCallXpDisplay.textContent = xpTotals.callXp.toLocaleString(DISPLAY_LOCALE);
        }
        if (rpgAchievementXpDisplay) {
            rpgAchievementXpDisplay.textContent = xpTotals.achievementXp.toLocaleString(DISPLAY_LOCALE);
        }
        if (rpgDailyQuestXpDisplay) {
            rpgDailyQuestXpDisplay.textContent = xpTotals.dailyQuestXp.toLocaleString(DISPLAY_LOCALE);
        }
        if (rpgWeeklyArcXpDisplay) {
            rpgWeeklyArcXpDisplay.textContent = xpTotals.weeklyArcXp.toLocaleString(DISPLAY_LOCALE);
        }
        if (rpgStreakMultiplierDisplay) {
            const bonusPct = Math.round(Math.max(0, (streakMult - 1) * 100));
            rpgStreakMultiplierDisplay.textContent = `x${streakMult.toFixed(2)} (+${bonusPct}%)`;
        }
        if (rpgStreakShieldsDisplay) {
            rpgStreakShieldsDisplay.textContent = `${Math.max(0, Number(progressState.streakShields) || 0)}`;
        }

        const focus = getDailyFocusQuest(computeDailyQuestStats());
        if (focus && rpgDailyFocusMeta && rpgDailyFocusDesc && rpgDailyFocusBar) {
            if (focus.done) {
                rpgDailyFocusMeta.textContent = `${focus.completedCount}/${focus.activeCount} completed`;
                rpgDailyFocusDesc.textContent = 'All daily quests completed. Great consistency today.';
                rpgDailyFocusBar.style.width = '100%';
            } else if (focus.quest) {
                const quest = focus.quest;
                const formattedCurrent = typeof quest.format === 'function' ? quest.format(quest.current) : `${Math.round(quest.current)}`;
                const formattedTarget = typeof quest.format === 'function' ? quest.format(quest.target) : `${Math.round(quest.target)}`;
                rpgDailyFocusMeta.textContent = `${quest.label}: ${formattedCurrent} / ${formattedTarget}`;
                rpgDailyFocusDesc.textContent = `${quest.name}: ${quest.description}`;
                rpgDailyFocusBar.style.width = `${quest.pct}%`;
            }
        }
        renderWeeklyArcCard(arc, progressState, stats);
    }

    // Achievements (passive)
    const ACHIEVEMENTS_STATE_KEY = 'wtt_achievements_state_v1';
    const DAILY_QUESTS_STATE_KEY = 'wtt_daily_quests_state_v1';
    // One-off achievements (singles) and secrets. Everything that climbs ranks lives in ACHIEVEMENT_FAMILIES.
    const ACHIEVEMENT_SINGLES = [
        { id: 'first_call', name: 'First Contact', icon: 'fa-phone', tier: 'Bronze', description: 'Complete your first call.', check: (s) => s.totalCalls >= 1, meter: { stat: 'totalCalls', target: 1, label: 'Calls completed' } },
        { id: 'session_first', name: 'First Shift', icon: 'fa-business-time', tier: 'Bronze', description: 'Complete your first session in Session Tracker.', check: (s) => s.sessionsCompleted >= 1, meter: { stat: 'sessionsCompleted', target: 1, label: 'Completed sessions' } },
        { id: 'recovery_habit', name: 'Bounce Back', icon: 'fa-person-walking-arrow-loop-left', tier: 'Silver', description: 'Return and complete a call after a 3+ day break.', check: (s) => s.recoveryAfterBreak3Count >= 1, meter: { stat: 'recoveryAfterBreak3Count', target: 1, label: 'Returns after 3+ day breaks' } },
        { id: 'fresh_start', name: 'Fresh Start', icon: 'fa-person-walking-arrow-loop-left', tier: 'Gold', description: 'Come back and complete a call after a month away.', check: (s) => s.breakMonthReturns >= 1, meter: { stat: 'breakMonthReturns', target: 1, label: 'Returns after a month away' } },
        { id: 'session_long_4h', name: 'Full Block', icon: 'fa-hourglass-end', tier: 'Gold', description: 'Complete one 4+ hour tracked session.', check: (s) => s.longSessions4h >= 1, meter: { stat: 'longSessions4h', target: 1, label: '4+ hour sessions' } },
        { id: 'session_pause_discipline', name: 'Break Discipline', icon: 'fa-pause-circle', tier: 'Silver', description: 'Complete 5 sessions where you used pause/resume.', check: (s) => s.pauseAwareSessions >= 5, meter: { stat: 'pauseAwareSessions', target: 5, label: 'Pause/resume sessions' } },
        { id: 'seven_days', name: 'Seven Days', icon: 'fa-calendar-week', tier: 'Silver', description: 'Work on every day of the week at least once.', check: (s) => s.weekdaysWorked >= 7, meter: { stat: 'weekdaysWorked', target: 7, label: 'Days of the week worked' } },
        { id: 'full_calendar', name: 'Full Calendar', icon: 'fa-calendar', tier: 'Gold', description: 'Work in all 12 months of the same year.', check: (s) => s.bestYearMonths >= 12, meter: { stat: 'bestYearMonths', target: 12, label: 'Months worked in one year' } },
        { id: 'toolbox', name: 'Toolbox', icon: 'fa-toolbox', tier: 'Silver', description: 'Try notes, a daily goal, Session Tracker, payment cycles and a backup.', check: (s) => s.toolboxCount >= 5, meter: { stat: 'toolboxCount', target: 5, label: 'Features tried' } },
        { id: 'hidden_night_owl', name: 'Night Owl', icon: 'fa-moon', tier: 'Silver', hidden: true, hiddenHint: 'Something happens after dark...', description: 'Complete a call after 10 PM.', check: (s) => s.nightCalls >= 1 },
        { id: 'hidden_early_bird', name: 'Early Bird', icon: 'fa-sun', tier: 'Silver', hidden: true, hiddenHint: 'Rise before the sun...', description: 'Complete a call between 4 AM and 7 AM.', check: (s) => s.earlyCalls >= 1 },
        { id: 'hidden_weekend_warrior', name: 'Weekend Warrior', icon: 'fa-umbrella-beach', tier: 'Silver', hidden: true, hiddenHint: 'Work while others rest...', description: 'Work on 10 different weekend days.', check: (s) => s.weekendDaysWorked >= 10 },
        { id: 'hidden_rapid_fire', name: 'Rapid Fire', icon: 'fa-bolt', tier: 'Silver', hidden: true, hiddenHint: 'Short and sweet, again and again...', description: 'Complete 10 calls under 1 minute in a single day.', check: (s) => s.maxDayShortCalls >= 10 },
        { id: 'hidden_hour_club', name: 'Hour Club', icon: 'fa-clock', tier: 'Gold', hidden: true, hiddenHint: 'A very long call awaits...', description: 'Complete a call of 60 minutes or more.', check: (s) => s.longestCallMinutes >= 60 },
        { id: 'hidden_marathon_day', name: 'Marathon Day', icon: 'fa-mountain', tier: 'Gold', hidden: true, hiddenHint: 'One day, many hours...', description: 'Spend 8 hours on calls in a single day.', check: (s) => s.maxDayHours >= 8 },
        { id: 'hidden_holiday_hero', name: 'Holiday Hero', icon: 'fa-gift', tier: 'Gold', hidden: true, hiddenHint: 'Work when everyone celebrates...', description: 'Complete a call on December 25 or January 1.', check: (s) => s.holidayCalls >= 1 },
        { id: 'hidden_midnight_call', name: 'Midnight Call', icon: 'fa-moon', tier: 'Gold', hidden: true, hiddenHint: 'A call that outlasts the day...', description: 'Complete a call that crosses midnight.', check: (s) => s.midnightCalls >= 1 }
    ];
    const ACHIEVEMENT_FAMILY_RANKS = ACHIEVEMENT_FAMILIES.flatMap((family) => family.thresholds.map((threshold, rankIndex) => ({
        id: getFamilyRankId(family.id, rankIndex),
        family: family.id,
        rankIndex,
        name: `${family.name}: ${ACHIEVEMENT_RANKS[rankIndex]}`,
        icon: family.icon,
        tier: ACHIEVEMENT_RANKS[rankIndex],
        rpgOnly: !!family.rpgOnly,
        description: family.what.replace('{n}', formatFamilyValue(family.unit, threshold)),
        check: (s) => (Number(s[family.stat]) || 0) >= threshold,
        meter: { stat: family.stat, target: threshold, label: family.sub, unit: family.unit }
    })));
    const ACHIEVEMENTS = [...ACHIEVEMENT_SINGLES, ...ACHIEVEMENT_FAMILY_RANKS];

    const DAILY_QUEST_POOL = [
        { id: 'dq_calls_2', name: 'Quick Start', icon: 'fa-phone', tier: 'Bronze', weight: 1.0, rewardXp: 30, description: 'Complete 2 calls today.', label: 'Calls today', target: 2, getCurrent: (s) => s.todayCalls, format: (v) => `${Math.round(v)}` },
        { id: 'dq_calls_4', name: 'Steady Flow', icon: 'fa-list-check', tier: 'Silver', weight: 0.8, rewardXp: 55, description: 'Complete 4 calls today.', label: 'Calls today', target: 4, getCurrent: (s) => s.todayCalls, format: (v) => `${Math.round(v)}` },
        { id: 'dq_calls_6', name: 'Busy Hour', icon: 'fa-headset', tier: 'Gold', weight: 0.45, rewardXp: 80, description: 'Complete 6 calls today.', label: 'Calls today', target: 6, getCurrent: (s) => s.todayCalls, format: (v) => `${Math.round(v)}` },
        { id: 'dq_earn_20', name: 'Pocket Win', icon: 'fa-sack-dollar', tier: 'Bronze', weight: 1.0, rewardXp: 35, description: 'Earn $20 today.', label: 'Earnings today', target: 20, getCurrent: (s) => s.todayEarnings, format: (v) => `$${Number(v).toFixed(2)}` },
        { id: 'dq_earn_35', name: 'Good Shift', icon: 'fa-coins', tier: 'Silver', weight: 0.75, rewardXp: 60, description: 'Earn $35 today.', label: 'Earnings today', target: 35, getCurrent: (s) => s.todayEarnings, format: (v) => `$${Number(v).toFixed(2)}` },
        { id: 'dq_minutes_30', name: '30-Min Sprint', icon: 'fa-stopwatch', tier: 'Bronze', weight: 1.0, rewardXp: 30, description: 'Work 30 total minutes today.', label: 'Minutes today', target: 30, getCurrent: (s) => s.todayMinutes, format: (v) => `${Math.round(v)} min` },
        { id: 'dq_minutes_60', name: 'One-Hour Push', icon: 'fa-hourglass-half', tier: 'Silver', weight: 0.8, rewardXp: 55, description: 'Work 60 total minutes today.', label: 'Minutes today', target: 60, getCurrent: (s) => s.todayMinutes, format: (v) => `${Math.round(v)} min` },
        { id: 'dq_long_call_15', name: 'Deep Focus', icon: 'fa-clock', tier: 'Bronze', weight: 0.9, rewardXp: 35, description: 'Complete a 15+ minute call today.', label: 'Longest call today', target: 15, getCurrent: (s) => s.todayLongestCallMinutes, format: (v) => `${Math.round(v)} min` }
    ];

    function getAchievementState() {
        try {
            const raw = JSON.parse(appStorage.getItem(ACHIEVEMENTS_STATE_KEY) || '{}');
            const unlocked = raw?.unlocked && typeof raw.unlocked === 'object' ? raw.unlocked : {};
            const completed = raw?.completed && typeof raw.completed === 'object' ? raw.completed : {};
            if (unlocked.max_100_day && !unlocked.week_100) {
                unlocked.week_100 = unlocked.max_100_day;
                delete unlocked.max_100_day;
            }
            // unlocked = claimed by the user; completed = requirement met (may still be waiting to be claimed).
            // v1.8.1: old one-by-one achievements became ranks of a family; their dates carry over.
            return migrateAchievementState({ unlocked, completed });
        } catch {
            return { unlocked: {}, completed: {} };
        }
    }

    function saveAchievementState(state) {
        try {
            queueStorageWrite(ACHIEVEMENTS_STATE_KEY, JSON.stringify(state));
        } catch (e) {
            console.warn('Could not save achievements state', e);
        }
    }

    function clearAchievementState() {
        pendingStorageWrites.delete(ACHIEVEMENTS_STATE_KEY);
        appStorage.removeItem(ACHIEVEMENTS_STATE_KEY);
    }

    function getDailyQuestState() {
        try {
            const raw = JSON.parse(appStorage.getItem(DAILY_QUESTS_STATE_KEY) || '{}');
            return {
                activeDayKey: typeof raw.activeDayKey === 'string' ? raw.activeDayKey : '',
                activeQuestIds: Array.isArray(raw.activeQuestIds) ? raw.activeQuestIds : [],
                completedByDay: raw.completedByDay && typeof raw.completedByDay === 'object' ? raw.completedByDay : {}
            };
        } catch {
            return { activeDayKey: '', activeQuestIds: [], completedByDay: {} };
        }
    }

    function saveDailyQuestState(state) {
        try {
            queueStorageWrite(DAILY_QUESTS_STATE_KEY, JSON.stringify(state));
        } catch (e) {
            console.warn('Could not save daily quest state', e);
        }
    }

    function clearDailyQuestState() {
        pendingStorageWrites.delete(DAILY_QUESTS_STATE_KEY);
        appStorage.removeItem(DAILY_QUESTS_STATE_KEY);
    }

    function pickDailyQuestIds(dayKey, count = 4) {
        const rng = mulberry32(seededHashFromString(`wtt-dq-${dayKey}`));
        const workingPool = [...DAILY_QUEST_POOL];
        const picks = [];
        const maxPicks = Math.min(count, workingPool.length);

        while (picks.length < maxPicks && workingPool.length > 0) {
            const idx = pickWeightedQuest(workingPool, rng);
            const chosen = workingPool.splice(idx, 1)[0];
            picks.push(chosen.id);
        }

        return picks;
    }

    function ensureDailyQuestRotation() {
        const state = getDailyQuestState();
        const dayKey = getCurrentLocalDayKey();
        const needsRefresh = state.activeDayKey !== dayKey || !Array.isArray(state.activeQuestIds) || state.activeQuestIds.length === 0;
        if (needsRefresh) {
            state.activeDayKey = dayKey;
            state.activeQuestIds = pickDailyQuestIds(dayKey, 4);
            if (!state.completedByDay || typeof state.completedByDay !== 'object') state.completedByDay = {};
            if (!state.completedByDay[dayKey] || typeof state.completedByDay[dayKey] !== 'object') {
                state.completedByDay[dayKey] = {};
            }
            saveDailyQuestState(state);
        }
        return state;
    }

    function getActiveDailyQuests() {
        const state = ensureDailyQuestRotation();
        const selected = state.activeQuestIds
            .map((id) => DAILY_QUEST_POOL.find((q) => q.id === id))
            .filter(Boolean);
        if (selected.length > 0) return selected;
        return DAILY_QUEST_POOL.slice(0, 4);
    }

    function computeAchievementStats() {
        const dayEarnings = new Map();
        const dayMinutes = new Map();
        const weekEarnings = new Map();
        const uniqueDayStamps = new Set();
        const now = new Date();
        const todayStamp = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        let totalCalls = 0;
        let totalMinutes = 0;
        let totalEarnings = 0;
        let longestCallMinutes = 0;
        let todayCalls = 0;
        let todayMinutes = 0;
        let todayLongestCallMinutes = 0;
        let nightCalls = 0;
        let earlyCalls = 0;
        const dayCallCounts = new Map();
        const dayShortCalls = new Map();
        const weekendDayStamps = new Set();
        const weekdaySet = new Set();
        const monthsByYear = new Map();
        let holidayCalls = 0;
        let midnightCalls = 0;
        let firstCallStamp = Infinity;
        let notesCount = 0;

        calls.forEach((call) => {
            totalCalls += 1;
            const durationMin = Math.max(0, (Number(call.duration) || 0) / (1000 * 60));
            const earned = Number(call.earned) || Number(call.earnings) || 0;
            totalMinutes += durationMin;
            totalEarnings += earned;
            longestCallMinutes = Math.max(longestCallMinutes, durationMin);

            const dayStamp = getCallLocalDayStamp(call);
            if (Number.isFinite(dayStamp)) {
                uniqueDayStamps.add(dayStamp);
                dayCallCounts.set(dayStamp, (dayCallCounts.get(dayStamp) || 0) + 1);
                if (durationMin < 1) dayShortCalls.set(dayStamp, (dayShortCalls.get(dayStamp) || 0) + 1);
                firstCallStamp = Math.min(firstCallStamp, dayStamp);
                const callDate = new Date(call.startTime);
                weekdaySet.add(callDate.getDay());
                if (!monthsByYear.has(callDate.getFullYear())) monthsByYear.set(callDate.getFullYear(), new Set());
                monthsByYear.get(callDate.getFullYear()).add(callDate.getMonth());
                if ((callDate.getMonth() === 11 && callDate.getDate() === 25) || (callDate.getMonth() === 0 && callDate.getDate() === 1)) holidayCalls += 1;
                const callEnd = new Date(call.endTime);
                if (Number.isFinite(callEnd.getTime()) && getLocalDateKey(callEnd) !== getLocalDateKey(callDate)) midnightCalls += 1;
                if (String(call.notes || '').trim()) notesCount += 1;
                const startForHour = new Date(call.startTime);
                const hour = startForHour.getHours();
                if (hour >= 22) nightCalls += 1;
                if (hour >= 4 && hour < 7) earlyCalls += 1;
                const weekday = startForHour.getDay();
                if (weekday === 0 || weekday === 6) weekendDayStamps.add(dayStamp);
                dayEarnings.set(dayStamp, (dayEarnings.get(dayStamp) || 0) + earned);
                dayMinutes.set(dayStamp, (dayMinutes.get(dayStamp) || 0) + durationMin);
                const startDate = new Date(call.startTime);
                const weekStamp = getWeekStartStampFromDate(startDate);
                if (Number.isFinite(weekStamp)) {
                    weekEarnings.set(weekStamp, (weekEarnings.get(weekStamp) || 0) + earned);
                }
                if (dayStamp === todayStamp) {
                    todayCalls += 1;
                    todayMinutes += durationMin;
                    todayLongestCallMinutes = Math.max(todayLongestCallMinutes, durationMin);
                }
            }

        });

        const sortedDays = Array.from(uniqueDayStamps).sort((a, b) => a - b);
        const streakDayStamps = Array.from(new Set([
            ...sortedDays,
            ...getShieldProtectedDayStamps()
        ])).sort((a, b) => a - b);
        const sessionStats = getSessionRpgStatsState();
        const sessionDaysWorked = Object.keys(sessionStats.daysWorked || {}).length;
        const maxDayHours = dayMinutes.size ? Math.max(...Array.from(dayMinutes.values())) / 60 : 0;
        let breakMonthReturns = 0;
        for (let i = 1; i < sortedDays.length; i += 1) {
            if (Math.round((sortedDays[i] - sortedDays[i - 1]) / (24 * 60 * 60 * 1000)) >= 31) breakMonthReturns += 1;
        }
        const bestYearMonths = monthsByYear.size ? Math.max(...Array.from(monthsByYear.values()).map((set) => set.size)) : 0;
        const tenureDays = Number.isFinite(firstCallStamp) ? Math.max(0, Math.floor((todayStamp - firstCallStamp) / (24 * 60 * 60 * 1000))) : 0;
        const paymentCyclesCompleted = Array.isArray(paymentCycles)
            ? paymentCycles.filter((cycle) => { const end = new Date(cycle?.endDate).getTime(); return Number.isFinite(end) && end < todayStamp; }).length
            : 0;
        const toolboxCount = [
            notesCount > 0,
            hasGoalConfiguredForToolbox(),
            (Number(sessionStats.sessionsCompleted) || 0) > 0,
            Array.isArray(paymentCycles) && paymentCycles.length > 0,
            !!appStorage.getItem(LAST_BACKUP_KEY)
        ].filter(Boolean).length;
        const maxDayEarnings = dayEarnings.size ? Math.max(...Array.from(dayEarnings.values())) : 0;
        const maxWeekEarnings = weekEarnings.size ? Math.max(...Array.from(weekEarnings.values())) : 0;
        const todayEarnings = dayEarnings.get(todayStamp) || 0;
        let recoveryAfterBreak3Count = 0;
        for (let i = 1; i < sortedDays.length; i += 1) {
            const diffDays = Math.round((sortedDays[i] - sortedDays[i - 1]) / (24 * 60 * 60 * 1000));
            if (diffDays >= 4) recoveryAfterBreak3Count += 1;
        }
        const hasGoalConfigured = (Number(dailyGoal?.amount) || 0) > 0 || (Number(dailyGoal?.minutes) || 0) > 0;
        let goalHitDays = 0;
        if (hasGoalConfigured) {
            const goalAmount = Math.max(0, Number(dailyGoal?.amount) || 0);
            const goalMinutes = Math.max(0, Number(dailyGoal?.minutes) || 0);
            sortedDays.forEach((stamp) => {
                const earned = dayEarnings.get(stamp) || 0;
                const minutes = dayMinutes.get(stamp) || 0;
                const hitByAmount = goalAmount > 0 ? earned >= goalAmount : false;
                const hitByMinutes = goalMinutes > 0 ? minutes >= goalMinutes : false;
                if (hitByAmount || (!goalAmount && hitByMinutes)) {
                    goalHitDays += 1;
                }
            });
        }

        return {
            totalCalls,
            totalMinutes,
            totalEarnings,
            maxDayEarnings,
            maxWeekEarnings,
            todayEarnings,
            todayCalls,
            todayMinutes,
            todayLongestCallMinutes,
            recoveryAfterBreak3Count,
            goalHitDays,
            hasGoalConfigured,
            uniqueDaysWorked: uniqueDayStamps.size,
            maxDayCalls: dayCallCounts.size ? Math.max(...Array.from(dayCallCounts.values())) : 0,
            nightCalls,
            earlyCalls,
            weekendDaysWorked: weekendDayStamps.size,
            sessionsCompleted: Math.max(0, Number(sessionStats.sessionsCompleted) || 0),
            sessionDaysWorked,
            highUtilSessions: Math.max(0, Number(sessionStats.highUtilSessions) || 0),
            focusedSessions: Math.max(0, Number(sessionStats.focusedSessions) || 0),
            longSessions4h: Math.max(0, Number(sessionStats.longSessions4h) || 0),
            pauseAwareSessions: Math.max(0, Number(sessionStats.pauseAwareSessions) || 0),
            longestStreak: computeLongestStreak(streakDayStamps),
            currentStreak: computeCurrentStreak(streakDayStamps),
            longestCallMinutes,
            totalHours: totalMinutes / 60,
            maxDayHours,
            maxDayShortCalls: dayShortCalls.size ? Math.max(...Array.from(dayShortCalls.values())) : 0,
            holidayCalls,
            midnightCalls,
            breakMonthReturns,
            weekdaysWorked: weekdaySet.size,
            bestYearMonths,
            tenureDays,
            weeklyStreak: computeWeeklyStreak(sortedDays),
            trackedHours: Math.max(0, Number(sessionStats.totalAvailableMs) || 0) / 3600000,
            paymentCyclesCompleted,
            toolboxCount,
            level: getCurrentRpgLevel()
        };
    }

    function hasGoalConfiguredForToolbox() {
        return (Number(dailyGoal?.amount) || 0) > 0 || (Number(dailyGoal?.minutes) || 0) > 0;
    }

    function computeDailyQuestStats() {
        const now = new Date();
        const todayStamp = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const eligibleCalls = getRpgEligibleCalls(calls);
        let todayCalls = 0;
        let todayMinutes = 0;
        let todayEarnings = 0;
        let todayLongestCallMinutes = 0;

        eligibleCalls.forEach((call) => {
            const dayStamp = getCallLocalDayStamp(call);
            if (dayStamp !== todayStamp) return;
            const durationMin = Math.max(0, (Number(call.duration) || 0) / (1000 * 60));
            const earned = Number(call.earned) || Number(call.earnings) || 0;
            todayCalls += 1;
            todayMinutes += durationMin;
            todayEarnings += earned;
            todayLongestCallMinutes = Math.max(todayLongestCallMinutes, durationMin);
        });

        return {
            todayCalls,
            todayMinutes,
            todayEarnings,
            todayLongestCallMinutes
        };
    }

    const justClaimedAchievementIds = new Set();

    function getAchievementById(id) {
        return ACHIEVEMENTS.find((a) => a.id === id) || null;
    }


    function getCurrentRpgLevel(currentStreak = 0) {
        if (!isRpgEnabled()) return 0;
        return getLevelState(computeTotalXp(calls).totalXp).currentLevel;
    }

    function getAchievementProgress(achievement, stats, unlocked) {
        const meta = {
            label: 'Progress',
            current: 0,
            target: 1,
            formatter: (v) => `${Math.round(v).toLocaleString(DISPLAY_LOCALE)}`
        };

        if (achievement.meter) {
            meta.current = Number(stats[achievement.meter.stat]) || 0;
            meta.target = achievement.meter.target;
            meta.label = achievement.meter.label;
            if (achievement.meter.unit) meta.formatter = (v) => formatFamilyValue(achievement.meter.unit, v, { short: true });
        } else {
            meta.current = unlocked ? 1 : 0;
        }
        if (achievement.id === 'dailygoal_bronze' && !stats.hasGoalConfigured) meta.label = 'Set a daily goal to track';

        const cappedCurrent = unlocked ? meta.target : Math.min(meta.current, meta.target);
        const pct = meta.target > 0 ? Math.max(0, Math.min(100, (cappedCurrent / meta.target) * 100)) : 0;
        return {
            ...meta,
            current: cappedCurrent,
            pct
        };
    }

    function formatAchievementDate(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        if (!Number.isFinite(d.getTime())) return '';
        return d.toLocaleDateString(DISPLAY_LOCALE, {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    function getVisibleAchievements() {
        return ACHIEVEMENTS.filter((a) => (isRpgEnabled() || !a.rpgOnly) && isAchievementFeatureAvailable(a));
    }

    function isAchievementFeatureAvailable(achievement) {
        const family = achievement.family ? ACHIEVEMENT_FAMILIES.find((f) => f.id === achievement.family) : null;
        if (family?.feature === 'paymentCycles' && !paymentCyclesEnabled) {
            const state = getAchievementState();
            return !!state.completed[achievement.id];
        }
        return true;
    }

    function getFamilyStatus(family, state, stats) {
        const value = Number(stats[family.stat]) || 0;
        const ranks = family.thresholds.map((threshold, index) => {
            const id = getFamilyRankId(family.id, index);
            return { id, index, rank: ACHIEVEMENT_RANKS[index], threshold, claimed: !!state.unlocked[id], completed: !!state.completed[id] || value >= threshold };
        });
        let held = 0;
        ranks.forEach((r) => { if (r.claimed) held = r.index + 1; });
        const ready = ranks.find((r) => r.completed && !r.claimed) || null;
        const next = ranks.find((r) => !r.completed) || null;
        return { family, value, ranks, held, ready, next, maxed: !ready && !next };
    }

    function achievementRingHtml({ pct, icon, rankClass, ringState, size = 100 }) {
        const circumference = 251.3;
        const arc = Math.round((Math.max(0, Math.min(100, pct)) / 100) * circumference * 10) / 10;
        return `<div class="ach-ring ${rankClass} ach-ring-${ringState}" style="width:${size}px;height:${size}px">
            <svg viewBox="0 0 96 96" aria-hidden="true"><circle class="ach-ring-track" cx="48" cy="48" r="40" fill="none" stroke-width="7"/><circle class="ach-ring-arc" cx="48" cy="48" r="40" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="${arc} ${circumference}"/></svg>
            <div class="ach-ring-disc"><i class="fas ${icon}"></i></div>
            ${ringState === 'max' ? '<span class="ach-ring-check"><i class="fas fa-check"></i></span>' : ''}
        </div>`;
    }

    function renderFamilyCardHtml(status, state, rpgEnabled) {
        const { family, value, ranks, held, ready, next, maxed } = status;
        const heldName = held > 0 ? ACHIEVEMENT_RANKS[held - 1] : 'Unranked';
        const discClass = held > 0 ? `rank-${heldName.toLowerCase()}` : 'rank-locked';
        const feature = family.feature === 'paymentCycles' && !paymentCyclesEnabled;
        let cardState = 'locked';
        let ringState = 'progress';
        let ringRank = next ? `rank-${next.rank.toLowerCase()}` : discClass;
        let pct = 0;
        let progLabel = '';
        let progText = '';
        let foot = 'In progress';
        let footClass = 'ach-foot-quiet';
        if (ready) {
            cardState = 'ready';
            ringState = 'ready';
            pct = 100;
            progLabel = `${ready.rank} reached`;
            progText = `${formatFamilyValue(family.unit, value, { short: true })} / ${formatFamilyValue(family.unit, ready.threshold, { short: true })}`;
            foot = `Tap to unlock ${ready.rank}${rpgEnabled ? ' + XP' : ''}`;
            footClass = 'ach-foot-ready';
        } else if (maxed) {
            cardState = 'unlocked';
            ringState = 'max';
            ringRank = `rank-${ACHIEVEMENT_RANKS[5].toLowerCase()}`;
            pct = 100;
            progLabel = 'Max rank';
            progText = formatFamilyValue(family.unit, value, { short: true });
            foot = 'Max rank';
            footClass = 'ach-foot-done';
        } else {
            pct = Math.max(0, Math.min(100, (value / next.threshold) * 100));
            progLabel = held > 0 || true ? `Next: ${next.rank}` : '';
            progText = `${formatFamilyValue(family.unit, value, { short: true })} / ${formatFamilyValue(family.unit, next.threshold, { short: true })}`;
            if (family.id === 'dailygoal' && !hasGoalConfiguredForToolbox()) progLabel = 'Set a daily goal to track';
            if (feature) { foot = 'Feature off'; progLabel = 'Turn on Payment cycles to track this'; }
        }
        const dots = ranks.map((r) => {
            const cls = r.claimed ? 'ach-dot-done' : (r.completed ? 'ach-dot-ready' : (next && next.index === r.index ? 'ach-dot-next' : 'ach-dot-future'));
            return `<span class="ach-dot rank-${r.rank.toLowerCase()} ${cls}" title="${r.rank}: ${escapeHTML(formatFamilyValue(family.unit, r.threshold))}"></span>`;
        }).join('');
        const lastClaimed = held > 0 ? ranks[held - 1] : null;
        const line = lastClaimed ? `${lastClaimed.rank} unlocked ${formatAchievementDate(state.unlocked[lastClaimed.id])}` : 'No rank unlocked yet';
        const clickId = ready ? ready.id : `family:${family.id}`;
        return `
            <button type="button" class="achievement-card-btn ach-card ach-family-card ach-card-${cardState}${feature ? ' ach-card-off' : ''}${justClaimedAchievementIds.has(ready?.id || '') ? ' achievement-card-just-claimed' : ''}" data-achievement-id="${clickId}" data-achievement-state="${cardState}" data-family-id="${family.id}">
                <div class="ach-card-head">
                    <div><div class="ach-name">${escapeHTML(family.name)}</div><div class="ach-sub">${escapeHTML(family.sub)}</div></div>
                    <span class="ach-rank-pill ${discClass}">${heldName}</span>
                </div>
                <div class="ach-ring-wrap">${achievementRingHtml({ pct, icon: family.icon, rankClass: held > 0 && ringState !== 'max' ? discClass : (ringState === 'max' ? ringRank : 'rank-locked'), ringState, size: 100 }).replace('class="ach-ring ', `class="ach-ring ach-arc-${ringRank} `)}</div>
                <div class="ach-dots">${dots}</div>
                <div class="ach-progress">
                    <div class="ach-progress-row"><span>${escapeHTML(progLabel)}</span><span>${escapeHTML(progText)}</span></div>
                    <div class="ach-bar"><div class="achievement-progress-fill ach-bar-fill ${ringRank}" style="width:${pct}%"></div></div>
                </div>
                <div class="ach-line">${escapeHTML(line)}</div>
                <div class="ach-foot ${footClass}">${foot}</div>
            </button>`;
    }

    function renderSingleCardHtml(a, state, stats, rpgEnabled) {
        const unlocked = !!state.unlocked[a.id];
        const completed = !!state.completed[a.id];
        const ready = completed && !unlocked;
        const secret = !!a.hidden && !completed;
        const cardState = unlocked ? 'unlocked' : (ready ? 'ready' : 'locked');
        const justClaimed = justClaimedAchievementIds.has(a.id) ? ' achievement-card-just-claimed' : '';
        if (secret) {
            return `
            <button type="button" class="achievement-card-btn ach-card ach-single-card ach-card-secret ach-card-locked" data-achievement-id="${a.id}" data-achievement-state="locked">
                ${achievementRingHtml({ pct: 0, icon: 'fa-question', rankClass: 'rank-secret', ringState: 'secret', size: 64 })}
                <div class="ach-single-copy"><div class="ach-name">Secret achievement</div><div class="ach-sub">${escapeHTML(a.hiddenHint || 'Keep playing to discover it.')}</div><div class="ach-foot ach-foot-quiet">Hidden</div></div>
            </button>`;
        }
        const progress = getAchievementProgress(a, stats, completed);
        const rankClass = completed ? `rank-${a.tier.toLowerCase()}` : 'rank-locked';
        const ringState = unlocked ? 'done' : (ready ? 'ready' : 'progress');
        const foot = unlocked ? `Unlocked ${formatAchievementDate(state.unlocked[a.id])}` : (ready ? `Tap to unlock${rpgEnabled ? ' + XP' : ''}` : (a.hidden ? 'Locked' : `${progress.formatter(progress.current)} / ${progress.formatter(progress.target)}`));
        const footClass = unlocked ? 'ach-foot-done' : (ready ? 'ach-foot-ready' : 'ach-foot-quiet');
        return `
            <button type="button" class="achievement-card-btn ach-card ach-single-card ach-card-${cardState}${justClaimed}" data-achievement-id="${a.id}" data-achievement-state="${cardState}">
                ${achievementRingHtml({ pct: unlocked || ready ? 100 : progress.pct, icon: a.icon, rankClass, ringState, size: 64 })}
                <div class="ach-single-copy"><div class="ach-name">${escapeHTML(a.name)}</div><div class="ach-sub">${escapeHTML(a.description)}</div><div class="ach-foot ${footClass}">${escapeHTML(foot)}</div></div>
            </button>`;
    }

    function renderRecordsHtml(stats) {
        const fmtH = (h) => `${(Math.round(h * 10) / 10).toLocaleString(DISPLAY_LOCALE)} h`;
        const tiles = [
            { label: 'Longest day', value: stats.maxDayHours > 0 ? fmtH(stats.maxDayHours) : '-', note: 'Time on calls in one day' },
            { label: 'Busiest day', value: stats.maxDayCalls > 0 ? `${stats.maxDayCalls} calls` : '-', note: 'Calls in one day' },
            { label: 'Best week', value: stats.maxWeekEarnings > 0 ? `$${Math.round(stats.maxWeekEarnings).toLocaleString(DISPLAY_LOCALE)}` : '-', note: 'Earnings in one week' },
            { label: 'Longest call', value: stats.longestCallMinutes > 0 ? `${Math.round(stats.longestCallMinutes)} min` : '-', note: 'Your longest single call' },
            { label: 'Longest streak', value: stats.longestStreak > 0 ? `${stats.longestStreak} day${stats.longestStreak === 1 ? '' : 's'}` : '-', note: 'Days in a row' },
            { label: 'Lifetime', value: `${stats.totalCalls.toLocaleString(DISPLAY_LOCALE)} calls`, note: `${fmtH(stats.totalHours)} on calls` }
        ];
        return tiles.map((t) => `<div class="ach-record"><div class="ach-record-label">${t.label}</div><div class="ach-record-value">${escapeHTML(t.value)}</div><div class="ach-record-note">${t.note}</div></div>`).join('');
    }

    function renderAchievementsModal() {
        if (!achievementsGrid || !achievementsSummary) return;
        const state = getAchievementState();
        const stats = computeAchievementStats();
        const rpgEnabled = isRpgEnabled();
        const visibleAchievements = getVisibleAchievements();
        if (rpgWeeklyArcCard) rpgWeeklyArcCard.style.display = rpgEnabled ? '' : 'none';
        if (rpgStreakShieldRow) rpgStreakShieldRow.style.display = rpgEnabled ? '' : 'none';
        renderDailyQuestsSection(computeDailyQuestStats());
        const unlockedCount = visibleAchievements.filter((a) => !!state.unlocked[a.id]).length;
        const readyCount = visibleAchievements.filter((a) => !!state.completed[a.id] && !state.unlocked[a.id]).length;
        const readyItems = visibleAchievements.filter((a) => !!state.completed[a.id] && !state.unlocked[a.id]);
        const readyNames = readyItems.slice(0, 3).map((a) => (a.family ? `${(ACHIEVEMENT_FAMILIES.find((f) => f.id === a.family) || {}).name || a.family} (${a.tier})` : a.name));
        const readyList = readyNames.length > 1 ? `${readyNames.slice(0, -1).join(', ')} and ${readyNames[readyNames.length - 1]}` : (readyNames[0] || '');
        const more = readyItems.length > 3 ? ` and ${readyItems.length - 3} more` : '';
        achievementsSummary.classList.toggle('ach-hub-banner-ready', readyCount > 0);
        achievementsSummary.innerHTML = readyCount > 0
            ? `<div class="ach-hub-banner-title">${readyCount} badge${readyCount > 1 ? 's' : ''} ready to unlock</div><div class="ach-hub-banner-text">${escapeHTML(readyList)}${more} ${readyCount > 1 ? 'are' : 'is'} waiting. Click a glowing card, or claim ${readyCount > 1 ? 'them all at once' : 'it now'}.</div><button type="button" id="achievements-claim-all-btn" class="achievement-claim-all-btn">${readyCount > 1 ? `Unlock all (${readyCount})` : 'Unlock badge'}</button>`
            : `<div class="ach-hub-banner-title">${unlockedCount} / ${visibleAchievements.length} badges unlocked</div><div class="ach-hub-banner-text">Nothing to claim right now. Keep going, the next badge is close.</div>`;

        const families = ACHIEVEMENT_FAMILIES.filter((f) => (rpgEnabled || !f.rpgOnly));
        const familyCards = families.map((f) => renderFamilyCardHtml(getFamilyStatus(f, state, stats), state, rpgEnabled)).join('');
        const singles = ACHIEVEMENT_SINGLES.filter((a) => !a.hidden).map((a) => renderSingleCardHtml(a, state, stats, rpgEnabled)).join('');
        const secrets = ACHIEVEMENT_SINGLES.filter((a) => a.hidden).map((a) => renderSingleCardHtml(a, state, stats, rpgEnabled)).join('');
        const legend = ACHIEVEMENT_RANKS.map((r) => `<span class="ach-legend-item"><span class="ach-dot rank-${r.toLowerCase()} ach-dot-done"></span>${r}</span>`).join('');
        achievementsGrid.innerHTML = `
            <section id="ach-records-section" class="ach-section"><h4 class="ach-section-title">Hall of records</h4><div class="ach-records">${renderRecordsHtml(stats)}</div></section>
            <section id="ach-families-section" class="ach-section"><div class="ach-section-head"><h4 class="ach-section-title">Achievement families</h4><div class="ach-legend">${legend}</div></div><div class="ach-family-grid">${familyCards}</div></section>
            <section id="ach-singles-section" class="ach-section"><h4 class="ach-section-title">One-time achievements</h4><div class="ach-single-grid">${singles}</div></section>
            <section id="ach-secrets-section" class="ach-section"><h4 class="ach-section-title">Secret achievements</h4><div class="ach-single-grid">${secrets}</div></section>`;
    }

    function renderDailyQuestsSection(statsInput = null) {
        if (!dailyQuestsGrid || !dailyQuestsSummary) return;
        if (!isRpgEnabled()) {
            if (dailyQuestsSection) dailyQuestsSection.style.display = 'none';
            dailyQuestsGrid.innerHTML = '';
            dailyQuestsSummary.textContent = '';
            if (dailyQuestsDate) dailyQuestsDate.textContent = '';
            return;
        }
        const stats = statsInput || computeDailyQuestStats();
        const dailyState = ensureDailyQuestRotation();
        const dayKey = dailyState.activeDayKey || getCurrentLocalDayKey();
        const activeQuests = getActiveDailyQuests();
        const completedToday = dailyState.completedByDay?.[dayKey] || {};
        const completedCount = activeQuests.filter((q) => !!completedToday[q.id]).length;

        if (dailyQuestsSection) dailyQuestsSection.style.display = '';
        if (dailyQuestsDate) {
            dailyQuestsDate.textContent = dayKey;
        }
        dailyQuestsSummary.textContent = `${completedCount} / ${activeQuests.length} completed today`;

        dailyQuestsGrid.innerHTML = activeQuests.map((q) => {
            const completedAt = completedToday[q.id] || null;
            const unlocked = !!completedAt;
            const tierStyles = getTierClasses(q.tier, unlocked);
            const rawCurrent = Number(q.getCurrent(stats)) || 0;
            const current = unlocked ? q.target : Math.min(rawCurrent, q.target);
            const pct = Math.max(0, Math.min(100, (current / q.target) * 100));
            const progressText = `${q.format(current)} / ${q.format(q.target)}`;
            const doneText = unlocked ? `Completed on ${formatAchievementDate(completedAt)}` : 'In progress';
            return `
                <div class="settings-section-card border ${tierStyles.card} ${unlocked ? 'opacity-100' : 'opacity-90'}">
                    <div class="achievement-card-header">
                        <div class="achievement-card-title font-semibold text-gray-800 dark:text-gray-100">
                            <i class="fas ${q.icon} mr-2 ${unlocked ? 'text-emerald-500' : 'text-gray-400'}"></i>${q.name}
                        </div>
                        <span class="achievement-tier-badge text-xs px-2 py-1 rounded-full ${tierStyles.badge}">+${q.rewardXp} XP</span>
                    </div>
                    <p class="text-xs text-gray-600 dark:text-gray-300 mb-2">${q.description}</p>
                    <div class="mb-2">
                        <div class="flex items-center justify-between text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                            <span>${q.label}</span>
                            <span>${progressText}</span>
                        </div>
                        <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                            <div class="achievement-progress-fill ${unlocked ? 'bg-emerald-500' : 'bg-amber-500'} h-1.5 rounded-full transition-all duration-500 ease-out" style="width:${pct}%"></div>
                        </div>
                    </div>
                    <div class="text-xs font-semibold ${unlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'}">${doneText}</div>
                </div>
            `;
        }).join('');
    }

    function evaluateDailyQuests({ notify = true } = {}) {
        if (!isRpgEnabled()) {
            renderDailyQuestsSection();
            return;
        }
        const stats = computeDailyQuestStats();
        const dailyState = ensureDailyQuestRotation();
        const dayKey = dailyState.activeDayKey || getCurrentLocalDayKey();
        if (!dailyState.completedByDay || typeof dailyState.completedByDay !== 'object') {
            dailyState.completedByDay = {};
        }
        if (!dailyState.completedByDay[dayKey] || typeof dailyState.completedByDay[dayKey] !== 'object') {
            dailyState.completedByDay[dayKey] = {};
        }

        const activeQuests = getActiveDailyQuests();
        const rpgState = getRpgProgressState();
        if (!rpgState.dailyQuestRewards || typeof rpgState.dailyQuestRewards !== 'object') {
            rpgState.dailyQuestRewards = {};
        }
        if (!Number.isFinite(rpgState.dailyQuestXp)) {
            rpgState.dailyQuestXp = 0;
        }
        const rewards = [];
        let changed = false;

        activeQuests.forEach((q) => {
            if (dailyState.completedByDay[dayKey][q.id]) return;
            const current = Number(q.getCurrent(stats)) || 0;
            if (current < q.target) return;
            const rewardId = `${dayKey}:${q.id}`;
            if (!rpgState.dailyQuestRewards[rewardId]) {
                rpgState.dailyQuestRewards[rewardId] = {
                    xp: q.rewardXp,
                    dayKey,
                    completedAt: new Date().toISOString(),
                    questId: q.id
                };
                rpgState.dailyQuestXp += q.rewardXp;
                rewards.push({ name: q.name, xp: q.rewardXp });
            }
            dailyState.completedByDay[dayKey][q.id] = new Date().toISOString();
            changed = true;
        });

        if (changed) {
            saveDailyQuestState(dailyState);
            saveRpgProgressState(rpgState);
            updateRpgProgress();
            if (notify) {
                rewards.forEach((r) => showToast(`Daily quest completed: ${r.name} | XP gained: +${r.xp}`));
            }
        }

        renderDailyQuestsSection(stats);
        evaluateWeeklyArc({ notify });
    }

    function renderFamilyDetailModal(familyId) {
        const family = ACHIEVEMENT_FAMILIES.find((f) => f.id === familyId);
        if (!family) return;
        const state = getAchievementState();
        const status = getFamilyStatus(family, state, computeAchievementStats());
        const { ranks, held, ready, next, value } = status;
        const heldName = held > 0 ? ACHIEVEMENT_RANKS[held - 1] : 'Unranked';
        if (achievementDetailTitle) {
            achievementDetailTitle.innerHTML = `<i class="fas ${family.icon} mr-2 text-amber-500"></i>${escapeHTML(family.name)}`;
        }
        if (achievementDetailTier) {
            achievementDetailTier.className = `achievement-tier-badge text-xs inline-block px-2 py-1 rounded-full mb-3 ach-rank-pill ${held > 0 ? `rank-${heldName.toLowerCase()}` : 'rank-locked'}`;
            achievementDetailTier.textContent = heldName;
        }
        if (achievementDetailDescription) {
            const ladder = ranks.map((r) => `${r.claimed ? '\u2713' : (r.completed ? '\u2605' : '\u2022')} ${r.rank}: ${formatFamilyValue(family.unit, r.threshold)}`).join('\n');
            achievementDetailDescription.style.whiteSpace = 'pre-line';
            achievementDetailDescription.textContent = `${family.sub}\n\n${ladder}`;
        }
        const progressBox = achievementDetailProgressBar?.closest('.settings-section-card');
        if (progressBox) progressBox.style.display = '';
        const target = (ready || next || ranks[ranks.length - 1]).threshold;
        const pct = target > 0 ? Math.max(0, Math.min(100, (value / target) * 100)) : 0;
        if (achievementDetailProgressLabel) {
            achievementDetailProgressLabel.textContent = ready ? `${ready.rank} reached` : (next ? `Next: ${next.rank}` : 'Max rank');
        }
        if (achievementDetailProgressText) {
            achievementDetailProgressText.textContent = `${formatFamilyValue(family.unit, value, { short: true })} / ${formatFamilyValue(family.unit, target, { short: true })} (${Math.round(pct)}%)`;
        }
        if (achievementDetailProgressBar) achievementDetailProgressBar.style.width = `${pct}%`;
        if (achievementDetailEarnedRow && achievementDetailEarnedAt) {
            if (held > 0) {
                achievementDetailEarnedRow.style.display = '';
                achievementDetailEarnedAt.textContent = `${heldName} unlocked ${formatAchievementDate(state.unlocked[ranks[held - 1].id])}`;
            } else {
                achievementDetailEarnedRow.style.display = 'none';
                achievementDetailEarnedAt.textContent = '';
            }
        }
        const claimBtn = document.getElementById('achievement-detail-claim-btn');
        if (claimBtn) claimBtn.style.display = ready ? '' : 'none';
    }

    function renderAchievementDetailModal(achievementId) {
        if (!achievementDetailModal) return;
        if (typeof achievementId === 'string' && achievementId.startsWith('family:')) {
            renderFamilyDetailModal(achievementId.slice(7));
            return;
        }
        if (achievementDetailDescription) achievementDetailDescription.style.whiteSpace = '';
        const achievement = getAchievementById(achievementId);
        if (!achievement) return;

        const state = getAchievementState();
        const stats = computeAchievementStats();
        const unlocked = !!state.unlocked[achievement.id];
        const completed = !!state.completed[achievement.id];
        const ready = completed && !unlocked;
        const secret = !!achievement.hidden && !completed;
        const progress = getAchievementProgress(achievement, stats, completed);
        const tierStyles = getTierClasses(achievement.tier, completed);

        if (achievementDetailTitle) {
            achievementDetailTitle.innerHTML = secret
                ? '<i class="fas fa-question mr-2 text-gray-400"></i>Secret achievement'
                : `<i class="fas ${achievement.icon} mr-2 ${completed ? 'text-amber-500' : 'text-gray-400'}"></i>${achievement.name}`;
        }
        if (achievementDetailTier) {
            achievementDetailTier.className = `achievement-tier-badge text-xs inline-block px-2 py-1 rounded-full mb-3 ${tierStyles.badge}`;
            achievementDetailTier.textContent = achievement.tier;
        }
        if (achievementDetailDescription) {
            achievementDetailDescription.textContent = secret ? (achievement.hiddenHint || 'Keep playing to discover it.') : achievement.description;
        }
        const progressBox = achievementDetailProgressBar?.closest('.settings-section-card');
        if (progressBox) progressBox.style.display = secret ? 'none' : '';
        if (achievementDetailProgressLabel) {
            achievementDetailProgressLabel.textContent = progress.label;
        }
        if (achievementDetailProgressText) {
            achievementDetailProgressText.textContent = `${progress.formatter(progress.current)} / ${progress.formatter(progress.target)} (${Math.round(progress.pct)}%)`;
        }
        if (achievementDetailProgressBar) {
            achievementDetailProgressBar.style.width = `${progress.pct}%`;
        }
        if (achievementDetailEarnedRow && achievementDetailEarnedAt) {
            if (completed) {
                achievementDetailEarnedRow.style.display = '';
                achievementDetailEarnedAt.textContent = unlocked
                    ? `Completed ${formatAchievementDate(state.completed[achievement.id])} | Badge unlocked ${formatAchievementDate(state.unlocked[achievement.id])}`
                    : `Completed ${formatAchievementDate(state.completed[achievement.id])}`;
            } else {
                achievementDetailEarnedRow.style.display = 'none';
                achievementDetailEarnedAt.textContent = '';
            }
        }
        const claimBtn = document.getElementById('achievement-detail-claim-btn');
        if (claimBtn) claimBtn.style.display = ready ? '' : 'none';
    }

    // Completing an achievement only marks it "ready"; the user claims (unlocks) the badge,
    // and the XP reward is paid out at that moment.
    function evaluateAchievements({ notify = true } = {}) {
        const state = getAchievementState();
        const stats = computeAchievementStats();
        const nowIso = new Date().toISOString();
        const newlyCompleted = [];

        ACHIEVEMENTS.forEach((a) => {
            if (state.completed[a.id]) return;
            if (a.check(stats)) {
                state.completed[a.id] = nowIso;
                newlyCompleted.push(a);
            }
        });

        if (newlyCompleted.length > 0) {
            saveAchievementState(state);
            flushPendingStorageWrites();
            if (notify) {
                if (newlyCompleted.length === 1) {
                    showToast(`Achievement ready: ${newlyCompleted[0].name} | Open Progress to unlock your badge`);
                } else {
                    showToast(`${newlyCompleted.length} achievements ready | Open Progress to unlock your badges`);
                }
            }
        }

        renderAchievementsModal();
        if (achievementDetailModal && ModalManager.isOpen(achievementDetailModal) && selectedAchievementId) {
            renderAchievementDetailModal(selectedAchievementId);
        }
        evaluateDailyQuests({ notify });
    }

    function claimAchievement(achievementId, { silent = false } = {}) {
        const a = getAchievementById(achievementId);
        if (!a) return null;
        const state = getAchievementState();
        if (!state.completed[a.id] || state.unlocked[a.id]) return null;
        const nowIso = new Date().toISOString();
        state.unlocked[a.id] = nowIso;
        let rewardXp = 0;
        if (isRpgEnabled()) {
            const rpgState = getRpgProgressState();
            const stats = computeAchievementStats();
            const levelState = getLevelState(computeTotalXp(calls).totalXp);
            const baseXp = getAchievementBaseXp(a.tier);
            rewardXp = Math.max(1, Math.round(baseXp * getLevelRewardMultiplier(levelState.currentLevel)));
            rpgState.achievementRewards[a.id] = {
                xp: rewardXp,
                baseXp,
                levelAtUnlock: levelState.currentLevel,
                streakAtUnlock: stats.currentStreak,
                unlockedAt: nowIso
            };
            rpgState.achievementXp += rewardXp;
            saveRpgProgressState(rpgState);
        }
        saveAchievementState(state);
        trackEvent('achievement-claimed');
        flushPendingStorageWrites(); // reads go straight to storage, so write now before re-rendering
        if (isRpgEnabled()) updateRpgProgress();
        if (!silent) {
            showToast(isRpgEnabled()
                ? `Badge unlocked: ${a.name} | XP gained: +${rewardXp}`
                : `Badge unlocked: ${a.name}`);
        }
        justClaimedAchievementIds.add(a.id);
        renderAchievementsModal();
        setTimeout(() => justClaimedAchievementIds.delete(a.id), 1500);
        if (achievementDetailModal && ModalManager.isOpen(achievementDetailModal) && (selectedAchievementId === a.id || (a.family && selectedAchievementId === `family:${a.family}`))) {
            renderAchievementDetailModal(selectedAchievementId);
        }
        return { achievement: a, xp: rewardXp };
    }

    function claimAllAchievements() {
        trackEvent('achievements-claim-all');
        const state = getAchievementState();
        const ready = ACHIEVEMENTS.filter((a) => state.completed[a.id] && !state.unlocked[a.id]);
        let totalXp = 0;
        ready.forEach((a) => { totalXp += claimAchievement(a.id, { silent: true })?.xp || 0; });
        if (ready.length) {
            showToast(isRpgEnabled()
                ? `${ready.length} badge(s) unlocked | XP gained: +${totalXp}`
                : `${ready.length} badge(s) unlocked`);
        }
    }

function parseCsvImportRows(csvImportData, columnMap = csvImportData?.columnMap || {}) {
    const headers = Array.isArray(csvImportData?.headers) ? csvImportData.headers : [];
    const dataRows = Array.isArray(csvImportData?.rows) ? csvImportData.rows : [];
    if (dataRows.length === 0) {
        throw new Error('The CSV file is empty or does not contain any call rows.');
    }

    const resolvedMap = {
        date: Number.isInteger(columnMap.date) ? columnMap.date : -1,
        start: Number.isInteger(columnMap.start) ? columnMap.start : -1,
        end: Number.isInteger(columnMap.end) ? columnMap.end : -1,
        duration: Number.isInteger(columnMap.duration) ? columnMap.duration : -1,
        rate: Number.isInteger(columnMap.rate) ? columnMap.rate : -1,
        id: Number.isInteger(columnMap.id) ? columnMap.id : -1
    };

    return dataRows.map((cells, rowIndex) => {
        const getCell = (idx) => idx >= 0 ? String(cells[idx] || '').trim() : '';
        const callDate = parseFlexibleDate(getCell(resolvedMap.date));
        const startTime = parseFlexibleTime(getCell(resolvedMap.start));
        const endTime = parseFlexibleTime(getCell(resolvedMap.end));
        const durationRaw = getCell(resolvedMap.duration);
        const durationMs = minutesToMs(durationRaw);
        const hasDuration = durationRaw.length > 0;
        const matchedRate = findMatchingRate(getCell(resolvedMap.rate));
        const issues = [];

        if (resolvedMap.date === -1) {
            issues.push('Select a Call Date column');
        } else if (!callDate) {
            issues.push('Invalid or missing date');
        }
        if (resolvedMap.start === -1 && resolvedMap.end === -1 && resolvedMap.duration === -1) {
            issues.push('Select Start Time, End Time, or Duration');
        }
        if (hasDuration && !Number.isFinite(durationMs)) issues.push('Invalid duration');

        let finalStart = combineCallDateAndParsedTime(callDate, startTime);
        let finalEnd = combineCallDateAndParsedTime(callDate, endTime);

        if (finalStart && finalEnd && finalEnd <= finalStart) {
            finalEnd = new Date(finalEnd.getTime() + (24 * 60 * 60 * 1000));
        }

        if (Number.isFinite(durationMs) && durationMs > 0) {
            if (finalStart && !finalEnd) {
                finalEnd = new Date(finalStart.getTime() + durationMs);
            } else if (!finalStart && finalEnd) {
                finalStart = new Date(finalEnd.getTime() - durationMs);
            } else if (!finalStart && !finalEnd && callDate) {
                finalStart = new Date(callDate.getFullYear(), callDate.getMonth(), callDate.getDate(), 12, 0, 0, 0);
                finalEnd = new Date(finalStart.getTime() + durationMs);
            }
        }

        if (!finalStart || !finalEnd || finalEnd <= finalStart) {
            issues.push('Not enough valid time information');
        }

        return {
            rowNumber: rowIndex + 2,
            headers,
            callDate,
            startTime: finalStart,
            endTime: finalEnd,
            durationMs: finalStart && finalEnd ? Math.max(0, finalEnd.getTime() - finalStart.getTime()) : 0,
            importedRate: matchedRate,
            callId: getCell(resolvedMap.id).slice(0, 80),
            rawRate: getCell(columnMap.rate),
            issues
        };
    });
}

function getCsvColumnSelectValue(selectEl) {
    if (!selectEl) return -1;
    const value = Number(selectEl.value);
    return Number.isInteger(value) ? value : -1;
}

function getCsvImportColumnMapFromUi() {
    return {
        date: getCsvColumnSelectValue(csvImportDateColumnSelect),
        start: getCsvColumnSelectValue(csvImportStartColumnSelect),
        end: getCsvColumnSelectValue(csvImportEndColumnSelect),
        duration: getCsvColumnSelectValue(csvImportDurationColumnSelect),
        rate: getCsvColumnSelectValue(csvImportRateColumnSelect),
        // The Call ID column (from a CSV exported by WTT) has no selector; it is detected from the header.
        id: Number.isInteger(pendingCsvImport?.csvData?.columnMap?.id) ? pendingCsvImport.csvData.columnMap.id : -1
    };
}

function populateCsvImportColumnMapping(headers, columnMap) {
    const selectConfigs = [
        { element: csvImportDateColumnSelect, value: columnMap?.date ?? -1, includeIgnore: false },
        { element: csvImportStartColumnSelect, value: columnMap?.start ?? -1, includeIgnore: true },
        { element: csvImportEndColumnSelect, value: columnMap?.end ?? -1, includeIgnore: true },
        { element: csvImportDurationColumnSelect, value: columnMap?.duration ?? -1, includeIgnore: true },
        { element: csvImportRateColumnSelect, value: columnMap?.rate ?? -1, includeIgnore: true }
    ];

    const options = headers.map((header, index) => ({
        value: String(index),
        label: header || `Column ${index + 1}`
    }));

    selectConfigs.forEach(({ element, value, includeIgnore }) => {
        if (!element) return;
        const optionHtml = [
            includeIgnore ? '<option value="-1">Ignore this column</option>' : '<option value="-1">Select a column</option>',
            ...options.map((option) => `<option value="${option.value}">${escapeHTML(option.label)}</option>`)
        ].join('');
        element.innerHTML = optionHtml;
        const normalizedValue = Number.isInteger(value) && value >= 0 && value < headers.length ? String(value) : '-1';
        element.value = normalizedValue;
    });
}

function getCsvImportMappingIssues(columnMap) {
    const issues = [];
    if (columnMap.date === -1) issues.push('Select which CSV column contains the call date.');
    if (columnMap.start === -1 && columnMap.end === -1 && columnMap.duration === -1) {
        issues.push('Select at least one time field: Start Time, End Time, or Duration.');
    }
    return issues;
}

function getSelectedCsvImportRate() {
    if (!csvImportRateSelect || !csvImportRateSelect.value) return null;
    const selected = rates.find((rate) => rate.name === csvImportRateSelect.value);
    return selected ? { amount: Number(selected.amount) || 0, rateName: selected.name } : null;
}

function getResolvedCsvImportRate(row) {
    const selected = getSelectedCsvImportRate();
    const override = !!csvImportOverrideRateToggle?.checked;
    if (selected && (override || !row.importedRate)) return selected;
    if (row.importedRate) return { amount: Number(row.importedRate.amount) || 0, rateName: row.importedRate.rateName || '' };
    return { amount: 0, rateName: '' };
}

function buildCsvPreviewRows(parsedRows) {
    // A row is already there if its Call ID matches (a CSV exported by WTT), or if it matches one call
    // in the log by exact start and end, one for one. Extra rows with the same time are kept, because
    // company reports round to the minute and different calls can look identical.
    const matcher = createCallMatcher(readCallsFromStorage());
    const fileKeyCounts = new Map();
    const selectedRows = pendingCsvImport?.selectedRows || new Set();
    const selectionMode = pendingCsvImport?.selectionMode || 'default';
    const requireRate = !!csvImportRequireRateToggle?.checked;

    return parsedRows.map((row) => {
        const resolvedRate = getResolvedCsvImportRate(row);
        const normalizedCall = (row.issues.length === 0 && row.startTime && row.endTime)
            ? normalizeCall({
                id: row.callId || generateUUID(),
                startTime: row.startTime.toISOString(),
                endTime: row.endTime.toISOString(),
                duration: row.durationMs,
                rate: resolvedRate.amount,
                rateName: resolvedRate.rateName,
                rpgEligible: isRpgEnabled()
            })
            : null;
        const duplicateKey = normalizedCall ? getCallDuplicateKey(normalizedCall) : '';
        let status = 'ready';
        let reason = '';
        let sameTimeInFile = false;

        if (row.issues.length > 0) {
            status = 'invalid';
            reason = row.issues.join(', ');
        } else if (normalizedCall && matcher.isAlreadyThere(normalizedCall)) {
            status = 'duplicate';
            reason = 'Already exists in Call Log';
        } else {
            if (normalizedCall) matcher.remember(normalizedCall);
            const seenInFile = fileKeyCounts.get(duplicateKey) || 0;
            fileKeyCounts.set(duplicateKey, seenInFile + 1);
            if (seenInFile > 0) {
                sameTimeInFile = true;
                reason = 'Same time as another row (kept)';
            }
            if (requireRate && !(resolvedRate.amount > 0)) {
                status = 'invalid';
                reason = 'Rate required for import';
            } else if (!(resolvedRate.amount > 0)) {
                reason = reason ? `${reason}. Will import without rate` : 'Will import without rate';
            }
        }

        const defaultSelected = status === 'ready';
        const isSelected = selectionMode === 'custom'
            ? selectedRows.has(row.rowNumber)
            : defaultSelected;

        return {
            ...row,
            normalizedCall,
            resolvedRate,
            status,
            reason,
            sameTimeInFile,
            selected: status === 'ready' ? isSelected : false
        };
    });
}

function syncPendingCsvSelections(previewRows) {
    if (!pendingCsvImport) return;
    const next = new Set();
    previewRows.forEach((row) => {
        if (row.status === 'ready' && row.selected) next.add(row.rowNumber);
    });
    pendingCsvImport.selectedRows = next;
}

function setCsvImportFilter(filter) {
    pendingCsvImportFilter = ['ready', 'duplicate', 'invalid'].includes(filter) ? filter : 'all';
    updateCsvImportFilterButtons();
    renderCsvImportPreview();
}

function updateCsvImportFilterButtons() {
    const filterButtons = [
        { button: csvFilterAllBtn, value: 'all' },
        { button: csvFilterReadyBtn, value: 'ready' },
        { button: csvFilterDuplicateBtn, value: 'duplicate' },
        { button: csvFilterInvalidBtn, value: 'invalid' }
    ];
    filterButtons.forEach(({ button, value }) => {
        if (!button) return;
        const isActive = pendingCsvImportFilter === value;
        button.classList.toggle('bg-blue-500', isActive);
        button.classList.toggle('text-white', isActive);
        button.classList.toggle('bg-gray-200', !isActive);
        button.classList.toggle('text-gray-700', !isActive);
        button.classList.toggle('dark:bg-gray-700', !isActive);
        button.classList.toggle('dark:text-gray-200', !isActive);
    });
}

function renderCsvImportPreview() {
    if (!pendingCsvImport || !csvImportSummary || !csvImportPreviewBody) return;
    const columnMap = getCsvImportColumnMapFromUi();
    pendingCsvImport.columnMap = columnMap;
    const mappingIssues = getCsvImportMappingIssues(columnMap);
    const parsedRows = parseCsvImportRows(pendingCsvImport.csvData, columnMap);
    const previewRows = buildCsvPreviewRows(parsedRows);
    pendingCsvImport.previewRows = previewRows;
    syncPendingCsvSelections(previewRows);
    const readyCount = previewRows.filter((row) => row.status === 'ready').length;
    const duplicateCount = previewRows.filter((row) => row.status === 'duplicate').length;
    const invalidCount = previewRows.filter((row) => row.status === 'invalid').length;
    const selectedCount = previewRows.filter((row) => row.status === 'ready' && row.selected).length;
    const missingRateCount = previewRows.filter((row) => row.status === 'ready' && !(row.resolvedRate.amount > 0)).length;

    csvImportSummary.innerHTML = [
        { label: 'Rows', value: previewRows.length, tone: 'text-gray-900 dark:text-gray-100' },
        { label: 'Ready', value: readyCount, tone: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Duplicates', value: duplicateCount, tone: 'text-amber-600 dark:text-amber-300' },
        { label: 'Invalid', value: invalidCount, tone: 'text-red-600 dark:text-red-400' },
        { label: 'Selected', value: selectedCount, tone: 'text-blue-600 dark:text-blue-300' }
    ].map((item) => `
        <div class="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2">
            <div class="text-xs text-gray-500 dark:text-gray-400">${item.label}</div>
            <div class="text-lg font-semibold ${item.tone}">${item.value}</div>
        </div>
    `).join('');

    const filteredRows = pendingCsvImportFilter === 'all'
        ? previewRows
        : previewRows.filter((row) => row.status === pendingCsvImportFilter);
    const visibleRows = filteredRows.slice(0, 150);

    csvImportPreviewBody.innerHTML = visibleRows.map((row) => {
        const statusTone = row.status === 'ready'
            ? 'text-emerald-600 dark:text-emerald-400'
            : row.status === 'duplicate'
                ? 'text-amber-600 dark:text-amber-300'
                : 'text-red-600 dark:text-red-400';
        const durationText = row.durationMs > 0 ? msToHMS(row.durationMs) : '--';
        const rateText = row.resolvedRate.amount > 0
            ? `${row.resolvedRate.rateName ? `${row.resolvedRate.rateName} - ` : ''}$${row.resolvedRate.amount.toFixed(2)}/min`
            : '--';
        return `
            <tr class="border-b border-gray-100 dark:border-gray-800 align-top">
                <td class="py-2 pr-3">
                    <input type="checkbox" class="csv-row-select" data-row-number="${row.rowNumber}" ${row.status === 'ready' ? '' : 'disabled'} ${row.selected ? 'checked' : ''}>
                </td>
                <td class="py-2 pr-3 font-medium text-gray-500 dark:text-gray-400">#${row.rowNumber}</td>
                <td class="py-2 pr-3">${formatPreviewDate(row.callDate)}</td>
                <td class="py-2 pr-3">${formatPreviewTime(row.startTime)}</td>
                <td class="py-2 pr-3">${formatPreviewTime(row.endTime)}</td>
                <td class="py-2 pr-3">${durationText}</td>
                <td class="py-2 pr-3">${rateText}</td>
                <td class="py-2">
                    <div class="${statusTone} font-semibold capitalize">${row.status}</div>
                    <div class="text-xs text-gray-500 dark:text-gray-400">${row.reason || '--'}</div>
                </td>
            </tr>
        `;
    }).join('');

    if (!csvImportPreviewBody.innerHTML) {
        csvImportPreviewBody.innerHTML = `
            <tr>
                <td colspan="8" class="py-4 text-center text-gray-500 dark:text-gray-400">
                    No rows match the current filter.
                </td>
            </tr>
        `;
    }

    if (csvImportPreviewMeta) {
        const filterLabelMap = {
            all: 'all detected rows',
            ready: 'ready rows',
            duplicate: 'duplicate rows',
            invalid: 'invalid rows'
        };
        csvImportPreviewMeta.textContent = `Showing ${Math.min(visibleRows.length, filteredRows.length)} of ${filteredRows.length} ${filterLabelMap[pendingCsvImportFilter] || 'rows'}${filteredRows.length > visibleRows.length ? ' (first 150)' : ''}. ${selectedCount} ready row${selectedCount === 1 ? '' : 's'} selected.`;
    }

    if (csvImportMappingWarning) {
        csvImportMappingWarning.style.display = mappingIssues.length > 0 ? '' : 'none';
        csvImportMappingWarning.textContent = mappingIssues.join(' ');
    }

    if (csvImportWarning) {
        csvImportWarning.style.display = missingRateCount > 0 ? '' : 'none';
        csvImportWarning.textContent = missingRateCount > 0
            ? `${missingRateCount} ready call(s) currently have no rate and will import as $0.00 unless you assign one.`
            : '';
    }
    if (confirmCsvImportBtn) {
        confirmCsvImportBtn.disabled = selectedCount === 0 || mappingIssues.length > 0;
        confirmCsvImportBtn.textContent = selectedCount > 0 ? `Import ${selectedCount} Call${selectedCount === 1 ? '' : 's'}` : 'Nothing to Import';
    }
}

function populateCsvImportRateSelect() {
    if (!csvImportRateSelect) return;
    const selectedValue = csvImportRateSelect.value;
    csvImportRateSelect.innerHTML = '<option value="">Use imported rate when possible</option>' +
        rates.map((rate) => `<option value="${escapeHTML(rate.name)}">${escapeHTML(rate.name)} - $${Number(rate.amount).toFixed(2)}/min</option>`).join('');
    if (selectedValue && rates.some((rate) => rate.name === selectedValue)) {
        csvImportRateSelect.value = selectedValue;
    }
}

function openCsvImportPreviewModal(csvImportData) {
    pendingCsvImport = { csvData: csvImportData, columnMap: csvImportData.columnMap, selectedRows: new Set(), selectionMode: 'default' };
    pendingCsvImportFilter = 'all';
    populateCsvImportColumnMapping(csvImportData.headers, csvImportData.columnMap);
    populateCsvImportRateSelect();
    if (csvImportOverrideRateToggle) csvImportOverrideRateToggle.checked = false;
    updateCsvImportFilterButtons();
    renderCsvImportPreview();
    ModalManager.open(csvImportPreviewModal, { focusSelector: '#confirm-csv-import-btn' });
    const scrollEl = csvImportPreviewModal?.querySelector('.settings-modal-scroll');
    if (scrollEl) scrollEl.scrollTop = 0;
}

function closeCsvImportPreviewModal() {
    if (csvImportPreviewModal) ModalManager.close(csvImportPreviewModal);
    pendingCsvImport = null;
    pendingCsvImportFilter = 'all';
    if (csvImportPreviewBody) csvImportPreviewBody.innerHTML = '';
    if (csvImportSummary) csvImportSummary.innerHTML = '';
    if (csvImportPreviewMeta) {
        csvImportPreviewMeta.textContent = 'Showing all detected rows.';
    }
    if (csvImportMappingWarning) {
        csvImportMappingWarning.style.display = 'none';
        csvImportMappingWarning.textContent = '';
    }
    if (csvImportWarning) {
        csvImportWarning.style.display = 'none';
        csvImportWarning.textContent = '';
    }
}

function confirmCsvImport() {
    if (!pendingCsvImport?.previewRows) return;
    const previewRows = pendingCsvImport.previewRows;
    const readyRows = previewRows.filter((row) => row.status === 'ready' && row.selected && row.normalizedCall);
    const duplicateCount = previewRows.filter((row) => row.status === 'duplicate').length;
    const invalidCount = previewRows.filter((row) => row.status === 'invalid').length;
    const keptSameTimeCount = readyRows.filter((row) => row.sameTimeInFile).length;
    if (readyRows.length === 0) {
        showAlertModal('No Calls To Import', 'This CSV does not contain any new valid calls to add.');
        return;
    }
    calls = readCallsFromStorage();
    readyRows.forEach((row) => {
        calls.push(row.normalizedCall);
    });
    saveCalls();
    closeCsvImportPreviewModal();
    closeSettingsView();
    showAlertModal(
        'CSV Import Complete',
        `${readyRows.length} call${readyRows.length === 1 ? '' : 's'} imported. ${duplicateCount} duplicate row${duplicateCount === 1 ? '' : 's'} skipped. ${invalidCount} invalid row${invalidCount === 1 ? '' : 's'} not imported.${keptSameTimeCount > 0 ? ` ${keptSameTimeCount} row${keptSameTimeCount === 1 ? '' : 's'} had the same time as another row and ${keptSameTimeCount === 1 ? 'was' : 'were'} kept.` : ''}`,
        { severity: 'info', buttonText: 'Done' }
    );
    showToast(`${readyRows.length} call${readyRows.length === 1 ? '' : 's'} imported from CSV.`);
}

function exportCallLogCsv() {
    openExportOptionsModal('csv');
}

function importJsonBackup(importedData) {
    const importedCalls = Array.isArray(importedData?.calls) ? importedData.calls : [];
    const importedRates = Array.isArray(importedData?.rates) ? importedData.rates : [];
    const importedGoal = normalizeDailyGoal(importedData?.dailyGoal);
    const importedCycles = Array.isArray(importedData?.paymentCycles) ? importedData.paymentCycles : [];
    const existingCalls = readCallsFromStorage();
    const callMerge = mergeCallsWithExisting(existingCalls, importedCalls);
    const rateMerge = mergeRatesWithExisting(rates, importedRates);
    const cycleMerge = mergePaymentCyclesWithExisting(paymentCycles, importedCycles);
    // Backup format 2 extras. Older backups do not have them and import exactly as before.
    const sessionMerge = mergeSessionHistoryWithExisting(
        normalizeSessionHistoryEntries(sessionHistoryEntries),
        normalizeSessionHistoryEntries(importedData?.sessionHistory)
    );
    const settingsToRestore = pickSettingsToRestore(importedData?.settings, (key) => appStorage.getItem(key) !== null);
    const settingsRestoreCount = Object.keys(settingsToRestore).length;
    const hasImportedProgress = !!(importedData?.progress && typeof importedData.progress === 'object');
    const currentProgress = hasImportedProgress ? getCurrentBackupProgress() : null;
    const mergedProgress = hasImportedProgress ? mergeBackupProgress(currentProgress, importedData.progress) : null;
    const progressChanged = hasImportedProgress && hasBackupProgressChange(currentProgress, mergedProgress);
    const currentGoal = normalizeDailyGoal(dailyGoal);
    const shouldApplyImportedGoal = currentGoal.amount <= 0 && currentGoal.minutes <= 0
        && (importedGoal.amount > 0 || importedGoal.minutes > 0);

    if (callMerge.addedCount === 0 && rateMerge.addedCount === 0 && cycleMerge.addedCount === 0
        && sessionMerge.addedCount === 0 && settingsRestoreCount === 0 && !shouldApplyImportedGoal && !progressChanged) {
        showAlertModal('Nothing New To Import', 'This backup does not contain any new calls, rates, payment cycles, sessions, settings, or goal data to merge.');
        return;
    }

    const summaryParts = [
        `${callMerge.addedCount} new call${callMerge.addedCount === 1 ? '' : 's'}`,
        `${rateMerge.addedCount} new rate${rateMerge.addedCount === 1 ? '' : 's'}`,
        `${cycleMerge.addedCount} new payment cycle${cycleMerge.addedCount === 1 ? '' : 's'}`
    ];
    const skippedParts = [
        callMerge.skippedCount > 0 ? `${callMerge.skippedCount} duplicate call${callMerge.skippedCount === 1 ? '' : 's'} skipped` : '',
        rateMerge.skippedCount > 0 ? `${rateMerge.skippedCount} duplicate/invalid rate${rateMerge.skippedCount === 1 ? '' : 's'} skipped` : '',
        cycleMerge.skippedCount > 0 ? `${cycleMerge.skippedCount} duplicate cycle${cycleMerge.skippedCount === 1 ? '' : 's'} skipped` : ''
    ].filter(Boolean);
    if (sessionMerge.addedCount > 0) summaryParts.push(`${sessionMerge.addedCount} new session${sessionMerge.addedCount === 1 ? '' : 's'}`);
    if (shouldApplyImportedGoal) summaryParts.push('daily goal applied');
    if (progressChanged) summaryParts.push('your RPG level and achievements restored');
    if (settingsRestoreCount > 0) summaryParts.push('your saved settings restored (the app reloads to apply them)');

    showConfirmation(
        'Merge Backup Data',
        `This backup will be merged into your current local data. Existing calls and settings stay in place. New items detected: ${summaryParts.join(', ')}.${skippedParts.length ? ` ${skippedParts.join(', ')}.` : ''}`,
        'Merge',
        () => {
            calls = callMerge.merged;
            rates = rateMerge.merged;
            if (shouldApplyImportedGoal) {
                dailyGoal = importedGoal;
            }
            paymentCyclesEnabled = paymentCyclesEnabled || !!importedData?.paymentCyclesEnabled;
            paymentCycles = cycleMerge.merged;
            saveRates();
            saveCalls();
            saveDailyGoal();
            savePaymentCycles();
            if (sessionMerge.addedCount > 0) {
                sessionHistoryEntries = sessionMerge.merged;
                saveSessionHistoryState();
            }
            if (progressChanged) {
                saveRpgProgressState({ ...getRpgProgressState(), ...mergedProgress.rpg });
                saveAchievementState(mergedProgress.achievements);
                saveSessionRpgStatsState(mergedProgress.sessionStats);
            }
            syncDailyGoalInputs();
            populateRateSelects();
            if (progressChanged) {
                if (isRpgEnabled()) updateRpgProgress();
                evaluateAchievements({ notify: false });
            }
            const sessionNote = sessionMerge.addedCount > 0 ? `, ${sessionMerge.addedCount} sessions` : '';
            showToast(`Backup merged: ${callMerge.addedCount} calls, ${rateMerge.addedCount} rates, ${cycleMerge.addedCount} cycles${sessionNote} added.`);
            closeSettingsView();
            if (settingsRestoreCount > 0) {
                Object.entries(settingsToRestore).forEach(([key, value]) => {
                    appStorage.setItem(key, value && typeof value === 'object' ? JSON.stringify(value) : String(value));
                });
                flushPendingStorageWrites();
                setTimeout(() => window.location.reload(), 1600);
            }
        },
        {
            icon: 'fa-upload',
            iconColor: 'text-blue-500',
            tone: 'primary',
            loadingText: 'Merging backup...',
            successText: 'Backup merged successfully.'
        }
    );
}

// v1.0.5 Active live call state (for crash/close recovery)
const ACTIVE_CALL_KEY = 'activeLiveCallState';
const ACTIVE_CALL_CLOSE_INTENT_KEY = 'activeLiveCallClosedExplicitly';

function buildCurrentActiveCallSession(now = Date.now()) {
  if (!liveCallStart) return null;
  return normalizeActiveCallSession({
    start: liveCallStart,
    rate: currentCallRate,
    rateName: currentCallRateName || rateSelect?.value || null,
    lastPing: now
  });
}

function setLiveCallRuntimeState(session) {
  const normalized = normalizeActiveCallSession(session);
  if (!normalized) return null;
  liveCallStart = normalized.start;
  currentCallRate = normalized.rate > 0 ? normalized.rate : null;
  currentCallRateName = normalized.rateName;
  return normalized;
}

function clearLiveCallRuntimeState() {
  if (liveCallTimerId) {
    clearInterval(liveCallTimerId);
    liveCallTimerId = null;
  }
  liveCallStart = null;
  currentCallRate = null;
  currentCallRateName = null;
}

function saveActiveCallState(force = false) {
  const now = Date.now();
  if (!force && now - lastActiveCallPersistAt < 5000) return;
  const state = buildCurrentActiveCallSession(now);
  if (!state) return;
  queueStorageWrite(ACTIVE_CALL_KEY, JSON.stringify(state));
  lastActiveCallPersistAt = now;
}

function readActiveCallState() {
  try {
    return normalizeActiveCallSession(JSON.parse(appStorage.getItem(ACTIVE_CALL_KEY)));
  } catch {
    return null;
  }
}

function clearActiveCallState() {
  pendingStorageWrites.delete(ACTIVE_CALL_KEY);
  appStorage.removeItem(ACTIVE_CALL_KEY);
}

function markActiveCallClosedExplicitly() {
  if (!liveCallStart) return;
  queueStorageWrite(ACTIVE_CALL_CLOSE_INTENT_KEY, String(Date.now()));
}

function readActiveCallClosedExplicitly() {
  const raw = Number(appStorage.getItem(ACTIVE_CALL_CLOSE_INTENT_KEY));
  if (!Number.isFinite(raw) || raw <= 0) return false;
  return true;
}

function clearActiveCallClosedExplicitly() {
  pendingStorageWrites.delete(ACTIVE_CALL_CLOSE_INTENT_KEY);
  appStorage.removeItem(ACTIVE_CALL_CLOSE_INTENT_KEY);
}

function setLiveCallInfoVisibility(shouldShow) {
  if (!liveCallInfo) return;
  if (callControlsCard) {
    const cardRect = callControlsCard.getBoundingClientRect();
    const isFullyAboveViewport = cardRect.bottom <= 0;
    if (isFullyAboveViewport) {
      liveCallInfo.dataset.pendingVisibility = shouldShow ? 'show' : 'hide';
      return;
    }
  }

  if (liveCallInfo.dataset.pendingVisibility) {
    delete liveCallInfo.dataset.pendingVisibility;
  }

  const shouldCompensate = !!callControlsCard && callControlsCard.getBoundingClientRect().top < 0;
  let trackedCardHeight = shouldCompensate ? callControlsCard.getBoundingClientRect().height : 0;
  liveCallInfo.style.display = shouldShow ? 'block' : 'none';
  if (!shouldCompensate) return;

  const adjustViewport = () => {
    const currentCardHeight = callControlsCard.getBoundingClientRect().height;
    const delta = currentCardHeight - trackedCardHeight;
    trackedCardHeight = currentCardHeight;
    if (Math.abs(delta) < 0.5) return;
    const currentScroll = window.scrollY || window.pageYOffset || 0;
    window.scrollTo({ top: Math.max(0, currentScroll + delta), behavior: 'auto' });
  };

  adjustViewport();
  requestAnimationFrame(adjustViewport);
}

function flushPendingLiveCallInfoVisibilityIfVisible() {
  if (!liveCallInfo || !callControlsCard) return;
  const pending = liveCallInfo.dataset.pendingVisibility;
  if (!pending) return;
  const cardRect = callControlsCard.getBoundingClientRect();
  const isFullyAboveViewport = cardRect.bottom <= 0;
  if (isFullyAboveViewport) return;
  liveCallInfo.style.display = pending === 'show' ? 'block' : 'none';
  delete liveCallInfo.dataset.pendingVisibility;
}

function runWithViewportLock(actionFn, rafPasses = 6) {
  if (typeof actionFn !== 'function') return;
  const lockedX = window.scrollX || window.pageXOffset || 0;
  const lockedY = window.scrollY || window.pageYOffset || 0;
  actionFn();

  let remainingPasses = Math.max(1, Number(rafPasses) || 1);
  const restore = () => {
    window.scrollTo({ left: lockedX, top: lockedY, behavior: 'auto' });
    remainingPasses -= 1;
    if (remainingPasses > 0) {
      requestAnimationFrame(restore);
    }
  };
  restore();
}

function resetLiveCallUiToIdle() {
  setLiveCallInfoVisibility(false);
  startCallBtn.style.display = 'block';
  endCallBtn.style.display = 'none';
  liveCallInfo.classList.remove('active-call-pulse');
  liveCallTimerDisplay.textContent = '00:00:00';
  liveCallEarningsDisplay.textContent = '$0.00';
  if (liveCallNotesInput) liveCallNotesInput.value = '';
  recoveredActiveCallState = null;
  hideActiveCallRecoveryBanner();
  lastActiveCallReminderAt = 0;
  if (focusWorkstripReminder) focusWorkstripReminder.style.display = 'none';
  updateFloatingCallControls(featureFlags);
  scheduleDesktopOverlayRefresh();
  animateFloatingPrimaryTransition();
  queueWorkstripSync();
}

function showActiveCallRecoveryBanner(message) {
  if (!activeCallRecoveryBanner) return;
  if (activeCallRecoveryMessage && message) {
    activeCallRecoveryMessage.textContent = message;
  }
  activeCallRecoveryBanner.style.display = '';
}

function hideActiveCallRecoveryBanner() {
  if (!activeCallRecoveryBanner) return;
  activeCallRecoveryBanner.style.display = 'none';
}

function getRecoveredCallRate(state) {
  const directRate = Number(state?.rate);
  if (Number.isFinite(directRate) && directRate > 0) return directRate;
  const rateName = String(state?.rateName || '').trim();
  if (!rateName) return 0;
  return Number(rates.find((rate) => rate.name === rateName)?.amount) || 0;
}

function getActiveCallComputedState(now = Date.now()) {
  const session = buildCurrentActiveCallSession(now);
  if (!session) return null;
  const elapsedMs = Math.max(0, now - session.start);
  const earnings = calculateEarnings(elapsedMs, session.rate);
  return {
    ...session,
    elapsedMs,
    elapsedLabel: formatTime(elapsedMs),
    earnings,
    earningsLabel: formatEarnings(earnings),
    isActive: true
  };
}

function finalizeActiveCallSession(session, endTime = Date.now()) {
  const normalized = normalizeActiveCallSession(session);
  if (!normalized) return null;
  const elapsed = Math.max(0, endTime - normalized.start);
  const earned = calculateEarnings(elapsed, normalized.rate);
  return normalizeCall({
    id: generateUUID(),
    startTime: new Date(normalized.start).toISOString(),
    endTime: new Date(endTime).toISOString(),
    duration: elapsed,
    rate: normalized.rate,
    rpgEligible: isRpgEnabled(),
    rateName: normalized.rateName,
    earnings: Number(earned.toFixed(2))
  });
}

const LiveCallSession = {
  isActive() {
    return Boolean(buildCurrentActiveCallSession());
  },
  getState(now = Date.now()) {
    return getActiveCallComputedState(now);
  },
  start(rateName, rateAmount) {
    const normalizedRateName = String(rateName || '').trim();
    const normalizedRateAmount = Number(rateAmount) || 0;

    if (!normalizedRateName || normalizedRateAmount <= 0) {
      return { ok: false, reason: 'invalid_rate' };
    }

    clearLiveCallRuntimeState();

    if (rateSelect && rateSelect.value !== normalizedRateName) {
      rateSelect.value = normalizedRateName;
    }

    saveLastSelectedRate();
    const session = setLiveCallRuntimeState({
      start: Date.now(),
      rateName: normalizedRateName,
      rate: normalizedRateAmount,
      lastPing: Date.now()
    });

    return session
      ? { ok: true, session }
      : { ok: false, reason: 'session_init_failed' };
  },
  stop(endTime = Date.now()) {
    const session = buildCurrentActiveCallSession(endTime);
    if (!session) return { ok: false, reason: 'no_active_call' };
    const callData = finalizeActiveCallSession(session, endTime);
    if (!callData) return { ok: false, reason: 'finalize_failed' };
    return {
      ok: true,
      session,
      callData,
      endTime,
      elapsedMs: Math.max(0, endTime - session.start),
      earnings: Number(callData.earnings) || 0
    };
  },
  restore(state) {
    const recoveredSession = normalizeActiveCallSession(state);
    if (!recoveredSession) return { ok: false, reason: 'invalid_state' };
    const rate = getRecoveredCallRate(recoveredSession);
    if (rate <= 0) return { ok: false, reason: 'invalid_rate' };
    const session = setLiveCallRuntimeState({ ...recoveredSession, rate });
    if (!session) return { ok: false, reason: 'session_init_failed' };
    return { ok: true, session };
  },
  clear() {
    clearLiveCallRuntimeState();
  }
};

function restoreLiveCallUi() {
  if (!liveCallStart) return;
  setLiveCallInfoVisibility(true);
  startCallBtn.style.display = 'none';
  endCallBtn.style.display = 'block';
  liveCallInfo.classList.add('active-call-pulse');

  const initialElapsed = Math.max(0, Date.now() - liveCallStart);
  liveCallTimerDisplay.textContent = formatTime(initialElapsed);
  liveCallEarningsDisplay.textContent = formatEarnings(calculateEarnings(initialElapsed, currentCallRate));

  if (liveCallTimerId) clearInterval(liveCallTimerId);
  liveCallTimerId = setInterval(() => {
    const elapsedNow = Date.now() - liveCallStart;
    liveCallTimerDisplay.textContent = formatTime(elapsedNow);
    const earned = calculateEarnings(elapsedNow, currentCallRate);
    liveCallEarningsDisplay.textContent = formatEarnings(earned);
    updateFloatingActiveCard(featureFlags, true);
    saveActiveCallState();
    scheduleDesktopOverlayRefresh();
    // The session panel already refreshes from its own 1s timer while a session is
    // active; render here only as a fallback so it is never drawn twice per second.
    if (sessionTrackerState?.active && !sessionTrackerTimerId) {
      renderSessionTracker();
    }
    queueWorkstripSync();
    syncFocusModeOverlay();
    refreshLiveGoalProgress();
  }, 1000);

  saveActiveCallState(true);
  clearActiveCallClosedExplicitly();
  updateFloatingCallControls(featureFlags);
  scheduleDesktopOverlayRefresh();
  animateFloatingPrimaryTransition();
  queueWorkstripSync();
  void syncAndroidWidgetActiveSession();
}

// Changing the rate while a call is running re-prices the whole call at the new rate, and the
// name and the amount always change together.
function changeLiveCallRate(rateName) {
  if (!liveCallStart) return false;
  const nextRate = rates.find((rate) => rate.name === rateName);
  const amount = Number(nextRate?.amount) || 0;
  if (!nextRate || amount <= 0) return false;
  if (currentCallRateName === nextRate.name && currentCallRate === amount) return false;
  currentCallRate = amount;
  currentCallRateName = nextRate.name;
  const elapsedMs = Math.max(0, Date.now() - liveCallStart);
  liveCallEarningsDisplay.textContent = formatEarnings(calculateEarnings(elapsedMs, amount));
  saveActiveCallState(true);
  updateFloatingActiveCard(featureFlags, true);
  scheduleDesktopOverlayRefresh();
  queueWorkstripSync();
  void syncAndroidWidgetActiveSession();
  showToast(`Live call now uses ${nextRate.name} ($${amount.toFixed(2)}/min).`);
  return true;
}

function beginLiveCallWithRate(rateName, rateAmount) {
  hidePostCallReview(true);
  markUserActivity();
  runSessionAutomationTick();
  const result = LiveCallSession.start(rateName, rateAmount);
  if (!result.ok) {
    showAlertModal('Select Rate', 'Please select a valid rate before starting a call.');
    return;
  }
  recoveredActiveCallState = null;
  clearActiveCallClosedExplicitly();
  hideActiveCallRecoveryBanner();
  if (liveCallNotesInput) liveCallNotesInput.value = '';
  restoreLiveCallUi();
  handleSessionAutomationOnCallStart();
  if (sessionTrackerState?.active) {
    renderSessionTracker();
  }
  markOnboardingStepComplete('call');
  trackEvent('call-started');
  queueWorkstripSync();
}

function summarizeRecoveredActiveCall(state = recoveredActiveCallState) {
  const recoveredSession = normalizeActiveCallSession(state);
  if (!recoveredSession) return;
  const endTime = Date.now();
  const elapsedMs = Math.max(0, endTime - recoveredSession.start);
  const rateName = recoveredSession.rateName || rateSelect.value || null;
  const ratePerMin = getRecoveredCallRate(recoveredSession);
  const earned = calculateEarnings(elapsedMs, ratePerMin);

  const callData = normalizeCall({
    id: generateUUID(),
    startTime: new Date(recoveredSession.start).toISOString(),
    endTime: new Date(endTime).toISOString(),
    duration: elapsedMs,
    rate: ratePerMin,
    rpgEligible: isRpgEnabled(),
    rateName,
    earnings: Number(earned.toFixed(2))
  });

  calls = readCallsFromStorage();
  calls.push(callData);
  hidePostCallReview(true);
  saveCalls();
  markSessionActivityAt(endTime);
  showPostCallReview(callData, elapsedMs, earned);

  clearLiveCallRuntimeState();
  clearActiveCallState();
  clearActiveCallClosedExplicitly();
  resetLiveCallUiToIdle();
  void syncAndroidWidgetActiveSession();
  showToast('Recovered live call summarized and saved.');
}

function discardRecoveredActiveCall() {
  clearLiveCallRuntimeState();
  clearActiveCallState();
  clearActiveCallClosedExplicitly();
  hidePostCallReview(true);
  resetLiveCallUiToIdle();
  void syncAndroidWidgetActiveSession();
  showToast('Recovered live call discarded.');
}

function autoRestoreRecoveredActiveCall(state) {
  const recoveredSession = normalizeActiveCallSession(state);
  const restoreResult = LiveCallSession.restore(state);
  if (!recoveredSession || !restoreResult.ok) return false;

  if (recoveredSession.rateName && rates.some((entry) => entry.name === recoveredSession.rateName)) {
    rateSelect.value = recoveredSession.rateName;
    saveLastSelectedRate();
  }

  recoveredActiveCallState = {
    ...recoveredSession,
    rate: restoreResult.session.rate
  };
  restoreLiveCallUi();

  const elapsedHours = Math.floor(Math.max(0, Date.now() - recoveredSession.start) / 3600000);
  const message = elapsedHours >= 2
    ? 'Your live call resumed automatically. It has been active for a while, so review it before ending if needed.'
    : 'Your live call resumed automatically based on the saved start time.';
  showActiveCallRecoveryBanner(message);
  clearActiveCallClosedExplicitly();
  scheduleDesktopOverlayRefresh();
  showToast('Active call restored.');
  return true;
}

function readCallsFromStorage() {
    try {
        const raw = JSON.parse(appStorage.getItem('calls')) || [];
        if (!Array.isArray(raw)) return [];
        return raw.map(normalizeCall);
    } catch {
        return [];
    }
}

function migrateLegacyRpgCallEligibility() {
    try {
        if (appStorage.getItem(RPG_CALL_ELIGIBILITY_MIGRATION_KEY) === '1') return;
        const storedCalls = readCallsFromStorage();
        let changed = false;
        const migrated = storedCalls.map((call) => {
            if (typeof call.rpgEligible === 'boolean') return call;
            changed = true;
            return { ...call, rpgEligible: true };
        });
        if (changed) {
            calls = migrated.map(normalizeCall);
            queueStorageWrite('calls', JSON.stringify(calls));
            markCallsDatasetDirty();
        }
        appStorage.setItem(RPG_CALL_ELIGIBILITY_MIGRATION_KEY, '1');
    } catch (e) {
        console.warn('Could not migrate RPG call eligibility', e);
    }
}

    function syncDailyGoalInputs() {
        const selectedRateAmount = getSelectedRateAmount();
        const derivedMinutes = dailyGoal.amount > 0 && selectedRateAmount > 0
            ? Math.ceil(dailyGoal.amount / selectedRateAmount)
            : dailyGoal.minutes;
        goalAmountInput.value = dailyGoal.amount > 0 ? dailyGoal.amount : '';
        goalMinutesInput.value = derivedMinutes > 0 ? derivedMinutes : '';
    }

    function markCallsDatasetDirty() {
        callsDatasetVersion += 1;
        filteredCallsCache.key = '';
        filteredCallsCache.rows = [];
    }

    function queueStorageWrite(key, value) {
        pendingStorageWrites.set(key, value);
        if (storageWriteTimer) return;
        storageWriteTimer = setTimeout(() => {
            flushPendingStorageWrites();
        }, 180);
    }

    function flushPendingStorageWrites() {
        if (storageWriteTimer) {
            clearTimeout(storageWriteTimer);
            storageWriteTimer = null;
        }
        if (!pendingStorageWrites.size) {
            setStoragePersistenceWarningVisible(false);
            return true;
        }

        Array.from(pendingStorageWrites.entries()).forEach(([key, value]) => {
            try {
                appStorage.setItem(key, value);
                if (pendingStorageWrites.get(key) === value) {
                    pendingStorageWrites.delete(key);
                }
            } catch (err) {
                console.warn(`Could not persist key ${key}`, err);
                trackErrorOnce('storage-write-failed');
            }
        });

        const hasUnwrittenChanges = pendingStorageWrites.size > 0;
        setStoragePersistenceWarningVisible(hasUnwrittenChanges);
        return !hasUnwrittenChanges;
    }

    function discardPendingStorageWrites() {
        if (storageWriteTimer) {
            clearTimeout(storageWriteTimer);
            storageWriteTimer = null;
        }
        pendingStorageWrites.clear();
        setStoragePersistenceWarningVisible(false);
    }

    function getFilterCacheKey() {
        const anchorKey = formatDateForInput(getCallLogAnchorDate());
        return `${callsDatasetVersion}|${callLogFilter}|${anchorKey}|q:${callLogSearchQuery}|r:${callLogRateFilter}`;
    }

    function getFilteredCallsCached() {
        const cacheKey = getFilterCacheKey();
        if (filteredCallsCache.key === cacheKey) return filteredCallsCache.rows;

        let startMs = null;
        let endMs = null;
        if (['today', 'week', 'month', 'date'].includes(callLogFilter)) {
            const range = getCallLogRangeForFilter(callLogFilter, getCallLogAnchorDate());
            startMs = range.start.getTime();
            endMs = range.end.getTime();
        }

        let rows = (startMs === null)
            ? calls.slice()
            : calls.filter((call) => {
                const t = getCallStartMs(call);
                return t >= startMs && t < endMs;
            });

        if (callLogRateFilter) {
            rows = rows.filter((call) => String(call?.rateName || '') === callLogRateFilter);
        }

        if (callLogSearchQuery) {
            const q = callLogSearchQuery.toLowerCase();
            rows = rows.filter((call) => {
                const notes = String(call?.notes || '').toLowerCase();
                const rateName = String(call?.rateName || '').toLowerCase();
                const start = new Date(call?.startTime || '').toLocaleString(DISPLAY_LOCALE).toLowerCase();
                const end = new Date(call?.endTime || '').toLocaleString(DISPLAY_LOCALE).toLowerCase();
                const earned = formatEarnings(Number(call?.earned) || 0).toLowerCase();
                return notes.includes(q)
                    || rateName.includes(q)
                    || start.includes(q)
                    || end.includes(q)
                    || earned.includes(q);
            });
        }

        filteredCallsCache = { key: cacheKey, rows };
        return rows;
    }

    function getCallNoteCellHtml(rawNote) {
        const normalized = String(rawNote || '').trim();
        if (!normalized) return '<span class="text-gray-400">-</span>';
        const safe = escapeHTML(normalized);
        return `<span class="call-note-text" title="${safe}">${safe}</span>`;
    }

    function populateCallLogRateFilterOptions() {
        if (!callLogRateFilterSelect) return;
        const previousValue = String(callLogRateFilterSelect.value || callLogRateFilter || '');
        const uniqueRates = Array.from(new Set((Array.isArray(rates) ? rates : []).map((rate) => String(rate?.name || '').trim()).filter(Boolean)));
        callLogRateFilterSelect.innerHTML = '<option value="">All rates</option>' + uniqueRates.map((name) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join('');

        if (previousValue && uniqueRates.includes(previousValue)) {
            callLogRateFilterSelect.value = previousValue;
            callLogRateFilter = previousValue;
        } else {
            callLogRateFilterSelect.value = '';
            callLogRateFilter = '';
        }
    }

    function updateCallLogResultsSummary(totalCount) {
        if (!callLogResultsSummary) return;
        const count = Math.max(0, Number(totalCount) || 0);
        const filterLabel = getCurrentCallLogViewLabel();
        const extras = [];
        if (callLogRateFilter) extras.push(`rate: ${callLogRateFilter}`);
        if (callLogSearchQuery) extras.push(`search: "${callLogSearchQuery}"`);
        const suffix = extras.length > 0 ? ` | ${extras.join(' | ')}` : '';
        callLogResultsSummary.textContent = `Showing ${count} call${count === 1 ? '' : 's'} | ${filterLabel}${suffix}`;
    }

    function setCallLogSearchQuery(nextValue) {
        callLogSearchQuery = String(nextValue || '').trim();
        displayCalls();
    }

    function setCallLogRateFilter(nextValue) {
        callLogRateFilter = String(nextValue || '').trim();
        displayCalls();
    }

    function resetCallLogView() {
        callLogFilter = 'today';
        callLogAnchorDate = normalizeDateOnly(new Date());
        callLogSort = { key: 'startTime', direction: 'desc' };
        callLogSearchQuery = '';
        callLogRateFilter = '';
        if (callLogSearchInput) callLogSearchInput.value = '';
        if (callLogRateFilterSelect) callLogRateFilterSelect.value = '';
        syncCallLogDatePickerValue(callLogAnchorDate);
        updateCallLogSortUi();
        updateCallLogFilterButtons();
        displayCalls();
    }

    function closeCallLogActionsMenu(force = false) {
        if (!openCallLogActionsMenu) return;
        openCallLogActionsMenu.classList.remove('is-open');
        openCallLogActionsMenu.setAttribute('aria-hidden', 'true');
        const ownerWrap = openCallLogActionsMenu.closest('.call-log-actions-wrap');
        const ownerBtn = ownerWrap?.querySelector('.call-log-actions-menu-btn');
        if (ownerBtn) ownerBtn.setAttribute('aria-expanded', 'false');
        if (force || !ownerWrap) {
            openCallLogActionsMenu = null;
            return;
        }
        openCallLogActionsMenu = null;
    }

    function toggleCallLogActionsMenu(menuBtn) {
        const wrap = menuBtn?.closest('.call-log-actions-wrap');
        const menuEl = wrap?.querySelector('.call-log-actions-menu');
        if (!menuEl) return;

        const willOpen = !menuEl.classList.contains('is-open');
        if (openCallLogActionsMenu && openCallLogActionsMenu !== menuEl) {
            closeCallLogActionsMenu(true);
        }

        if (!willOpen) {
            menuEl.classList.remove('is-open');
            menuEl.setAttribute('aria-hidden', 'true');
            menuBtn.setAttribute('aria-expanded', 'false');
            openCallLogActionsMenu = null;
            return;
        }

        menuEl.classList.add('is-open');
        menuEl.setAttribute('aria-hidden', 'false');
        menuBtn.setAttribute('aria-expanded', 'true');
        openCallLogActionsMenu = menuEl;
    }

    function buildCallRow(call, userTz, rateNameSet) {
        const startDate = new Date(call.startTime);
        const endDate = new Date(call.endTime);
        const startDisplay = startDate.toLocaleString(DISPLAY_LOCALE, { timeZone: userTz });
        const endDisplay = endDate.toLocaleString(DISPLAY_LOCALE, { timeZone: userTz });
        const durationStr = formatTime(call.duration);
        const earningsStr = formatEarnings(getCallEarnings(call));
        const noteCellHtml = getCallNoteCellHtml(call.notes);

        let safeRateName = escapeHTML(call.rateName || '');
        if (!safeRateName) {
            safeRateName = '<span class="text-gray-400 italic">Rate removed</span>';
        } else if (!rateNameSet.has(call.rateName)) {
            safeRateName = `<span title="Original rate: ${escapeHTML(call.rateName)}" class="text-yellow-600 dark:text-yellow-400 line-through">${escapeHTML(call.rateName)}</span>`;
        }

        const safeId = escapeHTML(call.id || '');
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${escapeHTML(startDisplay)}</td>
            <td>${escapeHTML(endDisplay)}</td>
            <td>${durationStr}</td>
            <td>${safeRateName}</td>
            <td class="notes-column">${noteCellHtml}</td>
            <td>${earningsStr}</td>
            <td>
                <div class="call-log-actions-wrap">
                    <button type="button" class="edit-call-btn" data-call-id="${safeId}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button type="button" class="call-log-actions-menu-btn" aria-label="More call actions" aria-haspopup="menu" aria-expanded="false">
                        <i class="fas fa-ellipsis-h"></i>
                    </button>
                    <div class="call-log-actions-menu" role="menu" aria-hidden="true">
                        <button type="button" class="delete-call-btn text-red-500 hover:text-red-700" data-call-id="${safeId}" role="menuitem">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </td>
        `;
        return row;
    }

    function buildCallMobileCard(call, userTz, rateNameSet) {
        const startDate = new Date(call.startTime);
        const endDate = new Date(call.endTime);
        const callDate = startDate.toLocaleDateString(DISPLAY_LOCALE, { timeZone: userTz, year: 'numeric', month: 'short', day: 'numeric' });
        const startTime = startDate.toLocaleTimeString(DISPLAY_LOCALE, { timeZone: userTz, hour: '2-digit', minute: '2-digit' });
        const endTime = endDate.toLocaleTimeString(DISPLAY_LOCALE, { timeZone: userTz, hour: '2-digit', minute: '2-digit' });
        const durationStr = formatTime(call.duration);
        const earningsStr = formatEarnings(call.earned);
        const noteText = String(call.notes || '').trim();
        const safeNotes = escapeHTML(noteText);

        let safeRateName = escapeHTML(call.rateName || '');
        if (!safeRateName) {
            safeRateName = '<span class="text-gray-400 italic">Rate removed</span>';
        } else if (!rateNameSet.has(call.rateName)) {
            safeRateName = `<span title="Original rate: ${escapeHTML(call.rateName)}" class="text-yellow-600 dark:text-yellow-400 line-through">${escapeHTML(call.rateName)}</span>`;
        }

        const safeId = escapeHTML(call.id || '');
        const card = document.createElement('article');
        card.className = 'call-log-mobile-card';
        card.innerHTML = `
            <div class="call-log-mobile-top">
                <div>
                    <div class="call-log-mobile-date">${escapeHTML(callDate)}</div>
                    <div class="call-log-mobile-time">${escapeHTML(startTime)} - ${escapeHTML(endTime)}</div>
                </div>
                <div class="call-log-mobile-earnings-block">
                    <div class="call-log-mobile-earnings">${earningsStr}</div>
                    <div class="call-log-mobile-actions">
                        <button type="button" class="edit-call-btn" data-call-id="${safeId}" aria-label="Edit call">
                            <i class="fas fa-edit"></i>
                        </button>
                        <div class="call-log-actions-wrap call-log-actions-wrap-mobile">
                            <button type="button" class="call-log-actions-menu-btn" aria-label="More call actions" aria-haspopup="menu" aria-expanded="false">
                                <i class="fas fa-ellipsis-h"></i>
                            </button>
                            <div class="call-log-actions-menu call-log-actions-menu-mobile" role="menu" aria-hidden="true">
                                <button type="button" class="delete-call-btn text-red-500 hover:text-red-700" data-call-id="${safeId}" role="menuitem">
                                    <i class="fas fa-trash"></i> Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="call-log-mobile-meta">
                <span class="call-log-mobile-chip"><strong>Duration:</strong> ${durationStr}</span>
                <span class="call-log-mobile-chip"><strong>Rate:</strong> ${safeRateName}</span>
                ${safeNotes ? `<span class="call-log-mobile-chip" title="${safeNotes}"><strong>Notes:</strong> <span class="call-note-text">${safeNotes}</span></span>` : ''}
            </div>
        `;
        return card;
    }
    
    // Storage functions
    function saveRates() {
        queueStorageWrite('rates', JSON.stringify(rates));
        displayRates();
        populateRateSelects();
        updateStatistics();
        void syncAndroidWidgetDefaultRate();
        if (rates.length > 0) markOnboardingStepComplete('rate');
        updateOnboardingCues();
    }

function saveCalls() {
  calls = calls.map(normalizeCall);
  markCallsDatasetDirty();
  queueStorageWrite('calls', JSON.stringify(calls));
  displayCalls();
  updateStatistics();
  renderSessionTracker();
  evaluateAchievements({ notify: true });
  if (calls.length > 0) markOnboardingStepComplete('call');
  updateOnboardingCues();
  queueWorkstripSync();
}

    function saveDailyGoal() {
  dailyGoal = normalizeDailyGoal(dailyGoal);
  queueStorageWrite('dailyGoal', JSON.stringify(dailyGoal));
  updateStatistics();
}

    function savePaymentCycles() {
        appStorage.setItem('paymentCyclesEnabled', JSON.stringify(paymentCyclesEnabled));
        try {
            const prevRaw = appStorage.getItem('paymentCycles');
            if (prevRaw !== null) {
                // keep a backup before overwriting
                appStorage.setItem('paymentCycles_backup', prevRaw);
            }
            let prevParsed = null;
            try { prevParsed = prevRaw ? JSON.parse(prevRaw) : null; } catch {}
            // If we're about to save an empty array but a non-empty array exists in storage,
            // avoid overwriting it unintentionally. This preserves existing user data.
            if (Array.isArray(prevParsed) && prevParsed.length > 0 && (!Array.isArray(paymentCycles) || paymentCycles.length === 0)) {
                console.info('Preserving existing stored paymentCycles (not overwriting with empty).');
            } else {
                appStorage.setItem('paymentCycles', JSON.stringify(paymentCycles));
            }
        } catch (e) {
            console.warn('Failed to safely save paymentCycles, attempting direct write.', e);
            try { appStorage.setItem('paymentCycles', JSON.stringify(paymentCycles)); } catch (e2) { console.error(e2); }
        }
        renderPaymentCycles();
        updateStatistics();
    }

    function saveLastSelectedRate() {
        lastSelectedRate = rateSelect.value;
        queueStorageWrite('lastSelectedRate', lastSelectedRate);
        syncDailyGoalInputs();
        queueWorkstripSync();
        updateStatistics();
        void syncAndroidWidgetDefaultRate();
    }

    function updateStorageInfo() {
        settingsManager?.updateStorageInfo();
    }

    const scheduleStorageInfoRefresh = createRafScheduler(() => updateStorageInfo());

    function applyDeltaTone(element, deltaValue) {
        if (!element) return;
        element.classList.remove('stat-delta-positive', 'stat-delta-negative', 'stat-delta-neutral');
        if (!Number.isFinite(deltaValue) || Math.abs(deltaValue) < 0.0001) {
            element.classList.add('stat-delta-neutral');
            return;
        }
        element.classList.add(deltaValue > 0 ? 'stat-delta-positive' : 'stat-delta-negative');
    }

    function applyRpgBreakdownVisibility() {
        if (!rpgXpBreakdownWrap || !rpgBreakdownToggleBtn) return;
        rpgXpBreakdownWrap.style.display = rpgXpBreakdownExpanded ? '' : 'none';
        rpgBreakdownToggleBtn.innerHTML = rpgXpBreakdownExpanded
            ? '<i class="fas fa-chevron-up mr-1"></i> Hide XP breakdown'
            : '<i class="fas fa-chevron-down mr-1"></i> Show XP breakdown';
        rpgBreakdownToggleBtn.setAttribute('aria-expanded', rpgXpBreakdownExpanded ? 'true' : 'false');
    }

    // True when every payment cycle belongs to a rate. The general cycle cards would then only show
    // zeros, so they stay hidden and the rate cards are the whole picture.
    function hasOnlyRateCycles() {
        if (!paymentCyclesEnabled) return false;
        const list = Array.isArray(paymentCycles) ? paymentCycles : [];
        return list.length > 0 && list.every((cycle) => !!getPaymentCycleScope(cycle));
    }

    // Small "Pay Day" line for a closed cycle. Payment can come after the cycle ends (paid in arrears),
    // so this shows the cycle's own pay date and the amount that date pays.
    function formatCyclePayDayLine(cycle, amount, nowMs = Date.now()) {
        const payMs = Number(Date.parse(cycle?.payDate || ''));
        if (!Number.isFinite(payMs)) return '';
        const paid = getDayStartMs(new Date(payMs)) < getDayStartMs(new Date(nowMs));
        return `${paid ? 'Paid on' : 'Pay Day'}: ${formatDate(cycle.payDate)} · ${formatEarnings(amount)}`;
    }

    function getRateOptionNames() {
        const names = (Array.isArray(rates) ? rates : []).map((rate) => String(rate?.name || '').trim()).filter(Boolean);
        getPaymentCycleScopeNames(paymentCycles).forEach((name) => {
            if (!names.some((existing) => samePaymentCycleScope(existing, name))) names.push(name);
        });
        return names;
    }

    function fillCycleRateSelect(select, selected = '') {
        if (!select) return;
        const options = ['<option value="">All other rates</option>']
            .concat(getRateOptionNames().map((name) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`));
        select.innerHTML = options.join('');
        const match = getRateOptionNames().find((name) => samePaymentCycleScope(name, selected));
        select.value = match || '';
    }

    // Cycles that belong to one rate are shown as their own cards, so each rate's pay schedule stays separate.
    function renderRateCycleCards(nowMs = Date.now()) {
        const wrap = document.getElementById('rate-cycle-cards');
        if (!wrap) return;
        const scopes = paymentCyclesEnabled ? getPaymentCycleScopeNames(paymentCycles) : [];
        // When only rate cycles exist there is no general cycle to show.
        if (hasOnlyRateCycles()) {
            paymentCycleEarningsCards.classList.add('hidden');
            monthlyEarningsCards.classList.add('hidden');
        }
        wrap.classList.toggle('hidden', scopes.length === 0);
        if (scopes.length === 0) { wrap.innerHTML = ''; return; }
        const dayMs = 24 * 60 * 60 * 1000;
        const sumFor = (cycle, scope) => (Array.isArray(calls) ? calls : []).reduce((total, call) => {
            const startMs = getCallStartMs(call);
            return startMs >= cycle._startMs && startMs <= cycle._endMs && callBelongsToPaymentCycleScope(call, scope, scopes)
                ? total + (Number(call.earned) || 0) : total;
        }, 0);
        wrap.innerHTML = scopes.map((scope) => {
            const context = getPaymentCyclesTimelineContext(nowMs, scope);
            const current = context.current;
            let body;
            if (current) {
                const index = context.normalized.indexOf(current);
                const previous = index > 0 ? context.normalized[index - 1] : null;
                const daysLeft = Math.max(0, Math.ceil((current._endMs - nowMs) / dayMs));
                const earnings = sumFor(current, scope);
                const previousEarned = previous ? sumFor(previous, scope) : 0;
                const trend = previous ? `Previous cycle: ${formatEarnings(previousEarned)}` : 'No previous cycle yet.';
                const previousPay = previous ? formatCyclePayDayLine(previous, previousEarned, nowMs) : '';
                body = `<div class="rate-cycle-amount">${formatEarnings(earnings)}</div>
                    <div class="rate-cycle-line">${escapeHTML(formatDate(current.startDate))} - ${escapeHTML(formatDate(current.endDate))} · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left</div>
                    <div class="rate-cycle-line">${Number.isFinite(Date.parse(current.payDate || '')) ? `This cycle pays: ${escapeHTML(formatDate(current.payDate))}` : 'No pay date set for this cycle'}</div>
                    <div class="rate-cycle-trend">${escapeHTML(trend)}</div>
                    ${previousPay ? `<div class="rate-cycle-payday">${escapeHTML(previousPay)}</div>` : ''}`;
            } else {
                body = '<div class="rate-cycle-line">No active cycle for this rate right now.</div>';
            }
            return `<div class="rate-cycle-card"><div class="rate-cycle-title"><i class="fas fa-calendar-alt mr-2"></i>${escapeHTML(scope)}</div>${body}</div>`;
        }).join('');
    }

    // `scope` '' = cycles for every rate without cycles of its own; otherwise one rate's cycles.
    function getPaymentCyclesTimelineContext(nowMs = Date.now(), scope = '') {
        const normalized = (Array.isArray(paymentCycles) ? paymentCycles : [])
            .filter((cycle) => samePaymentCycleScope(getPaymentCycleScope(cycle), scope))
            .map((cycle, originalIndex) => {
                const rawStartMs = Number(Date.parse(cycle?.startDate || ''));
                const rawEndMs = Number(Date.parse(cycle?.endDate || ''));
                const payMs = Number(Date.parse(cycle?.payDate || ''));
                if (!Number.isFinite(rawStartMs) || !Number.isFinite(rawEndMs)) return null;
                // A cycle covers whole days. The saved end date is the midnight that BEGINS the last
                // day, so the cycle must run until the END of that day; otherwise the last day
                // belongs to no cycle (its calls are not counted and "days left" is one short).
                const startMs = getDayStartMs(new Date(rawStartMs));
                const endMs = new Date(getDayStartMs(new Date(rawEndMs)) + 24 * 60 * 60 * 1000).getTime() - 1;
                return {
                    ...cycle,
                    _startMs: startMs,
                    _endMs: endMs,
                    _payMs: Number.isFinite(payMs) ? payMs : 0,
                    _originalIndex: originalIndex
                };
            })
            .filter(Boolean)
            .sort((a, b) => a._startMs - b._startMs);

        const todayStartMs = getDayStartMs(new Date(nowMs));
        let current = null;
        let next = null;
        let closestUpcomingPayCycle = null;

        for (let i = 0; i < normalized.length; i += 1) {
            const cycle = normalized[i];
            if (!current && nowMs >= cycle._startMs && nowMs <= cycle._endMs) {
                current = cycle;
            }
            if (!next && cycle._startMs > nowMs) {
                next = cycle;
            }
            if (Number.isFinite(cycle._payMs) && cycle._payMs >= todayStartMs) {
                if (!closestUpcomingPayCycle || cycle._payMs < closestUpcomingPayCycle._payMs) {
                    closestUpcomingPayCycle = cycle;
                }
            }
        }

        if (!current && !next && normalized.length && nowMs < normalized[0]._startMs) {
            next = normalized[0];
        }

        return { normalized, current, next, closestUpcomingPayCycle };
    }

    function setPaymentCyclesListExpanded(shouldExpand, totalCycles = null) {
        paymentCyclesListExpanded = !!shouldExpand;
        if (paymentCyclesAllListWrap) {
            paymentCyclesAllListWrap.style.display = paymentCyclesListExpanded ? '' : 'none';
        }
        if (paymentCyclesToggleAllBtn) {
            const count = Number.isFinite(totalCycles) ? totalCycles : (Array.isArray(paymentCycles) ? paymentCycles.length : 0);
            const safeCount = Math.max(0, count);
            paymentCyclesToggleAllBtn.innerHTML = paymentCyclesListExpanded
                ? `<i class="fas fa-eye-slash mr-1"></i>Hide full list (${safeCount})`
                : `<i class="fas fa-table mr-1"></i>View all cycles (${safeCount})`;
            paymentCyclesToggleAllBtn.disabled = safeCount === 0;
            paymentCyclesToggleAllBtn.classList.toggle('opacity-60', safeCount === 0);
            paymentCyclesToggleAllBtn.classList.toggle('cursor-not-allowed', safeCount === 0);
        }
    }

    function renderPaymentCyclesCurrentSummary(nowMs = Date.now()) {
        const context = getPaymentCyclesTimelineContext(nowMs);
        const hasAnyCycles = context.normalized.length > 0;
        const nextPayCycle = context.closestUpcomingPayCycle || context.next || null;

        if (paymentCyclesCurrentSummary) {
            paymentCyclesCurrentSummary.style.display = paymentCyclesEnabled ? '' : 'none';
        }

        if (viewAllPaymentCyclesBtn) {
            viewAllPaymentCyclesBtn.style.display = paymentCyclesEnabled && hasAnyCycles ? '' : 'none';
        }

        if (!paymentCyclesCurrentRange || !paymentCyclesCurrentPay || !paymentCyclesCurrentDays) {
            setPaymentCyclesListExpanded(paymentCyclesListExpanded, context.normalized.length);
            return context;
        }

        if (!paymentCyclesEnabled || !hasAnyCycles) {
            paymentCyclesCurrentRange.textContent = 'Range: --';
            paymentCyclesCurrentPay.textContent = 'Next Pay Date: --';
            paymentCyclesCurrentDays.textContent = 'Countdown: --';
            setPaymentCyclesListExpanded(false, context.normalized.length);
            return context;
        }

        if (context.current) {
            const daysUntilEnd = Math.max(0, Math.ceil((context.current._endMs - nowMs) / (1000 * 60 * 60 * 24)));
            const daysUntilPay = nextPayCycle && Number.isFinite(nextPayCycle._payMs)
                ? Math.max(0, Math.ceil((nextPayCycle._payMs - nowMs) / (1000 * 60 * 60 * 24)))
                : null;
            paymentCyclesCurrentRange.textContent = `Current: ${formatDate(context.current.startDate)} -> ${formatDate(context.current.endDate)}`;
            paymentCyclesCurrentPay.textContent = nextPayCycle
                ? `Next Pay Date: ${formatDate(nextPayCycle.payDate)}`
                : 'Next Pay Date: --';
            paymentCyclesCurrentDays.textContent = daysUntilPay === null
                ? (daysUntilEnd <= 1 ? 'Last day of this cycle' : `Ends in ${daysUntilEnd} days`)
                : `${daysUntilEnd <= 1 ? 'Last day of this cycle' : `Ends in ${daysUntilEnd} days`} | Next pay in ${daysUntilPay} day${daysUntilPay === 1 ? '' : 's'}`;
        } else if (context.next || nextPayCycle) {
            const upcomingCycle = context.next || nextPayCycle;
            const hasUpcomingStart = Number.isFinite(upcomingCycle?._startMs) && upcomingCycle._startMs > nowMs;
            const daysUntilStart = hasUpcomingStart
                ? Math.max(0, Math.ceil((upcomingCycle._startMs - nowMs) / (1000 * 60 * 60 * 24)))
                : null;
            const daysUntilPay = Number.isFinite(upcomingCycle._payMs)
                ? Math.max(0, Math.ceil((upcomingCycle._payMs - nowMs) / (1000 * 60 * 60 * 24)))
                : null;
            paymentCyclesCurrentRange.textContent = hasUpcomingStart
                ? `Next cycle: ${formatDate(upcomingCycle.startDate)} -> ${formatDate(upcomingCycle.endDate)}`
                : `Closest payout cycle: ${formatDate(upcomingCycle.startDate)} -> ${formatDate(upcomingCycle.endDate)}`;
            paymentCyclesCurrentPay.textContent = `Next Pay Date: ${formatDate(upcomingCycle.payDate)}`;
            paymentCyclesCurrentDays.textContent = daysUntilPay === null
                ? (daysUntilStart === null
                    ? 'Pay date pending'
                    : `Starts in ${daysUntilStart} day${daysUntilStart === 1 ? '' : 's'}`)
                : (daysUntilStart === null
                    ? `Closest pay in ${daysUntilPay} day${daysUntilPay === 1 ? '' : 's'}`
                    : `Starts in ${daysUntilStart} day${daysUntilStart === 1 ? '' : 's'} | Pay in ${daysUntilPay} day${daysUntilPay === 1 ? '' : 's'}`);
        } else {
            paymentCyclesCurrentRange.textContent = 'No current cycle for today.';
            paymentCyclesCurrentPay.textContent = 'Next Pay Date: --';
            paymentCyclesCurrentDays.textContent = 'Countdown: --';
        }

        setPaymentCyclesListExpanded(paymentCyclesListExpanded, context.normalized.length);
        return context;
    }
    function updateWorkRhythmInsights(nowMs = Date.now()) {
        if (!rhythmAvgGapDisplay || !rhythmFastestGapDisplay || !rhythmVsPreviousDayDisplay) return;
        const selectedDate = parseDateInput(statsDatePicker?.value) || new Date(nowMs);
        const dayStartMs = getDayStartMs(selectedDate);
        const dayEndMs = dayStartMs + (24 * 60 * 60 * 1000);
        const previousDayStartMs = dayStartMs - (24 * 60 * 60 * 1000);
        const previousDayEndMs = dayStartMs;
        const todayStartMs = getDayStartMs(new Date(nowMs));
        const comparisonLabel = dayStartMs === todayStartMs ? 'yesterday' : 'the prior day';

        const dayCalls = calls
            .filter((call) => {
                const start = getCallStartMs(call);
                return start >= dayStartMs && start < dayEndMs;
            })
            .slice()
            .sort((a, b) => getCallStartMs(a) - getCallStartMs(b));

        const gapsMs = [];
        for (let i = 1; i < dayCalls.length; i += 1) {
            const prevEnd = Number(Date.parse(dayCalls[i - 1]?.endTime || ''));
            const nextStart = getCallStartMs(dayCalls[i]);
            if (!Number.isFinite(prevEnd) || !Number.isFinite(nextStart)) continue;
            const gap = Math.max(0, nextStart - prevEnd);
            gapsMs.push(gap);
        }

        if (gapsMs.length > 0) {
            const avgGapMinutes = (gapsMs.reduce((sum, value) => sum + value, 0) / gapsMs.length) / (1000 * 60);
            const fastestGapMinutes = Math.min(...gapsMs) / (1000 * 60);
            rhythmAvgGapDisplay.textContent = `Avg gap: ${formatMinutesLabel(avgGapMinutes)}`;
            rhythmFastestGapDisplay.textContent = `Fastest turn: ${formatMinutesLabel(fastestGapMinutes)}`;
        } else {
            rhythmAvgGapDisplay.textContent = 'Avg gap: --';
            rhythmFastestGapDisplay.textContent = dayCalls.length > 0 ? 'Fastest turn: Back-to-back ready' : 'Fastest turn: --';
        }

        const selectedDayEarnings = calls.reduce((sum, call) => {
            const start = getCallStartMs(call);
            if (start < dayStartMs || start >= dayEndMs) return sum;
            return sum + (Number(call.earned) || 0);
        }, 0);
        const previousDayEarnings = calls.reduce((sum, call) => {
            const start = getCallStartMs(call);
            if (start < previousDayStartMs || start >= previousDayEndMs) return sum;
            return sum + (Number(call.earned) || 0);
        }, 0);

        if (selectedDayEarnings === 0 && previousDayEarnings === 0) {
            rhythmVsPreviousDayDisplay.textContent = `Compared with ${comparisonLabel}: no baseline yet`;
            applyDeltaTone(rhythmVsPreviousDayDisplay, 0);
        } else if (previousDayEarnings === 0) {
            rhythmVsPreviousDayDisplay.textContent = `Compared with ${comparisonLabel}: first active day (+${formatEarnings(selectedDayEarnings)})`;
            applyDeltaTone(rhythmVsPreviousDayDisplay, selectedDayEarnings);
        } else {
            const diff = selectedDayEarnings - previousDayEarnings;
            rhythmVsPreviousDayDisplay.textContent = `Compared with ${comparisonLabel}: ${formatSupportiveCurrencyDelta(diff)}`;
            applyDeltaTone(rhythmVsPreviousDayDisplay, diff);
        }
    }

    function ensureHeatmapHoverTooltip() {
        if (heatmapHoverTooltipEl && document.body.contains(heatmapHoverTooltipEl)) return heatmapHoverTooltipEl;
        const tooltip = document.createElement('div');
        tooltip.className = 'heatmap-hover-tooltip hidden';
        tooltip.setAttribute('role', 'tooltip');
        tooltip.setAttribute('aria-hidden', 'true');
        document.body.appendChild(tooltip);
        heatmapHoverTooltipEl = tooltip;
        return tooltip;
    }

    function isTouchLikePointer() {
        return !!window.matchMedia?.('(hover: none), (pointer: coarse)').matches;
    }

    function positionHeatmapHoverTooltip(anchorX, anchorY) {
        if (!heatmapHoverTooltipEl || heatmapHoverTooltipEl.classList.contains('hidden')) return;
        const margin = 10;
        const offset = 14;
        const tipRect = heatmapHoverTooltipEl.getBoundingClientRect();
        const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;

        let left = anchorX - (tipRect.width / 2);
        left = Math.max(margin, Math.min(left, viewportWidth - tipRect.width - margin));

        let top = anchorY - tipRect.height - offset;
        if (top < margin) {
            top = Math.min(viewportHeight - tipRect.height - margin, anchorY + offset);
        }
        top = Math.max(margin, top);

        heatmapHoverTooltipEl.style.left = `${left}px`;
        heatmapHoverTooltipEl.style.top = `${top}px`;
    }

    function showHeatmapHoverTooltip(text, options = {}) {
        const tooltipText = String(text || '').trim();
        if (!tooltipText) return;
        const {
            target = null,
            pointerX = null,
            pointerY = null,
            pin = false
        } = options;

        const tooltip = ensureHeatmapHoverTooltip();
        tooltip.textContent = tooltipText;
        tooltip.classList.remove('hidden');
        tooltip.setAttribute('aria-hidden', 'false');
        heatmapHoverPinned = !!pin;
        heatmapHoverActiveTarget = target || null;

        if (Number.isFinite(pointerX) && Number.isFinite(pointerY)) {
            positionHeatmapHoverTooltip(pointerX, pointerY);
            return;
        }
        if (target) {
            const rect = target.getBoundingClientRect();
            positionHeatmapHoverTooltip(rect.left + (rect.width / 2), rect.top);
        }
    }

    function hideHeatmapHoverTooltip(force = false) {
        if (!heatmapHoverTooltipEl) return;
        if (!force && heatmapHoverPinned) return;
        heatmapHoverTooltipEl.classList.add('hidden');
        heatmapHoverTooltipEl.setAttribute('aria-hidden', 'true');
        heatmapHoverActiveTarget = null;
        heatmapHoverPinned = false;
    }

    function bindHeatmapTooltipDelegation(containerEl) {
        if (!containerEl || containerEl.dataset.heatmapTooltipBound === '1') return;
        containerEl.dataset.heatmapTooltipBound = '1';

        containerEl.addEventListener('pointerover', (event) => {
            if (heatmapHoverPinned) return;
            if (!event.pointerType || event.pointerType === 'touch') return;
            const target = event.target instanceof Element ? event.target.closest('[data-heatmap-tooltip]') : null;
            if (!target || !containerEl.contains(target)) return;
            showHeatmapHoverTooltip(target.dataset.heatmapTooltip, {
                target,
                pointerX: event.clientX,
                pointerY: event.clientY
            });
        });

        containerEl.addEventListener('pointermove', (event) => {
            if (heatmapHoverPinned || !heatmapHoverTooltipEl || heatmapHoverTooltipEl.classList.contains('hidden')) return;
            if (!event.pointerType || event.pointerType === 'touch') return;
            positionHeatmapHoverTooltip(event.clientX, event.clientY);
        });

        containerEl.addEventListener('pointerout', (event) => {
            if (heatmapHoverPinned) return;
            const target = event.target instanceof Element ? event.target.closest('[data-heatmap-tooltip]') : null;
            if (!target || !containerEl.contains(target)) return;
            const nextTarget = event.relatedTarget instanceof Element ? event.relatedTarget.closest('[data-heatmap-tooltip]') : null;
            if (nextTarget && containerEl.contains(nextTarget)) return;
            hideHeatmapHoverTooltip(true);
        });

        containerEl.addEventListener('click', (event) => {
            const target = event.target instanceof Element ? event.target.closest('[data-heatmap-tooltip]') : null;
            if (!target || !containerEl.contains(target)) return;
            const hasDetail = String(target.dataset.patternDetailType || '').trim() !== '';
            if (hasDetail) {
                openPatternsDetailFromElement(target);
                return;
            }
            if (!isTouchLikePointer()) return;
            const isSameTarget = heatmapHoverPinned && heatmapHoverActiveTarget === target;
            if (isSameTarget) {
                hideHeatmapHoverTooltip(true);
                return;
            }
            showHeatmapHoverTooltip(target.dataset.heatmapTooltip, { target, pin: true });
        });
    }

    function setupHeatmapTooltipGlobalBindings() {
        if (heatmapTooltipGlobalsBound) return;
        heatmapTooltipGlobalsBound = true;

        document.addEventListener('click', (event) => {
            if (!heatmapHoverPinned) return;
            const target = event.target instanceof Element ? event.target : null;
            if (!target) return;
            if (target.closest('[data-heatmap-tooltip]')) return;
            if (heatmapHoverTooltipEl && target.closest('.heatmap-hover-tooltip')) return;
            hideHeatmapHoverTooltip(true);
        }, true);

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') hideHeatmapHoverTooltip(true);
        });

        window.addEventListener('resize', () => hideHeatmapHoverTooltip(true));
        window.addEventListener('scroll', () => hideHeatmapHoverTooltip(true), { passive: true });
    }

    function updateHourlyHeatmap(nowMs = Date.now()) {
        if (!hourlyHeatmapGrid || !hourlyHeatmapTopHours || !hourlyHeatmapSummary) return;
        hourlyHeatmapAnchorDate = clampTrendAnchorToToday(hourlyHeatmapAnchorDate || new Date(nowMs));
        const currentDate = new Date(nowMs);
        const monthStart = new Date(hourlyHeatmapAnchorDate.getFullYear(), hourlyHeatmapAnchorDate.getMonth(), 1);
        const nextMonthStart = new Date(hourlyHeatmapAnchorDate.getFullYear(), hourlyHeatmapAnchorDate.getMonth() + 1, 1);
        const startMs = monthStart.getTime();
        const endMs = nextMonthStart.getTime();
        hourlyHeatmapWindowStartMs = startMs;
        hourlyHeatmapWindowEndMs = endMs;
        const hourlyCounts = Array.from({ length: 24 }, () => 0);
        const hourlyEarnings = Array.from({ length: 24 }, () => 0);
        const hourlyDurationMs = Array.from({ length: 24 }, () => 0);

        for (let i = 0; i < calls.length; i += 1) {
            const start = getCallStartMs(calls[i]);
            if (start < startMs || start >= endMs) continue;
            const hour = new Date(start).getHours();
            hourlyCounts[hour] += 1;
            hourlyEarnings[hour] += Number(calls[i].earned) || 0;
            hourlyDurationMs[hour] += Math.max(0, Number(calls[i].duration) || 0);
        }

        hourlyHeatmapMetric = normalizeHourlyHeatmapMetric(hourlyHeatmapMetric);
        const activeMetricValues = hourlyCounts.map((count, hour) => {
            if (hourlyHeatmapMetric === 'minutes') {
                return hourlyDurationMs[hour] / 60000;
            }
            if (hourlyHeatmapMetric === 'earnings') {
                return hourlyEarnings[hour];
            }
            return count;
        });
        const maxMetricValue = Math.max(1, ...activeMetricValues);
        const metricLabel = hourlyHeatmapMetric === 'minutes'
            ? 'minutes'
            : (hourlyHeatmapMetric === 'earnings' ? 'earnings' : 'calls');
        hideHeatmapHoverTooltip(true);
        hourlyHeatmapGrid.innerHTML = '';
        for (let hour = 0; hour < 24; hour += 1) {
            const count = hourlyCounts[hour];
            const metricValue = activeMetricValues[hour];
            const hasActivity = metricValue > 0;
            const intensity = hasActivity ? (metricValue / maxMetricValue) : 0;
            const alpha = hasActivity ? (0.12 + (0.58 * intensity)) : 0.06;
            const cell = document.createElement('div');
            cell.className = 'hourly-heatmap-cell';
            cell.style.background = `rgba(16, 185, 129, ${alpha.toFixed(3)})`;
            cell.innerHTML = `
                <span class="hourly-heatmap-hour">${String(hour).padStart(2, '0')}h</span>
            `;
            const metricValueText = hourlyHeatmapMetric === 'minutes'
                ? `${Math.round(metricValue)} min`
                : (hourlyHeatmapMetric === 'earnings'
                    ? formatEarnings(metricValue)
                    : `${count} call${count === 1 ? '' : 's'}`);
            const tooltip = `${String(hour).padStart(2, '0')}:00 | ${count} call${count === 1 ? '' : 's'} | ${formatEarnings(hourlyEarnings[hour])} | ${formatTime(hourlyDurationMs[hour])}`;
            const tooltipWithMetric = `${String(hour).padStart(2, '0')}:00 | ${metricLabel}: ${metricValueText} | ${count} call${count === 1 ? '' : 's'} | ${formatEarnings(hourlyEarnings[hour])} | ${formatTime(hourlyDurationMs[hour])}`;
            cell.dataset.heatmapTooltip = tooltipWithMetric;
            cell.dataset.patternDetailType = 'hourly';
            cell.dataset.patternHour = String(hour);
            cell.dataset.patternMonthStartMs = String(startMs);
            cell.dataset.patternMonthEndMs = String(endMs);
            cell.setAttribute('aria-label', tooltipWithMetric);
            cell.removeAttribute('title');
            hourlyHeatmapGrid.appendChild(cell);
        }
        bindHeatmapTooltipDelegation(hourlyHeatmapGrid);

        const topHours = activeMetricValues
            .map((value, hour) => ({
                hour,
                value,
                count: hourlyCounts[hour],
                earnings: hourlyEarnings[hour],
                durationMs: hourlyDurationMs[hour]
            }))
            .filter((entry) => entry.value > 0)
            .sort((a, b) => b.value - a.value)
            .slice(0, 3);
        if (topHours.length > 0) {
            hourlyHeatmapTopHours.innerHTML = topHours
                .map((entry) => {
                    const metricText = hourlyHeatmapMetric === 'minutes'
                        ? `${Math.round(entry.durationMs / 60000)} min`
                        : (hourlyHeatmapMetric === 'earnings'
                            ? formatEarnings(entry.earnings)
                            : `${entry.count} call${entry.count === 1 ? '' : 's'}`);
                    return `<span class="trend-insight-chip">${String(entry.hour).padStart(2, '0')}:00 - ${metricText}</span>`;
                })
                .join('');
        } else {
            hourlyHeatmapTopHours.innerHTML = '<span class="trend-insight-chip trend-insight-chip-empty">No peak hour yet</span>';
        }

        const totalCallsInWindow = hourlyCounts.reduce((sum, value) => sum + value, 0);
        const monthLabel = monthStart.toLocaleDateString(DISPLAY_LOCALE, { month: 'long', year: 'numeric' });
        if (hourlyHeatmapRangeLabel) hourlyHeatmapRangeLabel.textContent = monthLabel;
        if (hourlyHeatmapNextBtn) {
            const currentMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
            hourlyHeatmapNextBtn.disabled = monthStart.getTime() >= currentMonthStart.getTime();
        }
        if (hourlyHeatmapPrevBtn) hourlyHeatmapPrevBtn.disabled = false;
        if (patternsMode === 'hourly' && patternsPanelSummary) {
            if (hourlyHeatmapMetric === 'minutes') {
                patternsPanelSummary.textContent = `${monthLabel} talk time by start hour.`;
            } else if (hourlyHeatmapMetric === 'earnings') {
                patternsPanelSummary.textContent = `${monthLabel} earnings by start hour.`;
            } else {
                patternsPanelSummary.textContent = `${monthLabel} call starts by hour.`;
            }
        }
        if (hourlyHeatmapMetric === 'minutes') {
            const totalMinutesInWindow = Math.round(hourlyDurationMs.reduce((sum, value) => sum + value, 0) / 60000);
            hourlyHeatmapSummary.textContent = `${monthLabel} talk time by start hour - ${totalMinutesInWindow} min total.`;
            if (hourlyHeatmapSummaryInline) {
                hourlyHeatmapSummaryInline.textContent = `${monthLabel} | ${totalMinutesInWindow} min`;
            }
        } else if (hourlyHeatmapMetric === 'earnings') {
            const totalEarningsInWindow = hourlyEarnings.reduce((sum, value) => sum + value, 0);
            hourlyHeatmapSummary.textContent = `${monthLabel} earnings by start hour - ${formatEarnings(totalEarningsInWindow)} total.`;
            if (hourlyHeatmapSummaryInline) {
                hourlyHeatmapSummaryInline.textContent = `${monthLabel} | ${formatEarnings(totalEarningsInWindow)}`;
            }
        } else {
            hourlyHeatmapSummary.textContent = `${monthLabel} activity by start hour - ${totalCallsInWindow} call${totalCallsInWindow === 1 ? '' : 's'}.`;
            if (hourlyHeatmapSummaryInline) {
                hourlyHeatmapSummaryInline.textContent = `${monthLabel} | ${totalCallsInWindow} call${totalCallsInWindow === 1 ? '' : 's'}`;
            }
        }
    }
    function getEarningsByLocalDayMap() {
        const byDay = new Map();
        for (let i = 0; i < calls.length; i += 1) {
            const startMs = getCallStartMs(calls[i]);
            if (!Number.isFinite(startMs) || startMs <= 0) continue;
            const key = getLocalDateKey(new Date(startMs));
            const earned = Number(calls[i].earned) || 0;
            byDay.set(key, (byDay.get(key) || 0) + earned);
        }
        return byDay;
    }

    function getCallStatsByLocalDayMap() {
        const byDay = new Map();
        for (let i = 0; i < calls.length; i += 1) {
            const call = calls[i];
            const startMs = getCallStartMs(call);
            if (!Number.isFinite(startMs) || startMs <= 0) continue;
            const key = getLocalDateKey(new Date(startMs));
            const current = byDay.get(key) || { calls: 0, earnings: 0, durationMs: 0 };
            current.calls += 1;
            current.earnings += Number(call.earned) || 0;
            current.durationMs += Math.max(0, Number(call.duration) || 0);
            byDay.set(key, current);
        }
        return byDay;
    }

    function getPatternDetailSourceLabel(sourceMode) {
        if (sourceMode === 'weekly') return 'Weekly pattern';
        if (sourceMode === 'monthly') return 'Monthly pattern';
        return 'Hourly pattern';
    }

    function getSessionEntriesForPatternDetails(nowMs = Date.now()) {
        const completed = normalizeSessionHistoryEntries(sessionHistoryEntries).map((entry) => ({
            ...entry,
            _active: false
        }));
        const metrics = getSessionComputedMetrics(nowMs);
        const state = metrics?.state;
        if (state?.active && Number.isFinite(state.startMs) && state.startMs > 0) {
            const startedAtMs = state.startMs;
            const endedAtMs = Math.max(startedAtMs, nowMs);
            completed.unshift({
                id: `active-${startedAtMs}`,
                startedAtMs,
                endedAtMs,
                talkMs: Math.max(0, Number(metrics.talkMs) || 0),
                idleMs: Math.max(0, Number(metrics.idleMs) || 0),
                availableMs: Math.max(0, Number(metrics.availableMs) || 0),
                utilization: Math.max(0, Math.min(100, Number(metrics.utilization) || 0)),
                callCount: Math.max(0, Number(metrics.callCount) || 0),
                pauseCount: Math.max(0, Number(state.pauseCount) || 0),
                earned: getSessionEarningsBetween(startedAtMs, endedAtMs),
                _active: true
            });
        }
        return completed;
    }

    function getCallsInRange(startMs, endMs) {
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return [];
        return calls
            .filter((call) => {
                const callStart = getCallStartMs(call);
                return callStart >= startMs && callStart < endMs;
            })
            .sort((a, b) => getCallStartMs(b) - getCallStartMs(a));
    }

    function buildPatternDetailSummaryCard(label, value) {
        return `
            <div class="pattern-detail-summary-card">
                <span class="pattern-detail-summary-label">${escapeHTML(label)}</span>
                <span class="pattern-detail-summary-value">${escapeHTML(value)}</span>
            </div>
        `;
    }

    function buildPatternDetailCallItem(call) {
        const startMs = getCallStartMs(call);
        const endMs = getCallEndMs(call);
        const startLabel = Number.isFinite(startMs) && startMs > 0
            ? new Date(startMs).toLocaleTimeString(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit' })
            : '--';
        const endLabel = Number.isFinite(endMs) && endMs > 0
            ? new Date(endMs).toLocaleTimeString(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit' })
            : '--';
        const rateName = String(call?.rateName || 'Rate removed').trim();
        const note = String(call?.notes || '').trim();
        const earned = Number(call?.earned) || 0;
        const durationMs = Math.max(0, Number(call?.duration) || 0);

        return `
            <article class="pattern-detail-item">
                <div class="pattern-detail-item-row">
                    <span class="pattern-detail-item-main">${escapeHTML(startLabel)} - ${escapeHTML(endLabel)}</span>
                    <span class="pattern-detail-item-amount">${escapeHTML(formatEarnings(earned))}</span>
                </div>
                <div class="pattern-detail-item-row">
                    <span class="pattern-detail-item-meta">Rate: ${escapeHTML(rateName)}</span>
                    <span class="pattern-detail-item-meta">Duration: ${escapeHTML(formatTime(durationMs))}</span>
                </div>
                ${note ? `<p class="pattern-detail-item-note">Notes: ${escapeHTML(note)}</p>` : ''}
            </article>
        `;
    }

    function buildPatternDetailSessionItem(session, options = {}) {
        const startMs = Number(session?.startedAtMs) || 0;
        const endMs = Number(session?.endedAtMs) || startMs;
        const overlapMs = Math.max(0, Number(options?.overlapMs) || 0);
        const startLabel = new Date(startMs).toLocaleTimeString(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit' });
        const endLabel = new Date(endMs).toLocaleTimeString(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit' });
        const dayLabel = new Date(startMs).toLocaleDateString(DISPLAY_LOCALE, { weekday: 'short', month: 'short', day: 'numeric' });
        const callsCount = Math.max(0, Number(session?.callCount) || 0);
        const earned = Number(session?.earned) || 0;
        const activeTag = session?._active ? ' | Active' : '';

        return `
            <article class="pattern-detail-item">
                <div class="pattern-detail-item-row">
                    <span class="pattern-detail-item-main">${escapeHTML(dayLabel)} ${escapeHTML(startLabel)} - ${escapeHTML(endLabel)}${escapeHTML(activeTag)}</span>
                    <span class="pattern-detail-item-amount">${escapeHTML(formatEarnings(earned))}</span>
                </div>
                <div class="pattern-detail-item-row">
                    <span class="pattern-detail-item-meta">Calls: ${callsCount}</span>
                    <span class="pattern-detail-item-meta">Talk: ${escapeHTML(formatTime(Math.max(0, Number(session?.talkMs) || 0)))}</span>
                </div>
                <div class="pattern-detail-item-row">
                    <span class="pattern-detail-item-meta">Utilization: ${escapeHTML(formatSessionPercent(Number(session?.utilization) || 0))}</span>
                    ${overlapMs > 0 ? `<span class="pattern-detail-item-meta">Overlap: ${escapeHTML(formatTime(overlapMs))}</span>` : '<span class="pattern-detail-item-meta">Overlap: --</span>'}
                </div>
            </article>
        `;
    }

    function renderPatternsDetailModal() {
        if (!patternsDetailState || !patternsDetailTitle || !patternsDetailSubtitle || !patternsDetailSummary || !patternsDetailCallsList || !patternsDetailSessionsList) return;

        const state = patternsDetailState;
        const dayMs = 24 * 60 * 60 * 1000;
        const todayStartMs = getDayStartMs(new Date());
        const allSessions = getSessionEntriesForPatternDetails();

        if (state.scope === 'hour') {
            const monthStartMs = Number(state.monthStartMs) || hourlyHeatmapWindowStartMs;
            const monthEndMs = Number(state.monthEndMs) || hourlyHeatmapWindowEndMs;
            const hour = Math.max(0, Math.min(23, Number(state.hour) || 0));
            const monthStart = new Date(monthStartMs);
            const monthLabel = Number.isFinite(monthStartMs) && monthStartMs > 0
                ? monthStart.toLocaleDateString(DISPLAY_LOCALE, { month: 'long', year: 'numeric' })
                : 'Current month';

            const callsInHour = getCallsInRange(monthStartMs, monthEndMs).filter((call) => {
                const startMs = getCallStartMs(call);
                return Number.isFinite(startMs) && new Date(startMs).getHours() === hour;
            });

            const totalEarnings = callsInHour.reduce((sum, call) => sum + (Number(call?.earned) || 0), 0);
            const totalDuration = callsInHour.reduce((sum, call) => sum + Math.max(0, Number(call?.duration) || 0), 0);
            const uniqueDayCount = new Set(callsInHour.map((call) => getLocalDateKey(new Date(getCallStartMs(call))))).size;

            const sessionsById = new Map();
            callsInHour.forEach((call) => {
                const callStartMs = getCallStartMs(call);
                const match = allSessions.find((session) => callStartMs >= session.startedAtMs && callStartMs <= session.endedAtMs);
                if (match) sessionsById.set(match.id, match);
            });
            const matchingSessions = Array.from(sessionsById.values()).sort((a, b) => b.startedAtMs - a.startedAtMs);

            patternsDetailTitle.innerHTML = `<i class="fas fa-clock text-indigo-500 mr-2"></i>Hour ${String(hour).padStart(2, '0')}:00 Detail`;
            patternsDetailSubtitle.textContent = `Aggregated activity across ${monthLabel}.`;
            patternsDetailSummary.innerHTML = [
                buildPatternDetailSummaryCard('Calls', `${callsInHour.length}`),
                buildPatternDetailSummaryCard('Earnings', formatEarnings(totalEarnings)),
                buildPatternDetailSummaryCard('Talk time', formatTime(totalDuration)),
                buildPatternDetailSummaryCard('Active days', `${uniqueDayCount}`),
            ].join('');

            if (patternsDetailCallsTitle) patternsDetailCallsTitle.textContent = `Calls in ${String(hour).padStart(2, '0')}:00`;
            if (patternsDetailSessionsTitle) patternsDetailSessionsTitle.textContent = 'Sessions with this hour activity';

            patternsDetailCallsList.innerHTML = callsInHour.length
                ? callsInHour.map((call) => buildPatternDetailCallItem(call)).join('')
                : '<p class="pattern-detail-empty">No calls were logged in this hour slot.</p>';

            patternsDetailSessionsList.innerHTML = matchingSessions.length
                ? matchingSessions.map((session) => buildPatternDetailSessionItem(session)).join('')
                : '<p class="pattern-detail-empty">No completed sessions matched this hour slot yet.</p>';

            if (patternsDetailPrevBtn) {
                patternsDetailPrevBtn.disabled = false;
                patternsDetailPrevBtn.setAttribute('aria-label', 'Previous hour');
                patternsDetailPrevBtn.setAttribute('title', 'Previous hour');
            }
            if (patternsDetailNextBtn) {
                patternsDetailNextBtn.disabled = false;
                patternsDetailNextBtn.setAttribute('aria-label', 'Next hour');
                patternsDetailNextBtn.setAttribute('title', 'Next hour');
            }
            return;
        }

        const dayStartMs = Number(state.dayStartMs) || todayStartMs;
        const safeDayStartMs = Math.min(dayStartMs, todayStartMs);
        const dayEndMs = safeDayStartMs + dayMs;
        const sourceMode = state.sourceMode === 'monthly' ? 'monthly' : 'weekly';
        const slotDate = new Date(safeDayStartMs);
        const dateLabel = slotDate.toLocaleDateString(DISPLAY_LOCALE, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
        const callsInDay = getCallsInRange(safeDayStartMs, dayEndMs);
        const totalEarnings = callsInDay.reduce((sum, call) => sum + (Number(call?.earned) || 0), 0);
        const totalDuration = callsInDay.reduce((sum, call) => sum + Math.max(0, Number(call?.duration) || 0), 0);
        const overlappingSessions = allSessions
            .filter((session) => session.endedAtMs > safeDayStartMs && session.startedAtMs < dayEndMs)
            .map((session) => {
                const overlapStart = Math.max(safeDayStartMs, session.startedAtMs);
                const overlapEnd = Math.min(dayEndMs, session.endedAtMs);
                return {
                    session,
                    overlapMs: Math.max(0, overlapEnd - overlapStart)
                };
            })
            .sort((a, b) => b.session.startedAtMs - a.session.startedAtMs);

        patternsDetailTitle.innerHTML = `<i class="fas fa-calendar-day text-indigo-500 mr-2"></i>${escapeHTML(dateLabel)}`;
        patternsDetailSubtitle.textContent = `Detailed day breakdown from ${getPatternDetailSourceLabel(sourceMode)}.`;
        patternsDetailSummary.innerHTML = [
            buildPatternDetailSummaryCard('Calls', `${callsInDay.length}`),
            buildPatternDetailSummaryCard('Earnings', formatEarnings(totalEarnings)),
            buildPatternDetailSummaryCard('Talk time', formatTime(totalDuration)),
            buildPatternDetailSummaryCard('Sessions', `${overlappingSessions.length}`),
        ].join('');

        if (patternsDetailCallsTitle) patternsDetailCallsTitle.textContent = 'Calls on this day';
        if (patternsDetailSessionsTitle) patternsDetailSessionsTitle.textContent = 'Sessions touching this day';

        patternsDetailCallsList.innerHTML = callsInDay.length
            ? callsInDay.map((call) => buildPatternDetailCallItem(call)).join('')
            : '<p class="pattern-detail-empty">No calls were logged on this day.</p>';

        patternsDetailSessionsList.innerHTML = overlappingSessions.length
            ? overlappingSessions.map((entry) => buildPatternDetailSessionItem(entry.session, { overlapMs: entry.overlapMs })).join('')
            : '<p class="pattern-detail-empty">No session overlaps found for this day.</p>';

        if (patternsDetailPrevBtn) {
            patternsDetailPrevBtn.disabled = false;
            patternsDetailPrevBtn.setAttribute('aria-label', 'Previous day');
            patternsDetailPrevBtn.setAttribute('title', 'Previous day');
        }
        if (patternsDetailNextBtn) {
            patternsDetailNextBtn.disabled = safeDayStartMs >= todayStartMs;
            patternsDetailNextBtn.setAttribute('aria-label', 'Next day');
            patternsDetailNextBtn.setAttribute('title', 'Next day');
        }
    }

    function openPatternsDetailModalForState(nextState, triggerEl = null) {
        if (!patternsDetailModal || !nextState) return;
        patternsDetailState = nextState;
        renderPatternsDetailModal();
        ModalManager.open(patternsDetailModal, {
            focusSelector: '#patterns-detail-prev-btn',
            sourceEl: triggerEl
        });
    }

    function closePatternsDetailModal() {
        if (!patternsDetailModal) return;
        ModalManager.close(patternsDetailModal);
        patternsDetailState = null;
    }

    function shiftPatternsDetail(step) {
        if (!patternsDetailState) return;
        const stepValue = Number(step) || 0;
        if (!stepValue) return;

        if (patternsDetailState.scope === 'hour') {
            const currentHour = Math.max(0, Math.min(23, Number(patternsDetailState.hour) || 0));
            const nextHour = ((currentHour + stepValue) % 24 + 24) % 24;
            patternsDetailState = { ...patternsDetailState, hour: nextHour };
            renderPatternsDetailModal();
            return;
        }

        const dayMs = 24 * 60 * 60 * 1000;
        const todayStartMs = getDayStartMs(new Date());
        const currentDayStartMs = Number(patternsDetailState.dayStartMs) || todayStartMs;
        const shiftedDayStartMs = Math.min(todayStartMs, currentDayStartMs + (stepValue * dayMs));
        patternsDetailState = { ...patternsDetailState, dayStartMs: shiftedDayStartMs };

        if (patternsDetailState.sourceMode === 'monthly') {
            const shiftedDate = new Date(shiftedDayStartMs);
            trendAnchorDate = clampTrendAnchorToToday(new Date(shiftedDate.getFullYear(), shiftedDate.getMonth(), 1));
            saveTrendPreferences();
            updateWeeklyTrendVisualization();
        } else if (patternsDetailState.sourceMode === 'weekly') {
            trendAnchorDate = clampTrendAnchorToToday(new Date(shiftedDayStartMs));
            saveTrendPreferences();
            updateWeeklyTrendVisualization();
        }

        renderPatternsDetailModal();
    }

    function openPatternsDetailFromElement(targetEl) {
        if (!targetEl) return;
        const detailType = String(targetEl.dataset.patternDetailType || '').trim();
        if (!detailType) return;

        if (detailType === 'hourly') {
            const hour = Math.max(0, Math.min(23, Number(targetEl.dataset.patternHour) || 0));
            const monthStartMs = Number(targetEl.dataset.patternMonthStartMs) || hourlyHeatmapWindowStartMs;
            const monthEndMs = Number(targetEl.dataset.patternMonthEndMs) || hourlyHeatmapWindowEndMs;
            hideHeatmapHoverTooltip(true);
            openPatternsDetailModalForState({
                scope: 'hour',
                sourceMode: 'hourly',
                hour,
                monthStartMs,
                monthEndMs
            }, targetEl);
            return;
        }

        if (detailType === 'day') {
            const dayStartMs = Number(targetEl.dataset.patternDayStartMs) || getDayStartMs(new Date());
            const sourceMode = targetEl.dataset.patternSourceMode === 'monthly' ? 'monthly' : 'weekly';
            hideHeatmapHoverTooltip(true);
            openPatternsDetailModalForState({
                scope: 'day',
                sourceMode,
                dayStartMs
            }, targetEl);
        }
    }

    function refreshPatternsDetailModalIfOpen() {
        if (!patternsDetailModal || !patternsDetailState) return;
        if (!ModalManager.isOpen(patternsDetailModal)) return;
        renderPatternsDetailModal();
    }

    function shiftTrendWindow(direction) {
        const step = Number(direction) || 0;
        if (!step) return;
        const today = clampTrendAnchorToToday(new Date());
        if (trendMode === 'monthly') {
            const monthStart = new Date(trendAnchorDate.getFullYear(), trendAnchorDate.getMonth(), 1);
            const shiftedMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + step, 1);
            const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
            trendAnchorDate = shiftedMonth.getTime() > currentMonthStart.getTime() ? currentMonthStart : shiftedMonth;
        } else {
            trendAnchorDate = clampTrendAnchorToToday(addDays(trendAnchorDate, step * 7));
        }
        saveTrendPreferences();
        updateWeeklyTrendVisualization();
    }

    function updatePatternsPanelUi() {
        patternsMode = normalizePatternsMode(patternsMode);
        hourlyHeatmapMetric = normalizeHourlyHeatmapMetric(hourlyHeatmapMetric);
        const isHourly = patternsMode === 'hourly';
        const isWeekly = patternsMode === 'weekly';
        const isMonthly = patternsMode === 'monthly';

        if (patternsModeHourlyBtn) patternsModeHourlyBtn.classList.toggle('is-active', isHourly);
        if (trendModeWeeklyBtn) trendModeWeeklyBtn.classList.toggle('is-active', isWeekly);
        if (trendModeMonthlyBtn) trendModeMonthlyBtn.classList.toggle('is-active', isMonthly);
        if (hourlyHeatmapMetricCallsBtn) hourlyHeatmapMetricCallsBtn.classList.toggle('is-active', hourlyHeatmapMetric === 'calls');
        if (hourlyHeatmapMetricMinutesBtn) hourlyHeatmapMetricMinutesBtn.classList.toggle('is-active', hourlyHeatmapMetric === 'minutes');
        if (hourlyHeatmapMetricEarningsBtn) hourlyHeatmapMetricEarningsBtn.classList.toggle('is-active', hourlyHeatmapMetric === 'earnings');

        if (hourlyHeatmapCard) hourlyHeatmapCard.classList.toggle('hidden', !isHourly);
        if (hourlyHeatmapMetricToggle) hourlyHeatmapMetricToggle.classList.toggle('hidden', !isHourly);
        if (trendCard) trendCard.classList.toggle('hidden', isHourly);
        if (trendAnalyticsGrid) trendAnalyticsGrid.classList.toggle('patterns-hourly-active', isHourly);

        if (patternsPanelSummary) {
            if (isHourly) {
                if (hourlyHeatmapMetric === 'minutes') {
                    patternsPanelSummary.textContent = 'Current month talk time by start hour.';
                } else if (hourlyHeatmapMetric === 'earnings') {
                    patternsPanelSummary.textContent = 'Current month earnings by start hour.';
                } else {
                    patternsPanelSummary.textContent = 'Current month call starts by hour.';
                }
            } else if (isWeekly) {
                patternsPanelSummary.textContent = '7-day earnings pattern for the current week window.';
            } else {
                patternsPanelSummary.textContent = 'Month-wide earnings distribution by day.';
            }
        }
    }

    function setHourlyHeatmapMetric(metric) {
        const normalized = normalizeHourlyHeatmapMetric(metric);
        if (hourlyHeatmapMetric === normalized) {
            updatePatternsPanelUi();
            updateHourlyHeatmap();
            return;
        }
        hourlyHeatmapMetric = normalized;
        saveHourlyHeatmapMetricPreference();
        updatePatternsPanelUi();
        updateHourlyHeatmap();
    }

    function shiftHourlyHeatmapMonth(direction) {
        const step = Number(direction) < 0 ? -1 : 1;
        const currentMonthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const monthStart = new Date(hourlyHeatmapAnchorDate.getFullYear(), hourlyHeatmapAnchorDate.getMonth(), 1);
        const shiftedMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + step, 1);
        hourlyHeatmapAnchorDate = shiftedMonth.getTime() > currentMonthStart.getTime()
            ? currentMonthStart
            : shiftedMonth;
        hourlyHeatmapAnchorDate = clampTrendAnchorToToday(hourlyHeatmapAnchorDate);
        saveHourlyHeatmapAnchorPreference();
        updateHourlyHeatmap();
    }

    function setPatternsMode(mode) {
        const normalized = normalizePatternsMode(mode);
        if (normalized === 'hourly') {
            patternsMode = 'hourly';
            savePatternsPreference();
            updatePatternsPanelUi();
            return;
        }
        setTrendMode(normalized);
    }

    function setTrendMode(mode) {
        const normalized = normalizeTrendMode(mode);
        if (trendMode === normalized && patternsMode === normalized) {
            if (normalized === 'weekly') {
                trendAnchorDate = clampTrendAnchorToToday(new Date());
                saveTrendPreferences();
                updateWeeklyTrendVisualization();
            }
            return;
        }
        trendMode = normalized;
        patternsMode = normalized;
        if (trendMode === 'monthly') {
            trendAnchorDate = new Date(trendAnchorDate.getFullYear(), trendAnchorDate.getMonth(), 1);
        } else {
            trendAnchorDate = clampTrendAnchorToToday(new Date());
        }
        trendAnchorDate = clampTrendAnchorToToday(trendAnchorDate);
        saveTrendPreferences();
        savePatternsPreference();
        updatePatternsPanelUi();
        updateWeeklyTrendVisualization();
    }

    function syncTrendCardHeightToHourlyCard() {
        if (!trendCard || !hourlyHeatmapCard) return;
        if (trendCard.classList.contains('hidden') || hourlyHeatmapCard.classList.contains('hidden')) {
            trendCard.style.height = '';
            trendCard.style.minHeight = '';
            return;
        }
        const baseHeight = hourlyHeatmapCard.getBoundingClientRect().height;
        if (!Number.isFinite(baseHeight) || baseHeight <= 0) {
            trendCard.style.height = '';
            trendCard.style.minHeight = '';
            return;
        }
        const extraTrendHeight = window.matchMedia('(min-width: 900px)').matches ? 48 : 32;
        const targetHeight = Math.round(baseHeight + extraTrendHeight);
        if (!Number.isFinite(targetHeight) || targetHeight <= 0) return;
        trendCard.style.height = `${targetHeight}px`;
        trendCard.style.minHeight = `${targetHeight}px`;
    }

    function applyTrendLayoutMode(mode) {
        const normalized = normalizeTrendMode(mode);
        if (trendAnalyticsGrid) {
            trendAnalyticsGrid.classList.toggle('trend-layout-weekly', normalized === 'weekly');
            trendAnalyticsGrid.classList.toggle('trend-layout-monthly', normalized === 'monthly');
        }
        if (hourlyHeatmapCard) {
            hourlyHeatmapCard.classList.toggle('trend-heatmap-card-muted', normalized === 'monthly');
        }
        if (trendCard) {
            trendCard.classList.toggle('is-weekly', normalized === 'weekly');
            trendCard.classList.toggle('is-monthly', normalized === 'monthly');
        }
    }

    function updateWeeklyTrendVisualization(nowMs = Date.now()) {
        if (!weeklyTrendBars || !weeklyTrendSummary || !weeklyTrendBestDay || !trendRangeLabel) return;

        trendMode = normalizeTrendMode(trendMode);
        patternsMode = normalizePatternsMode(patternsMode);
        trendAnchorDate = clampTrendAnchorToToday(trendAnchorDate || new Date(nowMs));
        updatePatternsPanelUi();
        applyTrendLayoutMode(trendMode);
        syncTrendCardHeightToHourlyCard();

        const dayEarningsMap = getEarningsByLocalDayMap();
        const dayStatsMap = getCallStatsByLocalDayMap();
        const today = clampTrendAnchorToToday(new Date(nowMs));

        if (trendMode === 'monthly') {
            weeklyTrendBars.classList.add('hidden');
            if (monthlyTrendCanvas) monthlyTrendCanvas.classList.remove('hidden');

            const monthYear = trendAnchorDate.getFullYear();
            const monthIndex = trendAnchorDate.getMonth();
            const monthStart = new Date(monthYear, monthIndex, 1);
            const daysInMonth = new Date(monthYear, monthIndex + 1, 0).getDate();
            const firstWeekday = (monthStart.getDay() + 6) % 7;
            const dailyRows = [];
            let total = 0;
            let activeDays = 0;
            let totalCalls = 0;
            let totalDurationMs = 0;
            let bestDayValue = 0;
            let bestDayDate = null;
            let bestDayCalls = 0;
            let bestDayDurationMs = 0;

            for (let day = 1; day <= daysInMonth; day += 1) {
                const dateObj = new Date(monthStart.getFullYear(), monthStart.getMonth(), day);
                const key = getLocalDateKey(dateObj);
                const earnings = dayEarningsMap.get(key) || 0;
                const stats = dayStatsMap.get(key) || { calls: 0, earnings: 0, durationMs: 0 };
                total += earnings;
                totalCalls += Math.max(0, Number(stats.calls) || 0);
                totalDurationMs += Math.max(0, Number(stats.durationMs) || 0);
                if (earnings > 0) activeDays += 1;
                if (earnings > bestDayValue) {
                    bestDayValue = earnings;
                    bestDayDate = dateObj;
                    bestDayCalls = Math.max(0, Number(stats.calls) || 0);
                    bestDayDurationMs = Math.max(0, Number(stats.durationMs) || 0);
                }
                dailyRows.push({
                    day,
                    dateObj,
                    earnings,
                    callCount: stats.calls || 0,
                    durationMs: Math.max(0, Number(stats.durationMs) || 0)
                });
            }

            const maxDayEarnings = Math.max(1, ...dailyRows.map((entry) => entry.earnings));
            if (monthlyTrendWeekdays) {
                monthlyTrendWeekdays.innerHTML = '';
                const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                weekdayLabels.forEach((label) => {
                    const el = document.createElement('div');
                    el.className = 'monthly-trend-weekday';
                    el.textContent = label;
                    monthlyTrendWeekdays.appendChild(el);
                });
            }
            if (monthlyTrendHeatmap) {
                hideHeatmapHoverTooltip(true);
                monthlyTrendHeatmap.innerHTML = '';
                for (let i = 0; i < firstWeekday; i += 1) {
                    const empty = document.createElement('div');
                    empty.className = 'monthly-trend-cell is-empty';
                    empty.setAttribute('aria-hidden', 'true');
                    monthlyTrendHeatmap.appendChild(empty);
                }

                dailyRows.forEach((entry) => {
                    const intensity = entry.earnings > 0 ? (entry.earnings / maxDayEarnings) : 0;
                    const alpha = entry.earnings > 0 ? (0.12 + (0.58 * intensity)) : 0.06;
                    const cell = document.createElement('div');
                    cell.className = 'monthly-trend-cell';
                    cell.style.background = `rgba(244, 63, 94, ${alpha.toFixed(3)})`;
                    cell.innerHTML = `
                        <span class="monthly-trend-day">${entry.day}</span>
                        <span class="monthly-trend-amount">${formatEarnings(entry.earnings)}</span>
                    `;
                    const tooltip = `${entry.dateObj.toLocaleDateString(DISPLAY_LOCALE)} | ${formatEarnings(entry.earnings)} | ${entry.callCount} call${entry.callCount === 1 ? '' : 's'} | ${formatTime(entry.durationMs)}`;
                    cell.dataset.heatmapTooltip = tooltip;
                    cell.dataset.patternDetailType = 'day';
                    cell.dataset.patternDayStartMs = String(getDayStartMs(entry.dateObj));
                    cell.dataset.patternSourceMode = 'monthly';
                    cell.setAttribute('aria-label', tooltip);
                    monthlyTrendHeatmap.appendChild(cell);
                });
                const usedSlots = firstWeekday + dailyRows.length;
                const trailingEmptySlots = Math.max(0, 42 - usedSlots);
                for (let i = 0; i < trailingEmptySlots; i += 1) {
                    const emptyTail = document.createElement('div');
                    emptyTail.className = 'monthly-trend-cell is-empty';
                    emptyTail.setAttribute('aria-hidden', 'true');
                    monthlyTrendHeatmap.appendChild(emptyTail);
                }
                bindHeatmapTooltipDelegation(monthlyTrendHeatmap);
            }

            const monthLabel = monthStart.toLocaleDateString(DISPLAY_LOCALE, { month: 'long', year: 'numeric' });
            const averagePerActiveDay = activeDays > 0 ? total / activeDays : 0;
            trendRangeLabel.textContent = monthLabel;
            weeklyTrendSummary.textContent = `Monthly earnings in ${monthLabel} | Total ${formatEarnings(total)} across ${activeDays} active day${activeDays === 1 ? '' : 's'}, ${totalCalls} call${totalCalls === 1 ? '' : 's'}, and ${formatTime(totalDurationMs)} of talk time.`;
            if (trendSummaryInline) {
                trendSummaryInline.textContent = `Total ${formatEarnings(total)} | ${activeDays} active | ${totalCalls} calls`;
            }
            if (bestDayDate) {
                weeklyTrendBestDay.innerHTML = [
                    `<span class="trend-insight-chip trend-insight-chip-best">${bestDayDate.toLocaleDateString(DISPLAY_LOCALE, { weekday: 'short', month: 'short', day: 'numeric' })} - ${formatEarnings(bestDayValue)}</span>`,
                    `<span class="trend-insight-chip">${bestDayCalls} call${bestDayCalls === 1 ? '' : 's'} | ${formatTime(bestDayDurationMs)}</span>`,
                    `<span class="trend-insight-chip">${activeDays} active day${activeDays === 1 ? '' : 's'} | Avg ${formatEarnings(averagePerActiveDay)}</span>`
                ].join('');
            } else {
                weeklyTrendBestDay.innerHTML = '<span class="trend-insight-chip trend-insight-chip-empty">No best day yet</span>';
            }

            if (trendPrevBtn) trendPrevBtn.disabled = false;
            if (trendNextBtn) {
                const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
                trendNextBtn.disabled = monthStart.getTime() >= currentMonthStart.getTime();
            }
            return;
        }

        weeklyTrendBars.classList.remove('hidden');
        if (monthlyTrendCanvas) monthlyTrendCanvas.classList.add('hidden');

        const dayMs = 24 * 60 * 60 * 1000;
        const referenceDayStartMs = getDayStartMs(trendAnchorDate);
        const referenceDate = new Date(referenceDayStartMs);
        const mondayOffsetDays = (referenceDate.getDay() + 6) % 7;
        const weekStartMs = referenceDayStartMs - (mondayOffsetDays * dayMs);
        const dayWindow = Array.from({ length: 7 }, (_, index) => {
            const dayStartMs = weekStartMs + (index * dayMs);
            const dayDate = new Date(dayStartMs);
            const key = getLocalDateKey(dayDate);
            const stats = dayStatsMap.get(key) || { calls: 0, earnings: 0, durationMs: 0 };
            return {
                dayStartMs,
                dayDate,
                earnings: dayEarningsMap.get(key) || 0,
                calls: Math.max(0, Number(stats.calls) || 0),
                durationMs: Math.max(0, Number(stats.durationMs) || 0)
            };
        });

        const maxEarnings = Math.max(1, ...dayWindow.map((entry) => entry.earnings));
        hideHeatmapHoverTooltip(true);
        weeklyTrendBars.innerHTML = '';
        dayWindow.forEach((entry) => {
            const intensity = entry.earnings > 0 ? (entry.earnings / maxEarnings) : 0;
            const alpha = entry.earnings > 0 ? (0.12 + (0.58 * intensity)) : 0.06;
            const dayLabel = entry.dayDate.toLocaleDateString(DISPLAY_LOCALE, { weekday: 'short' }).toUpperCase();
            const tooltip = `${entry.dayDate.toLocaleDateString(DISPLAY_LOCALE)} | ${formatEarnings(entry.earnings)} | ${entry.calls} call${entry.calls === 1 ? '' : 's'} | ${formatTime(entry.durationMs)}`;
            const wrapper = document.createElement('div');
            wrapper.className = 'weekly-trend-day';
            wrapper.innerHTML = `
                <div class="weekly-trend-bar" style="background: rgba(244, 63, 94, ${alpha.toFixed(3)})">
                    <span class="weekly-trend-bar-day">${escapeHTML(dayLabel)}</span>
                </div>
                <div class="weekly-trend-day-value">${formatEarnings(entry.earnings)}</div>
            `;
            wrapper.dataset.heatmapTooltip = tooltip;
            wrapper.dataset.patternDetailType = 'day';
            wrapper.dataset.patternDayStartMs = String(entry.dayStartMs);
            wrapper.dataset.patternSourceMode = 'weekly';
            wrapper.setAttribute('aria-label', tooltip);
            weeklyTrendBars.appendChild(wrapper);
        });
        bindHeatmapTooltipDelegation(weeklyTrendBars);

        const bestDay = dayWindow.reduce((best, entry) => (entry.earnings > best.earnings ? entry : best), dayWindow[0] || { earnings: 0, dayDate: trendAnchorDate });
        const bestDayLabel = bestDay.dayDate.toLocaleDateString(DISPLAY_LOCALE, { weekday: 'long', month: 'short', day: 'numeric' });
        const weekTotalCalls = dayWindow.reduce((sum, entry) => sum + entry.calls, 0);
        const weekTotalDurationMs = dayWindow.reduce((sum, entry) => sum + entry.durationMs, 0);
        const activeWeekDays = dayWindow.filter((entry) => entry.earnings > 0 || entry.calls > 0).length;
        const weekTotal = dayWindow.reduce((sum, entry) => sum + entry.earnings, 0);
        const weekAveragePerActiveDay = activeWeekDays > 0 ? weekTotal / activeWeekDays : 0;
        weeklyTrendBestDay.innerHTML = [
            `<span class="trend-insight-chip trend-insight-chip-best">${bestDayLabel} - ${formatEarnings(bestDay.earnings)}</span>`,
            `<span class="trend-insight-chip">${bestDay.calls} call${bestDay.calls === 1 ? '' : 's'} | ${formatTime(bestDay.durationMs)}</span>`,
            `<span class="trend-insight-chip">${activeWeekDays} active day${activeWeekDays === 1 ? '' : 's'} | Avg ${formatEarnings(weekAveragePerActiveDay)}</span>`
        ].join('');
        weeklyTrendSummary.textContent = `Earnings over this 7-day window | Total ${formatEarnings(weekTotal)}, ${weekTotalCalls} call${weekTotalCalls === 1 ? '' : 's'}, and ${formatTime(weekTotalDurationMs)} of talk time.`;
        if (trendSummaryInline) trendSummaryInline.textContent = `7-day total ${formatEarnings(weekTotal)} | ${activeWeekDays} active | ${weekTotalCalls} calls`;

        const rangeStart = dayWindow[0]?.dayDate || trendAnchorDate;
        const rangeEnd = dayWindow[6]?.dayDate || trendAnchorDate;
        trendRangeLabel.textContent = `${rangeStart.toLocaleDateString(DISPLAY_LOCALE, { month: 'short', day: 'numeric' })} - ${rangeEnd.toLocaleDateString(DISPLAY_LOCALE, { month: 'short', day: 'numeric', year: 'numeric' })}`;
        if (trendPrevBtn) trendPrevBtn.disabled = false;
        if (trendNextBtn) {
            const todayStartMs = getDayStartMs(today);
            const todayDate = new Date(todayStartMs);
            const currentWeekStartMs = todayStartMs - (((todayDate.getDay() + 6) % 7) * dayMs);
            trendNextBtn.disabled = weekStartMs >= currentWeekStartMs;
        }
    }
    // Draws the daily goal card. The numbers passed in already include the call that is
    // running right now (if any), so the goal moves while you are on a call.
    // Nothing is saved: the call is only added to the goal when it ends.
    function renderGoalProgress(todaysEarnings, todaysMinutes) {
        const hasAmountGoal = dailyGoal.amount > 0;
        const hasMinutesGoal = dailyGoal.minutes > 0;
        const selectedRateAmount = getSelectedRateAmount();
        const derivedGoalMinutes = hasAmountGoal && selectedRateAmount > 0
            ? Math.ceil(dailyGoal.amount / selectedRateAmount)
            : dailyGoal.minutes;

    if (hasAmountGoal || hasMinutesGoal) {
        const goalSummary = [];
        const ratePerMinute = todaysMinutes > 0 ? todaysEarnings / todaysMinutes : 0;
        const targetMinutes = derivedGoalMinutes;

        if (hasAmountGoal) {
            const remainingAmount = dailyGoal.amount - todaysEarnings;
            if (remainingAmount <= 0) {
                goalEstimateDisplay.textContent = 'Goal reached!';
            } else {
                const minutesNeeded = ratePerMinute > 0 ? (remainingAmount / ratePerMinute).toFixed(0) : '--';
                goalEstimateDisplay.textContent = `${minutesNeeded} mins to goal`;
            }
            goalSummary.push(`$${todaysEarnings.toFixed(2)} / $${dailyGoal.amount.toFixed(2)}`);
        } else {
            const remainingMinutes = targetMinutes - todaysMinutes;
            if (remainingMinutes <= 0) {
                goalEstimateDisplay.textContent = 'Goal reached!';
            } else {
                goalEstimateDisplay.textContent = `${Math.ceil(remainingMinutes)} mins to goal`;
            }
        }

        if (hasMinutesGoal || targetMinutes > 0) {
            goalSummary.push(`${Math.round(todaysMinutes)} / ${targetMinutes} Min`);
        }

        const primaryGoal = hasAmountGoal ? {
            earned: todaysEarnings,
            target: dailyGoal.amount
        } : {
            earned: todaysMinutes,
            target: derivedGoalMinutes
        };
        const progress = primaryGoal.target > 0
            ? Math.min((primaryGoal.earned / primaryGoal.target) * 100, 100)
            : 0;

        goalAmountDisplay.textContent = goalSummary[0] || '$0.00 / $0.00';
        goalMinutesDisplay.textContent = goalSummary[1] || '0 / 0 Min';
        goalProgressBar.style.width = `${progress}%`;
        goalProgressBar.setAttribute('aria-valuenow', String(Math.round(progress)));
        goalProgressText.textContent = `${progress.toFixed(0)}%`;
        if (focusWorkstripGoalBar) focusWorkstripGoalBar.style.width = `${progress}%`;
        if (focusWorkstripGoalProgress) focusWorkstripGoalProgress.textContent = `${progress.toFixed(0)}%`;
        if (focusWorkstripGoalSummary) {
            focusWorkstripGoalSummary.textContent = hasAmountGoal
                ? (goalSummary[0] || '$0.00 / $0.00')
                : (goalSummary[1] || '0 / 0 Min');
        }
    } else {
        goalEstimateDisplay.textContent = 'No goal set';
        goalProgressBar.style.width = '0%';
        goalProgressBar.setAttribute('aria-valuenow', '0');
        goalProgressText.textContent = '0%';
        goalAmountDisplay.textContent = '$0.00 / $0.00';
        goalMinutesDisplay.textContent = '0 / 0 Min';
        if (focusWorkstripGoalBar) focusWorkstripGoalBar.style.width = '0%';
        if (focusWorkstripGoalProgress) focusWorkstripGoalProgress.textContent = '0%';
        if (focusWorkstripGoalSummary) focusWorkstripGoalSummary.textContent = 'No goal set';
    }
    }

    let goalBaseSnapshot = null;

    function getLiveCallGoalExtra() {
        // The timer is stopped just before a call is saved, so a call that is ending is never counted twice.
        if (!liveCallStart || !liveCallTimerId) return { earnings: 0, minutes: 0 };
        const elapsedMs = Math.max(0, Date.now() - liveCallStart);
        return { earnings: calculateEarnings(elapsedMs, currentCallRate), minutes: elapsedMs / 60000 };
    }

    // Called every second during a call.
    function refreshLiveGoalProgress() {
        if (!goalBaseSnapshot || !goalBaseSnapshot.viewingToday || !liveCallStart) return;
        const extra = getLiveCallGoalExtra();
        renderGoalProgress(goalBaseSnapshot.earnings + extra.earnings, goalBaseSnapshot.minutes + extra.minutes);
    }

    function updateStatistics() {
        const now = new Date();
        const nowMs = now.getTime();
        const dayMs = 24 * 60 * 60 * 1000;
        const selectedDate = parseDateInput(statsDatePicker?.value) || new Date(nowMs);
        const selectedDayStartMs = getDayStartMs(selectedDate);
        const selectedDayEndMs = selectedDayStartMs + dayMs;
        const priorDayStartMs = selectedDayStartMs - dayMs;
        const currentDayStartMs = getDayStartMs(now);
        const isViewingToday = selectedDayStartMs === currentDayStartMs;
        const comparisonLabel = isViewingToday ? 'yesterday' : 'the prior day';
        const monthStartMs = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1).getTime();
        const nextMonthStartMs = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1).getTime();

        if (statsSnapshotHeading) {
            statsSnapshotHeading.textContent = isViewingToday
                ? 'Today Snapshot'
                : `${selectedDate.toLocaleDateString(DISPLAY_LOCALE, { month: 'short', day: 'numeric', year: 'numeric' })} Snapshot`;
        }
        if (todayEarningsTitleDisplay) {
            const earningsTitle = isViewingToday ? "Today's Earnings" : 'Selected Day Earnings';
            todayEarningsTitleDisplay.innerHTML = `<i class="fas fa-chart-line mr-2"></i>${earningsTitle}`;
        }

        let todaysEarnings = 0;
        let todaysDuration = 0;
        let todaysCount = 0;

        let yesterdaysEarnings = 0;
        let yesterdaysDuration = 0;
        let yesterdaysCount = 0;

        let firstHalfEarnings = 0;
        let secondHalfEarnings = 0;

        let currentCycle = null;
        let cycleStartMs = 0;
        let cycleEndMs = 0;
        let cycleEarnings = 0;
        let cycleCallCount = 0;

        const cycleContext = getPaymentCyclesTimelineContext(nowMs);
        const scopedRateNames = getPaymentCycleScopeNames(paymentCycles);
        if (paymentCyclesEnabled && cycleContext.normalized.length > 0) {
            currentCycle = cycleContext.current;
            if (currentCycle) {
                cycleStartMs = currentCycle._startMs;
                cycleEndMs = currentCycle._endMs;
            }
        }

        for (let i = 0; i < calls.length; i += 1) {
            const call = calls[i];
            const startMs = getCallStartMs(call);
            const earned = Number(call.earned) || 0;
            const duration = Number(call.duration) || 0;

            if (startMs >= selectedDayStartMs && startMs < selectedDayEndMs) {
                todaysEarnings += earned;
                todaysDuration += duration;
                todaysCount += 1;
            } else if (startMs >= priorDayStartMs && startMs < selectedDayStartMs) {
                yesterdaysEarnings += earned;
                yesterdaysDuration += duration;
                yesterdaysCount += 1;
            }

            if (startMs >= monthStartMs && startMs < nextMonthStartMs) {
                const day = new Date(startMs).getDate();
                if (day <= 15) firstHalfEarnings += earned;
                else secondHalfEarnings += earned;
            }

            if (currentCycle && startMs >= cycleStartMs && startMs <= cycleEndMs && callBelongsToPaymentCycleScope(call, '', scopedRateNames)) {
                cycleEarnings += earned;
                cycleCallCount += 1;
            }
        }

        const sumCycleEarnings = (cycle, endMsOverride = null) => {
            if (!cycle) return 0;
            const windowEndMs = Number.isFinite(endMsOverride)
                ? Math.min(endMsOverride, cycle._endMs)
                : cycle._endMs;
            let total = 0;
            for (let i = 0; i < calls.length; i += 1) {
                const callStartMs = getCallStartMs(calls[i]);
                if (callStartMs >= cycle._startMs && callStartMs <= windowEndMs && callBelongsToPaymentCycleScope(calls[i], '', scopedRateNames)) {
                    total += Number(calls[i].earned) || 0;
                }
            }
            return total;
        };

        const todaysMinutes = todaysDuration / (1000 * 60);
        const yesterdaysMinutes = yesterdaysDuration / (1000 * 60);

        todayEarningsDisplay.textContent = formatEarnings(todaysEarnings);

        const todaysAvgDuration = todaysCount > 0 ? (todaysDuration / todaysCount) : 0;
        const yesterdaysAvgDuration = yesterdaysCount > 0 ? (yesterdaysDuration / yesterdaysCount) : 0;

        if (todaysCount > 0) {
            avgDurationDisplay.textContent = formatTime(todaysAvgDuration);
        } else {
            avgDurationDisplay.textContent = '00:00:00';
        }

        if (avgDurationDeltaDisplay) {
            if (todaysCount === 0 && yesterdaysCount === 0) {
                avgDurationDeltaDisplay.textContent = `Compared with ${comparisonLabel}: no baseline yet`;
                applyDeltaTone(avgDurationDeltaDisplay, 0);
            } else {
                const avgDurationDelta = todaysAvgDuration - yesterdaysAvgDuration;
                avgDurationDeltaDisplay.textContent = `Compared with ${comparisonLabel}: ${formatSupportiveDurationDelta(avgDurationDelta)}`;
                applyDeltaTone(avgDurationDeltaDisplay, avgDurationDelta);
            }
        }

        if (todayEarningsDeltaDisplay) {
            const earningsDelta = todaysEarnings - yesterdaysEarnings;
            if (todaysEarnings === 0 && yesterdaysEarnings === 0) {
                todayEarningsDeltaDisplay.textContent = `Compared with ${comparisonLabel}: no baseline yet`;
                applyDeltaTone(todayEarningsDeltaDisplay, 0);
            } else if (yesterdaysEarnings === 0 && todaysEarnings > 0) {
                todayEarningsDeltaDisplay.textContent = `Compared with ${comparisonLabel}: first active day (+${formatEarnings(todaysEarnings)})`;
                applyDeltaTone(todayEarningsDeltaDisplay, todaysEarnings);
            } else {
                todayEarningsDeltaDisplay.textContent = `Compared with ${comparisonLabel}: ${formatSupportiveCurrencyDelta(earningsDelta)}`;
                applyDeltaTone(todayEarningsDeltaDisplay, earningsDelta);
            }
        }

        const hasAmountGoal = dailyGoal.amount > 0;
        const hasMinutesGoal = dailyGoal.minutes > 0;
        const selectedRateAmount = getSelectedRateAmount();
        const derivedGoalMinutes = hasAmountGoal && selectedRateAmount > 0
            ? Math.ceil(dailyGoal.amount / selectedRateAmount)
            : dailyGoal.minutes;
        goalBaseSnapshot = { earnings: todaysEarnings, minutes: todaysMinutes, viewingToday: isViewingToday };
        const liveExtra = isViewingToday ? getLiveCallGoalExtra() : { earnings: 0, minutes: 0 };
        renderGoalProgress(todaysEarnings + liveExtra.earnings, todaysMinutes + liveExtra.minutes);

        if (goalEstimateDeltaDisplay) {
            if (hasAmountGoal || hasMinutesGoal) {
                const goalTarget = hasAmountGoal ? dailyGoal.amount : derivedGoalMinutes;
                if (goalTarget > 0) {
                    const todayProgressValue = hasAmountGoal ? todaysEarnings : todaysMinutes;
                    const yesterdayProgressValue = hasAmountGoal ? yesterdaysEarnings : yesterdaysMinutes;
                    const todayPct = Math.min((todayProgressValue / goalTarget) * 100, 100);
                    const yesterdayPct = Math.min((yesterdayProgressValue / goalTarget) * 100, 100);
                    const paceDeltaPct = todayPct - yesterdayPct;
                    goalEstimateDeltaDisplay.textContent = `Pace compared with ${comparisonLabel}: ${formatSupportivePercentDelta(paceDeltaPct)}`;
                    applyDeltaTone(goalEstimateDeltaDisplay, paceDeltaPct);
                } else {
                    goalEstimateDeltaDisplay.textContent = `Pace compared with ${comparisonLabel}: no baseline yet`;
                    applyDeltaTone(goalEstimateDeltaDisplay, 0);
                }
            } else {
                goalEstimateDeltaDisplay.textContent = `Pace compared with ${comparisonLabel}: no baseline yet`;
                applyDeltaTone(goalEstimateDeltaDisplay, 0);
            }
        }

        const monthlyEarnings = firstHalfEarnings + secondHalfEarnings;

        firstHalfEarningsDisplay.textContent = formatEarnings(firstHalfEarnings);
        secondHalfEarningsDisplay.textContent = formatEarnings(secondHalfEarnings);
        monthlyTotalEarningsDisplay.textContent = formatEarnings(monthlyEarnings);

        const nearestPayCycle = cycleContext.closestUpcomingPayCycle || cycleContext.next || null;
        const hasUpcomingPay = !!(nearestPayCycle && Number.isFinite(nearestPayCycle._payMs));
        const daysUntilNearestPay = hasUpcomingPay
            ? Math.max(0, Math.ceil((nearestPayCycle._payMs - nowMs) / dayMs))
            : null;

        const endedCycles = cycleContext.normalized.filter((cycle) => cycle._endMs < nowMs);
        const lastClosedCycle = endedCycles.length ? endedCycles[endedCycles.length - 1] : null;
        const lastClosedCycleEarnings = sumCycleEarnings(lastClosedCycle);

        let previousCycle = null;
        if (currentCycle) {
            const currentIndex = cycleContext.normalized.findIndex((cycle) => (
                cycle._startMs === currentCycle._startMs
                && cycle._endMs === currentCycle._endMs
                && cycle._payMs === currentCycle._payMs
            ));
            if (currentIndex > 0) {
                previousCycle = cycleContext.normalized[currentIndex - 1];
            }
        }
        const previousCycleEarnings = sumCycleEarnings(previousCycle);
        renderRateCycleCards(nowMs);
        if (cyclePreviousPayDayDisplay) {
            // Shows when the previous (or last closed) cycle is paid, and how much that payday brings.
            const payDayCycle = currentCycle ? previousCycle : lastClosedCycle;
            const payDayAmount = currentCycle ? previousCycleEarnings : lastClosedCycleEarnings;
            const payDayLine = paymentCyclesEnabled && payDayCycle ? formatCyclePayDayLine(payDayCycle, payDayAmount, nowMs) : '';
            cyclePreviousPayDayDisplay.textContent = payDayLine;
            cyclePreviousPayDayDisplay.classList.toggle('hidden', !payDayLine);
        }

        if (currentCycle) {
            cycleEarningsDisplay.textContent = formatEarnings(cycleEarnings);
            cycleStartDateDisplay.textContent = formatDate(currentCycle.startDate);
            cycleEndDateDisplay.textContent = formatDate(currentCycle.endDate);

            const daysLeft = Math.max(0, Math.ceil((currentCycle._endMs - nowMs) / dayMs));
            // Today counts as a day of the cycle, so 1 means "today is the last day".
            daysUntilEndDisplay.textContent = daysLeft <= 1 ? 'Last day (today)' : `${daysLeft} days`;

            const cycleDurationMs = Math.max(dayMs, (currentCycle._endMs - currentCycle._startMs) + 1);
            const elapsedMs = Math.max(0, Math.min(cycleDurationMs, nowMs - currentCycle._startMs));
            const cycleProgressPct = (elapsedMs / cycleDurationMs) * 100;

            if (cycleStateChipDisplay) cycleStateChipDisplay.textContent = 'Active';
            if (cycleProgressBarDisplay) cycleProgressBarDisplay.style.width = `${cycleProgressPct.toFixed(1)}%`;
            if (cycleProgressMetaDisplay) {
                cycleProgressMetaDisplay.textContent = daysLeft <= 1
                    ? 'Last day of this cycle | a new cycle starts tomorrow'
                    : `${cycleProgressPct.toFixed(0)}% elapsed | ${daysLeft} days left`;
            }
            if (cycleEarningsMetaDisplay) {
                cycleEarningsMetaDisplay.textContent = `${cycleCallCount} call${cycleCallCount === 1 ? '' : 's'} in current cycle`;
            }
            if (cycleEarningsTrendDisplay) {
                if (previousCycle) {
                    const cycleDelta = cycleEarnings - previousCycleEarnings;
                    cycleEarningsTrendDisplay.textContent = `Compared with previous cycle: ${formatSupportiveCurrencyDelta(cycleDelta)}`;
                    applyDeltaTone(cycleEarningsTrendDisplay, cycleDelta);
                } else {
                    cycleEarningsTrendDisplay.textContent = 'No previous cycle to compare yet.';
                    applyDeltaTone(cycleEarningsTrendDisplay, 0);
                }
            }
        } else if (paymentCyclesEnabled) {
            cycleEarningsDisplay.textContent = '$0.00';
            cycleStartDateDisplay.textContent = '--';
            cycleEndDateDisplay.textContent = '--';
            daysUntilEndDisplay.textContent = '--';

            if (cycleStateChipDisplay) {
                cycleStateChipDisplay.textContent = cycleContext.next ? 'Upcoming' : 'No cycle';
            }
            if (cycleProgressBarDisplay) cycleProgressBarDisplay.style.width = '0%';
            if (cycleProgressMetaDisplay) {
                if (cycleContext.next) {
                    const daysUntilNextStart = Math.max(0, Math.ceil((cycleContext.next._startMs - nowMs) / dayMs));
                    cycleProgressMetaDisplay.textContent = `Starts in ${daysUntilNextStart} day${daysUntilNextStart === 1 ? '' : 's'}`;
                } else {
                    cycleProgressMetaDisplay.textContent = 'No active cycle.';
                }
            }
            if (cycleEarningsMetaDisplay) {
                cycleEarningsMetaDisplay.textContent = 'No active cycle yet.';
            }
            if (cycleEarningsTrendDisplay) {
                if (lastClosedCycle) {
                    cycleEarningsTrendDisplay.textContent = `Last closed cycle: ${formatEarnings(lastClosedCycleEarnings)}`;
                } else {
                    cycleEarningsTrendDisplay.textContent = '--';
                }
                applyDeltaTone(cycleEarningsTrendDisplay, 0);
            }
        }

        if (!paymentCyclesEnabled) {
            if (cycleStateChipDisplay) cycleStateChipDisplay.textContent = '--';
            if (cycleProgressBarDisplay) cycleProgressBarDisplay.style.width = '0%';
            if (cycleProgressMetaDisplay) cycleProgressMetaDisplay.textContent = '--';
            if (cycleEarningsMetaDisplay) cycleEarningsMetaDisplay.textContent = '--';
            if (cycleEarningsTrendDisplay) {
                cycleEarningsTrendDisplay.textContent = '--';
                applyDeltaTone(cycleEarningsTrendDisplay, 0);
            }
            payDateDisplay.textContent = '--';
            daysUntilPayDisplay.textContent = '--';
            if (payCountdownHeadlineDisplay) payCountdownHeadlineDisplay.textContent = 'Pay in --';
            if (nextPayCycleContextDisplay) nextPayCycleContextDisplay.textContent = '--';
            if (nextPayAmountDisplay) nextPayAmountDisplay.textContent = '--';
        } else {
            // The expected payout is everything earned in the cycle that this pay date pays.
            if (nextPayAmountDisplay) nextPayAmountDisplay.textContent = hasUpcomingPay ? formatEarnings(sumCycleEarnings(nearestPayCycle)) : '--';
            payDateDisplay.textContent = hasUpcomingPay ? formatDate(nearestPayCycle.payDate) : '--';
            daysUntilPayDisplay.textContent = daysUntilNearestPay === null
                ? '--'
                : `${daysUntilNearestPay} day${daysUntilNearestPay === 1 ? '' : 's'}`;

            if (payCountdownHeadlineDisplay) {
                if (daysUntilNearestPay === null) {
                    payCountdownHeadlineDisplay.textContent = 'Pay in --';
                } else if (daysUntilNearestPay === 0) {
                    payCountdownHeadlineDisplay.textContent = 'Pay today';
                } else {
                    payCountdownHeadlineDisplay.textContent = `Pay in ${daysUntilNearestPay} day${daysUntilNearestPay === 1 ? '' : 's'}`;
                }
            }

            if (nextPayCycleContextDisplay) {
                if (!hasUpcomingPay) {
                    nextPayCycleContextDisplay.textContent = 'No upcoming pay date.';
                } else {
                    const isCurrentCyclePay = currentCycle
                        && nearestPayCycle._startMs === currentCycle._startMs
                        && nearestPayCycle._endMs === currentCycle._endMs;
                    const payCycleEnded = Number.isFinite(nearestPayCycle._endMs) && nearestPayCycle._endMs < nowMs;
                    nextPayCycleContextDisplay.textContent = isCurrentCyclePay
                        ? 'Payout tied to the active cycle'
                        : (payCycleEnded ? 'Closest pending payout from a previous cycle' : 'Closest upcoming payout');
                }
            }
        }

        renderPaymentCyclesCurrentSummary(nowMs);
        updateWorkRhythmInsights(nowMs);
        updateHourlyHeatmap(nowMs);
        updateWeeklyTrendVisualization(nowMs);
        updateRpgProgress();
        refreshPatternsDetailModalIfOpen();
        queueWorkstripSync();
        scheduleStorageInfoRefresh();
    }
    // Time zone helpers
    function getUserTimeZone() {
        const tz = appStorage.getItem('timeZone');
        if (tz && tz.length > 0) return tz;
        // Explicit fallback to the browser time zone to avoid passing undefined to Intl
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    }

    function setUserTimeZone(tz) {
        if (!tz) {
            pendingStorageWrites.delete('timeZone');
            appStorage.removeItem('timeZone');
        } else {
            queueStorageWrite('timeZone', tz);
        }
    }

    function populateTimeZones() {
        if (!tzSelect) return;
        tzSelect.innerHTML = '';
        const userTz = getUserTimeZone();
        const options = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [];
        options.forEach(tz => {
            const option = document.createElement('option');
            option.value = tz;
            option.textContent = tz;
            if (tz === userTz) option.selected = true;
            tzSelect.appendChild(option);
        });
        if (!userTz && tzSelect.options.length > 0) {
            const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const match = [...tzSelect.options].find(opt => opt.value === browserTz);
            if (match) match.selected = true;
        }
    }

    function updateLocalTime() {
        const tz = getUserTimeZone();
        if (cachedTimeZoneFormatters.tz !== tz) {
            cachedTimeZoneFormatters = {
                tz,
                time: new Intl.DateTimeFormat('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    timeZone: tz
                }),
                date: new Intl.DateTimeFormat('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    timeZone: tz
                })
            };
        }
        const now = new Date();
        const timeString = cachedTimeZoneFormatters.time.format(now);
        const dateString = cachedTimeZoneFormatters.date.format(now);
        const resolvedTz = tz || Intl.DateTimeFormat().resolvedOptions().timeZone;
        [localTimeDisplay, mobileLocalTimeDisplay].filter(Boolean).forEach((el) => {
            el.textContent = `${dateString} ${timeString}`;
        });
        [userTimeZoneDisplay, mobileUserTimeZoneDisplay].filter(Boolean).forEach((el) => {
            el.textContent = resolvedTz;
        });
    }

    function formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString(DISPLAY_LOCALE);
    }

    function loadActiveResources() {
        try {
            const raw = JSON.parse(appStorage.getItem(RESOURCES_ACTIVE_KEY) || '[]');
            if (!Array.isArray(raw)) return [];
            const validIds = new Set(RESOURCE_DEFINITIONS.map((resource) => resource.id));
            return raw.filter((id) => validIds.has(id));
        } catch {
            return [];
        }
    }

    function loadAddressLookupHistory() {
        try {
            const raw = JSON.parse(appStorage.getItem(ADDRESS_LOOKUP_HISTORY_KEY) || '[]');
            return Array.isArray(raw) ? raw.slice(0, 8).map((item) => normalizeSearchText(item)).filter(Boolean) : [];
        } catch {
            return [];
        }
    }

    function loadTermAssistantRecents() {
        try {
            const raw = JSON.parse(appStorage.getItem(TERM_ASSISTANT_RECENTS_KEY) || '[]');
            if (!Array.isArray(raw)) return [];
            return raw.slice(0, 10).map((item) => ({
                query: String(item?.query || '').trim(),
                sourceLang: item?.sourceLang || 'en',
                targetLang: item?.targetLang || 'es',
                count: Number(item?.count || 1),
                lastUsedAt: Number(item?.lastUsedAt || Date.now())
            })).filter((item) => item.query);
        } catch {
            return [];
        }
    }

    function saveActiveResources() {
        try {
            appStorage.setItem(RESOURCES_ACTIVE_KEY, JSON.stringify(activeResourceIds));
        } catch {}
    }

    function saveTermAssistantRecents() {
        try {
            appStorage.setItem(TERM_ASSISTANT_RECENTS_KEY, JSON.stringify(termAssistantState.frequentLookups.slice(0, 10)));
        } catch {}
    }

    function saveAddressLookupHistory() {
        try {
            appStorage.setItem(ADDRESS_LOOKUP_HISTORY_KEY, JSON.stringify(zipLookupState.recentQueries.slice(0, 8)));
        } catch {}
    }

    function pushAddressLookupHistory(query) {
        const normalized = normalizeSearchText(query);
        if (!normalized) return;
        zipLookupState.recentQueries = [
            normalized,
            ...zipLookupState.recentQueries.filter((item) => item.toLowerCase() !== normalized.toLowerCase())
        ].slice(0, 8);
        saveAddressLookupHistory();
    }

    function pushRecentTermLookup(entry) {
        if (!entry?.query) return;
        const normalizedQuery = String(entry.query).trim();
        const now = Date.now();
        const existing = termAssistantState.frequentLookups.find((item) => item.query === normalizedQuery && item.sourceLang === entry.sourceLang && item.targetLang === entry.targetLang);
        if (existing) {
            existing.count += 1;
            existing.lastUsedAt = now;
        } else {
            termAssistantState.frequentLookups.push({
                query: normalizedQuery,
                sourceLang: entry.sourceLang,
                targetLang: entry.targetLang,
                count: 1,
                lastUsedAt: now
            });
        }
        termAssistantState.frequentLookups.sort((a, b) => {
            if (b.count !== a.count) return b.count - a.count;
            return b.lastUsedAt - a.lastUsedAt;
        });
        termAssistantState.frequentLookups = termAssistantState.frequentLookups.slice(0, 10);
        saveTermAssistantRecents();
    }

    function getResourceDefinition(resourceId) {
        return RESOURCE_DEFINITIONS.find((resource) => resource.id === resourceId) || null;
    }

    function isResourceActive(resourceId) {
        return activeResourceIds.includes(resourceId);
    }

    function toggleResourceActive(resourceId) {
        if (!getResourceDefinition(resourceId)) return;
        if (isResourceActive(resourceId)) {
            activeResourceIds = activeResourceIds.filter((id) => id !== resourceId);
        } else {
            activeResourceIds = [...activeResourceIds, resourceId];
        }
        saveActiveResources();
        renderResourcesView();
    }

    function renderResourcesCatalog() {
        if (!resourcesCatalog) return;
        resourcesCatalog.innerHTML = RESOURCE_DEFINITIONS.map((resource) => {
            const active = isResourceActive(resource.id);
            const openLabel = resource.embedMode === 'external_only' ? 'Open tool' : 'Open externally';
            return `
                <article class="settings-section-card resources-card ${active ? 'is-active' : ''}" data-resource-card="${escapeHTML(resource.id)}">
                    <div class="resources-card-topline">
                        <span class="resources-card-badge">${escapeHTML(resource.badge)}</span>
                        <span class="resources-card-state">${active ? 'Active' : 'Hidden'}</span>
                    </div>
                    <h3 class="resources-card-title">${escapeHTML(resource.title)}</h3>
                    <p class="resources-card-description">${escapeHTML(resource.description)}</p>
                    <div class="resources-card-footer">
                        <button type="button" class="resources-card-toggle ${active ? 'is-active' : ''}" data-resource-toggle="${escapeHTML(resource.id)}">
                            ${active ? 'Hide from workspace' : 'Show in workspace'}
                        </button>
                        <button type="button" class="resources-card-link" data-resource-open="${escapeHTML(resource.id)}">${openLabel}</button>
                    </div>
                </article>
            `;
        }).join('');
    }

    function refreshScaledResourceEmbeds() {
        if (!resourcesActiveGrid) return;
        resourcesActiveGrid.querySelectorAll('[data-embed-mode="scaled"]').forEach((wrap) => {
            const baseWidth = Number(wrap.dataset.embedBaseWidth) || 1180;
            const baseHeight = Number(wrap.dataset.embedBaseHeight) || 920;
            const availableWidth = Math.max(wrap.clientWidth || 0, 1);
            const scale = Math.min(availableWidth / baseWidth, 1);
            wrap.style.setProperty('--resource-embed-base-width', `${baseWidth}px`);
            wrap.style.setProperty('--resource-embed-base-height', `${baseHeight}px`);
            wrap.style.setProperty('--resource-embed-scale', `${scale}`);
            wrap.style.height = `${Math.max(Math.round(baseHeight * scale), 460)}px`;
        });
    }

    function renderZipLookupPanel() {
        const buttonLabel = zipLookupState.loading ? 'Searching...' : 'Search';
        const suggestions = Array.isArray(zipLookupState.suggestions) ? zipLookupState.suggestions : [];
        const resultCards = Array.isArray(zipLookupState.resultCards) ? zipLookupState.resultCards : [];
        const recentQueries = Array.isArray(zipLookupState.recentQueries) ? zipLookupState.recentQueries : [];
        return `
            <div class="zip-resource-workspace">
                <form class="zip-resource-form zip-resource-form-single" data-smart-address-form>
                    <div class="zip-resource-form-title">ZIP, address, city, or state</div>
                    <div class="zip-resource-form-copy">One search bar for U.S. lookups.</div>
                    <div class="zip-resource-toolbar">
                        <div class="zip-resource-detected">Detected intent: <span>${escapeHTML(detectLookupIntent(zipLookupState.query))}</span></div>
                    </div>
                    <div class="zip-resource-input-row">
                        <input id="zip-resource-smart-input" class="zip-resource-input" name="smart_query" type="text" autocomplete="off" placeholder="e.g. 90210, Beverly Hills CA, 435 W..., 4600 Silver Hill Rd" value="${escapeHTML(zipLookupState.query)}">
                        <button type="submit" class="zip-resource-submit">${buttonLabel}</button>
                    </div>
                    ${zipLookupState.suggestionsLoading ? '<div class="zip-resource-inline-note">Looking for likely matches...</div>' : ''}
                    ${suggestions.length ? `
                        <div class="zip-resource-suggestions">
                            ${suggestions.map((item, index) => `
                                <button type="button" class="zip-resource-suggestion" data-smart-suggestion-index="${index}">
                                    ${item.intent ? `<span class="zip-resource-suggestion-badge">${escapeHTML(item.intent)}</span>` : ''}
                                    <span class="zip-resource-suggestion-main">${escapeHTML(item.title || '--')}</span>
                                    <span class="zip-resource-suggestion-meta">${escapeHTML(item.meta || '--')}</span>
                                </button>
                            `).join('')}
                        </div>
                    ` : ''}
                    ${recentQueries.length ? `
                        <div class="term-assistant-meta-label">Recent</div>
                        <div class="term-assistant-recents">
                            ${recentQueries.map((item) => `
                                <button type="button" class="term-assistant-recent-chip" data-smart-recent="${escapeHTML(item)}">${escapeHTML(item)}</button>
                            `).join('')}
                        </div>
                    ` : ''}
                    <div class="zip-resource-inline-note">Best with ZIPs, full addresses, or city + state.</div>
                    ${zipLookupState.error ? `<div class="zip-resource-error">${escapeHTML(zipLookupState.error)}</div>` : ''}
                    ${zipLookupState.resultSummary ? `
                        <div class="zip-resource-result-shell">
                            <div class="zip-resource-result-header">
                                <div class="zip-resource-result-title">${escapeHTML(zipLookupState.resultSummary)}</div>
                                <div class="zip-resource-result-badge">${resultCards.length} result${resultCards.length === 1 ? '' : 's'}</div>
                            </div>
                            <div class="zip-resource-result-grid">
                                ${resultCards.map((item, index) => `
                                    <div class="zip-resource-result-card ${index === 0 ? 'is-primary' : ''}">
                                        ${index === 0 ? '<div class="zip-resource-result-flag">Best match</div>' : ''}
                                        <div class="zip-resource-result-main">${escapeHTML(item.title || '--')}</div>
                                        <div class="zip-resource-result-sub">${escapeHTML(item.subtitle || '--')}</div>
                                        <div class="zip-resource-result-meta">${escapeHTML(item.meta || '--')}</div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    <div class="zip-resource-actions">
                        <button type="button" class="resources-panel-btn" data-resource-open="zipcodes">Open full site</button>
                    </div>
                </form>
                <div class="resources-panel-note">Public U.S. data sources.</div>
            </div>
        `;
    }

    function getLanguageLabel(code) {
        return LANGUAGE_OPTIONS.find(([value]) => value === code)?.[1] || code;
    }

    function renderLanguageOptions(selectedCode) {
        return LANGUAGE_OPTIONS.map(([value, label]) => `<option value="${escapeHTML(value)}" ${selectedCode === value ? 'selected' : ''}>${escapeHTML(label)}</option>`).join('');
    }

    function getCachedValue(cache, key) {
        if (!cache.has(key)) return null;
        const value = cache.get(key);
        cache.delete(key);
        cache.set(key, value);
        return value;
    }

    function isAbortLikeError(error) {
        return error?.name === 'AbortError';
    }

    function setCachedValue(cache, key, value, maxSize = 30) {
        if (cache.has(key)) cache.delete(key);
        cache.set(key, value);
        if (cache.size > maxSize) {
            const oldestKey = cache.keys().next().value;
            if (oldestKey !== undefined) cache.delete(oldestKey);
        }
    }

    function captureActiveResourceInputState() {
        const active = document.activeElement;
        if (!(active instanceof HTMLInputElement) && !(active instanceof HTMLTextAreaElement)) return null;
        if (!resourcesActiveGrid?.contains(active)) return null;
        return {
            id: active.id || '',
            value: active.value,
            selectionStart: typeof active.selectionStart === 'number' ? active.selectionStart : null,
            selectionEnd: typeof active.selectionEnd === 'number' ? active.selectionEnd : null
        };
    }

    function restoreActiveResourceInputState(snapshot) {
        if (!snapshot?.id) return;
        const next = document.getElementById(snapshot.id);
        if (!(next instanceof HTMLInputElement) && !(next instanceof HTMLTextAreaElement)) return;
        next.focus({ preventScroll: true });
        if (snapshot.id === 'zip-resource-smart-input') {
            const end = next.value.length;
            try {
                next.setSelectionRange(end, end);
            } catch {}
            return;
        }
        if (next.value === snapshot.value && snapshot.selectionStart !== null && snapshot.selectionEnd !== null) {
            try {
                next.setSelectionRange(snapshot.selectionStart, snapshot.selectionEnd);
            } catch {}
        }
    }

    function renderDefinitionBlock(entry) {
        if (!entry) return '';
        const meta = termAssistantState.definitionMeta || {};
        const phonetic = Array.isArray(entry.phonetics)
            ? entry.phonetics.find((item) => item?.text)?.text || ''
            : '';
        const meanings = Array.isArray(entry.meanings) ? entry.meanings.slice(0, 3) : [];
        return `
            <div class="term-assistant-section">
                <div class="term-assistant-section-title">Meaning</div>
                ${meta.label ? `<div class="term-assistant-definition-context">${escapeHTML(meta.label)}</div>` : ''}
                <div class="term-assistant-definition-head">
                    <div class="term-assistant-definition-word">${escapeHTML(entry.word || '--')}</div>
                    ${phonetic ? `<div class="term-assistant-definition-phonetic">${escapeHTML(phonetic)}</div>` : ''}
                </div>
                <div class="term-assistant-definition-list">
                    ${meanings.map((meaning) => `
                        <div class="term-assistant-definition-card">
                            <div class="term-assistant-definition-pos">${escapeHTML(meaning.partOfSpeech || 'term')}</div>
                            ${(Array.isArray(meaning.definitions) ? meaning.definitions.slice(0, 2) : []).map((definition) => `
                                <div class="term-assistant-definition-item">
                                    <div>${escapeHTML(definition.definition || '--')}</div>
                                    ${definition.example ? `<div class="term-assistant-definition-example">${escapeHTML(definition.example)}</div>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    function createFallbackDefinitionEntry(word, definitions, meta = {}) {
        const safeDefinitions = Array.isArray(definitions) ? definitions.filter(Boolean).slice(0, 3) : [];
        if (!safeDefinitions.length) return null;
        return {
            word,
            phonetics: [],
            meanings: [{
                partOfSpeech: meta.partOfSpeech || 'gloss',
                definitions: safeDefinitions.map((definition) => ({
                    definition: String(definition || '').trim(),
                    example: ''
                }))
            }]
        };
    }

    function getTermAssistantSuggestions() {
        return normalizeTermMatches(
            termAssistantState.translationResult?.matches,
            termAssistantState.sourceLang,
            termAssistantState.targetLang,
            termAssistantState.query
        );
    }

    async function fetchTranslationDataCached(queryValue, sourceLang, targetLang, signal) {
        const normalizedQuery = normalizeSearchText(queryValue);
        if (!normalizedQuery) return null;
        const cacheKey = `${sourceLang}|${targetLang}|${normalizedQuery.toLowerCase()}`;
        let translationData = getCachedValue(TERM_TRANSLATION_CACHE, cacheKey);
        if (translationData) return translationData;
        const translationUrl = new URL('https://api.mymemory.translated.net/get');
        translationUrl.searchParams.set('q', normalizedQuery);
        translationUrl.searchParams.set('langpair', `${sourceLang}|${targetLang}`);
        const response = await fetch(translationUrl.toString(), { signal });
        if (!response.ok) return null;
        translationData = await response.json();
        setCachedValue(TERM_TRANSLATION_CACHE, cacheKey, translationData);
        return translationData;
    }

    async function fetchDictionaryEntryCached(word, signal) {
        const normalizedWord = normalizeSearchText(word).toLowerCase();
        if (!normalizedWord) return null;
        let normalizedDefinition = getCachedValue(TERM_DEFINITION_CACHE, normalizedWord);
        if (normalizedDefinition) return normalizedDefinition;
        const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { signal });
        if (!response.ok) return null;
        const definitionData = await response.json();
        normalizedDefinition = normalizeDictionaryEntry(definitionData);
        if (normalizedDefinition) setCachedValue(TERM_DEFINITION_CACHE, normalizedWord, normalizedDefinition);
        return normalizedDefinition;
    }

    async function fetchSemanticHintsCached(word, signal) {
        const normalizedWord = normalizeSearchText(word).toLowerCase();
        if (!normalizedWord) return [];
        let semanticHints = getCachedValue(TERM_SEMANTIC_CACHE, normalizedWord);
        if (semanticHints) return Array.isArray(semanticHints) ? semanticHints : [];
        const response = await fetch(`https://api.datamuse.com/words?ml=${encodeURIComponent(word)}&max=6`, { signal });
        if (!response.ok) return [];
        const semanticData = await response.json();
        semanticHints = normalizeSemanticHints(semanticData);
        setCachedValue(TERM_SEMANTIC_CACHE, normalizedWord, semanticHints);
        return Array.isArray(semanticHints) ? semanticHints : [];
    }

    function getSelectedTermCandidate(suggestions) {
        if (!Array.isArray(suggestions) || !suggestions.length) return null;
        const safeIndex = Number.isFinite(termAssistantState.selectedCandidateIndex)
            ? Math.max(0, Math.min(termAssistantState.selectedCandidateIndex, suggestions.length - 1))
            : 0;
        return suggestions[safeIndex] || suggestions[0] || null;
    }

    function normalizeComparableText(value) {
        return normalizeSearchText(value)
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function extractMedicalGlossaryAliases(term, aliases = []) {
        const out = new Set((Array.isArray(aliases) ? aliases : []).map((item) => normalizeSearchText(item)).filter(Boolean));
        const normalizedTerm = normalizeSearchText(term);
        if (normalizedTerm) out.add(normalizedTerm);
        const match = normalizedTerm.match(/^(.+?)\s*\((.+)\)$/);
        if (match) {
            const left = normalizeSearchText(match[1]);
            const inside = normalizeSearchText(match[2]);
            if (left) out.add(left);
            if (inside) {
                out.add(inside);
                inside.split('/').map((item) => normalizeSearchText(item)).filter(Boolean).forEach((item) => out.add(item));
            }
        }
        return Array.from(out);
    }

    function buildMedicalGlossaryIndex() {
        if (MEDICAL_GLOSSARY_INDEX.size) return;
        MEDICAL_GLOSSARY_ENTRIES.forEach((entry) => {
            const term = Array.isArray(entry) ? entry[0] : entry?.term;
            const definition = Array.isArray(entry) ? entry[1] : entry?.definition;
            const aliases = extractMedicalGlossaryAliases(term, Array.isArray(entry) ? [] : entry?.aliases);
            if (!term || !definition) return;
            const record = {
                term: normalizeSearchText(term),
                definition: normalizeSearchText(definition),
                aliases
            };
            aliases.forEach((alias) => {
                const key = normalizeComparableText(alias);
                if (key && !MEDICAL_GLOSSARY_INDEX.has(key)) {
                    MEDICAL_GLOSSARY_INDEX.set(key, record);
                }
            });
        });
    }

    function lookupMedicalGlossary(term) {
        buildMedicalGlossaryIndex();
        const key = normalizeComparableText(term);
        if (!key) return null;
        return MEDICAL_GLOSSARY_INDEX.get(key) || null;
    }

    function isMeaninglessGloss(value, comparisonValues = []) {
        const normalized = normalizeComparableText(value);
        if (!normalized) return true;
        return comparisonValues.some((item) => normalizeComparableText(item) === normalized);
    }

    function getTermMeaningCacheKey() {
        const suggestions = getTermAssistantSuggestions();
        const selectedCandidate = getSelectedTermCandidate(suggestions);
        return [
            termAssistantState.sourceLang,
            termAssistantState.targetLang,
            normalizeSearchText(termAssistantState.query).toLowerCase(),
            normalizeSearchText(selectedCandidate?.translation || '').toLowerCase(),
            normalizeSearchText(selectedCandidate?.segment || '').toLowerCase()
        ].join('|');
    }

    async function resolveTermAssistantMeaning({ signal }) {
        const suggestions = getTermAssistantSuggestions();
        const selectedCandidate = getSelectedTermCandidate(suggestions);
        const fallbackHeadline = !isInvalidTranslationText(termAssistantState.translationResult?.responseData?.translatedText, termAssistantState.query)
            ? String(termAssistantState.translationResult?.responseData?.translatedText || '').trim()
            : '';

        let englishTerm = '';
        let contextLabel = '';

        if (termAssistantState.targetLang === 'en') {
            englishTerm = normalizeSearchText(selectedCandidate?.translation || fallbackHeadline || termAssistantState.query);
            contextLabel = selectedCandidate?.translation
                ? `Selected candidate: ${selectedCandidate.translation}`
                : `Meaning of ${termAssistantState.query}`;
        } else if (termAssistantState.sourceLang === 'en') {
            const reverseTranslation = selectedCandidate?.translation
                ? await fetchTranslationDataCached(selectedCandidate.translation, termAssistantState.targetLang, 'en', signal)
                : null;
            const reverseSuggestions = normalizeTermMatches(reverseTranslation?.matches, termAssistantState.targetLang, 'en', selectedCandidate?.translation || '');
            englishTerm = normalizeSearchText(reverseSuggestions[0]?.translation || reverseTranslation?.responseData?.translatedText || termAssistantState.query);
            contextLabel = selectedCandidate?.translation
                ? `Meaning behind ${selectedCandidate.translation}`
                : `Meaning of ${termAssistantState.query}`;
        } else {
            const selectedText = normalizeSearchText(selectedCandidate?.translation || termAssistantState.query);
            const sourceForEnglish = selectedCandidate?.translation ? termAssistantState.targetLang : termAssistantState.sourceLang;
            const englishTranslation = await fetchTranslationDataCached(selectedText, sourceForEnglish, 'en', signal);
            const englishSuggestions = normalizeTermMatches(englishTranslation?.matches, sourceForEnglish, 'en', selectedText);
            englishTerm = normalizeSearchText(englishSuggestions[0]?.translation || englishTranslation?.responseData?.translatedText || selectedText);
            contextLabel = selectedCandidate?.translation
                ? `English gloss for ${selectedCandidate.translation}`
                : `English gloss for ${termAssistantState.query}`;
        }

        let definitionEntry = null;
        let semanticHints = [];
        const glossaryEntry = lookupMedicalGlossary(englishTerm)
            || lookupMedicalGlossary(selectedCandidate?.segment)
            || lookupMedicalGlossary(termAssistantState.query);

        if (glossaryEntry) {
            definitionEntry = createFallbackDefinitionEntry(
                glossaryEntry.term,
                [glossaryEntry.definition],
                { partOfSpeech: 'medical term' }
            );
            return {
                definitionEntry,
                semanticHints: [],
                contextLabel: `Medical glossary: ${glossaryEntry.term}`,
                englishTerm: glossaryEntry.term
            };
        }

        if (englishTerm) {
            definitionEntry = await fetchDictionaryEntryCached(englishTerm, signal);
            semanticHints = await fetchSemanticHintsCached(englishTerm, signal);
        }

        if (!definitionEntry) {
            const comparisonValues = [
                termAssistantState.query,
                selectedCandidate?.translation,
                selectedCandidate?.segment
            ];
            const fallbackDefinitions = [];
            if (englishTerm && !isMeaninglessGloss(englishTerm, comparisonValues)) {
                fallbackDefinitions.push(`English gloss: ${englishTerm}`);
            }
            if (selectedCandidate?.segment && selectedCandidate.segment !== selectedCandidate.translation) {
                fallbackDefinitions.push(`Source phrase: ${selectedCandidate.segment}`);
            }
            if (selectedCandidate?.subject && selectedCandidate.subject !== 'All') {
                fallbackDefinitions.push(`Context: ${selectedCandidate.subject}`);
            }
            definitionEntry = createFallbackDefinitionEntry(
                englishTerm || selectedCandidate?.translation || termAssistantState.query || 'term',
                fallbackDefinitions,
                { partOfSpeech: 'note' }
            );
        }

        return {
            definitionEntry,
            semanticHints,
            contextLabel,
            englishTerm
        };
    }

    function renderTermAssistantPanel() {
        const suggestions = getTermAssistantSuggestions();
        const fallbackHeadline = !isInvalidTranslationText(termAssistantState.translationResult?.responseData?.translatedText, termAssistantState.query)
            ? String(termAssistantState.translationResult?.responseData?.translatedText || '').trim()
            : '';
        const selectedCandidate = getSelectedTermCandidate(suggestions);
        const headline = selectedCandidate?.translation || suggestions[0]?.translation || fallbackHeadline || '';
        const shouldShowMeaning = !!termAssistantState.definitionResult;
        return `
            <div class="term-assistant-workspace">
                <form class="term-assistant-search" data-term-assistant-form>
                    <div class="term-assistant-query-row">
                        <div class="term-assistant-control term-assistant-control-query">
                            <label class="zip-resource-label" for="term-assistant-query">Term or phrase</label>
                            <input id="term-assistant-query" class="zip-resource-input" name="query" type="text" autocomplete="off" placeholder="e.g. deductible, onset, claim number" value="${escapeHTML(termAssistantState.query)}">
                        </div>
                    </div>
                    <div class="term-assistant-controls">
                        <div class="term-assistant-direction">
                            <div class="term-assistant-control">
                                <label class="zip-resource-label" for="term-assistant-source">From</label>
                                <select id="term-assistant-source" class="zip-resource-input" name="source">
                                    ${renderLanguageOptions(termAssistantState.sourceLang)}
                                </select>
                            </div>
                            <div class="term-assistant-control">
                                <label class="zip-resource-label" for="term-assistant-target">To</label>
                                <select id="term-assistant-target" class="zip-resource-input" name="target">
                                    ${renderLanguageOptions(termAssistantState.targetLang)}
                                </select>
                            </div>
                        </div>
                        <div class="term-assistant-primary-actions">
                            <button type="button" class="resources-panel-btn term-assistant-swap-btn" data-term-swap>Swap</button>
                            <button type="submit" class="zip-resource-submit term-assistant-submit">${termAssistantState.loading ? 'Searching...' : 'Search term'}</button>
                        </div>
                    </div>
                </form>
                <div class="term-assistant-meta">
                    <div class="term-assistant-meta-copy">Translate terms fast across many languages.</div>
                    ${termAssistantState.frequentLookups.length ? `
                        <div class="term-assistant-meta-label">Most searched</div>
                        <div class="term-assistant-recents">
                            ${termAssistantState.frequentLookups.map((item) => `
                                <button type="button" class="term-assistant-recent-chip" data-term-recent="${escapeHTML(item.query)}" data-term-source="${escapeHTML(item.sourceLang)}" data-term-target="${escapeHTML(item.targetLang)}">
                                    ${escapeHTML(item.query)} <span>${item.count}x · ${escapeHTML(getLanguageLabel(item.sourceLang))} -> ${escapeHTML(getLanguageLabel(item.targetLang))}</span>
                                </button>
                            `).join('')}
                        </div>
                    ` : ''}
                    ${termAssistantState.semanticHints.length ? `
                        <div class="term-assistant-meta-label">Related</div>
                        <div class="term-assistant-recents">
                            ${termAssistantState.semanticHints.map((item) => `
                                <button type="button" class="term-assistant-recent-chip" data-term-recent="${escapeHTML(item)}" data-term-source="en" data-term-target="${escapeHTML(termAssistantState.targetLang)}">
                                    ${escapeHTML(item)}
                                </button>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                ${termAssistantState.error ? `<div class="zip-resource-error">${escapeHTML(termAssistantState.error)}</div>` : ''}
                ${headline ? `
                    <div class="term-assistant-results">
                        <div class="term-assistant-headline">
                            <div>
                                <div class="term-assistant-headline-label">Best candidate</div>
                                <div class="term-assistant-headline-value">${escapeHTML(headline)}</div>
                            </div>
                            <div class="term-assistant-headline-actions">
                                <div class="term-assistant-headline-badge">${escapeHTML(getLanguageLabel(termAssistantState.sourceLang))} -> ${escapeHTML(getLanguageLabel(termAssistantState.targetLang))}</div>
                            </div>
                        </div>
                        <div class="term-assistant-grid ${shouldShowMeaning ? '' : 'is-single-column'}">
                            <div class="term-assistant-section">
                                <div class="term-assistant-section-title">Translation candidates</div>
                                <div class="term-assistant-candidates">
                                    ${suggestions.length ? suggestions.map((item, index) => `
                                        <button type="button" class="term-assistant-candidate ${selectedCandidate === item ? 'is-active' : ''}" data-term-candidate-index="${index}">
                                            <div class="term-assistant-candidate-row">
                                                <div class="term-assistant-candidate-main">${escapeHTML(item.translation)}</div>
                                            </div>
                                            <div class="term-assistant-candidate-meta">${escapeHTML(item.segment)}${item.subject && item.subject !== 'All' ? ` · ${escapeHTML(item.subject)}` : ''}${item.usageCount ? ` · used ${item.usageCount}x` : ''} | ${Math.min(99, Math.round((item.quality || 0) * 100))}%</div>
                                        </button>
                                    `).join('') : '<div class="term-assistant-empty">No strong candidate terms were returned for this query.</div>'}
                                </div>
                            </div>
                            ${shouldShowMeaning ? renderDefinitionBlock(termAssistantState.definitionResult) : ''}
                        </div>
                    </div>
                ` : '<div class="term-assistant-empty term-assistant-empty-shell">Search a term to see translations and quick meaning support.</div>'}
                <div class="resources-panel-note">Public translation and dictionary sources.</div>
            </div>
        `;
    }

    function buildZipResultCards(data) {
        const places = Array.isArray(data?.places) ? data.places : [];
        return places.map((place) => ({
            title: `ZIP ${data['post code'] || '--'} · ${place['place name'] || '--'}`,
            subtitle: `${place.state || '--'} (${place['state abbreviation'] || '--'})`,
            meta: `Lat ${place.latitude || '--'} | Lon ${place.longitude || '--'}`
        }));
    }

    function buildPlaceResultCards(data) {
        const places = Array.isArray(data?.places) ? data.places : [];
        return places.map((place) => ({
            title: `${place['place name'] || '--'} · ZIP ${place['post code'] || '--'}`,
            subtitle: `${place.state || '--'} (${place['state abbreviation'] || '--'})`,
            meta: 'United States'
        }));
    }

    function buildAddressResultCards(matches) {
        return (Array.isArray(matches) ? matches : []).map((match) => {
            const address = match?.address || {};
            const city = address.city || address.town || address.village || address.hamlet || address.county || '--';
            return {
                title: trimUsCountrySuffix(match?.display_name || '--'),
                subtitle: `ZIP ${address.postcode || '--'} | ${city}, ${address.state || '--'}`,
                meta: `Lat ${String(match?.lat ?? '--')} | Lon ${String(match?.lon ?? '--')}`
            };
        });
    }

    async function lookupZipQuery(rawQuery, signal) {
        const normalizedZip = normalizeSearchText(rawQuery);
        const response = await fetch(`https://api.zippopotam.us/us/${encodeURIComponent(normalizedZip)}`, { signal });
        if (!response.ok) {
            throw new Error(response.status === 404 ? 'No result found for that ZIP code.' : 'ZIP lookup could not be completed right now.');
        }
        const data = await response.json();
        return {
            summary: `ZIP ${data['post code'] || normalizedZip}`,
            cards: buildZipResultCards(data)
        };
    }

    async function lookupCityStateQuery(rawQuery, signal) {
        const parsed = parseCityStateQuery(rawQuery);
        if (!parsed) {
            throw new Error('Add a state abbreviation like CA or NY for city searches.');
        }
        const response = await fetch(`https://api.zippopotam.us/us/${encodeURIComponent(parsed.state)}/${encodeURIComponent(parsed.city)}`, { signal });
        if (!response.ok) {
            throw new Error(response.status === 404 ? 'No ZIP codes found for that city/state.' : 'City lookup could not be completed right now.');
        }
        const data = await response.json();
        return {
            summary: `${parsed.city}, ${parsed.state}`,
            cards: buildPlaceResultCards(data)
        };
    }

    async function lookupAddressQuery(rawQuery, signal) {
        const normalizedQuery = normalizeSearchText(rawQuery);
        const url = new URL('https://nominatim.openstreetmap.org/search');
        url.searchParams.set('q', normalizedQuery);
        url.searchParams.set('format', 'jsonv2');
        url.searchParams.set('addressdetails', '1');
        url.searchParams.set('countrycodes', 'us');
        url.searchParams.set('limit', '6');
        const response = await fetch(url.toString(), { signal });
        if (!response.ok) {
            throw new Error('Address lookup could not be completed right now.');
        }
        const data = await response.json();
        const matches = rankAddressMatches(Array.isArray(data) ? data : [], normalizedQuery);
        if (!matches.length) {
            throw new Error('No address match found. Try adding more of the address, city, state, or ZIP.');
        }
        return {
            summary: trimUsCountrySuffix(matches[0]?.display_name || 'Address match'),
            cards: buildAddressResultCards(matches)
        };
    }

    async function runSmartAddressLookup(queryValue) {
        const normalizedQuery = normalizeSearchText(queryValue);
        const requestId = ++smartLookupRequestId;
        const cacheKey = normalizedQuery.toLowerCase();
        zipLookupState.query = normalizedQuery;
        const cachedResult = normalizedQuery ? getCachedValue(SMART_ADDRESS_RESULT_CACHE, cacheKey) : null;
        if (cachedResult) {
            zipLookupState.loading = false;
            zipLookupState.error = '';
            zipLookupState.resultSummary = cachedResult.summary || 'Search results';
            zipLookupState.resultCards = Array.isArray(cachedResult.cards) ? cachedResult.cards : [];
            zipLookupState.suggestions = [];
            pushAddressLookupHistory(normalizedQuery);
            renderActiveResources();
            return;
        }
        smartLookupAbortController?.abort();
        smartLookupAbortController = new AbortController();
        zipLookupState.loading = true;
        zipLookupState.error = '';
        renderActiveResources();
        try {
            if (normalizedQuery.length < 2) {
                throw new Error('Type a ZIP, city/state, or address to search.');
            }

            let result;
            if (/^\d{5}(?:-\d{4})?$/.test(normalizedQuery)) {
                result = await lookupZipQuery(normalizedQuery, smartLookupAbortController.signal);
            } else {
                const cityState = parseCityStateQuery(normalizedQuery);
                if (cityState && !/\d/.test(normalizedQuery)) {
                    try {
                        result = await lookupCityStateQuery(normalizedQuery, smartLookupAbortController.signal);
                    } catch {
                        result = await lookupAddressQuery(normalizedQuery, smartLookupAbortController.signal);
                    }
                } else {
                    result = await lookupAddressQuery(normalizedQuery, smartLookupAbortController.signal);
                }
            }

            setCachedValue(SMART_ADDRESS_RESULT_CACHE, cacheKey, result);
            if (requestId !== smartLookupRequestId) return;
            pushAddressLookupHistory(normalizedQuery);
            zipLookupState.resultSummary = result.summary || 'Search results';
            zipLookupState.resultCards = Array.isArray(result.cards) ? result.cards : [];
            zipLookupState.suggestions = [];
        } catch (error) {
            if (requestId !== smartLookupRequestId) return;
            if (isAbortLikeError(error)) return;
            zipLookupState.error = error instanceof Error ? error.message : 'Lookup failed.';
        } finally {
            if (requestId !== smartLookupRequestId) return;
            if (smartLookupAbortController?.signal.aborted) return;
            zipLookupState.loading = false;
            renderActiveResources();
        }
    }

    async function fetchAddressSuggestions(addressValue) {
        const rawAddress = String(addressValue || '');
        const normalizedAddress = normalizeSearchText(addressValue);
        const requestId = ++addressSuggestionRequestId;
        const cacheKey = normalizedAddress.toLowerCase();
        zipLookupState.query = rawAddress;
        if (normalizedAddress.length < 4) {
            addressSuggestionAbortController?.abort();
            zipLookupState.suggestions = [];
            zipLookupState.suggestionsLoading = false;
            renderActiveResources();
            return;
        }
        const cachedSuggestions = getCachedValue(SMART_ADDRESS_SUGGESTION_CACHE, cacheKey);
        if (cachedSuggestions) {
            zipLookupState.suggestions = cachedSuggestions;
            zipLookupState.suggestionsLoading = false;
            renderActiveResources();
            return;
        }
        addressSuggestionAbortController?.abort();
        addressSuggestionAbortController = new AbortController();
        zipLookupState.suggestionsLoading = true;
        try {
            if (/^\d{1,5}$/.test(normalizedAddress)) {
                zipLookupState.suggestions = [{
                    title: `Search ZIP ${normalizedAddress}`,
                    meta: 'Run a direct ZIP lookup',
                    action: { type: 'query', query: normalizedAddress }
                }];
            } else {
                const cityState = parseCityStateQuery(normalizedAddress);
                const suggestions = [];
                if (cityState && !/\d/.test(normalizedAddress)) {
                    suggestions.push({
                        title: `${cityState.city}, ${cityState.state}`,
                        meta: 'Search ZIPs for this city/state pair',
                        intent: 'City / State',
                        action: { type: 'query', query: `${cityState.city}, ${cityState.state}` }
                    });
                }
                const url = new URL('https://nominatim.openstreetmap.org/search');
                url.searchParams.set('q', normalizedAddress);
                url.searchParams.set('format', 'jsonv2');
                url.searchParams.set('addressdetails', '1');
                url.searchParams.set('countrycodes', 'us');
                url.searchParams.set('limit', '5');
                const response = await fetch(url.toString(), { signal: addressSuggestionAbortController.signal });
                if (response.ok) {
                    const data = await response.json();
                    const matches = rankAddressMatches(Array.isArray(data) ? data : [], normalizedAddress).slice(0, 5);
                    suggestions.push(...matches.map((match) => ({
                        title: trimUsCountrySuffix(match.display_name || '--'),
                        meta: `ZIP ${match?.address?.postcode || '--'} | ${(match?.address?.city || match?.address?.town || match?.address?.village || match?.address?.county || '--')}, ${match?.address?.state || '--'}`,
                        intent: detectLookupIntent(match.display_name || normalizedAddress),
                        action: { type: 'query', query: trimUsCountrySuffix(match.display_name || normalizedAddress) }
                    })));
                }
                if (requestId !== addressSuggestionRequestId) return;
                zipLookupState.suggestions = suggestions.slice(0, 6);
            }
            setCachedValue(SMART_ADDRESS_SUGGESTION_CACHE, cacheKey, zipLookupState.suggestions);
        } catch (error) {
            if (requestId !== addressSuggestionRequestId) return;
            if (isAbortLikeError(error)) return;
            zipLookupState.suggestions = [];
        } finally {
            if (requestId !== addressSuggestionRequestId) return;
            if (addressSuggestionAbortController?.signal.aborted) return;
            zipLookupState.suggestionsLoading = false;
            renderActiveResources();
        }
    }

    function queueAddressSuggestions(addressValue) {
        clearTimeout(addressSuggestionDebounceId);
        addressSuggestionDebounceId = window.setTimeout(() => {
            fetchAddressSuggestions(addressValue);
        }, 180);
    }

    async function applyAddressSuggestion(indexValue) {
        const index = Number(indexValue);
        const suggestion = Array.isArray(zipLookupState.suggestions) ? zipLookupState.suggestions[index] : null;
        if (!suggestion?.action?.query) return;
        await runSmartAddressLookup(suggestion.action.query);
    }

    async function runTermAssistantLookup(queryValue, sourceLangValue, targetLangValue) {
        const normalizedQuery = normalizeSearchText(queryValue);
        const requestId = ++termLookupRequestId;
        const validLanguageCodes = new Set(LANGUAGE_OPTIONS.map(([code]) => code));
        const sourceLang = validLanguageCodes.has(sourceLangValue) ? sourceLangValue : 'en';
        const targetLang = validLanguageCodes.has(targetLangValue) ? targetLangValue : 'es';
        const translationCacheKey = `${sourceLang}|${targetLang}|${normalizedQuery.toLowerCase()}`;
        termAssistantState.query = normalizedQuery;
        termAssistantState.sourceLang = sourceLang;
        termAssistantState.targetLang = targetLang === sourceLang ? (sourceLang === 'en' ? 'es' : 'en') : targetLang;
        termAssistantState.selectedCandidateIndex = 0;
        const cachedTranslation = normalizedQuery ? getCachedValue(TERM_TRANSLATION_CACHE, translationCacheKey) : null;
        if (cachedTranslation) {
            termAssistantState.loading = false;
            termAssistantState.error = '';
            termAssistantState.translationResult = cachedTranslation;
            renderActiveResources();
        }
        termLookupAbortController?.abort();
        termLookupAbortController = new AbortController();
        termAssistantState.loading = true;
        termAssistantState.error = '';
        termAssistantState.definitionMeta = null;
        termAssistantState.definitionResult = null;
        termAssistantState.semanticHints = [];
        const immediateGlossaryMatch = lookupMedicalGlossary(normalizedQuery);
        if (immediateGlossaryMatch) {
            termAssistantState.definitionResult = createFallbackDefinitionEntry(
                immediateGlossaryMatch.term,
                [immediateGlossaryMatch.definition],
                { partOfSpeech: 'medical term' }
            );
            termAssistantState.definitionMeta = {
                label: `Medical glossary: ${immediateGlossaryMatch.term}`
            };
        }
        renderActiveResources();
        try {
            if (normalizedQuery.length < 2) {
                throw new Error('Enter a term or short phrase to search.');
            }
            let translationData = cachedTranslation;
            if (!translationData) {
                const translationUrl = new URL('https://api.mymemory.translated.net/get');
                translationUrl.searchParams.set('q', normalizedQuery);
                translationUrl.searchParams.set('langpair', `${termAssistantState.sourceLang}|${termAssistantState.targetLang}`);
                const translationResponse = await fetch(translationUrl.toString(), { signal: termLookupAbortController.signal });
                if (!translationResponse.ok) {
                    throw new Error('Translation lookup could not be completed right now.');
                }
                translationData = await translationResponse.json();
                setCachedValue(TERM_TRANSLATION_CACHE, translationCacheKey, translationData);
            }
            if (requestId !== termLookupRequestId) return;
            termAssistantState.translationResult = translationData;
            const meaningCacheKey = getTermMeaningCacheKey();
            const cachedMeaning = getCachedValue(TERM_MEANING_CACHE, meaningCacheKey);
            const meaning = cachedMeaning || await resolveTermAssistantMeaning({ signal: termLookupAbortController.signal });
            if (requestId !== termLookupRequestId) return;
            if (!cachedMeaning) setCachedValue(TERM_MEANING_CACHE, meaningCacheKey, meaning);
            termAssistantState.definitionResult = meaning.definitionEntry;
            termAssistantState.definitionMeta = { label: meaning.contextLabel || '' };
            termAssistantState.semanticHints = Array.isArray(meaning.semanticHints) ? meaning.semanticHints : [];
            pushRecentTermLookup({
                query: normalizedQuery,
                sourceLang: termAssistantState.sourceLang,
                targetLang: termAssistantState.targetLang
            });
        } catch (error) {
            if (requestId !== termLookupRequestId) return;
            if (isAbortLikeError(error)) return;
            termAssistantState.error = error instanceof Error ? error.message : 'Term lookup failed.';
        } finally {
            if (requestId !== termLookupRequestId) return;
            if (termLookupAbortController?.signal.aborted) return;
            termAssistantState.loading = false;
            renderActiveResources();
        }
    }

    async function selectTermAssistantCandidate(indexValue) {
        const index = Number(indexValue);
        const suggestions = getTermAssistantSuggestions();
        if (!Number.isFinite(index) || index < 0 || index >= suggestions.length) return;
        termAssistantState.selectedCandidateIndex = index;
        termAssistantState.definitionResult = null;
        termAssistantState.definitionMeta = null;
        renderActiveResources();
        termLookupAbortController?.abort();
        termLookupAbortController = new AbortController();
        try {
            const meaningCacheKey = getTermMeaningCacheKey();
            const cachedMeaning = getCachedValue(TERM_MEANING_CACHE, meaningCacheKey);
            const meaning = cachedMeaning || await resolveTermAssistantMeaning({ signal: termLookupAbortController.signal });
            if (termLookupAbortController?.signal.aborted) return;
            if (!cachedMeaning) setCachedValue(TERM_MEANING_CACHE, meaningCacheKey, meaning);
            termAssistantState.definitionResult = meaning.definitionEntry;
            termAssistantState.definitionMeta = { label: meaning.contextLabel || '' };
            termAssistantState.semanticHints = Array.isArray(meaning.semanticHints) ? meaning.semanticHints : [];
        } catch (error) {
            if (isAbortLikeError(error)) return;
        } finally {
            if (termLookupAbortController?.signal.aborted) return;
            renderActiveResources();
        }
    }

    function renderActiveResources() {
        if (!resourcesActiveGrid || !resourcesEmptyState || !resourcesActiveCount) return;
        const inputSnapshot = captureActiveResourceInputState();
        resourcesActiveCount.textContent = `${activeResourceIds.length} active`;
        resourcesEmptyState.style.display = activeResourceIds.length ? 'none' : '';
        resourcesActiveGrid.style.display = activeResourceIds.length ? 'grid' : 'none';
        resourcesActiveGrid.classList.toggle('is-single-resource', activeResourceIds.length === 1);
        resourcesActiveGrid.innerHTML = activeResourceIds.map((resourceId) => {
            const resource = getResourceDefinition(resourceId);
            if (!resource) return '';
            if (resource.embedMode === 'native_zip') {
                return `
                    <section class="resources-panel" data-resource-panel="${escapeHTML(resource.id)}">
                        <div class="resources-panel-header">
                            <div>
                                <div class="resources-panel-title">${escapeHTML(resource.title)}</div>
                                <div class="resources-panel-helper">${escapeHTML(resource.helper)}</div>
                            </div>
                            <div class="resources-panel-actions">
                                <button type="button" class="resources-panel-btn" data-resource-open="${escapeHTML(resource.id)}">Open</button>
                                <button type="button" class="resources-panel-btn resources-panel-btn-danger" data-resource-toggle="${escapeHTML(resource.id)}">Hide</button>
                            </div>
                        </div>
                        ${renderZipLookupPanel()}
                    </section>
                `;
            }
            if (resource.embedMode === 'native_terms') {
                return `
                    <section class="resources-panel" data-resource-panel="${escapeHTML(resource.id)}">
                        <div class="resources-panel-header">
                            <div>
                                <div class="resources-panel-title">${escapeHTML(resource.title)}</div>
                                <div class="resources-panel-helper">${escapeHTML(resource.helper)}</div>
                            </div>
                            <div class="resources-panel-actions">
                                <button type="button" class="resources-panel-btn" data-resource-open="${escapeHTML(resource.id)}">Open</button>
                                <button type="button" class="resources-panel-btn resources-panel-btn-danger" data-resource-toggle="${escapeHTML(resource.id)}">Hide</button>
                            </div>
                        </div>
                        ${renderTermAssistantPanel()}
                    </section>
                `;
            }
            return `
                <section class="resources-panel" data-resource-panel="${escapeHTML(resource.id)}">
                    <div class="resources-panel-header">
                        <div>
                            <div class="resources-panel-title">${escapeHTML(resource.title)}</div>
                            <div class="resources-panel-helper">${escapeHTML(resource.helper)}</div>
                        </div>
                        <div class="resources-panel-actions">
                            <button type="button" class="resources-panel-btn" data-resource-open="${escapeHTML(resource.id)}">Open</button>
                            <button type="button" class="resources-panel-btn resources-panel-btn-danger" data-resource-toggle="${escapeHTML(resource.id)}">Hide</button>
                        </div>
                    </div>
                    <div
                        class="resources-panel-embed-wrap"
                        data-embed-mode="${escapeHTML(resource.embedMode || 'default')}"
                        data-embed-base-width="${escapeHTML(String(resource.embedBaseWidth || '0'))}"
                        data-embed-base-height="${escapeHTML(String(resource.embedBaseHeight || '0'))}"
                    >
                        <iframe
                            class="resources-panel-embed"
                            src="${escapeHTML(resource.embedUrl)}"
                            title="${escapeHTML(resource.title)}"
                            loading="lazy"
                            referrerpolicy="strict-origin-when-cross-origin"
                        ></iframe>
                    </div>
                    <div class="resources-panel-note">If this site blocks embedding or behaves unexpectedly, use Open to launch it in a separate tab.</div>
                </section>
            `;
        }).join('');
        restoreActiveResourceInputState(inputSnapshot);
        refreshScaledResourceEmbeds();
    }

    function renderResourcesView() {
        renderResourcesCatalog();
        renderActiveResources();
    }

    function calculateEarnings(durationMs, ratePerMin) {
        const minutes = durationMs / (1000 * 60);
        return minutes * ratePerMin;
    }

    // Display functions
    function displayRates() {
        ratesList.innerHTML = '';
        if (rates.length === 0) {
            ratesList.innerHTML = `<p class="text-center text-gray-500 dark:text-gray-400">No rates added yet.</p>`;
            return;
        }
        rates.forEach((rate, index) => {
            const escapedRateName = escapeHTML(rate.name);
            const rateItem = document.createElement('div');
            rateItem.className = 'rates-list-item';
            rateItem.innerHTML = `
                <div class="flex-1">
                    <p class="font-semibold">${escapedRateName}</p>
                    <p class="text-sm text-gray-600 dark:text-gray-400">$${rate.amount.toFixed(2)}/min</p>
                </div>
                <div class="flex items-center">
                    <button class="edit-rate-btn" data-index="${index}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="delete-rate-btn text-red-500 hover:text-red-700" data-index="${index}" aria-label="Delete rate" title="Delete rate">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            ratesList.appendChild(rateItem);
        });
    }

    function populateRateSelects() {
        const rateOptions = rates.map(rate => {
            const escapedRateName = escapeHTML(rate.name);
            return `<option value="${escapedRateName}">${escapedRateName} - $${rate.amount.toFixed(2)}/min</option>`;
        }).join('');
        rateSelect.innerHTML = rateOptions;
        callRateSelect.innerHTML = rateOptions;
        
        if (lastSelectedRate && rates.some(rate => rate.name === lastSelectedRate)) {
            rateSelect.value = lastSelectedRate;
        } else if (rates.length > 0) {
            rateSelect.value = rates[0].name;
            lastSelectedRate = rates[0].name;
            queueStorageWrite('lastSelectedRate', lastSelectedRate);
        }

        if (callRateSelect && callRateSelect.options.length > 0 && !callRateSelect.value) {
            callRateSelect.value = rateSelect.value;
        }

        populateCallLogRateFilterOptions();
        scheduleDesktopOverlayRefresh();
    }

    function formatLocalDateTime(isoString) {
        const date = new Date(isoString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    function formatDateTimeLocalInput(value) {
        const date = value instanceof Date ? value : new Date(value);
        if (!Number.isFinite(date.getTime())) return '';
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    function formatDateForInput(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function getTodayDateString() {
        const now = new Date();
        return formatDateForInput(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    }

    function addDays(baseDate, days) {
        const nextDate = new Date(baseDate);
        nextDate.setDate(nextDate.getDate() + days);
        return nextDate;
    }

    function normalizeDateOnly(dateObj) {
        const source = dateObj instanceof Date && Number.isFinite(dateObj.getTime()) ? dateObj : new Date();
        return new Date(source.getFullYear(), source.getMonth(), source.getDate());
    }

    function syncCallLogDatePickerValue(dateObj = callLogAnchorDate) {
        if (!callLogDatePicker) return;
        callLogDatePicker.value = formatDateForInput(normalizeDateOnly(dateObj));
    }

    function getCallLogAnchorDate() {
        if (callLogDatePicker?.value) {
            const pickedDate = parseDateInput(callLogDatePicker.value);
            if (pickedDate) return normalizeDateOnly(pickedDate);
        }
        return normalizeDateOnly(callLogAnchorDate);
    }

    function updateCallLogDatePickerBounds() {
        if (!callLogDatePicker) return;
        const today = getTodayDateString();
        callLogDatePicker.max = today;
        if (callLogDatePicker.value && callLogDatePicker.value > today) {
            callLogDatePicker.value = today;
        }
    }

    function getCallLogRangeForFilter(filter, anchorDateInput = callLogAnchorDate) {
        const anchorDate = normalizeDateOnly(anchorDateInput);
        if (filter === 'week') {
            const start = new Date(anchorDate);
            start.setDate(anchorDate.getDate() - anchorDate.getDay());
            const end = new Date(start);
            end.setDate(end.getDate() + 7);
            return { start, end };
        }
        if (filter === 'month') {
            const start = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
            const end = new Date(start);
            end.setMonth(end.getMonth() + 1);
            return { start, end };
        }
        const start = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate());
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        return { start, end };
    }

    function getCallLogNavigationStepDays(filter = callLogFilter, anchorDateInput = callLogAnchorDate) {
        if (filter === 'week') return 7;
        if (filter === 'month') {
            const anchorDate = normalizeDateOnly(anchorDateInput);
            return new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0).getDate();
        }
        return 1;
    }

    function updateDatePickerBounds() {
        const today = getTodayDateString();
        statsDatePicker.max = today;
        if (statsDatePicker.value && statsDatePicker.value > today) {
            statsDatePicker.value = today;
        }
    }

    function updateDateNavigationButtons() {
        const today = parseDateInput(getTodayDateString());
        const selectedDate = parseDateInput(statsDatePicker.value) || today;
        const disableNext = selectedDate.getTime() >= today.getTime();

        statsNextDayBtn.disabled = disableNext;
        statsNextDayBtn.classList.toggle('opacity-50', disableNext);
        statsNextDayBtn.classList.toggle('cursor-not-allowed', disableNext);
    }

    function updateCallLogNavigationButtons() {
        if (!callLogNextPeriodBtn) return;
        updateCallLogDatePickerBounds();
        const today = normalizeDateOnly(parseDateInput(getTodayDateString()) || new Date());
        const anchorDate = getCallLogAnchorDate();
        let disableNext = false;
        if (callLogFilter === 'month') {
            const todayMonthStart = new Date(today.getFullYear(), today.getMonth(), 1).getTime();
            const anchorMonthStart = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1).getTime();
            disableNext = anchorMonthStart >= todayMonthStart;
        } else if (callLogFilter === 'week') {
            disableNext = getCallLogRangeForFilter('week', anchorDate).start.getTime() >= getCallLogRangeForFilter('week', today).start.getTime();
        } else {
            disableNext = getDayStartMs(anchorDate) >= getDayStartMs(today);
        }
        callLogNextPeriodBtn.disabled = disableNext;
    }

    function shiftCallLogPeriod(step) {
        updateCallLogDatePickerBounds();
        const today = normalizeDateOnly(parseDateInput(getTodayDateString()) || new Date());
        const currentDate = getCallLogAnchorDate();
        let targetDate;
        if (callLogFilter === 'month') {
            targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + step, 1);
        } else {
            targetDate = addDays(currentDate, step * getCallLogNavigationStepDays(callLogFilter, currentDate));
        }
        const clampedTarget = targetDate > today ? today : normalizeDateOnly(targetDate);
        callLogAnchorDate = clampedTarget;
        syncCallLogDatePickerValue(clampedTarget);
        displayCalls();
        updateCallLogFilterButtons();
    }

    function shiftStatsDate(days) {
        updateDatePickerBounds();
        const today = parseDateInput(getTodayDateString());
        const currentDate = callLogFilter === 'date'
            ? (parseDateInput(statsDatePicker.value) || today)
            : today;
        const shiftedDate = addDays(currentDate, days);
        const targetDate = shiftedDate > today ? today : shiftedDate;

        statsDatePicker.value = formatDateForInput(targetDate);
        callLogFilter = 'date';
        updateStatistics();
        displayCalls();
        updateCallLogFilterButtons();
    }

    function getCallSortValue(call, sortKey) {
        if (sortKey === 'startTime') return getCallStartMs(call);
        if (sortKey === 'endTime') return Number(Date.parse(call?.endTime || '')) || 0;
        if (sortKey === 'duration') return Number(call?.duration) || 0;
        if (sortKey === 'earned') return Number(call?.earned) || 0;
        if (sortKey === 'rateName') return String(call?.rateName || '').toLowerCase();
        if (sortKey === 'notes') return String(call?.notes || '').toLowerCase();
        return getCallStartMs(call);
    }

    function sortCallsForView(rows) {
        if (!Array.isArray(rows) || rows.length <= 1) return Array.isArray(rows) ? rows.slice() : [];
        const key = callLogSort?.key || 'startTime';
        const direction = callLogSort?.direction === 'asc' ? 1 : -1;
        return rows.slice().sort((a, b) => {
            const av = getCallSortValue(a, key);
            const bv = getCallSortValue(b, key);
            if (av === bv) {
                return getCallStartMs(b) - getCallStartMs(a);
            }
            if (typeof av === 'string' || typeof bv === 'string') {
                return String(av).localeCompare(String(bv), undefined, { numeric: true }) * direction;
            }
            return ((Number(av) || 0) - (Number(bv) || 0)) * direction;
        });
    }

    function updateCallLogSortUi() {
        if (!callLogSortableHeaders.length) return;
        callLogSortableHeaders.forEach((headerEl) => {
            const key = headerEl.getAttribute('data-sort-key');
            const isActive = key === callLogSort.key;
            headerEl.classList.toggle('sort-active', isActive);
            headerEl.classList.toggle('sort-asc', isActive && callLogSort.direction === 'asc');
            headerEl.classList.toggle('sort-desc', isActive && callLogSort.direction === 'desc');
            headerEl.setAttribute('aria-sort', isActive ? (callLogSort.direction === 'asc' ? 'ascending' : 'descending') : 'none');
        });
    }

    function setCallLogSort(nextKey) {
        const normalizedKey = String(nextKey || '').trim();
        if (!normalizedKey) return;
        if (callLogSort.key === normalizedKey) {
            callLogSort.direction = callLogSort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            callLogSort.key = normalizedKey;
            callLogSort.direction = ['duration', 'earned', 'startTime', 'endTime'].includes(normalizedKey) ? 'desc' : 'asc';
        }
        updateCallLogSortUi();
        displayCalls();
    }

    function displayCalls() {
        closeCallLogActionsMenu(true);
        callLogRenderTicket += 1;
        const renderTicket = callLogRenderTicket;
        const filteredCalls = sortCallsForView(getFilteredCallsCached());
        callLogTableBody.innerHTML = '';
        if (callLogMobileList) callLogMobileList.innerHTML = '';
        if (callLogScrollContainer) callLogScrollContainer.scrollTop = 0;

        if (filteredCalls.length === 0) {
            callLogRenderState = null;
            callLogTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-gray-500 dark:text-gray-400">No calls recorded.</td></tr>`;
            if (callLogMobileList) {
                callLogMobileList.innerHTML = `<div class="call-log-mobile-empty text-center py-4 text-gray-500 dark:text-gray-400">No calls recorded.</div>`;
            }
            totalMinutesDisplay.textContent = '0 min';
            totalEarningsDisplay.textContent = '$0.00';
            updateCallLogResultsSummary(0);
            return;
        }

        const totalDuration = filteredCalls.reduce((sum, call) => sum + call.duration, 0);
        const totalMinutes = totalDuration / (1000 * 60);
        const totalEarnings = filteredCalls.reduce((sum, call) => sum + call.earned, 0);
        totalMinutesDisplay.textContent = `${Math.round(totalMinutes)} min`;
        totalEarningsDisplay.textContent = formatEarnings(totalEarnings);
        updateCallLogResultsSummary(filteredCalls.length);

        const userTz = getUserTimeZone();
        const rateNameSet = new Set(rates.map((r) => r.name));
        callLogRenderState = {
            ticket: renderTicket,
            rows: filteredCalls,
            cursor: 0,
            userTz,
            rateNameSet,
            done: false
        };

        renderNextCallLogChunk();
    }

    function renderNextCallLogChunk() {
        const state = callLogRenderState;
        if (!state || state.done) return;
        if (state.ticket !== callLogRenderTicket) return;

        const fragment = document.createDocumentFragment();
        const mobileFragment = document.createDocumentFragment();
        const end = Math.min(state.cursor + CALL_LOG_RENDER_CHUNK_SIZE, state.rows.length);
        for (let i = state.cursor; i < end; i += 1) {
            const call = state.rows[i];
            fragment.appendChild(buildCallRow(call, state.userTz, state.rateNameSet));
            if (callLogMobileList) {
                mobileFragment.appendChild(buildCallMobileCard(call, state.userTz, state.rateNameSet));
            }
        }
        callLogTableBody.appendChild(fragment);
        if (callLogMobileList) callLogMobileList.appendChild(mobileFragment);
        state.cursor = end;
        state.done = state.cursor >= state.rows.length;

        if (!state.done) {
            requestAnimationFrame(() => {
                if (state.ticket !== callLogRenderTicket) return;
                if (callLogScrollContainer) {
                    const nearBottom = callLogScrollContainer.scrollTop + callLogScrollContainer.clientHeight >= (callLogScrollContainer.scrollHeight - CALL_LOG_RENDER_AHEAD_PX);
                    if (nearBottom) renderNextCallLogChunk();
                } else {
                    renderNextCallLogChunk();
                }
            });
        }
    }

    // Rate functions
    function editRate(index) {
        const rate = rates[index];
        rateForm.style.display = 'block';
        showRateAddBtn.style.display = 'none';
        document.getElementById('rate-name').value = rate.name;
        document.getElementById('rate-amount').value = rate.amount;
        rateForm.dataset.editingIndex = index;
    }

    function resetRateFormMode() {
        rateForm.reset();
        delete rateForm.dataset.editingIndex;
    }

    function deleteRate(index) {
        showConfirmation(
            'Delete Rate',
            'Are you sure you want to delete this rate?',
            'Delete',
            () => {
                rates.splice(index, 1);
                saveRates();
            }
        );
    }

    // Call functions
    function handleCallFormSubmit(e) {
  e.preventDefault();
  e.stopPropagation();

  calls = readCallsFromStorage();

  const callDate = parseDateInput(callDateInput?.value || '') || parseDateInput(getTodayDateString());
  let start = combineCallDateAndTime(callDate, callStartTimeInput.value);
  let end = combineCallDateAndTime(callDate, callEndTimeInput.value);
  const durationMsFromMinutes = minutesToMs(callDurationInput.value);
  const hasDurationInput = String(callDurationInput.value || '').trim().length > 0;

  if (hasDurationInput && !Number.isFinite(durationMsFromMinutes)) {
    showAlertModal('Invalid Duration', 'Use minutes like 15 or a time format like 00:15:30.');
    return;
  }

  // Minimum validation: either start+end, or duration input.
  if ((!start || !end) && !durationMsFromMinutes) {
    showAlertModal('Invalid Call Data', 'Please enter Start & End time, or a valid Duration.');
    return;
  }

  const resolvedTimes = resolveCallTimes({
    day: callDate,
    start,
    end,
    durationMs: durationMsFromMinutes,
    lastEdited: callFormLastEdited
  });
  if (!resolvedTimes) {
    showAlertModal('Invalid Call Data', 'Please enter valid values (End must be after Start).');
    return;
  }
  const finalStart = resolvedTimes.start;
  const finalEnd = resolvedTimes.end;

  const originalCall = isEditingCall ? calls.find(c => c.id === editingCallId) : null;
  if (isEditingCall && !originalCall) {
    closeCallModal();
    showAlertModal('Call Not Found', 'This call was changed or deleted somewhere else. Open it again from the log.');
    return;
  }
  let selectedRateName = callRateSelect.value;
  if (selectedRateName === CALL_ORIGINAL_RATE_VALUE) selectedRateName = String(originalCall?.rateName || '');
  const selectedRate = rates.find(r => r.name === selectedRateName);
  const ratePerMin = resolveEditedCallRate({
    original: originalCall,
    selectedRateName,
    selectedRate,
    touched: callFormRateTouched
  });
  if (!(ratePerMin > 0)) {
    showAlertModal('Select Rate', 'Please select a rate for this call.');
    return;
  }
  const manualNotes = String(callNotesInput?.value || '').trim();

  const durationMs = finalEnd - finalStart;
  const earnings = Number(((durationMs / (1000 * 60)) * ratePerMin).toFixed(2));
  const wasEditing = isEditingCall;
  const rpgEligible = isRpgEnabled();

  if (isEditingCall) {
    const idx = calls.findIndex(c => c.id === editingCallId);
    if (idx === -1) return;

    const updated = normalizeCall({
      ...calls[idx],
      startTime: finalStart.toISOString(),
      endTime: finalEnd.toISOString(),
      duration: durationMs,
      rate: ratePerMin,
      rpgEligible: typeof calls[idx].rpgEligible === 'boolean' ? calls[idx].rpgEligible : rpgEligible,
      rateName: selectedRateName,
            earnings,
      notes: manualNotes
    });

    calls[idx] = updated;
  } else {
    calls.push(normalizeCall({
      id: generateUUID(),
      startTime: finalStart.toISOString(),
      endTime: finalEnd.toISOString(),
      duration: durationMs,
      rate: ratePerMin,
      rpgEligible,
      rateName: selectedRateName,
            earnings,
      notes: manualNotes
    }));
  }

  saveCalls();
  closeCallModal();
  if (wasEditing) {
    showToast('Call updated.');
  } else {
    if (rpgEligible) {
      const statsAfterSave = computeAchievementStats();
      const earnedXp = getCallXpForDurationWithStreak(durationMs, statsAfterSave.currentStreak);
      showToast(`Call saved! XP gained: +${earnedXp}`);
    } else {
      showToast('Call saved!');
    }
  }
}

    const CALL_ORIGINAL_RATE_VALUE = '__saved_rate__';

    function removeTemporaryCallRateOptions() {
        Array.from(callRateSelect.querySelectorAll('option[data-temporary="true"]')).forEach((option) => option.remove());
    }

    // A short note under the rate field: an edited call keeps the amount it was saved with
    // until a rate is picked on purpose.
    function updateCallRateHint(callToEdit = null) {
        const hint = document.getElementById('call-rate-hint');
        if (!hint) return;
        const savedAmount = Number(callToEdit?.rate) || 0;
        if (!callToEdit || savedAmount <= 0 || callFormRateTouched) {
            hint.textContent = '';
            hint.classList.add('hidden');
            return;
        }
        hint.textContent = `This call keeps its saved rate ($${savedAmount.toFixed(2)}/min). Pick a rate to change it.`;
        hint.classList.remove('hidden');
    }

    function editCall(callId) {
  calls = readCallsFromStorage();
  const callToEdit = calls.find(call => call.id === callId);
  if (!callToEdit) return;

  isEditingCall = true;
  editingCallId = callId;

  // Llenar inputs del modal con los valores guardados
  callDateInput.value = formatDateForInput(new Date(callToEdit.startTime));
  callStartTimeInput.value = formatLocalTimeForInput(callToEdit.startTime);
  callEndTimeInput.value = formatLocalTimeForInput(callToEdit.endTime);
  const durationMs = new Date(callToEdit.endTime) - new Date(callToEdit.startTime);
  callDurationInput.value = formatDurationForInput(durationMs);
  if (callNotesInput) callNotesInput.value = String(callToEdit.notes || '');
  callFormLastEdited = null;
  callFormRateTouched = false;

  // Show the rate the call was saved with. If that rate was deleted or renamed, or the call
  // has no rate name, it is listed as its own option so saving never switches it by accident.
  removeTemporaryCallRateOptions();
  const savedRateName = String(callToEdit.rateName || '').trim();
  const savedRateLabel = `$${(Number(callToEdit.rate) || 0).toFixed(2)}/min`;
  if (savedRateName && Array.from(callRateSelect.options).some((option) => option.value === savedRateName)) {
    callRateSelect.value = savedRateName;
  } else {
    const option = document.createElement('option');
    option.dataset.temporary = 'true';
    if (savedRateName) {
      option.value = savedRateName;
      option.textContent = `${savedRateName} (no longer in your rates) - ${savedRateLabel}`;
    } else {
      option.value = CALL_ORIGINAL_RATE_VALUE;
      option.textContent = `Saved rate - ${savedRateLabel}`;
    }
    callRateSelect.insertBefore(option, callRateSelect.firstChild);
    callRateSelect.value = option.value;
  }
  updateCallRateHint(callToEdit);

  // Update modal title.
  document.getElementById('modal-title').innerHTML =
    `<i class="fas fa-edit text-blue-500 mr-2"></i>Edit Call`;
}

    function setConfirmationConfirmTone(tone = 'danger') {
        if (!confirmationConfirmBtn) return;
        confirmationConfirmBtn.classList.remove(
            'bg-red-500', 'hover:bg-red-600',
            'bg-yellow-500', 'hover:bg-yellow-600',
            'bg-blue-500', 'hover:bg-blue-600',
            'bg-green-600', 'hover:bg-green-700'
        );

        if (tone === 'primary') {
            confirmationConfirmBtn.classList.add('bg-blue-500', 'hover:bg-blue-600');
            return;
        }

        if (tone === 'warning') {
            confirmationConfirmBtn.classList.add('bg-yellow-500', 'hover:bg-yellow-600');
            return;
        }

        if (tone === 'success') {
            confirmationConfirmBtn.classList.add('bg-green-600', 'hover:bg-green-700');
            return;
        }

        confirmationConfirmBtn.classList.add('bg-red-500', 'hover:bg-red-600');
    }

    function setConfirmationStatus(text = '', isError = false) {
        if (!confirmationModalStatus) return;
        confirmationModalStatus.setAttribute('aria-live', isError ? 'assertive' : 'polite');
        confirmationModalStatus.textContent = text;
        confirmationModalStatus.classList.remove('text-red-600', 'dark:text-red-400');
        confirmationModalStatus.classList.add('text-gray-600', 'dark:text-gray-300');
        if (isError) {
            confirmationModalStatus.classList.remove('text-gray-600', 'dark:text-gray-300');
            confirmationModalStatus.classList.add('text-red-600', 'dark:text-red-400');
        }
    }

    function setConfirmationActionEnabled(enabled) {
        if (!confirmationConfirmBtn) return;
        confirmationConfirmBtn.disabled = !enabled;
        confirmationConfirmBtn.classList.toggle('opacity-60', !enabled);
        confirmationConfirmBtn.classList.toggle('cursor-not-allowed', !enabled);
    }

    // Confirmation modal function (v1.1.0)
    function showConfirmation(title, message, confirmText = 'Delete', callback, options = {}) {
        const {
            icon = 'fa-exclamation-triangle',
            iconColor = 'text-yellow-500',
            tone = 'danger',
            showCancel = true,
            cancelText = 'Cancel',
            showClose = tone !== 'danger',
            requireText = '',
            requireTextLabel = '',
            loadingText = 'Working...',
            successText = 'Done.'
        } = options;

        confirmationModalTitle.innerHTML = `<i class="fas ${icon} ${iconColor} mr-2"></i>${title}`;
        confirmationModalMessage.textContent = message;
        confirmationConfirmBtn.textContent = confirmText;
        confirmationConfirmBtn.setAttribute('aria-busy', 'false');
        setConfirmationConfirmTone(tone);
        confirmationCancelBtn.textContent = cancelText;
        confirmationCancelBtn.style.display = showCancel ? '' : 'none';
        setConfirmationActionEnabled(true);
        setConfirmationStatus('');

        const normalizedRequire = String(requireText || '').trim();
        if (confirmationVerifyGroup && confirmationVerifyInput && confirmationVerifyLabel) {
            if (normalizedRequire) {
                confirmationVerifyGroup.style.display = '';
                confirmationVerifyInput.value = '';
                confirmationVerifyInput.placeholder = normalizedRequire;
                confirmationVerifyInput.setAttribute('data-required', normalizedRequire);
                confirmationVerifyLabel.textContent = requireTextLabel || `Type "${normalizedRequire}" to confirm`;
                setConfirmationActionEnabled(false);
                setConfirmationStatus(`Type "${normalizedRequire}" to enable confirmation.`);
            } else {
                confirmationVerifyGroup.style.display = 'none';
                confirmationVerifyInput.value = '';
                confirmationVerifyInput.removeAttribute('data-required');
                confirmationVerifyLabel.textContent = 'Type value to confirm';
            }
        }

        if (confirmationCloseBtn) {
            confirmationCloseBtn.style.display = showClose ? '' : 'none';
        }
        const isDestructive = tone === 'danger' && showCancel;
        ModalManager.updateConfig(confirmationModal, { dismissOnOverlay: !isDestructive });
        pendingConfirmAction = callback;
        pendingConfirmOptions = { loadingText, successText, requireText: normalizedRequire };
        ModalManager.open(confirmationModal, {
            focusSelector: normalizedRequire ? '#confirmation-verify-input' : '#confirmation-confirm-btn'
        });
    }

    function closeConfirmationModal() {
        ModalManager.close(confirmationModal);
        pendingConfirmAction = null;
        confirmationCancelBtn.style.display = '';
        confirmationCancelBtn.textContent = 'Cancel';
        if (confirmationCloseBtn) {
            confirmationCloseBtn.style.display = 'none';
        }
        setConfirmationConfirmTone('danger');
        setConfirmationActionEnabled(true);
        if (confirmationConfirmBtn) confirmationConfirmBtn.setAttribute('aria-busy', 'false');
        if (confirmationVerifyGroup && confirmationVerifyInput) {
            confirmationVerifyGroup.style.display = 'none';
            confirmationVerifyInput.value = '';
            confirmationVerifyInput.removeAttribute('data-required');
        }
        setConfirmationStatus('');
        isConfirmActionRunning = false;
        pendingConfirmOptions = {};
    }

    function showAlertModal(title, message, options = {}) {
        const {
            severity = 'error',
            buttonText = 'OK'
        } = options;

        const severityTemplates = {
            info: { icon: 'fa-circle-info', iconColor: 'text-blue-500', tone: 'primary' },
            warning: { icon: 'fa-triangle-exclamation', iconColor: 'text-yellow-500', tone: 'warning' },
            error: { icon: 'fa-circle-exclamation', iconColor: 'text-red-500', tone: 'danger' },
            danger: { icon: 'fa-octagon-exclamation', iconColor: 'text-red-500', tone: 'danger' }
        };

        const template = severityTemplates[severity] || severityTemplates.error;

        showConfirmation(title, message, buttonText, null, {
            ...template,
            showCancel: false,
            showClose: true
        });
    }

    function deleteCall(callId) {
        showConfirmation(
            'Delete Call',
            'Are you sure you want to delete this call entry? This action cannot be undone.',
            'Delete',
            () => {
                calls = readCallsFromStorage();
                calls = calls.filter(call => call.id !== callId);
                saveCalls();
                if (postCallReviewState?.callId === callId) {
                    hidePostCallReview(true);
                }
            }
        );
    }

    // Call modal functions
    function openCallModal(triggerEl = null) {
        ModalManager.open(callModal, { focusSelector: '#call-date', sourceEl: triggerEl });
    }

    function closeCallModal() {
        ModalManager.close(callModal);
        isEditingCall = false;
        editingCallId = null;
        callFormLastEdited = null;
        callFormRateTouched = false;
        callForm.reset();
        callDurationInput.value = '';
        removeTemporaryCallRateOptions();
        updateCallRateHint(null);
    }

    // Live call functions
    function startLiveCall() {
        markUserActivity();
        runSessionAutomationTick();
        if (sessionTrackerState?.active && sessionTrackerState.paused) {
            sessionTrackerState = endSessionPause(sessionTrackerState, Date.now());
            saveSessionTrackerState();
            ensureSessionTrackerTimer();
            renderSessionTracker();
            showToast('Session resumed automatically.');
        }
        const selectedRate = rates.find(rate => rate.name === rateSelect.value);
        beginLiveCallWithRate(rateSelect.value, selectedRate ? Number(selectedRate.amount) || 0 : 0);
    }

    // Shifts the running call's elapsed time by deltaMs (positive = more time).
    // Returns true when the time actually changed (false at the 00:00:00 floor or
    // when no call is running), so a held button knows when to stop repeating.
    // While a button is held (options.holding) the heavy work (storage write,
    // Android widget sync) is throttled and finished once on release.
    function adjustLiveCallElapsedByMs(deltaMs, options = {}) {
        const holding = options.holding === true;
        markUserActivity();
        if (!LiveCallSession.isActive()) return false;
        const currentSession = buildCurrentActiveCallSession();
        if (!currentSession) return false;
        const now = Date.now();
        const requestedStart = Math.round((currentSession.start || now) - Number(deltaMs || 0));
        const clampedStart = Math.min(now, Math.max(1, requestedStart));
        const changed = clampedStart !== currentSession.start;
        const updated = setLiveCallRuntimeState({
            ...currentSession,
            start: clampedStart,
            lastPing: now
        });
        if (!updated) return false;
        if (!holding || now - lastHoldAdjustPersistAt >= HOLD_ADJUST_PERSIST_EVERY_MS) {
            saveActiveCallState(true);
            lastHoldAdjustPersistAt = now;
        }
        const elapsedMs = Math.max(0, now - updated.start);
        liveCallTimerDisplay.textContent = formatTime(elapsedMs);
        liveCallEarningsDisplay.textContent = formatEarnings(calculateEarnings(elapsedMs, currentCallRate || getSelectedRateAmount()));
        updateFloatingActiveCard(featureFlags, true);
        queueWorkstripSync();
        // Focus Mode has its own big timer; refresh it now instead of waiting for its next tick.
        if (focusModeActive) syncFocusModeOverlay();
        if (!holding) void syncAndroidWidgetActiveSession();
        return changed;
    }

    // ---- Hold-to-adjust (+/- 1 second) ---------------------------------------
    // Press = one second right away. Keep pressing = after a short delay the time
    // keeps moving, starting gently and speeding up. Steps are driven by the clock
    // (not by timers), so the pace is the same on slow and fast devices.
    const HOLD_ADJUST_DELAY_MS = 380;
    const HOLD_ADJUST_START_RATE = 4;     // seconds per second when repeating begins
    const HOLD_ADJUST_MAX_RATE = 26;      // seconds per second after the ramp
    const HOLD_ADJUST_RAMP_MS = 2600;
    const HOLD_ADJUST_PERSIST_EVERY_MS = 400;
    let lastHoldAdjustPersistAt = 0;
    let activeAdjustHold = null;

    function stopAdjustHold() {
        const hold = activeAdjustHold;
        if (!hold) return;
        activeAdjustHold = null;
        cancelAnimationFrame(hold.frameId);
        hold.button.classList.remove('is-holding');
        try {
            if (hold.button.hasPointerCapture?.(hold.pointerId)) hold.button.releasePointerCapture(hold.pointerId);
        } catch (_) { /* the pointer may already be gone */ }
        // One final, complete save so a refresh or crash keeps the exact time shown.
        if (LiveCallSession.isActive()) {
            saveActiveCallState(true);
            void syncAndroidWidgetActiveSession();
        }
    }

    function runAdjustHoldFrame(timestamp) {
        const hold = activeAdjustHold;
        if (!hold) return;
        hold.frameId = requestAnimationFrame(runAdjustHoldFrame);
        const heldMs = timestamp - hold.startedAt - HOLD_ADJUST_DELAY_MS;
        if (heldMs < 0) { hold.lastFrameAt = timestamp; return; }
        // Cap the gap between frames so a stalled tab cannot cause a big jump.
        const frameMs = Math.min(100, Math.max(0, timestamp - hold.lastFrameAt));
        hold.lastFrameAt = timestamp;
        const progress = Math.min(1, heldMs / HOLD_ADJUST_RAMP_MS);
        const eased = progress * progress * (3 - 2 * progress);
        const rate = HOLD_ADJUST_START_RATE + (HOLD_ADJUST_MAX_RATE - HOLD_ADJUST_START_RATE) * eased;
        hold.carry += rate * frameMs / 1000;
        const steps = Math.floor(hold.carry);
        if (steps < 1) return;
        hold.carry -= steps;
        if (!adjustLiveCallElapsedByMs(hold.direction * 1000 * steps, { holding: true })) {
            stopAdjustHold(); // reached 00:00:00 or the call ended
        }
    }

    function setupLiveCallHoldToAdjust() {
        const findButton = (event) => event.target?.closest?.('[data-adjust-ms]') || null;

        document.addEventListener('pointerdown', (event) => {
            const button = findButton(event);
            if (!button || button.disabled) return;
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            stopAdjustHold();
            const direction = Number(button.dataset.adjustMs) < 0 ? -1 : 1;
            if (!adjustLiveCallElapsedByMs(direction * 1000, { holding: true })) {
                return;
            }
            try { button.setPointerCapture(event.pointerId); } catch (_) { /* optional */ }
            button.classList.add('is-holding');
            const now = performance.now();
            activeAdjustHold = {
                button,
                pointerId: event.pointerId,
                direction,
                startedAt: now,
                lastFrameAt: now,
                carry: 0,
                frameId: requestAnimationFrame(runAdjustHoldFrame)
            };
        });

        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => {
            document.addEventListener(name, (event) => {
                if (activeAdjustHold && event.pointerId === activeAdjustHold.pointerId) stopAdjustHold();
            });
        });
        window.addEventListener('blur', stopAdjustHold);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') stopAdjustHold();
        });

        // Keyboard (Enter/Space) and screen readers arrive as a click with detail 0.
        // Real mouse/touch presses are already handled on pointerdown, so skip those.
        document.addEventListener('click', (event) => {
            const button = findButton(event);
            if (!button || event.detail !== 0) return;
            adjustLiveCallElapsedByMs(Number(button.dataset.adjustMs) < 0 ? -1000 : 1000);
        });

        // Long-press on touch screens must not open the context menu or select text.
        document.addEventListener('contextmenu', (event) => {
            if (findButton(event)) event.preventDefault();
        });
    }

    function endLiveCall() {
        markUserActivity();
        const stopResult = LiveCallSession.stop();
        if (!stopResult.ok) return;
        if (liveCallTimerId) {
            clearInterval(liveCallTimerId);
            liveCallTimerId = null;
        }
        calls.push(stopResult.callData);
        saveCalls();
        markSessionActivityAt(Date.now());
        trackEvent('call-ended');
        trackEvent(`call-length/${bucketCallLength(stopResult.callData?.duration)}`);
        afterCallSavedSafetyChecks();
        setLiveCallInfoVisibility(false);
        startCallBtn.style.display = 'block';
        endCallBtn.style.display = 'none';
        liveCallInfo.classList.remove('active-call-pulse');
        liveCallTimerDisplay.textContent = '00:00:00';
        liveCallEarningsDisplay.textContent = '$0.00';
        if (liveCallNotesInput) liveCallNotesInput.value = '';
        LiveCallSession.clear();
        if (isRpgEnabled()) {
            const statsAfterSave = computeAchievementStats();
            const earnedXp = getCallXpForDurationWithStreak(stopResult.elapsedMs, statsAfterSave.currentStreak);
            showToast(`Live call saved! XP gained: +${earnedXp}`);
        } else {
            showToast('Live call saved!');
        }
        showPostCallReview(stopResult.callData, stopResult.elapsedMs, stopResult.earnings);
        // Ending the call also leaves Focus Mode so the post-call review is visible.
        exitFocusMode();
        clearActiveCallState();
        void syncAndroidWidgetActiveSession();
        updateFloatingCallControls(featureFlags);
        scheduleDesktopOverlayRefresh();
        animateFloatingPrimaryTransition();
        hideActiveCallRecoveryBanner();
        recoveredActiveCallState = null;
        if (sessionTrackerState?.active) {
            renderSessionTracker();
        }
        queueWorkstripSync();
    }

    // Settings view functions
    function openSettingsView(triggerEl = null) {
        settingsManager?.openSettingsView(triggerEl);
    }

    function closeSettingsView() {
        settingsManager?.closeSettingsView();
    }

    function openPaymentCyclesManagerPanel(triggerEl = null, options = {}) {
        settingsManager?.openPaymentCyclesManagerPanel(triggerEl, options);
    }

    function openPaymentCyclesManagerFromDashboard(triggerEl = null) {
        settingsManager?.openPaymentCyclesManagerFromDashboard(triggerEl);
    }

    function openAchievementsSettingsModal(triggerEl = null) {
        if (document.body.getAttribute('data-app-section') === 'settings') {
            closeSettingsView();
        }
        setActiveAppSection('progress');
        renderAchievementsModal();
        closeAchievementDetailModal();
        const gridEl = document.getElementById('achievements-grid');
        if (gridEl) {
            requestAnimationFrame(() => {
                gridEl.scrollIntoView({ block: 'start', behavior: 'smooth' });
            });
        }
    }

    function openAchievementDetailModal(achievementId, triggerEl = null) {
        if (!achievementDetailModal) return;
        selectedAchievementId = achievementId;
        renderAchievementDetailModal(achievementId);
        ModalManager.open(achievementDetailModal, { focusSelector: '#done-achievement-detail-btn', sourceEl: triggerEl });
    }

    function closeAchievementDetailModal() {
        ModalManager.close(achievementDetailModal);
    }

    function closeAchievementsSettingsModal() {
        closeAchievementDetailModal();
    }

    function closePaymentCyclesManagerPanel() {
        settingsManager?.closePaymentCyclesManagerPanel();
    }

function openFloatingControlsSettingsModal(triggerEl = null) {
        settingsManager?.openFloatingControlsSettingsModal(triggerEl);
    }

    function closeFloatingControlsSettingsModal() {
        settingsManager?.closeFloatingControlsSettingsModal();
    }

    function openEditCycleModal() {
        ModalManager.open(editCycleModal, { focusSelector: '#cycle-start-date-input' });
    }

    function closeEditCycleModal() {
        ModalManager.close(editCycleModal);
        isEditingCycle = false;
        editingCycleIndex = null;
        editCycleForm.reset();
    }

    // Payment Cycle Management
    function toLocalMidnightIso(dateObj) {
        const localDate = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 0, 0, 0, 0);
        return localDate.toISOString();
    }

    function getBiweeklyTemplateAnchorDate(baseDate = parseDateInput(getTodayDateString())) {
        const anchor = new Date(2025, 11, 13); // 2025-12-13 from the provided interpreter sheet
        const safeBaseDate = baseDate instanceof Date && Number.isFinite(baseDate.getTime()) ? baseDate : new Date();
        const oneDayMs = 24 * 60 * 60 * 1000;
        const deltaDays = Math.floor((safeBaseDate.getTime() - anchor.getTime()) / oneDayMs);
        const periods = Math.floor(deltaDays / 14);
        return addDays(anchor, periods * 14);
    }

    function ensurePaymentCycleTemplateDefaults(force = false) {
        if (paymentCycleTemplateStartDateInput && (force || !paymentCycleTemplateStartDateInput.value)) {
            const cycleStarts = (Array.isArray(paymentCycles) ? paymentCycles : [])
                .map((cycle) => parseOptionalDate(cycle?.startDate))
                .filter((date) => date instanceof Date && Number.isFinite(date.getTime()))
                .sort((a, b) => a.getTime() - b.getTime());
            const seedDate = cycleStarts.length > 0 ? cycleStarts[0] : getBiweeklyTemplateAnchorDate();
            paymentCycleTemplateStartDateInput.value = formatDateForInput(seedDate);
        }
        if (paymentCycleTemplateCountInput && (force || !paymentCycleTemplateCountInput.value)) {
            paymentCycleTemplateCountInput.value = '26';
        }
        if (paymentCycleTemplatePayOffsetInput && (force || !paymentCycleTemplatePayOffsetInput.value)) {
            paymentCycleTemplatePayOffsetInput.value = '7';
        }
    }

    function buildBiweeklyCyclesFromTemplate(startDate, count, payOffsetDays, rate = '') {
        const safeStart = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
        const safeCount = Math.max(1, Math.min(120, Number(count) || 26));
        const safePayOffset = Math.max(0, Math.min(30, Number(payOffsetDays) || 7));
        const cycles = [];

        for (let i = 0; i < safeCount; i += 1) {
            const cycleStart = addDays(safeStart, i * 14);
            const cycleEnd = addDays(cycleStart, 13);
            const payDate = addDays(cycleEnd, safePayOffset);
            cycles.push({
                startDate: toLocalMidnightIso(cycleStart),
                endDate: toLocalMidnightIso(cycleEnd),
                payDate: toLocalMidnightIso(payDate),
                ...(rate ? { rate } : {})
            });
        }

        return cycles;
    }

    function handleGeneratePaymentCyclesFromTemplate() {
        const startDate = parseDateInput(paymentCycleTemplateStartDateInput?.value || '');
        const count = Number(paymentCycleTemplateCountInput?.value || 26);
        const payOffsetDays = Number(paymentCycleTemplatePayOffsetInput?.value || 7);
        const replaceExisting = !!paymentCycleTemplateReplaceToggle?.checked;

        if (!startDate) {
            showAlertModal('Missing Start Date', 'Choose the first cycle start date before generating payment cycles.');
            return;
        }
        if (!Number.isFinite(count) || count < 1) {
            showAlertModal('Invalid Count', 'Choose a valid number of cycles (minimum 1).');
            return;
        }
        if (!Number.isFinite(payOffsetDays) || payOffsetDays < 0) {
            showAlertModal('Invalid Pay Offset', 'Pay offset must be 0 or higher.');
            return;
        }

        const templateRate = String(document.getElementById('payment-cycle-template-rate')?.value || '').trim();
        const generated = buildBiweeklyCyclesFromTemplate(startDate, count, payOffsetDays, templateRate);
        if (!generated.length) {
            showAlertModal('Nothing Generated', 'No payment cycles were generated. Check your template values.');
            return;
        }

        const existing = Array.isArray(paymentCycles) ? paymentCycles.map((cycle) => ({ ...cycle })) : [];
        if (replaceExisting) {
            // Only this rate's cycles are replaced; the other schedules stay as they are.
            paymentCycles = existing.filter((cycle) => !samePaymentCycleScope(getPaymentCycleScope(cycle), templateRate)).concat(generated);
            savePaymentCycles();
            showToast(`Generated ${generated.length} biweekly payment cycle${generated.length === 1 ? '' : 's'}.`);
            return;
        }

        const seen = new Set(existing.map((cycle) => getPaymentCycleDuplicateKey(cycle)).filter(Boolean));
        let added = 0;
        generated.forEach((cycle) => {
            const key = getPaymentCycleDuplicateKey(cycle);
            if (!key || seen.has(key)) return;
            seen.add(key);
            existing.push(cycle);
            added += 1;
        });

        paymentCycles = existing;
        savePaymentCycles();
        showToast(`Generated ${added} new cycle${added === 1 ? '' : 's'} (${generated.length - added} duplicate${generated.length - added === 1 ? '' : 's'} skipped).`);
    }

    function getPaymentCycle_ScopeLabel(cycle) {
        return getPaymentCycleScope(cycle) || 'All other rates';
    }

    function renderPaymentCycles() {
        ensurePaymentCycleTemplateDefaults();
        fillCycleRateSelect(document.getElementById('payment-cycle-template-rate'), document.getElementById('payment-cycle-template-rate')?.value || '');
        if (typeof paymentCyclesToggle !== 'undefined' && paymentCyclesToggle) {
            try { paymentCyclesToggle.checked = paymentCyclesEnabled; } catch (e) { /* ignore */ }
        }
        if (paymentCyclesConfig) {
            if (paymentCyclesEnabled) {
                paymentCyclesConfig.classList.remove('hidden');
            } else {
                paymentCyclesConfig.classList.add('hidden');
            }
        }

        // Show restore backup button only if backup exists (v1.0.9)
        const restoreBackupBtn = document.getElementById('restore-backup-cycles-btn');
        if (restoreBackupBtn) {
            const hasBackup = !!appStorage.getItem('paymentCycles_backup');
            restoreBackupBtn.style.display = hasBackup ? 'block' : 'none';
        }

        if (!paymentCyclesList) return;
        paymentCyclesList.innerHTML = '';
        // If paymentCycles array is empty in memory, try to read stored value (in case it wasn't loaded into memory)
        if ((!Array.isArray(paymentCycles) || paymentCycles.length === 0)) {
            try {
                const raw = appStorage.getItem('paymentCycles');
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) paymentCycles = parsed;
                }
            } catch (e) {
                // ignore
            }
        }

        renderPaymentCyclesCurrentSummary();

        if (!paymentCyclesEnabled) {
            monthlyEarningsCards.classList.remove('hidden');
            paymentCycleEarningsCards.classList.add('hidden');
            setPaymentCyclesListExpanded(false, 0);
            return;
        }

        if (!Array.isArray(paymentCycles) || paymentCycles.length === 0) {
            paymentCyclesList.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-gray-500 dark:text-gray-400">No cycles configured.</td></tr>`;
            setPaymentCyclesListExpanded(false, 0);
            monthlyEarningsCards.classList.add('hidden');
            paymentCycleEarningsCards.classList.remove('hidden');
            return;
        }

        const sortedCycles = [...paymentCycles].sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
        setPaymentCyclesListExpanded(paymentCyclesListExpanded, sortedCycles.length);

        sortedCycles.forEach((cycle, index) => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors';
            const originalIndex = paymentCycles.findIndex(c => c.startDate === cycle.startDate && c.endDate === cycle.endDate && samePaymentCycleScope(getPaymentCycleScope(c), getPaymentCycleScope(cycle)));
            
            const startDisplay = new Date(cycle.startDate).toLocaleDateString(DISPLAY_LOCALE);
            const endDisplay = new Date(cycle.endDate).toLocaleDateString(DISPLAY_LOCALE);
            const payDisplay = new Date(cycle.payDate).toLocaleDateString(DISPLAY_LOCALE);

            row.innerHTML = `
                <td class="px-2 py-2">${startDisplay}</td>
                <td class="px-2 py-2">${endDisplay}</td>
                <td class="px-2 py-2">${payDisplay}</td>
                <td class="px-2 py-2">${escapeHTML(getPaymentCycle_ScopeLabel(cycle))}</td>
                <td class="px-2 py-2 text-right">
                    <button class="edit-cycle-btn text-blue-500 hover:text-blue-700 mr-2" data-index="${originalIndex}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-cycle-btn text-red-500 hover:text-red-700" data-index="${originalIndex}">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            paymentCyclesList.appendChild(row);
        });

        monthlyEarningsCards.classList.add('hidden');
        paymentCycleEarningsCards.classList.toggle('hidden', hasOnlyRateCycles());
    }

    function addPaymentCycle() {
        isEditingCycle = false;
        document.getElementById('edit-cycle-modal-title').textContent = 'Add Payment Cycle';
        fillCycleRateSelect(document.getElementById('cycle-rate-input'), '');
        openEditCycleModal();
    }

    // Restore payment cycles from backup (v1.0.9)
    function restorePaymentCyclesFromBackup() {
        const backup = appStorage.getItem('paymentCycles_backup');
        if (!backup) {
            showToast('No backup available to restore.');
            return;
        }

        showConfirmation(
            'Restore Payment Cycles',
            'Restore payment cycles from backup? This will overwrite current cycles.',
            'Restore',
            () => {
                try {
                    const restored = JSON.parse(backup);
                    if (Array.isArray(restored)) {
                        paymentCycles = restored;
                        appStorage.setItem('paymentCycles', JSON.stringify(paymentCycles));
                        renderPaymentCycles();
                        showToast('Payment cycles restored from backup.');
                    } else {
                        showToast('Backup data is invalid.');
                    }
                } catch (e) {
                    console.error('Error restoring backup:', e);
                    showToast('Error restoring backup. See console for details.');
                }
            }
        );
    }

    function editPaymentCycle(index) {
        const cycleToEdit = paymentCycles[index];
        isEditingCycle = true;
        editingCycleIndex = index;
        document.getElementById('edit-cycle-modal-title').textContent = 'Edit Payment Cycle';

        cycleStartDateInput.value = cycleToEdit.startDate.split('T')[0];
        cycleEndDateInput.value = cycleToEdit.endDate.split('T')[0];
        cyclePayDateInput.value = cycleToEdit.payDate.split('T')[0];
        fillCycleRateSelect(document.getElementById('cycle-rate-input'), getPaymentCycleScope(cycleToEdit));
        openEditCycleModal();
    }

    function handleEditCycleFormSubmit(e) {
        e.preventDefault();

        const startDate = new Date(cycleStartDateInput.value);
        const endDate = new Date(cycleEndDateInput.value);
        const payDate = new Date(cyclePayDateInput.value);

        if (!startDate || !endDate || !payDate) {
            showAlertModal('Missing Dates', 'Please fill in all dates.');
            return;
        }

        const start = new Date(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate());
        const end = new Date(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate());
        const pay = new Date(payDate.getUTCFullYear(), payDate.getUTCMonth(), payDate.getUTCDate());

        if (end < start) {
            showAlertModal('Invalid Date Range', 'End date cannot be before start date.');
            return;
        }

        const newCycle = {
            startDate: start.toISOString(),
            endDate: end.toISOString(),
            payDate: pay.toISOString()
        };
        const chosenRate = String(document.getElementById('cycle-rate-input')?.value || '').trim();
        if (chosenRate) newCycle.rate = chosenRate;

        if (isEditingCycle) {
            paymentCycles[editingCycleIndex] = newCycle;
        } else {
            paymentCycles.push(newCycle);
        }

        savePaymentCycles();
        closeEditCycleModal();
        showToast('Payment cycle saved!');
    }
    
    function updateCallLogFilterButtons() {
        const buttons = [filterTodayBtn, filterWeekBtn, filterMonthBtn];
        buttons.forEach(btn => {
            btn.classList.remove('bg-blue-500', 'text-white', 'dark:bg-blue-600', 'dark:text-white');
            btn.classList.add('bg-gray-200', 'text-gray-700', 'dark:bg-gray-700', 'dark:text-gray-200');
        });

        const activeBtn = document.getElementById(`filter-${callLogFilter}`);
        if (activeBtn) {
            activeBtn.classList.remove('bg-gray-200', 'text-gray-700', 'dark:bg-gray-700', 'dark:text-gray-200');
            activeBtn.classList.add('bg-blue-500', 'text-white', 'dark:bg-blue-600', 'dark:text-white');
        }

        updateCallLogNavigationButtons();
    }

    function getOrCreateToastStack() {
        let stack = document.getElementById('app-toast-stack');
        if (stack) return stack;
        stack = document.createElement('div');
        stack.id = 'app-toast-stack';
        stack.className = 'app-toast-stack';
        stack.setAttribute('aria-live', 'polite');
        stack.setAttribute('aria-atomic', 'false');
        document.body.appendChild(stack);
        return stack;
    }

    function inferToastVariant(message) {
        const msg = String(message || '').toLowerCase();
        if (msg.includes('error') || msg.includes('invalid') || msg.includes('could not') || msg.includes('failed')) return 'error';
        if (msg.includes('warning') || msg.includes('enable') || msg.includes('missing')) return 'warning';
        if (msg.includes('saved') || msg.includes('completed') || msg.includes('imported') || msg.includes('restored') || msg.includes('generated') || msg.includes('started') || msg.includes('resumed') || msg.includes('reached') || msg.includes('unlocked')) return 'success';
        return 'info';
    }

    function showToast(message, options = {}) {
        const text = String(message ?? '').trim();
        if (!text) return;

        const stack = getOrCreateToastStack();
        const variant = ['success', 'error', 'warning', 'info'].includes(options.variant)
            ? options.variant
            : inferToastVariant(text);
        const durationMs = Number.isFinite(options.durationMs) ? Math.max(1200, options.durationMs) : 3200;
        const iconByVariant = {
            success: 'fa-check-circle',
            error: 'fa-triangle-exclamation',
            warning: 'fa-circle-exclamation',
            info: 'fa-circle-info'
        };

        const toast = document.createElement('div');
        toast.className = `app-toast app-toast-${variant}`;
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.setAttribute('aria-atomic', 'true');
        toast.innerHTML = `
            <span class="app-toast-icon"><i class="fas ${iconByVariant[variant] || iconByVariant.info}"></i></span>
            <span class="app-toast-message"></span>
            <button type="button" class="app-toast-close" aria-label="Dismiss notification">&times;</button>
        `;
        const messageEl = toast.querySelector('.app-toast-message');
        if (messageEl) messageEl.textContent = text;

        const closeToast = () => {
            if (!toast.parentNode || toast.dataset.closing === '1') return;
            toast.dataset.closing = '1';
            if (toast._closeTimer) clearTimeout(toast._closeTimer);
            toast.classList.remove('is-visible');
            toast.classList.add('is-exiting');
            window.setTimeout(() => {
                toast.remove();
                if (!stack.childElementCount) stack.remove();
            }, 220);
        };

        const closeBtn = toast.querySelector('.app-toast-close');
        if (closeBtn) closeBtn.addEventListener('click', closeToast);

        stack.prepend(toast);
        while (stack.childElementCount > 4) {
            const oldest = stack.lastElementChild;
            if (!oldest) break;
            oldest.remove();
        }

        requestAnimationFrame(() => toast.classList.add('is-visible'));
        toast._closeTimer = window.setTimeout(closeToast, durationMs);
    }

    // Feedback Modal Functions
    const feedbackModal = document.getElementById('feedback-modal');
    const closeFeedbackModalBtn = document.getElementById('close-feedback-modal');
    const cancelFeedbackBtn = document.getElementById('cancel-feedback');
    const feedbackForm = document.getElementById('feedback-form');
    const contactUsBtn = document.getElementById('contact-us-btn');
    const mobileContactUsBtn = document.getElementById('mobile-contact-us-btn');
    const supportModal = document.getElementById('support-modal');
    const closeSupportModalBtn = document.getElementById('close-support-modal');
    const cancelSupportModalBtn = document.getElementById('cancel-support-modal');
    const supportDonateBtn = document.getElementById('support-donate-btn');
    const supportKofiBtn = document.getElementById('support-kofi-btn');
    const supportModalPaypalBtn = document.getElementById('support-modal-paypal-btn');
    const supportModalKofiBtn = document.getElementById('support-modal-kofi-btn');
    const mobileOpenChangelogBtn = document.getElementById('mobile-open-changelog-btn');
    const onboardingModal = document.getElementById('onboarding-modal');
    const closeOnboardingModalBtn = document.getElementById('close-onboarding-modal');
    const onboardingDontShowToggle = document.getElementById('onboarding-dont-show-toggle');
    const onboardingQuickStartBtn = document.getElementById('onboarding-quick-start-btn');
    const onboardingCustomizeFirstBtn = document.getElementById('onboarding-customize-first-btn');
    const onboardingSkipBtn = document.getElementById('onboarding-skip-btn');
    const onboardingCues = document.getElementById('onboarding-cues');
    const cueAddRateCard = document.getElementById('cue-add-rate');
    const cueStartCallCard = document.getElementById('cue-start-call');
    const cueOpenSettingsCard = document.getElementById('cue-open-settings');
    const cueAddRateBtn = document.getElementById('cue-add-rate-btn');
    const cueStartCallBtn = document.getElementById('cue-start-call-btn');
    const cueOpenSettingsBtn = document.getElementById('cue-open-settings-btn');
    const onboardingProgressText = document.getElementById('onboarding-progress-text');
    const onboardingStepRate = document.getElementById('onboarding-step-rate');
    const onboardingStepCall = document.getElementById('onboarding-step-call');
    const onboardingStepSettings = document.getElementById('onboarding-step-settings');
    const restartOnboardingBtn = document.getElementById('restart-onboarding-btn');
    const ONBOARDING_STATE_KEY = 'wtt_onboarding_state_v1';
    const ratesCard = document.getElementById('rates-card');
    let onboardingHighlightTimer = null;

    function openFeedbackModal() {
        ModalManager.open(feedbackModal, { focusSelector: '#feedback-name' });
    }

    function closeFeedbackModal() {
        ModalManager.close(feedbackModal);
        feedbackForm.reset();
    }

    const PAYPAL_DONATE_URL = 'https://www.paypal.com/donate/?hosted_button_id=3YPGH7MTRMFTJ';
    const KOFI_SUPPORT_URL = 'https://ko-fi.com/untopo';
    const FOOTER_COLLAPSIBLE_MOBILE_MEDIA_QUERY = '(max-width: 768px)';
    let footerCollapsibleIsMobile = null;

    function isFooterInMobileViewport() {
        return window.matchMedia(FOOTER_COLLAPSIBLE_MOBILE_MEDIA_QUERY).matches;
    }

    function setFooterPanelExpanded(panelEl, expanded) {
        if (!panelEl) return;
        panelEl.classList.toggle('is-open', !!expanded);
        const toggleBtn = panelEl.querySelector('.app-footer-collapsible-toggle');
        if (toggleBtn) {
            toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        }
    }

    function syncFooterCollapsiblePanelsForViewport() {
        if (!footerCollapsiblePanels.length) return;
        const isMobile = isFooterInMobileViewport();
        if (footerCollapsibleIsMobile === isMobile) return;
        footerCollapsibleIsMobile = isMobile;

        footerCollapsiblePanels.forEach((panelEl) => {
            setFooterPanelExpanded(panelEl, !isMobile);
        });
    }

    function initializeFooterCollapsiblePanels() {
        if (!footerCollapsiblePanels.length) return;
        footerCollapsiblePanels.forEach((panelEl) => {
            const toggleBtn = panelEl.querySelector('.app-footer-collapsible-toggle');
            if (!toggleBtn) return;
            toggleBtn.addEventListener('click', () => {
                if (!isFooterInMobileViewport()) return;
                const isOpen = panelEl.classList.contains('is-open');
                setFooterPanelExpanded(panelEl, !isOpen);
            });
        });

        syncFooterCollapsiblePanelsForViewport();
        window.addEventListener('resize', syncFooterCollapsiblePanelsForViewport, { passive: true });
    }

    function openSupportModal() {
        ModalManager.open(supportModal, { focusSelector: '#support-modal-paypal-btn' });
    }

    async function openResourceExternally(resourceId) {
        const resource = getResourceDefinition(resourceId);
        if (!resource?.externalUrl) return;
        if (typeof openExternalUrl === 'function') {
            await openExternalUrl(resource.externalUrl);
            return;
        }
        window.open(resource.externalUrl, '_blank', 'noopener,noreferrer');
    }

    function closeSupportModal() {
        ModalManager.close(supportModal);
    }

    // Session history lives in Call Log > Sessions.
    function openSessionHistoryView() {
        setActiveAppSection('call-log');
        selectCallLogTab('sessions');
    }

    function selectCallLogTab(name) {
        const tabs = { calls: document.getElementById('call-log-tab-calls'), sessions: document.getElementById('call-log-tab-sessions') };
        const panels = { calls: document.getElementById('call-log-calls-panel'), sessions: document.getElementById('call-log-sessions-panel') };
        if (!tabs.calls || !tabs.sessions || !panels.calls || !panels.sessions) return;
        Object.keys(tabs).forEach((key) => {
            const on = key === name;
            tabs[key].classList.toggle('is-active', on);
            tabs[key].setAttribute('aria-selected', String(on));
            panels[key].classList.toggle('hidden', !on);
        });
        if (name === 'sessions') renderSessionHistory();
        try { sessionStorage.setItem('callLogTab', name); } catch (error) { /* optional convenience */ }
    }

    function setupCallLogTabs() {
        document.getElementById('call-log-tab-calls')?.addEventListener('click', () => selectCallLogTab('calls'));
        document.getElementById('call-log-tab-sessions')?.addEventListener('click', () => selectCallLogTab('sessions'));
        let saved = 'calls';
        try { saved = sessionStorage.getItem('callLogTab') === 'sessions' ? 'sessions' : 'calls'; } catch (error) { /* ignore */ }
        selectCallLogTab(saved);
    }

    // ---- Monthly report (read-only: it only reads saved data and never changes it) ----
    let reportYear = new Date().getFullYear();
    let reportMonth = new Date().getMonth();
    let reportTheme = 'dark';
    let shareTheme = 'dark';

    function getReportGeneratedLabel() {
        return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function buildReportForSelectedMonth() {
        return buildMonthlyReport({
            year: reportYear,
            month: reportMonth,
            calls,
            dailyGoal,
            paymentCycles: paymentCyclesEnabled ? paymentCycles : [],
            sessions: sessionHistoryEntries
        });
    }

    function fitReportToWidth() {
        if (!reportScroll || !reportBody) return;
        const available = reportScroll.clientWidth - 24;
        const zoom = available > 0 ? Math.min(1, available / 794) : 1;
        reportBody.style.setProperty('--wtt-report-zoom', String(Math.max(0.3, zoom)));
    }

    function renderReportModal() {
        if (!reportBody) return;
        const report = buildReportForSelectedMonth();
        const now = new Date();
        const isCurrentMonth = reportYear === now.getFullYear() && reportMonth === now.getMonth();
        if (reportMonthLabel) reportMonthLabel.textContent = report.range.label;
        if (reportNextBtn) reportNextBtn.disabled = isCurrentMonth;
        if (reportThemeDarkBtn) {
            reportThemeDarkBtn.classList.toggle('is-active', reportTheme === 'dark');
            reportThemeDarkBtn.setAttribute('aria-pressed', reportTheme === 'dark' ? 'true' : 'false');
        }
        if (reportThemeLightBtn) {
            reportThemeLightBtn.classList.toggle('is-active', reportTheme === 'light');
            reportThemeLightBtn.setAttribute('aria-pressed', reportTheme === 'light' ? 'true' : 'false');
        }
        if (reportPrintBtn) reportPrintBtn.disabled = !report.hasData;
        if (!report.hasData) {
            reportBody.innerHTML = '<div class="wtt-report-empty">No calls saved in ' + escapeHTML(report.range.label) + '. Pick another month with the arrows.</div>';
            return;
        }
        reportBody.innerHTML = renderMonthlyReportHtml(report, reportTheme, getReportGeneratedLabel());
        fitReportToWidth();
    }

    function pickDefaultReportMonth() {
        const now = new Date();
        reportYear = now.getFullYear();
        reportMonth = now.getMonth();
        // Opening on a month with no calls would show an empty page, so start at the latest month that has calls.
        if (!buildReportForSelectedMonth().hasData) {
            const latest = (Array.isArray(calls) ? calls : []).reduce((max, c) => Math.max(max, getCallStartMs(c)), 0);
            if (latest > 0 && latest <= now.getTime()) {
                const d = new Date(latest);
                reportYear = d.getFullYear();
                reportMonth = d.getMonth();
            }
        }
    }

    function openReportModal(triggerEl = null, keepMonth = false) {
        if (!reportModal) return;
        if (!keepMonth) pickDefaultReportMonth();
        if (reportPrintBtn && window.Capacitor) reportPrintBtn.style.display = 'none';
        if (reportPrintHint && window.Capacitor) reportPrintHint.style.display = 'none';
        renderReportModal();
        ModalManager.open(reportModal, { focusSelector: '#report-prev-btn', triggerEl });
        fitReportToWidth();
        trackEvent('report-opened');
    }

    // ---- Share card (a picture of the month; earnings are hidden unless the person turns them on) ----
    function renderShareCard() {
        if (!shareCanvas) return;
        const report = buildReportForSelectedMonth();
        const now = new Date();
        const isCurrentMonth = reportYear === now.getFullYear() && reportMonth === now.getMonth();
        if (shareMonthLabel) shareMonthLabel.textContent = report.range.label;
        if (shareNextBtn) shareNextBtn.disabled = isCurrentMonth;
        const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof File === 'function'
            && (() => { try { return navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch (error) { return false; } })();
        const canDownload = !window.Capacitor;
        if (shareNativeBtn) shareNativeBtn.style.display = canShareFiles && report.hasData ? '' : 'none';
        if (shareDownloadBtn) shareDownloadBtn.style.display = canDownload && report.hasData ? '' : 'none';
        if (shareNote) {
            const noWay = report.hasData && !canShareFiles && !canDownload;
            shareNote.style.display = noWay ? '' : 'none';
            shareNote.textContent = noWay ? 'Sharing pictures is not available in this app yet. Open the web version to save the card.' : '';
        }
        shareCanvas.style.display = report.hasData ? '' : 'none';
        if (shareEmpty) {
            shareEmpty.style.display = report.hasData ? 'none' : '';
            shareEmpty.textContent = report.hasData ? '' : `No calls saved in ${report.range.label}. Pick another month with the arrows.`;
        }
        if (!report.hasData) return;
        if (shareThemeDarkBtn) {
            shareThemeDarkBtn.classList.toggle('is-active', shareTheme === 'dark');
            shareThemeDarkBtn.setAttribute('aria-pressed', shareTheme === 'dark' ? 'true' : 'false');
        }
        if (shareThemeLightBtn) {
            shareThemeLightBtn.classList.toggle('is-active', shareTheme === 'light');
            shareThemeLightBtn.setAttribute('aria-pressed', shareTheme === 'light' ? 'true' : 'false');
        }
        drawShareCard(shareCanvas, buildShareCardData(report, { showEarnings: Boolean(shareShowEarnings && shareShowEarnings.checked) }), shareTheme);
    }

    function openShareModal(triggerEl = null, keepMonth = false) {
        if (!shareModal) return;
        if (!keepMonth) pickDefaultReportMonth();
        if (shareShowEarnings) shareShowEarnings.checked = false; // earnings always start hidden
        renderShareCard();
        ModalManager.open(shareModal, { focusSelector: '#share-prev-btn', triggerEl });
        trackEvent('card-opened');
    }

    function closeShareModal() {
        if (!shareModal) return;
        ModalManager.close(shareModal);
    }

    function shiftShareMonth(delta) {
        const next = new Date(reportYear, reportMonth + delta, 1);
        const now = new Date();
        if (next.getTime() > new Date(now.getFullYear(), now.getMonth(), 1).getTime()) return;
        reportYear = next.getFullYear();
        reportMonth = next.getMonth();
        renderShareCard();
    }

    function getShareCardBlob() {
        return new Promise((resolve) => {
            if (!shareCanvas) { resolve(null); return; }
            try {
                shareCanvas.toBlob((blob) => resolve(blob), 'image/png');
            } catch (error) {
                resolve(null);
            }
        });
    }

    function getShareCardFileName() {
        return `work-time-tracker-${reportYear}-${String(reportMonth + 1).padStart(2, '0')}.png`;
    }

    async function downloadShareCard() {
        const blob = await getShareCardBlob();
        if (!blob) { showToast('Could not create the image.'); return; }
        downloadBlob(blob, getShareCardFileName());
        trackEvent('card-saved');
    }

    async function shareShareCard() {
        const blob = await getShareCardBlob();
        if (!blob) { showToast('Could not create the image.'); return; }
        const file = new File([blob], getShareCardFileName(), { type: 'image/png' });
        try {
            await navigator.share({ files: [file], title: 'My month in calls' });
            trackEvent('card-saved');
        } catch (error) {
            if (error && error.name === 'AbortError') return; // the person closed the share sheet
            showToast('Could not open the share sheet.');
        }
    }

    // ---- Optional sync survey (asks once, anonymous counts only, never touches saved data) ----
    const SYNC_SURVEY_STATE_KEY = 'wtt_sync_survey_state';
    const SYNC_SURVEY_DELAY_MS = 4000;
    const SYNC_SURVEY_RETRY_MS = 15000;
    const SYNC_SURVEY_MAX_TRIES = 40; // about ten minutes of waiting for a quiet moment
    const SYNC_SURVEY_FALLBACK_ENDPOINT = 'https://formspree.io/f/xwvqagvg';
    let syncSurveyBannerEl = null;
    let syncSurveyStep = 0;
    let syncSurveyAnswers = { devices: '', sync: '', comment: '' };

    function readSyncSurveyState() {
        try {
            return normalizeSyncSurveyState(appStorage.getItem(SYNC_SURVEY_STATE_KEY));
        } catch (error) {
            return normalizeSyncSurveyState(null);
        }
    }

    function writeSyncSurveyState(action) {
        try {
            appStorage.setItem(SYNC_SURVEY_STATE_KEY, JSON.stringify(nextSyncSurveyState(action, Date.now())));
        } catch (error) {
            console.warn('Could not persist survey state', error);
        }
    }

    function isBackupReminderShowing() {
        const el = document.getElementById('backup-reminder-banner');
        return Boolean(el && !el.classList.contains('hidden'));
    }

    function canShowSyncSurveyNow() {
        return shouldShowSyncSurvey({
            state: readSyncSurveyState(),
            nowMs: Date.now(),
            callCount: Array.isArray(calls) ? calls.length : 0,
            analyticsOn: isAnalyticsEnabled(),
            isNative: isDesktopTauri || Boolean(window.Capacitor),
            callActive: LiveCallSession.isActive(),
            modalOpen: ModalManager.hasOpen(),
            otherBannerOpen: Boolean(releaseSpotlightBannerEl || syncSurveyBannerEl || isBackupReminderShowing())
        });
    }

    function hideSyncSurveyBanner() {
        if (syncSurveyBannerEl && syncSurveyBannerEl.parentNode) syncSurveyBannerEl.parentNode.removeChild(syncSurveyBannerEl);
        syncSurveyBannerEl = null;
    }

    function renderSyncSurveyBanner() {
        if (syncSurveyBannerEl) return;
        const wrapper = document.createElement('div');
        wrapper.className = 'release-spotlight-banner';
        wrapper.id = 'sync-survey-banner';
        wrapper.setAttribute('role', 'status');
        wrapper.setAttribute('aria-live', 'polite');
        wrapper.innerHTML = `
            <div class="release-spotlight-content">
                <div>
                    <div class="release-spotlight-title">Help decide a future feature</div>
                    <p class="release-spotlight-text">Would you want your calls on more than one device? A few quick questions, anonymous and completely optional.</p>
                    <div class="release-spotlight-actions">
                        <button type="button" class="release-spotlight-btn release-spotlight-btn-primary" data-survey-action="take">Take the survey</button>
                        <button type="button" class="release-spotlight-btn release-spotlight-btn-muted" data-survey-action="later">Maybe later</button>
                        <button type="button" class="release-spotlight-btn release-spotlight-btn-muted" data-survey-action="never">No thanks</button>
                    </div>
                </div>
                <button type="button" class="release-spotlight-close" aria-label="Close survey notice" data-survey-action="later">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        wrapper.querySelectorAll('[data-survey-action]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const action = btn.getAttribute('data-survey-action');
                hideSyncSurveyBanner();
                if (action === 'take') {
                    // Opening counts as "later" until it is finished, so closing it any way never nags again right away.
                    writeSyncSurveyState('later');
                    openSyncSurveyModal();
                    return;
                }
                writeSyncSurveyState(action);
            });
        });
        document.body.appendChild(wrapper);
        syncSurveyBannerEl = wrapper;
    }

    function scheduleSyncSurveyBanner(tries = 0) {
        window.setTimeout(() => {
            if (syncSurveyBannerEl) return;
            if (readSyncSurveyState().status === 'never' || readSyncSurveyState().status === 'done') return;
            if (canShowSyncSurveyNow()) {
                renderSyncSurveyBanner();
                return;
            }
            // Busy right now (a call, another window, another notice): try again a little later, a few times only.
            if (tries + 1 < SYNC_SURVEY_MAX_TRIES) scheduleSyncSurveyBanner(tries + 1);
        }, tries === 0 ? SYNC_SURVEY_DELAY_MS : SYNC_SURVEY_RETRY_MS);
    }

    function renderSyncSurveyOptions(name, list, current) {
        return `<div class="survey-opts" role="radiogroup">${list.map((o) => `
            <label class="survey-opt">
                <input type="radio" name="${name}" value="${escapeHTML(o.value)}"${current === o.value ? ' checked' : ''}>
                <span class="survey-opt-body">
                    <b>${escapeHTML(o.label)}</b>
                    <em>${escapeHTML(o.hint)}</em>
                    ${Array.isArray(o.tags) ? `<span class="survey-tags">${o.tags.map((t, i) => `<span class="survey-tag${i === 0 ? ' is-good' : ''}">${escapeHTML(t)}</span>`).join('')}</span>` : ''}
                </span>
            </label>`).join('')}</div>`;
    }

    function renderSyncSurveyProgress(n) {
        return `<div class="survey-progress" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'is-on' : ''}"></i>`).join('')}</div>`;
    }

    function renderSyncSurveyHead(eyebrow, title) {
        return `<button type="button" id="survey-close" aria-label="Close" class="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"><i class="fas fa-times"></i></button>
            <div class="survey-eyebrow">${escapeHTML(eyebrow)}</div>
            <h2 id="sync-survey-title" class="text-2xl font-poppins font-semibold text-gray-900 dark:text-gray-100 mb-3">${escapeHTML(title)}</h2>`;
    }

    const SYNC_SURVEY_PRIVACY = '<p class="survey-privacy">Anonymous. No name, no email, no calls and no earnings. Only the option you pick is counted. It follows your "Share anonymous usage counts" setting.</p>';
    const SYNC_SURVEY_BTN_BACK = 'bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 px-4 py-2 rounded hover:bg-gray-400 dark:hover:bg-gray-700 transition';
    const SYNC_SURVEY_BTN_NEXT = 'survey-primary btn-primary text-white px-4 py-2 rounded transition';

    function renderSyncSurveyModal() {
        if (!syncSurveyDialog) return;
        let html = '';
        if (syncSurveyStep === 0) {
            html = `${renderSyncSurveyHead('Future feature', 'Your calls on more than one device')}
                <p class="survey-lead">Today everything stays on your device. We are thinking about ways to keep two devices in sync. Nothing changes unless you choose it. These are the options:</p>
                <div class="survey-explain">
                    <div><h3>1. Keep it as it is</h3><p>All data stays on your device. You use backups to move it.</p></div>
                    <div><h3>2. Direct connection</h3><p>Link two devices with a QR code. They share data directly and nothing is stored online. Both need to be open to sync.</p></div>
                    <div><h3>3. Optional account</h3><p>Your data is also stored online so every device stays in sync, even when one is off. You can choose how it is protected.</p></div>
                    <div><h3>4. Both</h3><p>Use the direct connection with no account, or add an account if you want sync even when a device is off. You choose.</p></div>
                </div>${SYNC_SURVEY_PRIVACY}
                <div class="flex gap-2 justify-end mt-4"><button type="button" id="survey-cancel" class="${SYNC_SURVEY_BTN_BACK}">Not now</button><button type="button" id="survey-next" class="${SYNC_SURVEY_BTN_NEXT}">Start</button></div>`;
        } else if (syncSurveyStep === 1) {
            html = `${renderSyncSurveyHead('Question 1', 'Do you use Work Time Tracker on more than one device?')}${renderSyncSurveyProgress(1)}
                ${renderSyncSurveyOptions('devices', SYNC_SURVEY_DEVICES, syncSurveyAnswers.devices)}
                <div class="flex gap-2 justify-between mt-4"><button type="button" id="survey-back" class="${SYNC_SURVEY_BTN_BACK}">Back</button><button type="button" id="survey-next" class="${SYNC_SURVEY_BTN_NEXT}"${syncSurveyAnswers.devices ? '' : ' disabled'}>Next</button></div>`;
        } else if (syncSurveyStep === 2) {
            html = `${renderSyncSurveyHead('Question 2', 'Which option would you prefer?')}${renderSyncSurveyProgress(2)}
                ${renderSyncSurveyOptions('sync', SYNC_SURVEY_OPTIONS, syncSurveyAnswers.sync)}
                <div class="flex gap-2 justify-between mt-4"><button type="button" id="survey-back" class="${SYNC_SURVEY_BTN_BACK}">Back</button><button type="button" id="survey-next" class="${SYNC_SURVEY_BTN_NEXT}"${syncSurveyAnswers.sync ? '' : ' disabled'}>Next</button></div>`;
        } else if (syncSurveyStep === 3) {
            html = `${renderSyncSurveyHead('Last one, optional', 'Anything you want us to know?')}${renderSyncSurveyProgress(3)}
                <label for="survey-comment" class="survey-lead">What would worry you, or what would you need to feel comfortable?</label>
                <textarea id="survey-comment" maxlength="1000" class="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-500 mt-2" placeholder="Optional. Written in your own words.">${escapeHTML(syncSurveyAnswers.comment)}</textarea>
                <p class="survey-privacy">A written comment is separate from the anonymous counts. It is sent as a message to the project only if you write something. Do not include personal details. Leave it empty to skip.</p>
                <div class="flex gap-2 justify-between mt-4"><button type="button" id="survey-back" class="${SYNC_SURVEY_BTN_BACK}">Back</button><button type="button" id="survey-send" class="${SYNC_SURVEY_BTN_NEXT}">Send answers</button></div>`;
        } else {
            html = `${renderSyncSurveyHead('Done', 'Thank you')}
                <p class="survey-lead">Your answers help decide what gets built, or whether anything does. You will not be asked again.</p>
                <div class="flex justify-end mt-4"><button type="button" id="survey-finish" class="${SYNC_SURVEY_BTN_NEXT}">Close</button></div>`;
        }
        syncSurveyDialog.innerHTML = html;
        bindSyncSurveyModal();
        const focusTarget = syncSurveyDialog.querySelector('input:checked') || syncSurveyDialog.querySelector('textarea') || syncSurveyDialog.querySelector('.survey-primary:not(:disabled)') || syncSurveyDialog.querySelector('#survey-close');
        if (focusTarget) focusTarget.focus({ preventScroll: true });
    }

    function saveSyncSurveyComment() {
        const field = document.getElementById('survey-comment');
        if (field) syncSurveyAnswers.comment = field.value;
    }

    async function sendSyncSurveyComment(comment) {
        const text = String(comment || '').trim().slice(0, 1000);
        if (!text) return true;
        try {
            const body = new FormData();
            body.append('name', 'Sync survey (anonymous)');
            body.append('message', text);
            body.append('_subject', 'Sync survey comment');
            const response = await fetch(feedbackForm?.action || SYNC_SURVEY_FALLBACK_ENDPOINT, { method: 'POST', body, headers: { 'Accept': 'application/json' } });
            return response.ok;
        } catch (error) {
            return false;
        }
    }

    async function finishSyncSurvey() {
        saveSyncSurveyComment();
        const answers = { ...syncSurveyAnswers };
        writeSyncSurveyState('done'); // first, so a second tap can never count twice
        buildSyncSurveyEvents(answers).forEach((name) => trackEvent(name));
        syncSurveyStep = 4;
        renderSyncSurveyModal();
        if (!(await sendSyncSurveyComment(answers.comment))) {
            showToast('Your answers were counted, but your comment could not be sent.');
        }
    }

    function bindSyncSurveyModal() {
        const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
        on('survey-close', closeSyncSurveyModal);
        on('survey-cancel', closeSyncSurveyModal);
        on('survey-finish', closeSyncSurveyModal);
        on('survey-back', () => { saveSyncSurveyComment(); syncSurveyStep -= 1; renderSyncSurveyModal(); });
        on('survey-next', () => { syncSurveyStep += 1; renderSyncSurveyModal(); });
        on('survey-send', () => { void finishSyncSurvey(); });
        syncSurveyDialog.querySelectorAll('input[type="radio"]').forEach((radio) => {
            radio.addEventListener('change', () => {
                syncSurveyAnswers[radio.name] = radio.value;
                const next = document.getElementById('survey-next');
                if (next) next.disabled = false;
            });
        });
    }

    function openSyncSurveyModal() {
        if (!syncSurveyModal) return;
        syncSurveyStep = 0;
        syncSurveyAnswers = { devices: '', sync: '', comment: '' };
        renderSyncSurveyModal();
        ModalManager.open(syncSurveyModal, { focusSelector: '#survey-next' });
    }

    function closeSyncSurveyModal() {
        if (!syncSurveyModal) return;
        ModalManager.close(syncSurveyModal);
    }

    function closeReportModal() {
        if (!reportModal) return;
        ModalManager.close(reportModal);
    }

    function shiftReportMonth(delta) {
        const next = new Date(reportYear, reportMonth + delta, 1);
        const now = new Date();
        if (next.getTime() > new Date(now.getFullYear(), now.getMonth(), 1).getTime()) return;
        reportYear = next.getFullYear();
        reportMonth = next.getMonth();
        renderReportModal();
    }

    function printReport() {
        const report = buildReportForSelectedMonth();
        if (!report.hasData) return;
        let root = document.getElementById('report-print-root');
        if (!root) {
            root = document.createElement('div');
            root.id = 'report-print-root';
            document.body.appendChild(root);
        }
        root.innerHTML = renderMonthlyReportHtml(report, reportTheme, getReportGeneratedLabel());
        document.body.classList.add('is-printing-report');
        const cleanup = () => {
            document.body.classList.remove('is-printing-report');
            root.innerHTML = '';
            window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup);
        try {
            window.print();
        } catch (error) {
            cleanup();
            showToast('Printing is not available here.');
        }
    }


    function setSessionHistoryEditorError(message = '') {
        if (!sessionHistoryEditorError) return;
        const text = String(message || '').trim();
        sessionHistoryEditorError.textContent = text;
        sessionHistoryEditorError.style.display = text ? '' : 'none';
    }

    function updateSessionHistoryEditorPreview() {
        if (!sessionHistoryEditorPreviewBody) return null;
        const startMs = Date.parse(sessionHistoryEditorStartInput?.value || '');
        const endMs = Date.parse(sessionHistoryEditorEndInput?.value || '');
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
            sessionHistoryEditorPreviewBody.textContent = 'Choose a valid start and end time to preview the rebuilt session.';
            return null;
        }
        if (endMs <= startMs) {
            sessionHistoryEditorPreviewBody.textContent = 'End time must be later than start time.';
            return null;
        }
        const previewEntry = sessionHistoryEditingId
            ? normalizeSessionHistoryEntries(sessionHistoryEntries).find((entry) => String(entry.id) === String(sessionHistoryEditingId))
            : null;
        const metrics = computeCompletedSessionMetricsForWindow(startMs, endMs, previewEntry?.pauses);
        if (!metrics) {
            sessionHistoryEditorPreviewBody.textContent = 'Could not build session metrics for this range.';
            return null;
        }
        const lengthMs = metrics.endedAtMs - metrics.startedAtMs;
        sessionHistoryEditorPreviewBody.innerHTML = [
            `<strong>Length:</strong> ${escapeHTML(formatTime(lengthMs))}`,
            `<strong>Calls:</strong> ${metrics.callCount}`,
            `<strong>Talk:</strong> ${escapeHTML(formatTime(metrics.talkMs))}`,
            `<strong>Idle:</strong> ${escapeHTML(formatTime(metrics.idleMs))}`,
            `<strong>Utilization:</strong> ${escapeHTML(formatSessionPercent(metrics.utilization))}`,
            `<strong>Earned:</strong> ${escapeHTML(formatEarnings(metrics.earned))}`
        ].join(' <span aria-hidden="true">|</span> ');
        return metrics;
    }

    function openSessionHistoryEditor(entryId = null, triggerEl = null) {
        if (!sessionHistoryEditorModal) return;
        const entries = normalizeSessionHistoryEntries(sessionHistoryEntries);
        const existingEntry = entryId ? entries.find((entry) => String(entry.id) === String(entryId)) : null;
        sessionHistoryEditingId = existingEntry?.id || null;
        if (sessionHistoryEditorTitle) {
            sessionHistoryEditorTitle.innerHTML = existingEntry
                ? '<i class="fas fa-pen-to-square text-indigo-500 mr-2"></i>Edit Session'
                : '<i class="fas fa-plus-circle text-indigo-500 mr-2"></i>Add Session';
        }
        const now = new Date();
        const defaultEnd = existingEntry ? new Date(existingEntry.endedAtMs) : new Date(now.getTime());
        const defaultStart = existingEntry
            ? new Date(existingEntry.startedAtMs)
            : new Date(now.getTime() - (60 * 60 * 1000));
        if (sessionHistoryEditorStartInput) sessionHistoryEditorStartInput.value = formatDateTimeLocalInput(defaultStart);
        if (sessionHistoryEditorEndInput) sessionHistoryEditorEndInput.value = formatDateTimeLocalInput(defaultEnd);
        setSessionHistoryEditorError('');
        updateSessionHistoryEditorPreview();
        ModalManager.open(sessionHistoryEditorModal, {
            focusSelector: '#session-history-editor-start',
            triggerEl
        });
    }

    function closeSessionHistoryEditor() {
        if (!sessionHistoryEditorModal) return;
        ModalManager.close(sessionHistoryEditorModal);
        sessionHistoryEditingId = null;
        setSessionHistoryEditorError('');
    }

    function saveSessionHistoryEditor() {
        const startMs = Date.parse(sessionHistoryEditorStartInput?.value || '');
        const endMs = Date.parse(sessionHistoryEditorEndInput?.value || '');
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
            setSessionHistoryEditorError('Please choose both start and end time.');
            return;
        }
        if (endMs <= startMs) {
            setSessionHistoryEditorError('End time must be later than start time.');
            return;
        }
        const existingEntry = sessionHistoryEditingId
            ? normalizeSessionHistoryEntries(sessionHistoryEntries).find((entry) => String(entry.id) === String(sessionHistoryEditingId))
            : null;
        const metrics = computeCompletedSessionMetricsForWindow(startMs, endMs, existingEntry?.pauses);
        if (!metrics) {
            setSessionHistoryEditorError('Could not build session metrics for this range.');
            return;
        }
        const keptPauses = normalizeSessionPauses(existingEntry?.pauses, metrics.startedAtMs, metrics.endedAtMs);
        const entry = {
            id: existingEntry?.id || `${endMs}-${Math.random().toString(16).slice(2, 8)}`,
            startedAtMs: metrics.startedAtMs,
            endedAtMs: metrics.endedAtMs,
            talkMs: metrics.talkMs,
            idleMs: metrics.idleMs,
            availableMs: metrics.availableMs,
            utilization: metrics.utilization,
            callCount: metrics.callCount,
            // When the pauses of this session are known, the count follows them; older sessions keep their count.
            pauseCount: Array.isArray(existingEntry?.pauses) && existingEntry.pauses.length > 0 ? keptPauses.length : (existingEntry?.pauseCount || 0),
            pauses: keptPauses,
            startedBy: normalizeSessionActor(existingEntry?.startedBy),
            endedBy: normalizeSessionActor(existingEntry?.endedBy),
            earned: metrics.earned
        };
        upsertSessionHistoryEntry(entry);
        renderSessionHistory();
        closeSessionHistoryEditor();
        showToast(existingEntry ? 'Session updated.' : 'Session added.');
    }

    async function openSupportDestination(url) {
        await openExternalUrl(url);
        closeSupportModal();
    }

    function createDefaultOnboardingState() {
        return {
            seen: false,
            dismissAll: false,
            dismissed: { rate: false, call: false, settings: false },
            completed: { rate: false, call: false, settings: false }
        };
    }

    function loadOnboardingState() {
        try {
            const parsed = JSON.parse(appStorage.getItem(ONBOARDING_STATE_KEY) || '{}');
            const dismissed = parsed?.dismissed && typeof parsed.dismissed === 'object' ? parsed.dismissed : {};
            const completed = parsed?.completed && typeof parsed.completed === 'object' ? parsed.completed : {};
            return {
                seen: !!parsed.seen,
                dismissAll: !!parsed.dismissAll,
                dismissed: {
                    rate: !!dismissed.rate,
                    call: !!dismissed.call,
                    settings: !!dismissed.settings
                },
                completed: {
                    rate: !!completed.rate,
                    call: !!completed.call,
                    settings: !!completed.settings
                }
            };
        } catch (e) {
            return createDefaultOnboardingState();
        }
    }

    function saveOnboardingState(state) {
        try {
            appStorage.setItem(ONBOARDING_STATE_KEY, JSON.stringify(state));
        } catch (e) {
            console.warn('Could not save onboarding state', e);
        }
    }

    function closeOnboardingModal() {
        if (!onboardingModal) return;
        ModalManager.close(onboardingModal);
    }

    function getOnboardingCompletionState() {
        const state = loadOnboardingState();
        return {
            rate: rates.length > 0 || !!state.completed?.rate,
            call: calls.length > 0 || !!state.completed?.call,
            settings: !!state.completed?.settings
        };
    }

    function updateOnboardingProgressUI() {
        const completion = getOnboardingCompletionState();
        const doneCount = [completion.rate, completion.call, completion.settings].filter(Boolean).length;

        if (onboardingProgressText) onboardingProgressText.textContent = `Progress: ${doneCount}/3`;
        if (onboardingStepRate) onboardingStepRate.classList.toggle('done', completion.rate);
        if (onboardingStepCall) onboardingStepCall.classList.toggle('done', completion.call);
        if (onboardingStepSettings) onboardingStepSettings.classList.toggle('done', completion.settings);
    }

    function highlightOnboardingTarget(targetEl) {
        if (!targetEl) return;
        if (onboardingHighlightTimer) clearTimeout(onboardingHighlightTimer);
        targetEl.classList.remove('onboarding-highlight-target');
        requestAnimationFrame(() => {
            targetEl.classList.add('onboarding-highlight-target');
            onboardingHighlightTimer = setTimeout(() => {
                targetEl.classList.remove('onboarding-highlight-target');
            }, 1800);
        });
    }

    function runQuickStartFlow() {
        if (rates.length === 0) {
            ratesCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            showRateAddBtn?.click();
            highlightOnboardingTarget(ratesCard || showRateAddBtn);
            return;
        }
        if (calls.length === 0) {
            callControlsCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            highlightOnboardingTarget(callControlsCard || startCallBtn);
            highlightOnboardingTarget(startCallBtn);
            return;
        }
        openSettingsView(settingsToggleBtn);
    }

    function updateOnboardingCues() {
        if (!onboardingCues) return;
        const state = loadOnboardingState();
        const completion = getOnboardingCompletionState();
        updateOnboardingProgressUI();
        if (state.dismissAll || !state.seen) {
            onboardingCues.style.display = 'none';
            return;
        }

        const showRateCue = !completion.rate && !state.dismissed.rate;
        const showCallCue = completion.rate && !completion.call && !state.dismissed.call;
        const showSettingsCue = completion.rate && completion.call && !completion.settings && !state.dismissed.settings;
        const activeCue = showRateCue ? 'rate' : (showCallCue ? 'call' : (showSettingsCue ? 'settings' : 'none'));

        if (cueAddRateCard) {
            cueAddRateCard.style.display = activeCue === 'rate' ? '' : 'none';
        }
        if (cueStartCallCard) {
            cueStartCallCard.style.display = activeCue === 'call' ? '' : 'none';
        }
        if (cueOpenSettingsCard) {
            cueOpenSettingsCard.style.display = activeCue === 'settings' ? '' : 'none';
        }

        onboardingCues.style.display = activeCue !== 'none' ? '' : 'none';
    }

    function markOnboardingCueDismissed(key) {
        const state = loadOnboardingState();
        state.dismissed[key] = true;
        state.seen = true;
        saveOnboardingState(state);
        updateOnboardingCues();
    }

    function markOnboardingStepComplete(key) {
        const state = loadOnboardingState();
        if (!state.completed || typeof state.completed !== 'object') {
            state.completed = { rate: false, call: false, settings: false };
        }
        state.completed[key] = true;
        saveOnboardingState(state);
        updateOnboardingCues();
    }

    function resetOnboardingFlow() {
        const state = createDefaultOnboardingState();
        saveOnboardingState(state);
        if (onboardingDontShowToggle) onboardingDontShowToggle.checked = false;
        updateOnboardingProgressUI();
        updateOnboardingCues();
        closePaymentCyclesManagerPanel();
        closeFloatingControlsSettingsModal();
        closeDataHubModal();
        closeSettingsView();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        window.setTimeout(() => {
            openOnboardingModalIfNeeded(true);
        }, 180);
    }

    function openOnboardingModalIfNeeded(force = false) {
        if (!onboardingModal) return;
        const state = loadOnboardingState();
        const hasExistingData = rates.length > 0 || calls.length > 0;
        updateOnboardingProgressUI();
        if (!force && (state.seen || state.dismissAll || hasExistingData)) {
            updateOnboardingCues();
            return;
        }
        ModalManager.open(onboardingModal, { focusSelector: '#onboarding-quick-start-btn' });
    }

    if (contactUsBtn) {
        contactUsBtn.addEventListener('click', openFeedbackModal);
    }
    if (mobileContactUsBtn) {
        mobileContactUsBtn.addEventListener('click', openFeedbackModal);
    }
    if (supportDonateBtn) {
        supportDonateBtn.addEventListener('click', openSupportModal);
    }
    if (sidebarDonateBtn) {
        sidebarDonateBtn.addEventListener('click', openSupportModal);
    }
    if (mobileDonateBtn) {
        mobileDonateBtn.addEventListener('click', openSupportModal);
    }
    if (resourcesCatalog) {
        resourcesCatalog.addEventListener('click', async (event) => {
            const toggleBtn = event.target?.closest?.('[data-resource-toggle]');
            if (toggleBtn) {
                toggleResourceActive(toggleBtn.getAttribute('data-resource-toggle'));
                return;
            }
            const openBtn = event.target?.closest?.('[data-resource-open]');
            if (openBtn) {
                await openResourceExternally(openBtn.getAttribute('data-resource-open'));
            }
        });
    }
    if (resourcesActiveGrid) {
        resourcesActiveGrid.addEventListener('click', async (event) => {
            const toggleBtn = event.target?.closest?.('[data-resource-toggle]');
            if (toggleBtn) {
                toggleResourceActive(toggleBtn.getAttribute('data-resource-toggle'));
                return;
            }
            const suggestionBtn = event.target?.closest?.('[data-smart-suggestion-index]');
            if (suggestionBtn) {
                await applyAddressSuggestion(suggestionBtn.getAttribute('data-smart-suggestion-index'));
                return;
            }
            const recentBtn = event.target?.closest?.('[data-term-recent]');
            if (recentBtn) {
                await runTermAssistantLookup(
                    recentBtn.getAttribute('data-term-recent'),
                    recentBtn.getAttribute('data-term-source'),
                    recentBtn.getAttribute('data-term-target')
                );
                return;
            }
            const candidateBtn = event.target?.closest?.('[data-term-candidate-index]');
            if (candidateBtn) {
                await selectTermAssistantCandidate(candidateBtn.getAttribute('data-term-candidate-index'));
                return;
            }
            const smartRecentBtn = event.target?.closest?.('[data-smart-recent]');
            if (smartRecentBtn) {
                await runSmartAddressLookup(smartRecentBtn.getAttribute('data-smart-recent'));
                return;
            }
            const swapBtn = event.target?.closest?.('[data-term-swap]');
            if (swapBtn) {
                const nextSource = termAssistantState.targetLang;
                const nextTarget = termAssistantState.sourceLang;
                termAssistantState.sourceLang = nextSource;
                termAssistantState.targetLang = nextTarget;
                renderActiveResources();
                return;
            }
            const openBtn = event.target?.closest?.('[data-resource-open]');
            if (openBtn) {
                await openResourceExternally(openBtn.getAttribute('data-resource-open'));
            }
        });
        resourcesActiveGrid.addEventListener('submit', async (event) => {
            const smartForm = event.target?.closest?.('[data-smart-address-form]');
            if (smartForm) {
                event.preventDefault();
                const formData = new FormData(smartForm);
                await runSmartAddressLookup(formData.get('smart_query'));
                return;
            }
            const termForm = event.target?.closest?.('[data-term-assistant-form]');
            if (termForm) {
                event.preventDefault();
                const formData = new FormData(termForm);
                await runTermAssistantLookup(formData.get('query'), formData.get('source'), formData.get('target'));
            }
        });
        resourcesActiveGrid.addEventListener('input', (event) => {
            const smartInput = event.target?.closest?.('#zip-resource-smart-input');
            if (smartInput) {
                zipLookupState.query = smartInput.value;
                queueAddressSuggestions(smartInput.value);
            }
        });
    }
    if (supportKofiBtn) {
        supportKofiBtn.addEventListener('click', openSupportModal);
    }
    if (openSessionHistoryBtn) {
        openSessionHistoryBtn.addEventListener('click', openSessionHistoryView);
    }
    if (openReportBtn) openReportBtn.addEventListener('click', () => openReportModal(openReportBtn));
    if (closeReportBtn) closeReportBtn.addEventListener('click', closeReportModal);
    if (reportPrevBtn) reportPrevBtn.addEventListener('click', () => shiftReportMonth(-1));
    if (reportNextBtn) reportNextBtn.addEventListener('click', () => shiftReportMonth(1));
    if (reportPrintBtn) reportPrintBtn.addEventListener('click', printReport);
    if (reportThemeDarkBtn) reportThemeDarkBtn.addEventListener('click', () => { reportTheme = 'dark'; renderReportModal(); });
    if (reportThemeLightBtn) reportThemeLightBtn.addEventListener('click', () => { reportTheme = 'light'; renderReportModal(); });
    window.addEventListener('resize', fitReportToWidth);
    if (reportShareCardBtn) reportShareCardBtn.addEventListener('click', () => { closeReportModal(); openShareModal(reportShareCardBtn, true); });
    if (shareReportBtn) shareReportBtn.addEventListener('click', () => { closeShareModal(); openReportModal(shareReportBtn, true); });
    if (shareThemeDarkBtn) shareThemeDarkBtn.addEventListener('click', () => { shareTheme = 'dark'; renderShareCard(); });
    if (shareThemeLightBtn) shareThemeLightBtn.addEventListener('click', () => { shareTheme = 'light'; renderShareCard(); });
    if (openShareCardBtn) openShareCardBtn.addEventListener('click', () => openShareModal(openShareCardBtn));
    if (closeShareBtn) closeShareBtn.addEventListener('click', closeShareModal);
    if (sharePrevBtn) sharePrevBtn.addEventListener('click', () => shiftShareMonth(-1));
    if (shareNextBtn) shareNextBtn.addEventListener('click', () => shiftShareMonth(1));
    if (shareShowEarnings) shareShowEarnings.addEventListener('change', renderShareCard);
    if (shareDownloadBtn) shareDownloadBtn.addEventListener('click', downloadShareCard);
    if (shareNativeBtn) shareNativeBtn.addEventListener('click', shareShareCard);
    if (sessionHistoryAddBtn) {
        sessionHistoryAddBtn.addEventListener('click', () => openSessionHistoryEditor(null, sessionHistoryAddBtn));
    }
    if (sessionHistoryList) {
        sessionHistoryList.addEventListener('click', (event) => {
            const detailsBtn = event.target?.closest?.('[data-session-history-details]');
            if (detailsBtn) {
                const id = detailsBtn.getAttribute('data-session-history-details');
                const panel = Array.from(sessionHistoryList.querySelectorAll('[data-session-history-details-for]'))
                    .find((el) => el.getAttribute('data-session-history-details-for') === id);
                if (panel) {
                    const open = panel.classList.toggle('hidden') === false;
                    detailsBtn.setAttribute('aria-expanded', String(open));
                }
                return;
            }
            const editBtn = event.target?.closest?.('[data-session-history-edit]');
            if (editBtn) {
                openSessionHistoryEditor(editBtn.getAttribute('data-session-history-edit'), editBtn);
                return;
            }
            const deleteBtn = event.target?.closest?.('[data-session-history-delete]');
            if (!deleteBtn) return;
            const entryId = deleteBtn.getAttribute('data-session-history-delete');
            showConfirmation(
                'Delete Session',
                'This will remove the selected completed session from history.',
                'Delete',
                () => {
                    removeSessionHistoryEntry(entryId);
                    renderSessionHistory();
                    showToast('Session deleted.');
                },
                {
                    loadingText: 'Deleting session...',
                    successText: 'Session deleted.'
                }
            );
        });
    }
    if (closeSessionHistoryEditorModalBtn) {
        closeSessionHistoryEditorModalBtn.addEventListener('click', closeSessionHistoryEditor);
    }
    if (cancelSessionHistoryEditorBtn) {
        cancelSessionHistoryEditorBtn.addEventListener('click', closeSessionHistoryEditor);
    }
    if (saveSessionHistoryEditorBtn) {
        saveSessionHistoryEditorBtn.addEventListener('click', saveSessionHistoryEditor);
    }
    [sessionHistoryEditorStartInput, sessionHistoryEditorEndInput].filter(Boolean).forEach((inputEl) => {
        inputEl.addEventListener('input', () => {
            setSessionHistoryEditorError('');
            updateSessionHistoryEditorPreview();
        });
        inputEl.addEventListener('change', () => {
            setSessionHistoryEditorError('');
            updateSessionHistoryEditorPreview();
        });
    });
    if (closePatternsDetailModalBtn) {
        closePatternsDetailModalBtn.addEventListener('click', closePatternsDetailModal);
    }
    if (donePatternsDetailBtn) {
        donePatternsDetailBtn.addEventListener('click', closePatternsDetailModal);
    }
    if (patternsDetailPrevBtn) {
        patternsDetailPrevBtn.addEventListener('click', () => shiftPatternsDetail(-1));
    }
    if (patternsDetailNextBtn) {
        patternsDetailNextBtn.addEventListener('click', () => shiftPatternsDetail(1));
    }
    initializeFooterCollapsiblePanels();
    if (closeCsvImportPreviewModalBtn) {
        closeCsvImportPreviewModalBtn.addEventListener('click', closeCsvImportPreviewModal);
    }
    if (cancelCsvImportPreviewBtn) {
        cancelCsvImportPreviewBtn.addEventListener('click', closeCsvImportPreviewModal);
    }
    if (confirmCsvImportBtn) {
        confirmCsvImportBtn.addEventListener('click', confirmCsvImport);
    }
    if (csvImportRateSelect) {
        csvImportRateSelect.addEventListener('change', renderCsvImportPreview);
    }
    if (csvImportOverrideRateToggle) {
        csvImportOverrideRateToggle.addEventListener('change', renderCsvImportPreview);
    }
    [csvImportDateColumnSelect, csvImportStartColumnSelect, csvImportEndColumnSelect, csvImportDurationColumnSelect, csvImportRateColumnSelect]
        .filter(Boolean)
        .forEach((selectEl) => {
            selectEl.addEventListener('change', renderCsvImportPreview);
        });
    [
        { button: csvFilterAllBtn, filter: 'all' },
        { button: csvFilterReadyBtn, filter: 'ready' },
        { button: csvFilterDuplicateBtn, filter: 'duplicate' },
        { button: csvFilterInvalidBtn, filter: 'invalid' }
    ].forEach(({ button, filter }) => {
        if (!button) return;
        button.addEventListener('click', () => setCsvImportFilter(filter));
    });

    if (closeFeedbackModalBtn) {
        closeFeedbackModalBtn.addEventListener('click', closeFeedbackModal);
    }

    if (cancelFeedbackBtn) {
        cancelFeedbackBtn.addEventListener('click', closeFeedbackModal);
    }
    if (closeSupportModalBtn) {
        closeSupportModalBtn.addEventListener('click', closeSupportModal);
    }
    if (cancelSupportModalBtn) {
        cancelSupportModalBtn.addEventListener('click', closeSupportModal);
    }
    if (supportModalPaypalBtn) {
        supportModalPaypalBtn.addEventListener('click', async () => {
            await openSupportDestination(PAYPAL_DONATE_URL);
        });
    }
    if (supportModalKofiBtn) {
        supportModalKofiBtn.addEventListener('click', async () => {
            await openSupportDestination(KOFI_SUPPORT_URL);
        });
    }

    if (feedbackForm) {
        feedbackForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(feedbackForm);
            try {
                const response = await fetch(feedbackForm.action, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'Accept': 'application/json'
                    }
                });
                if (response.ok) {
                    showToast('Thank you for contacting us!');
                    closeFeedbackModal();
                } else {
                    showToast('Error sending message. Please try again.');
                }
            } catch (error) {
                console.error('Error:', error);
                showToast('Error sending message. Please try again.');
            }
        });
    }

    // Event Listeners
    document.addEventListener('DOMContentLoaded', () => {
        try {
        applyAppShellMode();
        ModalManager.setupGlobalKeyboard();
        setupHeatmapTooltipGlobalBindings();
        window.WTTModalQA = {
            report: getModalQaSnapshot
        };
        ModalManager.register(callModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#call-date' });
        if (settingsView && settingsView.classList.contains('app-modal')) {
            ModalManager.register(settingsView, { dismissOnOverlay: true, escClosable: true, focusSelector: '#feature-notes-toggle' });
        }
        ModalManager.register(dataHubModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#data-hub-export-json-btn' });
        ModalManager.register(editCycleModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#cycle-start-date-input' });
        ModalManager.register(feedbackModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#feedback-name' });
        ModalManager.register(supportModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#support-modal-paypal-btn' });
        if (reportModal) ModalManager.register(reportModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#report-prev-btn' });
        if (shareModal) ModalManager.register(shareModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#share-prev-btn' });
        if (syncSurveyModal) ModalManager.register(syncSurveyModal, { dismissOnOverlay: false, escClosable: true, focusSelector: '#survey-next' });
        ModalManager.register(sessionHistoryEditorModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#session-history-editor-start' });
        ModalManager.register(patternsDetailModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#patterns-detail-prev-btn' });
        ModalManager.register(changelogModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#close-changelog-modal' });
        ModalManager.register(exportOptionsModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#confirm-export-options-btn' });
        ModalManager.register(csvImportPreviewModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#confirm-csv-import-btn' });
        ModalManager.register(achievementsSettingsModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#done-achievements-settings-btn' });
        ModalManager.register(achievementDetailModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#done-achievement-detail-btn' });
        ModalManager.register(floatingControlsSettingsModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#floating-controls-size-mode' });
        ModalManager.register(confirmationModal, { dismissOnOverlay: false, escClosable: true, focusSelector: '#confirmation-confirm-btn' });
        ModalManager.register(recoveryModal, { dismissOnOverlay: false, escClosable: true, focusSelector: '#recovery-resume-btn' });
        ModalManager.register(onboardingModal, { dismissOnOverlay: true, escClosable: true, focusSelector: '#onboarding-quick-start-btn' });

        if (closeOnboardingModalBtn) {
            closeOnboardingModalBtn.addEventListener('click', () => {
                const state = loadOnboardingState();
                state.seen = true;
                state.dismissAll = !!onboardingDontShowToggle?.checked;
                saveOnboardingState(state);
                closeOnboardingModal();
                updateOnboardingCues();
            });
        }
        if (onboardingSkipBtn) {
            onboardingSkipBtn.addEventListener('click', () => {
                const state = loadOnboardingState();
                state.seen = true;
                state.dismissAll = !!onboardingDontShowToggle?.checked;
                saveOnboardingState(state);
                closeOnboardingModal();
                updateOnboardingCues();
            });
        }
        if (onboardingQuickStartBtn) {
            onboardingQuickStartBtn.addEventListener('click', () => {
                const state = loadOnboardingState();
                state.seen = true;
                state.dismissAll = !!onboardingDontShowToggle?.checked;
                saveOnboardingState(state);
                closeOnboardingModal();
                updateOnboardingCues();
                runQuickStartFlow();
                showToast('Quick start: follow the next guided step.');
            });
        }
        if (onboardingCustomizeFirstBtn) {
            onboardingCustomizeFirstBtn.addEventListener('click', () => {
                const state = loadOnboardingState();
                state.seen = true;
                state.dismissAll = !!onboardingDontShowToggle?.checked;
                saveOnboardingState(state);
                closeOnboardingModal();
                openSettingsView(onboardingCustomizeFirstBtn);
            });
        }

        document.querySelectorAll('[data-cue-dismiss]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const key = String(btn.getAttribute('data-cue-dismiss') || '').trim();
                if (!key) return;
                markOnboardingCueDismissed(key);
            });
        });
        if (cueAddRateBtn) {
            cueAddRateBtn.addEventListener('click', () => {
                ratesCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                showRateAddBtn?.click();
                highlightOnboardingTarget(ratesCard || showRateAddBtn);
                markOnboardingCueDismissed('rate');
            });
        }
        if (cueStartCallBtn) {
            cueStartCallBtn.addEventListener('click', () => {
                callControlsCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                highlightOnboardingTarget(callControlsCard || startCallBtn);
                highlightOnboardingTarget(startCallBtn);
                markOnboardingCueDismissed('call');
            });
        }
        if (cueOpenSettingsBtn) {
            cueOpenSettingsBtn.addEventListener('click', () => {
                highlightOnboardingTarget(settingsToggleBtn);
                openSettingsView(cueOpenSettingsBtn);
                markOnboardingCueDismissed('settings');
            });
        }
        if (restartOnboardingBtn) {
            restartOnboardingBtn.addEventListener('click', () => {
                showConfirmation(
                    'Restart Onboarding',
                    'This will reopen the first-time guide and reset onboarding progress to 0/3.',
                    'Restart',
                    () => {
                        resetOnboardingFlow();
                        showToast('Onboarding restarted.');
                    },
                    {
                        icon: 'fa-rotate-left',
                        iconColor: 'text-indigo-500',
                        tone: 'primary',
                        loadingText: 'Restarting onboarding...',
                        successText: 'Onboarding restarted.'
                    }
                );
            });
        }

        startCallBtn.addEventListener('click', startLiveCall);
        endCallBtn.addEventListener('click', endLiveCall);
        if (workstripStartCallBtn) {
            workstripStartCallBtn.addEventListener('click', () => {
                runWithViewportLock(startLiveCall);
            });
        }
        if (workstripEndCallBtn) {
            workstripEndCallBtn.addEventListener('click', () => {
                runWithViewportLock(endLiveCall);
            });
        }
        if (liveCallFocusBtn) {
            liveCallFocusBtn.addEventListener('click', () => {
                enterFocusMode();
            });
        }
        if (workstripAddCallBtn) {
            workstripAddCallBtn.addEventListener('click', () => {
                addCallBtn?.click();
            });
        }
        if (workstripSessionToggleBtn) {
            workstripSessionToggleBtn.addEventListener('click', () => {
                if (sessionTrackerState?.active) {
                    endWorkSession();
                } else {
                    startWorkSession();
                }
            });
        }
        if (workstripSessionPauseBtn) {
            workstripSessionPauseBtn.addEventListener('click', toggleWorkSessionPause);
        }
        if (postCallUndoBtn) {
            postCallUndoBtn.addEventListener('click', undoPostCallReviewEntry);
        }
        if (postCallEditBtn) {
            postCallEditBtn.addEventListener('click', () => {
                const targetId = postCallReviewState?.callId;
                if (!targetId) {
                    editLatestCallEntry(postCallEditBtn);
                    return;
                }
                calls = readCallsFromStorage();
                const found = calls.some((call) => call.id === targetId);
                if (!found) {
                    showToast('That call is no longer available to edit.', { variant: 'warning' });
                    hidePostCallReview(true);
                    return;
                }
                editCall(targetId);
                hidePostCallReview(true);
                openCallModal(postCallEditBtn);
            });
        }
        if (postCallDismissBtn) {
            postCallDismissBtn.addEventListener('click', () => hidePostCallReview(true));
        }
        document.addEventListener('keydown', handleGlobalProductivityShortcuts);
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && focusModeActive) {
                event.preventDefault();
                exitFocusMode();
            }
        });
        document.addEventListener('pointerdown', markUserActivity, true);
        document.addEventListener('focusin', markUserActivity, true);
        document.addEventListener('keydown', markUserActivity, true);
        window.addEventListener('focus', markUserActivity);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) markUserActivity();
        });
        if (sessionStartBtn) {
            sessionStartBtn.addEventListener('click', startWorkSession);
        }
        if (sessionPauseBtn) {
            sessionPauseBtn.addEventListener('click', toggleWorkSessionPause);
        }
        if (sessionEndBtn) {
            sessionEndBtn.addEventListener('click', endWorkSession);
        }
        if (sessionHistoryClearBtn) {
            sessionHistoryClearBtn.addEventListener('click', () => {
                if (!Array.isArray(sessionHistoryEntries) || sessionHistoryEntries.length === 0) return;
                showConfirmation(
                    'Clear Session History',
                    'This will remove all completed session entries.',
                    'Clear',
                    () => {
                        clearSessionHistoryState();
                        renderSessionHistory();
                        showToast('Session history cleared.');
                    },
                    {
                        loadingText: 'Clearing session history...',
                        successText: 'Session history cleared.'
                    }
                );
            });
        }
        setupLiveCallHoldToAdjust();
        setupBackupReminderBanner();
        setupRecoveryBanner();
        setTimeout(sendDailyUsageMetrics, 5000);
        setTimeout(maybeShowBackupReminderOnLoad, 2500);
        if (floatingStartCallBtn) {
            floatingStartCallBtn.addEventListener('click', () => {
                runWithViewportLock(startLiveCall);
            });
        }
        if (floatingEndCallBtn) {
            floatingEndCallBtn.addEventListener('click', () => {
                runWithViewportLock(endLiveCall);
            });
        }
        if (floatingDockDragHandle) {
            floatingDockDragHandle.addEventListener('pointerdown', startFloatingDockDrag);
        }
        window.addEventListener('pointermove', handleFloatingDockPointerMove);
        window.addEventListener('pointerup', endFloatingDockDrag);
        window.addEventListener('pointercancel', endFloatingDockDrag);
        if (floatingDockMiniBtn) {
            floatingDockMiniBtn.addEventListener('click', expandFloatingDockWithAnimation);
        }
        if (floatingSecondaryActionBtn) {
            floatingSecondaryActionBtn.addEventListener('click', () => {
                const action = featureFlags.floatingSecondaryAction || 'add';
                if (action === 'goto') {
                    callControlsCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else if (action === 'add') {
                    addCallBtn?.click();
                }
            });
        }

        if (ratesList) {
            ratesList.addEventListener('click', (e) => {
                const editBtn = e.target.closest('.edit-rate-btn');
                if (editBtn) {
                    const index = Number(editBtn.dataset.index);
                    if (Number.isInteger(index)) editRate(index);
                    return;
                }
                const deleteBtn = e.target.closest('.delete-rate-btn');
                if (deleteBtn) {
                    const index = Number(deleteBtn.dataset.index);
                    if (Number.isInteger(index)) deleteRate(index);
                }
            });
        }

        const handleCallLogActionClick = (e) => {
            const menuBtn = e.target.closest('.call-log-actions-menu-btn');
            if (menuBtn) {
                e.preventDefault();
                e.stopPropagation();
                toggleCallLogActionsMenu(menuBtn);
                return;
            }
            const editBtn = e.target.closest('.edit-call-btn');
            if (editBtn) {
                closeCallLogActionsMenu(true);
                const callId = String(editBtn.dataset.callId || '');
                if (callId) {
                    editCall(callId);
                    openCallModal(editBtn);
                }
                return;
            }
            const deleteBtn = e.target.closest('.delete-call-btn');
            if (deleteBtn) {
                closeCallLogActionsMenu(true);
                const callId = String(deleteBtn.dataset.callId || '');
                if (callId) deleteCall(callId);
            }
        };

        if (callLogTableBody) {
            callLogTableBody.addEventListener('click', handleCallLogActionClick);
        }

        if (callLogMobileList) {
            callLogMobileList.addEventListener('click', handleCallLogActionClick);
        }

        document.addEventListener('click', (event) => {
            if (!openCallLogActionsMenu) return;
            const target = event.target instanceof Element ? event.target : null;
            if (!target) return;
            if (target.closest('.call-log-actions-wrap')) return;
            closeCallLogActionsMenu(true);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            if (!openCallLogActionsMenu) return;
            closeCallLogActionsMenu(true);
        });

        if (callLogSortableHeaders.length) {
            callLogSortableHeaders.forEach((headerEl) => {
                headerEl.addEventListener('click', () => {
                    const sortKey = headerEl.getAttribute('data-sort-key');
                    if (sortKey) setCallLogSort(sortKey);
                });
            });
            updateCallLogSortUi();
        }

        if (callLogScrollContainer) {
            callLogScrollContainer.addEventListener('scroll', () => {
                const state = callLogRenderState;
                if (!state || state.done) return;
                const nearBottom = callLogScrollContainer.scrollTop + callLogScrollContainer.clientHeight >= (callLogScrollContainer.scrollHeight - CALL_LOG_RENDER_AHEAD_PX);
                if (nearBottom) renderNextCallLogChunk();
            }, { passive: true });
        }

        if (paymentCyclesList) {
            paymentCyclesList.addEventListener('click', (e) => {
                const editBtn = e.target.closest('.edit-cycle-btn');
                if (editBtn) {
                    const index = Number(editBtn.dataset.index);
                    if (Number.isInteger(index)) editPaymentCycle(index);
                    return;
                }
                const deleteBtn = e.target.closest('.delete-cycle-btn');
                if (deleteBtn) {
                    const index = Number(deleteBtn.dataset.index);
                    if (!Number.isInteger(index)) return;
                    showConfirmation(
                        'Delete Payment Cycle',
                        'Are you sure you want to delete this payment cycle?',
                        'Delete',
                        () => {
                            paymentCycles.splice(index, 1);
                            savePaymentCycles();
                        }
                    );
                }
            });
        }

        const dockActivityEvents = ['scroll', 'mousemove', 'touchstart', 'keydown'];
        let lastDockActivityAt = 0;
        const onDockActivity = () => {
            const nowTs = performance.now();
            if (nowTs - lastDockActivityAt < 120) return;
            lastDockActivityAt = nowTs;
            if (isDockActuallyVisible() && floatingDockCollapsed) {
                expandFloatingDockWithAnimation();
            } else if (isDockActuallyVisible()) {
                scheduleFloatingDockAutoHide();
            }
        };
        dockActivityEvents.forEach(evt => {
            window.addEventListener(evt, onDockActivity, { passive: evt !== 'keydown' });
        });
        addCallBtn.addEventListener('click', () => {
        // mode: Add
        isEditingCall = false;
        editingCallId = null;
        callFormLastEdited = null;
        callFormRateTouched = false;
        removeTemporaryCallRateOptions();
        updateCallRateHint(null);
        if (callDateInput) callDateInput.value = getTodayDateString();

        document.getElementById('modal-title').innerHTML =
            `<i class="fas fa-plus text-blue-500 mr-2"></i>Add Call`;

        openCallModal(addCallBtn);
});

// X button (close)
        closeModalBtn.addEventListener('click', (e) => {
            e.preventDefault();
            closeCallModal();
        });

// Cancel button (close)
        cancelCallBtn.addEventListener('click', (e) => {
            e.preventDefault();
            closeCallModal();
        });

// Save button (no page refresh; handleCallFormSubmit handles persistence)
        callForm.addEventListener('submit', handleCallFormSubmit);

        // Restore saved textarea heights for notes (persist across refreshes)
        try {
            const savedHeightLive = appStorage.getItem('liveCallNotesHeight');
            if (savedHeightLive && liveCallNotesInput) {
                liveCallNotesInput.style.height = savedHeightLive;
            } else if (liveCallNotesInput) {
                liveCallNotesInput.style.height = '112px';
            }

            const savedHeightModal = appStorage.getItem('callNotesHeight');
            if (savedHeightModal && callNotesInput) {
                callNotesInput.style.height = savedHeightModal;
            } else if (callNotesInput) {
                callNotesInput.style.height = '88px';
            }

            // Use ResizeObserver when available to detect manual resize and persist
            if (window.ResizeObserver) {
                const ro = new ResizeObserver(entries => {
                    for (const entry of entries) {
                        if (!entry.target) continue;
                        const el = entry.target;
                        try {
                            if (el.id === 'live-call-notes') appStorage.setItem('liveCallNotesHeight', el.style.height || (el.clientHeight + 'px'));
                            if (el.id === 'call-notes') appStorage.setItem('callNotesHeight', el.style.height || (el.clientHeight + 'px'));
                        } catch (e) {
                            // ignore storage errors
                        }
                    }
                });
                if (liveCallNotesInput) ro.observe(liveCallNotesInput);
                if (callNotesInput) ro.observe(callNotesInput);
            } else {
                // Fallback: save height on blur
                if (liveCallNotesInput) liveCallNotesInput.addEventListener('blur', () => {
                    try { appStorage.setItem('liveCallNotesHeight', liveCallNotesInput.style.height || (liveCallNotesInput.clientHeight + 'px')); } catch {}
                });
                if (callNotesInput) callNotesInput.addEventListener('blur', () => {
                    try { appStorage.setItem('callNotesHeight', callNotesInput.style.height || (callNotesInput.clientHeight + 'px')); } catch {}
                });
            }
        } catch (e) {
            // ignore textarea height restoration
        }

        // Apply feature flags to show/hide optional UI
        featureFlags = loadFeatureFlags();
            floatingDockManualPosition = loadFloatingDockManualPosition();
            migrateLegacyRpgCallEligibility();
            settingsManager?.syncFeatureControlInputs(featureFlags);
            applyFeatureFlags(featureFlags);
            syncFocusModeButtonVisibility();
            queueWorkstripSync();
            settingsManager?.bindFeatureToggleControls();
            settingsManager?.bindViewListeners();
            if (closeAchievementsSettingsModalBtn) {
                closeAchievementsSettingsModalBtn.addEventListener('click', closeAchievementsSettingsModal);
            }
            if (doneAchievementsSettingsBtn) {
                doneAchievementsSettingsBtn.addEventListener('click', closeAchievementsSettingsModal);
            }
            if (closeAchievementDetailModalBtn) {
                closeAchievementDetailModalBtn.addEventListener('click', closeAchievementDetailModal);
            }
            if (achievementsSummary) {
                achievementsSummary.addEventListener('click', (e) => {
                    if (e.target?.closest?.('#achievements-claim-all-btn')) claimAllAchievements();
                });
            }
            document.getElementById('achievement-detail-claim-btn')?.addEventListener('click', () => {
                if (!selectedAchievementId) return;
                if (selectedAchievementId.startsWith('family:')) {
                    const family = ACHIEVEMENT_FAMILIES.find((f) => f.id === selectedAchievementId.slice(7));
                    const readyRank = family ? getFamilyStatus(family, getAchievementState(), computeAchievementStats()).ready : null;
                    if (readyRank) claimAchievement(readyRank.id);
                    return;
                }
                claimAchievement(selectedAchievementId);
            });
            if (doneAchievementDetailBtn) {
                doneAchievementDetailBtn.addEventListener('click', closeAchievementDetailModal);
            }
            if (achievementsGrid) {
                achievementsGrid.addEventListener('click', (e) => {
                    if (e.target?.closest?.('#achievements-claim-all-btn')) return;
                    const target = e.target?.closest?.('[data-achievement-id]');
                    if (!target) return;
                    const achievementId = target.getAttribute('data-achievement-id');
                    if (!achievementId) return;
                    if (target.getAttribute('data-achievement-state') === 'ready') {
                        claimAchievement(achievementId);
                        return;
                    }
                    openAchievementDetailModal(achievementId, target);
                });
            }
            if (rpgUseShieldBtn) {
                rpgUseShieldBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    applyStreakShieldForToday();
                });
            }
        // Open/Close What's New (Changelog)
        const openChangelogBtn = document.getElementById('open-changelog');

        if (openChangelogBtn) {
            openChangelogBtn.addEventListener('click', openChangelogModal);
        }
        if (mobileOpenChangelogBtn) {
            mobileOpenChangelogBtn.addEventListener('click', openChangelogModal);
        }

        if (closeChangelogModalBtn) {
            closeChangelogModalBtn.addEventListener('click', closeChangelogModal);
        }

        if (closeChangelogBtn) {
            closeChangelogBtn.addEventListener('click', closeChangelogModal);
        }

        // v1.0.5 Prevent accidental close when a live call is active
        window.addEventListener('beforeunload', (e) => {
            flushPendingStorageWrites();
            if (liveCallStart) {
                saveActiveCallState(true);
                markActiveCallClosedExplicitly();
                e.preventDefault();
                e.returnValue = '';
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                if (liveCallStart) {
                    saveActiveCallState(true);
                    flushPendingStorageWrites();
                }
                return;
            }
            if (liveCallStart && !readActiveCallState()) {
                saveActiveCallState(true);
            }
            scheduleAndroidWidgetBridgeRefresh(120);
            scheduleAndroidWidgetBridgeRefresh(1200);
        });

        // v1.0.5: Recover unfinished live call (if any)
        (function handleActiveCallRecovery() {
  const state = readActiveCallState();
  if (!state) return;

  const elapsed = Math.max(0, Date.now() - state.start);

  recoveryRateName.textContent = state.rateName || '(unknown)';
  recoveryElapsed.textContent = msToHMS(elapsed);
    if (typeof recoveryNotes !== 'undefined' && recoveryNotes) recoveryNotes.value = '';

  if (!readActiveCallClosedExplicitly() && autoRestoreRecoveredActiveCall(state)) {
    scheduleFloatingControlsRefresh();
    return;
  }

  ModalManager.open(recoveryModal, { focusSelector: '#recovery-resume-btn' });
  scheduleFloatingControlsRefresh();

  recoveryResumeBtn.onclick = () => {
        if (autoRestoreRecoveredActiveCall(state)) {
            closeRecoveryModal();
            scheduleFloatingControlsRefresh();
            return;
        }
        showToast('Could not restore the active call automatically.');
  };

  recoverySummarizeBtn.onclick = () => {
    summarizeRecoveredActiveCall(state);
    closeRecoveryModal();
    scheduleFloatingControlsRefresh();
  };

  recoveryDiscardBtn.onclick = () => {
    discardRecoveredActiveCall();
    closeRecoveryModal();
    scheduleFloatingControlsRefresh();
  };
})();

        // The start, end and duration fields always agree with each other: change the duration
        // and the end moves; change the start or end and the duration follows.
        function syncCallFormFields(source) {
  callFormLastEdited = source === 'duration' ? 'duration' : 'time';
  const callDate = parseDateInput(callDateInput?.value || '') || parseDateInput(getTodayDateString());
  const start = combineCallDateAndTime(callDate, callStartTimeInput.value);
  const end = combineCallDateAndTime(callDate, callEndTimeInput.value);

  if (source === 'duration') {
    const minsMs = minutesToMs(callDurationInput.value);
    if (!Number.isFinite(minsMs) || !minsMs) return;
    if (start) {
      callEndTimeInput.value = formatLocalTimeForInput(new Date(start.getTime() + minsMs).toISOString());
    } else if (end) {
      callStartTimeInput.value = formatLocalTimeForInput(new Date(end.getTime() - minsMs).toISOString());
    }
    return;
  }

  if (start && end) {
    const spanMs = (end <= start ? end.getTime() + (24 * 60 * 60 * 1000) : end.getTime()) - start.getTime();
    callDurationInput.value = formatDurationForInput(spanMs);
  }
}

function syncCallDateFromDateTime() {
  if (!callDateInput || callDateInput.value) return;
  if (String(callStartTimeInput.value || '').trim() || String(callEndTimeInput.value || '').trim()) {
    callDateInput.value = getTodayDateString();
  }
}

callDurationInput.addEventListener('input', () => syncCallFormFields('duration'));
callStartTimeInput.addEventListener('input', () => syncCallFormFields('time'));
callEndTimeInput.addEventListener('input', () => syncCallFormFields('time'));
callStartTimeInput.addEventListener('input', syncCallDateFromDateTime);
callEndTimeInput.addEventListener('input', syncCallDateFromDateTime);
callRateSelect.addEventListener('change', () => {
  callFormRateTouched = true;
  updateCallRateHint(null);
});
        
        showAddCycleBtn.addEventListener('click', addPaymentCycle);
        if (generatePaymentCyclesBtn) {
            generatePaymentCyclesBtn.addEventListener('click', handleGeneratePaymentCyclesFromTemplate);
        }
        const restoreBackupBtn = document.getElementById('restore-backup-cycles-btn');
        if (restoreBackupBtn) {
            restoreBackupBtn.addEventListener('click', restorePaymentCyclesFromBackup);
        }
        closeEditCycleModalBtn.addEventListener('click', closeEditCycleModal);
        cancelEditCycleBtn.addEventListener('click', closeEditCycleModal);
        editCycleForm.addEventListener('submit', handleEditCycleFormSubmit);

        function applyTheme(theme) {
            const isDark = theme === 'dark';
            document.documentElement.classList.toggle('dark', isDark);
            document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
            document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
            appStorage.setItem('theme', isDark ? 'dark' : 'light');
            scheduleDesktopOverlayRefresh();
            if (darkToggleBtn) {
                darkToggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
                darkToggleBtn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
            }
            if (themeToggleLabel) {
                themeToggleLabel.textContent = isDark ? 'Light Mode' : 'Dark Mode';
            }
            if (mobileThemeToggleBtn) {
                mobileThemeToggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
                mobileThemeToggleBtn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
            }
            if (mobileThemeToggleLabel) {
                mobileThemeToggleLabel.textContent = isDark ? 'Light Mode' : 'Dark Mode';
            }
        }

        if (darkToggleBtn) {
            darkToggleBtn.addEventListener('click', () => {
                const nextTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
                applyTheme(nextTheme);
            });
        }
        if (mobileThemeToggleBtn) {
            mobileThemeToggleBtn.addEventListener('click', () => {
                const nextTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
                applyTheme(nextTheme);
            });
        }
        const savedTheme = appStorage.getItem('theme');
        const initialTheme = (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches))
            ? 'dark'
            : 'light';
        applyTheme(initialTheme);
        activeResourceIds = loadActiveResources();
        termAssistantState.frequentLookups = loadTermAssistantRecents();
        renderResourcesView();

        rateSelect.addEventListener('change', () => {
            saveLastSelectedRate();
            changeLiveCallRate(rateSelect.value);
            scheduleDesktopOverlayRefresh();
        });
        showRateAddBtn.addEventListener('click', () => {
            resetRateFormMode();
            rateForm.style.display = 'block';
            showRateAddBtn.style.display = 'none';
            document.getElementById('rate-name').focus();
        });
        cancelRateAddBtn.addEventListener('click', () => {
            resetRateFormMode();
            rateForm.style.display = 'none';
            showRateAddBtn.style.display = 'block';
        });
        rateForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('rate-name').value;
            const amount = parseFloat(document.getElementById('rate-amount').value);

            if (!name || isNaN(amount) || amount <= 0) {
                showAlertModal('Invalid Rate', 'Please enter a valid rate name and amount.');
                return;
            }

            if (typeof rateForm.dataset.editingIndex !== 'undefined') {
                const index = parseInt(rateForm.dataset.editingIndex);
                rates[index] = { name, amount };
                delete rateForm.dataset.editingIndex;
            } else {
                rates.push({ name, amount });
            }

            saveRates();
            resetRateFormMode();
            rateForm.style.display = 'none';
            showRateAddBtn.style.display = 'block';
        });

        goalForm.addEventListener('submit', (e) => {

    e.preventDefault();

    syncGoalFields(lastGoalEditedField);

    saveDailyGoal();

    syncDailyGoalInputs();

    showToast('Daily goal saved!');

});

function syncGoalFields(fromField) {
  const selectedRateAmount = getSelectedRateAmount();

  let amount = parseFloat(goalAmountInput.value) || 0;
  let minutes = parseInt(goalMinutesInput.value, 10) || 0;

  if (selectedRateAmount > 0) {
    if (fromField === 'amount' && amount > 0) {
      minutes = Math.ceil(amount / selectedRateAmount);
      goalMinutesInput.value = minutes;
    } else if (fromField === 'minutes' && minutes > 0) {
      amount = Number((minutes * selectedRateAmount).toFixed(2));
      goalAmountInput.value = amount;
    }
  }

  dailyGoal.amount = amount;
  dailyGoal.minutes = minutes;
}

let lastGoalEditedField = 'amount';

goalAmountInput.addEventListener('input', () => {

    lastGoalEditedField = 'amount';

    syncGoalFields('amount');

    saveDailyGoal();

    syncDailyGoalInputs();

});

goalMinutesInput.addEventListener('input', () => {

    lastGoalEditedField = 'minutes';

    syncGoalFields('minutes');

    saveDailyGoal();

    syncDailyGoalInputs();

});
        
        statsDatePicker.addEventListener('change', () => {
            updateDatePickerBounds();
            updateStatistics();
        });
        statsPrevDayBtn.addEventListener('click', () => {
            shiftStatsDate(-1);
        });
        statsNextDayBtn.addEventListener('click', () => {
            if (statsNextDayBtn.disabled) return;
            shiftStatsDate(1);
        });
        if (patternsModeHourlyBtn) {
            patternsModeHourlyBtn.addEventListener('click', () => setPatternsMode('hourly'));
        }
        if (trendModeWeeklyBtn) {
            trendModeWeeklyBtn.addEventListener('click', () => setPatternsMode('weekly'));
        }
        if (trendModeMonthlyBtn) {
            trendModeMonthlyBtn.addEventListener('click', () => setPatternsMode('monthly'));
        }
        if (hourlyHeatmapMetricCallsBtn) {
            hourlyHeatmapMetricCallsBtn.addEventListener('click', () => setHourlyHeatmapMetric('calls'));
        }
        if (hourlyHeatmapMetricMinutesBtn) {
            hourlyHeatmapMetricMinutesBtn.addEventListener('click', () => setHourlyHeatmapMetric('minutes'));
        }
        if (hourlyHeatmapMetricEarningsBtn) {
            hourlyHeatmapMetricEarningsBtn.addEventListener('click', () => setHourlyHeatmapMetric('earnings'));
        }
        if (hourlyHeatmapPrevBtn) {
            hourlyHeatmapPrevBtn.addEventListener('click', () => shiftHourlyHeatmapMonth(-1));
        }
        if (hourlyHeatmapNextBtn) {
            hourlyHeatmapNextBtn.addEventListener('click', () => {
                if (hourlyHeatmapNextBtn.disabled) return;
                shiftHourlyHeatmapMonth(1);
            });
        }
        if (rpgBreakdownToggleBtn) {
            rpgBreakdownToggleBtn.addEventListener('click', () => {
                rpgXpBreakdownExpanded = !rpgXpBreakdownExpanded;
                queueStorageWrite('rpgXpBreakdownExpanded', rpgXpBreakdownExpanded ? '1' : '0');
                applyRpgBreakdownVisibility();
            });
        }
        if (trendPrevBtn) {
            trendPrevBtn.addEventListener('click', () => shiftTrendWindow(-1));
        }
        if (trendNextBtn) {
            trendNextBtn.addEventListener('click', () => {
                if (trendNextBtn.disabled) return;
                shiftTrendWindow(1);
            });
        }
        currentDateBtn.addEventListener('click', () => {
            const today = getTodayDateString();
            statsDatePicker.value = today;
            updateStatistics();
        });
        
        if (closeDataHubModalBtn) {
            closeDataHubModalBtn.addEventListener('click', closeDataHubModal);
        }
        if (doneDataHubBtn) {
            doneDataHubBtn.addEventListener('click', closeDataHubModal);
        }
        if (dataHubExportJsonBtn) {
            dataHubExportJsonBtn.addEventListener('click', () => openExportOptionsModal('json'));
        }
        if (dataHubExportCsvBtn) {
            dataHubExportCsvBtn.addEventListener('click', exportCallLogCsv);
        }
        if (dataHubImportJsonBtn) {
            dataHubImportJsonBtn.addEventListener('click', () => openImportFilePicker('json'));
        }
        if (dataHubImportCsvBtn) {
            dataHubImportCsvBtn.addEventListener('click', () => openImportFilePicker('csv'));
        }
        [exportScopeAllInput, exportScopeCurrentInput, exportScopeDateInput, exportScopeRangeInput].filter(Boolean).forEach((inputEl) => {
            inputEl.addEventListener('change', refreshExportOptionsModalState);
        });
        [exportSpecificDateInput, exportRangeStartInput, exportRangeEndInput].filter(Boolean).forEach((inputEl) => {
            inputEl.addEventListener('input', refreshExportOptionsModalState);
        });
        [exportFieldDate, exportFieldStart, exportFieldEnd, exportFieldDuration, exportFieldRateName, exportFieldRateAmount, exportFieldEarnings, exportFieldCallId]
            .filter(Boolean)
            .forEach((inputEl) => {
                inputEl.addEventListener('change', refreshExportOptionsModalState);
            });
        if (confirmExportOptionsBtn) {
            confirmExportOptionsBtn.addEventListener('click', confirmExportOptions);
        }
        if (closeExportOptionsModalBtn) {
            closeExportOptionsModalBtn.addEventListener('click', closeExportOptionsModal);
        }
        if (cancelExportOptionsBtn) {
            cancelExportOptionsBtn.addEventListener('click', closeExportOptionsModal);
        }
        
        if (activeCallSummarizeBtn) {
            activeCallSummarizeBtn.addEventListener('click', () => summarizeRecoveredActiveCall());
        }
        if (activeCallDiscardBtn) {
            activeCallDiscardBtn.addEventListener('click', () => discardRecoveredActiveCall());
        }

        importFile.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = async (event) => {
                const text = String(event.target.result || '');
                await processImportedText(file.name || '', text);
            };
            reader.readAsText(file);
        });

        if (csvImportRequireRateToggle) {
            csvImportRequireRateToggle.addEventListener('change', renderCsvImportPreview);
        }
        if (csvSelectReadyBtn) {
            csvSelectReadyBtn.addEventListener('click', () => {
                if (!pendingCsvImport?.previewRows) return;
                pendingCsvImport.selectedRows = new Set(
                    pendingCsvImport.previewRows
                        .filter((row) => row.status === 'ready')
                        .map((row) => row.rowNumber)
                );
                pendingCsvImport.selectionMode = 'custom';
                renderCsvImportPreview();
            });
        }
        if (csvClearSelectedBtn) {
            csvClearSelectedBtn.addEventListener('click', () => {
                if (!pendingCsvImport) return;
                pendingCsvImport.selectedRows = new Set();
                pendingCsvImport.selectionMode = 'custom';
                renderCsvImportPreview();
            });
        }
        if (csvImportPreviewBody) {
            csvImportPreviewBody.addEventListener('change', (event) => {
                const target = event.target;
                if (!(target instanceof HTMLInputElement) || !target.classList.contains('csv-row-select') || !pendingCsvImport) return;
                const rowNumber = Number(target.dataset.rowNumber);
                if (!Number.isInteger(rowNumber)) return;
                const next = new Set(pendingCsvImport.selectedRows || []);
                if (target.checked) next.add(rowNumber); else next.delete(rowNumber);
                pendingCsvImport.selectedRows = next;
                pendingCsvImport.selectionMode = 'custom';
                renderCsvImportPreview();
            });
        }

        resetCallsBtn.addEventListener('click', () => {
            showConfirmation(
                'Reset Calls',
                'This will delete all call history. Rates and settings will be kept. A copy is kept in this browser so you can restore it.',
                'Erase',
                () => {
                flushPendingStorageWrites();
                saveRecoverySnapshot(buildRecoverySnapshot({ reason: 'delete-calls', rawByKey: captureAllStoredData(), appVersion: APP_VERSION }));
                recoveryBannerHiddenThisSession = false;
                calls = [];
                clearAchievementState();
                clearDailyQuestState();
                clearRpgProgressState();
                clearSessionRpgStatsState();
                clearSessionHistoryState();
                saveCalls();
                renderSessionHistory();
                renderAchievementsModal();
                showToast('All call history erased.');
                renderRecoveryBanner();
                },
                {
                    loadingText: 'Erasing call history...',
                    successText: 'Call history erased.'
                }
            );
        });
        
        resetAllBtn.addEventListener('click', () => {
            showConfirmation(
                'Reset All Data',
                'This will delete all local data (calls, rates, goals, and settings). A copy is kept in this browser so you can restore it.',
                'Reset All',
                () => {
                flushPendingStorageWrites();
                const resetAllCopy = buildRecoverySnapshot({ reason: 'reset-all', rawByKey: captureAllStoredData(), appVersion: APP_VERSION });
                discardPendingStorageWrites();
                appStorage.clear();
                saveRecoverySnapshot(resetAllCopy);
                recoveryBannerHiddenThisSession = false;
                calls = [];
                rates = [];
                dailyGoal = { amount: 0, minutes: 0 };
                paymentCyclesEnabled = false;
                paymentCycles = [];
                sessionTrackerState = getSessionDefaultState();
                clearSessionRpgStatsState();
                clearSessionHistoryState();
                saveRates();
                saveCalls();
                saveDailyGoal();
                savePaymentCycles();
                saveSessionTrackerState();
                clearSessionTrackerTimer();
                renderSessionTracker();
                renderSessionHistory();
                syncDailyGoalInputs();
                populateRateSelects();
                showToast('All data reset.');
                closeSettingsView();
                renderRecoveryBanner();
                },
                {
                    requireText: 'RESET',
                    requireTextLabel: 'Type "RESET" to confirm permanent deletion',
                    loadingText: 'Resetting all local data...',
                    successText: 'All data reset.'
                }
            );
        });
        
        if (typeof paymentCyclesToggle !== 'undefined' && paymentCyclesToggle) {
            paymentCyclesToggle.addEventListener('change', (e) => {
                paymentCyclesEnabled = e.target.checked;
                savePaymentCycles();
            });
        }

        window.addEventListener('beforeunload', () => {
            activeTimers.forEach(timerId => clearInterval(timerId));
            activeTimers.clear();
        });

        document.getElementById('privacy-policy')?.addEventListener('click', () => {
            showAlertModal('Privacy Policy', 'This app stores all data locally in your browser. No data is sent to external servers.', {
                severity: 'info'
            });
        });

        document.getElementById('terms-of-service')?.addEventListener('click', () => {
            showAlertModal('Terms of Service', 'This app is provided "as is" without any warranties. Use at your own discretion.', {
                severity: 'info'
            });
        });
        
        const appVersionLabel = document.getElementById('app-version');
        if (appVersionLabel) appVersionLabel.textContent = APP_VERSION;
        if (sidebarAppVersionLabel) sidebarAppVersionLabel.textContent = APP_VERSION;
        if (mobileAppVersionLabel) mobileAppVersionLabel.textContent = APP_VERSION;
        if (updateManagerFactory?.create && !updateManager) {
            updateManager = updateManagerFactory.create({
                appVersion: APP_VERSION,
                appStorage,
                updateManifestUrls: UPDATE_MANIFEST_URLS,
                releasesApiBase: RELEASES_API_BASE,
                officialReleaseAssetPrefix: OFFICIAL_RELEASE_ASSET_PREFIX,
                dismissedVersionKey: UPDATE_DISMISSED_VERSION_KEY,
                elements: {
                    banner: updateAvailableBanner,
                    currentVersionLabel: updateCurrentVersionLabel,
                    latestVersionLabel: updateLatestVersionLabel,
                    notesLabel: updateNotesLabel,
                    openButton: openUpdateReleaseBtn,
                    laterButton: laterUpdateBannerBtn,
                    dismissButton: dismissUpdateBannerBtn
                },
                platform: {
                    isDesktopTauri,
                    shouldCheckForInstalledAppUpdates,
                    getAndroidInAppUpdaterPlugin
                },
                openExternalUrl,
                tauriInvoke,
                showToast
            });
            updateManager.bind();
        }
        const today = getTodayDateString();
        statsDatePicker.value = today;
        callLogAnchorDate = normalizeDateOnly(parseDateInput(today) || new Date());
        syncCallLogDatePickerValue(callLogAnchorDate);
        updateCallLogDatePickerBounds();
        updateDatePickerBounds();

        displayRates();
        populateRateSelects();
        applyRpgBreakdownVisibility();
        populateTimeZones();
        initializeSidebarCollapse();
        initializeAppNavigation();
        updateLocalTime();
        displayCalls();
        syncDailyGoalInputs();
        updateStatistics();
        setupSessionAutomationControls();
        setupAnalyticsTabs();
        setupCallLogTabs();
        setupSessionCalendar();
        (function setupAchievementAnchors() {
            document.querySelectorAll('[data-ach-anchor]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const target = document.getElementById(btn.getAttribute('data-ach-anchor'));
                    if (!target) return;
                    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
                });
            });
        })();
        renderSessionTracker();
        renderSessionHistory();
        ensureSessionTrackerTimer();
        scheduleSessionAutomationTick();
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') scheduleSessionAutomationTick();
        });
        evaluateAchievements({ notify: false });
        updateStorageInfo();
        renderPaymentCycles();
        updateOnboardingCues();
        openOnboardingModalIfNeeded();
        setupFloatingVisibilityObservers();
        scheduleAndroidWidgetBridgeRefresh(150);
        scheduleAndroidWidgetBridgeRefresh(1800);
        if (isAndroidCapacitorApp() && !androidWidgetBridgeTimerId) {
            androidWidgetBridgeTimerId = window.setInterval(() => {
                if (document.visibilityState === 'hidden') return;
                void initializeAndroidWidgetBridge();
            }, 10000);
        }
        registerGoatCounterDebugApi();
        setupAnalyticsToggle();
        setupSettingsPage();
        setupGoatCounterAnalytics();
        void updateManager?.check?.();
        scheduleReleaseSpotlightBanner();
        scheduleSyncSurveyBanner();
        // The footer clock is display-only: skip it while the tab is hidden and
        // refresh it right away when the tab comes back.
        setInterval(() => {
            if (document.visibilityState === 'hidden') return;
            updateLocalTime();
        }, 1000);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') updateLocalTime();
        });
        window.addEventListener('scroll', () => {
            flushPendingLiveCallInfoVisibilityIfVisible();
            scheduleFloatingControlsRefresh();
        }, { passive: true });
        window.addEventListener('resize', () => {
            scheduleAppShellRefresh();
            flushPendingLiveCallInfoVisibilityIfVisible();
            scheduleModalLayoutRefresh();
            scheduleFloatingControlsRefresh();
            scheduleDetailPanelsReflow();
            clampFloatingDockPositionToViewport();
            scheduleDesktopOverlayRefresh();
            refreshScaledResourceEmbeds();
        });
        window.addEventListener('orientationchange', () => {
            scheduleAppShellRefresh();
            flushPendingLiveCallInfoVisibilityIfVisible();
            clampFloatingDockPositionToViewport();
            scheduleFloatingControlsRefresh();
        });
        window.visualViewport?.addEventListener('resize', scheduleAppShellRefresh);

        filterTodayBtn.addEventListener('click', () => {
            callLogFilter = 'today';
            callLogAnchorDate = getCallLogAnchorDate();
            displayCalls();
            updateCallLogFilterButtons();
        });
        filterWeekBtn.addEventListener('click', () => {
            callLogFilter = 'week';
            callLogAnchorDate = getCallLogAnchorDate();
            displayCalls();
            updateCallLogFilterButtons();
        });
        filterMonthBtn.addEventListener('click', () => {
            callLogFilter = 'month';
            callLogAnchorDate = getCallLogAnchorDate();
            displayCalls();
            updateCallLogFilterButtons();
        });
        if (callLogDatePicker) {
            const handleCallLogDatePickerChange = () => {
                updateCallLogDatePickerBounds();
                const selectedDate = parseDateInput(callLogDatePicker.value) || parseDateInput(getTodayDateString()) || new Date();
                callLogAnchorDate = normalizeDateOnly(selectedDate);
                syncCallLogDatePickerValue(callLogAnchorDate);
                callLogFilter = 'date';
                displayCalls();
                updateCallLogFilterButtons();
            };
            callLogDatePicker.addEventListener('change', handleCallLogDatePickerChange);
            callLogDatePicker.addEventListener('input', handleCallLogDatePickerChange);
        }
        if (callLogPrevPeriodBtn) {
            callLogPrevPeriodBtn.addEventListener('click', () => {
                shiftCallLogPeriod(-1);
            });
        }
        if (callLogNextPeriodBtn) {
            callLogNextPeriodBtn.addEventListener('click', () => {
                if (callLogNextPeriodBtn.disabled) return;
                shiftCallLogPeriod(1);
            });
        }
        if (callLogSearchInput) {
            callLogSearchInput.addEventListener('input', (e) => {
                const nextValue = String(e?.target?.value || '');
                if (callLogSearchDebounceTimer) clearTimeout(callLogSearchDebounceTimer);
                callLogSearchDebounceTimer = setTimeout(() => {
                    setCallLogSearchQuery(nextValue);
                }, 140);
            });
        }
        if (callLogRateFilterSelect) {
            callLogRateFilterSelect.addEventListener('change', (e) => {
                const nextValue = String(e?.target?.value || '');
                setCallLogRateFilter(nextValue);
            });
        }
        if (callLogResetViewBtn) {
            callLogResetViewBtn.addEventListener('click', () => {
                resetCallLogView();
            });
        }
        updateCallLogFilterButtons();
        scheduleFloatingControlsRefresh();

        // Confirmation modal listeners (v1.1.0)
        if (confirmationConfirmBtn) {
            confirmationConfirmBtn.addEventListener('click', async () => {
                if (isConfirmActionRunning) return;
                const requiredText = String(pendingConfirmOptions?.requireText || '');
                if (requiredText && confirmationVerifyInput) {
                    const typed = String(confirmationVerifyInput.value || '').trim();
                    if (typed !== requiredText) {
                        setConfirmationStatus(`Please type "${requiredText}" exactly to continue.`, true);
                        confirmationVerifyInput.focus();
                        return;
                    }
                }
                isConfirmActionRunning = true;
                setConfirmationActionEnabled(false);
                if (confirmationConfirmBtn) confirmationConfirmBtn.setAttribute('aria-busy', 'true');
                setConfirmationStatus(pendingConfirmOptions?.loadingText || 'Working...');
                try {
                    if (typeof pendingConfirmAction === 'function') {
                        await Promise.resolve(pendingConfirmAction());
                    }
                    setConfirmationStatus(pendingConfirmOptions?.successText || 'Done.');
                    await new Promise(resolve => setTimeout(resolve, 220));
                } finally {
                    closeConfirmationModal();
                }
            });
        }
        if (confirmationCancelBtn) {
            confirmationCancelBtn.addEventListener('click', closeConfirmationModal);
        }
        if (confirmationCloseBtn) {
            confirmationCloseBtn.addEventListener('click', closeConfirmationModal);
        }
        if (confirmationVerifyInput) {
            confirmationVerifyInput.addEventListener('input', () => {
                const requiredText = String(pendingConfirmOptions?.requireText || '');
                if (!requiredText) return;
                const typed = String(confirmationVerifyInput.value || '').trim();
                const matches = typed === requiredText;
                setConfirmationActionEnabled(matches && !isConfirmActionRunning);
                if (matches) {
                    setConfirmationStatus('');
                }
            });
        }

        markAppUiReady();

        } catch (err) {
            document.body?.classList.remove('app-booting');
            console.error('Initialization error', err);
            try {
                // show a visible alert in the page so it's obvious
                const div = document.createElement('div');
                div.style.position = 'fixed';
                div.style.left = '8px';
                div.style.right = '8px';
                div.style.top = '8px';
                div.style.zIndex = 99999;
                div.style.background = '#fee2e2';
                div.style.color = '#7f1d1d';
                div.style.padding = '12px';
                div.style.border = '1px solid #fca5a5';
                div.style.borderRadius = '6px';
                div.textContent = 'App initialization error: ' + (err && err.message ? err.message : String(err));
                document.body.appendChild(div);
            } catch (e2) {
                // fallback to alert if DOM update fails
                alert('App initialization error: ' + (err && err.message ? err.message : String(err)));
            }
        }
    });



