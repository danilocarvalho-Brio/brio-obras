/* =====================================================================
   BRIO ENGENHARIA · Acompanhamento de Obras (PWA offline)
   Dados no próprio iPad (IndexedDB) + sincronização automática com um
   repositório PRIVADO no GitHub sempre que houver internet.
   ===================================================================== */
'use strict';
const APP_VERSAO = '2.3.0';
const GH_OWNER = 'danilocarvalho-Brio', GH_REPO = 'brio-obras-dados'; // conta e repositório fixos da Brio
const JANELA = { ini: '2026-12-15', fim: '2027-01-22' };
const CONTATO = '(21) 97413-8989  ·  financeiro@brioengenharia.com.br  ·  brioengenharia.com.br';
const RESPONSAVEL = 'Danilo Carvalho';

const STATUS = {
  nao: { label: 'Não iniciado' },
  and: { label: 'Em andamento' },
  con: { label: 'Concluído' },
  can: { label: 'Cancelado' },
};
const FASES = { antes: 'Antes', durante: 'Durante', depois: 'Depois' };
const PEND_TIPOS = {
  infra: 'Validação Infra Salta', forn: 'Reunião com fornecedor', fechar: 'Falta fechar / definir',
  aprov: 'Aprovação do cliente', mat: 'Material / entrega', equipe: 'Equipe / mão de obra', proj: 'Projeto / detalhamento', outro: 'Outro',
};
const pendAbertas = p => (p.pend || []).filter(x => !x.ok);

/* ---------------- utilidades ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const z2 = n => String(n).padStart(2, '0');
const isoDia = (d = new Date()) => `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}`;
const fmtD = iso => { if (!iso) return '—'; if (String(iso).length > 10) { const d = new Date(iso); return `${z2(d.getDate())}/${z2(d.getMonth() + 1)}/${d.getFullYear()}`; } return iso.split('-').reverse().join('/'); };
const fmtDH = iso => { if (!iso) return '—'; const d = new Date(iso); return `${z2(d.getDate())}/${z2(d.getMonth() + 1)}/${d.getFullYear()} ${z2(d.getHours())}:${z2(d.getMinutes())}`; };
const pctTxt = v => `${Math.round(v)}%`;
const agora = () => Date.now();
const nomeArq = s => String(s || '').replace(/[\\/:*?"<>|#%{}~&]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 70);

function toast(msg, ms = 2400) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), ms);
}

const ICO = {
  cam: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  doc: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/></svg>',
  gear: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
  img: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg>',
  edit: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/></svg>',
  alerta: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></svg>',
  sync: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/></svg>',
};

/* ---------------- aparelho: computador, tablet ou celular (automático) ----------------
   O mesmo link serve aos três. A interface é escolhida pelo tipo de aparelho (não só pela largura):
   pc = notebook/desktop (barra lateral, telas em 2 colunas); tab = iPad/tablet; cel = iPhone/celular (barra inferior).
   Para testar outro modo no computador: ?aparelho=cel | tab | pc (fica gravado; ?aparelho=auto volta ao automático). */
function detectarAparelho() {
  const q = new URLSearchParams(location.search).get('aparelho');
  if (q) { if (q === 'auto') localStorage.removeItem('brio-aparelho'); else localStorage.setItem('brio-aparelho', q); }
  const forc = localStorage.getItem('brio-aparelho'); if (['pc', 'tab', 'cel'].includes(forc)) return forc;
  const ua = navigator.userAgent, toque = navigator.maxTouchPoints > 1;
  const menor = Math.min(screen.width, screen.height);
  if (/iPhone|iPod|Windows Phone|Android.+Mobile|Mobile.+Firefox/.test(ua)) return 'cel';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && toque)) return 'tab';             // iPadOS se apresenta como Mac
  if (/Android|Tablet|Silk|Kindle/.test(ua)) return menor < 600 ? 'cel' : 'tab';
  if (toque && !/Windows NT|CrOS|X11/.test(ua)) return menor < 600 ? 'cel' : 'tab';
  return 'pc';
}
const AP = detectarAparelho();
const ehIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const NOME_AP = AP === 'cel' ? (ehIOS ? 'iPhone' : 'celular') : AP === 'tab' ? (ehIOS ? 'iPad' : 'tablet') : 'computador';
const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function aplicarAparelho() {
  const h = document.documentElement; h.dataset.ap = AP; h.classList.toggle('instalado', instalado());
  // páginas A4 do relatório cabem na largura da tela (iPhone e iPad em pé)
  h.style.setProperty('--zr', Math.min(1, (innerWidth - (AP === 'cel' ? 8 : 24)) / 794).toFixed(3));
}
aplicarAparelho(); addEventListener('resize', aplicarAparelho);
let _instalarEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); _instalarEvt = e; desenharMoldura(); });
async function instalarApp() {
  if (_instalarEvt) { _instalarEvt.prompt(); await _instalarEvt.userChoice.catch(() => {}); _instalarEvt = null; return desenharMoldura(); }
  modalInstalar();
}
function modalInstalar() {
  const passos = ehIOS
    ? `<ol class="passos"><li>Abra este link no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> ${ICO.share} (na barra de baixo no iPhone, no alto no iPad).</li><li>Role e toque em <b>Adicionar à Tela de Início</b>.</li><li>Confirme em <b>Adicionar</b>. O ícone <b>Brio Obras</b> aparece na tela inicial e o app abre direto, em tela cheia, mesmo sem internet.</li></ol>`
    : `<ol class="passos"><li>No Chrome ou Edge, abra o menu <b>⋮</b>.</li><li>Toque em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).</li></ol>`;
  modal(`<div class="modal"><h3>Instalar o Brio Obras</h3>${passos}<div class="acts"><button class="btn" onclick="fecharModal()">Entendi</button></div></div>`);
}
function fecharAvisoInstalar() { localStorage.setItem('brio-aviso-inst', Date.now()); desenharMoldura(); }
/* barra lateral (computador) e barra inferior (celular); somem nos relatórios */
function desenharMoldura() {
  const rota = (location.hash || '#/').slice(2), emRel = rota.startsWith('rel/');
  document.body.classList.toggle('em-rel', emRel);
  const lado = $('#lado'), barra = $('#tabbar'), aviso = $('#aviso-inst');
  const uAtual = (rota.match(/^(?:u|p|fotos|vist)\/([^/]+)/) || [])[1];
  if (lado) lado.innerHTML = AP !== 'pc' ? '' : `
    <a class="lg" href="#/"><img src="logo-branco.png" alt="Brio"></a>
    <nav>
      ${navLado(rota)}
    </nav>
    <div class="lu">${[...new Set(unidadesOrdenadas().map(u => u.marca))].map(m => `<small>${esc(m)}</small>${unidadesOrdenadas().filter(u => u.marca === m).map(u => {
      const pc = ehCrono(u) || false /* cronograma só nas obras em modo cronograma (Eleva) */ ? cronoK(u.projetos) : null; const s = pc ? situacao(pc.desvio) : null;
      return `<a href="#/u/${encodeURIComponent(u.id)}" class="${uAtual === u.id ? 'on' : ''}"><span>${esc(u.nome.replace(/ \(Infantil\)/, ''))}</span><b>${pctTxt(resumo(u.projetos).pct)}</b>${s ? `<i class="sd sd-${s.k}" title="${s.t}"></i>` : ''}</a>`;
    }).join('')}`).join('')}</div>
    ${!instalado() && _instalarEvt ? `<button class="inst" onclick="instalarApp()">${ICO.plus} Instalar no computador</button>` : ''}`;
  if (barra) barra.innerHTML = AP !== 'cel' ? '' : `
    ${navBarra(rota)}`;
  const mostrarAviso = AP !== 'pc' && !instalado() && !emRel && Date.now() - (+localStorage.getItem('brio-aviso-inst') || 0) > 7 * 864e5;
  if (aviso) aviso.innerHTML = mostrarAviso ? `<div><b>Instale o app no seu ${AP === 'cel' ? (ehIOS ? 'iPhone' : 'celular') : (ehIOS ? 'iPad' : 'tablet')}</b><span>Ícone na tela inicial, abre direto e funciona sem internet.</span></div>
    <button class="btn sm gold" onclick="instalarApp()">Como instalar</button><button class="x" onclick="fecharAvisoInstalar()">✕</button>` : '';
}

/* ---------------- banco local (IndexedDB) ---------------- */
const DB = {
  db: null,
  abrir() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('brio-obras', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('kv');
        const f = d.createObjectStore('fotos', { keyPath: 'id' });
        f.createIndex('proj', 'projetoId'); f.createIndex('uni', 'unidadeId');
      };
      r.onsuccess = () => { DB.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  tx(store, modo, fn) {
    return new Promise((res, rej) => {
      const t = DB.db.transaction(store, modo); const s = t.objectStore(store); let out;
      const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  get: k => DB.tx('kv', 'readonly', s => s.get(k)),
  put: (k, v) => DB.tx('kv', 'readwrite', s => s.put(v, k)),
  fotoPut: f => DB.tx('fotos', 'readwrite', s => s.put(f)),
  fotoGet: id => DB.tx('fotos', 'readonly', s => s.get(id)),
  fotoDel: id => DB.tx('fotos', 'readwrite', s => s.delete(id)),
  fotosPor: (idx, v) => DB.tx('fotos', 'readonly', s => s.index(idx).getAll(v)),
  fotosTodas: () => DB.tx('fotos', 'readonly', s => s.getAll()),
};

/* ---------------- estado ---------------- */
let S = { schema: 1, unidades: [], removidos: [], alterado: 0 };
let CFG = { owner: 'danilocarvalho-Brio', repo: 'brio-obras-dados', branch: 'main', token: '', ultimaSync: 0, auto: true };
let UI = { marca: 'Todas', filtroStatus: 'todos', faseTab: 'todas', relFotos: true, relChk: true, relMax: 6, relProj: true, relPend: true, pendTipo: '' };

let _salvarT = null;
function salvar() {
  S.alterado = agora();
  clearTimeout(_salvarT);
  _salvarT = setTimeout(async () => { await DB.put('state', S); syncAgendar(4000); atualizarSelo(); }, 250);
}
const tocar = obj => { obj.upd = agora(); };

const unidade = id => S.unidades.find(u => u.id === id);
const projeto = (u, pid) => u && u.projetos.find(p => p.id === pid);
const unidadesOrdenadas = () => [...S.unidades].sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999) || a.nome.localeCompare(b.nome));

/* ---------------- cálculos ---------------- */
const avancoProj = p => p.status === 'con' ? 100 : p.status === 'and' ? (+p.pct || 0) : 0;
function resumo(projs) {
  const c = { nao: 0, and: 0, con: 0, can: 0 }; let chkOk = 0;
  projs.forEach(p => { c[p.status] = (c[p.status] || 0) + 1; if (p.status !== 'can' && chkStatus(p).ok) chkOk++; });
  const ativos = projs.filter(p => p.status !== 'can');
  const usaValor = ativos.some(p => +p.valor > 0);
  let tot = 0, ex = 0;
  ativos.forEach(p => { const w = usaValor ? +p.valor : 1; tot += w; ex += w * avancoProj(p) / 100; });
  return { c, total: projs.length, ativos: ativos.length, pct: tot ? ex / tot * 100 : 0, chkOk };
}
function chkStatus(p) {
  const it = p.checklist || []; const resp = it.filter(i => i.res).length; const nc = it.filter(i => i.res === 'nc').length;
  return { n: it.length, resp, nc, ok: it.length > 0 && resp === it.length && nc === 0 };
}
function janelaInfo() {
  const d0 = new Date(JANELA.ini + 'T00:00'), d1 = new Date(JANELA.fim + 'T00:00'), h = new Date(isoDia() + 'T00:00');
  const tot = Math.round((d1 - d0) / 864e5) + 1;
  const dia = Math.round((h - d0) / 864e5) + 1;
  return { tot, dia, antes: dia < 1, depois: dia > tot, pct: Math.max(0, Math.min(100, dia / tot * 100)) };
}

/* ---------------- checklist de verificação final ---------------- */
const CHK_BASE = [
  'Serviço executado conforme o escopo aprovado na proposta',
  'Acabamento final conferido (sem falhas, manchas ou rebarbas)',
  'Área limpa, sem entulho e sem sobras de material',
  'Mobiliário e equipamentos da unidade recolocados no lugar',
  'Fotos do "depois" registradas no app',
  'Vistoria final com o responsável da unidade',
];
const CHK_REGRAS = [
  [/pintur|textura|grafiat|artístic/i, ['Cobertura uniforme, sem manchas, falhas ou marcas de rolo', 'Recortes limpos em rodapés, esquadrias, tomadas e interruptores', 'Respingos removidos de pisos, vidros, louças e ferragens']],
  [/elétric|eletric|quadro (elétrico|de distrib)|\bqd|qgbt|ilumina|lumin|tomada|subesta|disjunt|\bdps\b/i, ['Testes de funcionamento de todos os circuitos realizados', 'Circuitos identificados no quadro (etiquetas / diagrama)', 'Conexões e disjuntores reapertados, sem aquecimento', 'Tampas, espelhos e luminárias fixados']],
  [/ar[- ]condicionado|btu|condensadora|climatiz|split|exaust/i, ['Equipamento ligado e testado (refrigeração / exaustão)', 'Dreno testado, sem vazamento ou gotejamento', 'Suportes e fixação da condensadora verificados', 'Ponto elétrico dedicado com disjuntor identificado', 'Controle remoto entregue e identificado']],
  [/cobertura|telhad|telha|calha|policarbonato|impermeab|infiltra|rufo|condutor|toldo|estanqueidade/i, ['Teste de estanqueidade com água realizado', 'Calhas, ralos e condutores desobstruídos', 'Fixações, vedações e rufos verificados']],
  [/piso|epóxi|epoxi|cerâmic|porcelanato|rodapé|contrapiso|cimentad/i, ['Nivelamento e caimento conferidos', 'Sem peças ocas, trincadas ou desalinhadas', 'Rejunte / acabamento uniforme e limpo']],
  [/serralher|metálic|metalic|gradil|gradis|guarda-corpo|corrimão|alambrado|portão|(^|\s)estrutura|cantoneira|degrau|anticorros|ferragem|chapas de aço|tela |inox|estantes de aço|suportes/i, ['Soldas, chumbadores e fixações verificados', 'Tratamento anticorrosivo e pintura de acabamento', 'Sem arestas cortantes ou pontas expostas']],
  [/drywall|alvenaria|parede|forro|demoli|reboco|gesso|muro|divisão|construção nova/i, ['Prumo, alinhamento e esquadro conferidos', 'Juntas tratadas, massa lixada e pronta para pintura', 'Arremates com piso, teto e esquadrias']],
  [/banheiro|hidráulic|hidraulic|louça|metais|ralo|drenagem|esgoto|ventokit|wc|trocador|bebedouro/i, ['Teste hidráulico sem vazamentos', 'Escoamento de ralos e caixas verificado', 'Louças e metais fixados, vedados e funcionando']],
  [/porta|fechadura|esquadria|janela|vidro|catraca/i, ['Abertura e fechamento suaves, sem atrito', 'Fechaduras testadas e chaves entregues e identificadas']],
  [/marcenar|fórmica|formica|mobiliário|carteira|banco|bancada|armário|marmorar|prateleira|mura(l|is)\b/i, ['Fixação e estabilidade verificadas', 'Bordas e acabamentos sem farpas ou lascas']],
  [/letreiro|comunicação visual|película|pelicula|adesiv|logo\b/i, ['Alinhamento, nível e fixação conferidos', 'Conforme arte / especificação aprovada']],
  [/parquinho|playground|brinquedão/i, ['Fixação e estabilidade (segurança infantil)', 'Sem pontas, parafusos expostos ou arestas', 'Piso de amortecimento conforme especificado']],
  [/(^|\s)som(\s|$)|áudio|audio|caixa acústica|catraca/i, ['Sistema testado em funcionamento com a unidade']],
  [/revitalização da quadra|piso da quadra|epóxi do piso da quadra|cestas|traves/i, ['Demarcações e equipamentos esportivos conferidos']],
];
function modeloChecklist(p) {
  const itens = [...CHK_BASE];
  // regras pela descrição do projeto; só usa o nome da etapa se a descrição não indicar o tipo de serviço
  let regras = CHK_REGRAS.filter(([re]) => re.test(p.desc || ''));
  if (!regras.length) regras = CHK_REGRAS.filter(([re]) => re.test(p.etapa || ''));
  regras.forEach(([, lst]) => lst.forEach(t => { if (!itens.includes(t)) itens.splice(itens.length - 2, 0, t); }));
  return itens.map(t => ({ id: novoId(), txt: t, res: '', nota: '' }));
}
/* ---------------- vistoria final da UNIDADE (acabamento e problemas resolvidos) ---------------- */
const VIST_GRUPOS = {
  acab: 'Acabamento geral da unidade',
  prob: 'Problemas resolvidos (vazamentos, infiltrações, reparos)',
  proj: 'Entrega de cada projeto',
  extra: 'Itens adicionais',
};
const VIST_ACAB = [
  'Pintura sem manchas, falhas ou marcas de rolo; retoques feitos nas áreas trabalhadas',
  'Pisos, rodapés e soleiras limpos, sem danos ou peças soltas',
  'Paredes e tetos sem trincas, manchas de umidade ou marcas de obra',
  'Forros e luminárias sem peças soltas ou manchadas',
  'Portas, janelas e fechaduras funcionando; chaves entregues e identificadas',
  'Vidros, esquadrias, louças e metais limpos',
  'Iluminação e tomadas das áreas trabalhadas funcionando',
  'Ar-condicionado das áreas trabalhadas ligado e testado',
  'Sem goteira, infiltração ou vazamento aparente após teste com água / chuva',
  'Ralos, calhas e drenos desobstruídos',
  'Mobiliário e equipamentos recolocados nos lugares',
  'Comunicação visual, quadros e sinalização recolocados',
  'Entulho, sobras de material e caçambas retirados',
  'Limpeza fina concluída — ambientes prontos para uso da escola',
  'Fotos do "depois" registradas em todos os projetos',
];
const RE_PROBLEMA = /vazament|infiltra|goteira|esgoto|ferrugem|corros|drenagem|escoamento|umidade|trinca|fissura|reparo|corretiva|furo|estanqueidade|rachad|entupi|ralos/i;
function modeloVistoria(u) {
  const it = VIST_ACAB.map(t => ({ id: novoId(), grupo: 'acab', txt: t, res: '', nota: '' }));
  u.projetos.filter(p => p.status !== 'can').forEach(p => {
    if (RE_PROBLEMA.test(p.desc)) it.push({ id: novoId(), grupo: 'prob', pid: p.id, txt: `${p.item} · ${p.desc} — problema resolvido e testado, sem recorrência`, res: '', nota: '' });
  });
  if (ehCrono(u)) [...new Set(u.projetos.filter(p => p.status !== 'can' && +p.valor > 0).map(p => p.etapa))].forEach(et => it.push({ id: novoId(), grupo: 'proj', txt: `${et} — serviços entregues com acabamento conferido`, res: '', nota: '' }));
  else u.projetos.filter(p => p.status !== 'can').forEach(p => it.push({ id: novoId(), grupo: 'proj', pid: p.id, txt: `${p.item} · ${p.desc} — entregue com acabamento conferido`, res: '', nota: '' }));
  return it;
}
function garantirVistoria(u) { if (!u.vistoria || !Array.isArray(u.vistoria.itens)) u.vistoria = { itens: modeloVistoria(u), por: '', acompUnidade: '', data: '' }; }
function vistStatus(u) {
  const it = (u.vistoria && u.vistoria.itens) || []; const resp = it.filter(i => i.res).length; const nc = it.filter(i => i.res === 'nc').length;
  return { n: it.length, resp, nc, ok: it.length > 0 && resp === it.length && nc === 0 };
}
function garantirChecklist(p) { if (!Array.isArray(p.checklist)) { p.checklist = modeloChecklist(p); } }

/* ---------------- fotos ---------------- */
let _urls = [];
function urlDe(blob) { const u = URL.createObjectURL(blob); _urls.push(u); return u; }
function liberarUrls() { _urls.forEach(u => URL.revokeObjectURL(u)); _urls = []; }

function carregarImg(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file); const im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); res(im); };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Imagem inválida')); };
    im.src = u;
  });
}
function canvasBlob(cv, q) { return new Promise(r => cv.toBlob(r, 'image/jpeg', q)); }
async function processarFoto(file, carimbo) {
  const im = await carregarImg(file);
  const max = 1600; let w = im.naturalWidth, h = im.naturalHeight;
  const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0, w, h);
  if (carimbo) {
    const fs = Math.max(14, Math.round(w * 0.019)); g.font = `bold ${fs}px Arial`;
    const tw = g.measureText(carimbo).width; const pad = fs * 0.55;
    g.fillStyle = 'rgba(17,17,67,.78)'; g.fillRect(w - tw - pad * 3, h - fs - pad * 2.4, tw + pad * 3, fs + pad * 2.4);
    g.fillStyle = '#CC9A39'; g.fillRect(w - tw - pad * 3, h - fs - pad * 2.4, Math.max(3, fs * 0.22), fs + pad * 2.4);
    g.fillStyle = '#fff'; g.textBaseline = 'bottom'; g.fillText(carimbo, w - tw - pad * 1.3, h - pad * 1.1);
  }
  const blob = await canvasBlob(cv, 0.74);
  const tk = 360 / Math.max(w, h); const tc = document.createElement('canvas');
  tc.width = Math.round(w * tk); tc.height = Math.round(h * tk); tc.getContext('2d').drawImage(cv, 0, 0, tc.width, tc.height);
  const thumb = await canvasBlob(tc, 0.7);
  return { blob, thumb, w, h };
}
function caminhoFoto(u, p, f) {
  const d = new Date(f.data);
  const carimbo = `${d.getFullYear()}${z2(d.getMonth() + 1)}${z2(d.getDate())}-${z2(d.getHours())}${z2(d.getMinutes())}`;
  return `fotos/${nomeArq(`${z2(u.ordem ?? 0)} ${u.nome}`)}/${nomeArq(`${p.item} ${p.desc}`)}/${f.fase}-${carimbo}-${f.id}.jpg`;
}
let _fotoAlvo = null;
function pedirFotos(uid, pid, fase) {
  _fotoAlvo = { uid, pid, fase }; const inp = $('#file-foto'); inp.value = ''; inp.click();
}
async function receberFotos(files) {
  if (!_fotoAlvo || !files.length) return;
  const { uid, pid } = _fotoAlvo; let { fase } = _fotoAlvo;
  const u = unidade(uid), p = projeto(u, pid); if (!p) return;
  if (!fase) fase = p.status === 'con' ? 'depois' : p.status === 'and' ? 'durante' : 'antes';
  toast(`Processando ${files.length} foto(s)…`, 8000);
  let n = 0;
  for (const file of files) {
    try {
      const data = new Date(file.lastModified && Math.abs(agora() - file.lastModified) < 864e5 * 400 ? file.lastModified : agora()).toISOString();
      const carimbo = `${fmtDH(data)}  ·  ${u.sigla || u.nome}  ·  ${p.item}`;
      const { blob, thumb, w, h } = await processarFoto(file, carimbo);
      const f = { id: novoId(), unidadeId: uid, projetoId: pid, fase, legenda: '', data, noRel: true, blob, thumb, w, h, synced: false, del: false, upd: agora() };
      f.path = caminhoFoto(u, p, f);
      await DB.fotoPut(f); n++;
    } catch (e) { console.error(e); }
  }
  if (n) { registrar(p, 'foto-' + fase, `Fotos adicionadas (${FASES[fase]})`); tocar(p); }
  S.alterado = agora(); await DB.put('state', S);
  toast(`${n} foto(s) salva(s) em ${p.item} · ${FASES[fase]}`);
  syncAgendar(3000); render();
}

/* ---------------- roteamento ---------------- */
window.addEventListener('hashchange', () => render());
function ir(h) { location.hash = h; }

async function render() {
  liberarUrls(); document.title = 'Brio Obras';
  const h = (location.hash || '#/').slice(1); const parts = h.split('/').filter(Boolean).map(decodeURIComponent);
  const app = $('#app');
  try {
    if (!parts.length) await (ehAdmin() ? telaInicio : telaPainel)(app);
    else if (parts[0] === 'fda') await telaPainel(app);
    else if (parts[0] === 'fin' && ehAdmin()) await telaFinanceiro(app);
    else if (parts[0] === 'equipe' && ehAdmin()) await telaEquipe(app);
    else if (parts[0] === 'reemb') await (ehAdmin() ? telaFinanceiro : telaReembolsos)(app);
    else if (parts[0] === 'rel' && parts[1] === 'reemb') await relReembolsos(app);
    else if (parts[0] === 'u' && parts[1]) await (ehCrono(unidade(parts[1])) ? telaCrono : telaUnidade)(app, parts[1]);
    else if (parts[0] === 'p' && parts[2]) await telaProjeto(app, parts[1], parts[2]);
    else if (parts[0] === 'fotos' && parts[1]) await telaFotosUnidade(app, parts[1]);
    else if (parts[0] === 'vist' && parts[1]) await telaVistoria(app, parts[1]);
    else if (parts[0] === 'rel' && parts[1] === 'geral') await relGeral(app);
    else if (parts[0] === 'rel' && parts[1] === 'u' && parts[2]) await (ehCrono(unidade(parts[2])) ? relCrono : relUnidade)(app, parts[2]);
    else if (parts[0] === 'config') await telaConfig(app);
    else await (ehAdmin() ? telaInicio : telaPainel)(app);
  } catch (e) { console.error(e); app.innerHTML = `<div class="wrap"><div class="card">Erro: ${esc(e.message)}</div></div>`; }
  try { desenharMoldura(); } catch (e) { console.error(e); }
  atualizarSelo();
}

function topo({ titulo, sub = '', voltar = null, acoes = '' }) {
  return `<header class="top">
    ${voltar ? `<button class="back" onclick="ir('${voltar}')">‹</button>` : `<img class="logo" src="logo-branco.png" alt="Brio">`}
    <div class="tit"><b>${esc(titulo)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>
    ${acoes}
    <button class="sync" id="selo-sync" onclick="syncAgora(true)"><i></i><span>…</span></button>
  </header>`;
}

