// Habilita "Planilha Modelo" e "Importar Planilha" com colunas extras:
// Nome da Obra, km+m, Rodovia, Concessionária, Sentido
(function () {
  function $(id) { return document.getElementById(id); }
  const btnDownload = $('downloadTemplateBtn');
  const btnImport = $('importDataBtn');
  const fileInput = $('fileInput');

  if (!btnDownload || !btnImport || !fileInput) {
    console.warn('[template-import] Botões ou file input não encontrados.');
    return;
  }

  // Utilitários
  const toast = (msg, type = 'info', ms = 3000) =>
    typeof window.showToast === 'function'
      ? window.showToast(msg, type, ms)
      : console.log(`[${type}] ${msg}`);

  const sanitizeId = (s) => String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s+-]/g, '').trim().replace(/\s+/g, '_');

  // Normalização de rótulos
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  function findKeyLike(keys, candidates) {
    const nkeys = keys.map(k => ({ raw: k, n: norm(k) }));
    for (const cand of candidates) {
      const nc = norm(cand);
      const hit = nkeys.find(k => k.n === nc || k.n.includes(nc));
      if (hit) return hit.raw;
    }
    return null;
  }

  // 1) Download da planilha modelo
  btnDownload.addEventListener('click', () => {
    try {
      if (typeof XLSX === 'undefined') {
        toast('Biblioteca XLSX não carregou. Verifique lib/xlsx.full.min.js.', 'error', 5000);
        return;
      }

      const header = ['Nome da Obra', 'km+m', 'Rodovia', 'Concessionária', 'Sentido'];
      const example = ['Exemplo de Obra', '123+450', 'BR-101', 'CCR', 'Norte'];

      const ws = XLSX.utils.aoa_to_sheet([header, example]);
      ws['!cols'] = [
        { wch: 36 }, // Nome da Obra
        { wch: 12 }, // km+m
        { wch: 12 }, // Rodovia
        { wch: 20 }, // Concessionária
        { wch: 10 }  // Sentido
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Obras');

      XLSX.writeFile(wb, 'modelo_obras.xlsx');
      toast('Planilha modelo gerada com sucesso ✅', 'success');
    } catch (e) {
      console.error(e);
      toast('Falha ao gerar a planilha modelo.', 'error', 5000);
    }
  });

  // 2) Importar planilha
  btnImport.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;

    try {
      if (typeof XLSX === 'undefined') {
        toast('Biblioteca XLSX não carregou. Verifique lib/xlsx.full.min.js.', 'error', 5000);
        return;
      }
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data, { type: 'array' });
      const sheetName = wb.SheetNames[0];
      const ws = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });

      if (!rows.length) {
        toast('Planilha vazia.', 'error');
        return;
      }

      const out = [];
      for (const row of rows) {
        const keys = Object.keys(row);

        const kObra = findKeyLike(keys, ['Nome da Obra', 'Obra', 'Nome Obra']);
        const kKm = findKeyLike(keys, ['km+m', 'km', 'km + m', 'km+km']);
        const kRod = findKeyLike(keys, ['Rodovia']);
        const kConc = findKeyLike(keys, ['Concessionária', 'Concessionaria']);
        const kSent = findKeyLike(keys, ['Sentido']);

        const obra = kObra ? String(row[kObra]).trim() : '';
        const km = kKm ? String(row[kKm]).trim() : '';
        const rodovia = kRod ? String(row[kRod]).trim() : '';
        const concessionaria = kConc ? String(row[kConc]).trim() : '';
        const sentido = kSent ? String(row[kSent]).trim() : '';

        if (!obra && !km && !rodovia && !concessionaria && !sentido) continue;

        out.push({ obra, km, rodovia, concessionaria, sentido });
      }

      if (!out.length) {
        toast('Não encontrei colunas esperadas: "Nome da Obra", "km+m", "Rodovia", "Concessionária", "Sentido".', 'error', 6000);
        return;
      }

      // Cria/atualiza inspeções
      const appState = window.appState || { db: {} };
      const db = window.db;

      for (const { obra, km, rodovia, concessionaria, sentido } of out) {
        const id = sanitizeId(`${obra || 'obra'}_${km || ''}`);
        if (!appState.db[id]) appState.db[id] = { id, dadosGerais: {}, registros: [], contadores: { camera: 1, drone: 1 } };

        appState.db[id].dadosGerais = {
          ...(appState.db[id].dadosGerais || {}),
          nome_obra: obra || (appState.db[id].dadosGerais?.nome_obra || ''),
          km: km || (appState.db[id].dadosGerais?.km || ''),
          rodovia: rodovia || (appState.db[id].dadosGerais?.rodovia || ''),
          concessionaria: concessionaria || (appState.db[id].dadosGerais?.concessionaria || ''),
          sentido: sentido || (appState.db[id].dadosGerais?.sentido || '')
        };

        // Tenta persistir se houver API disponível
        try {
          if (db && db.inspecoes) {
            await db.inspecoes.put(appState.db[id]);
          }
        } catch (e) {
          console.warn('[template-import] Persistência não concluída:', e);
        }
      }

      // Tenta atualizar a UI se funções existirem
      try {
        if (typeof window.populateInspecaoSelector === 'function') window.populateInspecaoSelector();
        if (typeof window.setActiveInspecao === 'function') {
          const first = Object.keys(appState.db)[0];
          if (first) window.setActiveInspecao(first);
        }
      } catch (_) {}

      toast(`Importadas ${out.length} linha(s) da planilha. ✅`, 'success', 5000);
      fileInput.value = '';
    } catch (e) {
      console.error(e);
      toast('Falha ao importar a planilha. Verifique o arquivo.', 'error', 6000);
    }
  });
})();
