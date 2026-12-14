/* ALL Vistorias — aplicativo de campo + painel administrativo. Sem servidor: tudo roda e fica salvo no aparelho. */
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n, l = 2) => String(n).padStart(l, '0');
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const agora = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x';
const TIPOS = ['Vistoria técnica de rotina', 'Vistoria de patologias / manifestações', 'Acompanhamento de execução', 'Recebimento de serviço', 'Vistoria cautelar / pré-obra', 'Pós-ocorrência', 'Outra'];
const CLIMAS = ['Ensolarado', 'Nublado', 'Chuvoso', 'Chuva recente', 'Iluminação artificial'];
const TIPOS_CONST = {
  'Estrutura e fundações': ['Fissura / trinca em elemento estrutural', 'Corrosão de armadura / desplacamento de concreto', 'Deformação excessiva / flecha', 'Recalque / desaprumo', 'Dano em fundação', 'Junta de dilatação danificada'],
  'Vedações, impermeabilização e umidade': ['Fissura em alvenaria / vedação', 'Infiltração em laje / cobertura', 'Infiltração em parede / subsolo', 'Umidade ascendente', 'Mofo / bolor', 'Impermeabilização danificada', 'Eflorescência / manchas em fachada'],
  'Cobertura e drenagem': ['Telhas quebradas / deslocadas', 'Calhas, rufos e ralos obstruídos', 'Drenagem pluvial deficiente', 'Empoçamento de água'],
  'Esquadrias e acabamentos': ['Esquadria com vedação deficiente / defeito', 'Vidro quebrado / trincado', 'Porta ou ferragem com defeito', 'Descolamento de revestimento (argamassa, cerâmica)', 'Pintura deteriorada', 'Forro danificado / com mancha', 'Piso danificado / desnivelado', 'Guarda-corpo / corrimão inadequado'],
  'Instalações elétricas': ['Quadro elétrico com defeito / sem identificação', 'Fiação exposta / improvisada', 'Luminária inoperante', 'Tomada / interruptor danificado', 'SPDA / aterramento com deficiência'],
  'Instalações hidrossanitárias': ['Vazamento em tubulação', 'Louça / metal sanitário com defeito', 'Reservatório com conservação deficiente', 'Esgoto entupido / mau cheiro', 'Falta de pressão / abastecimento'],
  'Sistemas e equipamentos': ['Ar-condicionado com defeito / sem manutenção', 'Exaustão / ventilação deficiente', 'Elevador com falha / sem manutenção', 'Gerador / no-break com defeito', 'Instalação de gás irregular'],
  'Segurança, acessibilidade e conservação': ['Combate a incêndio irregular (extintor, hidrante, alarme)', 'Rota de fuga / saída de emergência obstruída', 'Sinalização de segurança ausente', 'Acessibilidade inadequada (rampa, piso tátil, banheiro)', 'Infestação (pragas, cupins)', 'Vegetação / raízes danificando a edificação', 'Limpeza / conservação deficiente', 'Irregularidade documental (AVCB, laudos, projetos)'],
  'Outros': ['Outra constatação']
};
const AMBIENTES = {
  'Acesso e circulação': ['Fachada', 'Entrada / portaria / recepção', 'Hall', 'Corredor', 'Escada', 'Rampa', 'Elevador / poço', 'Estacionamento / garagem', 'Calçada / área externa'],
  'Unidades e áreas de uso': ['Sala de trabalho / gabinete', 'Sala de reunião', 'Auditório', 'Biblioteca / arquivo', 'Atendimento ao público', 'Copa / cozinha', 'Refeitório', 'Banheiro / sanitário', 'Vestiário', 'Almoxarifado'],
  'Áreas técnicas e apoio': ['Casa de máquinas', 'Sala de quadros elétricos / subestação', 'Gerador', 'Reservatório / cisterna / casa de bombas', 'Central de ar-condicionado', 'Central de gás', 'Depósito / DML', 'Lixo / resíduos'],
  'Estrutura e construção': ['Fundação', 'Pilar', 'Viga', 'Laje', 'Escada estrutural', 'Parede / vedação', 'Junta de dilatação'],
  'Cobertura e subsolo': ['Cobertura / telhado', 'Laje de cobertura / terraço', 'Subsolo', 'Garagem'],
  'Obra e áreas externas': ['Canteiro de obras', 'Acesso de veículos', 'Calçada / passeio', 'Paisagismo / área externa'],
  'Outros': ['Outro ambiente']
};
const optG = (G, sel) => '<option value="">— Selecione —</option>' +
  (sel && !Object.values(G).flat().includes(sel) ? '<option selected>' + esc(sel) + '</option>' : '') +
  Object.entries(G).map(([g, l]) => '<optgroup label="' + esc(g) + '">' + l.map(t => '<option' + (t === sel ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</optgroup>').join('');
const GRAVS = ['Informativa', 'Baixa', 'Média', 'Alta', 'Crítica'];
const gravCls = g => ({ Informativa: 'mut', Baixa: 'ok', 'Média': 'warn', Alta: 'warn', 'Crítica': 'bad' }[g] || 'mut');
const METOD = 'Inspeção visual realizada in loco, com registro fotográfico georreferenciado e datado, sem ensaios destrutivos.';
const DEFAULTS = {
  empresa: { nome: 'ALL Engenharia Estrutural', cnpj: '32.719.612/0001-25', endereco: 'CLN 206, Bloco A, Loja 03 – Asa Norte, Brasília-DF – CEP 70844-510', fone: '(61) 4515-1515', email: '' },
  rt: { nome: 'Li Chong Lee Bacelar de Castro', titulo: '', crea: '' },
  usuario: '', carimbo: true, maxpx: 1600, pinHash: ''
};
let S = null, logo = null, token = 0, tab = 'dados';
const urls = {}, videoUrls = {};
const VIDEO_MAX_FILE = 40 * 1024 * 1024, VIDEO_MAX_VISIT = 100 * 1024 * 1024;
let videoTarget = null;
const urlOf = f => urls[f.id] || (urls[f.id] = URL.createObjectURL(f.blob));
const videoUrlOf = f => videoUrls[f.id] || (videoUrls[f.id] = URL.createObjectURL(f.blob));
const byTs = (a, b) => a.ts - b.ts;

/* ---------- utilidades de interface ---------- */
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms); }
function modal(html, onclose) {
  const m = $('#modal'); m.innerHTML = `<div class="sheet">${html}</div>`; m.hidden = false;
  m.onclick = e => { if (e.target === m) closeModal(); }; m._close = onclose; return m.firstChild;
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; if (m._close) m._close(); m._close = null; }
const confirmar = msg => Promise.resolve(window.confirm(msg));
function setTitle(t, back) { $('#title').textContent = t; const b = $('#back'); b.hidden = !back; b.onclick = () => { location.hash = back; }; }
function setNav(n) { document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.nav === n)); }
function setPath(o, path, v) { const k = path.split('.'); while (k.length > 1) o = o[k.shift()]; o[k[0]] = v; }
function bindFields(root, obj, save) {
  root.querySelectorAll('[data-f]').forEach(el => {
    let tm; const read = () => el.type === 'checkbox' ? el.checked : el.value;
    el.addEventListener('input', () => { setPath(obj, el.dataset.f, read()); clearTimeout(tm); tm = setTimeout(() => save && save(el.dataset.f, read()), 300); });
    el.addEventListener('change', () => { clearTimeout(tm); setPath(obj, el.dataset.f, read()); save && save(el.dataset.f, read()); });
  });
}
async function patchV(id, path, value) { const x = await DB.get('vistorias', id); if (!x) return; setPath(x, path, value); x.updatedAt = Date.now(); await DB.put('vistorias', x); }
const val = (o, path) => path.split('.').reduce((a, k) => a?.[k], o);
const fld = (label, path, obj, o = {}) => {
  const v = val(obj, path) ?? '';
  const a = `data-f="${path}"` + (o.ph ? ` placeholder="${esc(o.ph)}"` : '') + (o.list ? ` list="${o.list}"` : '');
  if (o.area) return `<div><label>${label}</label><textarea ${a} rows="${o.rows || 3}">${esc(v)}</textarea></div>`;
  return `<div><label>${label}</label><input ${a} type="${o.type || 'text'}" value="${esc(v)}"></div>`;
};
const datalist = (id, arr) => `<datalist id="${id}">${arr.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;

/* ---------- dados ---------- */
async function loadSettings() {
  const c = await DB.getSetting('cfg', {});
  S = { ...DEFAULTS, ...c, empresa: { ...DEFAULTS.empresa, ...(c.empresa || {}) }, rt: { ...DEFAULTS.rt, ...(c.rt || {}) } };
}
const saveSettings = () => DB.setSetting('cfg', S);
async function loadLogo() {
  const r = await fetch('assets/logo.png'); const bytes = new Uint8Array(await r.arrayBuffer());
  const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' })); logo = { bytes, w: bmp.width, h: bmp.height };
}
async function touchV(v) { v.updatedAt = Date.now(); await DB.put('vistorias', v); }
function getPos() {
  return new Promise(res => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }), () => res(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 });
  });
}

/* ---------- fotos ---------- */
let cap = { vid: null, pos: null, then: null };
function startCapture(vid, kind) {
  cap = { vid, pos: kind === 'cam' ? getPos() : Promise.resolve(null), kind, t0: Date.now() };
  if (kind === 'cam') { cameraPhotoSheet(vid); return; }
  $('#galIn').click();
}
async function cameraPhotoSheet(vid) {
  if (!navigator.mediaDevices?.getUserMedia) { $('#camIn').click(); return; }
  let stream = null, cancelled = false, player = null;
  const el = modal(`<h2>Capturar foto</h2>
    <video id="camera-live" class="media-video" autoplay muted playsinline aria-label="Prévia da câmera"></video>
    <p class="mut small" id="camera-status">Aguardando acesso à câmera…</p>
    <div class="row wrap"><button class="btn grow" id="camera-shot" disabled>Capturar foto</button><button class="btn sec grow" id="camera-native">Usar câmera do aparelho</button><button class="btn ghost" id="camera-cancel">Cancelar</button></div>`, () => {
      cancelled = true; player?.pause(); player?.srcObject && (player.srcObject = null); stream?.getTracks().forEach(t => t.stop());
    });
  player = el.querySelector('#camera-live');
  el.querySelector('#camera-cancel').onclick = closeModal;
  el.querySelector('#camera-native').onclick = () => { closeModal(); $('#camIn').click(); };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
    player.srcObject = stream;
    await player.play();
    el.querySelector('#camera-status').textContent = 'Enquadre a imagem e toque em Capturar foto.';
    el.querySelector('#camera-shot').disabled = false;
    el.querySelector('#camera-shot').onclick = async e => {
      const button = e.currentTarget; button.disabled = true; button.textContent = 'Salvando…';
      try {
        const w = player.videoWidth, h = player.videoHeight;
        if (!w || !h) throw new Error('A câmera ainda não forneceu uma imagem. Aguarde e tente novamente.');
        const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(player, 0, 0, w, h);
        const blob = await new Promise((resolve, reject) => canvas.toBlob(x => x ? resolve(x) : reject(new Error('Falha ao capturar a imagem.')), 'image/jpeg', 0.94));
        const file = new File([blob], `camera_${Date.now()}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
        closeModal();
        await addPhotos([file], 'cam');
      } catch (err) { button.disabled = false; button.textContent = 'Capturar foto'; toast(err.message, 4500); }
    };
  } catch (err) {
    if (cancelled) return;
    el.querySelector('#camera-status').textContent = err.name === 'NotAllowedError'
      ? 'A permissão da câmera foi negada. Permita a câmera nas configurações do navegador ou use a câmera do aparelho.'
      : 'Não foi possível abrir a prévia da câmera. Tente a câmera do aparelho ou importe pela galeria.';
    el.querySelector('#camera-shot').disabled = true;
    console.warn('getUserMedia falhou; a opção de câmera nativa permanece disponível.', err);
  }
}
async function drawStamp(ctx, w, h, lines) {
  const fs = Math.max(13, Math.round(w * 0.021)), lh = Math.round(fs * 1.35), bh = lh * lines.length + Math.round(fs * 0.9);
  ctx.fillStyle = 'rgba(42,52,78,.80)'; ctx.fillRect(0, h - bh, w, bh);
  ctx.fillStyle = '#476AAA'; ctx.fillRect(0, h - bh, w, Math.max(2, Math.round(fs * 0.15)));
  ctx.fillStyle = '#fff'; ctx.font = `600 ${fs}px Arial, sans-serif`; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, Math.round(fs * 0.6), h - bh + Math.round(fs * 0.45) + i * lh, w - fs));
}
const stampBh = (w, n) => { const fs = Math.max(13, Math.round(w * 0.021)); return Math.round(fs * 1.35) * n + Math.round(fs * 0.9); };
async function processImage(file, ts, pos, v) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { bmp = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
  const sw = bmp.width, sh = bmp.height, r = Math.min(1, S.maxpx / Math.max(sw, sh)), w = Math.round(sw * r), h = Math.round(sh * r);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); ctx.drawImage(bmp, 0, 0, w, h);
  const stampLines = S.carimbo ? [Rep.fTs(ts) + '  ·  ' + (v.local || 'Local não informado'), Rep.fLoc(pos ? { lat: pos.lat, lon: pos.lon, acc: pos.acc } : {})] : null;
  if (stampLines) await drawStamp(ctx, w, h, stampLines);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.84));
  return { blob, w, h, stampLines };
}
async function ensureStorage(bytes) {
  if (!navigator.storage?.estimate) return;
  const q = await navigator.storage.estimate();
  if (q.quota && q.usage != null && bytes > Math.max(0, q.quota - q.usage) * .9) {
    throw new Error('Espaço insuficiente no aparelho. Libere espaço antes de adicionar mídia.');
  }
}
async function addPhotos(files, kind) {
  const v = await DB.get('vistorias', cap.vid); if (!v) return;
  const pos = await cap.pos;
  if (kind === 'cam' && !pos) toast('Sem GPS: a foto foi salva sem coordenadas. Verifique a permissão de localização.', 4200);
  try {
    const rows = [];
    for (const file of files) {
      const lm = file.lastModified, now = Date.now();
      const ts = kind === 'cam' ? (lm && Math.abs(now - lm) < 15 * 60000 ? lm : now) : (lm || now);
      const { blob, w, h, stampLines } = await processImage(file, ts, pos, v);
      const row = { id: DB.uid(), vistoriaId: v.id, blob, ts, lat: pos?.lat ?? null, lon: pos?.lon ?? null, acc: pos?.acc ?? null, descricao: '', origem: kind === 'cam' ? 'camera' : 'galeria', w, h, stampLines };
      if (S.guardaOrig !== false) row.orig = file.slice(0, file.size, file.type || 'image/jpeg');
      rows.push(row);
    }
    if (!rows.length) return;
    await ensureStorage(rows.reduce((n, f) => n + f.blob.size + (f.orig?.size || 0), 0));
    await DB.putBatch(rows.map(value => ({ store: 'fotos', value })));
    const x = await DB.get('vistorias', v.id); x.nFotos = (await DB.by('fotos', 'vistoriaId', v.id)).length; await touchV(x);
    const last = rows.at(-1);
    toast(rows.length > 1 ? `${rows.length} fotos adicionadas` : 'Foto registrada');
    await route();
    if (rows.length === 1 && kind === 'cam') photoSheet(last.id, true);
  } catch (err) {
    console.error(err);
    const message = err?.name === 'QuotaExceededError' ? 'Sem espaço suficiente. Nenhuma foto deste lote foi salva; libere espaço e tente novamente.' : 'Não foi possível adicionar as fotos: ' + err.message;
    toast(message, 6000);
  }
}
async function addVideos(files, kind) {
  const vid = videoTarget;
  if (!vid) return;
  const v = await DB.get('vistorias', vid); if (!v) return;
  const chosen = [...files].filter(Boolean);
  if (!chosen.length) return;
  const allowed = /\.(mp4|m4v|mov|webm|ogv|ogg|3gp|3gpp)$/i;
  for (const file of chosen) {
    if (!(file.type || '').startsWith('video/') && !allowed.test(file.name || '')) throw new Error('Selecione arquivos de vídeo compatíveis (MP4, MOV ou WebM).');
    if (file.size > VIDEO_MAX_FILE) throw new Error('Cada vídeo deve ter até 40 MB para manter o armazenamento e o backup utilizáveis.');
  }
  const existentes = await DB.by('videos', 'vistoriaId', vid);
  const soma = existentes.reduce((n, x) => n + (x.size || x.blob?.size || 0), 0) + chosen.reduce((n, x) => n + x.size, 0);
  if (soma > VIDEO_MAX_VISIT) throw new Error('O limite de vídeos por vistoria é 100 MB. Exporte ou remova vídeos antes de adicionar outros.');
  const bytes = chosen.reduce((n, x) => n + x.size, 0);
  await ensureStorage(bytes);
  const now = Date.now();
  const rows = chosen.map(file => {
    const ext = (file.name.match(/\.([a-z0-9]{2,5})$/i)?.[1] || 'mp4').toLowerCase();
    const type = file.type || (ext === 'webm' ? 'video/webm' : ext === 'mov' ? 'video/quicktime' : 'video/mp4');
    const blob = file.slice(0, file.size, type);
    return { id: DB.uid(), vistoriaId: vid, blob, ts: file.lastModified || now, descricao: '', origem: kind, nome: file.name || 'video.' + ext, tipo: type, ext, size: file.size };
  });
  try {
    await DB.putBatch(rows.map(value => ({ store: 'videos', value })));
  } catch (err) {
    if (err?.name === 'QuotaExceededError') throw new Error('O armazenamento do aparelho ficou sem espaço. Nenhum vídeo foi salvo; libere espaço e tente de novo.');
    throw err;
  }
  const atual = await DB.get('vistorias', vid);
  if (atual) { atual.nVideos = (await DB.by('videos', 'vistoriaId', vid)).length; await touchV(atual); }
  toast(chosen.length === 1 ? 'Vídeo adicionado' : chosen.length + ' vídeos adicionados');
  await route();
}
function startVideoCapture(vid, kind) {
  videoTarget = vid;
  (kind === 'camera' ? $('#vidCamIn') : $('#vidGalIn')).click();
}
function videoRecorderConfig(maxSide) {
  if (!window.MediaRecorder) throw new Error('Este navegador não oferece gravação de vídeo editado.');
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  const mimeType = candidates.find(t => MediaRecorder.isTypeSupported?.(t));
  if (!mimeType) throw new Error('Este navegador não oferece um formato de gravação compatível.');
  const rate = maxSide >= 720 ? 1800000 : maxSide >= 480 ? 950000 : 550000;
  return { mimeType, videoBitsPerSecond: rate, audioBitsPerSecond: 128000 };
}
function drawVideoFrame(video, canvas, rotation, mirror, maxSide, fixedSize) {
  const sw = video.videoWidth, sh = video.videoHeight;
  if (!sw || !sh) return false;
  const angle = ((Number(rotation) % 360) + 360) % 360, swap = angle === 90 || angle === 270;
  const rw = swap ? sh : sw, rh = swap ? sw : sh, scaleMax = Math.min(1, maxSide / Math.max(rw, rh));
  const width = fixedSize?.width || Math.max(2, Math.round(rw * scaleMax / 2) * 2);
  const height = fixedSize?.height || Math.max(2, Math.round(rh * scaleMax / 2) * 2);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const scale = Math.min(width / rw, height / rh), dw = sw * scale, dh = sh * scale, ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height);
  ctx.save(); ctx.translate(width / 2, height / 2); ctx.rotate(angle * Math.PI / 180); ctx.scale(mirror ? -1 : 1, 1);
  ctx.drawImage(video, -dw / 2, -dh / 2, dw, dh); ctx.restore(); return true;
}
async function storeRecordedVideo(vid, blob, meta = {}) {
  if (!blob?.size) throw new Error('O vídeo ficou vazio; tente gravar novamente.');
  if (blob.size > VIDEO_MAX_FILE) throw new Error('O arquivo editado ultrapassa 40 MB. Escolha uma resolução menor ou um trecho mais curto.');
  const v = await DB.get('vistorias', vid); if (!v) throw new Error('Vistoria não encontrada.');
  const videos = await DB.by('videos', 'vistoriaId', vid);
  if (videos.reduce((n, x) => n + (x.size || x.blob?.size || 0), 0) + blob.size > VIDEO_MAX_VISIT) throw new Error('O limite total desta vistoria é 100 MB. Exporte ou remova vídeos antes de salvar outra cópia.');
  await ensureStorage(blob.size);
  const type = blob.type || 'video/webm', ext = type.includes('mp4') ? 'mp4' : 'webm', now = Date.now();
  const row = { id: DB.uid(), vistoriaId: vid, blob: blob.slice(0, blob.size, type), ts: now, descricao: meta.descricao || '', origem: meta.origem || 'editado',
    nome: meta.nome || ('video_' + now + '.' + ext), tipo: type, ext, size: blob.size, durationSeconds: Math.min(30, Math.max(0, Number(meta.durationSeconds) || 0)),
    ...(meta.originalId ? { originalId: meta.originalId } : {}), ...(meta.rotation != null ? { rotation: Number(meta.rotation) } : {}),
    ...(meta.mirror ? { mirror: true } : {}), ...(meta.maxSide ? { maxSide: Number(meta.maxSide) } : {}) };
  try { await DB.putBatch([{ store: 'videos', value: row }]); }
  catch (err) { if (err?.name === 'QuotaExceededError') throw new Error('Sem espaço suficiente. O vídeo original foi preservado; libere espaço e tente novamente.'); throw err; }
  const fresh = await DB.get('vistorias', vid);
  if (fresh) { fresh.nVideos = (await DB.by('videos', 'vistoriaId', vid)).length; await touchV(fresh); }
  return row;
}
async function videoCameraSheet(vid) {
  if (!navigator.mediaDevices?.getUserMedia) { startVideoCapture(vid, 'camera'); return; }
  let camera = null, output = null, recorder = null, frameId = 0, timer = null, cancelled = false, source = null;
  const el = modal('<h2>Gravar vídeo · até 30 s</h2><label>Orientação</label><select id="camOrientation"><option value="landscape">Deitada · 16:9</option><option value="portrait">Em pé · 9:16</option></select>' +
    '<div id="cam-frame" style="max-height:38vh;background:#101722;display:flex;justify-content:center;overflow:hidden"><canvas id="cam-view" style="max-height:38vh;max-width:100%;object-fit:contain"></canvas></div>' +
    '<video id="cam-source" autoplay muted playsinline style="display:none"></video><p id="cam-time" class="mut small">00:00 / 00:30</p><div id="cam-status" class="mut small">Aguardando permissão da câmera…</div>' +
    '<div class="row wrap"><button class="btn grow" id="cam-record" disabled>Iniciar gravação</button><button class="btn sec grow" id="cam-native">Usar câmera do aparelho</button><button class="btn ghost" id="cam-close">Cancelar</button></div>', () => {
      cancelled = true; clearInterval(timer); cancelAnimationFrame(frameId); source?.pause(); camera?.getTracks().forEach(t => t.stop()); output?.getTracks().forEach(t => t.stop());
      if (recorder?.state === 'recording') recorder.stop();
    });
  source = el.querySelector('#cam-source');
  const preview = el.querySelector('#cam-view'), orient = el.querySelector('#camOrientation');
  el.querySelector('#cam-native').onclick = () => { closeModal(); startVideoCapture(vid, 'camera'); };
  el.querySelector('#cam-close').onclick = closeModal;
  const drawPreview = () => {
    if (!source.videoWidth) return;
    const portrait = orient.value === 'portrait', outW = portrait ? 360 : 640, outH = portrait ? 640 : 360;
    const rotate = (source.videoWidth > source.videoHeight) === portrait ? 90 : 0;
    drawVideoFrame(source, preview, rotate, false, 640, { width: outW, height: outH });
  };
  orient.onchange = () => { el.querySelector('#cam-frame').style.aspectRatio = orient.value === 'portrait' ? '9 / 16' : '16 / 9'; drawPreview(); };
  try {
    camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: true });
    if (cancelled) { camera.getTracks().forEach(t => t.stop()); return; }
    source.srcObject = camera; await source.play();
    const previewLoop = () => { if (!cancelled && !recorder) { drawPreview(); frameId = requestAnimationFrame(previewLoop); } };
    drawPreview(); frameId = requestAnimationFrame(previewLoop);
    el.querySelector('#cam-status').textContent = 'Escolha Deitada ou Em pé. A gravação para automaticamente em 30 segundos.';
    const button = el.querySelector('#cam-record'); button.disabled = false;
    button.onclick = async () => {
      if (recorder?.state === 'recording') { clearInterval(timer); button.disabled = true; el.querySelector('#cam-status').textContent = 'Finalizando gravação…'; recorder.stop(); return; }
      try {
        const portrait = orient.value === 'portrait', outW = portrait ? 720 : 1280, outH = portrait ? 1280 : 720;
        const canvas = document.createElement('canvas'); canvas.width = outW; canvas.height = outH;
        const rotate = (source.videoWidth > source.videoHeight) === portrait ? 90 : 0;
        drawVideoFrame(source, canvas, rotate, false, 720, { width: outW, height: outH });
        output = canvas.captureStream(30); camera.getAudioTracks().forEach(t => output.addTrack(t.clone()));
        recorder = new MediaRecorder(output, videoRecorderConfig(720));
        const chunks = [], done = new Promise((resolve, reject) => {
          recorder.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
          recorder.onerror = () => reject(new Error('A gravação foi interrompida pelo navegador.'));
          recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' }));
        });
        recorder.start(250); const started = Date.now(); button.textContent = 'Parar gravação';
        el.querySelector('#cam-status').textContent = 'Gravando…';
        timer = setInterval(() => {
          const elapsed = Math.min(30, (Date.now() - started) / 1000);
          el.querySelector('#cam-time').textContent = '00:' + String(Math.floor(elapsed)).padStart(2, '0') + ' / 00:30';
          if (elapsed >= 30 && recorder?.state === 'recording') { clearInterval(timer); recorder.stop(); button.disabled = true; el.querySelector('#cam-status').textContent = 'Limite de 30 segundos; salvando…'; }
        }, 100);
        const draw = () => { drawVideoFrame(source, canvas, rotate, false, 720, { width: outW, height: outH }); if (recorder?.state === 'recording') frameId = requestAnimationFrame(draw); };
        draw(); const blob = await done; clearInterval(timer); cancelAnimationFrame(frameId); output.getTracks().forEach(t => t.stop()); output = null;
        if (cancelled) return;
        const durationSeconds = Math.min(30, (Date.now() - started) / 1000);
        await storeRecordedVideo(vid, blob, { origem: 'camera', nome: 'camera_' + Date.now() + '.' + (blob.type.includes('mp4') ? 'mp4' : 'webm'), durationSeconds, maxSide: 720 });
        closeModal(); toast('Vídeo gravado e salvo'); await route();
      } catch (err) {
        clearInterval(timer); output?.getTracks().forEach(t => t.stop()); output = null; recorder = null;
        button.disabled = false; button.textContent = 'Iniciar gravação'; el.querySelector('#cam-status').textContent = err.message;
      }
    };
  } catch (err) {
    if (cancelled) return;
    el.querySelector('#cam-status').textContent = err.name === 'NotAllowedError' ? 'Permita câmera e microfone ou use a câmera do aparelho.' : 'Não foi possível abrir a câmera. Use a câmera do aparelho ou importe pela galeria.';
  }
}
async function videoEditorSheet(id) {
  const f = await DB.get('videos', id); if (!f) return;
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { toast('Este navegador não permite editar vídeo; o original continua preservado.', 4500); return; }
  let cancelled = false, sourceStream = null, output = null, recorder = null, frameId = 0, watchdog = null, player = null;
  const el = modal('<h2>Editar uma cópia do vídeo</h2><video id="edit-source" class="media-video" controls playsinline preload="metadata"></video>' +
    '<p class="mut small">O original será mantido. Defina início e fim para um trecho de até 30 segundos.</p>' +
    '<div class="grid2"><div><label>Início do trecho (s)</label><input id="edit-start" type="number" min="0" step="0.1" value="0"></div><div><label>Fim do trecho (s)</label><input id="edit-end" type="number" min="0" step="0.1" value="30"></div></div>' +
    '<div class="grid2"><div><label>Girar</label><select id="edit-rotate"><option value="0">Sem giro</option><option value="90">90° à direita</option><option value="180">180°</option><option value="270">90° à esquerda</option></select></div><div><label>Reduzir resolução e tamanho</label><select id="edit-size"><option value="720">720p · maior</option><option value="480" selected>480p · menor</option><option value="360">360p · compacto</option></select></div></div>' +
    '<div class="sw"><input id="edit-mirror" type="checkbox"><label for="edit-mirror">Espelhar horizontalmente</label></div>' +
    '<div id="edit-status" class="mut small" aria-live="polite">Carregando vídeo…</div><div class="row wrap"><button class="btn grow" id="edit-save" disabled>Salvar cópia editada</button><button class="btn ghost" id="edit-cancel">Cancelar</button></div>', () => {
      cancelled = true; clearTimeout(watchdog); cancelAnimationFrame(frameId); player?.pause(); sourceStream?.getTracks().forEach(t => t.stop()); output?.getTracks().forEach(t => t.stop());
      if (recorder?.state === 'recording') recorder.stop();
    });
  player = el.querySelector('#edit-source'); player.src = videoUrlOf(f);
  const start = el.querySelector('#edit-start'), end = el.querySelector('#edit-end'), save = el.querySelector('#edit-save'), status = el.querySelector('#edit-status');
  const update = () => {
    if (!Number.isFinite(player.duration) || !player.duration) return;
    const s = Number(start.value), e = Number(end.value), length = e - s;
    end.max = String(Math.min(player.duration, s + 30));
    save.disabled = s < 0 || e > player.duration || length <= 0 || length > 30 || !player.videoWidth;
    status.textContent = 'Trecho selecionado: ' + Math.max(0, length).toFixed(1) + ' s (máximo 30 s).';
  };
  player.onloadedmetadata = () => {
    if (!Number.isFinite(player.duration) || !player.duration) { status.textContent = 'Não foi possível ler a duração.'; return; }
    start.max = String(Math.max(0, player.duration - 0.1)); start.value = '0';
    end.value = String(Math.min(30, player.duration).toFixed(1)); update();
  };
  player.onerror = () => { status.textContent = 'Este formato não pode ser editado aqui; o original continua salvo.'; save.disabled = true; };
  start.oninput = () => { if (Number(end.value) > Number(start.value) + 30) end.value = String(Number(start.value) + 30); if (Number(end.value) <= Number(start.value)) end.value = String(Math.min(player.duration, Number(start.value) + 1)); update(); };
  end.oninput = () => { if (Number(end.value) - Number(start.value) > 30) start.value = String(Number(end.value) - 30); update(); };
  el.querySelector('#edit-cancel').onclick = closeModal;
  save.onclick = async () => {
    const s = Number(start.value), e = Number(end.value), maxSide = Number(el.querySelector('#edit-size').value), rotation = Number(el.querySelector('#edit-rotate').value), mirror = el.querySelector('#edit-mirror').checked;
    if (!Number.isFinite(player.duration) || s < 0 || e <= s || e > player.duration || e - s > 30) return toast('Escolha um trecho válido de até 30 segundos.');
    const config = videoRecorderConfig(maxSide), canvas = document.createElement('canvas');
    const swap = rotation === 90 || rotation === 270, rw = swap ? player.videoHeight : player.videoWidth, rh = swap ? player.videoWidth : player.videoHeight;
    const scale = Math.min(1, maxSide / Math.max(rw, rh)), size = { width: Math.max(2, Math.round(rw * scale / 2) * 2), height: Math.max(2, Math.round(rh * scale / 2) * 2) };
    canvas.width = size.width; canvas.height = size.height;
    const draw = () => drawVideoFrame(player, canvas, rotation, mirror, maxSide, size);
    save.disabled = true; player.controls = false; player.pause(); status.textContent = 'Preparando vídeo…';
    try {
      sourceStream = player.captureStream?.() || player.mozCaptureStream?.();
      if (!sourceStream) throw new Error('Este navegador não permite processar o vídeo. O original continua preservado.');
      output = canvas.captureStream(30); sourceStream.getAudioTracks().forEach(t => output.addTrack(t.clone())); draw();
      await new Promise((resolve, reject) => {
        if (Math.abs(player.currentTime - s) < 0.03) return resolve();
        const seekTimer = setTimeout(() => reject(new Error('Tempo esgotado ao posicionar o início.')), 5000);
        player.addEventListener('seeked', () => { clearTimeout(seekTimer); resolve(); }, { once: true }); player.currentTime = s;
      });
      const chunks = []; recorder = new MediaRecorder(output, config);
      const complete = new Promise((resolve, reject) => {
        recorder.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
        recorder.onerror = () => reject(new Error('Falha durante a edição do vídeo.'));
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' }));
      });
      recorder.start(250); await player.play(); status.textContent = 'Aplicando as alterações…';
      const render = () => {
        draw();
        if (cancelled) { if (recorder?.state === 'recording') recorder.stop(); return; }
        if (player.currentTime >= e || player.ended) { player.pause(); if (recorder?.state === 'recording') recorder.stop(); return; }
        frameId = requestAnimationFrame(render);
      };
      render(); watchdog = setTimeout(() => { if (recorder?.state === 'recording') { player.pause(); recorder.stop(); } }, (e - s) * 1000 + 2500);
      const blob = await complete; clearTimeout(watchdog); cancelAnimationFrame(frameId);
      if (cancelled) return;
      const base = (f.nome || 'video').replace(/\\.[^.]+$/, ''), ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      await storeRecordedVideo(f.vistoriaId, blob, { origem: 'editado', originalId: f.originalId || f.id, nome: base + '_editado_' + Date.now() + '.' + ext, descricao: f.descricao, durationSeconds: e - s, rotation, mirror, maxSide });
      closeModal(); toast('Cópia editada salva; o original foi mantido.'); await route();
    } catch (err) {
      clearTimeout(watchdog); output?.getTracks().forEach(t => t.stop()); output = null; sourceStream?.getTracks().forEach(t => t.stop()); sourceStream = null;
      recorder = null; player.controls = true; save.disabled = false; status.textContent = err.message; console.error(err);
    }
  };
}
async function videoSheet(id) {
  const f = await DB.get('videos', id); if (!f) return;
  const url = videoUrlOf(f);
  const el = modal(`<h2>Vídeo</h2><video id="vplay" class="media-video" controls playsinline preload="metadata" aria-label="Reproduzir vídeo"></video>
    <div id="verr" class="media-error" hidden>Este formato não pode ser reproduzido neste navegador. O arquivo continua salvo sem conversão.</div>
    <div class="mut small">${esc(f.nome)} · ${Rep.fTs(f.ts)} · ${((f.size || f.blob.size) / 1048576).toFixed(1)} MB</div>
    <label>Descrição do vídeo</label><textarea id="vd" rows="3" placeholder="Descreva o trecho registrado">${esc(f.descricao)}</textarea>
    <div class="row wrap"><button class="btn sec grow" id="vedit">Editar cópia · até 30 s</button><button class="btn grow" id="vs">Salvar descrição</button><button class="btn bad sm" id="vdel">Excluir vídeo</button><button class="btn ghost sm" id="vc">Fechar</button></div>`);
  const player = el.querySelector('#vplay'); player.src = url;
  player.onerror = () => { el.querySelector('#verr').hidden = false; };
  el.querySelector('#vedit').onclick = () => { closeModal(); videoEditorSheet(id); };
  el.querySelector('#vs').onclick = async () => { f.descricao = el.querySelector('#vd').value.trim(); await DB.put('videos', f); const v = await DB.get('vistorias', f.vistoriaId); if (v) await touchV(v); closeModal(); await route(); };
  el.querySelector('#vdel').onclick = async () => {
    if (!await confirmar('Excluir este vídeo?')) return;
    await DB.del('videos', f.id); if (videoUrls[f.id]) URL.revokeObjectURL(videoUrls[f.id]); delete videoUrls[f.id];
    const v = await DB.get('vistorias', f.vistoriaId); if (v) { v.nVideos = Math.max(0, (v.nVideos || 1) - 1); await touchV(v); }
    closeModal(); await route();
  };
  el.querySelector('#vc').onclick = closeModal;
}
async function photoSheet(id, fromCam) {
  const f = await DB.get('fotos', id); if (!f) return;
  const all = (await DB.by('fotos', 'vistoriaId', f.vistoriaId)).sort(byTs); const n = all.findIndex(x => x.id === id) + 1;
  const nums = [...new Set((f.marks || []).filter(m => m.t === 'num').map(m => m.n))].sort((x, y) => x - y);
  const el = modal(`<h2>Foto ${pad(n)}</h2><img class="big" src="${urlOf(f)}">
    <div class="mut small">🕒 ${Rep.fTs(f.ts)}<br>📍 ${Rep.fLoc(f)}${f.origem === 'galeria' ? '<br>(importada da galeria)' : ''}</div>
    <button class="btn sec block" id="pcr" style="margin-top:10px">✂ Recortar para caber na meia folha${f.cortada ? ' (já recortada)' : ''}</button>
    <button class="btn sec block" id="pfit" style="margin-top:8px">↘ Diminuir foto para caber inteira${f.ajustada ? ' (já ajustada)' : ''}</button>
    ${f.cropBackup ? `<button class="btn sec block" id="pun" style="margin-top:8px">↩ Desfazer ${f.cortada ? 'recorte' : 'redução'}</button>` : ''}
    <button class="btn sec block" id="pmk" style="margin-top:10px">✏️ Marcar foto (seta, formas, números)</button>
    <label>Descrição da foto (legenda)</label><textarea id="pd" rows="3" placeholder="Ex.: Fissura no pilar P12, 2º pavimento">${esc(f.descricao)}</textarea>
    ${nums.length ? `<label>Legenda dos números marcados</label>${nums.map(k => `<div class="row" style="margin-bottom:6px"><b class="numb">${k}</b><input class="pn" data-n="${k}" placeholder="O que é o ponto ${k}?" value="${esc((f.notas || []).find(x => x.n === k)?.txt || '')}"></div>`).join('')}` : ''}
    <div class="row wrap" style="margin-top:12px"><button class="btn grow" id="ps">Salvar</button>${fromCam ? '<button class="btn sec grow" id="pn">Salvar e nova foto</button>' : ''}</div>
    <div class="row sp" style="margin-top:10px"><button class="btn bad sm" id="pdel">Excluir foto</button><button class="btn ghost sm" id="pc">Fechar</button></div>`);
  const save = async () => { f.descricao = $('#pd').value.trim(); f.notas = nums.map(k => ({ n: k, txt: (el.querySelector(`.pn[data-n="${k}"]`)?.value || '').trim() })); await DB.put('fotos', f); const v = await DB.get('vistorias', f.vistoriaId); await touchV(v); };
  el.querySelector('#pcr').onclick = async () => { await save(); closeModal(); await recortarFoto(f); await route(); photoSheet(f.id, fromCam); };
  el.querySelector('#pfit').onclick = async () => { await save(); closeModal(); await recortarFoto(f, 'fit'); await route(); photoSheet(f.id, fromCam); };
  const pun = el.querySelector('#pun'); if (pun) pun.onclick = async () => { await save(); closeModal(); await desfazerRecorte(f); await route(); photoSheet(f.id, fromCam); };
  el.querySelector('#pmk').onclick = async () => { await save(); closeModal(); const ok = await editarMarcas(f); await route(); photoSheet(f.id, fromCam); };
  el.querySelector('#ps').onclick = async () => { await save(); closeModal(); route(); };
  const pn = el.querySelector('#pn'); if (pn) pn.onclick = async () => { await save(); closeModal(); await route(); startCapture(f.vistoriaId, 'cam'); };
  el.querySelector('#pc').onclick = async () => { closeModal(); route(); };
  el.querySelector('#pdel').onclick = async () => {
    if (!await confirmar('Excluir esta foto?')) return; await DB.del('fotos', f.id);
    const v = await DB.get('vistorias', f.vistoriaId); v.nFotos = Math.max(0, (v.nFotos || 1) - 1); (v.constatacoes || []).forEach(c => c.fotoIds = (c.fotoIds || []).filter(x => x !== f.id)); await touchV(v); closeModal(); route();
  };
}