/* ================= TELA: PAINEL ================= */
async function telaPainel(app) {
  const fotos = (await DB.fotosTodas()).filter(f => !f.del);
  const nf = {}; fotos.forEach(f => { nf[f.unidadeId] = (nf[f.unidadeId] || 0) + 1; });
  const marcas = ['Todas', ...new Set(unidadesOrdenadas().map(u => u.marca))];
  const lista = unidadesOrdenadas().filter(u => UI.marca === 'Todas' || u.marca === UI.marca);
  const todos = lista.flatMap(u => u.projetos); const r = resumo(todos);
  const npend = todos.reduce((a, p) => a + pendAbertas(p).length, 0);
  const j = janelaInfo();
  const jTxt = j.antes ? `Início das obras em ${1 - j.dia} dia(s) — ${fmtD(JANELA.ini)}` : j.depois ? `Janela encerrada em ${fmtD(JANELA.fim)}` : `Dia ${j.dia} de ${j.tot} da janela de obras`;

  app.innerHTML = topo({ titulo: ehAdmin() ? 'Obras de Fim de Ano 26/27' : 'Minhas obras', sub: ehAdmin() ? 'Acompanhamento de projetos por unidade' : `${eu().nome} · Obras de Fim de Ano 26/27`, voltar: ehAdmin() ? '/' : null,
    acoes: `<button class="ico" onclick="ir('/rel/geral')">${ICO.doc} Relatório geral</button><button class="ico" onclick="ir('/config')">${ICO.gear}</button>` }) + `
  <div class="wrap">
    ${!S.unidades.length ? `<div class="card vazio"><b>Nenhuma unidade carregada ainda.</b><br><br>Configure a sincronização para receber as unidades, ou importe um arquivo de dados.<br><br><button class="btn" onclick="ir('/config')">${ICO.gear} Abrir configurações</button></div>` : ''}
    ${!ehAdmin() && S.unidades.length ? rbResumoCard() : ''}
    <div class="janela"><b>${esc(jTxt)}</b><div class="bar"><span style="width:${j.pct}%"></span></div><span class="muted">${fmtD(JANELA.ini)} a ${fmtD(JANELA.fim)}</span></div>
    <div class="kpis">
      <div class="kpi dest"><small>Avanço físico</small><b>${pctTxt(r.pct)}</b></div>
      <div class="kpi" onclick="document.getElementById('sec-pend').scrollIntoView({behavior:'smooth'})"><small>Pendências abertas</small><b style="${npend ? 'color:var(--can)' : ''}">${npend}</b></div>
      <div class="kpi"><small>Projetos</small><b>${r.ativos}</b></div>
      <div class="kpi"><small><span class="dot con"></span> Concluídos</small><b>${r.c.con}</b></div>
      <div class="kpi"><small><span class="dot and"></span> Em andamento</small><b>${r.c.and}</b></div>
      <div class="kpi"><small><span class="dot nao"></span> Não iniciados</small><b>${r.c.nao}</b></div>
      <div class="kpi"><small><span class="dot can"></span> Cancelados</small><b>${r.c.can}</b></div>
      <div class="kpi"><small>Verificação final OK</small><b>${r.chkOk}/${r.ativos}</b></div>
    </div>
    <h2 class="sec">Unidades</h2>
    <div class="chips">${marcas.map(m => `<button class="chip ${UI.marca === m ? 'on' : ''}" onclick="UI.marca='${esc(m)}';render()">${esc(m)}</button>`).join('')}
      ${ehAdmin() ? `<span style="flex:1"></span><button class="chip" onclick="modalUnidade()">${ICO.plus} Nova unidade</button>` : ''}</div>
    <div class="grid">${lista.map(u => cardUnidade(u, nf[u.id] || 0)).join('')}</div>
    <h2 class="sec" id="sec-pend">Pendências em aberto (${npend})</h2>
    ${pendPainelHtml(lista)}
    <h2 class="sec">Últimas atualizações</h2>
    ${feedHtml(lista)}
    <p class="muted" style="margin-top:18px">Avanço ponderado pelo peso de cada projeto na proposta da unidade; cancelados não entram no cálculo.</p>
  </div>`;
}
function listaPendencias(unidades) {
  return unidades.flatMap(u => u.projetos.flatMap(p => pendAbertas(p).map(x => ({ ...x, u, p }))))
    .sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999') || a.criada - b.criada);
}
function pendPainelHtml(unidades) {
  const ls = listaPendencias(unidades);
  if (!ls.length) return '<div class="card muted">Nenhuma pendência aberta. Elas são registradas dentro de cada projeto, no quadro "Pendências — o que falta".</div>';
  const porTipo = {}; ls.forEach(x => { porTipo[x.tipo] = (porTipo[x.tipo] || 0) + 1; });
  const ft = UI.pendTipo && porTipo[UI.pendTipo] ? UI.pendTipo : '';
  const vis = ls.filter(x => !ft || x.tipo === ft);
  return `<div class="chips"><button class="chip ${!ft ? 'on' : ''}" onclick="UI.pendTipo='';render()">Todas (${ls.length})</button>${Object.entries(porTipo).map(([k, n]) => `<button class="chip ${ft === k ? 'on' : ''}" onclick="UI.pendTipo='${k}';render()">${esc(PEND_TIPOS[k])} (${n})</button>`).join('')}</div>
  <div class="card hist">${vis.map(x => { const atras = x.prazo && x.prazo < isoDia(); return `<div><b style="${atras ? 'color:var(--can)' : ''}">${x.prazo ? 'Prazo ' + fmtD(x.prazo) + (atras ? '<br>atrasada' : '') : 'Sem prazo'}</b><span><a href="#/p/${encodeURIComponent(x.u.id)}/${encodeURIComponent(x.p.id)}"><b>${esc(x.u.nome)}</b> · ${esc(x.p.item)} ${esc(x.p.desc)}</a><br><span class="ptag ptag-${x.tipo}">${esc(PEND_TIPOS[x.tipo])}</span> ${esc(x.txt)}${x.resp ? ` <span class="muted">— ${esc(x.resp)}</span>` : ''}</span></div>`; }).join('')}</div>`;
}
function feedHtml(unidades, max = 15) {
  const ev = unidades.flatMap(u => u.projetos.flatMap(p => (p.hist || []).map(h => ({ ...h, u, p })))).sort((a, b) => b.ts - a.ts).slice(0, max);
  if (!ev.length) return '<div class="card muted">Nenhuma atualização ainda. Quando você mudar um status, lançar avanço, foto ou checklist, aparece aqui.</div>';
  return `<div class="card hist">${ev.map(e => `<div><b>${fmtTs(e.ts)}</b><span><a href="#/p/${encodeURIComponent(e.u.id)}/${encodeURIComponent(e.p.id)}"><b>${esc(e.u.nome)}</b> · ${esc(e.p.item)} ${esc(e.p.desc)}</a><br>${esc(e.txt)}</span></div>`).join('')}</div>`;
}
function stackBar(c, tot) {
  if (!tot) return '<div class="stk"></div>';
  return `<div class="stk">${['con', 'and', 'nao', 'can'].map(k => c[k] ? `<span style="width:${c[k] / tot * 100}%;background:var(--${k})"></span>` : '').join('')}</div>`;
}
function cardUnidade(u, nfotos) {
  const r = resumo(u.projetos);
  return `<a class="ucard" href="#/u/${encodeURIComponent(u.id)}">
    <div class="hd"><div><span class="tag">${esc(u.marca)}</span><h3 style="margin-top:6px">${esc(u.nome)}</h3></div><div class="pct">${pctTxt(r.pct)}</div></div>
    <div class="meta">${esc(u.proposta || '')}${u.acomp ? ` · Acomp.: ${esc(u.acomp)}` : ''}${u.encarregado ? ` · Enc.: ${esc(u.encarregado)}` : ''}</div>
    <div class="bar"><span style="width:${r.pct}%"></span></div>
    <div style="margin-top:8px">${stackBar(r.c, r.total)}</div>
    ${ehCrono(u) ? (() => { const k = cronoK(u.projetos); const s = situacao(k.desvio); return `<div class="foot"><span>Cronograma: previsto hoje <b>${pctTxt(k.prev)}</b></span><span class="sit sit-${s.k}">${s.t} (${ppTxt(k.desvio)})</span></div>
    <div class="foot" style="margin-top:4px"><span>${r.c.con}/${r.ativos} atividades concluídas · ${r.c.and} em andamento</span><span>${nfotos} fotos</span></div>`; })()
    : `${false /* cronograma só nas obras em modo cronograma (Eleva) */ ? (() => { const k = cronoK(u.projetos); const s = situacao(k.desvio); return `<div class="foot"><span>Previsto hoje <b>${pctTxt(k.prev)}</b></span><span class="sit sit-${s.k}">${s.t} (${ppTxt(k.desvio)})</span></div>`; })() : ''}
    <div class="foot" style="margin-top:4px"><span>${r.c.con}/${r.ativos} concluídos · ${r.c.and} em andamento</span><span>✓ ${r.chkOk} verificados · ${nfotos} fotos</span></div>`}
    <div class="foot" style="margin-top:4px"><span>Vistoria da unidade: <b>${(() => { const v = vistStatus(u); return v.ok ? '✓ aprovada' : `${v.resp}/${v.n}`; })()}</b></span></div>
    <div class="foot" style="margin-top:4px"><span>Última atualização: <b>${fmtTs(ultimaAtualizacao(u.projetos))}</b></span>${(() => { const n = u.projetos.reduce((a, p) => a + pendAbertas(p).length, 0); return n ? `<span class="nc-badge">${n} pendência(s)</span>` : ''; })()}</div>
  </a>`;
}

/* ================= TELA: UNIDADE ================= */
function anel(pct) {
  const R = 50, C = 2 * Math.PI * R;
  return `<svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${R}" fill="none" stroke="#ebe8e1" stroke-width="12"/>
  <circle cx="60" cy="60" r="${R}" fill="none" stroke="#B1822A" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * pct / 100} ${C}" transform="rotate(-90 60 60)"/>
  <text x="60" y="66" text-anchor="middle" font-size="24" font-weight="bold" fill="#111143" font-family="Arial">${Math.round(pct)}%</text></svg>`;
}
async function telaUnidade(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const fotos = (await DB.fotosPor('uni', uid)).filter(f => !f.del);
  const nf = {}; fotos.forEach(f => { nf[f.projetoId] = (nf[f.projetoId] || 0) + 1; });
  const r = resumo(u.projetos); const vs = vistStatus(u);
  const hoje = isoDia(), temCrono = false /* cronograma só nas obras em modo cronograma (Eleva) */ && u.inicio && u.termino, kc = cronoK(u.projetos, hoje), sitU = situacao(kc.desvio);
  const filtro = UI.filtroStatus;
  const projs = u.projetos.filter(p => filtro === 'todos' || (filtro === 'pend' ? pendAbertas(p).length : p.status === filtro));
  let html = '', etapa = null;
  projs.forEach(p => {
    if (p.etapa !== etapa) { etapa = p.etapa; html += `<div class="etapa">${esc(etapa || 'Sem etapa')}</div>`; }
    const ck = chkStatus(p);
    html += `<div class="prow ${p.status}">
      <div class="it" onclick="ir('/p/${encodeURIComponent(uid)}/${encodeURIComponent(p.id)}')">${esc(p.item)}</div>
      <div onclick="ir('/p/${encodeURIComponent(uid)}/${encodeURIComponent(p.id)}')">
        <div class="ds">${esc(p.desc)}</div>
        <div class="sub"><div class="bar"><span style="width:${avancoProj(p)}%"></span></div><span>${pctTxt(avancoProj(p))}${p.pIni && temCrono ? ` · prev. ${pctTxt(previstoAtiv(p, hoje))}` : ''}</span>${p.pIni ? `<span>${fmtD(p.pIni).slice(0, 5)} a ${fmtD(p.pFim).slice(0, 5)}</span>` : ''}${emAtraso(p, hoje) ? '<span class="nc-badge">atrasado</span>' : ''}${(p.posts || []).length ? `<span>${p.posts.length} observação(ões)</span>` : ''}
          <span>${ck.n ? (ck.ok ? '<span class="ok-badge">✓ verificado</span>' : ck.nc ? `<span class="nc-badge">${ck.nc} não conforme</span>` : `checklist ${ck.resp}/${ck.n}`) : 'checklist —'}</span>
          <span>${nf[p.id] || 0} foto(s)</span>${pendAbertas(p).length ? `<span class="nc-badge">${pendAbertas(p).length} pendência(s): ${[...new Set(pendAbertas(p).map(x => PEND_TIPOS[x.tipo]))].map(esc).join(', ')}</span>` : ''}<span>${p.upd > 1e6 ? `atualizado ${fmtTs(p.upd)}` : 'sem atualização'}</span></div>
      </div>
      <div class="rt">
        <select class="st ${p.status}" onchange="mudarStatus('${esc(uid)}','${esc(p.id)}',this.value)">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
        <button class="cam" onclick="pedirFotos('${esc(uid)}','${esc(p.id)}')" title="Adicionar foto">${ICO.cam}</button>
      </div></div>`;
  });
  app.innerHTML = topo({ titulo: u.nome, sub: `${u.marca} · ${u.proposta || ''}`, voltar: HOME_OBRAS(),
    acoes: `<button class="ico" onclick="ir('/rel/u/${encodeURIComponent(uid)}')">${ICO.doc} Relatório</button>` }) + `
  <div class="wrap">
    <div class="hero">${anel(r.pct)}
      <div>
        <div class="dados">
          <div><small>Contratante</small>${esc(u.contratante || '—')}</div>
          <div><small>Proposta</small>${esc(u.proposta || '—')}</div>
          <div><small>Período</small>${fmtD(u.inicio)} a ${fmtD(u.termino)}</div>
          <div><small>Acompanhamento</small>${esc(u.acomp || '—')}</div>
          <div><small>Encarregado / equipe</small>${esc(u.encarregado || '—')}</div>
          <div><small>Projetos</small>${r.c.con} concluídos de ${r.ativos}${r.c.can ? ` · ${r.c.can} cancelado(s)` : ''}</div>
        </div>
        <div style="margin-top:12px">${stackBar(r.c, r.total)}</div>
        <div class="legend" style="margin-top:8px">${['con', 'and', 'nao', 'can'].map(k => `<span><i class="dot ${k}"></i>${STATUS[k].label}: ${r.c[k]}</span>`).join('')}</div>
        <div class="acts">
          <button class="btn" onclick="ir('/fotos/${encodeURIComponent(uid)}')">${ICO.img} Fotos (${fotos.length})</button>
          <button class="btn gold" onclick="ir('/rel/u/${encodeURIComponent(uid)}')">${ICO.doc} Relatório da unidade</button>
          <button class="btn lt" onclick="modalUnidade('${esc(uid)}')">${ICO.edit} Editar dados</button>
          <button class="btn lt" onclick="modalProjeto('${esc(uid)}')">${ICO.plus} Projeto</button>
        </div>
      </div>
    </div>
    ${temCrono ? `<div class="ckpis" style="margin-top:14px">
      <div><small>Realizado</small><b>${pctTxt(kc.real)}</b><span>avanço físico</span></div>
      <div><small>Previsto para hoje</small><b>${pctTxt(kc.prev)}</b><span>pelo cronograma físico</span></div>
      <div class="sit-${sitU.k}"><small>Desvio</small><b>${ppTxt(kc.desvio)}</b><span>${sitU.t}</span></div>
      <div><small>Projetos atrasados</small><b>${u.projetos.filter(p => emAtraso(p, hoje)).length}</b><span>mais de 10 p.p. abaixo do previsto</span></div>
    </div>
    <div class="card"><h2 class="sec" style="margin-top:0">Curva S — previsto x realizado</h2>${curvaS(u, hoje)}</div>` : ''}
    <h2 class="sec">Checklists</h2>
    <div class="chkbox">
      <a class="card" href="#/vist/${encodeURIComponent(uid)}">
        <b>Vistoria final da unidade</b>
        <div class="muted">Acabamento geral, problemas resolvidos (vazamentos, infiltrações…) e entrega de cada projeto</div>
        <div class="bar" style="margin:10px 0 6px"><span style="width:${vs.n ? vs.resp / vs.n * 100 : 0}%"></span></div>
        <span class="${vs.ok ? 'ok-badge' : vs.nc ? 'nc-badge' : 'muted'}">${vs.ok ? '✓ Aprovada' : vs.nc ? `${vs.nc} não conforme(s)` : `${vs.resp}/${vs.n} itens verificados`}</span> <b style="float:right;color:var(--gold)">Abrir ›</b>
      </a>
      <div class="card">
        <b>Verificação final por projeto</b>
        <div class="muted">Cada projeto tem o seu checklist próprio (abra o projeto e role até "Checklist de verificação final")</div>
        <div class="bar" style="margin:10px 0 6px"><span style="width:${r.ativos ? r.chkOk / r.ativos * 100 : 0}%"></span></div>
        <span class="muted">${r.chkOk}/${r.ativos} projetos com verificação aprovada</span>
      </div>
    </div>
    <h2 class="sec">Projetos</h2>
    <div class="chips">${[['todos', 'Todos'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label]), ['pend', `Com pendência (${u.projetos.filter(p => pendAbertas(p).length).length})`]].map(([k, l]) => `<button class="chip ${filtro === k ? 'on' : ''}" onclick="UI.filtroStatus='${k}';render()">${l}</button>`).join('')}</div>
    ${html || '<div class="vazio">Nenhum projeto neste filtro.</div>'}
  </div>`;
}
/* histórico de atualizações do projeto (entradas do mesmo tipo em até 15 min são agrupadas) */
function registrar(p, tipo, txt) {
  if (!Array.isArray(p.hist)) p.hist = [];
  const ult = p.hist[p.hist.length - 1], ts = agora();
  if (ult && ult.tipo === tipo && tipo !== 'status' && ts - ult.ts < 15 * 60e3) { ult.ts = ts; ult.txt = txt; }
  else p.hist.push({ ts, tipo, txt });
  if (p.hist.length > 80) p.hist.splice(0, p.hist.length - 80);
}
const fmtTs = ts => ts > 1e6 ? fmtDH(new Date(ts).toISOString()) : '—';
const ultimaAtualizacao = projs => Math.max(0, ...projs.map(p => p.upd || 0));
function aplicarStatus(p, st) {
  const mudou = p.status !== st;
  p.status = st;
  if (st === 'con') { p.pct = 100; if (!p.dtConclusao) p.dtConclusao = isoDia(); if (!p.dtInicio) p.dtInicio = isoDia(); }
  if (st === 'and') { if (!p.dtInicio) p.dtInicio = isoDia(); if (p.pct >= 100) p.pct = 90; p.dtConclusao = ''; }
  if (st === 'nao') { p.pct = 0; p.dtConclusao = ''; }
  if (st === 'can') { p.dtConclusao = ''; }
  marcaPh(p);
  if (mudou) registrar(p, 'status',`Status alterado para "${STATUS[st].label}"${st === 'and' && p.pct ? ` (${p.pct}%)` : ''}`);
  tocar(p);
}
function mudarStatus(uid, pid, st) {
  const p = projeto(unidade(uid), pid); if (!p) return;
  aplicarStatus(p, st); salvar(); render();
  if (st === 'con') { garantirChecklist(p); const ck = chkStatus(p); if (!ck.ok) toast('Concluído! Lembre de fazer a verificação final (checklist).', 3200); }
}

