/* Translation runtime: account-bound versions cold-boot to rebind the account
 * scope; the dataset-only bridge remains available without an account layer.
 */
'use strict';
(() => {
  if (window.__TMS60_P25_SHELL_RUNTIME__) return;
  const nativeActivateVersion = activateVersion;
  let coldSwitchPending=false;
  const stats = { runtimeSwitches: 0, runtimeFailures: 0, legacyFallbacks: 0, lastProbeBytes: 0, frameLoads: 0 };
  window.__TMS60_P25_SHELL_STATS__ = stats;

  function runtimeCopyright() {
    return String(frame.contentDocument?.getElementById('translation-copyright')?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function initializeRuntimeIdentity() {
    const runtime = frame.contentWindow?.TMSRuntimeTranslation;
    if (!runtime) return false;
    const def = getVersion(activeVersion);
    runtime.initialize({ id: activeVersion, short: def.short, name: def.name, saveKey: def.saveKey, copyright: runtimeCopyright() });
    return true;
  }

  function syncVersionControl() {
    const doc = frame.contentDocument;
    if (!doc) return;
    injectVersionSettings(doc);
    const select = doc.getElementById('shell-version-select');
    if (select) {
      select.value = activeVersion;
      if (select.dataset.sessionLocked !== '1') select.disabled = false;
    }
    relabelNeutral(doc);
  }

  function setBusy(busy) {
    const select = frame.contentDocument?.getElementById('shell-version-select');
    if (!select || select.dataset.sessionLocked === '1') return;
    select.disabled = Boolean(busy);
    select.dataset.versionLoading = busy ? '1' : '0';
  }

  frame.addEventListener('load', () => {
    stats.frameLoads++;
    // The shell's property onload handler updates activeVersion during the same
    // load event. Initialize on the next task so fallback boots get the final id.
    setTimeout(() => {
      try { initializeRuntimeIdentity(); } catch (error) { console.error(error); }
    }, 0);
  });

  activateVersion = async function activateVersionRuntime(id) {
    const target = getVersion(id);
    if (!target.available) {
      showNotice(`${target.name} is registered, but its authorized text source is still pending.`, 'error');
      injectVersionSettings(frame.contentDocument);
      return false;
    }
    if (id === activeVersion) {
      selectedVersion = id;
      syncChoices();
      syncVersionControl();
      return true;
    }

    const runtime = frame.contentWindow?.TMSRuntimeTranslation;
    const account = frame.contentWindow?.TMS60Account;
    // Account closures are bound to KEY at initialization. Cold-boot a new
    // iframe before an edition change rather than writing another edition
    // into the previous account scope.
    if(account){
      if(coldSwitchPending)return false;
      if(!account.beginTranslationChange?.()){
        showNotice('Wait for account synchronization to finish before changing Bible version.','error');return false;
      }
      if(!runtime?.prepareColdSwitch?.()){
        account.cancelTranslationChange?.();
        showNotice('End the active session or export unsaved progress before changing Bible version.','error');return false;
      }
      coldSwitchPending=true;
      const priorInert=frame.inert,oldDocument=frame.contentDocument,previousView=oldDocument?.documentElement?.dataset.view;frame.inert=true;
      try{
        const ok=await nativeActivateVersion(id);
        if(ok){
          const doc=frame.contentDocument;
          const lang=safeGet('tms60-ui-language-v1');
          if(doc&&['en','de','ko'].includes(lang))doc.documentElement.lang=lang;
          if(previousView&&previousView!=='study')frame.contentWindow?.switchView?.(previousView);
          // Restoring Settings re-renders its contents. Restore the shell
          // controls synchronously instead of waiting for an observer frame.
          syncVersionControl();
          if(doc){
            // Existing parent localizers use inert-body clicks to translate
            // freshly restored controls after the new iframe has connected.
            doc.body?.dispatchEvent(new frame.contentWindow.MouseEvent('click',{bubbles:true,cancelable:false,view:frame.contentWindow}));
          }
        }
        return ok;
      }
      finally{frame.inert=priorInert;coldSwitchPending=false;if(frame.contentDocument===oldDocument){try{account.cancelTranslationChange?.();}catch(_){}}}
    }
    const datasetSource = window.TMSRuntimeDatasetSource;
    if (!runtime?.switchDataset || !datasetSource?.loadDataset) {
      stats.legacyFallbacks++;
      return nativeActivateVersion(id);
    }

    const previous = activeVersion;
    const serial = ++loadSerial;
    setBusy(true);
    try {
      const dataset = await datasetSource.loadDataset(id);
      if (serial !== loadSerial) return false;
      stats.lastProbeBytes = Number(dataset.probeBytes || 0);

      // Set shell state first so the Settings bridge sees the target id while the
      // in-frame render replaces Settings. Persistence happens only after the
      // in-frame transaction succeeds.
      activeVersion = id;
      selectedVersion = id;
      runtime.switchDataset({
        id,
        short: target.short,
        name: target.name,
        saveKey: target.saveKey,
        verses: dataset.verses,
        copyright: dataset.copyright || ''
      });

      applySelectedTheme();
      saveActiveVersion(id);
      syncChoices();
      syncVersionControl();
      stats.runtimeSwitches++;
      showNotice(`Bible version changed to ${target.name}.`);
      return true;
    } catch (error) {
      console.error(error);
      activeVersion = previous;
      selectedVersion = previous;
      syncChoices();
      syncVersionControl();
      stats.runtimeFailures++;
      showNotice(`Could not load ${target.name}: ${error.message}`, 'error', 8000);
      return false;
    } finally {
      setBusy(false);
    }
  };

  // If the cold boot finished unusually quickly, initialize immediately as well.
  if (frame.classList.contains('ready')) {
    try { initializeRuntimeIdentity(); } catch (error) { console.error(error); }
  }

  window.__TMS60_P25_SHELL_RUNTIME__ = '1.0.0';
  window.__TMS60_P27_SHELL_IDENTITY__ = '1.0.0';
})();