/* ---------- editor de marcações (seta, retângulo, círculo, números) ---------- */
const MCOR = { vermelho: '#E02020', amarelo: '#FFD400', azul: '#1E6BFF', branco: '#FFFFFF', preto: '#111111' };
function desenharMarcas(ctx, w, h, marks) {
  const lw = Math.max(3, w * 0.006);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const m of marks) {
    const col = MCOR[m.c] || m.c; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
    const X = v => v * w, Y = v => v * h;
    if (m.t === 'rect') { ctx.strokeRect(X(Math.min(m.x1, m.x2)), Y(Math.min(m.y1, m.y2)), Math.abs(X(m.x2) - X(m.x1)), Math.abs(Y(m.y2) - Y(m.y1))); }
    else if (m.t === 'ell') { ctx.beginPath(); ctx.ellipse(X((m.x1 + m.x2) / 2), Y((m.y1 + m.y2) / 2), Math.max(1, Math.abs(X(m.x2) - X(m.x1)) / 2), Math.max(1, Math.abs(Y(m.y2) - Y(m.y1)) / 2), 0, 0, 7); ctx.stroke(); }
    else if (m.t === 'arr') {
      const x1 = X(m.x1), y1 = Y(m.y1), x2 = X(m.x2), y2 = Y(m.y2), L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) continue;
      const a = Math.atan2(y2 - y1, x2 - x1), hl = Math.min(L * 0.5, Math.max(lw * 5, w * 0.035));
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * hl * 0.6, y2 - Math.sin(a) * hl * 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - hl * Math.cos(a - 0.42), y2 - hl * Math.sin(a - 0.42)); ctx.lineTo(x2 - hl * Math.cos(a + 0.42), y2 - hl * Math.sin(a + 0.42)); ctx.closePath(); ctx.fill();
    } else if (m.t === 'num') {
      const r = Math.max(14, w * 0.03), cx = X(m.x1), cy = Y(m.y1);
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = col; ctx.fill();
      ctx.lineWidth = Math.max(2, lw * 0.6); ctx.strokeStyle = (m.c === 'branco' || m.c === 'amarelo') ? '#111' : '#fff'; ctx.stroke();
      ctx.fillStyle = (m.c === 'branco' || m.c === 'amarelo') ? '#111' : '#fff'; ctx.font = `700 ${Math.round(r * 1.15)}px Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(m.n), cx, cy + r * 0.05); ctx.textAlign = 'left';
    }
  }
}
async function bmpOf(blob) { try { return await createImageBitmap(blob); } catch { return await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(blob); }); } }
function editarMarcas(f) {
  return new Promise(async resolve => {
    const base = f.base || f.blob, bmp = await bmpOf(base), W = bmp.width, H = bmp.height;
    let marks = JSON.parse(JSON.stringify(f.marks || [])), tool = 'arr', cor = 'vermelho', drag = null;
    const ov = document.createElement('div'); ov.className = 'editor';
    ov.innerHTML = `<div class="ed-top"><button class="btn ghost sm" id="edx">Cancelar</button><b>Marcar foto</b><button class="btn sm" id="edok">Concluir</button></div>
      <div class="ed-stage"><canvas id="edc"></canvas></div>
      <div class="ed-bar">
        <div class="ed-row" id="edt">
          <button data-t="arr" class="on">➚<span>Seta</span></button><button data-t="rect">▭<span>Retângulo</span></button><button data-t="ell">◯<span>Círculo</span></button><button data-t="num">①<span>Número</span></button>
        </div>
        <div class="ed-row" id="edcor">${Object.keys(MCOR).map(k => `<i data-c="${k}" class="${k === cor ? 'on' : ''}" style="background:${MCOR[k]}"></i>`).join('')}
          <button id="edun" class="sm2">↶ Desfazer</button><button id="edcl" class="sm2">🗑 Limpar</button></div>
        <div class="ed-hint" id="edh"></div>
      </div>`;
    document.body.appendChild(ov);
    const cv = ov.querySelector('#edc'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    const nextN = () => marks.filter(m => m.t === 'num').reduce((a, m) => Math.max(a, m.n), 0) + 1;
    const hints = { arr: 'Arraste do início até o ponto que quer apontar.', rect: 'Arraste para desenhar um retângulo.', ell: 'Arraste para desenhar um círculo/elipse.', num: 'Toque na foto para colocar o próximo número. Descreva cada número depois, na legenda.' };
    const redraw = () => { ctx.clearRect(0, 0, W, H); ctx.drawImage(bmp, 0, 0, W, H); desenharMarcas(ctx, W, H, drag ? [...marks, drag] : marks); ov.querySelector('#edh').textContent = (hints[tool] || '') + (marks.length ? '' : ''); };
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
    cv.style.touchAction = 'none';
    cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = pt(e);
      if (tool === 'num') { marks.push({ t: 'num', n: nextN(), x1: p.x, y1: p.y, c: cor }); redraw(); return; }
      drag = { t: tool, x1: p.x, y1: p.y, x2: p.x, y2: p.y, c: cor }; redraw(); };
    cv.onpointermove = e => { if (!drag) return; const p = pt(e); drag.x2 = p.x; drag.y2 = p.y; redraw(); };
    const fim = e => { if (!drag) return; const d = drag; drag = null; if (Math.hypot((d.x2 - d.x1) * W, (d.y2 - d.y1) * H) > W * 0.015) marks.push(d); redraw(); };
    cv.onpointerup = fim; cv.onpointercancel = () => { drag = null; redraw(); };
    ov.querySelectorAll('#edt button').forEach(b => b.onclick = () => { tool = b.dataset.t; ov.querySelectorAll('#edt button').forEach(x => x.classList.toggle('on', x === b)); redraw(); });
    ov.querySelectorAll('#edcor i').forEach(i => i.onclick = () => { cor = i.dataset.c; ov.querySelectorAll('#edcor i').forEach(x => x.classList.toggle('on', x === i)); });
    ov.querySelector('#edun').onclick = () => { marks.pop(); redraw(); };
    ov.querySelector('#edcl').onclick = () => { marks = []; redraw(); };
    const sair = v => { ov.remove(); resolve(v); };
    ov.querySelector('#edx').onclick = () => sair(false);
    ov.querySelector('#edok').onclick = async () => {
      const fresh = await DB.get('fotos', f.id) || f;
      if (!marks.length) { if (fresh.base) { fresh.blob = fresh.base; delete fresh.base; } delete fresh.marks; fresh.notas = []; }
      else {
        if (!fresh.base) fresh.base = fresh.blob;
        const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(bmp, 0, 0, W, H); desenharMarcas(x, W, H, marks);
        fresh.blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.86)); fresh.marks = marks;
        const used = new Set(marks.filter(m => m.t === 'num').map(m => m.n)); fresh.notas = (fresh.notas || []).filter(n => used.has(n.n));
      }
      await DB.put('fotos', fresh); Object.assign(f, fresh); if (urls[f.id]) { URL.revokeObjectURL(urls[f.id]); delete urls[f.id]; }
      const v = await DB.get('vistorias', f.vistoriaId); if (v) await touchV(v); sair(true);
    };
    redraw();
  });
}

/* ---------- recorte ou redução para meia folha ---------- */
const RECORTES = { memorial: ['Meia folha – Memorial fotográfico (15,5 × 8,8 cm)', 15.5 / 8.8], dupla: ['Lado a lado – Relatório consolidado (7,9 × 5,9 cm)', 7.9 / 5.9], custom: ['Personalizado – proporção livre', null] };
function recortarFoto(f, modo = 'crop') {
  return new Promise(async resolve => {
    const encaixar = modo === 'fit';
    if ((f.marks || []).length && !await confirmar('Este ajuste remove as marcações desta foto (setas, formas, números). Continuar?')) return resolve(false);
    const src = f.cropBackup?.blob || f.base || f.blob, bmp = await bmpOf(src), W = bmp.width, H = bmp.height;
    const lines = f.stampLines || null, sb = lines ? stampBh(W, lines.length) : 0, HU = H - sb;
    let ratio = RECORTES.memorial[1], z = 1, cw = 0, customH = 0, custom = false, x = 0, y = 0, drag = null;
    const ov = document.createElement('div'); ov.className = 'editor';
    ov.innerHTML = `<div class="ed-top"><button class="btn ghost sm" id="rcx">Cancelar</button><b>${encaixar ? 'Diminuir foto inteira' : 'Recortar foto'}</b><button class="btn sm" id="rcok">Aplicar</button></div>
      <div class="ed-stage"><canvas id="rcc"></canvas></div>
      <div class="ed-bar">
        <select id="rcr" style="width:100%;margin-bottom:8px">${Object.entries(RECORTES).map(([k, v]) => '<option value="' + k + '">' + v[0] + '</option>').join('')}</select>
        <div class="ed-row" style="flex-wrap:nowrap"><span style="font-size:14px">${encaixar ? 'Ajuste' : 'Zoom'}</span><input id="rcz" type="range" min="30" max="100" value="100" style="flex:1" ${encaixar ? 'disabled' : ''}></div>
        <div class="ed-hint">${encaixar ? 'A foto inteira será reduzida e centralizada no formato escolhido.' : 'Arraste o quadro para escolher o trecho e puxe o canto inferior direito para ajustar o tamanho. Você pode reposicionar e redimensionar antes de aplicar.'}</div>
      </div>`;
    document.body.appendChild(ov);
    const cv = ov.querySelector('#rcc'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'); cv.style.touchAction = 'none';
    const geom = () => { if (custom) { cw = Math.max(1, Math.min(cw, W)); customH = Math.max(1, Math.min(customH, HU)); ratio = cw / customH; } else { const max = Math.min(W, HU * ratio); cw = max * z; } const ch = custom ? customH : cw / ratio; x = Math.min(Math.max(0, x), W - cw); y = Math.min(Math.max(0, y), HU - ch); return ch; };
    const centralizar = () => { z = 1; if (custom) { cw = W * .75; customH = HU * .75; ratio = cw / customH; } else cw = Math.min(W, HU * ratio); x = (W - cw) / 2; y = (HU - (custom ? customH : cw / ratio)) / 2; };
    const redraw = () => { const ch = geom(); ctx.drawImage(bmp, 0, 0, W, H);
      if (encaixar) {
        ctx.fillStyle = '#fff'; ctx.fillRect(x, y, cw, ch);
        const sc = Math.min(cw / W, ch / HU), dw = W * sc, dh = HU * sc;
        ctx.drawImage(bmp, 0, 0, W, HU, x + (cw - dw) / 2, y + (ch - dh) / 2, dw, dh);
      }
      ctx.fillStyle = 'rgba(0,0,0,.62)';
      ctx.fillRect(0, 0, W, y); ctx.fillRect(0, y + ch, W, H - y - ch); ctx.fillRect(0, y, x, ch); ctx.fillRect(x + cw, y, W - x - cw, ch);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(3, W / 250); ctx.strokeRect(x, y, cw, ch); if (!encaixar) { const hs = Math.max(24, W / 28); ctx.fillStyle = '#fff'; ctx.fillRect(x + cw - hs, y + ch - hs, hs, hs); ctx.strokeStyle = '#333'; ctx.lineWidth = Math.max(2, W / 500); ctx.strokeRect(x + cw - hs, y + ch - hs, hs, hs); } };
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
    cv.onpointerdown = e => { if (encaixar) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = pt(e), ch0 = custom ? customH : cw / ratio, h = Math.max(28, W / 32); const resize = p.x >= x + cw - h && p.y >= y + ch0 - h; drag = resize ? { resize: true, sx: p.x, sy: p.y, cw, ch: ch0, x, y } : { dx: p.x - x, dy: p.y - y }; };
    cv.onpointermove = e => { if (!drag) return; const p = pt(e); if (drag.resize) { const nw = Math.max(W * .15, Math.min(W - drag.x, drag.cw + (p.x - drag.sx))); const nh = Math.max(HU * .15, Math.min(HU - drag.y, drag.ch + (p.y - drag.sy))); if (custom) { cw = nw; customH = nh; ratio = cw / customH; } else { const max = Math.min(W - drag.x, (HU - drag.y) * ratio); const min = Math.min(max, Math.min(W, HU * ratio) * .3); cw = Math.max(min, Math.min(max, drag.cw + ((p.x - drag.sx) + (p.y - drag.sy) * ratio) / 2)); } z = cw / Math.min(W, HU * ratio); x = drag.x; y = drag.y; ov.querySelector('#rcz').value = Math.round(z * 100); } else { x = p.x - drag.dx; y = p.y - drag.dy; } redraw(); };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; };
    ov.querySelector('#rcz').oninput = e => { if (encaixar) return; z = e.target.value / 100; if (custom) { cw = W * .75 * z; customH = HU * .75 * z; ratio = cw / customH; x = (W - cw) / 2; y = (HU - customH) / 2; } else { const ch0 = cw / ratio, cx = x + cw / 2, cy = y + ch0 / 2; const ch = Math.min(W, HU * ratio) * z / ratio; x = cx - Math.min(W, HU * ratio) * z / 2; y = cy - ch / 2; } redraw(); };
    ov.querySelector('#rcr').onchange = e => { custom = e.target.value === 'custom'; if (!custom) ratio = RECORTES[e.target.value][1]; centralizar(); redraw(); };
    const sair = v => { ov.remove(); resolve(v); };
    ov.querySelector('#rcx').onclick = () => sair(false);
    ov.querySelector('#rcok').onclick = async () => {
      const ch = geom(), ow = Math.round(Math.min(encaixar ? W : cw, S.maxpx)), oh = Math.round(ow / ratio), c = document.createElement('canvas'); c.width = ow; c.height = oh;
      const o = c.getContext('2d');
      if (encaixar) {
        o.fillStyle = '#fff'; o.fillRect(0, 0, ow, oh);
        const stampH = lines ? stampBh(ow, lines.length) : 0, photoH = Math.max(1, oh - stampH);
        const sc = Math.min(ow / W, photoH / HU), dw = W * sc, dh = HU * sc;
        o.drawImage(bmp, 0, 0, W, HU, (ow - dw) / 2, (photoH - dh) / 2, dw, dh);
      } else o.drawImage(bmp, x, y, cw, ch, 0, 0, ow, oh);
      if (lines) await drawStamp(o, ow, oh, lines);
      const fresh = await DB.get('fotos', f.id) || f;
      if (!fresh.cropBackup) fresh.cropBackup = { blob: fresh.blob, base: fresh.base, marks: fresh.marks, notas: fresh.notas, stampLines: fresh.stampLines, w: fresh.w, h: fresh.h, cortada: fresh.cortada, ajustada: fresh.ajustada };
      fresh.blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.86)); fresh.w = ow; fresh.h = oh;
      if (encaixar) { fresh.ajustada = true; delete fresh.cortada; } else { fresh.cortada = true; delete fresh.ajustada; }
      delete fresh.base; delete fresh.marks; fresh.notas = [];
      await DB.put('fotos', fresh); Object.assign(f, fresh); if (urls[f.id]) { URL.revokeObjectURL(urls[f.id]); delete urls[f.id]; }
      const v = await DB.get('vistorias', f.vistoriaId); if (v) await touchV(v); sair(true);
    };
    centralizar(); redraw();
  });
}
async function desfazerRecorte(f) {
  const fresh = await DB.get('fotos', f.id) || f, backup = fresh.cropBackup;
  if (!backup) return false;
  const newerAnnotations = (fresh.marks || []).length || (fresh.notas || []).some(n => String(n.txt || '').trim());
  if (newerAnnotations && !await confirmar('Desfazer restaura as marcações e legendas originais. As marcações e legendas adicionadas após o ajuste serão substituídas. Continuar?')) return false;
  fresh.blob = backup.blob; fresh.w = backup.w; fresh.h = backup.h;
  for (const k of ['base', 'marks', 'notas', 'stampLines', 'cortada', 'ajustada']) {
    if (Object.prototype.hasOwnProperty.call(backup, k)) fresh[k] = backup[k]; else delete fresh[k];
  }
  delete fresh.cropBackup;
  await DB.put('fotos', fresh); Object.assign(f, fresh);
  if (urls[f.id]) { URL.revokeObjectURL(urls[f.id]); delete urls[f.id]; }
  const v = await DB.get('vistorias', f.vistoriaId); if (v) await touchV(v);
  return true;
}

/* ---------- rotas ---------- */
let chain = Promise.resolve();
function route() { const my = ++token; chain = chain.then(() => my === token ? doRoute() : null).catch(console.error); return chain; }
async function doRoute() {
  const my = token; const h = location.hash.replace(/^#\/?/, '').split('/');
  const view = $('#view'); const R = h[0] || 'obras';
  try {
    if (R === 'obras') await vObras(view, my);
    else if (R === 'obra') await vObra(view, h[1], my);
    else if (R === 'vistoria') await vVistoria(view, h[1], my);
    else if (R === 'painel') await vPainel(view, my);
    else if (R === 'ajustes') await vAjustes(view, my);
    else location.hash = '#/';
  } catch (e) { console.error(e); view.innerHTML = `<div class="warnbox">Erro ao abrir a tela: ${esc(e.message)}</div>`; }
}
window.addEventListener('hashchange', () => { closeModal(); route(); window.scrollTo(0, 0); });

/* ---------- OBRAS ---------- */
async function vObras(view) {
  setTitle('Obras', ''); setNav('obras');
  const obras = (await DB.all('obras')).sort((a, b) => a.nome.localeCompare(b.nome));
  const vs = await DB.all('vistorias');
  const rasc = vs.filter(v => v.status !== 'emitido').sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const ob = rasc && obras.find(o => o.id === rasc.obraId);
  view.innerHTML = `
    ${rasc && ob ? `<div class="card tap" data-go="#/vistoria/${rasc.id}" style="border-color:var(--a)"><div class="mut small">CONTINUAR VISTORIA</div><b>${esc(rasc.local || 'Sem local')}</b><div class="mut small">${esc(ob.nome)} · ${Rep.fData(rasc.data)} · ${rasc.nFotos || 0} foto(s)</div></div>` : ''}
    <input id="q" type="search" placeholder="Buscar obra ou cliente…" style="margin-bottom:12px">
    <div id="lst">${obras.map(o => cardObra(o, vs)).join('') || '<div class="empty">Nenhuma obra cadastrada.<br>Toque em <b>+ Obra</b> para começar.</div>'}</div>
    <button class="btn fab" id="nova">+ Obra</button>`;
  bindGo(view);
  $('#q').oninput = e => { const q = e.target.value.toLowerCase(); $('#lst').innerHTML = obras.filter(o => (o.nome + ' ' + o.cliente).toLowerCase().includes(q)).map(o => cardObra(o, vs)).join('') || '<div class="empty">Nada encontrado.</div>'; bindGo(view); };
  $('#nova').onclick = () => obraSheet();
}
const cardObra = (o, vs) => { const mine = vs.filter(v => v.obraId === o.id); return `<div class="card tap" data-go="#/obra/${o.id}"><div class="row sp"><b>${esc(o.nome)}</b><span class="chip">${mine.length} vistoria(s)</span></div><div class="mut small">${esc(o.cliente || '')}${o.endereco ? ' · ' + esc(o.endereco) : ''}</div></div>`; };
function bindGo(root) { root.querySelectorAll('[data-go]').forEach(el => el.onclick = () => location.hash = el.dataset.go); }
function obraSheet(o) {
  const novo = !o; o = o || { id: DB.uid(), nome: '', cliente: '', endereco: '', contrato: '', art: '', criadoEm: Date.now() };
  const el = modal(`<h2>${novo ? 'Nova obra' : 'Editar obra'}</h2>
    ${fld('Nome da obra *', 'nome', o, { ph: 'Ex.: Residencial Bellagio' })}${fld('Cliente / contratante', 'cliente', o)}${fld('Endereço da obra', 'endereco', o)}
    <div class="grid2">${fld('Contrato / proposta', 'contrato', o)}${fld('ART / RRT', 'art', o)}</div>
    <div class="row" style="margin-top:14px"><button class="btn grow" id="ok">Salvar</button><button class="btn ghost" id="x">Cancelar</button></div>`);
  bindFields(el, o, () => { });
  el.querySelector('#x').onclick = closeModal;
  el.querySelector('#ok').onclick = async () => {
    if (!o.nome.trim()) return toast('Informe o nome da obra'); await DB.put('obras', o); closeModal();
    if (novo) location.hash = '#/obra/' + o.id; else route();
  };
}

/* ---------- OBRA ---------- */
async function vObra(view, id) {
  const o = await DB.get('obras', id); if (!o) return location.hash = '#/';
  setTitle(o.nome, '#/'); setNav('obras');
  const vs = (await DB.by('vistorias', 'obraId', id)).sort((a, b) => (b.data + (b.hora || '')).localeCompare(a.data + (a.hora || '')));
  view.innerHTML = `
    <div class="card"><div class="mut small">CLIENTE</div><div>${esc(o.cliente || '—')}</div><div class="mut small" style="margin-top:6px">ENDEREÇO</div><div>${esc(o.endereco || '—')}</div>
    ${(o.contrato || o.art) ? `<div class="mut small" style="margin-top:6px">CONTRATO / ART</div><div>${esc([o.contrato, o.art].filter(Boolean).join(' · '))}</div>` : ''}
    <div class="row wrap" style="margin-top:10px"><button class="btn sec sm" id="eo">Editar obra</button><button class="btn sec sm" id="xo">Exportar backup da obra</button></div></div>
    <button class="btn block" id="nv">+ Nova vistoria</button>
    <h2>Vistorias / locais visitados</h2>
    ${vs.map(v => `<div class="card tap" data-go="#/vistoria/${v.id}"><div class="row sp"><b>${esc(v.local || 'Sem local')}</b>${stChip(v)}</div><div class="mut small">${Rep.fData(v.data)} ${esc(v.hora || '')} · ${esc(v.tipo || '')} · ${v.nFotos || 0} foto(s)${v.seq ? ' · VT-' + pad(v.seq, 3) + '/' + v.ano : ''}</div></div>`).join('') || '<div class="empty">Nenhuma vistoria nesta obra.</div>'}
    <div style="margin-top:20px"><button class="btn bad sm" id="do">Excluir obra</button></div>`;
  bindGo(view);
  $('#eo').onclick = () => obraSheet(o);
  $('#xo').onclick = () => exportBackup(o.id);
  $('#do').onclick = async () => { if (await confirmar(`Excluir a obra "${o.nome}" e TODAS as suas vistorias e fotos? Não há como desfazer.`)) { await DB.delObra(o.id); location.hash = '#/'; } };
  $('#nv').onclick = async () => {
    const v = { id: DB.uid(), obraId: o.id, local: '', tipo: TIPOS[0], data: hoje(), hora: agora(), participantes: S.usuario || '', clima: '', objetivo: '', metodologia: METOD, documentos: '', descricao: '', constatacoes: [], conclusao: '', recomendacoes: '', status: 'rascunho', nFotos: 0, gps: null, criadoEm: Date.now(), updatedAt: Date.now() };
    await DB.put('vistorias', v); tab = 'dados'; location.hash = '#/vistoria/' + v.id;
    getPos().then(async p => { if (p) { const x = await DB.get('vistorias', v.id); if (x && !x.gps) { x.gps = p; await DB.put('vistorias', x); if (location.hash.includes(v.id) && tab === 'dados') route(); } } });
  };
}
const tipoNome = (t, curto) => ({ tecnico: 'Vistoria técnica', fotografico: curto ? 'Mem. fotográfico' : 'Memorial fotográfico', fotos: curto ? 'Somente fotos' : 'PDF somente de fotos', consolidado: 'Consolidado' }[t] || t);
const stChip = v => v.status === 'emitido' ? '<span class="chip ok">Emitido</span>' : '<span class="chip warn">Rascunho</span>';

/* ---------- VISTORIA ---------- */
async function vVistoria(view, id) {
  const v = await DB.get('vistorias', id); if (!v) return location.hash = '#/';
  const o = await DB.get('obras', v.obraId); const fotos = (await DB.by('fotos', 'vistoriaId', id)).sort(byTs);
  const videos = (await DB.by('videos', 'vistoriaId', id)).sort(byTs);
  setTitle(v.local || 'Nova vistoria', '#/obra/' + o.id); setNav('obras');
  const TABS = [['dados', 'Dados'], ['fotos', `Fotos e vídeos (${fotos.length + videos.length})`], ['const', `Constatações (${(v.constatacoes || []).length})`], ['concl', 'Conclusão'], ['emitir', 'Emitir']];
  view.innerHTML = `<div class="seg">${TABS.map(([k, t]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${t}</button>`).join('')}</div><div id="tb"></div>`;
  view.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; route(); });
  const tb = $('#tb'); const save = (p, val) => patchV(v.id, p, val);
  if (tab === 'dados') {
    tb.innerHTML = `<div class="card"><div class="mut small">OBRA</div><b>${esc(o.nome)}</b>
      ${fld('Local visitado *', 'local', v, { ph: 'Ex.: Bloco B – 3º pavimento / Subsolo' })}
      ${fld('Tipo de vistoria', 'tipo', v, { list: 'dl-tipo' })}${datalist('dl-tipo', TIPOS)}
      <div class="grid2 keep">${fld('Data', 'data', v, { type: 'date' })}${fld('Hora', 'hora', v, { type: 'time' })}</div>
      ${fld('Participantes', 'participantes', v, { ph: 'Nomes e funções' })}
      ${fld('Condições climáticas', 'clima', v, { list: 'dl-clima' })}${datalist('dl-clima', CLIMAS)}
      ${fld('Objetivo da vistoria', 'objetivo', v, { area: 1, rows: 3 })}${fld('Metodologia', 'metodologia', v, { area: 1, rows: 3 })}
      ${fld('Documentos / projetos consultados', 'documentos', v, { area: 1, rows: 2 })}${fld('Descrição do local', 'descricao', v, { area: 1, rows: 4 })}
      <label>Localização (GPS) da vistoria</label><div class="row"><div class="grow small" id="gpsT">${v.gps ? `📍 ${v.gps.lat.toFixed(6)}, ${v.gps.lon.toFixed(6)}${v.gps.acc ? ' (±' + Math.round(v.gps.acc) + ' m)' : ''}` : 'Não registrada'}</div><button class="btn sec sm" id="gps">Usar minha localização</button></div></div>
      <button class="btn bad sm" id="dv">Excluir vistoria</button>`;
    bindFields(tb, v, async (p, val) => { await save(p, val); if (p === 'local') setTitle(v.local || 'Nova vistoria', '#/obra/' + o.id); });
    $('#gps').onclick = async () => { toast('Obtendo localização…'); const p = await getPos(); if (!p) return toast('Não foi possível obter o GPS. Verifique a permissão.', 4000); v.gps = p; await patchV(v.id, 'gps', p); route(); };
    $('#dv').onclick = async () => { if (await confirmar('Excluir esta vistoria e suas fotos?')) { await DB.delVistoria(v.id); location.hash = '#/obra/' + o.id; } };
  }
  if (tab === 'fotos') {
    tb.innerHTML = `<div class="row wrap"><button class="btn grow" id="cam">📷 Tirar foto</button><button class="btn sec grow" id="gal">🖼 Da galeria</button></div>
      <p class="mut small">Cada foto recebe data, hora e coordenadas GPS do momento do registro${S.carimbo ? ', também gravadas na própria imagem' : ''}. Vídeos não recebem carimbo nem localização. Permita a localização quando o aparelho pedir.</p>
      <div class="photos">${fotos.map((f, i) => `<div class="ph" data-p="${f.id}"><img src="${urlOf(f)}" loading="lazy" alt="Foto ${i + 1}"><b>${pad(i + 1)}</b><span class="gps">${f.lat != null ? '📍' : '—'}</span></div>`).join('')}</div>
      ${fotos.length ? '' : '<div class="empty">Nenhuma foto ainda.</div>'}
      <hr><h3>Vídeos (${videos.length})</h3><p class="mut small">Adicione vídeos curtos de até 40 MB cada e 100 MB por vistoria. Os arquivos ficam neste aparelho e entram no backup; formatos sem suporte de reprodução continuam armazenados para exportação.</p>
      <div class="row wrap"><button class="btn grow" id="vcam">🎥 Gravar vídeo</button><button class="btn sec grow" id="vgal">📁 Escolher vídeo</button></div>
      <div class="media-list">${videos.map((x, i) => `<div class="card media-card"><video class="media-video" src="${videoUrlOf(x)}" controls playsinline preload="metadata" aria-label="Vídeo ${i + 1}: ${esc(x.nome)}"></video><b>${esc(x.nome)}</b><div class="mut small">${Rep.fTs(x.ts)} · ${((x.size || x.blob.size) / 1048576).toFixed(1)} MB · ${esc(x.descricao || 'Sem descrição')}</div><button class="btn sec sm" data-v="${x.id}" style="margin-top:8px">Descrição e opções</button></div>`).join('')}</div>
      ${videos.length ? '' : '<div class="empty">Nenhum vídeo registrado.</div>'}`;
    $('#cam').onclick = () => startCapture(v.id, 'cam'); $('#gal').onclick = () => startCapture(v.id, 'gal');
    $('#vcam').onclick = () => videoCameraSheet(v.id); $('#vgal').onclick = () => startVideoCapture(v.id, 'gallery');
    tb.querySelectorAll('[data-p]').forEach(p => p.onclick = () => photoSheet(p.dataset.p, false));
    tb.querySelectorAll('[data-v]').forEach(b => b.onclick = () => videoSheet(b.dataset.v));
  }
  if (tab === 'const') {
    const C = v.constatacoes || [];
    tb.innerHTML = `<button class="btn block" id="nc">+ Nova constatação</button><p class="mut small">Registre cada achado com tipo, ambiente, gravidade, recomendação e as fotos que o comprovam. Escolha o tipo no catálogo por grupo e use o ambiente para classificar a área. O título é sugerido pelo tipo e pode ser editado; informe em Local / elemento o ponto específico, como Pilar P12 – 2º pavimento.</p>
      ${C.map((c, i) => `<div class="card tap" data-c="${c.id}"><div class="row sp"><b>${pad(i + 1)}. ${esc(c.titulo || 'Sem título')}</b><span class="chip ${gravCls(c.gravidade)}">${esc(c.gravidade || '—')}</span></div><div class="mut small">${esc([c.ambiente, c.local].filter(Boolean).join(' · '))}${(c.fotoIds || []).length ? ' · ' + c.fotoIds.length + ' foto(s)' : ''}</div></div>`).join('') || '<div class="empty">Nenhuma constatação.</div>'}`;
    $('#nc').onclick = () => constSheet(v, fotos);
    tb.querySelectorAll('[data-c]').forEach(e => e.onclick = () => constSheet(v, fotos, v.constatacoes.find(c => c.id === e.dataset.c)));
  }
  if (tab === 'concl') {
    tb.innerHTML = `<div class="card">${fld('Conclusão / parecer técnico', 'conclusao', v, { area: 1, rows: 6 })}${fld('Recomendações (uma por linha)', 'recomendacoes', v, { area: 1, rows: 6 })}</div>`;
    bindFields(tb, v, save);
  }
  if (tab === 'emitir') await vEmitir(tb, v, o, fotos);
}
function constSheet(v, fotos, c) {
  const novo = !c; c = c || { id: DB.uid(), titulo: '', tipo: '', gravidade: 'Informativa', ambiente: '', local: '', descricao: '', recomendacao: '', fotoIds: [] };
  const el = modal(`<h2>${novo ? 'Nova constatação' : 'Constatação'}</h2>
    <label>Tipo de constatação</label><select data-f="tipo" id="tp">${optG(TIPOS_CONST, c.tipo)}</select>
    ${fld('Título *', 'titulo', c, { ph: 'Ex.: Fissura em viga de transição' })}
    <label>Gravidade</label><select data-f="gravidade">${GRAVS.map(g => `<option ${g === c.gravidade ? 'selected' : ''}>${g}</option>`).join('')}</select>
    <label>Ambiente</label><select data-f="ambiente">${optG(AMBIENTES, c.ambiente)}</select>
    ${fld('Local / elemento (detalhe)', 'local', c, { ph: 'Ex.: Pilar P12 – 2º pav.' })}${fld('Descrição', 'descricao', c, { area: 1, rows: 4 })}${fld('Recomendação', 'recomendacao', c, { area: 1, rows: 3 })}
    <label>Fotos relacionadas (toque para marcar)</label><div class="photos" id="sp">${fotos.map((f, i) => `<div class="ph ${c.fotoIds.includes(f.id) ? 'sel' : ''}" data-id="${f.id}"><img src="${urlOf(f)}"><b>${pad(i + 1)}</b></div>`).join('') || '<span class="mut small">Tire fotos primeiro na aba Fotos.</span>'}</div>
    <div class="row" style="margin-top:14px"><button class="btn grow" id="ok">Salvar</button>${novo ? '' : '<button class="btn bad" id="dl">Excluir</button>'}<button class="btn ghost" id="x">Fechar</button></div>`);
  let tipoAnt = c.tipo;
  bindFields(el, c, () => { });
  el.querySelector('#tp').addEventListener('change', e => { const t = e.target.value, ti = el.querySelector('[data-f=titulo]'); if (t && ti && (!ti.value.trim() || ti.value === tipoAnt)) { ti.value = t; c.titulo = t; } tipoAnt = t; });
  el.querySelectorAll('[data-id]').forEach(p => p.onclick = () => { const id = p.dataset.id; c.fotoIds = c.fotoIds.includes(id) ? c.fotoIds.filter(x => x !== id) : [...c.fotoIds, id]; p.classList.toggle('sel'); });
  el.querySelector('#x').onclick = closeModal;
  el.querySelector('#ok').onclick = async () => { if (!c.titulo.trim()) return toast('Informe o título'); v.constatacoes = v.constatacoes || []; if (novo) v.constatacoes.push(c); await patchV(v.id, 'constatacoes', v.constatacoes); closeModal(); route(); };
  const d = el.querySelector('#dl'); if (d) d.onclick = async () => { if (!await confirmar('Excluir esta constatação?')) return; v.constatacoes = v.constatacoes.filter(x => x.id !== c.id); await patchV(v.id, 'constatacoes', v.constatacoes); closeModal(); route(); };
}

/* ---------- EMISSÃO ---------- */
async function vEmitir(tb, v, o, fotos) {
  const videos = (await DB.by('videos', 'vistoriaId', v.id)).sort(byTs);
  const ems = (await DB.by('emissoes', 'vistoriaId', v.id)).sort((a, b) => b.data - a.data);
  const semDesc = fotos.filter(f => !f.descricao).length;
  const chk = [];
  if (!v.local) chk.push('Informe o local visitado'); if (!fotos.length) chk.push('Nenhuma foto registrada');
  if (semDesc) chk.push(`${semDesc} foto(s) sem descrição`); if (!v.objetivo) chk.push('Objetivo não preenchido');
  if (!v.conclusao) chk.push('Conclusão não preenchida'); if (!S.rt.crea) chk.push('CREA do responsável técnico não informado (Ajustes)');
  const last = t => ems.find(e => e.tipo === t);
  const autoRev = t => !!last(t) && v.updatedAt > last(t).data;
  tb.innerHTML = `${chk.length ? `<div class="warnbox"><b>Antes de emitir:</b><br>• ${chk.map(esc).join('<br>• ')}</div>` : '<div class="okbox">Tudo pronto para emitir.</div>'}
    <div class="card"><div class="sw"><input type="checkbox" id="off"><label for="off">Emissão oficial (gera número, registra no painel)</label></div>
    <div class="mut small">Desmarcado (padrão) = rascunho com marca d'água, sem número e sem registro. Marque só ao emitir o documento final.</div>
    <div class="sw" id="rvw" ${(last('tecnico') || last('fotografico') || last('consolidado')) ? '' : 'hidden'}><input type="checkbox" id="nrev"><label for="nrev">Emitir como <b>nova revisão</b> (o conteúdo mudou desde a última emissão)</label></div></div>
    <div class="card"><b>Memorial de Vistoria Técnica</b> ${last('tecnico') ? `<span class="chip">Rev. ${pad(last('tecnico').rev)}</span>` : ''}<div class="mut small">Identificação, constatações com fotos, quadro-resumo, conclusão e recomendações.</div>
      <div class="row" style="margin-top:10px"><button class="btn grow" data-e="tecnico:docx">Word (.docx)</button><button class="btn grow" data-e="tecnico:pdf">PDF</button></div></div>
    <div class="card"><b>Memorial Fotográfico</b> ${last('fotografico') ? `<span class="chip">Rev. ${pad(last('fotografico').rev)}</span>` : ''}<div class="mut small">Todas as fotos com legenda, data, hora e coordenadas (2 por página).</div>
      <div class="row" style="margin-top:10px"><button class="btn grow" data-e="fotografico:docx">Word (.docx)</button><button class="btn grow" data-e="fotografico:pdf">PDF</button></div><label>Imagens do PDF somente de fotos</label><select id="pdfFotoOrigem"><option value="tratadas">Fotos tratadas (recortes e marcações salvos)</option><option value="originais">Fotos originais preservadas</option></select><div class="mut small">Quando a vistoria não tiver o arquivo original guardado, será usada a versão registrada.</div><button class="btn sec block" style="margin-top:8px" data-e="fotos:pdf">PDF somente de fotos</button><div class="mut small">Gera uma imagem por página, sem capa, legendas ou assinatura.</div></div>
    <div class="card" style="border-color:var(--a)"><b>Relatório Consolidado</b> ${last('consolidado') ? `<span class="chip">Rev. ${pad(last('consolidado').rev)}</span>` : ''}<div class="mut small">Vistoria técnica e registro fotográfico em um único documento, com uma só capa e um só cabeçalho (numeração RC).</div>
      <div class="row" style="margin-top:10px"><button class="btn grow" data-e="consolidado:docx">Word (.docx)</button><button class="btn grow" data-e="consolidado:pdf">PDF</button></div></div>
    <div class="card"><b>Fotos e vídeos</b><div class="mut small">Baixa fotos e vídeos em arquivo .zip com legendas, data e hora. Os vídeos também aparecem como referências no documento; Word e PDF não incorporam os arquivos de vídeo. Vídeos sem suporte de reprodução ainda podem ser exportados.</div>
      <label>Qualidade das fotos</label><select id="fq"><option value="rel">Fotos do relatório (com carimbo e marcações)</option><option value="orig">Originais preservados da câmera</option></select>
      <div class="sw" id="fmkw"><input type="checkbox" id="fmk" checked><label for="fmk">Incluir setas, formas e números (marcações)</label></div>
      <div class="row" style="margin-top:6px"><button class="btn grow" id="fzip">Baixar mídias (.zip)</button></div></div>
    <h3>Histórico de emissões</h3>${ems.map(e => `<div class="card small"><b>${esc(e.numero)} · Rev. ${pad(e.rev)}</b> <span class="chip mut">${e.formato.toUpperCase()}</span><div class="mut">${tipoNome(e.tipo)} · ${Rep.fTs(e.data)}${e.usuario ? ' · ' + esc(e.usuario) : ''}</div></div>`).join('') || '<div class="mut small">Nenhuma emissão registrada.</div>'}`;
  $('#fq').onchange = () => { $('#fmkw').hidden = $('#fq').value === 'orig'; };
  $('#fzip').onclick = async e => { const b = e.currentTarget; b.disabled = true; const t0 = b.textContent; b.textContent = 'Gerando…'; try { await exportarFotos(v.id, $('#fmk').checked, $('#fq').value === 'orig'); } catch (x) { console.error(x); toast('Erro ao gerar: ' + x.message, 5000); } b.disabled = false; b.textContent = t0; };
  const nrev = $('#nrev'); if (nrev) nrev.checked = autoRev('tecnico') || autoRev('fotografico') || autoRev('fotos') || autoRev('consolidado');
  tb.querySelectorAll('[data-e]').forEach(b => b.onclick = async () => {
    const [tipo, fmt] = b.dataset.e.split(':'); const somenteFotos = tipo === 'fotos'; const usarOriginais = somenteFotos && $('#pdfFotoOrigem').value === 'originais'; b.disabled = true; const txt = b.textContent; b.textContent = 'Gerando…';
    try {
      const snapshot = await revisarRelatorio(v.id, somenteFotos ? 'fotografico' : tipo, fmt, $('#off').checked, nrev && nrev.checked);
      if (snapshot) await emitir(v.id, tipo, fmt, $('#off').checked, nrev && nrev.checked, snapshot, somenteFotos, usarOriginais);
    } catch (e) { console.error(e); toast('Erro ao gerar: ' + e.message, 5000); }
    b.disabled = false; b.textContent = txt;
  });
}
async function revisarRelatorio(vid, tipo, fmt, oficial, novaRev) {
  const v = await DB.get('vistorias', vid), o = await DB.get('obras', v.obraId);
  const fotos = (await DB.by('fotos', 'vistoriaId', vid)).sort(byTs);
  const videos = (await DB.by('videos', 'vistoriaId', vid)).sort(byTs);
  const snapshot = {
    vistoria: { ...v }, obra: { ...o },
    fotos: fotos.map(f => ({ ...f })),
    videos: videos.map(x => ({ ...x })),
    settings: { ...S, empresa: { ...S.empresa }, rt: { ...S.rt } },
  };
  const fotoUrls = fotos.map(f => URL.createObjectURL(f.orig || f.blob));
  const videoPreviewUrls = videos.map(x => URL.createObjectURL(x.blob));
  const nomeTipo = tipoNome(tipo);
  const acaoConfirmacao = oficial ? `Confirmar emissão oficial${novaRev ? ' como nova revisão' : ''} e gerar ${fmt.toUpperCase()}` : `Confirmar revisão e gerar rascunho ${fmt.toUpperCase()}`;
  const fotoCaption = f => `${f.descricao || 'Sem descrição'} · ${Rep.fTs(f.ts)} · ${Rep.fLoc(f)}`;
  return new Promise(resolve => {
    let index = 0, ended = false;
    const release = () => { fotoUrls.forEach(URL.revokeObjectURL); videoPreviewUrls.forEach(URL.revokeObjectURL); document.removeEventListener('keydown', keys); };
    const done = value => {
      if (ended) return;
      ended = true; release();
      const m = $('#modal'); m._close = null; closeModal(); resolve(value);
    };
    const html = `<h2>Revisar mídias do relatório</h2>
      <p class="mut small">Revise as imagens originais e os vídeos antes de continuar. As fotos do documento mantêm os recortes e marcações salvos. ${oficial ? 'A confirmação registrará uma emissão oficial no Painel.' : 'O documento será gerado como rascunho, sem registro no Painel.'}</p>
      <section aria-label="Carrossel de fotos originais">
        <h3>Fotos originais (${fotos.length})</h3>
        ${fotos.length ? '<img id="review-image" class="carousel-image" alt="Foto original da vistoria">' : '<div class="empty">Nenhuma foto para revisar.</div>'}
        <div id="review-image-error" class="media-error" hidden>Não foi possível exibir esta imagem neste navegador.</div>
        <p id="review-caption" class="mut small" aria-live="polite"></p>
        ${fotos.length ? '<div class="carousel-controls"><button class="btn sec" id="review-prev" aria-label="Foto anterior">‹ Anterior</button><span id="review-position" class="carousel-position" aria-live="polite"></span><button class="btn sec" id="review-next" aria-label="Próxima foto">Próxima ›</button></div>' : ''}
      </section>
      <section><h3>Vídeos associados (${videos.length})</h3>
        ${videos.length ? '<div class="preview-videos">' + videos.map((x, i) => `<article class="card"><video class="preview-video" data-review-video="${i}" controls playsinline preload="metadata" aria-label="Prévia do vídeo ${i + 1}: ${esc(x.nome)}"></video><div class="mut small">${esc(x.nome)} · ${Rep.fTs(x.ts)} · ${((x.size || x.blob.size) / 1048576).toFixed(1)} MB<br>${esc(x.descricao || 'Sem descrição')}</div><div class="media-error" data-review-video-error="${i}" hidden>Este formato não pode ser reproduzido aqui; o arquivo será preservado no pacote de mídias.</div></article>`).join('') + '</div>' : '<div class="empty">Nenhum vídeo associado.</div>'}
      </section>
      <div class="warnbox small">Fechar cancela a geração. A prévia usa fotos originais preservadas e vídeos associados; quando um original não foi guardado, isso será indicado. Os vídeos são listados no relatório e seguem como arquivos no ZIP de mídias.</div>
      <div class="row wrap"><button class="btn grow" id="review-confirm">${esc(acaoConfirmacao)}</button><button class="btn sec grow" id="review-cancel">Voltar sem gerar</button></div>`;
    const el = modal(html, () => { if (!ended) { ended = true; release(); resolve(null); } });
    const show = () => {
      if (!fotos.length) return;
      const f = fotos[index], image = el.querySelector('#review-image');
      image.src = fotoUrls[index];
      image.alt = `Foto original ${index + 1} de ${fotos.length}`;
      el.querySelector('#review-position').textContent = `Foto ${index + 1} de ${fotos.length}`;
      el.querySelector('#review-caption').textContent = (f.orig ? 'Original da câmera para conferência; o relatório usa a versão tratada. ' : 'Original não guardado — exibindo a versão registrada. ') + fotoCaption(f);
      el.querySelector('#review-image-error').hidden = true;
      image.onerror = () => { el.querySelector('#review-image-error').hidden = false; };
      el.querySelector('#review-prev').disabled = index === 0;
      el.querySelector('#review-next').disabled = index === fotos.length - 1;
    };
    if (fotos.length) {
      el.querySelector('#review-prev').onclick = () => { if (index > 0) { index--; show(); } };
      el.querySelector('#review-next').onclick = () => { if (index < fotos.length - 1) { index++; show(); } };
      show();
    }
    videos.forEach((x, i) => {
      const player = el.querySelector(`[data-review-video="${i}"]`);
      player.src = videoPreviewUrls[i];
      player.onerror = () => { el.querySelector(`[data-review-video-error="${i}"]`).hidden = false; };
    });
    const keys = e => {
      if (e.key === 'Escape') { e.preventDefault(); done(null); }
      if (e.key === 'ArrowLeft' && index > 0) { index--; show(); }
      if (e.key === 'ArrowRight' && index < fotos.length - 1) { index++; show(); }
    };
    document.addEventListener('keydown', keys);
    el.querySelector('#review-confirm').onclick = () => done(snapshot);
    el.querySelector('#review-cancel').onclick = () => done(null);
    el.tabIndex = -1; el.scrollTop = 0; el.focus({ preventScroll: true });
  });
}
async function emitir(vid, tipo, fmt, oficial, novaRev, snapshot, somenteFotos = false, usarOriginais = false) {
  const v = snapshot ? { ...snapshot.vistoria } : await DB.get('vistorias', vid);
  const o = snapshot ? { ...snapshot.obra } : await DB.get('obras', v.obraId);
  const fotos = snapshot ? snapshot.fotos.map(f => ({ ...f })) : (await DB.by('fotos', 'vistoriaId', vid)).sort(byTs);
  const videos = snapshot ? snapshot.videos.map(x => ({ ...x })) : (await DB.by('videos', 'vistoriaId', vid)).sort(byTs);
  if (somenteFotos && usarOriginais) {
    let semOriginal = 0;
    for (const f of fotos) {
      const source = f.orig || f.blob; if (!f.orig) semOriginal++;
      let bmp; try { bmp = await createImageBitmap(source); } catch { throw new Error('Não foi possível abrir uma das fotos originais neste navegador.'); }
      f.w = bmp.width; f.h = bmp.height;
      if (source.type === 'image/jpeg' || source.type === 'image/png') {
        f.bytes = new Uint8Array(await source.arrayBuffer()); f.pdfImageType = source.type;
      } else {
        const canvas = document.createElement('canvas'); canvas.width = bmp.width; canvas.height = bmp.height;
        canvas.getContext('2d').drawImage(bmp, 0, 0);
        const jpg = await new Promise((resolve, reject) => canvas.toBlob(x => x ? resolve(x) : reject(new Error('Falha ao preparar uma foto original para o PDF.')), 'image/jpeg', 0.94));
        f.bytes = new Uint8Array(await jpg.arrayBuffer()); f.pdfImageType = 'image/jpeg';
      }
    }
    if (semOriginal) toast(semOriginal + ' foto(s) sem original guardado: foi usada a versão registrada.', 5000);
  } else for (const f of fotos) { f.bytes = new Uint8Array(await f.blob.arrayBuffer()); f.pdfImageType = 'image/jpeg'; }
  let rev = 0, numero = null;
  if (oficial) {
    if (!v.seq) { v.ano = new Date().getFullYear(); v.seq = await DB.nextSeq(v.ano); const x = await DB.get('vistorias', vid); x.ano = v.ano; x.seq = v.seq; await DB.put('vistorias', x); }
    numero = { seq: v.seq, ano: v.ano };
    const ant = (await DB.by('emissoes', 'vistoriaId', vid)).filter(e => e.tipo === tipo);
    if (ant.length) rev = Math.max(...ant.map(e => e.rev)) + (novaRev ? 1 : 0);
  }
  const ctx = { settings: snapshot?.settings || S, obra: o, vistoria: v, fotos, videos, numero, rev, draft: !oficial };
  const model = tipo === 'tecnico' ? Rep.buildTecnico(ctx) : tipo === 'consolidado' ? Rep.buildConsolidado(ctx) : Rep.buildFotografico(ctx, somenteFotos);
  const blob = fmt === 'docx' ? await Rep.toDocx(model, S, logo) : await Rep.toPdf(model, S, logo);
  const pref = { tecnico: 'VT', fotografico: 'MF', fotos: 'PF', consolidado: 'RC' }[tipo];
  const tipoArquivo = somenteFotos ? 'FOTOS' + (usarOriginais ? '_ORIGINAIS' : '') : pref;
  const nome = oficial ? `${tipoArquivo}-${pad(v.seq, 3)}-${v.ano}_Rev${pad(rev)}_${slug(o.nome)}_${slug(v.local)}.${fmt}` : `RASCUNHO_${tipoArquivo}_${slug(o.nome)}_${slug(v.local)}.${fmt}`;
  if (oficial) {
    await DB.put('emissoes', { id: DB.uid(), vistoriaId: v.id, obraId: o.id, tipo, formato: fmt, numero: model.meta.numero, rev, data: Date.now(), arquivo: nome, usuario: S.usuario || '' });
    const x = await DB.get('vistorias', vid); if (x.status !== 'emitido') { x.status = 'emitido'; await DB.put('vistorias', x); }
  }
  const el = modal(`<h2>Arquivo pronto</h2><div class="card small"><b>${esc(nome)}</b><div class="mut">${(blob.size / 1024).toFixed(0)} KB${oficial ? ' · registrado no painel' : ' · rascunho (sem registro)'}</div></div>
    <div class="row wrap"><button class="btn grow" id="dl">Baixar</button><button class="btn sec grow" id="sh">Compartilhar</button></div><button class="btn ghost block" id="cl" style="margin-top:10px">Fechar</button>`, () => route());
  el.querySelector('#dl').onclick = () => baixar(blob, nome);
  el.querySelector('#sh').onclick = () => compartilhar(blob, nome);
  el.querySelector('#cl').onclick = closeModal;
}
function baixar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000); }
async function compartilhar(blob, nome) {
  const file = new File([blob], nome, { type: blob.type });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: nome }); else toast('Este aparelho não compartilha arquivos: use Baixar.', 3500); } catch (e) { if (e.name !== 'AbortError') toast('Não foi possível compartilhar'); }
}


