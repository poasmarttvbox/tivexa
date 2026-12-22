(() => {
  const $ = (id) => document.getElementById(id);
  const video = $('video');
  const status = $('status');
  const channelList = $('channelList');
  const search = $('channelSearch');
  const category = $('categoryFilter');
  const placeholder = $('videoPlaceholder');
  let channels = [];
  let hls = null;
  let activeIndex = -1;

  function setStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle('error', error);
  }
  function clean(value) { return (value || '').trim(); }
  function parseM3U(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    const result = [];
    let current = null;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith('#EXTINF:')) {
        const name = line.includes(',') ? line.slice(line.indexOf(',') + 1).trim() : 'Canal sem nome';
        const group = (line.match(/group-title="([^"]*)"/i) || [])[1] || 'Outros';
        const logo = (line.match(/tvg-logo="([^"]*)"/i) || [])[1] || '';
        current = { name: name || 'Canal sem nome', group: group || 'Outros', logo, url: '' };
      } else if (!line.startsWith('#') && current) {
        current.url = line;
        result.push(current);
        current = null;
      }
    }
    return result;
  }
  function stopPlayback() {
    if (hls) { hls.destroy(); hls = null; }
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  function renderCategories() {
    const groups = [...new Set(channels.map(c => c.group || 'Outros'))].sort((a,b) => a.localeCompare(b));
    category.innerHTML = '<option value="all">Todas</option>' + groups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function renderChannels() {
    const q = clean(search.value).toLocaleLowerCase('pt-BR');
    const group = category.value;
    const filtered = channels.map((c,i) => ({...c,index:i})).filter(c => (group === 'all' || c.group === group) && c.name.toLocaleLowerCase('pt-BR').includes(q));
    $('channelCount').textContent = String(channels.length);
    if (!filtered.length) { channelList.innerHTML = '<div class="empty-list">Nenhum canal encontrado.</div>'; return; }
    channelList.innerHTML = filtered.map(c => `<button class="channel-item ${c.index === activeIndex ? 'active' : ''}" data-index="${c.index}" type="button">${c.logo ? `<img class="channel-logo" src="${escapeHtml(c.logo)}" alt="" loading="lazy" onerror="this.style.display='none'">` : '<span class="channel-logo channel-logo-fallback">TV</span>'}<span class="channel-meta"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.group)}</small></span><span aria-hidden="true">▶</span></button>`).join('');
    channelList.querySelectorAll('[data-index]').forEach(btn => btn.addEventListener('click', () => playChannel(Number(btn.dataset.index))));
  }
  function playChannel(index) {
    const item = channels[index];
    if (!item) return;
    stopPlayback();
    activeIndex = index;
    $('nowTitle').textContent = item.name;
    placeholder.classList.add('hidden');
    const url = item.url;
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
    } else if (window.Hls && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) setStatus('Não foi possível reproduzir este canal. Verifique o link, o formato e as permissões do servidor.', true); });
    } else {
      setStatus('Este navegador não oferece suporte ao formato desta transmissão.', true);
      placeholder.classList.remove('hidden');
      return;
    }
    video.play().catch(() => setStatus('Canal carregado. Se não iniciar, pressione Play no player ou verifique a compatibilidade da transmissão.'));
    setStatus(`Canal selecionado: ${item.name}`);
    renderChannels();
  }
  function loadText(text, label) {
    const parsed = parseM3U(text);
    if (!parsed.length) { setStatus('Não encontramos canais nesta lista. Confira se o arquivo ou link é uma lista M3U válida.', true); return; }
    stopPlayback();
    channels = parsed;
    activeIndex = -1;
    $('nowTitle').textContent = 'Nenhum canal selecionado';
    renderCategories();
    renderChannels();
    setStatus(`${parsed.length} canais carregados de ${label}.`);
  }

  document.querySelectorAll('.source-tab').forEach(tab => tab.addEventListener('click', () => {
    document.querySelectorAll('.source-tab').forEach(t => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.source-pane').forEach(p => p.classList.toggle('active', p.id === `pane-${tab.dataset.tab}`));
  }));
  $('loadUrl').addEventListener('click', async () => {
    const url = clean($('playlistUrl').value);
    if (!url) { setStatus('Informe o endereço da lista M3U.', true); return; }
    try {
      setStatus('Carregando lista...');
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      loadText(await response.text(), 'URL');
    } catch (err) {
      setStatus('Não foi possível acessar a lista. O servidor pode bloquear CORS, exigir autenticação ou estar indisponível. Tente importar o arquivo M3U.', true);
    }
  });
  $('loadFile').addEventListener('click', async () => {
    const file = $('playlistFile').files[0];
    if (!file) { setStatus('Selecione um arquivo M3U.', true); return; }
    try { loadText(await file.text(), file.name); } catch { setStatus('Não foi possível ler o arquivo selecionado.', true); }
  });
  search.addEventListener('input', renderChannels);
  category.addEventListener('change', renderChannels);
  $('clearList').addEventListener('click', () => {
    stopPlayback(); channels = []; activeIndex = -1; category.innerHTML = '<option value="all">Todas</option>';
    $('channelCount').textContent = '0'; $('nowTitle').textContent = 'Nenhum canal selecionado';
    channelList.innerHTML = '<div class="empty-list">Carregue uma lista M3U para visualizar seus canais.</div>';
    placeholder.classList.remove('hidden'); setStatus('Lista removida deste navegador.');
  });
})();