/* ================= TELA: PROJETO ================= */
async function telaProjeto(app, uid, pid) {
  const u = unidade(uid), p = projeto(u, pid); if (!p) return ir('/');
  if (!Array.isArray(p.checklist)) { garantirChecklist(p); tocar(p); salvar(); }
  const fotos = (await DB.fotosPor('proj', pid)).filter(f => !f.del).sort((a, b) => a.data.localeCompare(b.data));
  const tab = UI.faseTab; const vis = fotos.filter(f => tab === 'todas' || f.fase === tab);
  const ck = chkStatus(p);
  const idx = u.projetos.indexOf(p); const ant = u.projetos[idx - 1], prox = u.projetos[idx + 1];
  const link = q => q ? `#/p/${encodeURIComponent(uid)}/${encodeURIComponent(q.id)}` : '';
  app.innerHTML = topo({ titulo: `${p.item} · ${p.desc}`, sub: `${u.nome} · ${p.etapa || ''}`, voltar: `/u/${encodeURIComponent(uid)}` }) + `
  <div class="wrap pj"><div class="pjc">
    <div class="card">
      <div class="seg">${Object.entries(STATUS).map(([k, v]) => `<button class="${k} ${p.status === k ? 'on' : ''}" onclick="mudarStatusP('${k}')">${v.label}</button>`).join('')}</div>
      <label class="f">${ehCrono(u) ? 'Avanço da atividade' : 'Percentual de conclusão do projeto'}</label>
      <div class="pctrow"><input type="range" min="0" max="100" step="5" value="${avancoProj(p)}" ${p.status === 'can' ? 'disabled' : ''} oninput="this.parentNode.querySelector('.pcti').value=this.value" onchange="setPct(this.value)">
        <span class="pctbox"><input class="i pcti" type="number" inputmode="numeric" min="0" max="100" value="${avancoProj(p)}" ${p.status === 'can' ? 'disabled' : ''} onchange="setPct(this.value)"><b>%</b></span></div>
      ${p.status === 'can' ? '<div class="muted">Cancelado: não entra no avanço da unidade.</div>' : `<div class="qbtn">${[0, 10, 25, 50, 75, 90, 100].map(v => `<button onclick="setPct(${v})">${v}%</button>`).join('')}</div>
      <div class="muted">Informe o percentual de conclusão do projeto: 0% = não iniciado, 100% = concluído. O avanço da unidade é calculado a partir dele.</div>`}
      <div class="row2">
        <div><label class="f">Início</label><input class="i" type="date" value="${p.dtInicio || ''}" onchange="setCampo('dtInicio',this.value)"></div>
        <div><label class="f">Conclusão</label><input class="i" type="date" value="${p.dtConclusao || ''}" onchange="setCampo('dtConclusao',this.value)"></div>
      </div>
      ${ehCrono(u) ? `<div class="row2">
        <div><label class="f">Início previsto (cronograma)</label><input class="i" type="date" value="${p.pIni || ''}" onchange="setCampo('pIni',this.value)"></div>
        <div><label class="f">Término previsto (cronograma)</label><input class="i" type="date" value="${p.pFim || ''}" onchange="setCampo('pFim',this.value)"></div>
      </div>
      <div class="crinfo">${(() => { const pv = previstoAtiv(p, isoDia()), d = avancoProj(p) - pv; return `Peso no avanço ${ehCrono(u) ? 'da obra' : 'da unidade'}: <b>${(+p.valor || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%</b> · Previsto para hoje: <b>${pctTxt(pv)}</b> · ${situacaoTxt(d, p)}`; })()}${p.ref ? `<br><span class="muted">Itens da planilha de concorrência: ${esc(p.ref)}</span>` : ''}</div>` : ''}
    </div>

    <div class="card">
      <h2 class="sec" style="margin-top:0">Observações (${(p.posts || []).length})</h2>
      <div class="obsnova">
        <textarea class="i" id="post-txt" placeholder="Escreva uma observação sobre o projeto. Ex.: estrutura montada, falta pintura de acabamento; equipe do Silvino na frente desde hoje…"></textarea>
        <div class="obsbar"><span class="muted">Fica registrada com data e hora e vai para o relatório.</span>
          <button class="btn gold" onclick="publicar()">Publicar</button></div>
      </div>
      <div class="posts">${[...(p.posts || [])].sort((a, b) => b.ts - a.ts).map(x => `<div class="post"><div class="ph"><b>${fmtTs(x.ts)}</b>${x.ed ? '<span class="muted">editada</span>' : ''}<span style="flex:1"></span>
        <button class="x" onclick="editPost('${x.id}')" title="editar">✎</button><button class="x" onclick="delPost('${x.id}')" title="excluir">✕</button></div><div class="pt">${esc(x.txt).replace(/\n/g, '<br>')}</div></div>`).join('') || '<p class="muted">Nenhuma observação publicada ainda.</p>'}</div>
    </div>

    <div class="card">
      <div class="chkhead"><h2 class="sec" style="margin:0;flex:1">Pendências — o que falta (${pendAbertas(p).length} aberta(s))</h2></div>
      <div class="chkhead" style="margin-top:8px"><b style="color:var(--navy)">Registrar o que falta${(p.pend || []).length > pendAbertas(p).length ? ` · ${(p.pend || []).length - pendAbertas(p).length} resolvida(s)` : ''}</b>
        <button class="btn sm gold" onclick="modalPend()">${ICO.plus} Pendência</button></div>
      <div class="chips" style="margin:10px 0 6px">${Object.entries(PEND_TIPOS).map(([k, l]) => `<button class="chip ptag-${k}" onclick="modalPend(null,'${k}')">+ ${l}</button>`).join('')}</div>
      <div>${[...pendAbertas(p), ...(p.pend || []).filter(x => x.ok)].map(pendHtml).join('') || '<p class="muted">Nenhuma pendência. Use os botões acima para registrar o que falta (validação, reunião, definição, material…).</p>'}</div>
    </div>
    </div><div class="pjc">

    <div class="card">
      <div class="chkhead"><h2 class="sec" style="margin:0;flex:1">Fotos (${fotos.length})</h2>
        <button class="btn sm gold" onclick="pedirFotos('${esc(uid)}','${esc(pid)}','${tab === 'todas' ? '' : tab}')">${ICO.cam} Adicionar fotos</button></div>
      <div class="tabs">${[['todas', 'Todas'], ...Object.entries(FASES)].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="UI.faseTab='${k}';render()">${l} (${k === 'todas' ? fotos.length : fotos.filter(f => f.fase === k).length})</button>`).join('')}</div>
      <div class="fotos">
        ${vis.map(f => thumbHtml(f)).join('')}
        <button class="addf" onclick="pedirFotos('${esc(uid)}','${esc(pid)}','${tab === 'todas' ? '' : tab}')">${ICO.cam}<span>Tirar / escolher</span><span class="muted">${tab === 'todas' ? 'fase automática' : FASES[tab]}</span></button>
      </div>
      <p class="muted">Fase automática: não iniciado → Antes · em andamento → Durante · concluído → Depois. Toque na foto para legenda, fase e relatório.</p>
    </div>

    <div class="card">
      <div class="chkhead"><h2 class="sec" style="margin:0;flex:1">Checklist de verificação final (${ck.resp}/${ck.n})</h2>
        <button class="btn sm lt" onclick="restaurarChecklist()">Recarregar modelo</button></div>
      <div id="chk">${(p.checklist || []).map(i => chkHtml(i)).join('')}</div>
      <div class="pctrow" style="margin-top:10px"><input class="i" id="novo-chk" placeholder="Adicionar item ao checklist…" onkeydown="if(event.key==='Enter')addChk()"><button class="btn sm" onclick="addChk()">${ICO.plus}</button></div>
      <div class="row2">
        <div><label class="f">Verificado por</label><input class="i" value="${esc(p.verifPor || '')}" placeholder="Nome" onchange="setCampo('verifPor',this.value)"></div>
        <div><label class="f">Data da verificação</label><input class="i" type="date" value="${p.verifData || ''}" onchange="setCampo('verifData',this.value)"></div>
      </div>
      <div class="selo ${ck.ok ? 'ok' : ck.nc ? 'nc' : 'pend'}">${ck.ok ? '✓ Verificação final aprovada — todos os itens conformes' : ck.nc ? `✗ ${ck.nc} item(ns) não conforme(s) — corrigir antes da entrega` : `Verificação pendente — ${ck.n - ck.resp} item(ns) sem resposta`}</div>
    </div>

    <div class="card">
      <div class="chkhead"><h2 class="sec" style="margin:0;flex:1">Histórico de atualizações</h2><span class="muted">Última: ${fmtTs(p.upd)}</span></div>
      ${(p.hist || []).length ? `<div class="hist">${[...p.hist].reverse().map(h => `<div><b>${fmtTs(h.ts)}</b><span>${esc(h.txt)}</span></div>`).join('')}</div>` : '<p class="muted">Nenhuma atualização registrada ainda. Toda mudança de status, avanço, checklist, observação ou foto aparece aqui.</p>'}
    </div>
    </div>

    <div class="acts" style="justify-content:space-between">
      <span>${ant ? `<a class="btn lt" href="${link(ant)}">‹ ${esc(ant.item)}</a>` : ''}</span>
      <span style="display:flex;gap:10px"><button class="btn lt" onclick="modalProjeto('${esc(uid)}','${esc(pid)}')">${ICO.edit} Editar projeto</button>
      ${prox ? `<a class="btn" href="${link(prox)}">${esc(prox.item)} ›</a>` : ''}</span>
    </div>
  </div>`;
  telaProjeto.ctx = { uid, pid };
}
function thumbHtml(f) {
  const src = f.thumb ? urlDe(f.thumb) : f.blob ? urlDe(f.blob) : '';
  return `<button class="fth" onclick="verFoto('${f.id}')">${src ? `<img src="${src}" loading="lazy">` : '<span style="top:40%;bottom:auto">na nuvem</span>'}<span>${FASES[f.fase] || f.fase}</span>${f.noRel ? '' : '<i class="nr">fora do relatório</i>'}${f.synced ? '' : '<i class="nup" title="ainda não sincronizada"></i>'}</button>`;
}
/* ---------- pendências do projeto ---------- */
function pendHtml(x) {
  const atras = !x.ok && x.prazo && x.prazo < isoDia();
  return `<div class="pend ${x.ok ? 'ok' : ''}">
    <button class="pck" onclick="togPend('${x.id}')" title="${x.ok ? 'Reabrir' : 'Marcar como resolvida'}">${x.ok ? '✓' : ''}</button>
    <div><span class="ptag ptag-${x.tipo}">${esc(PEND_TIPOS[x.tipo] || 'Outro')}</span> <span class="ptx">${esc(x.txt)}</span>
      <div class="muted">${x.resp ? `Responsável: ${esc(x.resp)} · ` : ''}${x.prazo ? `<span style="${atras ? 'color:var(--can);font-weight:bold' : ''}">Prazo: ${fmtD(x.prazo)}${atras ? ' (atrasada)' : ''}</span> · ` : ''}aberta em ${fmtTs(x.criada)}${x.ok ? ` · resolvida em ${fmtTs(x.resolvida)}` : ''}</div></div>
    <button class="x" onclick="modalPend('${x.id}')" title="Editar">✎</button></div>`;
}
function modalPend(id, tipo) {
  const p = ctxP(); const x = id ? (p.pend || []).find(y => y.id === id) : { tipo: tipo || 'outro', txt: '', resp: '', prazo: '' };
  modal(`<div class="modal"><h3>${id ? 'Editar pendência' : 'Nova pendência'}</h3><div class="muted">${esc(p.item)} · ${esc(p.desc)}</div>
    <label class="f">Tipo</label><div class="chips" id="mp-tipos">${Object.entries(PEND_TIPOS).map(([k, l]) => `<button class="chip ${x.tipo === k ? 'on' : ''}" data-t="${k}" onclick="$$('#mp-tipos .chip').forEach(b=>b.classList.toggle('on',b===this))">${l}</button>`).join('')}</div>
    <label class="f">O que falta</label><textarea class="i" id="mp-txt" style="min-height:70px" placeholder="Ex.: validar o layout da cobertura com o time de Infra da Salta">${esc(x.txt)}</textarea>
    <div class="row2"><div><label class="f">Responsável</label><input class="i" id="mp-resp" value="${esc(x.resp || '')}" placeholder="Quem resolve"></div>
    <div><label class="f">Prazo</label><input class="i" id="mp-prazo" type="date" value="${x.prazo || ''}"></div></div>
    <div class="acts">${id ? `<button class="btn red" onclick="delPend('${id}')">Excluir</button><span style="flex:1"></span>` : ''}
    <button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="salvarPend('${id || ''}')">Salvar</button></div></div>`);
  setTimeout(() => $('#mp-txt') && $('#mp-txt').focus(), 50);
}
function salvarPend(id) {
  const p = ctxP(); const txt = $('#mp-txt').value.trim(); if (!txt) return toast('Descreva o que falta.');
  const tipo = ($('#mp-tipos .chip.on') || {}).dataset?.t || 'outro';
  if (!Array.isArray(p.pend)) p.pend = [];
  let x = id ? p.pend.find(y => y.id === id) : null;
  if (!x) { x = { id: novoId(), ok: false, criada: agora() }; p.pend.push(x); registrar(p, 'pend-' + x.id, `Pendência aberta — ${PEND_TIPOS[tipo]}: ${txt}`); }
  else registrar(p, 'pend-ed-' + x.id, `Pendência editada — ${PEND_TIPOS[tipo]}: ${txt}`);
  Object.assign(x, { tipo, txt, resp: $('#mp-resp').value.trim(), prazo: $('#mp-prazo').value });
  tocar(p); salvar(); fecharModal(); render();
}
function togPend(id) {
  const p = ctxP(); const x = p.pend.find(y => y.id === id); x.ok = !x.ok; x.resolvida = x.ok ? agora() : 0;
  registrar(p, 'pendok-' + x.id, `${x.ok ? 'Pendência resolvida' : 'Pendência reaberta'} — ${PEND_TIPOS[x.tipo]}: ${x.txt}`);
  tocar(p); salvar(); render();
}
function delPend(id) {
  if (!confirm('Excluir esta pendência? (Para manter o registro, prefira marcar como resolvida.)')) return;
  const p = ctxP(); p.pend = p.pend.filter(y => y.id !== id); tocar(p); salvar(); fecharModal(); render();
}
function chkHtml(i) {
  return `<div class="chk"><div class="tx">${esc(i.txt)}</div>
    <div class="tri">${[['ok', 'OK'], ['nc', 'NC'], ['na', 'N/A']].map(([k, l]) => `<button class="${k} ${i.res === k ? 'on' : ''}" onclick="resChk('${i.id}','${k}')">${l}</button>`).join('')}
    <button class="x" onclick="notaChk('${i.id}')" title="nota">✎</button><button class="x" onclick="delChk('${i.id}')" title="remover">✕</button></div>
    ${i.nota ? `<div class="nt muted">Nota: ${esc(i.nota)}</div>` : ''}</div>`;
}
const ctxP = () => { const { uid, pid } = telaProjeto.ctx || {}; return projeto(unidade(uid), pid); };
function mudarStatusP(st) { const p = ctxP(); aplicarStatus(p, st); salvar(); render(); if (st === 'con' && !chkStatus(p).ok) toast('Concluído! Faça a verificação final no checklist abaixo.', 3200); }
function setPct(v) { const p = ctxP(); p.pct = Math.max(0, Math.min(100, Math.round(+v || 0))); if (p.pct >= 100) { aplicarStatus(p, 'con'); } else if (p.pct <= 0) { aplicarStatus(p, 'nao'); } else { if (p.status !== 'and') { const k = p.pct; aplicarStatus(p, 'and'); p.pct = k; } registrar(p, 'pct', `Conclusão atualizada para ${p.pct}%`); } marcaPh(p); tocar(p); salvar(); render(); }
const NOMES_CAMPO = { pIni: 'Início previsto', pFim: 'Término previsto', dtInicio: 'Data de início', dtConclusao: 'Data de conclusão', verifPor: 'Responsável pela verificação', verifData: 'Data da verificação' };
function setCampo(k, v) { const p = ctxP(); p[k] = v; registrar(p, 'campo-' + k, `${NOMES_CAMPO[k] || k}: ${/^(dt|pIni|pFim|verifData)/.test(k) ? fmtD(v) : v || '—'}`); tocar(p); salvar(); if (k === 'pIni' || k === 'pFim') render(); }
/* publicações (mural de observações do projeto/atividade) */
function publicar() {
  const t = $('#post-txt').value.trim(); if (!t) return toast('Escreva a observação.');
  const p = ctxP(); if (!Array.isArray(p.posts)) p.posts = [];
  p.posts.push({ id: novoId(), ts: agora(), txt: t });
  registrar(p, 'post-' + p.posts.length, `Observação: ${t.length > 90 ? t.slice(0, 90) + '…' : t}`);
  tocar(p); salvar(); render(); toast('Observação publicada.');
}
function editPost(id) {
  const p = ctxP(); const x = (p.posts || []).find(y => y.id === id); if (!x) return;
  const t = prompt('Editar observação:', x.txt); if (t === null || !t.trim()) return;
  x.txt = t.trim(); x.ed = agora(); tocar(p); salvar(); render();
}
function delPost(id) { if (!confirm('Excluir esta observação?')) return; const p = ctxP(); p.posts = (p.posts || []).filter(y => y.id !== id); tocar(p); salvar(); render(); }
const postsDe = (p, sem) => (p.posts || []).filter(x => naSemana(sem, x.ts)).sort((a, b) => a.ts - b.ts);
function postsRelHtml(p, sem) {
  const ps = postsDe(p, sem); if (!ps.length) return '';
  return `<div class="rsub2">Observações${sem ? ' da semana' : ''}</div><div class="rposts">${ps.map(x => `<div><b>${fmtTs(x.ts)}</b><span>${esc(x.txt).replace(/\n/g, '<br>')}</span></div>`).join('')}</div>`;
}
let _lento; function setCampoLento(k, v) { const p = ctxP(); p[k] = v; registrar(p, 'obs', 'Observações atualizadas'); tocar(p); clearTimeout(_lento); _lento = setTimeout(salvar, 500); }
function resChk(id, r) {
  const p = ctxP(); const antes = chkStatus(p).ok; const i = p.checklist.find(x => x.id === id); i.res = i.res === r ? '' : r;
  const ck = chkStatus(p);
  if (ck.ok && !antes) { if (!p.verifData) p.verifData = isoDia(); registrar(p, 'verif', 'Verificação final aprovada (todos os itens conformes)'); }
  else registrar(p, 'chk', `Checklist: ${ck.resp}/${ck.n} verificados${ck.nc ? `, ${ck.nc} não conforme(s)` : ''}`);
  tocar(p); salvar(); render();
}
function notaChk(id) { const p = ctxP(); const i = p.checklist.find(x => x.id === id); const n = prompt('Nota para o item:', i.nota || ''); if (n === null) return; i.nota = n.trim(); tocar(p); salvar(); render(); }
function delChk(id) { const p = ctxP(); if (!confirm('Remover este item do checklist?')) return; p.checklist = p.checklist.filter(x => x.id !== id); tocar(p); salvar(); render(); }
function addChk() { const v = $('#novo-chk').value.trim(); if (!v) return; const p = ctxP(); p.checklist.push({ id: novoId(), txt: v, res: '', nota: '' }); tocar(p); salvar(); render(); }
function restaurarChecklist() {
  const p = ctxP(); if (!confirm('Recarregar o checklist-modelo? Itens já respondidos com o mesmo texto são mantidos.')) return;
  const antigo = Object.fromEntries((p.checklist || []).map(i => [i.txt, i]));
  const extras = (p.checklist || []).filter(i => !modeloChecklist(p).some(m => m.txt === i.txt));
  p.checklist = [...modeloChecklist(p).map(m => antigo[m.txt] || m), ...extras]; tocar(p); salvar(); render();
}

/* ---------- visualizador de foto ---------- */
async function verFoto(id) {
  const f = await DB.fotoGet(id); if (!f) return;
  if (!f.blob && f.path) { toast('Baixando foto da nuvem…'); const ok = await baixarFoto(f); if (!ok) return toast('Sem conexão para baixar esta foto.'); }
  const u = unidade(f.unidadeId), p = projeto(u, f.projetoId);
  const src = f.blob ? URL.createObjectURL(f.blob) : '';
  modal(`<div class="modal viewer">${src ? `<img src="${src}">` : ''}<div class="vb">
    <b>${esc(p ? p.item + ' · ' + p.desc : '')}</b><div class="muted">${fmtDH(f.data)} · ${esc(u ? u.nome : '')}</div>
    <label class="f">Legenda</label><input class="i" id="fv-leg" value="${esc(f.legenda || '')}" placeholder="Descreva o que a foto mostra">
    <div class="row2"><div><label class="f">Fase</label><select class="i" id="fv-fase">${Object.entries(FASES).map(([k, l]) => `<option value="${k}" ${f.fase === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div><label class="f">Relatório</label><label style="display:flex;gap:8px;align-items:center;padding:10px 0"><input type="checkbox" id="fv-rel" ${f.noRel ? 'checked' : ''} style="width:22px;height:22px"> Incluir no relatório</label></div></div>
    <div class="acts"><button class="btn red" onclick="excluirFoto('${f.id}')">Excluir</button><span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="salvarFoto('${f.id}')">Salvar</button></div>
  </div></div>`, () => src && URL.revokeObjectURL(src));
}
async function salvarFoto(id) {
  const f = await DB.fotoGet(id); f.legenda = $('#fv-leg').value.trim(); f.fase = $('#fv-fase').value; f.noRel = $('#fv-rel').checked; f.upd = agora();
  await DB.fotoPut(f); S.alterado = agora(); await DB.put('state', S); fecharModal(); syncAgendar(4000); render();
}
async function excluirFoto(id) {
  if (!confirm('Excluir esta foto?')) return;
  const f = await DB.fotoGet(id);
  if (f.synced || f.remoto) { f.del = true; f.blob = null; f.thumb = null; f.upd = agora(); await DB.fotoPut(f); } // marca para apagar também na nuvem
  else await DB.fotoDel(id);
  S.alterado = agora(); await DB.put('state', S); fecharModal(); syncAgendar(3000); render();
}

/* ================= TELA: FOTOS DA UNIDADE ================= */
async function telaFotosUnidade(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const fotos = (await DB.fotosPor('uni', uid)).filter(f => !f.del).sort((a, b) => a.data.localeCompare(b.data));
  let html = '';
  u.projetos.forEach(p => {
    const fs = fotos.filter(f => f.projetoId === p.id); if (!fs.length) return;
    html += `<div class="card"><div class="chkhead"><b style="color:var(--navy)">${esc(p.item)} · ${esc(p.desc)}</b><span class="muted">${fs.length} foto(s)</span></div>
      ${Object.entries(FASES).map(([k, l]) => { const ff = fs.filter(f => f.fase === k); return ff.length ? `<div class="etapa">${l}</div><div class="fotos">${ff.map(thumbHtml).join('')}</div>` : ''; }).join('')}</div>`;
  });
  app.innerHTML = topo({ titulo: `Fotos · ${u.nome}`, sub: `${fotos.length} foto(s), organizadas por projeto e fase`, voltar: `/u/${encodeURIComponent(uid)}`,
    acoes: `<button class="ico" onclick="exportarZipUnidade('${esc(uid)}')">Baixar ZIP</button>` }) +
    `<div class="wrap">${html || '<div class="vazio">Nenhuma foto ainda. Use o botão da câmera em cada projeto.</div>'}</div>`;
}

/* ================= CRONOGRAMA (unidades com obra única — Eleva) =================
   Cada atividade tem peso (% da obra), início e término previstos e % executado.
   Previsto da atividade num dia = dias de trabalho decorridos / dias de trabalho da atividade (todos os dias, menos 25/12 e 01/01).
   Avanço da obra = soma(peso × %) — o mesmo cálculo de um cronograma físico em planilha.
   O realizado de cada dia fica guardado em p.ph { 'AAAA-MM-DD': % } para desenhar a curva S e o avanço da semana. */
const FERIADOS = ['2026-12-25', '2027-01-01'];
const ehCrono = u => !!u && u.modo === 'crono';
const addDia = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoDia(d); };
const difDias = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const _du = {};
function diasUteis(ini, fim) { const k = ini + fim; if (k in _du) return _du[k]; let n = 0; for (let d = ini; d <= fim; d = addDia(d, 1)) if (!FERIADOS.includes(d)) n++; return (_du[k] = n); }
function previstoAtiv(p, dia) {
  if (!p.pIni || !p.pFim || dia < p.pIni) return 0; if (dia >= p.pFim) return 100;
  const t = diasUteis(p.pIni, p.pFim); return t ? Math.min(100, diasUteis(p.pIni, dia) / t * 100) : 100;
}
function marcaPh(p) { if (!p.ph || typeof p.ph !== 'object') p.ph = {}; p.ph[isoDia()] = avancoProj(p); }
function realAtiv(p, dia) {
  if (dia >= isoDia()) return avancoProj(p);
  let v = 0, kk = ''; for (const k in (p.ph || {})) if (k <= dia && k > kk) { kk = k; v = p.ph[k]; } return v;
}
function cronoK(projs, dia = isoDia()) {
  const at = projs.filter(p => p.status !== 'can'); const W = at.reduce((a, p) => a + (+p.valor || 0), 0);
  if (!W) return { prev: 0, real: 0, desvio: 0, W: 0 };
  const prev = at.reduce((a, p) => a + (+p.valor || 0) * previstoAtiv(p, dia), 0) / W;
  const real = at.reduce((a, p) => a + (+p.valor || 0) * realAtiv(p, dia), 0) / W;
  return { prev, real, desvio: real - prev, W };
}
function situacao(d, p) {
  if (p && p.status === 'con') return { k: 'ok', t: 'Concluída' };
  if (p && p.status === 'can') return { k: 'nd', t: 'Cancelada' };
  if (d > 3) return { k: 'ok', t: 'Adiantada' };
  if (d >= -3) return { k: 'ok', t: 'No prazo' };
  if (d >= -10) return { k: 'at', t: 'Atenção' };
  return { k: 'nc', t: 'Atrasada' };
}
const ppTxt = d => `${d > 0.05 ? '+' : ''}${(Math.abs(d) < 0.05 ? 0 : d).toFixed(1).replace('.', ',')} p.p.`;
const situacaoTxt = (d, p) => { const s = situacao(d, p); return `<span class="sit sit-${s.k}">${s.t}${p && (p.status === 'con' || p.status === 'can') ? '' : ` (${ppTxt(d)})`}</span>`; };
const pesoTxt = v => `${(+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const emAtraso = (p, dia) => p.status !== 'con' && p.status !== 'can' && avancoProj(p) - previstoAtiv(p, dia) < -10;
function gruposCrono(u) {
  const gs = [];
  u.projetos.forEach(p => { let g = gs.find(x => x.nome === (p.etapa || 'Sem etapa')); if (!g) gs.push(g = { nome: p.etapa || 'Sem etapa', ps: [] }); g.ps.push(p); });
  gs.forEach(g => { const v = g.ps.filter(p => p.pIni && p.pFim); g.ini = v.map(p => p.pIni).sort()[0]; g.fim = v.map(p => p.pFim).sort().pop(); g.peso = g.ps.filter(p => p.status !== 'can').reduce((a, p) => a + (+p.valor || 0), 0); });
  return gs;
}
/* barra de Gantt: trilho com linhas das semanas, barra prevista (com o realizado preenchido) e linha de hoje */
function trilho(u, barras, ref, cls = 'gt') {
  const ini = u.inicio, N = difDias(ini, u.termino) + 1;
  const linhas = semanas(u).slice(1).map(s => `<em style="left:${difDias(ini, s.ini) / N * 100}%"></em>`).join('');
  const x = (difDias(ini, ref) + 0.5) / N * 100;
  return `<div class="${cls}">${linhas}${barras}${x >= 0 && x <= 100 ? `<b class="gh" style="left:${x}%"></b>` : ''}</div>`;
}
function barraG(u, a, b, real, extra = '') {
  if (!a || !b) return '';
  const N = difDias(u.inicio, u.termino) + 1, l = Math.max(0, difDias(u.inicio, a) / N * 100), w = Math.max(0.8, (difDias(a, b) + 1) / N * 100);
  return `<div class="gb ${extra}" style="left:${l}%;width:${Math.min(w, 100 - l)}%"><i style="width:${Math.max(0, Math.min(100, real))}%"></i></div>`;
}
function escalaG(u, cls = 'gscale') {
  const ini = u.inicio, N = difDias(ini, u.termino) + 1;
  return `<div class="${cls}">${semanas(u).map(s => `<span style="left:${difDias(ini, s.ini) / N * 100}%">${fmtD(s.ini).slice(0, 5)}</span>`).join('')}</div>`;
}
/* curva S: previsto (tracejado) x realizado (dourado) */
function curvaS(u, ref, W = 760, H = 240) {
  const ini = u.inicio, N = difDias(ini, u.termino) + 1, hoje = isoDia();
  const pl = 36, pr = 14, pt = 18, pb = 26, cw = W - pl - pr, ch = H - pt - pb;
  const X = i => (pl + i / N * cw).toFixed(1), Y = v => (pt + ch - v / 100 * ch).toFixed(1);
  let prev = `M${X(0)},${Y(0)}`, real = prev, ultReal = null;
  for (let i = 0; i < N; i++) {
    const d = addDia(ini, i), k = cronoK(u.projetos, d);
    prev += ` L${X(i + 1)},${Y(k.prev)}`;
    if (d <= ref && d <= hoje) { real += ` L${X(i + 1)},${Y(k.real)}`; ultReal = { i: i + 1, v: k.real }; }
  }
  const grade = [0, 25, 50, 75, 100].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#ebe8e1"/><text x="${pl - 5}" y="${+Y(v) + 3}" text-anchor="end" font-size="9" fill="#8a8ca0">${v}%</text>`).join('');
  const sems = semanas(u).map(s => { const x = X(difDias(ini, s.ini)); return `<line x1="${x}" x2="${x}" y1="${pt}" y2="${pt + ch}" stroke="#f1eee8"/><text x="${x}" y="${H - 8}" font-size="9" fill="#8a8ca0">${fmtD(s.ini).slice(0, 5)}</text>`; }).join('');
  const marcos = (u.marcos || []).map(m => { const x = X(difDias(ini, m.data) + 1); return `<line x1="${x}" x2="${x}" y1="${pt}" y2="${pt + ch}" stroke="#B1822A" stroke-dasharray="2 3" opacity=".7"/><text x="${+x - 3}" y="${pt + 8}" text-anchor="end" font-size="8.5" fill="#8a6a22">${esc(m.txt)}</text>`; }).join('');
  const xr = X(difDias(ini, ref) + 1);
  const kRef = cronoK(u.projetos, ref);
  return `<svg class="curva" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" font-family="Arial">${grade}${sems}${marcos}
    ${difDias(ini, ref) >= 0 && difDias(ref, u.termino) >= 0 ? `<line x1="${xr}" x2="${xr}" y1="${pt}" y2="${pt + ch}" stroke="#111143" stroke-width="1" opacity=".35"/>` : ''}
    <path d="${prev}" fill="none" stroke="#111143" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="${real}" fill="none" stroke="#B1822A" stroke-width="3" stroke-linejoin="round"/>
    ${ultReal ? `<circle cx="${X(ultReal.i)}" cy="${Y(ultReal.v)}" r="4" fill="#B1822A"/><text x="${+X(ultReal.i) + 6}" y="${+Y(ultReal.v) - 6}" font-size="11" font-weight="bold" fill="#8a6a22">${pctTxt(ultReal.v)}</text>` : ''}
    <g font-size="10" fill="#111143"><line x1="${pl + 6}" x2="${pl + 26}" y1="${pt - 8}" y2="${pt - 8}" stroke="#111143" stroke-width="2" stroke-dasharray="5 4"/><text x="${pl + 30}" y="${pt - 5}">Previsto (${pctTxt(kRef.prev)})</text>
      <line x1="${pl + 130}" x2="${pl + 150}" y1="${pt - 8}" y2="${pt - 8}" stroke="#B1822A" stroke-width="3"/><text x="${pl + 154}" y="${pt - 5}">Realizado (${pctTxt(kRef.real)})</text></g>
  </svg>`;
}