/* ---------- exportar somente fotos (.zip sem compressão) ---------- */
const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRCT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) {
  const total = files.reduce((n, f) => n + (f.data?.length || 0), 0);
  if (files.length > 65535 || total > 250 * 1024 * 1024) throw new Error('O pacote de mídias excede o limite seguro de 250 MB. Exporte menos arquivos por vez.');
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  const d = new Date(), dt = ((d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate()), tm = (d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1);
  for (const f of files) {
    const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, tm, true); lh.setUint16(12, dt, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
    parts.push(lh.buffer, nm, f.data);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, tm, true); ch.setUint16(14, dt, true); ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    cen.push(ch.buffer, nm); off += 30 + nm.length + sz;
  }
  const cs = cen.reduce((s, x) => s + (x.byteLength ?? x.length), 0);
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...cen, end.buffer], { type: 'application/zip' });
}
const extOf = (blob, fallback) => {
  const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif',
    'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/ogg': 'ogv', 'video/3gpp': '3gp' };
  return types[blob?.type] || fallback || 'bin';
};
async function exportarFotos(vid, comMarcas, original) {
  const v = await DB.get('vistorias', vid), o = await DB.get('obras', v.obraId);
  const fotos = (await DB.by('fotos', 'vistoriaId', vid)).sort(byTs);
  const videos = (await DB.by('videos', 'vistoriaId', vid)).sort(byTs);
  if (!fotos.length && !videos.length) return toast('Nenhuma foto ou vídeo registrado nesta vistoria.', 3500);
  let semOrig = 0; const files = [], txt = [`${o.nome} – ${v.local || ''}`, ''];
  const projected = fotos.reduce((n, f) => n + (original && f.orig ? f.orig.size : (!comMarcas && f.base ? f.base.size : f.blob.size)), 0) + videos.reduce((n, x) => n + (x.size || x.blob.size), 0);
  if (projected > 250 * 1024 * 1024) throw new Error('O pacote ultrapassa 250 MB. Exporte menos arquivos por vez.');
  for (let i = 0; i < fotos.length; i++) {
    const f = fotos[i], n = pad(i + 1), temOrig = original && f.orig;
    const blob = temOrig ? f.orig : (!comMarcas && f.base) ? f.base : f.blob;
    if (original && !f.orig) semOrig++;
    files.push({ name: `Foto-${n}${temOrig ? '_original' : ''}.${extOf(blob, 'jpg')}`, data: new Uint8Array(await blob.arrayBuffer()) });
    const nt = (comMarcas && !original) ? (f.notas || []).filter(x => x.txt).map(x => `   (${x.n}) ${x.txt}`) : [];
    txt.push(`Foto ${n} – ${f.descricao || 'Sem descrição'}`, `   ${Rep.fTs(f.ts)} · ${Rep.fLoc(f)}`, ...nt, '');
  }
  for (let i = 0; i < videos.length; i++) {
    const x = videos[i], ext = /^[a-z0-9]{2,5}$/i.test(x.ext || '') ? x.ext.toLowerCase() : extOf(x.blob, 'mp4');
    files.push({ name: `Video-${pad(i + 1)}-${slug(x.nome.replace(/\.[^.]+$/, ''))}.${ext}`, data: new Uint8Array(await x.blob.arrayBuffer()) });
    txt.push(`Vídeo ${pad(i + 1)} – ${x.descricao || x.nome || 'Sem descrição'}`, `   ${Rep.fTs(x.ts)} · ${((x.size || x.blob.size) / 1048576).toFixed(1)} MB · ${x.tipo || x.blob.type || 'tipo não informado'}`, '');
  }
  if (semOrig) toast(`${semOrig} foto(s) sem original guardado: foram exportadas na versão registrada.`, 5000);
  files.push({ name: 'legendas.txt', data: new TextEncoder().encode('﻿' + txt.join('\r\n')) });
  const blob = zipStore(files), nome = `MIDIAS_${slug(o.nome)}_${slug(v.local)}.zip`;
  const el = modal(`<h2>Mídias prontas</h2><div class="card small"><b>${esc(nome)}</b><div class="mut">${fotos.length} foto(s), ${videos.length} vídeo(s) · ${(blob.size / 1048576).toFixed(1)} MB</div></div>
    <div class="row wrap"><button class="btn grow" id="dl">Baixar</button><button class="btn sec grow" id="sh">Compartilhar</button></div><button class="btn ghost block" id="cl" style="margin-top:10px">Fechar</button>`);
  el.querySelector('#dl').onclick = () => baixar(blob, nome);
  el.querySelector('#sh').onclick = () => compartilhar(blob, nome);
  el.querySelector('#cl').onclick = closeModal;
}
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function vPainel(view) {
  setTitle('Painel administrativo', ''); setNav('painel');
  if (S.pinHash && sessionStorage.getItem('all-adm') !== S.pinHash) {
    view.innerHTML = `<div class="pin card"><h2>Acesso restrito</h2><p class="mut small">Digite o PIN do painel</p><input id="pin" type="password" inputmode="numeric" maxlength="12" autofocus><button class="btn block" id="go" style="margin-top:12px">Entrar</button></div>`;
    $('#go').onclick = async () => { if (await sha($('#pin').value) === S.pinHash) { sessionStorage.setItem('all-adm', S.pinHash); route(); } else toast('PIN incorreto'); };
    $('#pin').onkeydown = e => { if (e.key === 'Enter') $('#go').click(); }; return;
  }
  const [obras, vs, ems] = await Promise.all([DB.all('obras'), DB.all('vistorias'), DB.all('emissoes')]);
  const om = Object.fromEntries(obras.map(o => [o.id, o]));
  const dentro = v => (!filtro.obra || v.obraId === filtro.obra) && (!filtro.status || v.status === filtro.status) && (!filtro.de || v.data >= filtro.de) && (!filtro.ate || v.data <= filtro.ate) && (!filtro.q || ((v.local || '') + ' ' + (om[v.obraId]?.nome || '')).toLowerCase().includes(filtro.q.toLowerCase()));
  const F = vs.filter(dentro).sort((a, b) => b.data.localeCompare(a.data));
  const ids = new Set(F.map(v => v.id)); const E = ems.filter(e => ids.has(e.vistoriaId)).sort((a, b) => b.data - a.data);
  const vm = Object.fromEntries(vs.map(v => [v.id, v]));
  const nFotos = F.reduce((a, v) => a + (v.nFotos || 0), 0);
  const grupos = {};
  F.forEach(v => { const k = filtro.grupo === 'obra' ? (om[v.obraId]?.nome || '—') : (v.local || 'Sem local'); (grupos[k] ||= []).push(v); });
  view.innerHTML = `
    <div class="kpis"><div class="kpi"><b>${new Set(F.map(v => v.obraId)).size}</b><span>OBRAS</span></div><div class="kpi"><b>${F.length}</b><span>VISTORIAS</span></div><div class="kpi"><b>${F.filter(v => v.status === 'emitido').length}</b><span>EMITIDAS</span></div><div class="kpi"><b>${F.filter(v => v.status !== 'emitido').length}</b><span>EM RASCUNHO</span></div><div class="kpi"><b>${nFotos}</b><span>FOTOS</span></div><div class="kpi"><b>${E.length}</b><span>EMISSÕES</span></div></div>
    <div class="card"><div class="grid2"><div><label style="margin-top:0">Obra</label><select data-f="obra"><option value="">Todas</option>${obras.map(o => `<option value="${o.id}" ${filtro.obra === o.id ? 'selected' : ''}>${esc(o.nome)}</option>`).join('')}</select></div>
      <div><label style="margin-top:0">Situação</label><select data-f="status"><option value="">Todas</option><option value="rascunho" ${filtro.status === 'rascunho' ? 'selected' : ''}>Rascunho</option><option value="emitido" ${filtro.status === 'emitido' ? 'selected' : ''}>Emitido</option></select></div>
      <div><label>De</label><input type="date" data-f="de" value="${filtro.de}"></div><div><label>Até</label><input type="date" data-f="ate" value="${filtro.ate}"></div></div>
      <label>Buscar local ou obra</label><input data-f="q" type="search" value="${esc(filtro.q)}"></div>
    <div class="seg"><button data-g="obra" class="${filtro.grupo === 'obra' ? 'on' : ''}">Agrupar por obra</button><button data-g="local" class="${filtro.grupo === 'local' ? 'on' : ''}">Agrupar por local visitado</button></div>
    ${Object.keys(grupos).sort().map(k => { const g = grupos[k]; const ge = E.filter(e => g.some(v => v.id === e.vistoriaId)); return `<h3>${esc(k)} <span class="mut small">· ${g.length} vistoria(s) · ${ge.length} emissão(ões)</span></h3><div class="tw"><table><tr><th>Nº</th><th>${filtro.grupo === 'obra' ? 'Local' : 'Obra'}</th><th>Data</th><th>Situação</th><th>Fotos</th><th>Última emissão</th></tr>${g.map(v => { const le = E.find(e => e.vistoriaId === v.id); return `<tr data-go="#/vistoria/${v.id}" style="cursor:pointer"><td>${v.seq ? 'VT-' + pad(v.seq, 3) + '/' + v.ano : '—'}</td><td>${esc(filtro.grupo === 'obra' ? (v.local || '—') : (om[v.obraId]?.nome || '—'))}</td><td>${Rep.fData(v.data)}</td><td>${stChip(v)}</td><td>${v.nFotos || 0}</td><td>${le ? 'Rev. ' + pad(le.rev) + ' · ' + Rep.fTs(le.data).slice(0, 10) : '—'}</td></tr>`; }).join('')}</table></div>`; }).join('') || '<div class="empty">Nenhuma vistoria para os filtros.</div>'}
    <div class="row sp"><h2>Registro de emissões</h2><button class="btn sec sm" id="csv">Exportar CSV</button></div>
    <div class="tw"><table><tr><th>Data/hora</th><th>Documento</th><th>Rev.</th><th>Tipo</th><th>Fmt</th><th>Obra · Local</th><th>Emitido por</th></tr>${E.slice(0, 80).map(e => `<tr><td>${Rep.fTs(e.data)}</td><td>${esc(e.numero)}</td><td>${pad(e.rev)}</td><td>${tipoNome(e.tipo, true)}</td><td>${e.formato.toUpperCase()}</td><td>${esc((om[e.obraId]?.nome || '') + ' · ' + (vm[e.vistoriaId]?.local || ''))}</td><td>${esc(e.usuario || '')}</td></tr>`).join('') || '<tr><td colspan="7" class="mut">Sem emissões.</td></tr>'}</table></div>`;
  bindGo(view);
  view.querySelectorAll('[data-f]').forEach(el => el.onchange = () => { filtro[el.dataset.f] = el.value; route(); });
  view.querySelectorAll('[data-f="q"]').forEach(el => { el.onchange = null; el.onkeydown = e => { if (e.key === 'Enter') { filtro.q = el.value; route(); } }; el.onblur = () => { if (filtro.q !== el.value) { filtro.q = el.value; route(); } }; });
  view.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { filtro.grupo = b.dataset.g; route(); });
  $('#csv').onclick = () => {
    const rows = [['Data/hora', 'Documento', 'Revisão', 'Tipo', 'Formato', 'Obra', 'Local', 'Arquivo', 'Emitido por'], ...E.map(e => [Rep.fTs(e.data), e.numero, pad(e.rev), e.tipo, e.formato, om[e.obraId]?.nome || '', vm[e.vistoriaId]?.local || '', e.arquivo, e.usuario || ''])];
    baixar(new Blob(['﻿' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n')], { type: 'text/csv' }), `emissoes_ALL_${hoje()}.csv`);
  };
}

/* ---------- AJUSTES / BACKUP ---------- */
async function vAjustes(view) {
  setTitle('Ajustes', ''); setNav('ajustes');
  view.innerHTML = `
    <div class="card"><h3 style="margin-top:0">Empresa (cabeçalho e rodapé dos documentos)</h3>${fld('Nome', 'empresa.nome', S)}${fld('CNPJ', 'empresa.cnpj', S)}${fld('Endereço', 'empresa.endereco', S)}<div class="grid2">${fld('Telefone', 'empresa.fone', S)}${fld('E-mail', 'empresa.email', S)}</div></div>
    <div class="card"><h3 style="margin-top:0">Responsável técnico (assinatura)</h3>${fld('Nome', 'rt.nome', S)}<div class="grid2">${fld('Título', 'rt.titulo', S, { ph: 'Ex.: Engenheiro Civil' })}${fld('CREA', 'rt.crea', S, { ph: 'Ex.: 12345/D-DF' })}</div></div>
    <div class="card"><h3 style="margin-top:0">Vistoriador (este aparelho)</h3>${fld('Seu nome (aparece no registro de emissões)', 'usuario', S)}
      <div class="sw"><input type="checkbox" data-f="carimbo" id="st" ${S.carimbo ? 'checked' : ''}><label for="st">Gravar data, hora e GPS na própria imagem</label></div>
      <div class="sw"><input type="checkbox" data-f="guardaOrig" id="go" ${S.guardaOrig !== false ? 'checked' : ''}><label for="go">Guardar também a foto original da câmera (ocupa mais espaço e permite revisá-la antes do relatório)</label></div>
      <label>Tamanho máximo das fotos</label><select data-f="maxpx"><option value="1280" ${S.maxpx == 1280 ? 'selected' : ''}>Leve (1280 px)</option><option value="1600" ${S.maxpx == 1600 ? 'selected' : ''}>Padrão (1600 px)</option><option value="2400" ${S.maxpx == 2400 ? 'selected' : ''}>Alta (2400 px)</option></select></div>
    <div class="card"><h3 style="margin-top:0">PIN do painel administrativo</h3><p class="mut small">Impede que outra pessoa abra o Painel neste aparelho. É uma barreira simples de uso, não criptografia dos dados.</p>
      <div class="row"><input id="pin1" type="password" inputmode="numeric" placeholder="Novo PIN (4 a 12 dígitos)" maxlength="12"><button class="btn sm" id="sp">${S.pinHash ? 'Trocar' : 'Definir'}</button></div>${S.pinHash ? '<button class="btn ghost sm" id="rp" style="margin-top:8px">Remover PIN</button>' : ''}</div>
    <div class="card"><h3 style="margin-top:0">Backup e consolidação</h3><p class="mut small">Os dados ficam só neste aparelho. O backup JSON inclui fotos processadas, originais preservados e vídeos. A importação valida o arquivo e grava os registros em uma única transação; se houver falha, nenhuma parte do lote é aplicada.</p>
      <div class="row wrap"><button class="btn sec grow" id="ex">Exportar tudo (.json)</button><button class="btn sec grow" id="im">Importar backup</button></div><div class="mut small" id="stg" style="margin-top:8px"></div></div>
    <div class="card" id="inst"><h3 style="margin-top:0">Instalar no celular</h3><p class="small">Android (Chrome): menu ⋮ → <b>Instalar app</b>.<br>iPhone (Safari): <b>Compartilhar</b> → <b>Adicionar à Tela de Início</b>.</p><button class="btn sm" id="ib" hidden>Instalar agora</button></div>
    <p class="mut small" style="text-align:center">ALL Vistorias v1.0.32 · 14/12/2026 · funciona sem internet após o primeiro acesso</p>`;
  bindFields(view, S, () => saveSettings());
  $('#sp').onclick = async () => { const p = $('#pin1').value; if (!/^\d{4,12}$/.test(p)) return toast('Use de 4 a 12 dígitos'); S.pinHash = await sha(p); sessionStorage.setItem('all-adm', S.pinHash); await saveSettings(); toast('PIN definido'); route(); };
  const rp = $('#rp'); if (rp) rp.onclick = async () => { S.pinHash = ''; await saveSettings(); route(); };
  $('#ex').onclick = () => exportBackup(); $('#im').onclick = () => $('#impIn').click();
  if (deferredInstall) { $('#ib').hidden = false; $('#ib').onclick = () => { deferredInstall.prompt(); }; }
  if (navigator.storage?.estimate) navigator.storage.estimate().then(e => { $('#stg').textContent = `Armazenamento usado: ${(e.usage / 1048576).toFixed(1)} MB`; });
}
const blobToData = blob => new Promise((resolve, reject) => {
  const fr = new FileReader(); fr.onload = () => resolve(fr.result); fr.onerror = () => reject(fr.error || new Error('Falha ao ler mídia para o backup.'));
  fr.readAsDataURL(blob);
});
const fromData = async data => { if (!data) return null; const r = await fetch(data); if (!r.ok) throw new Error('Mídia inválida no backup.'); return r.blob(); };
async function exportBackup(obraId) {
  toast('Preparando backup com fotos originais e vídeos…');
  let obras = await DB.all('obras'), vs = await DB.all('vistorias'), ems = await DB.all('emissoes');
  if (obraId) { obras = obras.filter(o => o.id === obraId); vs = vs.filter(v => v.obraId === obraId); ems = ems.filter(e => e.obraId === obraId); }
  const vids = new Set(vs.map(v => v.id)), seqs = {};
  for (const k of [new Date().getFullYear() - 1, new Date().getFullYear(), new Date().getFullYear() + 1]) seqs[k] = await DB.getSetting('seq-' + k, 0);
  const parts = [`{"app":"all-vistorias","v":2,"exportadoEm":${Date.now()},"seqs":${JSON.stringify(seqs)},"obras":${JSON.stringify(obras)},"vistorias":${JSON.stringify(vs)},"emissoes":${JSON.stringify(ems)},"fotos":[`];
  let first = true;
  for (const f of await DB.all('fotos')) {
    if (!vids.has(f.vistoriaId)) continue;
    const { blob, base, orig, ...rest } = f;
    parts.push((first ? '' : ',') + JSON.stringify({ ...rest, data: await blobToData(blob), baseData: base ? await blobToData(base) : undefined, origData: orig ? await blobToData(orig) : undefined }));
    first = false;
  }
  parts.push('],"videos":['); first = true;
  for (const x of await DB.all('videos')) {
    if (!vids.has(x.vistoriaId)) continue;
    const { blob, ...rest } = x;
    parts.push((first ? '' : ',') + JSON.stringify({ ...rest, data: await blobToData(blob) }));
    first = false;
  }
  parts.push(']}');
  baixar(new Blob(parts, { type: 'application/json' }), `ALL-Vistorias_backup_${obraId ? 'obra_' : ''}${hoje()}.json`);
}
$('#vidCamIn').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = '';
  try { if (files.length) await addVideos(files, 'camera'); } catch (err) { console.error(err); toast(err.message, 5500); }
});
$('#vidGalIn').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = '';
  try { if (files.length) await addVideos(files, 'galeria'); } catch (err) { console.error(err); toast(err.message, 5500); }
});
$('#impIn').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    toast('Lendo e validando o backup…');
    const d = JSON.parse(await file.text());
    if (d.app !== 'all-vistorias' || !Array.isArray(d.obras) || !Array.isArray(d.vistorias)) throw new Error('arquivo inválido');
    const entries = [];
    for (const o of d.obras || []) entries.push({ store: 'obras', value: o });
    for (const v of d.vistorias || []) {
      const cur = await DB.get('vistorias', v.id);
      if (!cur || (cur.updatedAt || 0) <= (v.updatedAt || 0)) entries.push({ store: 'vistorias', value: v });
    }
    for (const x of d.emissoes || []) entries.push({ store: 'emissoes', value: x });
    let mediaBytes = 0;
    for (const f of d.fotos || []) {
      const { data, baseData, origData, ...rest } = f;
      const blob = await fromData(data), base = await fromData(baseData), orig = await fromData(origData);
      mediaBytes += blob.size + (base?.size || 0) + (orig?.size || 0);
      entries.push({ store: 'fotos', value: { ...rest, blob, ...(base ? { base } : {}), ...(orig ? { orig } : {}) } });
    }
    for (const x of d.videos || []) {
      const { data, ...rest } = x, blob = await fromData(data);
      mediaBytes += blob.size;
      entries.push({ store: 'videos', value: { ...rest, blob, size: rest.size || blob.size } });
    }
    if (navigator.storage?.estimate) {
      const q = await navigator.storage.estimate();
      if (q.quota && q.usage != null && mediaBytes > Math.max(0, q.quota - q.usage) * .9) throw new Error('Espaço insuficiente para importar todo o backup. Nada foi gravado; libere espaço e tente novamente.');
    }
    for (const [ano, n] of Object.entries(d.seqs || {})) {
      const cur = await DB.getSetting('seq-' + ano, 0);
      if (n > cur) entries.push({ store: 'settings', value: { key: 'seq-' + ano, value: n } });
    }
    await DB.putBatch(entries);
    toast(`Importado atomicamente: ${(d.obras || []).length} obra(s), ${(d.vistorias || []).length} vistoria(s), ${(d.fotos || []).length} foto(s), ${(d.videos || []).length} vídeo(s)`, 5000);
    route();
  } catch (err) {
    console.error(err);
    toast('Falha no backup; nenhuma gravação parcial foi aplicada: ' + err.message, 6000);
  }
});

/* ---------- início ---------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
(async () => {
  await DB.open(); await loadSettings(); await loadLogo();
  if (navigator.storage?.persist) navigator.storage.persist();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  route();
})();