/* ================= TELA: CRONOGRAMA DA UNIDADE ================= */
async function telaCrono(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  if (!u.vistoria) { garantirVistoria(u); await DB.put('state', S); }
  telaCrono.ctx = uid;
  const fotos = (await DB.fotosPor('uni', uid)).filter(f => !f.del);
  const nf = {}; fotos.forEach(f => { nf[f.projetoId] = (nf[f.projetoId] || 0) + 1; });
  const hoje = isoDia(), k = cronoK(u.projetos, hoje), r = resumo(u.projetos), vs = vistStatus(u), sit = situacao(k.desvio);
  const restam = difDias(hoje, u.termino), prox = addDia(hoje, 7);
  const filtro = UI.cronoFiltro || 'todas';
  const ativas = p => p.status !== 'con' && p.status !== 'can';
  const FIL = {
    todas: ['Todas', () => true],
    semana: ['Previstas p/ 7 dias', p => ativas(p) && p.pIni <= prox && p.pFim >= hoje],
    atraso: ['Em atraso', p => emAtraso(p, hoje)],
    and: ['Em andamento', p => p.status === 'and'],
    con: ['Concluídas', p => p.status === 'con'],
    pend: ['Com pendência', p => pendAbertas(p).length > 0],
  };
  const passa = (FIL[filtro] || FIL.todas)[1];
  const opts = v => { const vals = [...Array(21).keys()].map(i => i * 5); if (!vals.includes(v)) vals.push(v); return vals.sort((a, b) => a - b).map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${x}%</option>`).join(''); };
  let html = '';
  gruposCrono(u).forEach((g, gi) => {
    const ps = g.ps.filter(passa); if (!ps.length) return;
    const gk = cronoK(g.ps, hoje), fech = filtro === 'todas' && (UI.cronoFechado || {})[g.nome];
    if (g.ps.length > 1) html += `<div class="cgrp" onclick="togGrupo(${gi})"><span class="car">${fech ? '▸' : '▾'}</span><div><b>${esc(g.nome)}</b><small>${fmtD(g.ini).slice(0, 5)} a ${fmtD(g.fim).slice(0, 5)} · peso ${pesoTxt(g.peso)} · previsto ${pctTxt(gk.prev)}</small></div>
      ${trilho(u, barraG(u, g.ini, g.fim, gk.real, 'grp'), hoje)}<div class="cpct"><b>${pctTxt(gk.real)}</b></div></div>`;
    if (fech && g.ps.length > 1) return;
    ps.forEach(p => {
      const pv = previstoAtiv(p, hoje), av = avancoProj(p), pa = pendAbertas(p).length, link = `ir('/p/${encodeURIComponent(uid)}/${encodeURIComponent(p.id)}')`;
      html += `<div class="crow ${p.status}">
        <div class="it" onclick="${link}">${esc(p.item)}</div>
        <div class="cd" onclick="${link}"><div class="ds">${esc(p.desc)}</div>
          <div class="sub">${p.pIni ? `${fmtD(p.pIni).slice(0, 5)} a ${fmtD(p.pFim).slice(0, 5)}` : 'sem datas'} · peso ${pesoTxt(p.valor)} · prev. ${pctTxt(pv)}${emAtraso(p, hoje) ? ' · <span class="nc-badge">atrasada</span>' : ''}${nf[p.id] ? ` · ${nf[p.id]} foto(s)` : ''}${pa ? ` · <span class="nc-badge">${pa} pendência(s)</span>` : ''}</div></div>
        ${trilho(u, barraG(u, p.pIni, p.pFim, av, emAtraso(p, hoje) ? 'atr' : ''), hoje)}
        <div class="cp"><select class="pcts ${p.status}" onchange="setPctCrono('${esc(uid)}','${esc(p.id)}',this.value)" ${p.status === 'can' ? 'disabled' : ''}>${opts(av)}</select>
          <button class="cam" onclick="pedirFotos('${esc(uid)}','${esc(p.id)}')" title="Adicionar foto">${ICO.cam}</button></div>
      </div>`;
    });
  });
  const nAtr = u.projetos.filter(p => emAtraso(p, hoje)).length;
  app.innerHTML = topo({ titulo: u.nome, sub: `${u.marca} · ${u.proposta || ''} · cronograma físico`, voltar: HOME_OBRAS(),
    acoes: `<button class="ico" onclick="ir('/rel/u/${encodeURIComponent(uid)}')">${ICO.doc} Relatório semanal</button>` }) + `
  <div class="wrap">
    <div class="hero">${anel(k.real)}
      <div>
        <div class="ckpis">
          <div><small>Realizado</small><b>${pctTxt(k.real)}</b><span>avanço físico da obra</span></div>
          <div><small>Previsto para hoje</small><b>${pctTxt(k.prev)}</b><span>pelo cronograma</span></div>
          <div class="sit-${sit.k}"><small>Desvio</small><b>${ppTxt(k.desvio)}</b><span>${sit.t}</span></div>
          <div><small>Término previsto</small><b>${fmtD(u.termino).slice(0, 5)}</b><span>${restam > 0 ? `faltam ${restam} dia(s)` : restam === 0 ? 'hoje' : 'prazo encerrado'}</span></div>
        </div>
        <div class="dados" style="margin-top:12px">
          <div><small>Contratante</small>${esc(u.contratante || '—')}</div>
          <div><small>Proposta</small>${esc(u.proposta || '—')}</div>
          <div><small>Período</small>${fmtD(u.inicio)} a ${fmtD(u.termino)}</div>
          <div><small>Acompanhamento</small>${esc(u.acomp || '—')}</div>
          <div><small>Encarregado / equipe</small>${esc(u.encarregado || '—')}</div>
          <div><small>Atividades</small>${r.c.con} concluídas · ${r.c.and} em andamento · ${r.ativos} no total</div>
        </div>
        <div class="acts">
          <button class="btn gold" onclick="ir('/rel/u/${encodeURIComponent(uid)}')">${ICO.doc} Relatório semanal</button>
          <button class="btn" onclick="ir('/fotos/${encodeURIComponent(uid)}')">${ICO.img} Fotos (${fotos.length})</button>
          <button class="btn" onclick="ir('/vist/${encodeURIComponent(uid)}')">✓ Vistoria final (${vs.resp}/${vs.n})</button>
          <button class="btn lt" onclick="modalUnidade('${esc(uid)}')">${ICO.edit} Editar dados</button>
          <button class="btn lt" onclick="modalProjeto('${esc(uid)}')">${ICO.plus} Atividade</button>
        </div>
      </div>
    </div>
    ${u.objeto ? `<div class="card"><small class="muted">OBJETO</small><div style="margin-top:4px">${esc(u.objeto)}</div></div>` : ''}
    <div class="card"><h2 class="sec" style="margin-top:0">Curva S — previsto x realizado</h2>${curvaS(u, hoje)}</div>
    <h2 class="sec">Cronograma físico</h2>
    <div class="chips">${Object.entries(FIL).map(([kf, [l, fn]]) => `<button class="chip ${filtro === kf ? 'on' : ''}" onclick="UI.cronoFiltro='${kf}';render()">${l}${kf === 'todas' ? '' : ` (${u.projetos.filter(fn).length})`}</button>`).join('')}
      <span style="flex:1"></span>${filtro === 'todas' ? `<button class="chip" onclick="togTodos()">${Object.keys(UI.cronoFechado || {}).length ? 'Expandir tudo' : 'Recolher tudo'}</button>` : ''}</div>
    ${nAtr ? `<div class="aviso">⚠ ${nAtr} atividade(s) com mais de 10 p.p. abaixo do previsto. Use o filtro "Em atraso".</div>` : ''}
    <div class="card cron">
      <div class="chead"><span>Item</span><span>Atividade</span>${escalaG(u)}<span>% exec.</span></div>
      ${html || '<div class="vazio">Nenhuma atividade neste filtro.</div>'}
    </div>
    <p class="muted">Lance o % executado de cada atividade no seletor à direita (o status muda sozinho: 0% não iniciada, 100% concluída). Toque na atividade para fotos, observações, pendências, checklist e para ajustar as datas previstas. A linha azul marca hoje; a barra dourada é o executado dentro do período previsto.</p>
    <h2 class="sec">Pendências da obra</h2>
    ${pendPainelHtml([u])}
    <h2 class="sec">Últimas atualizações</h2>
    ${feedHtml([u], 12)}
  </div>`;
}
function setPctCrono(uid, pid, v) {
  const p = projeto(unidade(uid), pid); if (!p) return; v = Math.max(0, Math.min(100, +v));
  if (v <= 0) aplicarStatus(p, 'nao');
  else if (v >= 100) { aplicarStatus(p, 'con'); garantirChecklist(p); if (!chkStatus(p).ok) toast('Atividade concluída! Faça a verificação final no checklist dela.', 3200); }
  else { if (p.status !== 'and') aplicarStatus(p, 'and'); p.pct = v; registrar(p, 'pct', `Avanço atualizado para ${v}%`); marcaPh(p); tocar(p); }
  salvar(); render();
}
function togGrupo(gi) {
  const u = unidade(telaCrono.ctx); const g = gruposCrono(u)[gi]; if (!g) return;
  UI.cronoFechado = UI.cronoFechado || {}; if (UI.cronoFechado[g.nome]) delete UI.cronoFechado[g.nome]; else UI.cronoFechado[g.nome] = 1; render();
}
function togTodos() {
  const u = unidade(telaCrono.ctx);
  if (Object.keys(UI.cronoFechado || {}).length) UI.cronoFechado = {}; else { UI.cronoFechado = {}; gruposCrono(u).filter(g => g.ps.length > 1).forEach(g => { UI.cronoFechado[g.nome] = 1; }); }
  render();
}

/* ================= TELA: VISTORIA FINAL DA UNIDADE ================= */
async function telaVistoria(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  if (!u.vistoria) { garantirVistoria(u); await DB.put('state', S); }
  telaVistoria.ctx = uid;
  const v = u.vistoria, st = vistStatus(u);
  const grupos = Object.entries(VIST_GRUPOS).map(([g, titulo]) => {
    const its = v.itens.filter(i => (i.grupo || 'extra') === g); if (!its.length && g !== 'extra') return '';
    const r = its.filter(i => i.res).length;
    return `<div class="card"><div class="chkhead"><h2 class="sec" style="margin:0;flex:1">${titulo}</h2><span class="muted">${r}/${its.length}</span></div>
      ${g === 'prob' ? '<p class="muted" style="margin:6px 0 0">Projetos que corrigem um problema: confirme que foi resolvido e testado (ex.: teste com água no vazamento) e que não voltou.</p>' : ''}
      ${its.map(i => vistHtml(i, uid)).join('') || '<p class="muted">Acrescente abaixo os itens específicos desta unidade.</p>'}
      ${g === 'extra' ? `<div class="pctrow" style="margin-top:10px"><input class="i" id="novo-vist" placeholder="Adicionar item à vistoria…" onkeydown="if(event.key==='Enter')addVist()"><button class="btn sm" onclick="addVist()">${ICO.plus}</button></div>` : ''}</div>`;
  }).join('');
  app.innerHTML = topo({ titulo: `Vistoria final · ${u.nome}`, sub: 'Checklist da unidade: acabamento e problemas resolvidos', voltar: `/u/${encodeURIComponent(uid)}` }) + `
  <div class="wrap">
    <div class="card">
      <div class="chkhead"><b style="color:var(--navy);font-size:18px">${st.resp}/${st.n} itens verificados</b><button class="btn sm lt" onclick="recarregarVistoria()">Atualizar com os projetos</button></div>
      <div class="bar" style="margin-top:10px"><span style="width:${st.n ? st.resp / st.n * 100 : 0}%"></span></div>
      <div class="selo ${st.ok ? 'ok' : st.nc ? 'nc' : 'pend'}">${st.ok ? '✓ Vistoria aprovada — unidade pronta para entrega' : st.nc ? `✗ ${st.nc} item(ns) não conforme(s) — corrigir antes da entrega` : `Vistoria pendente — ${st.n - st.resp} item(ns) sem resposta`}</div>
      <div class="row2">
        <div><label class="f">Vistoriado por (Brio)</label><input class="i" value="${esc(v.por || '')}" placeholder="Nome" onchange="setVist('por',this.value)"></div>
        <div><label class="f">Acompanhado por (unidade)</label><input class="i" value="${esc(v.acompUnidade || '')}" placeholder="Nome do responsável da escola" onchange="setVist('acompUnidade',this.value)"></div>
      </div>
      <div class="row2"><div><label class="f">Data da vistoria</label><input class="i" type="date" value="${v.data || ''}" onchange="setVist('data',this.value)"></div><div></div></div>
    </div>
    ${grupos}
  </div>`;
}
function vistHtml(i, uid) {
  return `<div class="chk"><div class="tx">${esc(i.txt)}${i.pid ? ` <a class="muted" href="#/p/${encodeURIComponent(uid)}/${encodeURIComponent(i.pid)}">abrir projeto ›</a>` : ''}</div>
    <div class="tri">${[['ok', 'OK'], ['nc', 'NC'], ['na', 'N/A']].map(([k, l]) => `<button class="${k} ${i.res === k ? 'on' : ''}" onclick="resVist('${i.id}','${k}')">${l}</button>`).join('')}
    <button class="x" onclick="notaVist('${i.id}')" title="nota">✎</button><button class="x" onclick="delVist('${i.id}')" title="remover">✕</button></div>
    ${i.nota ? `<div class="nt muted">Nota: ${esc(i.nota)}</div>` : ''}</div>`;
}
const ctxU = () => unidade(telaVistoria.ctx);
function setVist(k, val) { const u = ctxU(); u.vistoria[k] = val; tocar(u); salvar(); }
function resVist(id, r) {
  const u = ctxU(); const i = u.vistoria.itens.find(x => x.id === id); i.res = i.res === r ? '' : r;
  if (vistStatus(u).ok && !u.vistoria.data) u.vistoria.data = isoDia();
  tocar(u); salvar(); render();
}
function notaVist(id) { const u = ctxU(); const i = u.vistoria.itens.find(x => x.id === id); const n = prompt('Nota (ex.: o que ficou pendente, onde, quem corrige):', i.nota || ''); if (n === null) return; i.nota = n.trim(); tocar(u); salvar(); render(); }
function delVist(id) { if (!confirm('Remover este item da vistoria?')) return; const u = ctxU(); u.vistoria.itens = u.vistoria.itens.filter(x => x.id !== id); tocar(u); salvar(); render(); }
function addVist() { const t = $('#novo-vist').value.trim(); if (!t) return; const u = ctxU(); u.vistoria.itens.push({ id: novoId(), grupo: 'extra', txt: t, res: '', nota: '' }); tocar(u); salvar(); render(); }
function recarregarVistoria() {
  const u = ctxU();
  const antigos = Object.fromEntries(u.vistoria.itens.map(i => [i.txt, i]));
  const novos = modeloVistoria(u).map(m => antigos[m.txt] || m);
  const extras = u.vistoria.itens.filter(i => !novos.includes(i) && (i.grupo === 'extra' || i.res));
  u.vistoria.itens = [...novos, ...extras.filter(e => !novos.some(n => n.txt === e.txt))];
  tocar(u); salvar(); render(); toast('Vistoria atualizada com os projetos atuais (respostas mantidas).');
}

/* ================= MODAIS: unidade / projeto ================= */
let _onClose = null;
function modal(html, onClose) { $('#modal-root').innerHTML = `<div class="mbg" onclick="if(event.target===this)fecharModal()">${html}</div>`; _onClose = onClose; }
function fecharModal() { $('#modal-root').innerHTML = ''; if (_onClose) { _onClose(); _onClose = null; } }

function modalUnidade(uid) {
  const u = uid ? unidade(uid) : { marca: '', nome: '', sigla: '', proposta: '', contratante: 'Grupo Salta Educação', acomp: '', encarregado: '', inicio: JANELA.ini, termino: JANELA.fim };
  const campo = (k, l, t = 'text') => `<div><label class="f">${l}</label><input class="i" id="mu-${k}" type="${t}" value="${esc(u[k] || '')}"></div>`;
  modal(`<div class="modal"><h3>${uid ? 'Editar unidade' : 'Nova unidade'}</h3>
    <div class="row2">${campo('nome', 'Nome da unidade')}${campo('marca', 'Marca (Elite, Pensi, pH, Eleva…)')}</div>
    <div class="row2">${campo('sigla', 'Sigla')}${campo('proposta', 'Proposta (BEO-…)')}</div>
    <div class="row2">${campo('contratante', 'Contratante')}${campo('acomp', 'Acompanhamento')}</div>
    <div class="row2">${campo('encarregado', 'Encarregado / equipe')}<div></div></div>
    <div class="row2">${campo('inicio', 'Início', 'date')}${campo('termino', 'Término', 'date')}</div>
    ${uid ? '' : `<label class="f">Projetos (opcional) — um por linha</label><textarea class="i" id="mu-projs" placeholder="Pintura das salas&#10;Troca do piso do pátio&#10;Novo quadro elétrico"></textarea>`}
    <div class="acts">${uid && ehAdmin() ? `<button class="btn red" onclick="excluirUnidade('${esc(uid)}')">Excluir unidade</button><span style="flex:1"></span>` : ''}
      <button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="salvarUnidade('${uid || ''}')">Salvar</button></div></div>`);
}
function salvarUnidade(uid) {
  const g = k => $('#mu-' + k).value.trim();
  if (!g('nome')) return toast('Informe o nome da unidade.');
  let u = uid ? unidade(uid) : null;
  if (!u) { u = { id: 'u-' + novoId(), projetos: [], ordem: S.unidades.length + 1 }; S.unidades.push(u); }
  ['nome', 'marca', 'sigla', 'proposta', 'contratante', 'acomp', 'encarregado', 'inicio', 'termino'].forEach(k => u[k] = g(k));
  if (!u.marca) u.marca = 'Outras';
  const pj = $('#mu-projs');
  if (pj) pj.value.split('\n').map(s => s.trim()).filter(Boolean).forEach((d, i) => u.projetos.push(novoProjeto(u, d, '', `${i + 1}`)));
  tocar(u); salvar(); fecharModal(); ir(`/u/${encodeURIComponent(u.id)}`); render();
}
function excluirUnidade(uid) {
  const u = unidade(uid); if (!confirm(`Excluir a unidade "${u.nome}" e todos os seus projetos do app?`)) return;
  S.unidades = S.unidades.filter(x => x.id !== uid); S.removidos.push({ id: uid, tipo: 'u', ts: agora() });
  salvar(); fecharModal(); ir('/');
}
function novoProjeto(u, desc, etapa, item) {
  return { id: `${u.id}-p${novoId()}`, item: item || String(u.projetos.length + 1), etapa: etapa || 'PROJETOS', desc, valor: 0, status: 'nao', pct: 0, dtInicio: '', dtConclusao: '', obs: '', upd: agora() };
}
function modalProjeto(uid, pid) {
  const u = unidade(uid); const p = pid ? projeto(u, pid) : { item: '', etapa: (u.projetos.at(-1) || {}).etapa || 'PROJETOS', desc: '', valor: 0 };
  const etapas = [...new Set(u.projetos.map(x => x.etapa))];
  modal(`<div class="modal"><h3>${pid ? 'Editar projeto' : 'Novo projeto'}</h3>
    <div class="row2"><div><label class="f">Item</label><input class="i" id="mp-item" value="${esc(p.item)}" placeholder="ex.: 3.4"></div>
    <div><label class="f">Etapa / frente</label><input class="i" id="mp-etapa" list="etapas" value="${esc(p.etapa)}"><datalist id="etapas">${etapas.map(e => `<option value="${esc(e)}">`).join('')}</datalist></div></div>
    <label class="f">Descrição do projeto</label><textarea class="i" id="mp-desc" style="min-height:70px">${esc(p.desc)}</textarea>
    <label class="f">Peso no avanço da unidade (% — opcional)</label><input class="i" id="mp-valor" type="number" step="0.01" value="${+p.valor || ''}">
    <div class="acts">${pid ? `<button class="btn red" onclick="excluirProjeto('${esc(uid)}','${esc(pid)}')">Excluir</button><span style="flex:1"></span>` : ''}
    <button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="salvarProjeto('${esc(uid)}','${pid || ''}')">Salvar</button></div></div>`);
}
function salvarProjeto(uid, pid) {
  const u = unidade(uid); const desc = $('#mp-desc').value.trim(); if (!desc) return toast('Descreva o projeto.');
  let p = pid ? projeto(u, pid) : null;
  if (!p) { p = novoProjeto(u, desc); u.projetos.push(p); }
  p.item = $('#mp-item').value.trim() || p.item; p.etapa = $('#mp-etapa').value.trim() || 'PROJETOS'; p.desc = desc; p.valor = +$('#mp-valor').value || 0;
  u.projetos.sort((a, b) => a.item.localeCompare(b.item, 'pt', { numeric: true }));
  tocar(p); salvar(); fecharModal(); render();
}
function excluirProjeto(uid, pid) {
  const u = unidade(uid); if (!confirm('Excluir este projeto do app? (Para manter o histórico, prefira o status "Cancelado".)')) return;
  u.projetos = u.projetos.filter(p => p.id !== pid); S.removidos.push({ id: pid, tipo: 'p', ts: agora() }); tocar(u);
  salvar(); fecharModal(); ir(`/u/${encodeURIComponent(uid)}`);
}

/* ================= RELATÓRIOS ================= */
function relTopo(titulo, sub = 'Obras de Fim de Ano 26/27') {
  return `<div class="rh"><img src="logo-branco.png"><div class="rt"><b>${esc(titulo)}</b><span>${esc(sub)} · emitido em ${fmtDH(new Date().toISOString())}</span></div></div>`;
}
const relRodape = pg => `<div class="rfoot"><span>BRIO ENGENHARIA · ${CONTATO}</span><span>${pg || ''}</span></div>`;
function relBarra(voltar, extra = '') {
  return `<div class="rtool no-print"><button class="ico" onclick="ir('${voltar}')">‹ Voltar</button>${extra}<span class="sp"></span>
    <button class="btn gold" onclick="imprimir()">${ICO.doc} Gerar PDF / Imprimir</button></div>`;
}
function imprimir() { if (ehIOS) toast('Na tela de impressão, use "Compartilhar → Salvar em Arquivos" para gerar o PDF.', 4500); setTimeout(() => window.print(), ehIOS ? 300 : 50); }
const stTag = p => `<span class="rst ${p.status}">${STATUS[p.status].label}</span>`;
const rbar = v => `<div class="rbar"><span style="width:${v}%"></span></div>`;

// checklist só entra no relatório após a conclusão: do projeto (checklist do projeto) e de todos os projetos (vistoria da unidade)
const todosConcluidos = u => { const at = u.projetos.filter(p => p.status !== 'can'); return at.length > 0 && at.every(p => p.status === 'con'); };
function tabelaVistoria(u) {
  const v = u.vistoria; const st = vistStatus(u); if (!v || !st.n) return '';
  const RES = { ok: '<b style="color:#2e7d4f">✓ OK</b>', nc: '<b style="color:#b23b3b">✗ Não conforme</b>', na: 'N/A', '': '<span style="color:#9a9ab0">○ a verificar</span>' };
  const linhas = Object.entries(VIST_GRUPOS).map(([g, t]) => { const its = v.itens.filter(i => (i.grupo || 'extra') === g); return its.length ? `<tr class="et"><td colspan="2">${t}</td></tr>` + its.map(i => `<tr><td>${esc(i.txt)}${i.nota ? `<br><span style="color:#6b6e80;font-size:8pt">Nota: ${esc(i.nota)}</span>` : ''}</td><td class="c" style="width:26mm">${RES[i.res || '']}</td></tr>`).join('') : ''; }).join('');
  return `<div class="rsec">Vistoria final da unidade — conferência Brio</div>
  <div class="ck" style="margin-bottom:2mm">Conferência de acabamento, de problemas resolvidos e da entrega de cada projeto, feita pela equipe Brio com a unidade. ${st.ok ? '<b style="color:#2e7d4f">Aprovada — unidade pronta para entrega.</b>' : st.resp ? `${st.resp}/${st.n} itens verificados${st.nc ? ` · <b style="color:#b23b3b">${st.nc} não conforme(s) em correção</b>` : ''}.` : 'Será realizada ao final dos serviços.'}
    ${v.por ? ` Vistoriado por ${esc(v.por)}` : ''}${v.acompUnidade ? `, acompanhado por ${esc(v.acompUnidade)} (unidade)` : ''}${v.data ? `, em ${fmtD(v.data)}` : ''}.</div>
  <table class="rt"><thead><tr><th>Item verificado</th><th class="c">Resultado</th></tr></thead><tbody>${linhas}</tbody></table>`;
}
function tabelaPend(unidades, comUnidade) {
  const ls = listaPendencias(unidades); if (!ls.length) return '';
  return `<div class="rsec">Pendências em aberto (${ls.length})</div>
  <table class="rt"><thead><tr>${comUnidade ? '<th>Unidade</th>' : ''}<th style="width:12mm">Item</th><th style="width:30mm">Tipo</th><th>O que falta</th><th style="width:26mm">Responsável</th><th class="c" style="width:18mm">Prazo</th></tr></thead><tbody>
  ${ls.map(x => `<tr>${comUnidade ? `<td>${esc(x.u.nome)}</td>` : ''}<td>${esc(x.p.item)}</td><td><span class="ptag ptag-${x.tipo}">${esc(PEND_TIPOS[x.tipo])}</span></td><td>${esc(x.txt)}<br><span style="color:#6b6e80;font-size:8pt">${esc(x.p.desc)}</span></td><td>${esc(x.resp || '—')}</td><td class="c" style="${x.prazo && x.prazo < isoDia() ? 'color:#b23b3b;font-weight:bold' : ''}">${x.prazo ? fmtD(x.prazo) : '—'}</td></tr>`).join('')}</tbody></table>`;
}
/* ---------- semanas da janela de obras (relatório semanal) ---------- */
function semanas(u) {
  const out = []; const d = new Date(((u && u.inicio) || JANELA.ini) + 'T00:00'), fim = new Date(((u && u.termino) || JANELA.fim) + 'T00:00'); let n = 1;
  while (d <= fim) { const e = new Date(d); e.setDate(e.getDate() + 6); out.push({ n, ini: isoDia(d), fim: isoDia(e > fim ? fim : e) }); d.setDate(d.getDate() + 7); n++; }
  return out;
}
function semanaAtual(u) { const h = isoDia(), ss = semanas(u); return ss.find(s => h >= s.ini && h <= s.fim) || (h < ss[0].ini ? ss[0] : ss[ss.length - 1]); }
function semanaSel(u) { if (UI.relSem === 0) return null; const ss = semanas(u); return ss.find(s => s.n === UI.relSem) || semanaAtual(u); }
const diaDe = v => typeof v === 'string' && v.length === 10 ? v : isoDia(new Date(v));
const naSemana = (sem, v) => !sem || (v && (sem.n === 1 || diaDe(v) >= sem.ini) && diaDe(v) <= sem.fim); // semana 1 inclui a preparação anterior ao início
const nomeSem = sem => sem ? `Semana ${sem.n} · ${fmtD(sem.ini)} a ${fmtD(sem.fim)}` : `Toda a obra · até ${fmtD(isoDia())}`;
function seletoresRel(u) {
  const ss = semanas(u); const atual = semanaSel(u);
  return `<label>Período <select onchange="UI.relSem=+this.value;render()"><option value="0" ${!atual ? 'selected' : ''}>Toda a obra</option>${ss.map(s => `<option value="${s.n}" ${atual && atual.n === s.n ? 'selected' : ''}>Semana ${s.n} (${fmtD(s.ini).slice(0, 5)} a ${fmtD(s.fim).slice(0, 5)})</option>`).join('')}</select></label>`;
}
const RES_MARCA = { ok: '<b style="color:#2e7d4f">✓ OK</b>', nc: '<b style="color:#b23b3b">✗ NC</b>', na: '<span style="color:#6b6e80">N/A</span>', '': '<span style="color:#9a9ab0">○ a verificar</span>' };

/* fotos do relatório: baixa da nuvem as que vieram de outro aparelho (ex.: tiradas pela equipe de campo) */
let _fotosFaltando = 0;
async function fotosRel(uid) {
  let fs = (await DB.fotosPor('uni', uid)).filter(f => !f.del && f.noRel);
  const falta = fs.filter(f => !f.blob && f.path);
  if (falta.length && navigator.onLine && ghOk()) { toast(`Baixando ${falta.length} foto(s) da nuvem para o relatório…`, 6000); for (const f of falta) await baixarFoto(f); }
  _fotosFaltando = falta.filter(f => !f.blob).length;
  if (_fotosFaltando) setTimeout(() => toast(`${_fotosFaltando} foto(s) ainda não baixada(s) neste aparelho (sem internet). Elas entram no relatório quando houver conexão.`, 5000), 400);
  return fs.filter(f => f.blob).sort((a, b) => a.data.localeCompare(b.data));
}
function blocoProjRel(p, todasFotos, sem) {
  const fotoNoPeriodo = f => f.fase === 'antes' || UI.relFotosTodas || naSemana(sem, f.data);
  const ck = chkStatus(p); const pa = UI.relPend ? pendAbertas(p) : [];
  const fsP = todasFotos.filter(f => f.projetoId === p.id && fotoNoPeriodo(f));
  const fasesHtml = Object.entries(FASES).map(([k, l]) => {
    let ff = fsP.filter(f => f.fase === k); if (!ff.length) return '';
    if (UI.relMax) ff = k === 'antes' ? ff.slice(0, UI.relMax) : ff.slice(-UI.relMax);
    return `<div class="rfase"><div class="rfl">${l}${k !== 'antes' && sem && !UI.relFotosTodas ? ' — fotos da semana' : ''} (${ff.length})</div><div class="rfotos">${ff.map(f => `<figure><img src="${urlDe(f.blob)}"><figcaption><b>${esc(p.item)} · ${esc(p.desc.length > 46 ? p.desc.slice(0, 44) + '…' : p.desc)}</b><br>${FASES[f.fase] || ''} · ${fmtDH(f.data)}${f.legenda ? '<br>' + esc(f.legenda) : ''}</figcaption></figure>`).join('')}</div></div>`;
  }).join('');
  const chkLista = UI.relChk && ck.n ? (ck.resp
    ? `<div class="rchk">${p.checklist.map(i => `<div><span>${RES_MARCA[i.res || '']}</span><span>${esc(i.txt)}${i.nota ? ` <i>(${esc(i.nota)})</i>` : ''}</span></div>`).join('')}</div>
       <div class="ck">${ck.ok ? '<b style="color:#2e7d4f">Verificação final aprovada.</b>' : `${ck.resp}/${ck.n} itens verificados${ck.nc ? ` · <b style="color:#b23b3b">${ck.nc} não conforme(s) em correção</b>` : ''}.`}${p.verifPor ? ` Verificado por ${esc(p.verifPor)}` : ''}${p.verifData ? ` em ${fmtD(p.verifData)}` : ''}</div>`
    : `<div class="ck" style="color:#6b6e80">Checklist de verificação final (${ck.n} itens) será aplicado na conclusão do projeto.</div>`) : '';
  return `<div class="rproj"><h4><span>${esc(p.item)} · ${esc(p.desc)}</span>${stTag(p)}</h4>
    <div class="ck">Avanço: <b>${pctTxt(avancoProj(p))}</b>${p.dtInicio ? ` · Início: ${fmtD(p.dtInicio)}` : ''}${p.dtConclusao ? ` · Conclusão: ${fmtD(p.dtConclusao)}` : ''}${p.upd > 1e6 ? ` · Última atualização: ${fmtTs(p.upd)}` : ''}</div>
    ${postsRelHtml(p, sem)}
    ${pa.length ? `<div class="ck"><b style="color:#b23b3b">Pendências:</b> ${pa.map(x => `<span class="ptag ptag-${x.tipo}">${esc(PEND_TIPOS[x.tipo])}</span> ${esc(x.txt)}${x.resp ? ` (${esc(x.resp)})` : ''}${x.prazo ? ` — prazo ${fmtD(x.prazo)}` : ''}`).join('<br>')}</div>` : ''}
    ${UI.relChk && ck.n && p.status === 'con' ? `<div class="rsub2">Checklist de verificação final</div>${chkLista}` : ''}
    ${UI.relFotos ? `<div class="rsub2">Registro fotográfico</div>${fasesHtml || `<div class="rsemfoto">Sem registro fotográfico ${sem && !UI.relFotosTodas ? 'nesta semana' : 'até o momento'}.</div>`}` : ''}
  </div>`;
}
async function relUnidade(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  garantirVistoria(u);
  const r = resumo(u.projetos); const sem = semanaSel(u);
  const hoje = isoDia(), ref = sem ? (sem.fim < hoje ? sem.fim : hoje) : hoje;
  const temCrono = false /* cronograma só nas obras em modo cronograma (Eleva) */ && u.inicio && u.termino, kc = cronoK(u.projetos, ref), sitU = situacao(kc.desvio);
  const todasFotos = await fotosRel(uid);
  // "antes" sempre entra como referência; durante/depois só os do período escolhido (ou todos, se UI.relFotosTodas)
  const fotoNoPeriodo = f => f.fase === 'antes' || UI.relFotosTodas || naSemana(sem, f.data);
  document.title = `BRIO - Relatório ${sem ? 'semanal' : 'de andamento'} - ${u.nome}${sem ? ' - Semana ' + sem.n : ''}`;
  let tab = '', et = null;
  u.projetos.forEach(p => {
    if (p.etapa !== et) { et = p.etapa; tab += `<tr class="et"><td colspan="${temCrono ? 8 : 6}">${esc(et)}</td></tr>`; }
    const ck = chkStatus(p), re = realAtiv(p, ref), pr = temCrono && p.pIni ? previstoAtiv(p, ref) : null;
    tab += `<tr><td>${esc(p.item)}</td><td>${esc(p.desc)}</td>${temCrono ? `<td class="c" style="font-size:8pt">${p.pIni ? `${fmtD(p.pIni).slice(0, 5)}<br>${fmtD(p.pFim).slice(0, 5)}` : '—'}</td><td class="r">${pr === null ? '—' : pctTxt(pr)}</td>` : ''}<td class="c">${stTag(p)}</td><td class="r" style="width:24mm"><b style="color:${pr !== null && re - pr < -10 && p.status !== 'can' ? '#b23b3b' : 'inherit'}">${pctTxt(re)}</b>${rbar(re)}</td>
      <td class="c">${p.status === 'can' ? '—' : ck.ok ? '<b style="color:#2e7d4f">✓ OK</b>' : ck.nc ? `<b style="color:#b23b3b">${ck.nc} NC</b>` : ck.n ? `${ck.resp}/${ck.n}` : '—'}</td><td class="c" style="font-size:8pt">${p.upd > 1e6 ? fmtTs(p.upd).replace(' ', '<br>') : '—'}</td></tr>`;
  });
  // ---- registro por projeto: situação, pendências, checklist e fotos organizadas por fase ----
  let det = ''; const semRegistro = [];
  u.projetos.forEach(p => {
    const temAlgo = postsDe(p, sem).length || pendAbertas(p).length || chkStatus(p).resp || todasFotos.some(f => f.projetoId === p.id);
    if (p.status === 'nao' && !temAlgo) { semRegistro.push(p); return; }
    if (p.status === 'can') { det += `<div class="rproj"><h4><span>${esc(p.item)} · ${esc(p.desc)}</span>${stTag(p)}</h4>${postsRelHtml(p, sem)}</div>`; return; }
    det += blocoProjRel(p, todasFotos, sem);
  });
  // ---- atualizações do período ----
  const evs = u.projetos.flatMap(p => (p.hist || []).filter(h => naSemana(sem, h.ts) && !/^(post|obs)/.test(h.tipo || '') && (UI.relPend || !/^Pendência/.test(h.txt))).map(h => ({ ...h, p }))).sort((a, b) => a.ts - b.ts);
  const concluidosSem = u.projetos.filter(p => p.status === 'con' && naSemana(sem, p.dtConclusao));
  app.innerHTML = relBarra(`/u/${encodeURIComponent(uid)}`, `${seletoresRel(u)}
    <label><input type="checkbox" ${UI.relFotos ? 'checked' : ''} onchange="UI.relFotos=this.checked;render()"> Fotos</label>
    <label><select onchange="UI.relFotosTodas=this.value==='1';render()"><option value="0" ${!UI.relFotosTodas ? 'selected' : ''}>Fotos do período</option><option value="1" ${UI.relFotosTodas ? 'selected' : ''}>Todas as fotos</option></select></label>
    <label>Por fase <select onchange="UI.relMax=+this.value;render()">${[[3, '3'], [6, '6'], [9, '9'], [0, 'todas']].map(([n, l]) => `<option value="${n}" ${UI.relMax === n ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label><input type="checkbox" ${UI.relChk ? 'checked' : ''} onchange="UI.relChk=this.checked;render()"> Checklists</label>
    <label><input type="checkbox" ${UI.relPend ? 'checked' : ''} onchange="UI.relPend=this.checked;render()"> Pendências</label>`) + `
  <div class="rel"><div class="pg">${relTopo(sem ? 'RELATÓRIO SEMANAL DE ANDAMENTO' : 'RELATÓRIO DE ANDAMENTO')}<div class="pg-in">
    <div class="rtitle">${esc(u.nome)}</div><div class="rsub"><b style="color:var(--gold)">${nomeSem(sem)}</b> · ${esc(u.marca)} · ${esc(u.proposta || '')}</div>
    <div class="rbox"><div><small>Contratante</small>${esc(u.contratante || '—')}</div><div><small>Proposta</small>${esc(u.proposta || '—')}</div><div><small>Período da obra</small>${fmtD(u.inicio)} a ${fmtD(u.termino)}</div>
      <div><small>Acompanhamento</small>${esc(u.acomp || '—')}</div><div><small>Encarregado / equipe</small>${esc(u.encarregado || '—')}</div><div><small>Responsável Brio</small>${RESPONSAVEL}</div></div>
    ${temCrono ? `<div class="rk"><div class="d"><b>${pctTxt(kc.real)}</b><small>Realizado</small></div><div><b>${pctTxt(kc.prev)}</b><small>Previsto</small></div>
      <div><b style="color:${sitU.k === 'nc' ? '#b23b3b' : sitU.k === 'at' ? '#b7791f' : '#2e7d4f'}">${ppTxt(kc.desvio)}</b><small>Desvio · ${sitU.t}</small></div>
      <div><b>${r.c.con}/${r.ativos}</b><small>Concluídos</small></div><div><b>${r.c.and}</b><small>Em andamento</small></div></div>
    ${rbar(kc.real)}
    <div class="rsec">Curva S — previsto x realizado</div>
    <div class="rcurva">${curvaS(u, ref, 760, 220)}</div>`
    : `<div class="rk"><div class="d"><b>${pctTxt(r.pct)}</b><small>Avanço físico</small></div><div><b>${r.c.con}</b><small>Concluídos</small></div><div><b>${r.c.and}</b><small>Em andamento</small></div><div><b>${r.c.nao}</b><small>Não iniciados</small></div><div><b>${r.c.can}</b><small>Cancelados</small></div></div>
    ${rbar(r.pct)}`}
    <div class="rsec">Situação dos projetos${temCrono ? ` — previsto x realizado em ${fmtD(ref)}` : ''}</div>
    <table class="rt"><thead><tr><th style="width:12mm">Item</th><th>Projeto</th>${temCrono ? '<th class="c" style="width:14mm">Previsto</th><th class="r" style="width:14mm">Prev. %</th>' : ''}<th class="c" style="width:26mm">Status</th><th class="r">Avanço</th><th class="c" style="width:18mm">Verif. final</th><th class="c" style="width:20mm">Atualizado</th></tr></thead><tbody>${tab}</tbody></table>
    ${sem ? `<div class="rsec">Nesta semana</div>
      <div class="ck">${concluidosSem.length ? `<b>${concluidosSem.length} projeto(s) concluído(s):</b> ${concluidosSem.map(p => esc(p.item + ' ' + p.desc)).join('; ')}.` : 'Nenhum projeto concluído nesta semana.'}</div>
      ${evs.length ? `<table class="rt"><thead><tr><th style="width:26mm">Data</th><th style="width:12mm">Item</th><th>Atualização</th></tr></thead><tbody>${evs.map(e => `<tr><td>${fmtTs(e.ts)}</td><td>${esc(e.p.item)}</td><td>${esc(e.txt)}<br><span style="color:#6b6e80;font-size:8pt">${esc(e.p.desc)}</span></td></tr>`).join('')}</tbody></table>` : '<div class="ck" style="color:#6b6e80">Sem atualizações registradas no período.</div>'}` : ''}
    ${UI.relPend ? tabelaPend([u], false) : ''}
    <div class="rsec">Registro por projeto${UI.relFotos ? ' — fotos antes, durante e depois' : ''}</div>${det}
    ${semRegistro.length ? `<div class="rproj"><h4><span>Projetos ainda não iniciados (${semRegistro.length})</span></h4><div class="ck">${semRegistro.map(p => `<b>${esc(p.item)}</b> ${esc(p.desc)}`).join(' · ')}</div></div>` : ''}
    ${UI.relChk && todosConcluidos(u) ? tabelaVistoria(u) : ''}
    <div class="rass"><div>${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Brio Engenharia</span></div></div>
  </div>${relRodape(esc(u.nome))}</div></div>`;
}

/* ---------- relatório semanal de obra (unidades em cronograma) ---------- */
async function relCrono(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  garantirVistoria(u);
  const hoje = isoDia(), sem = semanaSel(u);
  const ref = sem ? (sem.fim < hoje ? sem.fim : hoje) : hoje;       // situação no fim da semana (ou hoje, se a semana está em curso)
  const antes = sem ? addDia(sem.ini, -1) : null;
  const k = cronoK(u.projetos, ref), k0 = antes ? cronoK(u.projetos, antes) : null, sit = situacao(k.desvio);
  const gs = gruposCrono(u);
  const todasFotos = await fotosRel(uid);
  document.title = `BRIO - Relatório semanal de obra - ${u.nome}${sem ? ' - Semana ' + sem.n : ''}`;
  const sitTd = s => `<span class="sit sit-${s.k}">${s.t}</span>`;
  // resumo por frente de serviço
  const tabFrentes = gs.map(g => { const gk = cronoK(g.ps, ref); return `<tr><td>${esc(g.nome)}</td><td class="c">${g.ini ? `${fmtD(g.ini).slice(0, 5)} a ${fmtD(g.fim).slice(0, 5)}` : '—'}</td><td class="r">${pesoTxt(g.peso)}</td><td class="r">${pctTxt(gk.prev)}</td><td class="r" style="width:24mm">${pctTxt(gk.real)}${rbar(gk.real)}</td><td class="c">${g.peso ? sitTd(situacao(gk.desvio)) : sitTd(situacao(0, g.ps.every(p => p.status === 'con') ? { status: 'con' } : null))}</td></tr>`; }).join('');
  // cronograma (Gantt) com previsto e realizado por atividade
  let gantt = '';
  gs.forEach(g => {
    const gk = cronoK(g.ps, ref);
    if (g.ps.length > 1) gantt += `<tr class="et"><td colspan="5">${esc(g.nome)}</td><td class="r">${pctTxt(gk.prev)}</td><td class="r">${pctTxt(gk.real)}</td><td>${trilho(u, barraG(u, g.ini, g.fim, gk.real, 'grp'), ref, 'rgt')}</td></tr>`;
    g.ps.forEach(p => {
      const pr = previstoAtiv(p, ref), re = p.status === 'can' ? 0 : realAtiv(p, ref);
      gantt += `<tr class="${p.status === 'can' ? 'canc' : ''}"><td>${esc(p.item)}</td><td>${esc(p.desc)}${p.status === 'can' ? ' <i>(cancelada)</i>' : ''}</td><td class="c">${p.pIni ? fmtD(p.pIni).slice(0, 5) : '—'}</td><td class="c">${p.pFim ? fmtD(p.pFim).slice(0, 5) : '—'}</td><td class="r">${pesoTxt(p.valor)}</td><td class="r">${pctTxt(pr)}</td><td class="r"><b style="color:${re - pr < -10 && p.status !== 'can' ? '#b23b3b' : '#111143'}">${pctTxt(re)}</b></td><td>${trilho(u, barraG(u, p.pIni, p.pFim, re, re - pr < -10 ? 'atr' : ''), ref, 'rgt')}</td></tr>`;
    });
  });
  // movimento da semana e próximas atividades
  const mov = sem ? u.projetos.filter(p => p.status !== 'can').map(p => ({ p, a0: realAtiv(p, antes), a1: realAtiv(p, ref) })).filter(x => x.a1 !== x.a0) : [];
  const base = sem ? sem.fim : hoje, nx = { ini: addDia(base, 1), fim: addDia(base, 7) };
  const proximas = u.projetos.filter(p => p.status !== 'can' && avancoProj(p) < 100 && p.pIni && p.pIni <= nx.fim && p.pFim >= nx.ini);
  // registro por atividade (fotos, checklist, observações), agrupado por frente
  let det = '';
  gs.forEach(g => {
    const blocos = g.ps.filter(p => {
      const fotosP = todasFotos.some(f => f.projetoId === p.id && (UI.relFotosTodas || !sem || f.fase === 'antes' ? true : naSemana(sem, f.data)));
      const fotosPer = todasFotos.some(f => f.projetoId === p.id && (UI.relFotosTodas || naSemana(sem, f.data)));
      const mexeu = mov.some(x => x.p === p);
      return sem ? (fotosPer || mexeu || postsDe(p, sem).length || pendAbertas(p).length || (p.status === 'con' && naSemana(sem, p.dtConclusao))) : (fotosP || (p.posts || []).length || pendAbertas(p).length || p.status !== 'nao');
    }).map(p => blocoProjRel(p, todasFotos, sem)).join('');
    if (blocos) det += `<div class="rgrp">${esc(g.nome)}</div>${blocos}`;
  });
  app.innerHTML = relBarra(`/u/${encodeURIComponent(uid)}`, `${seletoresRel(u)}
    <label><input type="checkbox" ${UI.relFotos ? 'checked' : ''} onchange="UI.relFotos=this.checked;render()"> Fotos</label>
    <label><select onchange="UI.relFotosTodas=this.value==='1';render()"><option value="0" ${!UI.relFotosTodas ? 'selected' : ''}>Fotos do período</option><option value="1" ${UI.relFotosTodas ? 'selected' : ''}>Todas as fotos</option></select></label>
    <label>Por fase <select onchange="UI.relMax=+this.value;render()">${[[3, '3'], [6, '6'], [9, '9'], [0, 'todas']].map(([n, l]) => `<option value="${n}" ${UI.relMax === n ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label><input type="checkbox" ${UI.relChk ? 'checked' : ''} onchange="UI.relChk=this.checked;render()"> Checklists</label>
    <label><input type="checkbox" ${UI.relPend ? 'checked' : ''} onchange="UI.relPend=this.checked;render()"> Pendências</label>`) + `
  <div class="rel"><div class="pg">${relTopo('RELATÓRIO SEMANAL DE OBRA')}<div class="pg-in">
    <div class="rtitle">${esc(u.nome)}</div><div class="rsub"><b style="color:var(--gold)">${nomeSem(sem)}</b> · situação em ${fmtD(ref)} · ${esc(u.proposta || '')}</div>
    <div class="rbox"><div><small>Contratante</small>${esc(u.contratante || '—')}</div><div><small>Proposta</small>${esc(u.proposta || '—')}</div><div><small>Prazo da obra</small>${fmtD(u.inicio)} a ${fmtD(u.termino)}</div>
      <div><small>Acompanhamento Brio</small>${esc(u.acomp || '—')}</div><div><small>Encarregado / equipe</small>${esc(u.encarregado || '—')}</div><div><small>Responsável Brio</small>${RESPONSAVEL}</div></div>
    ${u.objeto ? `<div class="ck" style="margin:2mm 0 0"><b>Objeto:</b> ${esc(u.objeto)}</div>` : ''}
    <div class="rk"><div class="d"><b>${pctTxt(k.real)}</b><small>Realizado</small></div><div><b>${pctTxt(k.prev)}</b><small>Previsto</small></div>
      <div><b style="color:${sit.k === 'nc' ? '#b23b3b' : sit.k === 'at' ? '#b7791f' : '#2e7d4f'}">${ppTxt(k.desvio)}</b><small>Desvio · ${sit.t}</small></div>
      <div><b>${k0 ? '+' + pctTxt(Math.max(0, k.real - k0.real)) : pctTxt(k.real)}</b><small>${k0 ? 'Avanço na semana' : 'Avanço acumulado'}</small></div>
      <div><b>${Math.max(0, difDias(ref, u.termino))}</b><small>Dias até o término</small></div></div>
    <div class="rsec">Curva S — previsto x realizado</div>
    <div class="rcurva">${curvaS(u, ref, 760, 230)}</div>
    <div class="rsec">Avanço por frente de serviço</div>
    <table class="rt"><thead><tr><th>Frente de serviço</th><th class="c" style="width:24mm">Período</th><th class="r" style="width:14mm">Peso</th><th class="r" style="width:16mm">Previsto</th><th class="r">Realizado</th><th class="c" style="width:22mm">Situação</th></tr></thead><tbody>${tabFrentes}</tbody></table>
    ${sem ? `<div class="rsec">Executado na semana</div>
      ${mov.length ? `<table class="rt"><thead><tr><th style="width:13mm">Item</th><th>Atividade</th><th class="c" style="width:22mm">Início da semana</th><th class="c" style="width:20mm">Fim da semana</th><th class="r" style="width:16mm">Avanço</th></tr></thead><tbody>${mov.map(x => `<tr><td>${esc(x.p.item)}</td><td>${esc(x.p.desc)}<br><span style="color:#6b6e80;font-size:8pt">${esc(x.p.etapa)}</span></td><td class="c">${pctTxt(x.a0)}</td><td class="c"><b>${pctTxt(x.a1)}</b></td><td class="r">${x.a1 > x.a0 ? '+' : ''}${pctTxt(x.a1 - x.a0)}</td></tr>`).join('')}</tbody></table>` : '<div class="ck" style="color:#6b6e80">Nenhum avanço lançado nesta semana.</div>'}` : ''}
    <div class="rsec">Previsto para ${fmtD(nx.ini).slice(0, 5)} a ${fmtD(nx.fim).slice(0, 5)}</div>
    ${proximas.length ? `<table class="rt"><thead><tr><th style="width:13mm">Item</th><th>Atividade</th><th class="c" style="width:26mm">Período previsto</th><th class="r" style="width:18mm">Executado</th></tr></thead><tbody>${proximas.map(p => `<tr><td>${esc(p.item)}</td><td>${esc(p.desc)}<br><span style="color:#6b6e80;font-size:8pt">${esc(p.etapa)}</span></td><td class="c">${fmtD(p.pIni).slice(0, 5)} a ${fmtD(p.pFim).slice(0, 5)}</td><td class="r">${pctTxt(avancoProj(p))}</td></tr>`).join('')}</tbody></table>` : '<div class="ck" style="color:#6b6e80">Nenhuma atividade prevista para o período.</div>'}
    ${UI.relPend ? tabelaPend([u], false) : ''}
    <div class="rsec">Cronograma físico — previsto x realizado</div>
    <table class="rt rgantt"><thead><tr><th style="width:11mm">Item</th><th>Atividade</th><th class="c" style="width:10mm">Início</th><th class="c" style="width:10mm">Fim</th><th class="r" style="width:12mm">Peso</th><th class="r" style="width:11mm">Prev.</th><th class="r" style="width:11mm">Real.</th><th style="width:58mm">${escalaG(u, 'rgscale')}</th></tr></thead><tbody>${gantt}</tbody></table>
    <div class="ck" style="color:#6b6e80;font-size:7.5pt">Barra cinza: período previsto · dourado: executado · vermelho: mais de 10 p.p. abaixo do previsto · linha azul: data de referência (${fmtD(ref)}). Previsto calculado pelos dias de trabalho de cada atividade (todos os dias, exceto 25/12 e 01/01); avanço da obra ponderado pelo peso de cada atividade no valor contratado.</div>
    ${det ? `<div class="rsec">Registro fotográfico e verificações por atividade</div>${det}` : ''}
    ${UI.relChk && todosConcluidos(u) ? tabelaVistoria(u) : ''}
    <div class="rass"><div>${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Brio Engenharia</span></div></div>
  </div>${relRodape(esc(u.nome))}</div></div>`;
}

async function relGeral(app) {
  const us = unidadesOrdenadas(); const r = resumo(us.flatMap(u => u.projetos));
  const marcas = [...new Set(us.map(u => u.marca))];
  const linhaU = u => { const x = resumo(u.projetos); return `<tr><td><b>${esc(u.nome)}</b><br><span style="color:#6b6e80;font-size:8pt">${esc(u.proposta || '')}</span></td><td class="c">${esc(u.marca)}</td><td class="c">${x.ativos}</td><td class="c">${x.c.con}</td><td class="c">${x.c.and}</td><td class="c">${x.c.nao}</td><td class="c">${x.c.can}</td><td class="c">${x.chkOk}</td><td class="c">${(() => { const v = vistStatus(u); return v.ok ? '<b style="color:#2e7d4f">✓</b>' : v.nc ? `<b style="color:#b23b3b">${v.nc} NC</b>` : `${v.resp}/${v.n}`; })()}</td><td class="c" style="font-size:8pt">${ultimaAtualizacao(u.projetos) > 1e6 ? fmtTs(ultimaAtualizacao(u.projetos)).replace(' ', '<br>') : '—'}</td><td class="r" style="width:28mm"><b>${pctTxt(x.pct)}</b>${rbar(x.pct)}</td></tr>`; };
  const porMarca = marcas.map(m => { const x = resumo(us.filter(u => u.marca === m).flatMap(u => u.projetos)); return `<tr><td><b>${esc(m)}</b></td><td class="c">${us.filter(u => u.marca === m).length}</td><td class="c">${x.ativos}</td><td class="c">${x.c.con}</td><td class="c">${x.c.and}</td><td class="c">${x.c.nao}</td><td class="r" style="width:28mm"><b>${pctTxt(x.pct)}</b>${rbar(x.pct)}</td></tr>`; }).join('');
  const listas = UI.relProj ? us.map(u => `<div class="ru"><h4><span>${esc(u.nome)}</span><span>${pctTxt(resumo(u.projetos).pct)}</span></h4>
    <table class="rt"><tbody>${u.projetos.map(p => `<tr><td style="width:12mm">${esc(p.item)}</td><td>${esc(p.desc)}${(p.posts || []).length ? (x => `<br><span style="color:#6b6e80;font-size:8pt">${fmtTs(x.ts)} — ${esc(x.txt.split('\n')[0].slice(0, 160))}</span>`)([...p.posts].sort((a, b) => b.ts - a.ts)[0]) : ''}</td><td class="c" style="width:26mm">${stTag(p)}</td><td class="r" style="width:14mm">${pctTxt(avancoProj(p))}</td></tr>`).join('')}</tbody></table></div>`).join('') : '';
  const j = janelaInfo();
  app.innerHTML = relBarra(HOME_OBRAS(), `<label><input type="checkbox" ${UI.relProj ? 'checked' : ''} onchange="UI.relProj=this.checked;render()"> Lista de projetos por unidade</label>
    <label><input type="checkbox" ${UI.relPend ? 'checked' : ''} onchange="UI.relPend=this.checked;render()"> Pendências</label>`) + `
  <div class="rel"><div class="pg">${relTopo('RELATÓRIO GERAL DE ANDAMENTO')}<div class="pg-in">
    <div class="rtitle">Obras de Fim de Ano 26/27</div><div class="rsub">Situação em ${fmtD(isoDia())} · janela ${fmtD(JANELA.ini)} a ${fmtD(JANELA.fim)}${!j.antes && !j.depois ? ` · dia ${j.dia} de ${j.tot}` : ''}</div>
    <div class="rk"><div class="d"><b>${pctTxt(r.pct)}</b><small>Avanço físico geral</small></div><div><b>${us.length}</b><small>Unidades</small></div><div><b>${r.c.con}/${r.ativos}</b><small>Projetos concluídos</small></div><div><b>${r.c.and}</b><small>Em andamento</small></div><div><b>${r.c.nao}</b><small>Não iniciados</small></div></div>
    <div class="rsec">Andamento por unidade</div>
    <table class="rt"><thead><tr><th>Unidade</th><th class="c">Marca</th><th class="c">Proj.</th><th class="c">Concl.</th><th class="c">Andam.</th><th class="c">Não inic.</th><th class="c">Canc.</th><th class="c">Verif. proj.</th><th class="c">Vistoria</th><th class="c">Últ. atualiz.</th><th class="r">Avanço</th></tr></thead><tbody>${us.map(linhaU).join('')}</tbody></table>
    <div class="rsec">Resumo por marca</div>
    <table class="rt"><thead><tr><th>Marca</th><th class="c">Unidades</th><th class="c">Projetos</th><th class="c">Concl.</th><th class="c">Andam.</th><th class="c">Não inic.</th><th class="r">Avanço</th></tr></thead><tbody>${porMarca}</tbody></table>
    ${UI.relPend ? tabelaPend(us, true) : ''}
    ${listas ? `<div class="rsec">Projetos por unidade</div>${listas}` : ''}
    <div class="rass"><div>${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Brio Engenharia</span></div></div>
  </div>${relRodape('Relatório geral')}</div></div>`;
}

/* ================= CONFIGURAÇÕES / BACKUP ================= */
let _log = [];
function log(m) { _log.unshift(`${fmtDH(new Date().toISOString())}  ${m}`); _log = _log.slice(0, 40); const el = $('#synclog'); if (el) el.textContent = _log.join('\n'); }
async function telaConfig(app) {
  const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
  const persist = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false;
  const fotos = (await DB.fotosTodas()).filter(f => !f.del); const pend = fotos.filter(f => !f.synced && f.blob).length;
  app.innerHTML = topo({ titulo: 'Configurações', sub: `Versão ${APP_VERSAO}`, voltar: '/' }) + `
  <div class="wrap">
    <div class="card"><h2 class="sec" style="margin-top:0">Sincronização com o PC (GitHub privado)</h2>
      <p class="muted">Com internet, o app envia sozinho dados e fotos ao repositório privado e recebe atualizações (ex.: unidades novas). Na rua, sem sinal, tudo fica salvo no ${NOME_AP} e sobe ao reconectar.</p>
      <div class="row2"><div><label class="f">Usuário do GitHub</label><input class="i" id="c-owner" value="${esc(GH_OWNER)}" readonly style="background:#f3f2ef"></div>
      <div><label class="f">Repositório de dados</label><input class="i" id="c-repo" value="${esc(CFG.repo)}" readonly style="background:#f3f2ef"></div></div>
      <p style="margin:10px 0 0"><b>Perfil deste aparelho:</b> ${ehAdmin() ? 'Administração (vê tudo: obras, financeiro e equipe)' : `Equipe de campo · ${esc(eu().nome)} (só as obras dele e os próprios reembolsos)`}. <span class="muted">Definido automaticamente pelo token.</span></p>
      ${ehAdmin() ? `<label class="f">Seu nome (aparece nas aprovações de reembolso)</label><input class="i" id="c-nome" value="${esc(CFG.nome || '')}" placeholder="Ex.: Danilo Carvalho">` : ''}
      <label class="f">Token de acesso${CFG.token ? ` — o salvo termina em …${esc(CFG.token.slice(-4))}` : ' — nenhum salvo'}</label><input class="i" id="c-token" type="password" value="${esc(CFG.token)}" autocapitalize="off" autocorrect="off" placeholder="github_pat_…">
      <label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="c-auto" ${CFG.auto ? 'checked' : ''} style="width:22px;height:22px"> Sincronizar automaticamente quando houver internet</label>
      <div class="acts"><button class="btn" onclick="salvarCfg()">Salvar</button><button class="btn gold" onclick="salvarCfg()">Sincronizar agora</button></div>
      <p class="muted">Última sincronização: <b>${CFG.ultimaSync ? fmtDH(new Date(CFG.ultimaSync).toISOString()) : 'nunca'}</b> · fotos aguardando envio: <b>${pend}</b></p>
      <div class="log" id="synclog">${esc(_log.join('\n') || 'Sem eventos nesta sessão.')}</div>
      <div class="acts"><button class="btn lt sm" onclick="baixarTodasFotos()">Baixar fotos que estão só na nuvem</button></div>
    </div>
    <div class="card"><h2 class="sec" style="margin-top:0">Backup manual</h2>
      <p class="muted">Arquivo ZIP com todos os dados e fotos (pastas por unidade e projeto). Guarde no app Arquivos / OneDrive.</p>
      <div class="acts"><button class="btn" onclick="exportarBackup()">Exportar backup (ZIP)</button><button class="btn lt" onclick="$('#file-import').click()">Importar backup / dados</button></div>
    </div>
    <div class="card"><h2 class="sec" style="margin-top:0">Armazenamento deste aparelho (${NOME_AP})</h2>
      <p>${S.unidades.length} unidades · ${S.unidades.reduce((a, u) => a + u.projetos.length, 0)} projetos · ${fotos.length} fotos${est ? ` · usando ${(est.usage / 1048576).toFixed(0)} MB de ${(est.quota / 1048576 / 1024).toFixed(1)} GB` : ''}</p>
      <p class="muted">Armazenamento persistente: <b>${persist ? 'sim' : 'não confirmado'}</b>. Abra o app pela tela de início (não pelo Safari) para os dados ficarem no app instalado.</p>
    </div>
  </div>`;
}
async function salvarCfg() {
  CFG.owner = GH_OWNER; CFG.token = $('#c-token').value.replace(/\s+/g, ''); CFG.auto = $('#c-auto').checked; if ($('#c-nome')) CFG.nome = $('#c-nome').value.trim();
  if (!CFG.owner || !CFG.repo) return toast('Preencha o usuário do GitHub e o repositório de dados.');
  if (!CFG.token) return toast('Cole o token de acesso (começa com github_pat_).');
  if (!/^(github_pat_|ghp_)\w+$/.test(CFG.token)) return toast('O token parece incompleto: copie o código inteiro, começando por github_pat_.', 4500);
  if (navigator.onLine) { // o token define o perfil: administração ou equipe de campo
    const antes = CFG.repo;
    try { if (!await detectarPerfil()) return toast('Este token não abre nenhum repositório da Brio. Confira se copiou o token certo.', 4500); }
    catch (e) { return toast('Falha: ' + e.message, 4500); }
    if (CFG.repo !== antes && !ehAdmin()) await limparAparelho();
  }
  await DB.put('cfg', CFG); log(`Token salvo: termina em …${CFG.token.slice(-4)} · perfil: ${ehAdmin() ? 'administração' : 'equipe de campo'}`); toast('Configuração salva. Sincronizando…'); render(); syncAgora(true);
}

/* ---------------- ZIP (sem compressão) ---------------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipar(entradas) { // [{nome, dados:Uint8Array}]
  const enc = new TextEncoder(); const partes = [], central = []; let off = 0;
  for (const e of entradas) {
    const nm = enc.encode(e.nome), d = e.dados, crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
    h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
    partes.push(h.buffer, nm, d);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    central.push(c.buffer, nm); off += 30 + nm.length + d.length;
  }
  const tamC = central.reduce((a, b) => a + (b.byteLength ?? b.length), 0);
  const fim = new DataView(new ArrayBuffer(22)); fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, entradas.length, true); fim.setUint16(10, entradas.length, true);
  fim.setUint32(12, tamC, true); fim.setUint32(16, off, true);
  return new Blob([...partes, ...central, fim.buffer], { type: 'application/zip' });
}
function deszipar(buf) { // só arquivos "stored" (gerados por este app)
  const dv = new DataView(buf), dec = new TextDecoder(); const out = {}; let p = 0;
  while (p + 30 <= buf.byteLength && dv.getUint32(p, true) === 0x04034b50) {
    const tam = dv.getUint32(p + 18, true), nl = dv.getUint16(p + 26, true), xl = dv.getUint16(p + 28, true);
    const nome = dec.decode(new Uint8Array(buf, p + 30, nl)); const ini = p + 30 + nl + xl;
    out[nome] = new Uint8Array(buf.slice(ini, ini + tam)); p = ini + tam;
  }
  return out;
}
async function baixarBlob(blob, nome) {
  const file = new File([blob], nome, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: nome }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
async function entradasFotos(fotos) {
  const ent = [];
  for (const f of fotos) { if (!f.blob) continue; ent.push({ nome: f.path, dados: new Uint8Array(await f.blob.arrayBuffer()) }); }
  return ent;
}
async function exportarZipUnidade(uid) {
  const u = unidade(uid); const fotos = (await DB.fotosPor('uni', uid)).filter(f => !f.del && f.blob);
  if (!fotos.length) return toast('Sem fotos nesta unidade.');
  toast('Montando ZIP…', 6000);
  const ent = (await entradasFotos(fotos)).map(e => ({ ...e, nome: e.nome.split('/').slice(2).join('/') }));
  await baixarBlob(zipar(ent), `Fotos - ${nomeArq(u.nome)} - ${isoDia()}.zip`);
}
function metaFotos(fotos) { return fotos.map(({ blob, thumb, ...m }) => m); }
async function exportarBackup() {
  toast('Montando backup…', 8000);
  const fotos = await DB.fotosTodas();
  const dados = { ...S, fotos: metaFotos(fotos), exportado: new Date().toISOString() };
  const ent = [{ nome: 'dados/obras.json', dados: new TextEncoder().encode(JSON.stringify(dados, null, 1)) }, ...await entradasFotos(fotos.filter(f => !f.del))];
  await baixarBlob(zipar(ent), `Brio Obras - backup ${isoDia()}.zip`);
}
async function importarArquivo(file) {
  try {
    const buf = await file.arrayBuffer(); let dados, arquivos = {};
    if (file.name.toLowerCase().endsWith('.json')) dados = JSON.parse(new TextDecoder().decode(buf));
    else { arquivos = deszipar(buf); const j = arquivos['dados/obras.json']; if (!j) throw new Error('backup sem dados/obras.json'); dados = JSON.parse(new TextDecoder().decode(j)); }
    if (!confirm(`Importar ${dados.unidades?.length || 0} unidade(s)? Os dados serão MESCLADOS com os deste aparelho (vale a alteração mais recente de cada projeto).`)) return;
    S = mesclar(S, dados);
    for (const m of dados.fotos || []) {
      const loc = await DB.fotoGet(m.id); const bytes = arquivos[m.path];
      if (loc && (loc.upd || 0) >= (m.upd || 0)) continue;
      const f = { ...(loc || {}), ...m, synced: !!m.remoto || !!loc?.synced };
      if (bytes && !m.del) { f.blob = new Blob([bytes], { type: 'image/jpeg' }); f.thumb = await miniatura(f.blob); }
      await DB.fotoPut(f);
    }
    S.alterado = agora(); await DB.put('state', S); toast('Importação concluída.'); syncAgendar(2000); render();
  } catch (e) { alert('Não foi possível importar: ' + e.message); }
}
async function miniatura(blob) {
  const im = await carregarImg(blob); const k = 360 / Math.max(im.naturalWidth, im.naturalHeight);
  const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return canvasBlob(c, 0.7);
}

/* ---------------- mesclagem (vale a alteração mais recente) ---------------- */
function mesclar(local, remoto) {
  const rem = [...(local.removidos || []), ...(remoto.removidos || [])];
  const removidoEm = id => Math.max(0, ...rem.filter(r => r.id === id).map(r => r.ts));
  const porId = new Map();
  for (const u of [...(local.unidades || [])]) porId.set(u.id, JSON.parse(JSON.stringify(u)));
  for (const ru of remoto.unidades || []) {
    const lu = porId.get(ru.id);
    if (!lu) { porId.set(ru.id, JSON.parse(JSON.stringify(ru))); continue; }
    const base = (ru.upd || 0) > (lu.upd || 0) ? { ...lu, ...ru, projetos: lu.projetos } : lu;
    const pm = new Map(lu.projetos.map(p => [p.id, p]));
    for (const rp of ru.projetos || []) { const lp = pm.get(rp.id); if (!lp || (rp.upd || 0) > (lp.upd || 0)) pm.set(rp.id, rp); }
    base.projetos = [...pm.values()].sort((a, b) => String(a.item).localeCompare(String(b.item), 'pt', { numeric: true }));
    porId.set(ru.id, base);
  }
  const unidades = [...porId.values()].filter(u => removidoEm(u.id) <= (u.upd || 0) || !removidoEm(u.id))
    .map(u => ({ ...u, projetos: u.projetos.filter(p => { const t = removidoEm(p.id); return !t || t < (p.upd || 0); }) }));
  const vistos = new Set(); const removidos = rem.filter(r => { const k = r.id + r.ts; if (vistos.has(k)) return false; vistos.add(k); return true; });
  const eqR = (remoto.equipeUpd || 0) > (local.equipeUpd || 0);
  return { schema: 1, unidades, removidos, alterado: Math.max(local.alterado || 0, remoto.alterado || 0), reembolsos: mesclarLista(local.reembolsos, remoto.reembolsos),
    equipe: eqR ? remoto.equipe : local.equipe, equipeUpd: Math.max(local.equipeUpd || 0, remoto.equipeUpd || 0), eu: remoto.eu || local.eu, aviso: remoto.aviso || local.aviso };
}

/* ================= SINCRONIZAÇÃO (GitHub) ================= */
const ARQ_DADOS = 'dados/obras.json';
const b64deBytes = bytes => { let s = ''; const CH = 0x8000; for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(s); };
const bytesDeB64 = b64 => { const s = atob(b64.replace(/\s/g, '')); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
const encPath = p => p.split('/').map(encodeURIComponent).join('/');
function ghOk() { return CFG.owner && CFG.repo && CFG.token; }
async function gh(metodo, caminho, corpo, accept, repo) {
  const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(CFG.owner)}/${encodeURIComponent(repo || CFG.repo)}/contents/${encPath(caminho)}${metodo === 'GET' ? `?ref=${encodeURIComponent(CFG.branch || 'main')}&t=${agora()}` : ''}`, {
    method: metodo, cache: 'no-store',
    headers: { Authorization: `Bearer ${CFG.token}`, Accept: accept || 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    body: corpo ? JSON.stringify({ branch: CFG.branch || 'main', ...corpo }) : undefined,
  });
  return r;
}
async function ghLerJson(caminho, repo) {
  const r = await gh('GET', caminho, null, null, repo);
  if (r.status === 404) return { sha: null, dados: null };
  if (!r.ok) throw new Error(`GitHub ${r.status}: ${(await r.text()).slice(0, 140)}`);
  const j = await r.json(); let bytes;
  if (j.content) bytes = bytesDeB64(j.content);
  else { const rr = await gh('GET', caminho, null, 'application/vnd.github.raw', repo); bytes = new Uint8Array(await rr.arrayBuffer()); }
  return { sha: j.sha, dados: JSON.parse(new TextDecoder().decode(bytes)) };
}
async function ghGravar(caminho, bytes, msg, sha, repo) {
  const r = await gh('PUT', caminho, { message: msg, content: b64deBytes(bytes), ...(sha ? { sha } : {}) }, null, repo);
  if (!r.ok) { const e = new Error(`GitHub ${r.status}`); e.status = r.status; e.txt = await r.text(); throw e; }
  return (await r.json()).content.sha;
}
async function ghShaDe(caminho) { const r = await gh('GET', caminho); if (!r.ok) return null; return (await r.json()).sha; }

let _sync = { rodando: false, erro: '', timer: null };
function syncAgendar(ms) { if (!CFG.auto || !ghOk()) { atualizarSelo(); return; } clearTimeout(_sync.timer); _sync.timer = setTimeout(() => syncAgora(false), ms); atualizarSelo(); }
function atualizarSelo() {
  const el = $('#selo-sync'); if (!el) return; const sp = el.querySelector('span');
  el.className = 'sync';
  if (!ghOk()) { el.classList.add('off'); sp.textContent = 'Só no ' + NOME_AP; return; }
  if (_sync.rodando) { el.classList.add('run'); sp.textContent = 'Sincronizando…'; return; }
  if (!navigator.onLine) { el.classList.add('off'); sp.textContent = 'Offline · salvo no ' + NOME_AP; return; }
  if (_sync.erro) { el.classList.add('err'); sp.textContent = 'Erro na sincronização'; return; }
  if ((S.alterado || 0) > (CFG.ultimaSync || 0)) { el.classList.add('pend'); sp.textContent = 'Alterações a enviar'; return; }
  el.classList.add('ok'); sp.textContent = CFG.ultimaSync ? `Sincronizado ${fmtDH(new Date(CFG.ultimaSync).toISOString()).slice(0, 16)}` : 'Sincronizado';
}
async function syncAgora(manual) {
  if (!ghOk()) { if (manual) { toast('Configure a sincronização primeiro.'); ir('/config'); } return; }
  if (!navigator.onLine) { if (manual) toast('Sem internet agora — os dados ficam salvos no ' + NOME_AP + '.'); atualizarSelo(); return; }
  if (_sync.rodando) return;
  _sync.rodando = true; _sync.erro = ''; atualizarSelo();
  try {
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      try { await syncCiclo(); break; }
      catch (e) { if (e.status === 409 || e.status === 422) { log('Conflito de versão, tentando de novo…'); continue; } throw e; }
    }
    CFG.ultimaSync = agora(); await DB.put('cfg', CFG);
    if (manual) toast('Sincronizado com sucesso.');
  } catch (e) {
    console.error(e); _sync.erro = e.message; log('ERRO: ' + e.message + (e.txt ? ' ' + e.txt.slice(0, 120) : ''));
    if (manual) toast('Falha ao sincronizar: ' + e.message, 4000);
  } finally { _sync.rodando = false; atualizarSelo(); }
}
async function verificarAcesso(jaDetectou) {
  const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(CFG.owner)}/${encodeURIComponent(CFG.repo)}`, { cache: 'no-store', headers: { Authorization: `Bearer ${CFG.token}`, Accept: 'application/vnd.github+json' } });
  if (r.status === 401) throw new Error('token inválido ou vencido. Gere um novo token na conta danilocarvalho-Brio e cole em Ajustes.');
  if (r.status === 404 && !jaDetectou) { // o token é de outro perfil (ex.: equipe de campo): ajusta o aparelho
    const antes = CFG.repo;
    if (await detectarPerfil() && CFG.repo !== antes) { if (!ehAdmin()) await limparAparelho(); await DB.put('cfg', CFG); log(`Perfil do aparelho: ${ehAdmin() ? 'administração' : 'equipe de campo'}.`); return verificarAcesso(true); }
  }
  if (r.status === 404) throw new Error(`este token não tem acesso a ${CFG.owner}/${CFG.repo}. Confira o usuário e o repositório e use o token da conta Brio (não o da conta pessoal).`);
  if (!r.ok) throw new Error(`GitHub ${r.status} ao verificar o acesso.`);
  const j = await r.json();
  if (j.permissions && !j.permissions.push) throw new Error('o token só tem permissão de leitura. Ele precisa de Contents: Read and write.');
}
async function syncCiclo() {
  await verificarAcesso();
  log('Lendo dados da nuvem…');
  const { sha, dados } = await ghLerJson(ARQ_DADOS);
  const antes = JSON.stringify(S.unidades), canonRb = JSON.stringify(S.reembolsos || []);
  if (dados) S = mesclar(S, dados);
  // equipe de campo: o conjunto de obras é definido pela administração (obra retirada some do aparelho)
  if (dados && !ehAdmin() && dados.eu) { const ids = new Set((dados.unidades || []).map(u => u.id)); S.unidades = S.unidades.filter(u => ids.has(u.id)); }
  // fotos: aplica metadados remotos
  const locais = await DB.fotosTodas(); const mapa = new Map(locais.map(f => [f.id, f]));
  for (const m of (dados && dados.fotos) || []) {
    const l = mapa.get(m.id);
    if (!l) { if (!m.del) { const f = { ...m, blob: null, thumb: null, synced: true, remoto: true }; await DB.fotoPut(f); mapa.set(f.id, f); } continue; }
    if ((m.upd || 0) > (l.upd || 0)) { const f = { ...l, legenda: m.legenda, fase: m.fase, noRel: m.noRel, upd: m.upd, del: m.del || l.del }; if (f.del) { f.blob = null; f.thumb = null; } await DB.fotoPut(f); mapa.set(f.id, f); }
  }
  // envia fotos novas
  const novas = [...mapa.values()].filter(f => f.blob && !f.synced && !f.del);
  let n = 0;
  for (const f of novas) {
    log(`Enviando foto ${++n}/${novas.length}…`); atualizarSelo();
    try { await ghGravar(f.path, new Uint8Array(await f.blob.arrayBuffer()), `foto ${f.path}`); }
    catch (e) { if (e.status !== 422) throw e; } // 422 = já existe (envio anterior interrompido)
    f.synced = true; f.remoto = true; await DB.fotoPut(f);
  }
  // apaga na nuvem as fotos excluídas
  for (const f of [...mapa.values()].filter(f => f.del && f.remoto && !f.apagadaNuvem)) {
    const s = await ghShaDe(f.path);
    if (s) { const r = await gh('DELETE', f.path, { message: `remove ${f.path}`, sha: s }); if (!r.ok && r.status !== 404) throw new Error('GitHub ' + r.status); }
    f.apagadaNuvem = true; await DB.fotoPut(f);
  }
  // grava dados mesclados
  const todas = [...mapa.values()];
  const saida = { ...S, unidades: ordId(S.unidades), reembolsos: ordId(S.reembolsos), fotos: metaFotos(todas).map(({ synced, apagadaNuvem, ...m }) => ({ ...m, remoto: true })), atualizadoEm: new Date().toISOString(), origem: NOME_AP };
  const novo = JSON.stringify(saida, null, 1);
  const mudouNuvem = !dados || canon(dados) !== canon(S) || JSON.stringify((dados.fotos || []).map(f => f.id + f.upd).sort()) !== JSON.stringify(saida.fotos.map(f => f.id + f.upd).sort());
  if (mudouNuvem) { log('Gravando dados na nuvem…'); await ghGravar(ARQ_DADOS, new TextEncoder().encode(novo), `${NOME_AP} ${new Date().toLocaleString('pt-BR')}`, sha); }
  await DB.put('state', S);
  // administração: troca dados com o repositório de cada pessoa da equipe de campo
  let daEquipe = false;
  if (ehAdmin()) for (const a of (S.equipe || [])) {
    try { if (await syncAcomp(a)) daEquipe = true; } catch (e) { log(`ERRO com ${a.nome}: ${e.message}`); }
  }
  await avisarReembolsos();
  if (daEquipe) { S.alterado = agora(); await DB.put('state', S); log('Recebidos lançamentos da equipe de campo.'); setTimeout(() => syncAgora(false), 2500); }
  log(`OK · ${novas.length} foto(s) enviada(s)${antes !== JSON.stringify(S.unidades) ? ' · recebidas atualizações' : ''}`);
  if ((daEquipe || antes !== JSON.stringify(S.unidades) || canonRb !== JSON.stringify(S.reembolsos || [])) && !location.hash.startsWith('#/p/') && !$('#modal-root').innerHTML) render();
}
async function baixarFoto(f) {
  if (!ghOk() || !navigator.onLine) return false;
  try {
    const r = await gh('GET', f.path, null, 'application/vnd.github.raw', f.repo); if (!r.ok) return false;
    f.blob = new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }); f.thumb = await miniatura(f.blob); await DB.fotoPut(f); return true;
  } catch { return false; }
}
async function baixarTodasFotos() {
  const fs = (await DB.fotosTodas()).filter(f => !f.del && !f.blob && f.path);
  if (!fs.length) return toast('Todas as fotos já estão neste aparelho.');
  let n = 0; for (const f of fs) { if (await baixarFoto(f)) n++; log(`Baixadas ${n}/${fs.length}`); }
  toast(`${n} foto(s) baixada(s).`); render();
}

/* ================= INICIALIZAÇÃO ================= */
/* ================= BRIO: PERFIS · INÍCIO · FINANCEIRO · EQUIPE · REEMBOLSOS =================
   Perfis: admin (Danilo e financeiro: veem tudo) · acomp (equipe de campo: só as obras dela, sem valores, e os próprios reembolsos).
   A separação é real, não só visual: cada pessoa da equipe tem um repositório privado próprio (brio-acomp-<id>) e um token
   que só abre esse repositório. O app da administração copia para lá apenas as unidades da pessoa e recebe de volta o que
   ela lançou (avanços, fotos, observações, reembolsos). Os dados da Brio nunca chegam ao aparelho dela. */
Object.assign(ICO, {
  obra: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/></svg>',
  fin: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/></svg>',
  equipe: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.2 4.3 1.9 5 5.4"/></svg>',
  recibo: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>',
});
const ehAdmin = () => CFG.perfil !== 'acomp';
const HOME_OBRAS = () => ehAdmin() ? '/fda' : '/';
const repoAcomp = id => 'brio-acomp-' + id;
const CATS = { ali: 'Alimentação', desl: 'Deslocamento', frete: 'Frete', mat: 'Material', mo: 'Mão de obra' };
const CATS_CURTO = { ali: 'Alimentação', desl: 'Deslocamento', frete: 'Frete', mat: 'Material', mo: 'Mão de obra' };
const RB_ST = { pend: 'Aguardando aprovação', apr: 'Aprovado · a pagar', rec: 'Recusado', pago: 'Pago' };
const brl = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numBR = s => { s = String(s || '').replace(/[R$\s]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const n = parseFloat(s); return isFinite(n) ? Math.round(n * 100) / 100 : 0; };
const iniciais = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() || 'EQ';
const rbs = () => (S.reembolsos || []).filter(r => !r.del);
const soma = ls => ls.reduce((a, r) => a + (+r.valor || 0), 0);
const nomeUnidade = id => { const u = unidade(id); return u ? u.nome.replace(/ \(Infantil\)/, '') : '—'; };
const eu = () => S.eu || { id: CFG.pessoaId || '', nome: 'Equipe de campo' };
const mesDe = d => String(d || '').slice(0, 7);
const nomeMes = m => { if (!m) return 'Todos os meses'; const [a, b] = m.split('-'); return `${['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+b - 1]} de ${a}`; };
const ordId = ls => [...(ls || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
const canon = o => JSON.stringify([ordId(o.unidades), [...(o.removidos || [])].map(r => r.id + ':' + r.ts).sort(), ordId(o.reembolsos), o.equipe || null, o.equipeUpd || 0, o.eu || null]);
const rbTag = r => `<span class="rbst rb-${r.status}">${RB_ST[r.status] || r.status}</span>`;
const nomePessoa = id => ((S.equipe || []).find(a => a.id === id) || {}).nome || ((S.reembolsos || []).find(r => r.pessoaId === id) || {}).pessoaNome || id;
function navLado(rota) {
  const on = c => c ? 'class="on"' : '', npr = ehAdmin() ? rbs().filter(r => r.status === 'pend').length : 0;
  const pend = `<a href="#${HOME_OBRAS()}" onclick="setTimeout(()=>{const e=document.getElementById('sec-pend');e&&e.scrollIntoView({behavior:'smooth'})},250)">${ICO.alerta} Pendências</a>`;
  return ehAdmin() ? `<a href="#/" ${on(!rota)}>${ICO.home} Início</a><a href="#/fda" ${on(rota === 'fda')}>${ICO.obra} Obras fim de ano</a>${pend}<a href="#/fin" ${on(rota === 'fin')}>${ICO.fin} Financeiro${npr ? `<em class="nb">${npr}</em>` : ''}</a><a href="#/equipe" ${on(rota === 'equipe')}>${ICO.equipe} Equipe de campo</a><a href="#/rel/geral">${ICO.doc} Relatório geral</a><a href="#/config" ${on(rota === 'config')}>${ICO.gear} Configurações</a>`
    : `<a href="#/" ${on(!rota)}>${ICO.obra} Minhas obras</a>${pend}<a href="#/reemb" ${on(rota === 'reemb')}>${ICO.recibo} Reembolsos</a><a href="#/config" ${on(rota === 'config')}>${ICO.gear} Configurações</a>`;
}
function navBarra(rota) {
  const b = (on, acao, ico, txt) => `<button class="${on ? 'on' : ''}" onclick="${acao}">${ico}<span>${txt}</span></button>`, npr = ehAdmin() ? rbs().filter(r => r.status === 'pend').length : 0;
  return ehAdmin() ? b(!rota, "ir('/')", ICO.home, 'Início') + b(rota === 'fda', "ir('/fda')", ICO.obra, 'Obras') + b(rota === 'fin', "ir('/fin')", ICO.fin, 'Financeiro' + (npr ? ` (${npr})` : '')) + b(false, 'syncAgora(true)', ICO.sync, 'Sincronizar') + b(rota === 'config', "ir('/config')", ICO.gear, 'Ajustes')
    : b(!rota, "ir('/')", ICO.obra, 'Obras') + b(rota === 'reemb', "ir('/reemb')", ICO.recibo, 'Reembolsos') + b(false, 'modalReembolso()', ICO.plus, 'Novo gasto') + b(false, 'syncAgora(true)', ICO.sync, 'Sincronizar') + b(rota === 'config', "ir('/config')", ICO.gear, 'Ajustes');
}
function mesclarLista(a = [], b = []) { const m = new Map(); [...a, ...b].forEach(x => { const y = m.get(x.id); if (!y || (x.upd || 0) > (y.upd || 0)) m.set(x.id, x); }); return [...m.values()]; }

/* ---------- perfil pelo token: o token da administração abre brio-obras-dados; o da equipe, só brio-acomp-<id> ---------- */
async function detectarPerfil() {
  const h = { Authorization: `Bearer ${CFG.token}`, Accept: 'application/vnd.github+json' };
  const r = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}`, { cache: 'no-store', headers: h });
  if (r.status === 401) throw new Error('token inválido ou vencido. Gere um novo e cole aqui.');
  if (r.ok) { CFG.perfil = 'admin'; CFG.repo = GH_REPO; CFG.pessoaId = ''; return true; }
  const l = await fetch('https://api.github.com/user/repos?per_page=100', { cache: 'no-store', headers: h });
  const repos = l.ok ? await l.json() : [];
  const a = repos.find(x => x.owner && x.owner.login.toLowerCase() === GH_OWNER.toLowerCase() && /^brio-acomp-/.test(x.name));
  if (!a) return false;
  CFG.perfil = 'acomp'; CFG.pessoaId = a.name.replace(/^brio-acomp-/, ''); CFG.repo = a.name; return true;
}
async function limparAparelho() {
  S = { schema: 1, unidades: [], removidos: [], alterado: 0 }; CFG.ultimaSync = 0;
  await DB.tx('fotos', 'readwrite', s => s.clear()); await DB.put('state', S);
}

/* ---------- sincroniza o repositório de cada pessoa da equipe (só no app da administração) ---------- */
let _eqInfo = {};
async function syncAcomp(a) {
  const repo = repoAcomp(a.id), ids = new Set(a.unidades || []);
  for (let t = 0; t < 3; t++) {
    try {
      const { sha, dados } = await ghLerJson(ARQ_DADOS, repo);
      let mudouAqui = false;
      if (dados) {
        const antes = canon({ unidades: S.unidades, reembolsos: S.reembolsos });
        const m = mesclar({ unidades: S.unidades.filter(u => ids.has(u.id)), removidos: S.removidos || [], reembolsos: S.reembolsos || [] },
          { unidades: (dados.unidades || []).filter(u => ids.has(u.id)), removidos: dados.removidos || [], reembolsos: (dados.reembolsos || []).filter(r => r.pessoaId === a.id) });
        const mapa = new Map(m.unidades.map(u => [u.id, u]));
        S.unidades = S.unidades.map(u => mapa.get(u.id) || u); S.removidos = m.removidos; S.reembolsos = m.reembolsos;
        for (const f of dados.fotos || []) { // fotos e comprovantes que a pessoa enviou ficam no repositório dela
          const l = await DB.fotoGet(f.id);
          if (!l) { if (!f.del) await DB.fotoPut({ ...f, blob: null, thumb: null, synced: true, remoto: true, repo }); }
          else if ((f.upd || 0) > (l.upd || 0)) await DB.fotoPut({ ...l, legenda: f.legenda, fase: f.fase, noRel: f.noRel, upd: f.upd, del: f.del || l.del, repo });
        }
        mudouAqui = antes !== canon({ unidades: S.unidades, reembolsos: S.reembolsos });
      }
      const saida = { schema: 1, eu: { id: a.id, nome: a.nome, email: a.email || '', ...(S.aviso && S.aviso.topico ? { aviso: S.aviso.topico } : {}) }, unidades: ordId(S.unidades.filter(u => ids.has(u.id))),
        removidos: (S.removidos || []).filter(x => [...ids].some(i => String(x.id).startsWith(i))), reembolsos: ordId((S.reembolsos || []).filter(r => r.pessoaId === a.id)),
        fotos: (dados && dados.fotos) || [], atualizadoEm: new Date().toISOString(), origem: 'Brio · administração', alterado: agora() };
      if (!dados || canon(dados) !== canon(saida)) { log(`Enviando obras e decisões para ${a.nome}…`); await ghGravar(ARQ_DADOS, new TextEncoder().encode(JSON.stringify(saida, null, 1)), `Brio ${new Date().toLocaleString('pt-BR')}`, sha, repo); }
      _eqInfo[a.id] = { ok: true, ts: agora(), dele: dados && dados.origem !== 'Brio · administração' ? dados.atualizadoEm : (_eqInfo[a.id] || {}).dele };
      return mudouAqui;
    } catch (e) {
      if ((e.status === 409 || e.status === 422) && t < 2) continue;
      _eqInfo[a.id] = { ok: false, ts: agora(), erro: e.message }; throw e;
    }
  }
}

/* ---------- aviso no celular (app ntfy) quando a equipe envia reembolso: só depois que o pedido já está na nuvem ----------
   O canal (tópico) fica nos dados privados, não no código público. A mensagem não leva valores. */
async function avisarReembolsos() {
  const top = S.eu && S.eu.aviso; if (ehAdmin() || !top) return;
  const novos = rbs().filter(r => r.pessoaId === eu().id && r.status === 'pend' && !r.avisado); if (!novos.length) return;
  try {
    const r = await fetch('https://ntfy.sh/' + encodeURIComponent(top), { method: 'POST', body: `${eu().nome} enviou ${novos.length === 1 ? '1 pedido' : novos.length + ' pedidos'} de reembolso para aprovação.`,
      headers: { Title: 'Brio - novo pedido de reembolso', Tags: 'receipt', Priority: 'high', Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/fin' } });
    if (r.ok) { novos.forEach(x => { x.avisado = true; }); await DB.put('state', S); log('Financeiro avisado do novo pedido.'); }
  } catch (e) { log('Aviso ao financeiro não enviado agora (vai na próxima sincronização).'); }
}

/* ================= TELA: INÍCIO (administração) ================= */
async function telaInicio(app) {
  const us = unidadesOrdenadas(), hoje = isoDia(); const r = resumo(us.flatMap(u => u.projetos));
  const npend = us.reduce((a, u) => a + u.projetos.reduce((b, p) => b + pendAbertas(p).length, 0), 0);
  const j = janelaInfo(); const jTxt = j.antes ? `Início em ${1 - j.dia} dia(s) · ${fmtD(JANELA.ini)}` : j.depois ? `Janela encerrada em ${fmtD(JANELA.fim)}` : `Dia ${j.dia} de ${j.tot} da janela`;
  const rs = rbs(), aAprovar = rs.filter(x => x.status === 'pend'), aPagar = rs.filter(x => x.status === 'apr');
  const mes = mesDe(hoje), pagosMes = rs.filter(x => x.status === 'pago' && mesDe(x.pagoEm) === mes);
  const custoMes = rs.filter(x => (x.status === 'apr' || x.status === 'pago') && mesDe(x.data) === mes);
  const atencao = us.map(u => { const k = ehCrono(u) || false /* cronograma só nas obras em modo cronograma (Eleva) */ ? cronoK(u.projetos, hoje) : null; const np = u.projetos.reduce((b, p) => b + pendAbertas(p).length, 0); return { u, k, np, atr: k && k.desvio < -10 }; }).filter(x => x.atr || x.np);
  const eq = S.equipe || [];
  app.innerHTML = topo({ titulo: 'Brio Engenharia', sub: `Visão geral · ${fmtD(hoje)}`, acoes: `<button class="ico" onclick="ir('/config')">${ICO.gear}</button>` }) + `
  <div class="wrap">
    ${!S.unidades.length ? `<div class="card vazio"><b>Nenhum dado neste aparelho ainda.</b><br><br>Configure a sincronização para receber as obras.<br><br><button class="btn" onclick="ir('/config')">${ICO.gear} Abrir configurações</button></div>` : ''}
    <div class="kpis">
      <div class="kpi dest" onclick="ir('/fda')"><small>Avanço · fim de ano</small><b>${pctTxt(r.pct)}</b></div>
      <div class="kpi" onclick="ir('/fda')"><small>Obras ativas</small><b>${us.length}</b></div>
      <div class="kpi" onclick="ir('/fda');setTimeout(()=>{const e=document.getElementById('sec-pend');e&&e.scrollIntoView({behavior:'smooth'})},300)"><small>Pendências abertas</small><b style="${npend ? 'color:var(--can)' : ''}">${npend}</b></div>
      <div class="kpi" onclick="ir('/fin')"><small>Reembolsos a aprovar</small><b style="${aAprovar.length ? 'color:var(--and)' : ''}">${aAprovar.length}</b><span class="kv">${brl(soma(aAprovar))}</span></div>
    </div>
    <h2 class="sec">Áreas</h2>
    <div class="mods">
      <a class="mod" href="#/fda"><i>${ICO.obra}</i><div><b>Obras de Fim de Ano 26/27</b><span>${us.length} unidades · ${r.c.con}/${r.ativos} projetos concluídos</span>
        <div class="bar"><span style="width:${r.pct}%"></span></div><span>${esc(jTxt)} · ${npend} pendência(s)</span></div><em>›</em></a>
      <a class="mod" href="#/fin"><i>${ICO.fin}</i><div><b>Financeiro</b><span>Reembolsos a aprovar: <b>${aAprovar.length}</b> · ${brl(soma(aAprovar))}</span>
        <span>Aprovados a pagar: <b>${brl(soma(aPagar))}</b> · pagos em ${nomeMes(mes).split(' ')[0]}: <b>${brl(soma(pagosMes))}</b></span><span>Custos de campo no mês: <b>${brl(soma(custoMes))}</b></span></div><em>›</em></a>
      <a class="mod" href="#/equipe"><i>${ICO.equipe}</i><div><b>Equipe de campo</b>${eq.length ? eq.map(a => `<span>${esc(a.nome)} · ${(a.unidades || []).length} obra(s)${rs.filter(x => x.pessoaId === a.id && x.status === 'pend').length ? ` · <b style="color:var(--and)">${rs.filter(x => x.pessoaId === a.id && x.status === 'pend').length} reembolso(s) a aprovar</b>` : ''}</span>`).join('') : '<span>Ninguém cadastrado ainda.</span>'}</div><em>›</em></a>
      <a class="mod" href="#/rel/geral"><i>${ICO.doc}</i><div><b>Relatório geral</b><span>Andamento de todas as unidades, pendências e projetos (PDF).</span></div><em>›</em></a>
    </div>
    <h2 class="sec">Precisa de atenção</h2>
    ${atencao.length ? `<div class="card hist">${atencao.map(x => `<div><b>${x.atr ? `<span class="nc-badge">Atrasada</span><br>${ppTxt(x.k.desvio)}` : `${x.np} pendência(s)`}</b><span><a href="#/u/${encodeURIComponent(x.u.id)}"><b>${esc(x.u.nome)}</b></a> · ${esc(x.u.acomp || '')}<br>${x.atr ? `Previsto ${pctTxt(x.k.prev)} · realizado ${pctTxt(x.k.real)}` : ''}${x.atr && x.np ? ' · ' : ''}${x.np ? `${x.np} pendência(s) aberta(s)` : ''}</span></div>`).join('')}</div>` : '<div class="card muted">Tudo em dia: nenhuma obra atrasada e nenhuma pendência aberta.</div>'}
    <h2 class="sec">Últimas atualizações das obras</h2>
    ${feedHtml(us, 8)}
  </div>`;
}

/* ================= REEMBOLSOS: equipe de campo lança · administração aprova ================= */
function rbLinha(r, admin) {
  const acoes = admin ? (r.status === 'pend' ? `<button class="btn sm" onclick="event.stopPropagation();rbDecidir('${r.id}','apr')">Aprovar</button><button class="btn sm red" onclick="event.stopPropagation();rbDecidir('${r.id}','rec')">Recusar</button>`
    : r.status === 'apr' ? `<button class="btn sm gold" onclick="event.stopPropagation();rbDecidir('${r.id}','pago')">Marcar pago</button><button class="btn sm lt" onclick="event.stopPropagation();rbDecidir('${r.id}','pend')">Desfazer</button>`
    : `<button class="btn sm lt" onclick="event.stopPropagation();rbDecidir('${r.id}','${r.status === 'pago' ? 'apr' : 'pend'}')">Desfazer</button>`) : '';
  return `<div class="rb rb-${r.status}" onclick="${admin ? `verReembolso('${r.id}')` : `modalReembolso('${r.id}')`}">
    <div class="rbv"><b>${brl(r.valor)}</b><small>${fmtD(r.data)}</small></div>
    <div class="rbc"><b>${esc(r.desc || CATS[r.cat])}</b>
      <div class="muted"><span class="ctag">${esc(CATS_CURTO[r.cat] || '')}</span> ${esc(nomeUnidade(r.uid))} · ${esc(r.num)}${admin ? ` · ${esc(r.pessoaNome || nomePessoa(r.pessoaId))}` : ''}</div>
      ${r.status === 'rec' && r.motivo ? `<div class="nc-badge" style="font-size:13px">Motivo: ${esc(r.motivo)}</div>` : ''}</div>
    <div class="rba">${rbTag(r)}${r.fotoId ? `<button class="chip" onclick="event.stopPropagation();verComprovante('${r.id}')">${ICO.img} Comprovante</button>` : '<span class="muted">sem comprovante</span>'}${acoes ? `<div class="rbb">${acoes}</div>` : ''}</div>
  </div>`;
}
function rbResumoCard() {
  const rs = rbs(), g = st => soma(rs.filter(r => r.status === st));
  return `<div class="card rbcard"><div class="rbh"><i>${ICO.recibo}</i><div><b>Meus reembolsos</b><span class="muted">Aguardando: <b>${brl(g('pend'))}</b> · Aprovado a receber: <b>${brl(g('apr'))}</b> · Recebido: <b>${brl(g('pago'))}</b></span></div></div>
    <div class="acts"><button class="btn gold" onclick="modalReembolso()">${ICO.plus} Novo reembolso</button><button class="btn lt" onclick="ir('/reemb')">Ver meus pedidos</button></div></div>`;
}
async function telaReembolsos(app) {
  const st = UI.rbSt || ''; const todos = rbs().sort((a, b) => b.data.localeCompare(a.data) || b.criado - a.criado);
  const ls = todos.filter(r => !st || r.status === st), g = s => todos.filter(r => r.status === s);
  const mes = mesDe(isoDia());
  app.innerHTML = topo({ titulo: 'Meus reembolsos', sub: `${eu().nome} · pedidos e situação`, voltar: HOME_OBRAS(), acoes: `<button class="ico" onclick="ir('/rel/reemb')">${ICO.doc} PDF</button>` }) + `
  <div class="wrap">
    <div class="acts" style="margin:0 0 14px"><button class="btn gold" onclick="modalReembolso()">${ICO.plus} Novo pedido de reembolso</button><button class="btn lt" onclick="ir('/rel/reemb')">${ICO.doc} Gerar PDF resumo</button></div>
    <div class="kpis">
      <div class="kpi dest"><small>Aguardando aprovação</small><b>${brl(soma(g('pend')))}</b><span class="kv">${g('pend').length} pedido(s)</span></div>
      <div class="kpi"><small>Aprovado · a receber</small><b>${brl(soma(g('apr')))}</b></div>
      <div class="kpi"><small>Recebido</small><b>${brl(soma(g('pago')))}</b></div>
      <div class="kpi"><small>Pedido em ${nomeMes(mes).split(' ')[0]}</small><b>${brl(soma(todos.filter(r => mesDe(r.data) === mes && r.status !== 'rec')))}</b></div>
    </div>
    <div class="chips" style="margin-top:14px">${[['', 'Todos'], ['pend', 'Aguardando'], ['apr', 'Aprovados'], ['pago', 'Pagos'], ['rec', 'Recusados']].map(([k, l]) => `<button class="chip ${st === k ? 'on' : ''}" onclick="UI.rbSt='${k}';render()">${l} (${k ? g(k).length : todos.length})</button>`).join('')}</div>
    ${ls.length ? `<div class="rbl">${ls.map(r => rbLinha(r, false)).join('')}</div>` : `<div class="card vazio">Nenhum pedido ${st ? 'nesta situação' : 'ainda'}.<br><br>Gastou com alguma obra (almoço, Uber, frete, material, mão de obra)? Toque em <b>Novo pedido de reembolso</b>, escolha a obra e tire a foto do comprovante.</div>`}
    <p class="muted" style="margin-top:14px">Enquanto o pedido está aguardando aprovação, você pode corrigir ou excluir. Depois de aprovado ou recusado, ele fica travado. A aprovação aparece aqui depois de sincronizar.</p>
  </div>`;
}
let _rbCat = '', _rbFoto = null;
function modalReembolso(id) {
  const r = id ? rbs().find(x => x.id === id) : null; const pode = !r || r.status === 'pend'; const dis = pode ? '' : 'disabled';
  const us = unidadesOrdenadas(); _rbCat = r ? r.cat : ''; _rbFoto = null;
  if (!us.length) return toast('Sincronize primeiro para receber as suas obras.');
  modal(`<div class="modal"><h3>${r ? `Reembolso ${esc(r.num)}` : 'Novo pedido de reembolso'}</h3>
    ${r ? `<p style="margin:4px 0 10px">${rbTag(r)}${r.decisao ? ` <span class="muted">· por ${esc(r.decisao.por)} em ${fmtTs(r.decisao.ts)}</span>` : ''}${r.pagoEm ? ` <span class="muted">· pago em ${fmtD(r.pagoEm)}</span>` : ''}</p>${r.status === 'rec' && r.motivo ? `<p class="nc-badge">Motivo da recusa: ${esc(r.motivo)}</p>` : ''}` : '<p class="muted" style="margin:0 0 6px">O pedido vai para aprovação no financeiro da Brio.</p>'}
    <div class="row2"><div><label class="f">Data do gasto</label><input class="i" type="date" id="rb-data" value="${r ? r.data : isoDia()}" max="${isoDia()}" ${dis}></div>
    <div><label class="f">Valor (R$)</label><input class="i" id="rb-valor" inputmode="decimal" placeholder="0,00" value="${r ? (+r.valor).toFixed(2).replace('.', ',') : ''}" ${dis}></div></div>
    <label class="f">Centro de custo (obra)</label><select class="i" id="rb-uid" ${dis}>${us.length > 1 && !r ? '<option value="">Escolha a obra…</option>' : ''}${us.map(u => `<option value="${esc(u.id)}" ${r && r.uid === u.id ? 'selected' : ''}>${esc(u.nome)}</option>`).join('')}</select>
    <label class="f">Tipo de custo</label><div class="chips rbcats">${Object.entries(CATS).map(([k, l]) => `<button type="button" class="chip ${_rbCat === k ? 'on' : ''}" data-k="${k}" ${dis} onclick="rbCat('${k}')">${l}</button>`).join('')}</div>
    <label class="f">Descrição</label><input class="i" id="rb-desc" maxlength="140" placeholder="Ex.: almoço da equipe · Uber até a obra · frete de areia" value="${esc(r ? r.desc : '')}" ${dis}>
    <label class="f">Comprovante (foto da nota ou recibo)</label>
    <div class="rbfoto"><div id="rb-prev" class="muted">${r && r.fotoId ? `<a href="javascript:verComprovante('${r.id}')">Ver comprovante anexado</a>` : 'Nenhum comprovante anexado.'}</div>
      ${pode ? `<button class="btn lt sm" onclick="$('#rb-file').click()">${ICO.cam} ${r && r.fotoId ? 'Trocar foto' : 'Tirar foto / anexar'}</button><input type="file" id="rb-file" accept="image/*" hidden onchange="rbFotoSel(this.files[0])">` : ''}</div>
    <div class="acts">${r && pode ? `<button class="btn red" onclick="rbExcluir('${r.id}')">Excluir</button><span style="flex:1"></span>` : ''}<button class="btn lt" onclick="fecharModal()">${pode ? 'Cancelar' : 'Fechar'}</button>${pode ? `<button class="btn gold" onclick="rbSalvar('${r ? r.id : ''}')">${r ? 'Salvar' : 'Enviar pedido'}</button>` : ''}</div>
  </div>`);
}
function rbCat(k) { _rbCat = k; document.querySelectorAll('.rbcats .chip').forEach(b => b.classList.toggle('on', b.dataset.k === k)); }
async function rbFotoSel(file) {
  if (!file) return; const el = $('#rb-prev'); el.textContent = 'Processando a foto…';
  try { _rbFoto = await processarFoto(file, `${fmtDH(new Date().toISOString())}  ·  Comprovante de reembolso`); el.innerHTML = `<img src="${urlDe(_rbFoto.thumb)}" style="max-height:120px;border-radius:8px;display:block"> Comprovante pronto para enviar.`; }
  catch (e) { console.error(e); _rbFoto = null; el.textContent = 'Não consegui ler essa imagem. Tente outra foto.'; }
}
async function rbSalvar(id) {
  const valor = numBR($('#rb-valor').value), data = $('#rb-data').value, uid = $('#rb-uid').value, desc = $('#rb-desc').value.trim();
  if (!data) return toast('Informe a data do gasto.');
  if (!(valor > 0)) return toast('Informe o valor (ex.: 30,00).');
  if (!uid) return toast('Escolha a obra (centro de custo).');
  if (!_rbCat) return toast('Escolha o tipo de custo.');
  S.reembolsos = S.reembolsos || []; const p = eu(); let r = id ? S.reembolsos.find(x => x.id === id) : null;
  if (r && r.status !== 'pend') return toast('Este pedido já foi analisado e não pode mais ser alterado.');
  if (!r) {
    const seq = Math.max(0, ...S.reembolsos.filter(x => x.pessoaId === p.id).map(x => x.seq || 0)) + 1;
    r = { id: novoId(), seq, num: `${iniciais(p.nome)}-${String(seq).padStart(4, '0')}`, pessoaId: p.id, pessoaNome: p.nome, status: 'pend', criado: agora(), hist: [{ ts: agora(), txt: 'Pedido lançado' }] };
    S.reembolsos.push(r);
  } else r.hist.push({ ts: agora(), txt: 'Pedido corrigido' });
  Object.assign(r, { data, uid, cat: _rbCat, desc, valor });
  if (_rbFoto) {
    if (r.fotoId) { const old = await DB.fotoGet(r.fotoId); if (old) { if (old.synced || old.remoto) await DB.fotoPut({ ...old, del: true, blob: null, thumb: null, upd: agora() }); else await DB.fotoDel(old.id); } }
    const f = { id: novoId(), tipo: 'comp', reembolsoId: r.id, unidadeId: '_reemb', projetoId: '', fase: 'comp', legenda: `${r.num} · ${CATS[r.cat]}`, data: new Date().toISOString(), noRel: false, ..._rbFoto, synced: false, del: false, upd: agora() };
    f.path = `reembolsos/${p.id || 'equipe'}/${r.num}-${f.id}.jpg`; await DB.fotoPut(f); r.fotoId = f.id; _rbFoto = null;
  }
  tocar(r); salvar(); fecharModal(); toast(id ? 'Pedido corrigido.' : `Pedido ${r.num} de ${brl(r.valor)} enviado para aprovação.`, 3200); render();
}
function rbExcluir(id) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r || r.status !== 'pend') return;
  if (!confirm(`Excluir o pedido ${r.num} de ${brl(r.valor)}?`)) return;
  r.del = true; r.hist.push({ ts: agora(), txt: 'Pedido excluído por quem lançou' }); tocar(r); salvar(); fecharModal(); render();
}
async function verComprovante(id) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r || !r.fotoId) return;
  const f = await DB.fotoGet(r.fotoId); if (!f) return toast('O comprovante ainda não chegou neste aparelho. Sincronize e tente de novo.');
  if (!f.blob && f.path) { toast('Baixando comprovante…'); if (!await baixarFoto(f)) return toast('Sem conexão para baixar o comprovante.'); }
  const src = URL.createObjectURL(f.blob);
  modal(`<div class="modal viewer"><img src="${src}"><div class="vb"><b>Reembolso ${esc(r.num)} · ${brl(r.valor)}</b><div class="muted">${fmtD(r.data)} · ${esc(CATS[r.cat])} · ${esc(nomeUnidade(r.uid))} · ${esc(r.pessoaNome || '')}</div>
    <div class="acts"><button class="btn" onclick="fecharModal()">Fechar</button></div></div></div>`, () => URL.revokeObjectURL(src));
}
function verReembolso(id) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r) return;
  modal(`<div class="modal"><h3>Reembolso ${esc(r.num)} · ${brl(r.valor)}</h3><p>${rbTag(r)}</p>
    <div class="card" style="margin:10px 0"><b>${esc(r.desc || CATS[r.cat])}</b><div class="muted">${fmtD(r.data)} · ${esc(CATS[r.cat])} · centro de custo <b>${esc(nomeUnidade(r.uid))}</b><br>Pedido por ${esc(r.pessoaNome || nomePessoa(r.pessoaId))} em ${fmtTs(r.criado)}${r.motivo ? `<br>Motivo da recusa: ${esc(r.motivo)}` : ''}</div></div>
    <div class="card hist" style="margin:0">${(r.hist || []).slice().reverse().map(h => `<div><b>${fmtTs(h.ts)}</b><span>${esc(h.txt)}</span></div>`).join('')}</div>
    <div class="acts">${r.fotoId ? `<button class="btn lt" onclick="verComprovante('${r.id}')">${ICO.img} Comprovante</button>` : ''}<span style="flex:1"></span><button class="btn" onclick="fecharModal()">Fechar</button></div></div>`);
}
const ST_ACAO = { apr: 'Aprovado', rec: 'Recusado', pago: 'Pago', pend: 'Voltou para análise' };
function rbDecidir(id, st, lote) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r) return;
  if (st === 'rec' && !lote) { const m = prompt(`Motivo da recusa do pedido ${r.num} (aparece para quem pediu):`, r.motivo || ''); if (m === null) return; r.motivo = m.trim(); }
  const quem = CFG.nome || 'Brio';
  if (st === 'apr' || st === 'rec') r.decisao = { por: quem, ts: agora() };
  if (st === 'pago') r.pagoEm = isoDia(); else delete r.pagoEm;
  if (st === 'pend') { delete r.decisao; r.motivo = ''; }
  r.status = st; (r.hist = r.hist || []).push({ ts: agora(), txt: `${ST_ACAO[st]} por ${quem}` });
  tocar(r); if (!lote) { salvar(); render(); toast(`${r.num}: ${ST_ACAO[st].toLowerCase()}.`); }
}
function rbLote(ids, st, txt) {
  if (!ids.length || !confirm(txt)) return;
  ids.forEach(id => rbDecidir(id, st, true)); salvar(); render(); toast(`${ids.length} pedido(s) atualizado(s).`);
}
function tabelaCentros(ls) {
  const us = [...new Set(ls.map(r => r.uid))].sort((a, b) => nomeUnidade(a).localeCompare(nomeUnidade(b)));
  const cel = (uid, k) => { const v = soma(ls.filter(r => r.uid === uid && r.cat === k)); return v ? brl(v) : '—'; };
  return `<table class="rt"><thead><tr><th>Centro de custo</th>${Object.values(CATS_CURTO).map(c => `<th class="r">${c}</th>`).join('')}<th class="r">Total</th></tr></thead>
    <tbody>${us.map(uid => `<tr><td><b>${esc(nomeUnidade(uid))}</b></td>${Object.keys(CATS).map(k => `<td class="r">${cel(uid, k)}</td>`).join('')}<td class="r"><b>${brl(soma(ls.filter(r => r.uid === uid)))}</b></td></tr>`).join('')}
    <tr class="tot"><td><b>Total</b></td>${Object.keys(CATS).map(k => `<td class="r"><b>${brl(soma(ls.filter(r => r.cat === k)))}</b></td>`).join('')}<td class="r"><b>${brl(soma(ls))}</b></td></tr></tbody></table>`;
}

/* ================= TELA: FINANCEIRO (administração) ================= */
async function telaFinanceiro(app) {
  const F = UI.fin || (UI.fin = { st: '', mes: '', pessoa: '' });
  const todos = rbs().sort((a, b) => b.data.localeCompare(a.data) || b.criado - a.criado), hoje = isoDia(), mes = mesDe(hoje);
  const pend = todos.filter(r => r.status === 'pend'), apr = todos.filter(r => r.status === 'apr');
  const custos = todos.filter(r => r.status === 'apr' || r.status === 'pago');
  const meses = [...new Set(todos.map(r => mesDe(r.data)))].sort().reverse(), pessoas = [...new Set(todos.map(r => r.pessoaId))];
  const hist = todos.filter(r => (!F.st || r.status === F.st) && (!F.mes || mesDe(r.data) === F.mes) && (!F.pessoa || r.pessoaId === F.pessoa));
  const custosF = custos.filter(r => !F.mes || mesDe(r.data) === F.mes);
  const porPessoaApr = pessoas.map(id => ({ id, ls: apr.filter(r => r.pessoaId === id) })).filter(x => x.ls.length);
  app.innerHTML = topo({ titulo: 'Financeiro', sub: 'Reembolsos da equipe e custos por centro de custo', voltar: HOME_OBRAS(), acoes: `<button class="ico" onclick="ir('/rel/reemb')">${ICO.doc} Relatório</button>` }) + `
  <div class="wrap">
    <div class="kpis">
      <div class="kpi dest"><small>A aprovar</small><b>${brl(soma(pend))}</b><span class="kv">${pend.length} pedido(s)</span></div>
      <div class="kpi"><small>Aprovado · a pagar</small><b>${brl(soma(apr))}</b><span class="kv">${apr.length} pedido(s)</span></div>
      <div class="kpi"><small>Pago em ${nomeMes(mes).split(' ')[0]}</small><b>${brl(soma(todos.filter(r => r.status === 'pago' && mesDe(r.pagoEm) === mes)))}</b></div>
      <div class="kpi"><small>Custos de campo em ${nomeMes(mes).split(' ')[0]}</small><b>${brl(soma(custos.filter(r => mesDe(r.data) === mes)))}</b></div>
    </div>
    <h2 class="sec">Pedidos aguardando aprovação (${pend.length})</h2>
    ${pend.length ? `<div class="rbl">${pend.map(r => rbLinha(r, true)).join('')}</div>${pend.length > 1 ? `<div class="acts"><button class="btn" onclick="rbLote(${esc(JSON.stringify(pend.map(r => r.id)))},'apr','Aprovar os ${pend.length} pedidos (${brl(soma(pend))})?')">Aprovar todos (${brl(soma(pend))})</button></div>` : ''}` : '<div class="card muted">Nenhum pedido aguardando aprovação.</div>'}
    <h2 class="sec">Aprovados · a pagar (${brl(soma(apr))})</h2>
    ${porPessoaApr.length ? porPessoaApr.map(x => `<div class="card"><div class="rbh2"><b>${esc(nomePessoa(x.id))}</b><span>${x.ls.length} pedido(s) · <b>${brl(soma(x.ls))}</b></span>
      <button class="btn sm gold" onclick="rbLote(${esc(JSON.stringify(x.ls.map(r => r.id)))},'pago','Marcar como pagos os ${x.ls.length} pedidos de ${esc(nomePessoa(x.id))} (${brl(soma(x.ls))})?')">Marcar tudo como pago</button></div>
      <div class="rbl">${x.ls.map(r => rbLinha(r, true)).join('')}</div></div>`).join('') : '<div class="card muted">Nada aprovado aguardando pagamento.</div>'}
    <h2 class="sec">Custos de campo por centro de custo${F.mes ? ` · ${nomeMes(F.mes)}` : ''}</h2>
    <div class="card" style="overflow:auto">${custosF.length ? tabelaCentros(custosF) : '<span class="muted">Sem custos aprovados no período.</span>'}<p class="muted" style="margin:8px 0 0">Soma dos reembolsos aprovados e pagos, pelo tipo de custo informado.</p></div>
    <h2 class="sec">Todos os lançamentos</h2>
    <div class="chips">${[['', 'Todos'], ['pend', 'Aguardando'], ['apr', 'Aprovados'], ['pago', 'Pagos'], ['rec', 'Recusados']].map(([k, l]) => `<button class="chip ${F.st === k ? 'on' : ''}" onclick="UI.fin.st='${k}';render()">${l}</button>`).join('')}
      <select class="i sel" onchange="UI.fin.mes=this.value;render()"><option value="">Todos os meses</option>${meses.map(m => `<option value="${m}" ${F.mes === m ? 'selected' : ''}>${nomeMes(m)}</option>`).join('')}</select>
      ${pessoas.length > 1 ? `<select class="i sel" onchange="UI.fin.pessoa=this.value;render()"><option value="">Toda a equipe</option>${pessoas.map(p => `<option value="${esc(p)}" ${F.pessoa === p ? 'selected' : ''}>${esc(nomePessoa(p))}</option>`).join('')}</select>` : ''}</div>
    ${hist.length ? `<div class="rbl">${hist.map(r => rbLinha(r, true)).join('')}</div><p class="muted">${hist.length} lançamento(s) · ${brl(soma(hist.filter(r => r.status !== 'rec')))} (sem os recusados)</p>` : '<div class="card muted">Nenhum lançamento com esses filtros.</div>'}
    <div class="card muted" style="margin-top:18px">Próximas etapas do financeiro: contas a pagar e a receber, fluxo de caixa e custo total por obra. As decisões de reembolso chegam ao aparelho de quem pediu depois que os dois sincronizarem.</div>
  </div>`;
}

/* ================= TELA: EQUIPE DE CAMPO (administração) ================= */
async function telaEquipe(app) {
  const eq = S.equipe || [], us = unidadesOrdenadas(), rs = rbs();
  app.innerHTML = topo({ titulo: 'Equipe de campo', sub: 'Quem acompanha cada obra e o que vê no app', voltar: '/' }) + `
  <div class="wrap">
    ${eq.map(a => { const inf = _eqInfo[a.id] || {}; const minhas = rs.filter(r => r.pessoaId === a.id); return `<div class="card">
      <div class="rbh2"><div><b style="font-size:18px;color:var(--navy)">${esc(a.nome)}</b><div class="muted">${esc(a.email || '')} · acesso próprio: repositório <b>${esc(repoAcomp(a.id))}</b></div></div>
      <span class="${inf.ok === false ? 'nc-badge' : 'muted'}">${inf.ok === false ? 'Erro na última sincronização: ' + esc(inf.erro) : inf.ok ? `Sincronizado ${fmtTs(inf.ts)}${inf.dele ? ` · último envio dele: ${fmtDH(inf.dele)}` : ''}` : 'Ainda não sincronizado nesta sessão'}</span></div>
      <label class="f">Obras sob a gestão dele (só estas aparecem no app dele, sem valores)</label>
      <div class="eqobras">${us.map(u => `<label><input type="checkbox" ${(a.unidades || []).includes(u.id) ? 'checked' : ''} onchange="eqUnidade('${esc(a.id)}','${esc(u.id)}',this.checked)"> ${esc(u.nome)}</label>`).join('')}</div>
      <p class="muted">Reembolsos: ${minhas.filter(r => r.status === 'pend').length} aguardando (${brl(soma(minhas.filter(r => r.status === 'pend')))}) · ${brl(soma(minhas.filter(r => r.status === 'apr')))} a pagar · ${brl(soma(minhas.filter(r => r.status === 'pago')))} pago</p>
    </div>`; }).join('') || '<div class="card muted">Ninguém cadastrado ainda.</div>'}
    <div class="card"><h2 class="sec" style="margin-top:0">Aviso de novo reembolso no celular</h2>
      ${S.aviso && S.aviso.topico ? `<ol class="passos"><li>Instale o app <b>ntfy</b> (App Store, gratuito).</li><li>Abra, toque em <b>+</b> e digite o tópico <b>${esc(S.aviso.topico)}</b> (servidor padrão ntfy.sh). Toque em <b>Subscribe</b>.</li><li>Permita as notificações quando o iPhone perguntar.</li></ol>
      <p class="muted">Só você e o financeiro devem assinar esse tópico: não o repasse a ninguém. O aviso chega quando o pedido já está na nuvem e não mostra valores. Tocar no aviso abre o Financeiro.</p>` : '<p class="muted">Ainda não configurado.</p>'}</div>
    <div class="card"><h2 class="sec" style="margin-top:0">Como a pessoa instala</h2>
      <ol class="passos"><li>No iPhone dela, abrir <b>danilocarvalho-brio.github.io/brio-obras</b> no <b>Safari</b>.</li><li>Compartilhar → <b>Adicionar à Tela de Início</b>.</li><li>Abrir o app pelo ícone, ir em <b>Ajustes</b>, colar o <b>token dela</b> e tocar em <b>Sincronizar agora</b>.</li></ol>
      <p class="muted">O token de cada pessoa só abre o repositório dela: ela vê apenas as obras marcadas acima e os próprios reembolsos. Nada do financeiro nem das outras obras vai para o aparelho dela.</p></div>
  </div>`;
}
function eqUnidade(aid, uid, on) {
  const a = (S.equipe || []).find(x => x.id === aid); if (!a) return;
  a.unidades = on ? [...new Set([...(a.unidades || []), uid])] : (a.unidades || []).filter(x => x !== uid);
  S.equipeUpd = agora(); salvar(); toast(on ? 'Obra liberada. Ela aparece no app dele após sincronizar.' : 'Obra retirada do app dele após sincronizar.');
}

/* ================= RELATÓRIO (PDF): REEMBOLSOS ================= */
async function relReembolsos(app) {
  const F = UI.rr || (UI.rr = { mes: '', st: '', pessoa: '', comp: true }); const admin = ehAdmin();
  const todos = rbs().sort((a, b) => a.data.localeCompare(b.data) || a.criado - b.criado);
  const meses = [...new Set(todos.map(r => mesDe(r.data)))].sort().reverse(), pessoas = [...new Set(todos.map(r => r.pessoaId))];
  const ls = todos.filter(r => (!F.mes || mesDe(r.data) === F.mes) && (!F.st || r.status === F.st) && (!admin || !F.pessoa || r.pessoaId === F.pessoa));
  const g = s => ls.filter(r => r.status === s), validos = ls.filter(r => r.status !== 'rec');
  const quem = admin ? (F.pessoa ? nomePessoa(F.pessoa) : 'Equipe de campo') : eu().nome;
  let comps = '';
  if (F.comp) {
    const cs = [];
    for (const r of ls.filter(x => x.fotoId)) { const f = await DB.fotoGet(r.fotoId); if (f && !f.blob && f.path && navigator.onLine) await baixarFoto(f); cs.push({ r, f }); }
    comps = cs.length ? `<div class="rsec">Comprovantes</div><div class="rbcomp">${cs.map(({ r, f }) => `<figure>${f && f.blob ? `<img src="${urlDe(f.blob)}">` : '<div class="semimg">comprovante não baixado neste aparelho</div>'}<figcaption><b>${esc(r.num)}</b> · ${fmtD(r.data)} · ${brl(r.valor)}<br>${esc(CATS_CURTO[r.cat])} · ${esc(nomeUnidade(r.uid))}</figcaption></figure>`).join('')}</div>` : '';
  }
  app.innerHTML = relBarra(admin ? '/fin' : '/reemb', `
    <select onchange="UI.rr.mes=this.value;render()"><option value="">Todos os meses</option>${meses.map(m => `<option value="${m}" ${F.mes === m ? 'selected' : ''}>${nomeMes(m)}</option>`).join('')}</select>
    <select onchange="UI.rr.st=this.value;render()"><option value="">Todas as situações</option>${Object.entries(RB_ST).map(([k, l]) => `<option value="${k}" ${F.st === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    ${admin && pessoas.length > 1 ? `<select onchange="UI.rr.pessoa=this.value;render()"><option value="">Toda a equipe</option>${pessoas.map(p => `<option value="${esc(p)}" ${F.pessoa === p ? 'selected' : ''}>${esc(nomePessoa(p))}</option>`).join('')}</select>` : ''}
    <label><input type="checkbox" ${F.comp ? 'checked' : ''} onchange="UI.rr.comp=this.checked;render()"> Comprovantes</label>`) + `
  <div class="rel"><div class="pg">${relTopo('RELATÓRIO DE REEMBOLSOS', 'Pedidos de reembolso de despesas de obra')}<div class="pg-in">
    <div class="rtitle">${esc(quem)}</div><div class="rsub">${nomeMes(F.mes)}${F.st ? ` · ${RB_ST[F.st]}` : ''} · ${ls.length} lançamento(s) · situação em ${fmtD(isoDia())}</div>
    <div class="rk"><div class="d"><b>${brl(soma(validos))}</b><small>Total pedido${g('rec').length ? ' (sem recusados)' : ''}</small></div><div><b>${brl(soma(g('pend')))}</b><small>Aguardando</small></div><div><b>${brl(soma(g('apr')))}</b><small>Aprovado · a pagar</small></div><div><b>${brl(soma(g('pago')))}</b><small>Pago</small></div><div><b>${brl(soma(g('rec')))}</b><small>Recusado</small></div></div>
    <div class="rsec">Lançamentos</div>
    ${ls.length ? `<table class="rt"><thead><tr><th>Nº</th><th>Data</th>${admin && !F.pessoa ? '<th>Solicitante</th>' : ''}<th>Centro de custo</th><th>Tipo</th><th>Descrição</th><th class="c">Situação</th><th class="r">Valor</th></tr></thead>
      <tbody>${ls.map(r => `<tr><td style="white-space:nowrap">${esc(r.num)}</td><td>${fmtD(r.data)}</td>${admin && !F.pessoa ? `<td>${esc(r.pessoaNome || nomePessoa(r.pessoaId))}</td>` : ''}<td>${esc(nomeUnidade(r.uid))}</td><td>${esc(CATS_CURTO[r.cat])}</td><td>${esc(r.desc || '')}${r.status === 'rec' && r.motivo ? `<br><span style="color:#b23b3b;font-size:8pt">Recusado: ${esc(r.motivo)}</span>` : ''}</td><td class="c"><span class="rbst rb-${r.status}">${RB_ST[r.status].replace(' · a pagar', '')}</span></td><td class="r" style="white-space:nowrap${r.status === 'rec' ? ';text-decoration:line-through;color:#999' : ''}">${brl(r.valor)}</td></tr>`).join('')}
      <tr class="tot"><td colspan="${admin && !F.pessoa ? 7 : 6}"><b>Total (sem recusados)</b></td><td class="r"><b>${brl(soma(validos))}</b></td></tr></tbody></table>` : '<p style="color:#6b6e80">Nenhum lançamento no período.</p>'}
    ${validos.length ? `<div class="rsec">Por centro de custo e tipo de custo</div>${tabelaCentros(validos)}` : ''}
    ${comps}
    <div class="rass rass2"><div>${esc(quem)}<br><span style="color:#6b6e80;font-size:8pt">Solicitante</span></div><div>${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Aprovação · Brio Engenharia</span></div></div>
  </div>${relRodape('Reembolsos')}</div></div>`;
}

async function iniciar() {
  await DB.abrir();
  const st = await DB.get('state'); if (st) S = st;
  const cf = await DB.get('cfg'); if (cf) CFG = { ...CFG, ...cf }; CFG.owner = GH_OWNER; CFG.repo = ehAdmin() ? GH_REPO : repoAcomp(CFG.pessoaId);
  if (!S.unidades.length && ehAdmin() && window.DADOS_INICIAIS) { S = mesclar(S, window.DADOS_INICIAIS); S.alterado = 0; } // 1ª abertura: 14 unidades aprovadas
  // unidades que passaram a ser acompanhadas por cronograma (Eleva): troca a versão antiga se ela ainda não foi usada
  (window.DADOS_INICIAIS ? window.DADOS_INICIAIS.unidades : []).filter(ehCrono).forEach(su => {
    const i = S.unidades.findIndex(x => x.id === su.id); if (i < 0 || ehCrono(S.unidades[i])) return;
    if (S.unidades[i].projetos.every(p => !(p.upd > 1))) { S.unidades[i] = JSON.parse(JSON.stringify({ ...su, upd: agora() })); S.alterado = agora(); }
  });
  // todo projeto já nasce com status, histórico e checklist-modelo (sem marcar como "alterado")
  // datas previstas do cronograma físico (Salta) chegam pela carga inicial em projetos já existentes no aparelho
  const semente = {}; (window.DADOS_INICIAIS ? window.DADOS_INICIAIS.unidades : []).forEach(su => su.projetos.forEach(sp => { semente[sp.id] = sp; }));
  // "Situação atual" antiga vira a 1ª publicação do projeto
  S.unidades.forEach(u => u.projetos.forEach(p => {
    const sp = semente[p.id]; if (sp && sp.pIni && !p.pIni) { p.pIni = sp.pIni; p.pFim = sp.pFim; }
    if (p.obs && p.obs.trim() && !(p.posts || []).length) { p.posts = [{ id: novoId(), ts: p.upd > 1e6 ? p.upd : agora(), txt: p.obs.trim() }]; p.obs = ''; tocar(p); S.alterado = agora(); }
  }));
  S.unidades.forEach(u => { u.projetos.forEach(p => { if (!p.status) p.status = 'nao'; if (!Array.isArray(p.hist)) p.hist = []; if (!Array.isArray(p.checklist)) p.checklist = modeloChecklist(p); }); garantirVistoria(u); });
  await DB.put('state', S);
  $('#file-foto').addEventListener('change', e => receberFotos([...e.target.files]));
  $('#file-import').addEventListener('change', e => { if (e.target.files[0]) importarArquivo(e.target.files[0]); e.target.value = ''; });
  window.addEventListener('online', () => { atualizarSelo(); syncAgendar(1500); });
  window.addEventListener('offline', atualizarSelo);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncAgendar(1500); });
  setInterval(() => { if ((S.alterado || 0) > (CFG.ultimaSync || 0)) syncAgendar(100); }, 120000);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(e => console.warn(e)); let _rec = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (_rec || location.hash.startsWith('#/rel/')) return; _rec = true; location.reload(); }); }
  await render();
  syncAgendar(1200);
}
iniciar();
