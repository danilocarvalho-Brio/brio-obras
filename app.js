/* =====================================================================
   BRIO ENGENHARIA · Acompanhamento de Obras (PWA offline)
   Dados no próprio iPad (IndexedDB) + sincronização automática com um
   repositório PRIVADO no GitHub sempre que houver internet.
   ===================================================================== */
'use strict';
const APP_VERSAO = '3.36.0';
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
const pendAbertas = p => []; // pendências retiradas do app (v2.5): o que faltar vai no campo de observações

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
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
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
  const uAtual = (rota.match(/^(?:u|p|fotos|vist|rdo)\/([^/]+)/) || [])[1];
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
let UI = { marca: 'Todas', filtroStatus: 'todos', faseTab: 'todas', relFotos: true, relChk: true, relMax: 6, relProj: true, relPend: false, pendTipo: '' };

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
/* ---------------- vistoria final da UNIDADE: checklist curto de ACABAMENTO, montado pelo escopo da intervenção ----------------
   Lê a descrição e a etapa de cada projeto e o objeto da proposta (catálogo) e inclui só as disciplinas presentes
   (pintura, piso, forro, paredes, esquadrias, elétrica, hidráulica, ar-condicionado, cobertura, marcenaria…),
   com 2 ou 3 itens de conferência cada. Administração, seguro, mobilização e demolição não geram itens. */
const VIST_DISC = [
  ['pint', 'Pintura', /pintur|reforma geral|reforma completa|intervenção total|tinta|textura|grafiato|massa corrida|verniz|esmalte|selador|epóxi|epoxi/i, [
    'Pintura uniforme, sem manchas, escorridos ou marcas de rolo',
    'Recortes retos em tetos, rodapés, tomadas e esquadrias; sem respingos em pisos e vidros',
    'Retoques feitos depois da recolocação de peças e mobiliário']],
  ['piso', 'Piso e rodapé', /\bpisos?\b|porcelanat|cerâmic|ceramic|vinílic|vinilic|laminad|carpete|rodapé|rodape|soleira|granito|contrapiso|emborrachad|grama sintética/i, [
    'Piso nivelado, sem peças ocas, trincadas ou lascadas',
    'Rejuntes e juntas uniformes e limpos; rodapés e soleiras firmes',
    'Arremates e transições com outros pisos bem acabados']],
  ['forro', 'Forro e teto', /forro|sanca|tabica|rebaixamento|placa de gesso|gesso acartonado.{0,20}(teto|forro)/i, [
    'Forro alinhado e nivelado, sem fissuras nas juntas',
    'Sancas, tabicas e alçapões bem acabados',
    'Luminárias, grelhas e sensores alinhados no forro']],
  ['par', 'Paredes e revestimentos', /drywall|alvenaria|reboco|emboço|chapisco|divisória|divisoria|azulejo|pastilha|revestimento (cerâmic|ceramic|de parede)|painel ripado|parede (nova|de drywall|de gesso)/i, [
    'Paredes aprumadas e lisas, sem fissuras ou ondulações aparentes',
    'Cantos, quinas e arremates retos e protegidos']],
  ['esq', 'Portas, janelas e vidros', /\bportas?\b|janela|esquadri|vidro|fechadur|caixilho|\bvão\b|veneziana|persiana|tela mosquiteira/i, [
    'Portas e janelas abrindo, fechando e trancando sem esforço',
    'Batentes, guarnições e ferragens firmes e bem acabados',
    'Vidros limpos e sem riscos; chaves entregues e identificadas']],
  ['ele', 'Instalações elétricas e iluminação', /elétric|eletric|tomada|interruptor|iluminaç|ilumina|luminári|lumina|\bLED\b|disjunt|quadro (elétrico|de distribui|geral)|ponto(s)? de (energia|força)|cabeamento|dados|\bsom\b|CFTV|alarme|incêndio|sprinkler/i, [
    'Tomadas, interruptores e luminárias funcionando, com espelhos e acabamentos alinhados',
    'Circuitos testados e quadro elétrico identificado',
    'Pontos de dados, som e segurança testados (quando houver)']],
  ['hid', 'Instalações hidráulicas, louças e metais', /hidráulic|hidraulic|louça|louca|metais|torneira|bacia|vaso sanit|\bpias?\b|cuba|esgoto|\bralos?\b|bebedouro|chuveiro|registro (de gaveta|de pressão)|caixa d|água fria|agua fria/i, [
    'Louças e metais firmes, sem vazamento e com vedação de silicone',
    'Torneiras, descargas e ralos testados, escoando sem empoçar']],
  ['clim', 'Ar-condicionado e exaustão', /ar[- ]condicionado|split|climatiz|exaust|\bdreno|condensador|evaporador/i, [
    'Ar-condicionado testado, gelando, com dreno sem gotejar',
    'Passagens de tubulação e suportes com acabamento']],
  ['cob', 'Cobertura e impermeabilização', /impermeab|cobertura|telhad|telha|calha|rufo|infiltra|goteira|estanque|manta/i, [
    'Teste com água sem infiltração ou goteira',
    'Calhas, rufos e ralos limpos e escoando']],
  ['marc', 'Marcenaria e mobiliário', /marcenar|armário|armario|bancada|prateleira|mobiliário|mobiliario|móve(l|is)|move(l|is) planejad|nicho|estante/i, [
    'Móveis e bancadas fixos, nivelados e com portas e gavetas reguladas',
    'Bordas e fixações bem acabadas, sem farpas ou parafusos aparentes']],
  ['serr', 'Serralheria e estruturas metálicas', /metálic|metalic|serralher|gradil|\bgrades?\b|toldo|cantoneira|corrimão|corrimao|guarda-corpo|policarbonato|mão francesa|alambrado/i, [
    'Peças metálicas firmes e alinhadas, com soldas lixadas e pintura anticorrosiva',
    'Sem rebarbas, cantos vivos ou parafusos soltos nas áreas de circulação']],
  ['cv', 'Comunicação visual e películas', /comunicação visual|comunicacao visual|adesiv|plotag|sinalizaç|letreiro|película|pelicula|placa (de sinaliza|indicativa)/i, [
    'Comunicação visual, adesivos e películas alinhados e sem bolhas']],
  ['ext', 'Áreas externas', /fachada|\bmuro|portão|portao|quadra|playground|parquinho|área externa|area externa|jardim/i, [
    'Áreas externas com acabamento limpo, sem respingos nem sobras de material']],
];
const VIST_FINAL = ['Limpeza fina concluída; entulho e sobras de material retirados', 'Mobiliário, equipamentos e comunicação visual recolocados nos lugares', 'Fotos do "depois" registradas'];
const VIST_IGNORA = /^(administra|EPI|EPC|seguro|mobiliza|desmobiliza|canteiro|caçamba|cacamba|ART\b|demoliç|demolic|projeto executivo|as built|gerenciamento|limpeza)/i; // só quando o texto COMEÇA assim
const vistLimpo = t => String(t || '').replace(/^[\d.\s·-]+/, '');
const VIST_GRUPOS = {
  ...Object.fromEntries(VIST_DISC.map(([k, t]) => [k, t])),
  prob: 'Problemas resolvidos (vazamentos, infiltrações, reparos)',
  entrega: 'Entrega da unidade',
  acab: 'Acabamento geral da unidade', proj: 'Entrega de cada projeto', // modelos antigos (v1)
  extra: 'Itens adicionais',
};
const RE_PROBLEMA = /vazament|infiltra|goteira|esgoto|ferrugem|corros|drenagem|escoamento|umidade|trinca|fissura|reparo|corretiva|furo|estanqueidade|rachad|entupi|ralos/i;
const VIST_MOD = 2;
function vistEscopo(u) { // textos que descrevem a intervenção
  const ps = (u.projetos || []).filter(p => p.status !== 'can');
  // a etapa (nome do grupo, ex.: "PISO E VEDAÇÕES") só entra quando a descrição do projeto não indica a disciplina
  const tx = ps.map(p => VIST_IGNORA.test(vistLimpo(p.desc)) ? '' : VIST_DISC.some(d => d[2].test(p.desc || '')) || VIST_IGNORA.test(vistLimpo(p.etapa)) ? p.desc || '' : `${p.desc || ''} ${p.etapa || ''}`);
  if (u.objeto) tx.push(u.objeto); // objeto da proposta, quando gravado na obra
  return tx.join(' \n ').replace(/(pintura|epóxi|epoxi)((?: \S+){0,2}) (pisos?)\b/gi, '$1$2 pisopintado'); // pintura de piso não é troca de piso
}
function modeloVistoria(u) {
  const esc0 = vistEscopo(u), it = [];
  VIST_DISC.forEach(([k, , re, lst]) => { if (re.test(esc0)) lst.forEach(t => it.push({ id: novoId(), grupo: k, txt: t, res: '', nota: '' })); });
  (u.projetos || []).filter(p => p.status !== 'can' && RE_PROBLEMA.test(p.desc || '')).forEach(p =>
    it.push({ id: novoId(), grupo: 'prob', pid: p.id, txt: `${p.desc} — resolvido e testado, sem recorrência`, res: '', nota: '' }));
  VIST_FINAL.forEach(t => it.push({ id: novoId(), grupo: 'entrega', txt: t, res: '', nota: '' }));
  return it;
}
// cria ao cadastrar a obra; enquanto ninguém respondeu, acompanha os projetos e a proposta (mantém os itens adicionados à mão)
function garantirVistoria(u) {
  const v = u.vistoria;
  if (!v || !Array.isArray(v.itens)) { u.vistoria = { itens: modeloVistoria(u), por: '', acompUnidade: '', data: '', mod: VIST_MOD }; return true; }
  if (!v.itens.some(i => i.res)) {
    const novos = modeloVistoria(u), extras = v.itens.filter(i => i.grupo === 'extra');
    const igual = JSON.stringify(novos.map(i => i.txt)) === JSON.stringify(v.itens.filter(i => i.grupo !== 'extra').map(i => i.txt));
    if (!igual || (v.mod || 1) < VIST_MOD) { v.itens = [...novos, ...extras]; v.mod = VIST_MOD; return true; }
  }
  return false;
}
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
    let fs = Math.max(14, Math.round(w * 0.019)); g.font = `bold ${fs}px Arial`;
    let tw = g.measureText(carimbo).width;
    if (tw > w * 0.9) { fs = Math.max(8, Math.floor(fs * w * 0.9 / tw)); g.font = `bold ${fs}px Arial`; tw = g.measureText(carimbo).width; } // foto em pé: o carimbo cabe na largura
    const pad = fs * 0.55;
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
  if (_fotoAlvo.rdo) return rdoReceberFotos(files);
  const { uid, pid } = _fotoAlvo; let { fase } = _fotoAlvo;
  const u = unidade(uid), geral = pid === FOTO_GERAL, p = geral ? { item: '00', desc: 'Geral da obra', status: 'and' } : projeto(u, pid); if (!u || !p) return;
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
  if (n && !geral) { registrar(p, 'foto-' + fase, `${n} foto(s) adicionada(s)`); tocar(p); }
  S.alterado = agora(); await DB.put('state', S);
  toast(geral ? `${n} foto(s) salva(s) em Fotos da obra` : `${n} foto(s) salva(s) em ${p.item}`);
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
    else if (parts[0] === 'fin' && ehAdmin()) await finRota(app, parts);
    else if (parts[0] === 'prop' && ehAdmin()) await propRota(app, parts);
    else if (parts[0] === 'equipe' && ehAdmin()) await telaEquipe(app);
    else if (parts[0] === 'reemb') await (ehAdmin() ? telaFinanceiro : telaReembolsos)(app);
    else if (parts[0] === 'pagar') await telaCpag(app);
    else if (parts[0] === 'rel' && parts[1] === 'reemb') await relReembolsos(app);
    else if (parts[0] === 'rel' && parts[1] === 'fin' && ehAdmin()) await relFin(app);
    else if (parts[0] === 'rel' && parts[1] === 'emp' && parts[2] && ehAdmin()) await relEmp(app, parts[2]);
    else if (parts[0] === 'u' && parts[1]) await (ehCrono(unidade(parts[1])) ? telaCrono : telaUnidade)(app, parts[1]);
    else if (parts[0] === 'p' && parts[2]) await telaProjeto(app, parts[1], parts[2]);
    else if (parts[0] === 'fotos' && parts[1]) await telaFotosUnidade(app, parts[1]);
    else if (parts[0] === 'acesso' && parts[1]) await telaAcesso(app, parts[1]);
    else if (parts[0] === 'det' && parts[1]) await (parts[2] ? telaDet(app, parts[1], parts[2]) : telaDetLista(app, parts[1]));
    else if (parts[0] === 'cadfunc') await telaCadFunc(app);
    else if (parts[0] === 'rel' && parts[1] === 'acesso' && parts[2]) await relAcesso(app, parts[2]);
    else if (parts[0] === 'vist' && parts[1]) await telaVistoria(app, parts[1]);
    else if (parts[0] === 'pq' && parts[1]) await telaPesqRecebida(app, parts[1]);
    else if (parts[0] === 'pesq') await (parts[1] ? telaPesq(app, parts[1]) : telaPesqGeral(app));
    else if (parts[0] === 'rel' && parts[1] === 'geral') await relGeral(app);
    else if (parts[0] === 'rel' && parts[1] === 'u' && parts[2]) await (ehCrono(unidade(parts[2])) ? relCrono : relUnidade)(app, parts[2]);
    else if (parts[0] === 'plan' && parts[1]) await telaPlan(app, parts[1]);
  else if (parts[0] === 'rel' && parts[1] === 'prof' && parts[2]) await relProf(app, parts[2]);
    else if (parts[0] === 'agenda') await telaAgenda(app);
    else if (parts[0] === 'rdo') await (parts[2] ? telaRdo(app, parts[1], parts[2]) : parts[1] ? telaRdoLista(app, parts[1]) : telaRdoGeral(app));
    else if (parts[0] === 'sup') await (parts[1] === 'o' && parts[2] ? telaSup(app, parts[2]) : parts[1] ? telaSupLista(app, parts[1]) : telaSup(app));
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
    ${!ehAdmin() && S.unidades.length ? `<a class="mod" href="#/pagar" style="margin-bottom:12px"><i>${ICO.doc}</i><div><b>Contas a pagar</b><span>Nota ou boleto de compra para a Brio pagar (boleto, PIX, cartão ou faturado) · ${cps().filter(r => r.status === 'pend').length} aguardando</span></div><em>›</em></a>` : ''}
    ${!ehAdmin() && S.unidades.length ? `<a class="mod" href="#/cadfunc" style="margin-bottom:12px"><i>☰</i><div><b>Cadastro de funcionários</b><span>${cfLs().filter(p => p.ativo !== false).length} pessoa(s) · antes do início da obra, confira e cadastre quem faltar</span></div><em>›</em></a>` : ''}
    <div class="janela"><b>${esc(jTxt)}</b><div class="bar"><span style="width:${j.pct}%"></span></div><span class="muted">${fmtD(JANELA.ini)} a ${fmtD(JANELA.fim)}</span></div>
    <div class="kpis">
      <div class="kpi dest"><small>Avanço físico</small><b>${pctTxt(r.pct)}</b></div>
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
  if (garantirVistoria(u)) { tocar(u); salvar(); }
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
        <div class="sub"><div class="bar"><span style="width:${avancoProj(p)}%"></span></div><span>${pctTxt(avancoProj(p))}${p.pIni && temCrono ? ` · prev. ${pctTxt(previstoAtiv(p, hoje))}` : ''}</span>${(p.posts || []).length ? `<span>${p.posts.length} observação(ões)</span>` : ''}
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
          <button class="btn" onclick="ir('/plan/${encodeURIComponent(uid)}')">${ICO.cal} Planejamento${planAbertos(uid).length ? ` (${planAbertos(uid).length})` : ''}</button>
          <button class="btn" onclick="ir('/rdo/${encodeURIComponent(uid)}')">${ICO.doc} Diário de obra (${rdosDa(uid).length})</button>
          <button class="btn" onclick="ir('/det/${encodeURIComponent(uid)}')">${ICO.doc} Detalhamento da equipe (${detsDa(uid).length})</button>
          <button class="btn" onclick="ir('/sup/o/${encodeURIComponent(uid)}')">${ICO.caixa} Suprimentos (${supLs().filter(s => s.uid === uid && !['entr', 'can'].includes(s.status)).length})</button>
          <button class="btn" onclick="ir('/fotos/${encodeURIComponent(uid)}')">${ICO.img} Fotos (${fotos.length})</button>
          <button class="btn" onclick="ir('/acesso/${encodeURIComponent(uid)}')">${ICO.doc} Lista de acesso${acDe(uid) && acDe(uid).pessoas.length ? ` (${acDe(uid).pessoas.length})` : ''}</button>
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
        <div class="muted">Conferência de acabamento e instalações do que foi executado (pintura, piso, forro, elétrica…), montada pelo escopo da obra</div>
        <div class="bar" style="margin:10px 0 6px"><span style="width:${vs.n ? vs.resp / vs.n * 100 : 0}%"></span></div>
        <span class="${vs.ok ? 'ok-badge' : vs.nc ? 'nc-badge' : 'muted'}">${vs.ok ? '✓ Aprovada' : vs.nc ? `${vs.nc} não conforme(s)` : `${vs.resp}/${vs.n} itens verificados`}</span> <b style="float:right;color:var(--gold)">Abrir ›</b>
      </a>
      <div class="card">
        <b>Verificação final por projeto</b>
        <div class="muted">Cada projeto tem o seu checklist próprio (abra o projeto e role até "Checklist de verificação final")</div>
        <div class="bar" style="margin:10px 0 6px"><span style="width:${r.ativos ? r.chkOk / r.ativos * 100 : 0}%"></span></div>
        <span class="muted">${r.chkOk}/${r.ativos} projetos com verificação aprovada</span>
      </div>
      ${pesqCard(u)}
    </div>
    <h2 class="sec">Projetos</h2>
    <div class="chips">${[['todos', 'Todos'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => `<button class="chip ${filtro === k ? 'on' : ''}" onclick="UI.filtroStatus='${k}';render()">${l}</button>`).join('')}</div>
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
  const vis = fotos;
  const ck = chkStatus(p);
  const idx = u.projetos.indexOf(p); const ant = u.projetos[idx - 1], prox = u.projetos[idx + 1];
  const link = q => q ? `#/p/${encodeURIComponent(uid)}/${encodeURIComponent(q.id)}` : '';
  app.innerHTML = topo({ titulo: `${p.item} · ${p.desc}`, sub: `${u.nome} · ${p.etapa || ''}`, voltar: `/u/${encodeURIComponent(uid)}`, acoes: `<button class="ico" onclick="modalProjeto('${esc(uid)}','${esc(pid)}')">${ICO.edit} Editar nome</button>` }) + `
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

    <div class="card" style="display:none">
      <div class="chkhead"><h2 class="sec" style="margin:0;flex:1">Pendências — o que falta (${pendAbertas(p).length} aberta(s))</h2></div>
      <div class="chkhead" style="margin-top:8px"><b style="color:var(--navy)">Registrar o que falta${(p.pend || []).length > pendAbertas(p).length ? ` · ${(p.pend || []).length - pendAbertas(p).length} resolvida(s)` : ''}</b>
        <button class="btn sm gold" onclick="modalPend()">${ICO.plus} Pendência</button></div>
      <div class="chips" style="margin:10px 0 6px">${Object.entries(PEND_TIPOS).map(([k, l]) => `<button class="chip ptag-${k}" onclick="modalPend(null,'${k}')">+ ${l}</button>`).join('')}</div>
      <div>${[...pendAbertas(p), ...(p.pend || []).filter(x => x.ok)].map(pendHtml).join('') || '<p class="muted">Nenhuma pendência. Use os botões acima para registrar o que falta (validação, reunião, definição, material…).</p>'}</div>
    </div>
    </div><div class="pjc">

    <div class="card">
      <div class="chkhead"><h2 class="sec" style="margin:0;flex:1">Fotos (${fotos.length})</h2>
        <button class="btn sm gold" onclick="pedirFotos('${esc(uid)}','${esc(pid)}')">${ICO.cam} Adicionar fotos</button></div>

      <div class="fotos">
        ${vis.map(f => thumbHtml(f)).join('')}
        <button class="addf" onclick="pedirFotos('${esc(uid)}','${esc(pid)}')">${ICO.cam}<span>Tirar / escolher</span></button>
      </div>
      <p class="muted">As fotos ficam em ordem de data. Toque na foto para escrever uma legenda ou tirá-la do relatório.</p>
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
  return `<button class="fth" data-f="${f.id}" onclick="verFoto('${f.id}')">${src ? `<img src="${src}" loading="lazy">` : fotoEspera(f)}<span>${fmtDH(f.data).slice(0, 5)}</span>${f.noRel ? '' : '<i class="nr">fora do relatório</i>'}${f.synced ? '' : '<i class="nup" title="ainda não sincronizada"></i>'}</button>`;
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
    <b>${esc(p ? p.item + ' · ' + p.desc : f.projetoId === FOTO_GERAL ? 'Geral da obra' : '')}</b><div class="muted">${fmtDH(f.data)} · ${esc(u ? u.nome : '')}</div>
    <label class="f">Legenda</label><input class="i" id="fv-leg" value="${esc(f.legenda || '')}" placeholder="Descreva o que a foto mostra">
    <div class="row2"><div><label class="f">Data</label><div style="padding:10px 0">${fmtDH(f.data)}</div></div>
    <div><label class="f">Relatório</label><label style="display:flex;gap:8px;align-items:center;padding:10px 0"><input type="checkbox" id="fv-rel" ${f.noRel ? 'checked' : ''} style="width:22px;height:22px"> Incluir no relatório</label></div></div>
    <div class="acts"><button class="btn red" onclick="excluirFoto('${f.id}')">Excluir</button><span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="salvarFoto('${f.id}')">Salvar</button></div>
  </div></div>`, () => src && URL.revokeObjectURL(src));
}
async function salvarFoto(id) {
  const f = await DB.fotoGet(id); f.legenda = $('#fv-leg').value.trim(); f.noRel = $('#fv-rel').checked; f.upd = agora();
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
const FOTO_GERAL = '_geral'; // v3.18: fotos da obra sem atividade (tela Fotos)
function fotosAdicionar(uid) {
  const u = unidade(uid); if (!u) return;
  modal(`<div class="modal"><h3>Adicionar fotos da obra</h3>
    <label class="f">Onde guardar</label><select class="i" id="fa-pid"><option value="${FOTO_GERAL}">Geral da obra (sem atividade)</option>${u.projetos.filter(p => p.status !== 'can').map(p => `<option value="${esc(p.id)}">${esc(p.item)} · ${esc(String(p.desc).slice(0, 60))}</option>`).join('')}</select>
    <label class="f">Momento</label><div class="chips" id="fa-fase">${[['antes', 'Antes'], ['durante', 'Durante'], ['depois', 'Depois']].map(([k, l], i) => `<button type="button" class="chip ${i === 1 ? 'on' : ''}" data-k="${k}" onclick="document.querySelectorAll('#fa-fase .chip').forEach(b=>b.classList.toggle('on',b===this))">${l}</button>`).join('')}</div>
    <p class="muted" style="margin:8px 0 0">Pode escolher várias fotos de uma vez, da galeria ou tirando na hora. Elas não dependem do diário de obra.</p>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="fotosAdicionarOk('${esc(uid)}')">${ICO.cam} Escolher fotos</button></div></div>`);
}
function fotosAdicionarOk(uid) { const pid = $('#fa-pid').value, f = document.querySelector('#fa-fase .chip.on'); fecharModal(); pedirFotos(uid, pid, f ? f.dataset.k : 'durante'); }
async function telaFotosUnidade(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const fotos = (await DB.fotosPor('uni', uid)).filter(f => !f.del).sort((a, b) => a.data.localeCompare(b.data));
  let html = '';
  const gs = fotos.filter(f => f.projetoId === FOTO_GERAL);
  if (gs.length) html += `<div class="card"><div class="chkhead"><b style="color:var(--navy)">Geral da obra</b><span class="muted">${gs.length} foto(s)</span></div><div class="fotos">${gs.map(thumbHtml).join('')}</div></div>`;
  u.projetos.forEach(p => {
    const fs = fotos.filter(f => f.projetoId === p.id); if (!fs.length) return;
    html += `<div class="card"><div class="chkhead"><b style="color:var(--navy)">${esc(p.item)} · ${esc(p.desc)}</b><span class="muted">${fs.length} foto(s)</span></div>
      <div class="fotos">${fs.map(thumbHtml).join('')}</div></div>`;
  });
  app.innerHTML = topo({ titulo: `Fotos · ${u.nome}`, sub: `${fotos.length} foto(s), organizadas por projeto e fase`, voltar: `/u/${encodeURIComponent(uid)}`,
    acoes: `<button class="ico" onclick="exportarZipUnidade('${esc(uid)}')">Baixar ZIP</button>` }) +
    `<div class="wrap"><div class="acts rbnovo" style="margin-top:0"><button class="btn gold" onclick="fotosAdicionar('${esc(uid)}')">${ICO.cam} Adicionar fotos da obra</button></div>${html || '<div class="vazio">Nenhuma foto ainda. Toque em <b>Adicionar fotos da obra</b>, ou use a câmera de cada atividade.</div>'}</div>`;
}

/* ================= CRONOGRAMA (unidades com obra única — Eleva) =================
   Cada atividade tem peso (% da obra), início e término previstos e % executado.
   Previsto da atividade num dia = dias de trabalho decorridos / dias de trabalho da atividade (todos os dias, menos 25/12 e 01/01).
   Avanço da obra = soma(peso × %) — o mesmo cálculo de um cronograma físico em planilha.
   O realizado de cada dia fica guardado em p.ph { 'AAAA-MM-DD': % } para desenhar a curva S e o avanço da semana. */
const FERIADOS = ['2026-12-25', '2027-01-01'];
const ehCrono = u => false; // v3.19: pedido do usuário — nenhuma obra em modo cronograma físico; todas listam atividades sem datas (antes: u.modo === 'crono')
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
const emAtraso = (p, dia) => false && p.status !== 'con' && p.status !== 'can' && avancoProj(p) - previstoAtiv(p, dia) < -10;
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
  if (garantirVistoria(u)) { tocar(u); await DB.put('state', S); }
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
          <button class="btn" onclick="ir('/plan/${encodeURIComponent(uid)}')">${ICO.cal} Planejamento${planAbertos(uid).length ? ` (${planAbertos(uid).length})` : ''}</button>
          <button class="btn" onclick="ir('/rdo/${encodeURIComponent(uid)}')">${ICO.doc} Diário de obra (${rdosDa(uid).length})</button>
          <button class="btn" onclick="ir('/det/${encodeURIComponent(uid)}')">${ICO.doc} Detalhamento da equipe (${detsDa(uid).length})</button>
          <button class="btn" onclick="ir('/sup/o/${encodeURIComponent(uid)}')">${ICO.caixa} Suprimentos (${supLs().filter(s => s.uid === uid && !['entr', 'can'].includes(s.status)).length})</button>
          <button class="btn" onclick="ir('/fotos/${encodeURIComponent(uid)}')">${ICO.img} Fotos (${fotos.length})</button>
          <button class="btn" onclick="ir('/vist/${encodeURIComponent(uid)}')">✓ Vistoria final (${vs.resp}/${vs.n})</button>
          <button class="btn" onclick="ir('/pesq/${encodeURIComponent(uid)}')">★ Pesquisa de satisfação${u.pesq && u.pesq.resp ? ` (${nota1(pesqNota(u.pesq.resp))})` : ''}</button>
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
    <p class="muted">Lance o % executado de cada atividade no seletor à direita (o status muda sozinho: 0% não iniciada, 100% concluída). Toque na atividade para fotos, observações, checklist e para ajustar as datas previstas. A linha azul marca hoje; a barra dourada é o executado dentro do período previsto.</p>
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
  if (garantirVistoria(u)) { tocar(u); await DB.put('state', S); }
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
  app.innerHTML = topo({ titulo: `Vistoria final · ${u.nome}`, sub: 'Conferência de acabamento e instalações, montada pelo escopo da obra', voltar: `/u/${encodeURIComponent(uid)}` }) + `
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

/* ================= PESQUISA DE SATISFAÇÃO (NPS) =================
   O cliente responde numa página pública (pesquisa.html), sem login e sem instalar nada: o link vai pelo WhatsApp.
   A resposta sai do celular dele CIFRADA (ECDH P-256 + AES-GCM) para um tópico ntfy exclusivo de pesquisas; só o app
   da administração tem a chave privada (S.pesq, no repositório privado). Quem assina o tópico recebe o aviso no celular;
   tocar no aviso abre o app, que decifra e grava a resposta na obra. O app também busca no tópico a cada sincronização,
   e a rotina do GitHub arquiva as mensagens em pesquisas/respostas.json (o ntfy guarda só por 12 h).
   Só pode ser enviada com a obra concluída (todos os projetos ativos concluídos). */
const PESQ_URL = 'https://danilocarvalho-brio.github.io/brio-obras/pesquisa.html';
const PESQ_CRIT = { acab: 'Qualidade do acabamento', atend: 'Atendimento da equipe Brio', mo: 'Comportamento da mão de obra', limp: 'Limpeza e organização', prazo: 'Cumprimento do prazo' };
const PESQ_CONF = { sim: 'Sim, totalmente', parc: 'Parcialmente', nao: 'Não' };
const b64u = b => { const a = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - String(s).length % 4) % 4)), c => c.charCodeAt(0));
const obraConcluida = u => { const a = ((u && u.projetos) || []).filter(p => p.status !== 'can'); return a.length > 0 && a.every(p => p.status === 'con'); };
const pesqChave = () => ehAdmin() ? S.pesq : (S.eu && S.eu.pesq);
const npsClasse = n => n == null ? null : n >= 9 ? { k: 'ok', t: 'Promotor', i: '✓' } : n >= 7 ? { k: 'at', t: 'Neutro', i: '•' } : { k: 'cr', t: 'Detrator', i: '!' };
const pesqNota = r => { const vs = Object.keys(PESQ_CRIT).map(k => +((r && r.notas) || {})[k]).filter(v => v > 0); return vs.length ? vs.reduce((a, v) => a + v, 0) / vs.length * 2 : null; }; // média 1–5 → 0–10
const nota1 = v => v == null ? '—' : v.toFixed(1).replace('.', ',');
function pesqMesclar(a, b) { // dois aparelhos da administração podem ter criado chaves: a mais antiga manda, nenhuma se perde
  if (!a || !b) return a || b; const [p, s] = (a.criado || 0) <= (b.criado || 0) ? [a, b] : [b, a];
  const ch = [...(p.chaves || []), ...(s.chaves || [])].filter((c, i, l) => l.findIndex(x => x.pub === c.pub) === i);
  return { ...p, chaves: ch, topicos: [...new Set([p.topico, s.topico, ...(p.topicos || []), ...(s.topicos || [])].filter(Boolean))] };
}
async function pesqCfg() {
  if (S.pesq && S.pesq.pub) return S.pesq; if (!ehAdmin()) return null;
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
  const pub = b64u(await crypto.subtle.exportKey('raw', kp.publicKey)), priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const rnd = Array.from(crypto.getRandomValues(new Uint8Array(14)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  S.pesq = { pub, topico: 'brio-pesq-' + rnd, chaves: [{ pub, priv }], criado: agora() }; salvar(); syncAgendar(1500);
  return S.pesq;
}
async function pesqLink(u, previa) {
  const c = ehAdmin() ? await pesqCfg() : pesqChave(); if (!c) return null;
  if (!u.pesq || !u.pesq.id) { u.pesq = { id: 'pq-' + novoId(), criada: agora(), por: quemSou(), envios: [] }; tocar(u); salvar(); }
  const d = { s: u.pesq.id, o: u.nome, c: u.contratante || '', t: c.topico, k: c.pub, ...(previa ? { p: 1 } : {}) };
  return PESQ_URL + '#' + b64u(new TextEncoder().encode(JSON.stringify(d)));
}
function pesqTexto(u, link) {
  return [`Olá! Tudo bem?`, '', `Concluímos os serviços da *Brio Engenharia* na unidade *${u.nome}*. Sua opinião é muito importante para nós.`,
    'São 7 perguntas rápidas, leva menos de 2 minutos:', '', link, '', 'Muito obrigado!', `${quemSou()} · Brio Engenharia`].join('\n');
}
async function pesqWhats(uid) {
  const u = unidade(uid); if (!u || !obraConcluida(u)) return toast('A pesquisa só pode ser enviada com a obra concluída.');
  const link = await pesqLink(u); if (!link) return toast('A pesquisa ainda não foi configurada pela administração. Sincronize e tente de novo.', 3500);
  const tel = supTel(($('#pq-tel') || {}).value || '');
  window.open(`https://wa.me/${tel}?text=${encodeURIComponent(pesqTexto(u, link))}`, '_blank');
  u.pesq.envios = u.pesq.envios || []; u.pesq.envios.push({ ts: agora(), para: tel ? MASCARAS.tel(tel) : 'contato escolhido no WhatsApp', por: quemSou() });
  u.pesq.enviada = u.pesq.enviada || agora(); tocar(u); salvar(); render();
}
async function pesqCopiar(uid) {
  const u = unidade(uid); if (!u || !obraConcluida(u)) return toast('A pesquisa só pode ser enviada com a obra concluída.');
  const link = await pesqLink(u); if (!link) return toast('A pesquisa ainda não foi configurada pela administração.');
  const t = pesqTexto(u, link); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Mensagem com o link copiada.'), () => prompt('Copie a mensagem:', t));
  u.pesq.enviada = u.pesq.enviada || agora(); tocar(u); salvar();
}
async function pesqPrevia(uid) { const u = unidade(uid); const link = await pesqLink(u, true); if (link) window.open(link, '_blank'); else toast('A pesquisa ainda não foi configurada pela administração.'); }

/* ---------- recebimento ---------- */
async function pesqDecifrar(pl) {
  let m; try { m = JSON.parse(new TextDecoder().decode(ub64(pl))); } catch (e) { return null; }
  for (const ch of ((S.pesq && S.pesq.chaves) || [])) {
    try {
      const priv = await crypto.subtle.importKey('jwk', ch.priv, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
      const eph = await crypto.subtle.importKey('raw', ub64(m.e), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const k = await crypto.subtle.deriveKey({ name: 'ECDH', public: eph }, priv, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(m.i) }, k, ub64(m.c))));
    } catch (e) { }
  }
  return null;
}
const pesqPayload = click => { const x = String(click || '').match(/#\/pq\/([A-Za-z0-9_-]+)/); return x ? x[1] : null; };
async function pesqGuardar(pls) { // devolve as obras que receberam resposta nova
  const novas = [];
  for (const pl of pls) {
    const r = await pesqDecifrar(pl); if (!r || !r.s) continue;
    const u = S.unidades.find(x => x.pesq && x.pesq.id === r.s); if (!u) continue;
    if (u.pesq.resp && (u.pesq.resp.ts || 0) >= (r.ts || 0)) continue;
    u.pesq.resp = r; u.pesq.respEm = r.ts || agora(); tocar(u); novas.push(u);
  }
  if (novas.length) { S.alterado = agora(); await DB.put('state', S); }
  return novas;
}
let _pesqUlt = 0;
async function pesqColetar(forcar) { // administração: busca respostas no ntfy (12 h) e no arquivo da rotina do GitHub
  if (!ehAdmin() || !S.pesq || !navigator.onLine || (!forcar && agora() - _pesqUlt < 5 * 6e4)) return [];
  _pesqUlt = agora(); const pls = new Set();
  for (const t of [...new Set([S.pesq.topico, ...(S.pesq.topicos || [])])]) {
    try { const tx = await fetch(`https://ntfy.sh/${encodeURIComponent(t)}/json?poll=1&since=all`).then(r => r.ok ? r.text() : '');
      tx.split('\n').forEach(l => { try { const p = pesqPayload(JSON.parse(l).click); if (p) pls.add(p); } catch (e) { } }); } catch (e) { }
  }
  try { const a = (await ghLerJson('pesquisas/respostas.json')).dados; ((a && a.itens) || []).forEach(i => { const p = pesqPayload(i.click); if (p) pls.add(p); }); } catch (e) { }
  return pesqGuardar([...pls]);
}
async function telaPesqRecebida(app, pl) { // aberto pelo aviso do ntfy
  if (!ehAdmin()) { app.innerHTML = topo({ titulo: 'Pesquisa de satisfação', voltar: '/' }) + '<div class="wrap"><div class="card">Esta resposta só pode ser aberta no app da administração.</div></div>'; return; }
  const ns = await pesqGuardar([pl]); const r = await pesqDecifrar(pl), u = r && S.unidades.find(x => x.pesq && x.pesq.id === r.s);
  if (ns.length) { salvar(); toast('Resposta da pesquisa recebida.'); }
  history.replaceState(null, '', u ? `#/pesq/${encodeURIComponent(u.id)}` : '#/pesq'); render();
}

/* ---------- telas ---------- */
function pesqResultadoHtml(u) {
  const r = u.pesq.resp, nt = pesqNota(r), cl = npsClasse(r.nps);
  return `<div class="card pqres">
    <div class="pqtop"><div class="pqn"><small>Nota de satisfação</small><b>${nota1(nt)}</b><span>de 10 · média das 5 avaliações</span></div>
      <div class="pqn"><small>Recomendaria a Brio? (NPS)</small><b>${r.nps ?? '—'}</b><span class="fst fst-${cl ? cl.k : 'in'}"><i>${cl ? cl.i : '•'}</i>${cl ? cl.t : '—'}</span></div></div>
    <div class="pqcrit">${Object.entries(PESQ_CRIT).map(([k, t]) => { const v = +((r.notas || {})[k]) || 0; return `<div class="pqc"><span>${t}</span><div class="pqst">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= v ? 'on' : ''}">★</i>`).join('')}</div><b>${v || '—'}/5</b></div>`; }).join('')}</div>
    <div class="pqkv"><small>${/salta/i.test(u.contratante || '') ? 'Projetos entregues conforme a descrição da Infraestrutura da Salta' : 'Projetos entregues conforme o escopo combinado'}</small><b class="pqconf pq-${r.conf || ''}">${PESQ_CONF[r.conf] || '—'}</b>${r.confObs ? `<p>${esc(r.confObs)}</p>` : ''}</div>
    ${r.com ? `<div class="pqkv"><small>Comentário do cliente</small><p>“${esc(r.com)}”</p></div>` : ''}
    <p class="muted" style="margin:10px 0 0">Respondida em ${fmtTs(r.ts || u.pesq.respEm)}${r.nome ? ` por <b>${esc(r.nome)}</b>${r.cargo ? ` (${esc(r.cargo)})` : ''}` : ''}.</p>
  </div>`;
}
async function telaPesq(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const ok = obraConcluida(u), ativos = (u.projetos || []).filter(p => p.status !== 'can'), con = ativos.filter(p => p.status === 'con').length, pq = u.pesq || {};
  const semChave = !pesqChave() && !ehAdmin();
  app.innerHTML = topo({ titulo: 'Pesquisa de satisfação', sub: u.nome, voltar: `/u/${encodeURIComponent(uid)}` }) + `
  <div class="wrap rdoed">
    ${pq.resp ? pesqResultadoHtml(u) : ''}
    <div class="card"><h3 class="rdoh">${pq.resp ? 'Enviar de novo' : 'Enviar ao cliente'}</h3>
      ${!ok ? `<div class="pqbloq"><b>Disponível quando a obra for concluída.</b><span>${con} de ${ativos.length} projeto(s) concluído(s). Assim que todos estiverem concluídos, o envio é liberado.</span></div>`
        : semChave ? '<p class="muted">A administração ainda não ativou a pesquisa. Sincronize o app e tente de novo.</p>'
        : `<p class="muted" style="margin-top:0">O cliente abre o link no celular, responde 7 perguntas rápidas (toques, sem cadastro) e envia. Você recebe um aviso e a resposta aparece aqui.${pq.resp ? ' Um novo envio substitui a resposta atual quando o cliente responder de novo.' : ''}</p>
          <label class="f">WhatsApp do cliente (opcional)</label><input class="i" id="pq-tel" data-mask="tel" inputmode="tel" placeholder="(21) 99999-9999 · em branco: você escolhe o contato no WhatsApp">
          <div class="acts"><button class="btn gold" onclick="pesqWhats('${esc(uid)}')">${ICO.share} Enviar pelo WhatsApp</button><button class="btn lt" onclick="pesqCopiar('${esc(uid)}')">Copiar mensagem</button></div>`}
      ${(pq.envios || []).length ? `<div class="supenvs"><b>Enviada</b>${pq.envios.map(e => `<span>${fmtTs(e.ts)} · ${esc(e.para)} · ${esc(e.por || '')}</span>`).join('')}</div>` : ''}
      ${pq.enviada && !pq.resp ? '<p class="muted" style="margin:10px 0 0">Aguardando a resposta do cliente.</p>' : ''}
      <div class="acts" style="margin-top:10px"><button class="btn sm lt" onclick="pesqPrevia('${esc(uid)}')">Ver como o cliente vê</button>${ehAdmin() ? '<button class="btn sm lt" onclick="pesqBuscar()">Buscar respostas agora</button>' : ''}</div>
    </div>
  </div>`;
}
async function pesqBuscar() { toast('Buscando respostas…'); const n = await pesqColetar(true); if (n.length) salvar(); toast(n.length ? `${n.length} resposta(s) nova(s).` : 'Nenhuma resposta nova.'); render(); }
async function telaPesqGeral(app) {
  if (ehAdmin() && !S.pesq) await pesqCfg(); // cria o canal já na 1ª visita, para o aviso poder ser assinado antes do primeiro envio
  const us = unidadesOrdenadas(), resp = us.filter(u => u.pesq && u.pesq.resp), ns = resp.map(u => +u.pesq.resp.nps).filter(n => n >= 0);
  const prom = ns.filter(n => n >= 9).length, det = ns.filter(n => n <= 6).length, nps = ns.length ? Math.round((prom - det) / ns.length * 100) : null;
  const med = k => { const vs = resp.map(u => +((u.pesq.resp.notas || {})[k])).filter(v => v > 0); return vs.length ? vs.reduce((a, v) => a + v, 0) / vs.length : null; };
  const notaG = resp.length ? resp.map(u => pesqNota(u.pesq.resp)).filter(v => v != null).reduce((a, v, _, l) => a + v / l.length, 0) : null;
  const sit = u => u.pesq && u.pesq.resp ? 'resp' : u.pesq && u.pesq.enviada ? 'env' : obraConcluida(u) ? 'pronta' : 'and';
  const ST = { resp: 'Respondida', env: 'Aguardando resposta', pronta: 'Pronta para enviar', and: 'Obra em andamento' };
  app.innerHTML = topo({ titulo: 'Pesquisas de satisfação', sub: `${resp.length} resposta(s) · ${us.length} obra(s)`, voltar: '/' }) + `
  <div class="wrap">
    <div class="fk pqfk">
      <div class="fkc fh"><small>NPS geral</small><b>${nps == null ? '—' : nps}</b><span>${ns.length ? `${prom} promotor(es) · ${ns.length - prom - det} neutro(s) · ${det} detrator(es)` : 'aparece com as primeiras respostas'}</span><em class="${nps == null ? '' : nps >= 50 ? 'ok' : 'nok'}">${nps == null ? '' : nps >= 75 ? '✓ Excelente' : nps >= 50 ? '✓ Muito bom' : nps >= 0 ? '! Razoável' : '! Crítico'}</em></div>
      <div class="fkc"><small>Nota média de satisfação</small><b>${nota1(notaG)}</b><span>de 10</span></div>
      ${Object.entries(PESQ_CRIT).slice(0, 3).map(([k, t]) => `<div class="fkc"><small>${t}</small><b>${med(k) == null ? '—' : nota1(med(k))}</b><span>de 5</span></div>`).join('')}
    </div>
    <p class="muted fnota">NPS = % de promotores (notas 9 e 10) − % de detratores (0 a 6). Acima de 50 é muito bom; acima de 75, excelente.</p>
    <div class="card"><h3 class="rdoh">Obras</h3>
      ${us.map(u => { const s = sit(u), r = u.pesq && u.pesq.resp, cl = r ? npsClasse(r.nps) : null; return `<a class="pqli" href="#/pesq/${encodeURIComponent(u.id)}"><div><b>${esc(u.nome)}</b><small class="pqs-t pqs-${s}">${ST[s]}${r ? ` · ${fmtTs(r.ts)}` : ''}</small></div>${r ? `<span class="pqnb">${nota1(pesqNota(r))}</span><span class="fst fst-${cl.k}"><i>${cl.i}</i>NPS ${r.nps}</span>` : ''}<em>›</em></a>`; }).join('')}
    </div>
    ${ehAdmin() && S.pesq ? `<div class="card"><h3 class="rdoh">Aviso no celular</h3><ol class="passos"><li>No app <b>ntfy</b>, toque em <b>+</b> e assine o tópico <b>${esc(S.pesq.topico)}</b>.</li><li>Quando um cliente responder, chega o aviso “pesquisa respondida”. Tocar nele abre a resposta aqui.</li></ol>
      <p class="muted">Esse tópico é só das pesquisas (o link do cliente usa ele). As respostas vão cifradas: só este app consegue ler.</p><button class="btn sm lt" onclick="pesqBuscar()">Buscar respostas agora</button></div>` : ''}
  </div>`;
}

function pesqCard(u) {
  const pq = u.pesq || {}, r = pq.resp, ok = obraConcluida(u);
  return `<a class="card" href="#/pesq/${encodeURIComponent(u.id)}"><b>Pesquisa de satisfação do cliente</b>
    <div class="muted">${r ? `Nota ${nota1(pesqNota(r))} · NPS ${r.nps} (${npsClasse(r.nps).t.toLowerCase()})` : pq.enviada ? 'Enviada · aguardando a resposta do cliente' : ok ? 'Obra concluída: pronta para enviar pelo WhatsApp' : 'Liberada quando todos os projetos estiverem concluídos'}</div>
    <span class="${r ? 'ok-badge' : 'muted'}" style="display:inline-block;margin-top:10px">${r ? '✓ Respondida' : pq.enviada ? 'Aguardando' : ok ? 'Enviar' : 'Bloqueada'}</span> <b style="float:right;color:var(--gold);margin-top:10px">Abrir ›</b></a>`;
}
function pesqResumo() {
  const rs = S.unidades.filter(u => u.pesq && u.pesq.resp).map(u => +u.pesq.resp.nps), env = S.unidades.filter(u => u.pesq && u.pesq.enviada && !u.pesq.resp).length;
  if (!rs.length) return `${env ? env + ' aguardando resposta · ' : ''}${S.unidades.filter(u => obraConcluida(u) && !(u.pesq && u.pesq.enviada)).length} obra(s) concluída(s) prontas para enviar`;
  const nps = Math.round((rs.filter(n => n >= 9).length - rs.filter(n => n <= 6).length) / rs.length * 100);
  return `NPS <b>${nps}</b> · ${rs.length} resposta(s)${env ? ` · ${env} aguardando` : ''}`;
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
    <div class="row2">${campo('contratante', 'Contratante')}${campo('encarregado', 'Encarregado / equipe')}</div>
    <div class="row2">${campo('acomp', 'Acompanhamento (responsável na obra)')}<div><label class="f">Telefone do acompanhamento</label><input class="i" id="mu-acompTel" data-mask="tel" inputmode="tel" value="${esc(u.acompTel ? MASCARAS.tel(u.acompTel) : '')}" placeholder="(21) 99999-9999"></div></div>
    <div class="row2 rowcep"><div><label class="f">CEP</label><input class="i" id="mu-cep" data-mask="cep" inputmode="numeric" value="${esc(u.cep || '')}" placeholder="00000-000" oninput="cepBuscar(this.value)"></div>${campo('endereco', 'Endereço completo (rua, nº, complemento, bairro, cidade/UF)')}</div>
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
  ['nome', 'marca', 'sigla', 'proposta', 'contratante', 'acomp', 'acompTel', 'cep', 'encarregado', 'endereco', 'inicio', 'termino'].forEach(k => u[k] = g(k));
  if (!u.marca) u.marca = 'Outras';
  const pj = $('#mu-projs');
  if (pj) pj.value.split('\n').map(s => s.trim()).filter(Boolean).forEach((d, i) => u.projetos.push(novoProjeto(u, d, '', `${i + 1}`)));
  garantirVistoria(u);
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
  const cr = ehCrono(u), nomeT = cr ? 'atividade' : 'projeto';
  modal(`<div class="modal"><h3>${pid ? 'Editar ' + nomeT : (cr ? 'Nova atividade' : 'Novo projeto')}</h3>
    <div class="row2"><div><label class="f">Item</label><input class="i" id="mp-item" value="${esc(p.item)}" placeholder="ex.: 3.4"></div>
    <div><label class="f">Etapa / frente</label><input class="i" id="mp-etapa" list="etapas" value="${esc(p.etapa)}"><datalist id="etapas">${etapas.map(e => `<option value="${esc(e)}">`).join('')}</datalist></div></div>
    <label class="f">Descrição ${cr ? 'da atividade' : 'do projeto'}</label><textarea class="i" id="mp-desc" style="min-height:70px">${esc(p.desc)}</textarea>
    ${cr ? `<div class="row2"><div><label class="f">Início previsto (opcional)</label><input class="i" type="date" id="mp-pini" value="${esc(p.pIni || '')}" min="${esc(u.inicio || '')}" max="${esc(u.termino || '')}"></div><div><label class="f">Término previsto (opcional)</label><input class="i" type="date" id="mp-pfim" value="${esc(p.pFim || '')}" min="${esc(u.inicio || '')}" max="${esc(u.termino || '')}"></div></div>` : ''}
    <label class="f">Peso no avanço ${cr ? 'da obra' : 'da unidade'} (% — opcional)</label><input class="i" id="mp-valor" type="number" step="0.01" value="${+p.valor || ''}">
    <div class="acts">${pid ? `<button class="btn red" onclick="excluirProjeto('${esc(uid)}','${esc(pid)}')">Excluir</button><span style="flex:1"></span>` : ''}
    <button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="salvarProjeto('${esc(uid)}','${pid || ''}')">Salvar</button></div></div>`);
}
function salvarProjeto(uid, pid) {
  const u = unidade(uid); const desc = $('#mp-desc').value.trim(); if (!desc) return toast(ehCrono(u) ? 'Descreva a atividade.' : 'Descreva o projeto.');
  const pi = $('#mp-pini') ? $('#mp-pini').value : null, pf = $('#mp-pfim') ? $('#mp-pfim').value : null;
  if (pi !== null && (!pi !== !pf)) return toast('Para usar datas, informe o início e o término. Ou deixe as duas em branco.');
  if (pi && pf && pf < pi) return toast('O término não pode ser antes do início.');
  let p = pid ? projeto(u, pid) : null;
  if (!p) { p = novoProjeto(u, desc); u.projetos.push(p); }
  if (pid && p.desc && desc !== p.desc) registrar(p, 'campo-nome', `Nome alterado: "${p.desc}" → "${desc}"`);
  p.item = $('#mp-item').value.trim() || p.item; p.etapa = $('#mp-etapa').value.trim() || 'PROJETOS'; p.desc = desc; p.valor = +$('#mp-valor').value || 0;
  if (pi !== null && (pi !== p.pIni || pf !== p.pFim)) { if (p.pIni || p.pFim) registrar(p, 'campo-datas', pi ? `Datas previstas: ${fmtD(pi)} a ${fmtD(pf)}` : 'Datas previstas removidas'); p.pIni = pi; p.pFim = pf; }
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
    <button class="btn lt" onclick="imprimir()">Imprimir</button><button class="btn gold" id="bt-relpdf" onclick="relEnviar()">${ICO.share} Gerar PDF e enviar</button></div>`;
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
/* v3.26 (pedido do usuário, 14/12/2026): o relatório semanal leva TODAS as fotos da semana numa seção só, em ordem de data:
   as do campo Fotos da obra (geral e por projeto) e as dos diários de obra (RDO) da semana. Os projetos não iniciados já
   aparecem na tabela da primeira página, então não se repetem; e as fotos não ficam mais espalhadas por projeto. */
async function fotosSemanaRel(u, sem) {
  const noPer = d => UI.relFotosTodas || naSemana(sem, d);
  const obra = (await fotosRel(u.id)).filter(f => noPer(f.data)).map(f => { const p = f.projetoId === FOTO_GERAL ? null : projeto(u, f.projetoId); return { f, dia: diaDe(f.data), org: p ? `${p.item} · ${p.desc}` : 'Fotos da obra · geral' }; });
  let rd = (await DB.fotosPor('uni', 'rdo:' + u.id)).filter(f => !f.del && f.noRel !== false).map(f => ({ f, r: rdoPorId(f.projetoId) })).filter(x => x.r && !x.r.del && noPer(x.r.data));
  const falta = rd.filter(x => !x.f.blob && x.f.path);
  if (falta.length && navigator.onLine && ghOk()) { toast(`Baixando ${falta.length} foto(s) dos diários de obra…`, 6000); for (const x of falta) await baixarFoto(x.f); }
  _fotosFaltando += rd.filter(x => !x.f.blob).length;
  rd = rd.filter(x => x.f.blob).map(x => ({ f: x.f, dia: x.r.data, org: `Diário de obra nº ${rdoN3(x.r.n)}` }));
  return [...obra, ...rd].sort((a, b) => (a.dia + a.f.data).localeCompare(b.dia + b.f.data));
}
function fotosSemanaHtml(ls, sem) {
  if (!UI.relFotos) return '';
  if (!ls.length) return `<div class="rsec">Registro fotográfico ${sem && !UI.relFotosTodas ? 'da semana' : 'da obra'}</div><div class="rsemfoto">Sem fotos registradas ${sem && !UI.relFotosTodas ? 'nesta semana' : 'até o momento'} (campo Fotos e diários de obra).</div>`;
  const dias = [...new Set(ls.map(x => x.dia))];
  return `<div class="rsec">Registro fotográfico ${sem && !UI.relFotosTodas ? 'da semana' : 'da obra'} (${ls.length} foto${ls.length > 1 ? 's' : ''})</div>
    <div class="ck" style="color:#6b6e80;margin-bottom:2mm">Fotos lançadas no campo Fotos da obra e nos diários de obra (RDO) do período, em ordem de data.</div>
    ${dias.map(d => { const xs = ls.filter(x => x.dia === d); return `<div class="rfase"><div class="rfl">${diaSemana(d)}, ${fmtD(d)} · ${xs.length} foto(s)</div><div class="rfotos">${xs.map(x => `<figure><img src="${urlDe(x.f.blob)}"><figcaption><b>${esc(x.org.length > 60 ? x.org.slice(0, 58) + '…' : x.org)}</b><br>${fmtDH(x.f.data)}${x.f.legenda ? '<br>' + esc(x.f.legenda) : ''}</figcaption></figure>`).join('')}</div></div>`; }).join('')}`;
}
function blocoProjRel(p, todasFotos, sem) {  const fotoNoPeriodo = f => UI.relFotosTodas || naSemana(sem, f.data);
  const ck = chkStatus(p); const pa = UI.relPend ? pendAbertas(p) : [];
  const fsP = todasFotos.filter(f => f.projetoId === p.id && fotoNoPeriodo(f));
  // fotos do projeto em ordem de data (as mais recentes, se houver limite), sem classificação por fase
  const ffP = UI.relMax ? fsP.slice(-UI.relMax) : fsP;
  const fasesHtml = ffP.length ? `<div class="rfase"><div class="rfl">${sem && !UI.relFotosTodas ? 'Fotos da semana' : 'Fotos'} (${ffP.length}${ffP.length < fsP.length ? ` de ${fsP.length}` : ''})</div><div class="rfotos">${ffP.map(f => `<figure><img src="${urlDe(f.blob)}"><figcaption><b>${esc(p.item)} · ${esc(p.desc.length > 46 ? p.desc.slice(0, 44) + '…' : p.desc)}</b><br>${fmtDH(f.data)}${f.legenda ? '<br>' + esc(f.legenda) : ''}</figcaption></figure>`).join('')}</div></div>` : '';
  const chkLista = UI.relChk && ck.n ? (ck.resp
    ? `<div class="rchk">${p.checklist.map(i => `<div><span>${RES_MARCA[i.res || '']}</span><span>${esc(i.txt)}${i.nota ? ` <i>(${esc(i.nota)})</i>` : ''}</span></div>`).join('')}</div>
       <div class="ck">${ck.ok ? '<b style="color:#2e7d4f">Verificação final aprovada.</b>' : `${ck.resp}/${ck.n} itens verificados${ck.nc ? ` · <b style="color:#b23b3b">${ck.nc} não conforme(s) em correção</b>` : ''}.`}${p.verifPor ? ` Verificado por ${esc(p.verifPor)}` : ''}${p.verifData ? ` em ${fmtD(p.verifData)}` : ''}</div>`
    : `<div class="ck" style="color:#6b6e80">Checklist de verificação final (${ck.n} itens) será aplicado na conclusão do projeto.</div>`) : '';
  return `<div class="rproj"><h4><span>${esc(p.item)} · ${esc(p.desc)}</span>${stTag(p)}</h4>
    <div class="ck">Avanço: <b>${pctTxt(avancoProj(p))}</b>${p.dtInicio ? ` · Início: ${fmtD(p.dtInicio)}` : ''}${p.dtConclusao ? ` · Conclusão: ${fmtD(p.dtConclusao)}` : ''}${p.upd > 1e6 ? ` · Última atualização: ${fmtTs(p.upd)}` : ''}</div>
    ${postsRelHtml(p, sem)}
    ${pa.length ? `<div class="ck"><b style="color:#b23b3b">Pendências:</b> ${pa.map(x => `<span class="ptag ptag-${x.tipo}">${esc(PEND_TIPOS[x.tipo])}</span> ${esc(x.txt)}${x.resp ? ` (${esc(x.resp)})` : ''}${x.prazo ? ` — prazo ${fmtD(x.prazo)}` : ''}`).join('<br>')}</div>` : ''}
    ${UI.relChk && ck.n && p.status === 'con' ? `<div class="rsub2">Checklist de verificação final</div>${chkLista}` : ''}
  </div>`;
}
/* v3.26.1: no relatório semanal, o "nesta semana" virou o avanço em percentual (pedido do usuário, 14/12/2026) */
function avancoSemanaHtml(u, sem, ref) {
  if (!sem) return '';
  const antes = addDia(sem.ini, -1), ps = u.projetos.filter(p => p.status !== 'can');
  const s1 = sem.n === 1, a0 = s1 ? 0 : cronoK(ps, antes).real, a1 = cronoK(ps, ref).real, d = Math.max(0, a1 - a0); // semana 1: conta desde o início (inclui a preparação)
  const mov = ps.map(p => ({ p, d: realAtiv(p, ref) - (s1 ? 0 : realAtiv(p, antes)) })).filter(x => x.d > 0.05).sort((a, b) => b.d - a.d);
  const conc = ps.filter(p => p.status === 'con' && naSemana(sem, p.dtConclusao)).length;
  return `<div class="rsec">Avanço nesta semana</div>
    <div class="rk"><div class="d"><b>+${pctTxt(d)}</b><small>Avançamos na semana</small></div><div><b>${pctTxt(a0)}</b><small>${s1 ? 'Início da obra' : `Início da semana (${fmtD(sem.ini).slice(0, 5)})`}</small></div><div><b>${pctTxt(a1)}</b><small>Situação em ${fmtD(ref).slice(0, 5)}</small></div><div><b>${mov.length}</b><small>Projetos que avançaram</small></div><div><b>${conc}</b><small>Concluídos na semana</small></div></div>
    ${mov.length ? `<div class="ck" style="font-size:8pt;color:#4a4d60"><b>Avançaram:</b> ${mov.map(x => `${esc(x.p.item)} ${esc(x.p.desc.length > 38 ? x.p.desc.slice(0, 36) + '…' : x.p.desc)} <b>+${pctTxt(x.d)}</b>`).join(' · ')}</div>` : '<div class="ck" style="color:#6b6e80">Nenhum avanço lançado nesta semana.</div>'}`;
}
async function relUnidade(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  garantirVistoria(u);
  const r = resumo(u.projetos); const sem = semanaSel(u);
  const hoje = isoDia(), ref = sem ? (sem.fim < hoje ? sem.fim : hoje) : hoje;
  const temCrono = false /* cronograma só nas obras em modo cronograma (Eleva) */ && u.inicio && u.termino, kc = cronoK(u.projetos, ref), sitU = situacao(kc.desvio);
  _fotosFaltando = 0; const todasFotos = [], fotosSem = await fotosSemanaRel(u, sem);
  // fotos do período escolhido (ou todas, se UI.relFotosTodas), em ordem de data
  const fotoNoPeriodo = f => UI.relFotosTodas || naSemana(sem, f.data);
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
    const temAlgo = postsDe(p, sem).length || pendAbertas(p).length || chkStatus(p).resp;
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
    <label><input type="checkbox" ${UI.relChk ? 'checked' : ''} onchange="UI.relChk=this.checked;render()"> Checklists</label>
`) + `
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
    ${avancoSemanaHtml(u, sem, ref)}
    ${UI.relPend ? tabelaPend([u], false) : ''}

    ${fotosSemanaHtml(fotosSem, sem)}
    ${UI.relChk && todosConcluidos(u) ? tabelaVistoria(u) : ''}
    <div class="rass"><div>${assinHtml()}${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Brio Engenharia</span></div></div>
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
  _fotosFaltando = 0; const todasFotos = [], fotosSem = await fotosSemanaRel(u, sem);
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
      const fotosP = todasFotos.some(f => f.projetoId === p.id && (UI.relFotosTodas || !sem ? true : naSemana(sem, f.data)));
      const fotosPer = todasFotos.some(f => f.projetoId === p.id && (UI.relFotosTodas || naSemana(sem, f.data)));
      const mexeu = mov.some(x => x.p === p);
      return sem ? (fotosPer || mexeu || postsDe(p, sem).length || pendAbertas(p).length || (p.status === 'con' && naSemana(sem, p.dtConclusao))) : (fotosP || (p.posts || []).length || pendAbertas(p).length || p.status !== 'nao');
    }).map(p => blocoProjRel(p, todasFotos, sem)).join('');
    if (blocos) det += `<div class="rgrp">${esc(g.nome)}</div>${blocos}`;
  });
  app.innerHTML = relBarra(`/u/${encodeURIComponent(uid)}`, `${seletoresRel(u)}
    <label><input type="checkbox" ${UI.relFotos ? 'checked' : ''} onchange="UI.relFotos=this.checked;render()"> Fotos</label>
    <label><select onchange="UI.relFotosTodas=this.value==='1';render()"><option value="0" ${!UI.relFotosTodas ? 'selected' : ''}>Fotos do período</option><option value="1" ${UI.relFotosTodas ? 'selected' : ''}>Todas as fotos</option></select></label>
    <label><input type="checkbox" ${UI.relChk ? 'checked' : ''} onchange="UI.relChk=this.checked;render()"> Checklists</label>
`) + `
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
    ${avancoSemanaHtml(u, sem, ref)}
    <div class="rsec">Previsto para ${fmtD(nx.ini).slice(0, 5)} a ${fmtD(nx.fim).slice(0, 5)}</div>
    ${proximas.length ? `<table class="rt"><thead><tr><th style="width:13mm">Item</th><th>Atividade</th><th class="c" style="width:26mm">Período previsto</th><th class="r" style="width:18mm">Executado</th></tr></thead><tbody>${proximas.map(p => `<tr><td>${esc(p.item)}</td><td>${esc(p.desc)}<br><span style="color:#6b6e80;font-size:8pt">${esc(p.etapa)}</span></td><td class="c">${fmtD(p.pIni).slice(0, 5)} a ${fmtD(p.pFim).slice(0, 5)}</td><td class="r">${pctTxt(avancoProj(p))}</td></tr>`).join('')}</tbody></table>` : '<div class="ck" style="color:#6b6e80">Nenhuma atividade prevista para o período.</div>'}
    ${UI.relPend ? tabelaPend([u], false) : ''}
    <div class="rsec">Cronograma físico — previsto x realizado</div>
    <table class="rt rgantt"><thead><tr><th style="width:11mm">Item</th><th>Atividade</th><th class="c" style="width:10mm">Início</th><th class="c" style="width:10mm">Fim</th><th class="r" style="width:12mm">Peso</th><th class="r" style="width:11mm">Prev.</th><th class="r" style="width:11mm">Real.</th><th style="width:58mm">${escalaG(u, 'rgscale')}</th></tr></thead><tbody>${gantt}</tbody></table>
    <div class="ck" style="color:#6b6e80;font-size:7.5pt">Barra cinza: período previsto · dourado: executado · vermelho: mais de 10 p.p. abaixo do previsto · linha azul: data de referência (${fmtD(ref)}). Previsto calculado pelos dias de trabalho de cada atividade (todos os dias, exceto 25/12 e 01/01); avanço da obra ponderado pelo peso de cada atividade no valor contratado.</div>
    
    ${fotosSemanaHtml(fotosSem, sem)}
    ${UI.relChk && todosConcluidos(u) ? tabelaVistoria(u) : ''}
    <div class="rass"><div>${assinHtml()}${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Brio Engenharia</span></div></div>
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
`) + `
  <div class="rel"><div class="pg">${relTopo('RELATÓRIO GERAL DE ANDAMENTO')}<div class="pg-in">
    <div class="rtitle">Obras de Fim de Ano 26/27</div><div class="rsub">Situação em ${fmtD(isoDia())} · janela ${fmtD(JANELA.ini)} a ${fmtD(JANELA.fim)}${!j.antes && !j.depois ? ` · dia ${j.dia} de ${j.tot}` : ''}</div>
    <div class="rk"><div class="d"><b>${pctTxt(r.pct)}</b><small>Avanço físico geral</small></div><div><b>${us.length}</b><small>Unidades</small></div><div><b>${r.c.con}/${r.ativos}</b><small>Projetos concluídos</small></div><div><b>${r.c.and}</b><small>Em andamento</small></div><div><b>${r.c.nao}</b><small>Não iniciados</small></div></div>
    <div class="rsec">Andamento por unidade</div>
    <table class="rt"><thead><tr><th>Unidade</th><th class="c">Marca</th><th class="c">Proj.</th><th class="c">Concl.</th><th class="c">Andam.</th><th class="c">Não inic.</th><th class="c">Canc.</th><th class="c">Verif. proj.</th><th class="c">Vistoria</th><th class="c">Últ. atualiz.</th><th class="r">Avanço</th></tr></thead><tbody>${us.map(linhaU).join('')}</tbody></table>
    <div class="rsec">Resumo por marca</div>
    <table class="rt"><thead><tr><th>Marca</th><th class="c">Unidades</th><th class="c">Projetos</th><th class="c">Concl.</th><th class="c">Andam.</th><th class="c">Não inic.</th><th class="r">Avanço</th></tr></thead><tbody>${porMarca}</tbody></table>
    ${UI.relPend ? tabelaPend(us, true) : ''}
    ${listas ? `<div class="rsec">Projetos por unidade</div>${listas}` : ''}
    <div class="rass"><div>${assinHtml()}${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Brio Engenharia</span></div></div>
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
    <div class="card" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div style="flex:1;min-width:180px"><b>Versão do app: ${APP_VERSAO}</b><div class="muted">Se a Clara avisou de uma atualização e ela não apareceu, toque ao lado.</div></div><button class="btn" onclick="buscarAtualizacao()">${ICO.sync} Buscar atualização</button></div>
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
    ${ehAdmin() ? `<div class="card"><h2 class="sec" style="margin-top:0">Financeiro · área protegida</h2>
      <p class="muted">Os dados do financeiro são criptografados com a senha do financeiro antes de sair da tela e sincronizam com um repositório próprio, usando um token separado deste acima.</p>
      <label class="f">Token do financeiro${CFG.tokenFin ? ` — o salvo termina em …${esc(CFG.tokenFin.slice(-4))}` : ' — nenhum salvo: usa o token de acesso principal'}</label><input class="i" id="c-tokfin" type="password" value="${esc(CFG.tokenFin || '')}" autocapitalize="off" autocorrect="off" placeholder="github_pat_…">
      <div class="acts"><button class="btn" onclick="salvarTokenFin()">Salvar token do financeiro</button>${finAberto() ? `<button class="btn lt" onclick="finTrocarSenha()">Trocar senha do financeiro</button><button class="btn lt" onclick="finBloquear('Financeiro bloqueado.')">Bloquear agora</button>` : ''}</div></div>` : ''}
    <div class="card"><h2 class="sec" style="margin-top:0">Visual do app</h2>
      <div class="chips">${[['exec', 'Executivo (novo)'], ['classico', 'Clássico (anterior)']].map(([k, l]) => `<button class="chip ${tema() === k ? 'on' : ''}" onclick="setTema('${k}')">${l}</button>`).join('')}</div>
      <p class="muted" style="margin:0">Vale para este aparelho.</p></div>
    <div class="card"><h2 class="sec" style="margin-top:0">Backup manual</h2>      <p class="muted">Arquivo ZIP com todos os dados e fotos (pastas por unidade e projeto). Guarde no app Arquivos / OneDrive.</p>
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
  return { schema: 1, unidades, removidos, alterado: Math.max(local.alterado || 0, remoto.alterado || 0), reembolsos: mesclarLista(local.reembolsos, remoto.reembolsos), cpag: mesclarLista(local.cpag, remoto.cpag), rdos: mesclarLista(local.rdos, remoto.rdos), dets: mesclarLista(local.dets, remoto.dets), supr: mesclarLista(local.supr, remoto.supr), plan: mesclarLista(local.plan, remoto.plan), agenda: mesclarLista(local.agenda, remoto.agenda), acesso: mesclarLista(local.acesso, remoto.acesso), cadFunc: mesclarLista(local.cadFunc, remoto.cadFunc), agPessoas: mesclarLista(local.agPessoas, remoto.agPessoas),
    ccs: mesclarLista(local.ccs, remoto.ccs), fornPub: mesclarLista(local.fornPub, remoto.fornPub), // v3.17: centros de custo e fornecedores (só nomes) para o reembolso
    assin: remoto.assin && (!local.assin || (remoto.assin.upd || 0) >= (local.assin.upd || 0)) ? remoto.assin : local.assin, equipe: eqR ? remoto.equipe : local.equipe, equipeUpd: Math.max(local.equipeUpd || 0, remoto.equipeUpd || 0), eu: remoto.eu || local.eu, aviso: remoto.aviso || local.aviso, pesq: pesqMesclar(local.pesq, remoto.pesq) };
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
/* v3.21: assinatura do Danilo nos documentos. A imagem NÃO fica no site público: está em dados/assinatura.json
   (repositório privado brio-obras-dados); a administração lê e repassa aos repositórios privados da equipe (S.assin). */
const assinOk = () => !!(S.assin && S.assin.img && S.assin.ativa !== false);
const assinHtml = () => assinOk() ? `<img class="assimg" src="${S.assin.img}" alt="">` : '';
async function assinCarregar() {
  if (!ehAdmin() || !navigator.onLine || (S.assin && agora() - (CFG.assinChk || 0) < 6 * 3600e3)) return;
  try { const { dados } = await ghLerJson('dados/assinatura.json', GH_REPO); CFG.assinChk = agora(); await DB.put('cfg', CFG);
    if (dados && dados.img && (!S.assin || (dados.upd || 0) > (S.assin.upd || 0))) { S.assin = { img: dados.img, upd: dados.upd || agora(), ativa: dados.ativa !== false }; S.alterado = agora(); await DB.put('state', S); } } catch (e) { console.warn(e); }
}
async function ghLerJson(caminho, repo) {  const r = await gh('GET', caminho, null, null, repo);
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
    fotosAdiantar().catch(e => console.warn(e));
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
  const antes = JSON.stringify(S.unidades), canonRb = JSON.stringify(S.reembolsos || []) + JSON.stringify(S.rdos || []) + JSON.stringify(S.dets || []) + JSON.stringify(S.supr || []);
  if (dados) S = mesclar(S, dados);
  // equipe de campo: o conjunto de obras é definido pela administração (obra retirada some do aparelho)
  if (dados && !ehAdmin() && dados.eu) { const ids = new Set((dados.unidades || []).map(u => u.id)); S.unidades = S.unidades.filter(u => ids.has(u.id)); S.rdos = (S.rdos || []).filter(r => ids.has(r.uid)); S.dets = (S.dets || []).filter(r => ids.has(r.uid)); S.supr = (S.supr || []).filter(r => ids.has(r.uid)); S.plan = (S.plan || []).filter(r => ids.has(r.uid)); S.acesso = (S.acesso || []).filter(r => ids.has(r.uid)); S.ccs = dados.ccs || []; S.fornPub = dados.fornPub || []; }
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
  const saida = { ...S, unidades: ordId(S.unidades), reembolsos: ordId(S.reembolsos), rdos: ordId(S.rdos), dets: ordId(S.dets || []), supr: ordId(S.supr), fotos: metaFotos(todas).map(({ synced, apagadaNuvem, ...m }) => ({ ...m, remoto: true })), atualizadoEm: new Date().toISOString(), origem: NOME_AP };
  const novo = JSON.stringify(saida, null, 1);
  const mudouNuvem = !dados || canon(dados) !== canon(S) || JSON.stringify((dados.fotos || []).map(f => f.id + f.upd).sort()) !== JSON.stringify(saida.fotos.map(f => f.id + f.upd).sort());
  if (mudouNuvem) { log('Gravando dados na nuvem…'); await ghGravar(ARQ_DADOS, new TextEncoder().encode(novo), `${NOME_AP} ${new Date().toLocaleString('pt-BR')}`, sha); }
  await DB.put('state', S);
  // administração: troca dados com o repositório de cada pessoa da equipe de campo
  let daEquipe = false;
  if (ehAdmin()) for (const a of (S.equipe || [])) {
    try { if (await syncAcomp(a)) daEquipe = true; } catch (e) { log(`ERRO com ${a.nome}: ${e.message}`); }
  }
  await avisarReembolsos(); await avisarCpag(); await avisarSupr(); await avisarDecisoes(); await cpAvisarDecisoes(); await assinCarregar(); await cadCarregar(); await detCarregar();
  if (ehAdmin()) { if (!S.pesq && S.unidades.some(obraConcluida)) await pesqCfg(); try { if ((await pesqColetar()).length) { S.alterado = agora(); await DB.put('state', S); setTimeout(() => syncAgora(false), 2500); } } catch (e) { } }
  if (daEquipe) { S.alterado = agora(); await DB.put('state', S); log('Recebidos lançamentos da equipe de campo.'); setTimeout(() => syncAgora(false), 2500); }
  log(`OK · ${novas.length} foto(s) enviada(s)${antes !== JSON.stringify(S.unidades) ? ' · recebidas atualizações' : ''}`);
  if ((daEquipe || antes !== JSON.stringify(S.unidades) || canonRb !== JSON.stringify(S.reembolsos || []) + JSON.stringify(S.rdos || []) + JSON.stringify(S.dets || []) + JSON.stringify(S.supr || [])) && !location.hash.startsWith('#/p/') && !$('#modal-root').innerHTML) render();
}
async function baixarFoto(f) {
  if (!ghOk() || !navigator.onLine) return false;
  try {
    const r = await gh('GET', f.path, null, 'application/vnd.github.raw', f.repo); if (!r.ok) return false;
    const blob = new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }), thumb = await miniatura(blob);
    const a = await DB.fotoGet(f.id); if (a && a.del) return false; // excluída enquanto baixava
    f.blob = blob; f.thumb = thumb; await DB.fotoPut({ ...(a || f), blob, thumb }); fotoNaTela(f); return true; // não perde legenda alterada enquanto baixava
  } catch { return false; }
}
/* v3.35 (pedido do usuário, 22/12/2026): foto enviada pela equipe aparece sozinha, sem precisar tocar.
   1) o que está na tela sem miniatura entra na fila e aparece assim que baixa; 2) depois de sincronizar, as fotos de obra
   dos últimos FOTO_DIAS dias já descem em segundo plano (as mais antigas descem quando a tela delas é aberta). */
const FOTO_DIAS = 3, FOTO_JUNTAS = 3;
const _filaTela = new Set(), _filaFundo = new Set(), _filaAgora = new Set(); // a tela aberta passa na frente do segundo plano
const fotoTxt = t => `<span class="fesp" style="top:40%;bottom:auto">${t}</span>`;
function fotoEspera(f) {
  if (!f.path || !ghOk() || !navigator.onLine) return fotoTxt('na nuvem');
  _filaTela.add(f.id); setTimeout(fotoAndar, 60); return fotoTxt('carregando…');
}
function fotoAndar() {
  while (_filaAgora.size < FOTO_JUNTAS) {
    const fila = _filaTela.size ? _filaTela : _filaFundo, id = fila.values().next().value; if (!id) return;
    _filaTela.delete(id); _filaFundo.delete(id); if (_filaAgora.has(id)) continue; // já está baixando: aparece quando terminar
    _filaAgora.add(id);
    (async () => {
      const f = await DB.fotoGet(id); if (!f || f.del) return;
      if (f.thumb || f.blob) return fotoNaTela(f);
      if (!await baixarFoto(f)) document.querySelectorAll(`.fth[data-f="${id}"] .fesp`).forEach(e => e.textContent = navigator.onLine ? 'toque para abrir' : 'na nuvem');
    })().catch(e => console.warn(e)).finally(() => { _filaAgora.delete(id); fotoAndar(); });
  }
}
function fotoNaTela(f) {
  document.querySelectorAll(`.fth[data-f="${f.id}"] .fesp`).forEach(e => { const im = new Image(); im.src = urlDe(f.thumb || f.blob); e.replaceWith(im); });
}
async function fotosAdiantar() {
  if (!ghOk() || !navigator.onLine) return;
  document.querySelectorAll('.fth[data-f] .fesp').forEach(e => { e.textContent = 'carregando…'; _filaTela.add(e.parentNode.dataset.f); });
  if (!(navigator.connection && navigator.connection.saveData)) { // economia de dados ligada: só o que está na tela
    const obras = new Set(S.unidades.flatMap(u => [u.id, 'rdo:' + u.id])), desde = isoDia(new Date(agora() - FOTO_DIAS * 864e5));
    (await DB.fotosTodas()).filter(f => !f.del && !f.blob && !f.thumb && f.path && obras.has(f.unidadeId) && String(f.data).slice(0, 10) >= desde)
      .sort((a, b) => b.data.localeCompare(a.data)).forEach(f => _filaFundo.add(f.id));
  }
  fotoAndar();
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
  diario: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v4M16 3v4M8 11h8M8 15h5"/></svg>',
  caixa: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/></svg>',
  recibo: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>',
});
const ehAdmin = () => CFG.perfil !== 'acomp';
const HOME_OBRAS = () => ehAdmin() ? '/fda' : '/';
const repoAcomp = id => 'brio-acomp-' + id;
const CATS = { ali: 'Alimentação', desl: 'Deslocamento / combustível', frete: 'Frete', mat: 'Material', mo: 'Mão de obra', adpass: 'Adiantamento de passagem', adsal: 'Adiantamento de salário' };
const CATS_CURTO = { ali: 'Alimentação', desl: 'Desloc./combust.', frete: 'Frete', mat: 'Material', mo: 'Mão de obra', adpass: 'Adiant. passagem', adsal: 'Adiant. salário' };
/* adiantamentos (pedido do usuário, 14/12/2026): passagem ou salário, pedidos pela mesma tela do reembolso. O de salário é pago na sexta-feira da semana,
   com pedido feito no mínimo 2 dias antes; não entram como custo da obra (são descontados do salário/folha). */
const CATS_ADI = ['adpass', 'adsal'], rbAdi = r => CATS_ADI.includes(r && r.cat);
/* v3.33 (decisão do usuário, 22/12/2026): a LINHA DE ORÇAMENTO que a pessoa escolhe no pedido é a linha em que ele entra nos Lançamentos.
   Vale para reembolsos (r.linha) e contas a pagar. Pedidos anteriores, sem linha escolhida: vale o tipo de custo marcado. */
const RB_LINHA = { mat: 'mat', mo: 'mo', ali: 'rb', frete: 'rb', desl: 'adm', adpass: 'adm', adsal: 'adm' };
const pedLinha = (r, cp) => LINHAS[r.linha] ? r.linha : cp ? 'mat' : RB_LINHA[r.cat] || 'rb';
const linhasPedido = cp => Object.entries(LINHAS).filter(([k]) => cp ? k !== 'rb' && (k !== 'imp' || ehAdmin()) : k !== 'imp');
let _pedLinha = '';
function pedLinhaSel(k) { _pedLinha = k; document.querySelectorAll('.pedl .chip').forEach(b => b.classList.toggle('on', b.dataset.k === k)); }
const pedLinhaChips = (cp, dis) => `<label class="f">Linha de orçamento *</label><div class="chips pedl">${linhasPedido(cp).map(([k, l]) => `<button type="button" class="chip ${_pedLinha === k ? 'on' : ''}" data-k="${k}" ${dis} onclick="pedLinhaSel('${k}')">${l}</button>`).join('')}</div><p class="muted" style="margin:4px 0 0;font-size:12.5px">O gasto entra nesta linha no financeiro da obra.</p>`;
/* a administração corrige a linha a qualquer momento, mesmo depois de pago */
const pedLinhaAdm = (r, cp) => !ehAdmin() ? '' : `<label class="f">Linha de orçamento</label><select class="i" onchange="pedLinhaMudar('${r.id}',${cp ? 1 : 0},this.value)">${linhasPedido(cp).concat(linhasPedido(cp).some(([k]) => k === pedLinha(r, cp)) ? [] : [[pedLinha(r, cp), LINHAS[pedLinha(r, cp)]]]).map(([k, l]) => `<option value="${k}" ${pedLinha(r, cp) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
function pedLinhaMudar(id, cp, k) {
  const r = ((cp ? S.cpag : S.reembolsos) || []).find(x => x.id === id); if (!r || !ehAdmin() || !LINHAS[k] || pedLinha(r, cp) === k) return;
  (r.hist = r.hist || []).push({ ts: agora(), txt: `Linha de orçamento: ${LINHAS[pedLinha(r, cp)]} → ${LINHAS[k]}` });
  r.linha = k; tocar(r); salvar(); render(); toast(`${r.num} agora está em ${LINHAS[k]}.`);
}
const dowIso = iso => new Date(iso + 'T12:00:00').getDay();
const sextaAdi = (base = isoDia()) => { let n = (5 - dowIso(base) + 7) % 7; if (n < 2) n += 7; return somaDias(base, n); }; // 1ª sexta com 2 dias de antecedência
const AVISO_ADSAL = () => `O adiantamento de salário é pago na <b>sexta-feira</b> da semana e precisa ser pedido com no mínimo <b>2 dias de antecedência</b> (até quarta-feira). Pedido feito hoje: pago na sexta <b>${fmtD(sextaAdi())}</b>.`;
const RB_ST = { pend: 'Aguardando aprovação', apr: 'Aprovado · a pagar', rec: 'Recusado', pago: 'Pago' };
const brl = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numBR = s => { s = String(s || '').replace(/[R$\s]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const n = parseFloat(s); return isFinite(n) ? Math.round(n * 100) / 100 : 0; };
/* formatação automática enquanto digita (vale para todos os campos):
   valores em reais (.money input / data-rs): digita só números → 19815060 vira 198.150,60
   CPF/CNPJ (data-mask="doc"): 000.000.000-00 · 54.033.726/0001-50 · telefone (data-mask="tel"): (21) 99999-9999 */
const agrupar = (d, tam, sep) => { let o = '', i = 0; tam.forEach((t, k) => { if (i >= d.length) return; if (k) o += sep[k - 1]; o += d.slice(i, i + t); i += t; }); return o; };
const MASCARAS = {
  rs: v => { const d = v.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 13); return d ? (Number(d) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''; },
  doc: v => { const d = v.replace(/\D/g, '').slice(0, 14); return d.length <= 11 ? agrupar(d, [3, 3, 3, 2], ['.', '.', '-']) : agrupar(d, [2, 3, 3, 4, 2], ['.', '.', '/', '-']); },
  cep: v => agrupar(v.replace(/\D/g, '').slice(0, 8), [5, 3], ['-']),
  tel: v => { let d = v.replace(/\D/g, ''); if (d.length > 11 && d.startsWith('55')) d = d.slice(2); d = d.slice(0, 11); if (d.length <= 2) return d ? `(${d}` : ''; const r = d.slice(2); return `(${d.slice(0, 2)}) ` + (r.length <= 4 ? r : r.length <= 8 ? `${r.slice(0, 4)}-${r.slice(4)}` : `${r.slice(0, 5)}-${r.slice(5)}`); },
};
document.addEventListener('input', e => { // fase de captura: formata antes dos oninput de cada campo (que já leem o valor formatado)
  const el = e.target; if (!el || !el.matches || el.tagName !== 'INPUT') return;
  const tipo = el.matches('.money input, input[data-rs]') ? 'rs' : el.dataset.mask; if (!MASCARAS[tipo]) return;
  const novo = MASCARAS[tipo](el.value); if (novo !== el.value) el.value = novo;
}, true);
const iniciais = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() || 'EQ';
const rbs = () => (S.reembolsos || []).filter(r => !r.del);
/* v3.14: a administração (Danilo, financeiro) também pede reembolso — fica registrado e passa pela mesma aprovação */
/* v3.16: Danilo e Financeiro usam o mesmo token; cada aparelho da administração diz uma vez quem o usa.
   Os dois veem exatamente a mesma coisa; muda só quem aparece nas decisões e quem recebe os avisos. */
function quemAparelhoModal(depois) {
  const ls = rbPessoasEscr();
  modal(`<div class="modal"><h3>Quem usa este aparelho?</h3>
    <p class="muted" style="margin:0 0 10px">Você e o financeiro veem exatamente as mesmas informações. Isto só serve para registrar quem aprovou ou recusou cada reembolso e para avisar a pessoa certa. Dá para trocar depois na Agenda.</p>
    <div class="acts" style="flex-wrap:wrap">${ls.map(p => `<button class="btn gold" onclick="quemAparelhoOk('${esc(p.id)}')">${esc(p.nome)}</button>`).join('')}</div></div>`);
  quemAparelhoModal._depois = depois;
}
async function quemAparelhoOk(id) {
  const p = rbPessoasEscr().find(x => x.id === id); if (!p) return;
  if (p.novo) { S.agPessoas = S.agPessoas || []; S.agPessoas.push({ id: p.id, nome: p.nome, adm: true, topico: agTopico(), upd: agora() }); salvar(); }
  CFG.agEu = id; await DB.put('cfg', CFG); fecharModal(); toast(`Este aparelho: ${p.nome}.`);
  const f = quemAparelhoModal._depois; quemAparelhoModal._depois = null; if (f) f(); else render();
}
/* v3.17 (pedido do usuário, 13/12/2026): no pedido de reembolso, o centro de custo aparece com o NOME DA OBRA
   cadastrado no financeiro (ex.: "pH Jockey obras de reforma 27"), porque um cliente pode ter várias obras e contratos.
   A equipe não abre o cofre: o app da administração publica em S.ccs só id, código, nome, unidade e situação (sem valores),
   e cada pessoa da equipe recebe só os centros de custo das obras dela. Fornecedores: S.fornPub só com o nome. */
const ccVivos = () => (S.ccs || []).filter(c => !c.del && c.st !== 'can');
function rbCentros() {
  const us = unidadesOrdenadas(), uids = new Set(us.map(u => u.id));
  const cs = ccVivos().filter(c => ehAdmin() || uids.has(c.uid)).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
  const comCc = new Set(cs.map(c => c.uid).filter(Boolean));
  return [...cs.map(c => ({ v: 'cc:' + c.id, nome: c.nome, uid: c.uid || '', ccId: c.id })),
    ...us.filter(u => !comCc.has(u.id)).map(u => ({ v: 'u:' + u.id, nome: u.nome, uid: u.id }))]; // obra ainda sem centro de custo no financeiro
}
const rbCCNome = r => { if (r && !r.ccId && !r.uid) return 'Sem obra'; const c = r && r.ccId && (S.ccs || []).find(x => x.id === r.ccId); return c ? c.nome : nomeUnidade(r && r.uid); };
const rbCCKey = r => r.ccId ? 'cc:' + r.ccId : 'u:' + r.uid;
const fornLista = () => { const vistos = new Set(); return (S.fornPub || []).filter(f => !f.del).sort((a, b) => a.nome.localeCompare(b.nome, 'pt')).filter(f => { const k = normNome(f.nome); if (vistos.has(k)) return false; vistos.add(k); return true; }); }; // nunca repete o mesmo nome na lista
function ccPublicar() { // administração com o financeiro aberto: atualiza a lista pública (só nomes)
  if (!finAberto() || !ehAdmin()) return; let mud = false;
  const sinc = (lista, itens) => {
    const out = [...(lista || [])], atual = new Map(out.map(x => [x.id, x])), vistos = new Set();
    itens.forEach(n => { vistos.add(n.id); const a = atual.get(n.id);
      if (!a) { out.push({ ...n, upd: agora() }); mud = true; }
      else if (a.del || Object.keys(n).some(k => (a[k] ?? '') !== (n[k] ?? ''))) { Object.assign(a, n, { del: false, upd: agora() }); mud = true; } });
    out.forEach(a => { if (!vistos.has(a.id) && !a.del) { a.del = true; a.upd = agora(); mud = true; } });
    return out;
  };
  S.ccs = sinc(S.ccs, obrasProj().map(o => ({ id: o.id, cod: o.cod || '', nome: o.nome || o.cod || '', uid: o.uid || '', st: o.status || '' })));
  S.fornPub = sinc(S.fornPub, finPessoas('forn').map(p => ({ id: p.id, nome: p.nome })));
  if (mud) salvar();
}
/* v3.17.2: cadastros repetidos (a lista de fornecedores foi importada em dois cofres que depois foram unidos).
   Une pelo mesmo tipo + mesmo nome (sem acento/maiúsculas) ou mesmo CPF/CNPJ; fica o mais usado (ou o mais antigo),
   completa os campos vazios com os da cópia e passa lançamentos, contratos e reembolsos para ele. Roda sozinho, sem perder nada. */
const normNome = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
function finUnirRepetidos() {
  if (!finAberto() || !ehAdmin()) return 0;
  const vivos = (FIN.pessoas || []).filter(p => !p.del), grupo = new Map(), chave = new Map();
  vivos.forEach(p => {
    const ks = [p.tipo + '|n:' + normNome(p.nome)], dig = String(p.doc || '').replace(/\D/g, ''); if (dig.length >= 11) ks.push(p.tipo + '|d:' + dig);
    let g = ks.map(k => chave.get(k)).find(Boolean); if (!g) { g = []; grupo.set(p.id, g); }
    g.push(p); ks.forEach(k => chave.set(k, g));
  });
  const usos = id => (FIN.lanc || []).filter(l => !l.del && l.pid === id).length + (FIN.contratos || []).filter(c => !c.del && c.pid === id).length;
  let n = 0;
  new Set(chave.values()).forEach(g => {
    if (g.length < 2) return;
    const [fica, ...saem] = [...g].sort((a, b) => usos(b.id) - usos(a.id) || (a.criado || a.upd || 0) - (b.criado || b.upd || 0));
    saem.forEach(d => {
      ['doc', 'pix', 'tel', 'email', 'resp', 'esp'].forEach(k => { if (!fica[k] && d[k]) fica[k] = d[k]; });
      (FIN.lanc || []).forEach(l => { if (l.pid === d.id) { l.pid = fica.id; l.forn = fica.nome; l.upd = agora(); } });
      (FIN.contratos || []).forEach(c => { if (c.pid === d.id) { c.pid = fica.id; c.upd = agora(); } });
      (S.reembolsos || []).forEach(r => { if (r.fornId === d.id) { r.fornId = fica.id; r.fornNome = fica.nome; tocar(r); } });
      d.del = true; d.unidoA = fica.id; d.upd = agora(); n++;
    });
    fica.upd = agora();
  });
  if (n) { log(`${n} cadastro(s) repetido(s) unido(s).`); finSalvar(); salvar(); }
  return n;
}
function rbImportarForn() { // fornecedor cadastrado na hora pela equipe → entra no cadastro do financeiro (sem duplicar)
  if (!finAberto() || !ehAdmin()) return; let n = 0, mud = false;
  (S.reembolsos || []).filter(r => r.fornNovo && r.fornNovo.nome).forEach(r => {
    const f = r.fornNovo, dig = String(f.doc || '').replace(/\D/g, '');
    let p = finPessoas('forn').find(x => (dig && String(x.doc || '').replace(/\D/g, '') === dig) || x.nome.toLowerCase() === f.nome.toLowerCase());
    if (!p) { p = { id: novoId(), tipo: 'forn', nome: f.nome, doc: fmtDoc(f.doc), pix: '', tel: f.tel || '', email: f.email || '', resp: f.resp || '', esp: 'material', obs: `Cadastrado no pedido de reembolso ${r.num} (${r.pessoaNome || ''})`, criado: agora(), upd: agora() }; FIN.pessoas = FIN.pessoas || []; FIN.pessoas.push(p); n++; }
    r.fornId = p.id; r.fornNome = p.nome; delete r.fornNovo; tocar(r); mud = true; // os dados do fornecedor ficam só no cofre
  });
  if (n) { finSalvar(); toast(`${n} fornecedor(es) novo(s) dos pedidos de reembolso entrou(aram) no cadastro.`, 4000); }
  if (mud) salvar();
}
function rbPessoasEscr() {
  const ls = agPessoas().filter(p => p.adm || !(S.equipe || []).some(a => a.id === p.id)).map(p => ({ id: p.id, nome: p.nome }));
  if (!ls.some(p => /financeiro/i.test(p.nome))) ls.push({ id: 'adm-financeiro', nome: 'Financeiro', novo: true });
  return ls;
}
const soma = ls => ls.reduce((a, r) => a + (+r.valor || 0), 0);
const nomeUnidade = id => { const u = unidade(id); return u ? u.nome.replace(/ \(Infantil\)/, '') : '—'; };
const eu = () => S.eu || { id: CFG.pessoaId || '', nome: 'Equipe de campo' };
const mesDe = d => String(d || '').slice(0, 7);
const nomeMes = m => { if (!m) return 'Todos os meses'; const [a, b] = m.split('-'); return `${['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+b - 1]} de ${a}`; };
const ordId = ls => [...(ls || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
const canon = o => JSON.stringify([ordId(o.unidades), [...(o.removidos || [])].map(r => r.id + ':' + r.ts).sort(), ordId(o.reembolsos), ordId(o.cpag), ordId(o.rdos), ordId(o.dets), ordId(o.supr), ordId(o.plan), ordId(o.agenda), ordId(o.acesso), ordId(o.cadFunc), ordId(o.agPessoas), ordId(o.ccs), ordId(o.fornPub), o.equipe || null, o.equipeUpd || 0, o.eu || null, o.pesq ? (o.pesq.chaves || []).map(c => c.pub).join() : null, o.assin ? o.assin.upd : 0]);
const rbTag = r => `<span class="rbst rb-${r.status}">${RB_ST[r.status] || r.status}</span>`;
const nomePessoa = id => ((S.equipe || []).find(a => a.id === id) || {}).nome || ((S.reembolsos || []).find(r => r.pessoaId === id) || {}).pessoaNome || id;
function navLado(rota) {
  const on = c => c ? 'class="on"' : '', npr = ehAdmin() ? rbs().filter(r => r.status === 'pend').length : 0, npg = ehAdmin() ? (S.cpag || []).filter(r => !r.del && r.status === 'pend').length : 0;
  const pend = `<a href="#${HOME_OBRAS()}" onclick="setTimeout(()=>{const e=document.getElementById('sec-pend');e&&e.scrollIntoView({behavior:'smooth'})},250)">${ICO.alerta} Pendências</a>`;
  return ehAdmin() ? `<a href="#/" ${on(!rota)}>${ICO.home} Início</a><a href="#/fda" ${on(rota === 'fda')}>${ICO.obra} Obras fim de ano</a><a href="#/fin" ${on(/^(fin|reemb)/.test(rota))}>${ICO.fin} Financeiro${npr ? `<em class="nb">${npr}</em>` : ''}</a><a href="#/pagar" ${on(rota === 'pagar')}>${ICO.doc} Contas a pagar${npg ? `<em class="nb">${npg}</em>` : ''}</a><a href="#/prop" ${on(/^prop/.test(rota))}>${ICO.doc} Propostas</a><a href="#/agenda" ${on(rota === 'agenda')}>${ICO.cal} Agenda</a><a href="#/equipe" ${on(rota === 'equipe')}>${ICO.equipe} Equipe de campo</a><a href="#/rel/geral">${ICO.doc} Relatório geral</a><a href="#/config" ${on(rota === 'config')}>${ICO.gear} Configurações</a>`
    : `<a href="#/" ${on(!rota)}>${ICO.obra} Minhas obras</a><a href="#/reemb" ${on(rota === 'reemb')}>${ICO.recibo} Solicitações</a><a href="#/pagar" ${on(rota === 'pagar')}>${ICO.doc} Contas a pagar</a><a href="#/agenda" ${on(rota === 'agenda')}>${ICO.cal} Agenda</a><a href="#/config" ${on(rota === 'config')}>${ICO.gear} Configurações</a>`;
}
function navBarra(rota) {
  const b = (on, acao, ico, txt) => `<button class="${on ? 'on' : ''}" onclick="${acao}">${ico}<span>${txt}</span></button>`, npr = ehAdmin() ? rbs().filter(r => r.status === 'pend').length : 0;
  return ehAdmin() ? b(!rota, "ir('/')", ICO.home, 'Início') + b(rota === 'fda', "ir('/fda')", ICO.obra, 'Obras') + b(/^(fin|reemb)/.test(rota), "ir('/fin')", ICO.fin, 'Financeiro' + (npr ? ` (${npr})` : '')) + b(/^prop/.test(rota), "ir('/prop')", ICO.doc, 'Propostas') + b(rota === 'agenda', "ir('/agenda')", ICO.cal, 'Agenda') + b(false, 'syncAgora(true)', ICO.sync, 'Sincronizar') + b(rota === 'config', "ir('/config')", ICO.gear, 'Ajustes')
    : b(!rota, "ir('/')", ICO.obra, 'Obras') + b(rota === 'reemb', "ir('/reemb')", ICO.recibo, 'Solicitações') + b(rota === 'pagar', "ir('/pagar')", ICO.doc, 'A pagar') + b(rota === 'agenda', "ir('/agenda')", ICO.cal, 'Agenda') + b(false, "ir('/reemb')", ICO.plus, 'Solicitar') + b(false, 'syncAgora(true)', ICO.sync, 'Sincronizar') + b(rota === 'config', "ir('/config')", ICO.gear, 'Ajustes');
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
        const antes = canon({ unidades: S.unidades, reembolsos: S.reembolsos, cpag: S.cpag, rdos: S.rdos, dets: S.dets, supr: S.supr, plan: S.plan, agenda: S.agenda, acesso: S.acesso });
        const m = mesclar({ unidades: S.unidades.filter(u => ids.has(u.id)), removidos: S.removidos || [], reembolsos: S.reembolsos || [], cpag: S.cpag || [], rdos: (S.rdos || []).filter(r => ids.has(r.uid)), dets: (S.dets || []).filter(r => ids.has(r.uid)), supr: (S.supr || []).filter(r => ids.has(r.uid)) },
          { unidades: (dados.unidades || []).filter(u => ids.has(u.id)), removidos: dados.removidos || [], reembolsos: (dados.reembolsos || []).filter(r => r.pessoaId === a.id), cpag: (dados.cpag || []).filter(r => r.pessoaId === a.id), rdos: (dados.rdos || []).filter(r => ids.has(r.uid)), dets: (dados.dets || []).filter(r => ids.has(r.uid)), supr: (dados.supr || []).filter(r => ids.has(r.uid)) });
        const mapa = new Map(m.unidades.map(u => [u.id, u]));
        S.unidades = S.unidades.map(u => mapa.get(u.id) || u); S.removidos = m.removidos; S.reembolsos = m.reembolsos; S.cpag = m.cpag; S.rdos = [...(S.rdos || []).filter(r => !ids.has(r.uid)), ...m.rdos]; S.dets = [...(S.dets || []).filter(r => !ids.has(r.uid)), ...m.dets]; S.supr = [...(S.supr || []).filter(r => !ids.has(r.uid)), ...m.supr];
        S.plan = mesclarLista(S.plan, (dados.plan || []).filter(x => ids.has(x.uid))); S.agenda = mesclarLista(S.agenda, (dados.agenda || []).filter(x => x.dono === a.id)); S.acesso = mesclarLista(S.acesso, (dados.acesso || []).filter(x => ids.has(x.uid))); S.cadFunc = mesclarLista(S.cadFunc, dados.cadFunc || []); // planejamento das obras dela e a agenda dela
        for (const f of dados.fotos || []) { // fotos e comprovantes que a pessoa enviou ficam no repositório dela
          const l = await DB.fotoGet(f.id);
          if (!l) { if (!f.del) await DB.fotoPut({ ...f, blob: null, thumb: null, synced: true, remoto: true, repo }); }
          else if ((f.upd || 0) > (l.upd || 0)) await DB.fotoPut({ ...l, legenda: f.legenda, fase: f.fase, noRel: f.noRel, upd: f.upd, del: f.del || l.del, repo });
        }
        mudouAqui = antes !== canon({ unidades: S.unidades, reembolsos: S.reembolsos, cpag: S.cpag, rdos: S.rdos, dets: S.dets, supr: S.supr, plan: S.plan, agenda: S.agenda, acesso: S.acesso });
      }
      const saida = { schema: 1, eu: { id: a.id, nome: a.nome, email: a.email || '', ...(S.aviso && S.aviso.topico ? { aviso: S.aviso.topico } : {}), ...((agVivos(S.agPessoas).find(x => x.id === 'danilo') || {}).topico ? { avisoDan: agVivos(S.agPessoas).find(x => x.id === 'danilo').topico } : {}), ...(S.pesq && S.pesq.pub ? { pesq: { pub: S.pesq.pub, topico: S.pesq.topico } } : {}) }, unidades: ordId(S.unidades.filter(u => ids.has(u.id))),
        removidos: (S.removidos || []).filter(x => [...ids].some(i => String(x.id).startsWith(i))), reembolsos: ordId((S.reembolsos || []).filter(r => r.pessoaId === a.id)), cpag: ordId((S.cpag || []).filter(r => r.pessoaId === a.id)), rdos: ordId((S.rdos || []).filter(r => ids.has(r.uid))), dets: ordId((S.dets || []).filter(r => ids.has(r.uid))), supr: ordId((S.supr || []).filter(r => ids.has(r.uid))),
        ...(S.assin ? { assin: S.assin } : {}), plan: ordId((S.plan || []).filter(x => ids.has(x.uid))), acesso: ordId((S.acesso || []).filter(x => ids.has(x.uid))), cadFunc: ordId(S.cadFunc || []), agenda: ordId((S.agenda || []).filter(x => !x.priv || x.dono === a.id)), agPessoas: ordId(agPessoasPara(a.id)),
        ccs: ordId((S.ccs || []).filter(c => ids.has(c.uid))), fornPub: ordId(S.fornPub || []), // só os centros de custo das obras dela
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
/* v3.26.2: aviso da equipe vai ao canal da administração E ao canal pessoal do Danilo (o celular dele assina o pessoal) */
const topEquipe = () => [...new Set([S.eu && S.eu.aviso, S.eu && S.eu.avisoDan].filter(Boolean))];
async function ntfyEquipe(opts) { let ok = false; for (const t of topEquipe()) { try { const x = await fetch('https://ntfy.sh/' + encodeURIComponent(t), { method: 'POST', ...opts }); if (x.ok) ok = true; } catch (e) { } } return { ok }; }
async function avisarReembolsos() {
  const top = topEquipe()[0]; if (ehAdmin() || !top) return;
  const novos = rbs().filter(r => r.pessoaId === eu().id && r.status === 'pend' && !r.avisado); if (!novos.length) return;
  try {
    const r = await ntfyEquipe({ body: `${eu().nome} enviou ${novos.length === 1 ? '1 pedido' : novos.length + ' pedidos'} de ${novos.every(rbAdi) ? 'adiantamento (' + [...new Set(novos.map(x => CATS[x.cat].replace('Adiantamento de ', '')))].join(' e ') + ')' : novos.some(rbAdi) ? 'reembolso/adiantamento' : 'reembolso'} para aprovação.`,
      headers: { Title: novos.every(rbAdi) ? 'Brio - pedido de adiantamento' : 'Brio - novo pedido de reembolso', Tags: 'receipt', Priority: 'high', Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/reemb' } });
    if (r.ok) { novos.forEach(x => { x.avisado = true; }); await DB.put('state', S); log('Financeiro avisado do novo pedido.'); }
  } catch (e) { log('Aviso ao financeiro não enviado agora (vai na próxima sincronização).'); }
}

/* ---------- v3.13: quem pediu o reembolso recebe no celular a decisão (aprovado, recusado com o motivo, pago) ----------
   Vai pelo canal de aviso da própria pessoa (o mesmo da agenda: S.agPessoas[].topico). Sem valores na mensagem.
   Sai na hora da decisão; sem internet, vai na próxima sincronização (r.avisoDec guarda o que já foi avisado). */
const rbChaveDec = r => r.status === 'pago' ? 'pago:' + (r.pagoEm || '') : (r.status === 'apr' || r.status === 'rec') && r.decisao ? r.status + ':' + r.decisao.ts : '';
const _rbCarga = Date.now(); // o que foi decidido depois que o app abriu sempre avisa
async function avisarDecisoes() {
  if (!ehAdmin()) return; let n = 0;
  if (!CFG.decAvIni) { rbs().forEach(r => { const k = rbChaveDec(r); if (k && r.avisoDec !== k && (r.upd || 0) < _rbCarga) { r.avisoDec = k; tocar(r); n++; } }); CFG.decAvIni = agora(); await DB.put('cfg', CFG); } // decisões de antes da v3.13 não geram aviso
  if (navigator.onLine) agGarantir();
  // v3.16: decisão (aprovar/recusar) tomada por outra pessoa da administração (ex.: Financeiro) avisa o Danilo.
  // Mesmo token, aparelhos diferentes: quem decidiu fica em r.decisao.porId ("Quem usa este aparelho"); só o aparelho de quem decidiu envia.
  const dan = agVivos(S.agPessoas).find(x => x.id === 'danilo');
  for (const r of navigator.onLine && dan && dan.topico ? rbs() : []) {
    if (!(r.status === 'apr' || r.status === 'rec') || !r.decisao || !r.decisao.porId || r.decisao.porId === 'danilo' || r.decisao.porId !== agEuId()) continue;
    const k = rbChaveDec(r); if (!k || r.avisoAdm === k) continue;
    const desc = String(r.desc || CATS[r.cat] || '').slice(0, 60), ob = rbCCNome(r), quem = agPrim(r.decisao.por || agNome(r.decisao.porId)), de = r.pessoaNome || nomePessoa(r.pessoaId);
    const m = r.status === 'apr' ? { t: `${quem} aprovou o reembolso ${r.num}`, b: `Pedido de ${de}: ${desc} · ${ob}.`, tag: 'white_check_mark' }
      : { t: `${quem} recusou o reembolso ${r.num}`, b: `Pedido de ${de}: ${desc} · ${ob}.\nMotivo: ${r.motivo || '-'}`, tag: 'x' };
    try {
      const res = await fetch('https://ntfy.sh/' + encodeURIComponent(dan.topico), { method: 'POST', body: m.b, headers: { Title: m.t.normalize('NFD').replace(/[̀-ͯ]/g, ''), Tags: m.tag, Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/fin/reemb' } });
      if (res.ok) { r.avisoAdm = k; tocar(r); n++; }
    } catch (e) { break; }
  }
  for (const r of navigator.onLine ? rbs() : []) {
    const k = rbChaveDec(r); if (!k || r.avisoDec === k || !r.pessoaId) continue;
    if (r.pessoaId === agEuId()) { r.avisoDec = k; tocar(r); n++; continue; } // o próprio pedido: não avisa a si mesmo
    const p = agVivos(S.agPessoas).find(x => x.id === r.pessoaId); if (!p || !p.topico) continue;
    const desc = String(r.desc || CATS[r.cat] || '').slice(0, 60), ob = rbCCNome(r);
    const m = r.status === 'apr' ? { t: `Reembolso ${r.num} aprovado`, b: `Seu pedido ${r.num} (${desc} · ${ob}) foi aprovado e vai para pagamento.`, tag: 'white_check_mark' }
      : r.status === 'rec' ? { t: `Reembolso ${r.num} recusado - ajustar`, b: `Seu pedido ${r.num} (${desc} · ${ob}) foi recusado.\nMotivo: ${r.motivo || '-'}\nAbra o app, toque no pedido, ajuste e reenvie.`, tag: 'warning', pri: 'high' }
      : { t: `Reembolso ${r.num} pago`, b: `Seu pedido ${r.num} (${desc} · ${ob}) foi pago.`, tag: 'moneybag' };
    try {
      const res = await fetch('https://ntfy.sh/' + encodeURIComponent(p.topico), { method: 'POST', body: m.b, headers: { Title: m.t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), Tags: m.tag, Priority: m.pri || 'default', Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/reemb' } });
      if (res.ok) { r.avisoDec = k; tocar(r); n++; } // tocar: a marca sincroniza e o outro aparelho da administração não repete o aviso
    } catch (e) { break; }
  }
  if (n) { S.alterado = agora(); await DB.put('state', S); log(`${n} aviso(s) de decisão de reembolso registrado(s).`); }
}

/* ================= PLANEJAMENTO DA OBRA + AGENDA COMPARTILHADA (v3.12) =================
   S.plan: ações de cada obra (reunião, validação de infraestrutura, cobrar, visita com fornecedor…) com data e responsável.
   S.agenda: compromissos de cada pessoa. Quem participa da agenda vê os compromissos dos outros (menos os "só eu").
   S.agPessoas: quem participa (administração + equipe de campo), cada um com o SEU canal de aviso (ntfy). Os lembretes
   (resumo do dia às 7h e aviso perto da hora) saem da rotina do PC, que manda a cada pessoa só o que é dela. */
const PLAN_TIPOS = { reuniao: ['Reunião', '👥'], validacao: ['Validação de infraestrutura', '✅'], cobranca: ['Cobrar', '📣'], visita: ['Visita com fornecedor', '🚚'], outro: ['Outro', '📌'] };
const AG_CORES = ['#111143', '#B1822A', '#2E7D4F', '#5B6BBF', '#B3261E', '#7A4FA0', '#1D7A8C', '#8C5A1D'];
const agTopico = () => 'brio-ag-' + Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const agVivos = l => (l || []).filter(x => !x.del);
function agPessoas() {
  const m = new Map(); agVivos(S.agPessoas).forEach(p => m.set(p.id, { ...p }));
  if (ehAdmin()) {
    if (!m.has('danilo')) m.set('danilo', { id: 'danilo', nome: RESPONSAVEL, adm: true });
    (S.equipe || []).forEach(a => { const p = m.get(a.id); if (!p) m.set(a.id, { id: a.id, nome: a.nome }); else p.nome = a.nome; });
  }
  return [...m.values()].sort((a, b) => (b.adm ? 1 : 0) - (a.adm ? 1 : 0) || a.nome.localeCompare(b.nome));
}
function agGarantir() { // administração: todos com registro e canal de aviso próprio
  if (!ehAdmin()) return; let mud = false; S.agPessoas = S.agPessoas || [];
  agPessoas().forEach(p => { const r = S.agPessoas.find(x => x.id === p.id);
    if (!r) { S.agPessoas.push({ id: p.id, nome: p.nome, adm: !!p.adm, topico: agTopico(), upd: agora() }); mud = true; }
    else if (!r.topico || r.nome !== p.nome) { r.topico = r.topico || agTopico(); r.nome = p.nome; r.upd = agora(); mud = true; } });
  if (mud) salvar();
}
const agEuId = () => ehAdmin() ? (CFG.agEu || 'danilo') : eu().id;
const agNome = id => (agPessoas().find(p => p.id === id) || {}).nome || (id === 'danilo' ? RESPONSAVEL : id || '—');
const agCor = id => { const ix = agPessoas().findIndex(p => p.id === id); return AG_CORES[(ix < 0 ? 0 : ix) % AG_CORES.length]; };
const agPrim = n => String(n || '').split(' ')[0];
function agItens() {
  const ag = agVivos(S.agenda).map(x => ({ ...x, src: 'ag' }));
  const pl = agVivos(S.plan).filter(x => x.data && unidade(x.uid)).map(x => ({ ...x, src: 'plan', dono: x.resp || 'danilo' }));
  return [...ag, ...pl].filter(x => !x.priv || x.dono === agEuId());
}
const agTxtItem = x => x.src === 'plan' ? `${PLAN_TIPOS[x.tipo] ? PLAN_TIPOS[x.tipo][0] + ': ' : ''}${x.titulo}${x.com ? ' · ' + x.com : ''}` : x.titulo;
const diaSem = iso => ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][new Date(iso + 'T12:00').getDay()];

/* ---------- planejamento dentro da obra ---------- */
const planDa = uid => agVivos(S.plan).filter(x => x.uid === uid);
const planAbertos = uid => planDa(uid).filter(x => !x.feito);
function planLinha(x, comObra) {
  const t = PLAN_TIPOS[x.tipo] || PLAN_TIPOS.outro, hoje = isoDia(), atr = !x.feito && x.data && x.data < hoje;
  return `<div class="plli ${x.feito ? 'feito' : ''} ${atr ? 'atr' : ''}">
    <button class="plck" onclick="planFeito('${esc(x.id)}')" title="${x.feito ? 'Reabrir' : 'Marcar como feito'}">${x.feito ? '✓' : ''}</button>
    <div class="plt" onclick="planModal('${esc(x.uid)}','${esc(x.id)}')"><b>${t[1]} ${esc(x.titulo)}</b>
      <span class="muted">${esc(t[0])}${x.com ? ' · ' + esc(x.com) : ''}${comObra ? ' · ' + esc(nomeUnidade(x.uid)) : ''}</span>
      <span class="pld">${x.data ? `<span class="${atr ? 'plat' : ''}">${fmtD(x.data).slice(0, 5)} (${diaSem(x.data).slice(0, 3)})${x.hora ? ' ' + esc(x.hora) : ''}${atr ? ' · atrasado' : ''}</span>` : '<span class="muted">sem data</span>'}
        <span class="agp"><i style="background:${agCor(x.resp || 'danilo')}"></i>${esc(agPrim(agNome(x.resp || 'danilo')))}</span></span></div></div>`;
}
async function telaPlan(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const ls = planDa(uid), hoje = isoDia(), ab = ls.filter(x => !x.feito);
  const atr = ab.filter(x => x.data && x.data < hoje).sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
  const prox = ab.filter(x => x.data && x.data >= hoje).sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
  const sem = ab.filter(x => !x.data), feitos = ls.filter(x => x.feito).sort((a, b) => (b.feitoEm || 0) - (a.feitoEm || 0));
  const bloco = (t, l, cls) => l.length ? `<div class="card"><h3 class="rdoh ${cls || ''}">${t} <span class="muted">${l.length}</span></h3>${l.map(x => planLinha(x)).join('')}</div>` : '';
  app.innerHTML = topo({ titulo: 'Planejamento', sub: u.nome, voltar: '/u/' + encodeURIComponent(uid) }) + `
  <div class="wrap">
    <div class="card plnovo"><div><b>O que precisa ser feito nesta obra?</b><span class="muted">Reunião, validação de infraestrutura, cobrança, visita com fornecedor… com data e responsável. Entra na agenda de quem for o responsável, com lembrete no celular.</span></div>
      <div class="plq">${Object.entries(PLAN_TIPOS).map(([k, t]) => `<button class="btn sm lt" onclick="planModal('${esc(uid)}','','${k}')">${t[1]} ${t[0]}</button>`).join('')}</div></div>
    ${profBloco(u)}
    ${bloco('Atrasados', atr, 'plat')}${bloco('Próximos', prox)}${bloco('Sem data', sem)}
    ${!ab.length ? '<div class="card"><p class="muted">Nada pendente nesta obra.</p></div>' : ''}
    ${feitos.length ? `<div class="card"><button class="pch" onclick="UI.plFeitos=!UI.plFeitos;render()"><div><b>Feitos</b><span class="muted">${feitos.length}</span></div><em>${UI.plFeitos ? '▾' : '▸'}</em></button>${UI.plFeitos ? feitos.map(x => planLinha(x)).join('') : ''}</div>` : ''}
  </div>`;
}
function planModal(uid, id, tipo) {
  const x = id ? agVivos(S.plan).find(p => p.id === id) : null, tp = (x && x.tipo) || tipo || 'reuniao', eu0 = agEuId();
  modal(`<div class="modal"><h3>${x ? 'Editar' : 'Novo'} item do planejamento</h3><p class="muted" style="margin:0 0 8px">${esc(nomeUnidade(uid))}</p>
    <div class="chips" id="pl-tipo">${Object.entries(PLAN_TIPOS).map(([k, t]) => `<button class="chip ${k === tp ? 'on' : ''}" data-t="${k}" onclick="$$('#pl-tipo .chip').forEach(c=>c.classList.remove('on'));this.classList.add('on')">${t[1]} ${t[0]}</button>`).join('')}</div>
    <label class="f">O quê?</label><input class="i" id="pl-tit" value="${esc(x ? x.titulo : '')}" placeholder="Ex.: validar ponto de energia do ar-condicionado com a Infra">
    <label class="f">Com quem (pessoa, fornecedor, setor)</label><input class="i" id="pl-com" value="${esc(x ? x.com || '' : '')}" placeholder="Ex.: Infraestrutura Salta / Fornecedor de esquadrias">
    <div class="row2"><div><label class="f">Data</label><input class="i" type="date" id="pl-data" value="${esc(x ? x.data || '' : '')}"></div><div><label class="f">Hora (opcional)</label><input class="i" type="time" id="pl-hora" value="${esc(x ? x.hora || '' : '')}"></div></div>
    <label class="f">Responsável (recebe o lembrete)</label><select class="i" id="pl-resp">${agPessoas().map(p => `<option value="${esc(p.id)}" ${(x ? x.resp || 'danilo' : eu0) === p.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>
    <label class="f">Observações</label><textarea class="i" id="pl-obs" rows="2">${esc(x ? x.obs || '' : '')}</textarea>
    <div class="acts">${x ? `<button class="btn lt" onclick="planExcluir('${esc(x.id)}')">Excluir</button>` : ''}<button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="planSalvar('${esc(uid)}','${x ? esc(x.id) : ''}')">Salvar</button></div></div>`);
}
function planSalvar(uid, id) {
  const tit = $('#pl-tit').value.trim(); if (!tit) return toast('Descreva o que precisa ser feito.');
  S.plan = S.plan || []; let x = id ? S.plan.find(p => p.id === id) : null;
  if (!x) { x = { id: 'pl-' + novoId(), uid, criado: agora(), por: agEuId() }; S.plan.push(x); }
  Object.assign(x, { tipo: ($('#pl-tipo .chip.on') || {}).dataset?.t || 'outro', titulo: tit, com: $('#pl-com').value.trim(), data: $('#pl-data').value, hora: $('#pl-hora').value, resp: $('#pl-resp').value, obs: $('#pl-obs').value.trim(), upd: agora() });
  salvar(); fecharModal(); render(); toast(x.data ? `Agendado para ${agPrim(agNome(x.resp))} em ${fmtD(x.data)}.` : 'Salvo.');
}
function planFeito(id) { const x = (S.plan || []).find(p => p.id === id); if (!x) return; x.feito = !x.feito; x.feitoEm = x.feito ? agora() : 0; x.upd = agora(); salvar(); render(); }
/* ---------- v3.30.0 (pedido do usuário, 15/12/2026): quem faz cada projeto da unidade ----------
   p.profs = [{nome, funcao}] no próprio projeto (sincroniza com a equipe como o resto do projeto). Nome e função livres:
   não precisa estar no cadastro de funcionários. Relatório-resumo em #/rel/prof/<uid>. */
const profsDe = p => (p.profs || []).filter(x => x && x.nome);
const profAtivos = u => (u.projetos || []).filter(p => p.status !== 'can');
function profSugestoes() { const m = new Map(); (S.unidades || []).forEach(u => (u.projetos || []).forEach(p => profsDe(p).forEach(x => { const k = x.nome.trim().toLowerCase(); if (!m.has(k) || (!m.get(k).funcao && x.funcao)) m.set(k, { nome: x.nome.trim(), funcao: x.funcao || '' }); }))); return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt')); }
function profBloco(u) {
  const ps = profAtivos(u), com = ps.filter(p => profsDe(p).length).length, uid = esc(u.id);
  return `<div class="card"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px"><h3 class="rdoh" style="margin:0;flex:1">Quem faz cada projeto <span class="muted">${com}/${ps.length} definido(s)</span></h3>
      <button class="btn sm lt" onclick="ir('/rel/prof/${uid}')">${ICO.doc} Relatório</button></div>
    ${ps.length ? ps.map(p => { const pf = profsDe(p); return `<div class="agli" onclick="profModal('${uid}','${esc(p.id)}')" style="cursor:pointer"><div class="agh" style="min-width:42px">${esc(p.item || '')}</div>
      <div class="agt"><b>${esc(p.desc)}</b><span class="muted">${pf.length ? pf.map(x => `${esc(x.nome)}${x.funcao ? ' · ' + esc(x.funcao) : ''}`).join(' &nbsp;|&nbsp; ') : '<span style="color:var(--and)">Toque para definir o profissional</span>'}</span></div></div>`; }).join('') : '<p class="muted">Nenhum projeto cadastrado nesta unidade.</p>'}
  </div>`;
}
function profModal(uid, pid) {
  const u = unidade(uid), p = u && projeto(u, pid); if (!p) return;
  const sug = profSugestoes(), lin = (x, i) => `<div class="row2 pfl" style="align-items:end;margin-bottom:6px"><div><label class="f">Nome</label><input class="i pf-n" list="pf-nomes" value="${esc(x.nome || '')}" placeholder="Ex.: João da Silva" onchange="profAuto(this)"></div>
      <div style="display:flex;gap:6px;align-items:end"><div style="flex:1"><label class="f">Função</label><input class="i pf-f" list="pf-funcs" value="${esc(x.funcao || '')}" placeholder="Ex.: pedreiro, eletricista"></div><button type="button" class="btn sm lt" title="Remover" onclick="this.closest('.pfl').remove()">✕</button></div></div>`;
  const ls = profsDe(p).length ? profsDe(p) : [{}];
  modal(`<div class="modal"><h3>Quem faz este projeto</h3><p class="muted" style="margin:0 0 8px">${esc(u.nome)} · ${esc(p.item ? p.item + ' · ' : '')}${esc(p.desc)}</p>
    <datalist id="pf-nomes">${sug.map(s => `<option value="${esc(s.nome)}">${esc(s.funcao)}</option>`).join('')}</datalist>
    <datalist id="pf-funcs">${[...new Set(['Pedreiro', 'Servente', 'Eletricista', 'Encanador', 'Pintor', 'Gesseiro', 'Marceneiro', 'Serralheiro', 'Azulejista', 'Técnico de ar-condicionado', 'Encarregado', 'Ajudante', ...sug.map(s => s.funcao).filter(Boolean)])].map(f => `<option value="${esc(f)}">`).join('')}</datalist>
    <div id="pf-ls">${ls.map(lin).join('')}</div>
    <button type="button" class="btn sm lt" onclick="$('#pf-ls').insertAdjacentHTML('beforeend', profLinhaVazia())">${ICO.plus} Mais um profissional</button>
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">Só nome e função. Não precisa estar no cadastro de funcionários.</p>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="profSalvar('${esc(uid)}','${esc(pid)}')">Salvar</button></div></div>`);
  window.profLinhaVazia = () => lin({}, 0);
}
function profAuto(el) { const s = profSugestoes().find(x => x.nome.toLowerCase() === el.value.trim().toLowerCase()), f = el.closest('.pfl').querySelector('.pf-f'); if (s && s.funcao && !f.value.trim()) f.value = s.funcao; }
function profSalvar(uid, pid) {
  const u = unidade(uid), p = u && projeto(u, pid); if (!p) return;
  const ls = [...document.querySelectorAll('#pf-ls .pfl')].map(l => ({ nome: l.querySelector('.pf-n').value.trim().replace(/\s+/g, ' '), funcao: l.querySelector('.pf-f').value.trim() })).filter(x => x.nome);
  if ([...document.querySelectorAll('#pf-ls .pf-f')].some(f => f.value.trim() && !f.closest('.pfl').querySelector('.pf-n').value.trim())) return toast('Preencha o nome de quem tem função informada.');
  const antes = profsDe(p).map(x => x.nome + '/' + x.funcao).join(', '), depois = ls.map(x => x.nome + '/' + x.funcao).join(', ');
  if (antes !== depois) registrar(p, 'campo-prof', ls.length ? `Profissionais: ${ls.map(x => x.nome + (x.funcao ? ' (' + x.funcao + ')' : '')).join(', ')}` : 'Profissionais removidos');
  p.profs = ls; tocar(p); salvar(); fecharModal(); render(); toast(ls.length ? 'Profissionais salvos.' : 'Sem profissional definido.');
}
async function relProf(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const ps = profAtivos(u), sem = ps.filter(p => !profsDe(p).length);
  const pessoas = new Map(); ps.forEach(p => profsDe(p).forEach(x => { const k = x.nome.toLowerCase(); const e = pessoas.get(k) || { nome: x.nome, funcoes: new Set(), projs: [] }; if (x.funcao) e.funcoes.add(x.funcao); e.projs.push(p); pessoas.set(k, e); }));
  const pls = [...pessoas.values()].sort((a, b) => b.projs.length - a.projs.length || a.nome.localeCompare(b.nome, 'pt'));
  document.title = `BRIO ENGENHARIA - PROFISSIONAIS POR PROJETO ${u.nome.toUpperCase()}`;
  app.innerHTML = relBarra(`/plan/${encodeURIComponent(uid)}`) + `
  <div class="rel"><div class="pg">${relTopo('PLANEJAMENTO DA OBRA', 'Profissionais por projeto')}<div class="pg-in">
    <div class="acid">
      <div><small>Unidade</small><b>${esc(u.nome)}</b>${endCompleto(u) ? `<span>${esc(endCompleto(u))}</span>` : ''}</div>
      ${u.contratante ? `<div><small>Contratante</small><b>${esc(u.contratante)}</b></div>` : ''}
      <div><small>Período da obra</small><b>${u.inicio ? `${fmtD(u.inicio)} a ${fmtD(u.termino)}` : 'a definir'}</b></div>
      <div><small>Resumo</small><b>${ps.length} projeto(s) · ${pls.length} profissional(is)</b><span>${sem.length ? `${sem.length} projeto(s) sem profissional definido` : 'todos os projetos com profissional definido'}</span></div>
      ${u.encarregado || u.acomp ? `<div><small>Responsáveis no local</small><b>${esc([u.encarregado && 'Encarregado: ' + u.encarregado, u.acomp && 'Acompanhamento: ' + u.acomp].filter(Boolean).join(' · '))}</b></div>` : ''}
    </div>
    <div class="rsec">Projetos e profissionais</div>
    <table class="rt actb"><thead><tr><th class="c" style="width:12mm">Item</th><th>Projeto</th><th style="width:48mm">Profissional</th><th style="width:38mm">Função</th><th class="c" style="width:24mm">Situação</th></tr></thead><tbody>
      ${ps.map(p => { const pf = profsDe(p), n = Math.max(1, pf.length); return (pf.length ? pf : [{ nome: '', funcao: '' }]).map((x, i) => `<tr>${i ? '' : `<td class="c" rowspan="${n}">${esc(p.item || '')}</td><td rowspan="${n}">${esc(p.desc)}${p.etapa ? `<br><span class="acemp">${esc(p.etapa)}</span>` : ''}</td>`}<td>${x.nome ? `<b>${esc(x.nome)}</b>` : '<span class="acemp">a definir</span>'}</td><td>${esc(x.funcao || '')}</td>${i ? '' : `<td class="c" rowspan="${n}">${esc(STATUS[p.status] ? STATUS[p.status].label : '')}</td>`}</tr>`).join(''); }).join('')}
    </tbody></table>
    ${pls.length ? `<div class="rsec">Resumo por profissional</div>
    <table class="rt actb"><thead><tr><th class="c" style="width:9mm">Nº</th><th style="width:52mm">Profissional</th><th style="width:40mm">Função</th><th>Projetos</th><th class="c" style="width:16mm">Qtde.</th></tr></thead><tbody>
      ${pls.map((e, i) => `<tr><td class="c">${i + 1}</td><td><b>${esc(e.nome)}</b></td><td>${esc([...e.funcoes].join(', '))}</td><td>${e.projs.map(p => esc((p.item ? p.item + ' ' : '') + p.desc)).join('<br>')}</td><td class="c">${e.projs.length}</td></tr>`).join('')}
    </tbody></table>` : ''}
    ${sem.length ? `<div class="rsec">Projetos sem profissional definido (${sem.length})</div><p class="actx" style="margin-top:0">${sem.map(p => esc((p.item ? p.item + ' ' : '') + p.desc)).join(' · ')}</p>` : ''}
  </div>${relRodape(`Profissionais por projeto · ${esc(u.nome)}`)}</div></div>`;
}
function planExcluir(id) { if (!confirm('Excluir este item do planejamento?')) return; const x = (S.plan || []).find(p => p.id === id); if (x) { x.del = true; x.upd = agora(); salvar(); } fecharModal(); render(); }

/* ---------- agenda ---------- */
async function telaAgenda(app) {
  agGarantir();
  const hoje = isoDia(), me = agEuId(), f = UI.agQuem || 'todos', ps = agPessoas(), euP = (S.agPessoas || []).find(p => p.id === me);
  const todos = agItens().filter(x => f === 'todos' || x.dono === f);
  const atr = todos.filter(x => x.src === 'plan' && !x.feito && x.data < hoje);
  const fim = somaDias(hoje, UI.agDias || 45), ini = UI.agPass ? somaDias(hoje, -30) : hoje;
  const fut = todos.filter(x => x.data >= ini && x.data <= fim && !(x.src === 'plan' && x.feito && x.data >= hoje && false)).sort((a, b) => (a.data + (a.hora || '99')).localeCompare(b.data + (b.hora || '99')));
  const dias = [...new Set(fut.map(x => x.data))];
  const linha = x => `<div class="agli ${x.src === 'plan' && x.feito ? 'feito' : ''} ${agCump(x) === 'sim' ? 'cump' : agCump(x) === 'nao' ? 'ncump' : ''}" onclick="${x.src === 'plan' ? `planModal('${esc(x.uid)}','${esc(x.id)}')` : `agModal('${esc(x.id)}')`}">
    <div class="agh">${x.hora ? esc(x.hora) + (x.horaFim ? `<small>até ${esc(x.horaFim)}</small>` : '') : '<span class="muted">dia</span>'}</div>${agCkBtn(x)}
    <div class="agt"><b><i class="agc" style="background:${agCor(x.dono)}"></i> ${x.src === 'plan' ? (PLAN_TIPOS[x.tipo] || PLAN_TIPOS.outro)[1] + ' ' : ''}${esc(agTxtItem(x))}</b>
      <span class="muted">${esc(agPrim(agNome(x.dono)))}${x.src === 'plan' ? ' · ' + esc(nomeUnidade(x.uid)) : ''}${x.local ? ' · ' + esc(x.local) : ''}${x.prev ? ' · horário previsto' : ''}${x.priv ? ' · 🔒 só você' : ''}${x.src === 'plan' && x.feito ? ' · feito' : ''}${agCump(x) === 'nao' ? ' · <b class="agnc">não cumprido</b>' : agCump(x) === 'sim' && x.src !== 'plan' ? ' · <b class="agok">cumprido</b>' : !agCump(x) && x.data < hoje ? ' · sem marcação' : ''}</span></div></div>`;
  const rotDia = d => d === hoje ? 'Hoje' : d === somaDias(hoje, 1) ? 'Amanhã' : `${diaSem(d)}, ${fmtD(d).slice(0, 5)}`;
  app.innerHTML = topo({ titulo: 'Agenda', sub: `${ps.length} pessoa(s) · ${ehAdmin() ? 'você: ' + agNome(me) : agNome(me)}` }) + `
  <div class="wrap">
    <div class="agbar"><div class="lsum propf"><button class="${f === 'todos' ? 'on' : ''}" onclick="UI.agQuem='todos';render()">Todos</button>${ps.map(p => `<button class="${f === p.id ? 'on' : ''}" onclick="UI.agQuem='${esc(p.id)}';render()"><i class="agc" style="background:${agCor(p.id)}"></i>${esc(agPrim(p.nome))}${p.id === me ? ' (você)' : ''}</button>`).join('')}</div>
      <div class="agbt"><button class="btn lt" onclick="agTicket()">${ICO.share} Enviar agenda</button><button class="btn gold" onclick="agModal()">${ICO.plus} Compromisso</button></div></div>
    <div class="aglg"><b>Como marcar:</b> toque no quadradinho ao lado do horário. <span><i class="agck sim"><i>✓</i></i> 1 toque = cumprido</span><span><i class="agck nao"><i>✗</i></i> 2 toques = não cumprido</span><span><i class="agck"><i></i></i> 3 toques = limpa</span><span class="muted">Para editar, toque no texto do compromisso.</span></div>
    ${agResumoCump(todos, hoje, f)}
    ${atr.length ? `<div class="card"><h3 class="rdoh plat">Atrasados do planejamento <span class="muted">${atr.length}</span></h3>${atr.sort((a, b) => a.data.localeCompare(b.data)).map(x => `<div class="agdatr">${fmtD(x.data).slice(0, 5)}</div>${linha(x)}`).join('')}</div>` : ''}
    <div class="card agcal">${dias.length ? dias.map(d => `<div class="agdia ${d === hoje ? 'hj' : ''} ${d < hoje ? 'pass' : ''}">${rotDia(d)}</div>${fut.filter(x => x.data === d).map(linha).join('')}`).join('') : `<p class="muted">Nada marcado nos próximos ${UI.agDias || 45} dias${f !== 'todos' ? ' para ' + esc(agPrim(agNome(f))) : ''}.</p>`}
      <div class="acts"><button class="btn sm lt" onclick="UI.agPass=!UI.agPass;render()">${UI.agPass ? 'Esconder' : 'Ver'} os últimos 30 dias</button><button class="btn sm lt" onclick="UI.agDias=(UI.agDias||45)+60;render()">Ver mais adiante</button></div></div>
    <div class="card"><h3 class="rdoh">Avisos no seu celular</h3>
      ${euP && euP.topico ? `<p class="muted">Você recebe às 7h o resumo do dia (com os atrasados) e um aviso perto da hora de cada compromisso. Para ativar neste celular: instale o app <b>ntfy</b> (App Store / Play Store), toque em <b>+</b> e assine o canal abaixo. Só uma vez.</p>
        <div class="agtop"><code>${esc(euP.topico)}</code><button class="btn sm lt" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(euP.topico)}').then(()=>toast('Canal copiado.'))">Copiar</button><a class="btn sm" href="https://ntfy.sh/${esc(euP.topico)}" target="_blank" rel="noopener">Abrir no ntfy</a></div>`
        : `<p class="muted">Seu canal de avisos é criado pela administração na próxima sincronização.</p>`}
      ${ehAdmin() ? `<label class="f" style="margin-top:12px">Quem usa este aparelho</label><select class="i" onchange="CFG.agEu=this.value;DB.put('cfg',CFG);render()">${ps.filter(p => p.adm || !(S.equipe || []).some(a => a.id === p.id)).map(p => `<option value="${esc(p.id)}" ${p.id === me ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>
        <details class="agpes"><summary>Pessoas da agenda e canais de aviso</summary>
          ${ps.map(p => { const r = (S.agPessoas || []).find(x => x.id === p.id) || {}; return `<div class="agpl"><i class="agc" style="background:${agCor(p.id)}"></i><b>${esc(p.nome)}</b><span class="muted">${(S.equipe || []).some(a => a.id === p.id) ? 'equipe de campo' : 'administração'}</span>${r.topico ? `<code>${esc(r.topico)}</code>` : ''}${p.adm || (S.equipe || []).some(a => a.id === p.id) ? '' : `<button class="lnk" onclick="agPesExcluir('${esc(p.id)}')">remover</button>`}</div>`; }).join('')}
          <p class="muted">A equipe de campo entra sozinha (Equipe de campo). Para alguém do escritório, como o financeiro:</p>
          <div class="row2"><input class="i" id="ag-novo" placeholder="Nome (ex.: Financeiro)"><button class="btn sm" onclick="agPesNovo()">Adicionar</button></div>
          <p class="muted">Cada pessoa vê o próprio canal na Agenda do app dela. Quem usa o app da administração escolhe o nome em "Quem usa este aparelho".</p></details>` : ''}
    </div>
    <p class="muted fnota">Todos da agenda veem os compromissos uns dos outros, menos os marcados "só eu". Itens do planejamento das obras entram aqui na agenda do responsável.</p>
  </div>`;
}
function agModal(id) {
  const x = id ? agVivos(S.agenda).find(a => a.id === id) : null, me = agEuId(), meu = !x || x.dono === me || ehAdmin();
  modal(`<div class="modal"><h3>${x ? (meu ? 'Editar compromisso' : 'Compromisso') : 'Novo compromisso'}</h3>
    <label class="f">O quê?</label><input class="i" id="ag-tit" value="${esc(x ? x.titulo : '')}" placeholder="Ex.: reunião com a Infra da Salta" ${meu ? '' : 'disabled'}>
    <label class="f">Data</label><input class="i" type="date" id="ag-data" value="${esc(x ? x.data : isoDia())}" ${meu ? '' : 'disabled'}>
    <div class="row2"><div><label class="f">Início</label><input class="i" type="time" id="ag-hora" value="${esc(x ? x.hora || '' : '')}" ${meu ? '' : 'disabled'}></div><div><label class="f">Até (opcional)</label><input class="i" type="time" id="ag-fim" value="${esc(x ? x.horaFim || '' : '')}" ${meu ? '' : 'disabled'}></div></div>
    <label class="chkl"><input type="checkbox" id="ag-prev" ${x && x.prev ? 'checked' : ''} ${meu ? '' : 'disabled'}> Horário previsto (pode sofrer ajuste)</label>
    <label class="f">Local</label><input class="i" id="ag-loc" value="${esc(x ? x.local || '' : '')}" placeholder="Ex.: Elite Tijuca / online" ${meu ? '' : 'disabled'}>
    ${ehAdmin() ? `<label class="f">De quem é o compromisso</label><select class="i" id="ag-dono">${agPessoas().map(p => `<option value="${esc(p.id)}" ${(x ? x.dono : me) === p.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>` : ''}
    <label class="f">Observações</label><textarea class="i" id="ag-obs" rows="2" ${meu ? '' : 'disabled'}>${esc(x ? x.obs || '' : '')}</textarea>
    <label class="chkl"><input type="checkbox" id="ag-priv" ${x && x.priv ? 'checked' : ''} ${meu ? '' : 'disabled'}> Só eu vejo (não aparece para os outros)</label>
    ${x ? `<label class="f">Situação</label><div class="chips agsit">${[['', 'Sem marcação'], ['sim', '✓ Cumprido'], ['nao', '✗ Não cumprido']].map(([k, l]) => `<button type="button" class="chip ${(x.cump || '') === k ? 'on' : ''}" ${meu ? `onclick="agMarcar('${esc(x.id)}','${k}',1)"` : 'disabled'}>${l}</button>`).join('')}</div>${x.cumpEm ? `<p class="muted" style="margin:4px 0 0">Marcado por ${esc(agNome(x.cumpPor))} em ${fmtTs(x.cumpEm)}</p>` : ''}` : ''}
    ${x && !meu ? `<p class="muted">Compromisso de ${esc(agNome(x.dono))}. Só ${esc(agPrim(agNome(x.dono)))} altera.</p>` : ''}
    <div class="acts">${x && meu ? `<button class="btn lt" onclick="agExcluir('${esc(x.id)}')">Excluir</button>` : ''}<button class="btn lt" onclick="fecharModal()">${meu ? 'Cancelar' : 'Fechar'}</button>${meu ? `<button class="btn gold" onclick="agSalvar('${x ? esc(x.id) : ''}')">Salvar</button>` : ''}</div></div>`);
}
/* v3.15: marcação de cumprido / não cumprido nos compromissos (e o "feito" do planejamento no mesmo botão) */
const agCump = x => x.src === 'plan' ? (x.feito ? 'sim' : '') : (x.cump || '');
function agPodeMarcar(x) { return ehAdmin() || x.dono === agEuId() || (x.src === 'plan' && !ehAdmin()); }
function agCkBtn(x) {
  const c = agCump(x), pode = agPodeMarcar(x);
  const t = c === 'sim' ? 'Cumprido (tocar: não cumprido)' : c === 'nao' ? 'Não cumprido (tocar: limpar)' : 'Marcar como cumprido';
  const rot = c === 'sim' ? (x.src === 'plan' ? 'feito' : 'cumprido') : c === 'nao' ? 'não fez' : 'marcar';
  return `<button class="agck ${c}" title="${t}" aria-label="${t}" ${pode ? `onclick="event.stopPropagation();${x.src === 'plan' ? `planFeito('${esc(x.id)}')` : `agMarcar('${esc(x.id)}')`}"` : 'disabled'}><i>${c === 'sim' ? '✓' : c === 'nao' ? '✗' : ''}</i><small>${rot}</small></button>`;
}
function agMarcar(id, k, doModal) {
  const x = (S.agenda || []).find(a => a.id === id); if (!x) return;
  const prox = k !== undefined ? k : (!x.cump ? 'sim' : x.cump === 'sim' ? 'nao' : '');
  x.cump = prox; x.cumpEm = prox ? agora() : 0; x.cumpPor = prox ? agEuId() : ''; x.upd = agora(); salvar();
  if (doModal) { fecharModal(); agModal(id); } render();
  toast(prox === 'sim' ? 'Marcado como cumprido.' : prox === 'nao' ? 'Marcado como não cumprido.' : 'Marcação removida.');
}
function agResumoCump(todos, hoje, f) {
  const ini = somaDias(hoje, -30), ls = todos.filter(x => x.src !== 'plan' && x.data >= ini && x.data <= hoje && !(x.data === hoje && !x.cump));
  if (!ls.length) return '';
  const s = ls.filter(x => x.cump === 'sim').length, n = ls.filter(x => x.cump === 'nao').length, sm = ls.length - s - n, pct = s + n ? Math.round(s / (s + n) * 100) : null;
  return `<div class="card agres"><div><small>Últimos 30 dias${f !== 'todos' ? ' · ' + esc(agPrim(agNome(f))) : ''}</small><b>${pct === null ? '—' : pct + '%'}</b><span>cumpridos</span></div>
    <div><small>Cumpridos</small><b class="agok">${s}</b></div><div><small>Não cumpridos</small><b class="agnc">${n}</b></div><div><small>Sem marcação</small><b>${sm}</b>${sm ? `<button class="lnk" onclick="UI.agPass=true;render()">ver</button>` : ''}</div></div>`;
}
function agSalvar(id) {
  const tit = $('#ag-tit').value.trim(), data = $('#ag-data').value; if (!tit) return toast('Descreva o compromisso.'); if (!data) return toast('Informe a data.');
  S.agenda = S.agenda || []; let x = id ? S.agenda.find(a => a.id === id) : null;
  if (!x) { x = { id: 'ag-' + novoId(), criado: agora(), por: agEuId() }; S.agenda.push(x); }
  Object.assign(x, { titulo: tit, data, hora: $('#ag-hora').value, horaFim: $('#ag-fim').value, prev: $('#ag-prev').checked, local: $('#ag-loc').value.trim(), obs: $('#ag-obs').value.trim(), priv: $('#ag-priv').checked, dono: $('#ag-dono') ? $('#ag-dono').value : agEuId(), upd: agora() });
  salvar(); fecharModal(); render(); toast('Compromisso salvo.');
}
/* ---------- "ticket" da agenda: texto pronto para o WhatsApp, no formato que o usuário já usa com a equipe ---------- */
const AG_DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const agH = h => { if (!h) return ''; const [a, b] = h.split(':'); return `${+a}h${b && b !== '00' ? b : ''}`; };
function agSemana(desloc) { // segunda a domingo; no fim de semana, a semana que vem
  const d = new Date(isoDia() + 'T12:00'), w = d.getDay(), seg = somaDias(isoDia(), (w === 0 ? 1 : w === 6 ? 2 : 1 - w) + 7 * (desloc || 0)); return [seg, somaDias(seg, 6)];
}
function agTicketTexto() {
  const quem = $('#tk-quem').value, per = $('#tk-per').value, comPlan = $('#tk-plan').checked;
  let [ini, fim] = per === 'sem' ? agSemana(0) : per === 'prox' ? agSemana(1) : per === 'hoje' ? [isoDia(), isoDia()] : per === '7' ? [isoDia(), somaDias(isoDia(), 6)] : [$('#tk-ini').value, $('#tk-fim').value];
  $('#tk-datas').style.display = per === 'pers' ? '' : 'none'; if (!ini || !fim) return;
  const ls = agItens().filter(x => x.dono === quem && !x.priv && x.data >= ini && x.data <= fim && (comPlan || x.src !== 'plan') && !(x.src === 'plan' && x.feito))
    .sort((a, b) => (a.data + (a.hora || '99')).localeCompare(b.data + (b.hora || '99')));
  const dias = [...new Set(ls.map(x => x.data))], d1 = dias[0] || ini, d2 = dias[dias.length - 1] || fim, eu1 = quem === agEuId();
  const lin = x => { const h = x.hora ? agH(x.hora) + (x.horaFim ? ' às ' + agH(x.horaFim) : '') : '';
    const gen = /^visita t[ée]cnica$/i.test(String(x.titulo || '').trim());
    const partes = x.src === 'plan' ? [nomeUnidade(x.uid), `${(PLAN_TIPOS[x.tipo] || PLAN_TIPOS.outro)[0].toLowerCase()}: ${x.titulo}${x.com ? ' com ' + x.com : ''}`]
      : [x.local || x.titulo, x.local && !gen ? String(x.titulo) : ''];
    if (x.prev) partes.push('horário previsto');
    return `${h ? h + ' • ' : '• '}${partes.filter(Boolean).join(', ')}`; };
  const per2 = d1 === d2 ? `de ${fmtD(d1).slice(0, 5)}` : `de ${fmtD(d1).slice(0, 2)}${d1.slice(5, 7) !== d2.slice(5, 7) ? '/' + d1.slice(5, 7) : ''} a ${fmtD(d2).slice(0, 5)}`;
  const t = !ls.length ? `Nada marcado ${per2}.` : [`Equipe, segue ${eu1 ? 'minha agenda' : 'a agenda de ' + agPrim(agNome(quem))} ${per2}:`, '',
    ...dias.flatMap(d => [`*${AG_DIAS[new Date(d + 'T12:00').getDay()]}, ${fmtD(d).slice(0, 5)}*`, ...ls.filter(x => x.data === d).map(lin), '']),
    ...(ls.some(x => x.prev) ? ['Os horários previstos podem sofrer ajustes. Visitas extras serão alinhadas conforme o andamento do dia.'] : [])].join('\n').trim();
  $('#tk-txt').value = t;
  window._tk = { nome: agNome(quem), eu1, per: per2.replace(/^de /, ''), ano: d2.slice(0, 4), dias: dias.map(d => ({ rot: `${AG_DIAS[new Date(d + 'T12:00').getDay()]}, ${fmtD(d).slice(0, 5)}`, ls: ls.filter(x => x.data === d).map(x => { const s = lin(x); const i = s.indexOf(' • '); return { h: x.hora ? s.slice(0, i) : '', t: s.slice(i + 3).replace(/, horário previsto$/, ''), prev: !!x.prev }; }) })), prev: ls.some(x => x.prev) };
  clearTimeout(window._tkT); window._tkT = setTimeout(agTicketImg, 150);
}
function agTicket() {
  const me = agEuId();
  modal(`<div class="modal"><h3>Enviar agenda</h3>
    <div class="row2"><div><label class="f">De quem</label><select class="i" id="tk-quem" onchange="agTicketTexto()">${agPessoas().map(p => `<option value="${esc(p.id)}" ${p.id === me ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></div>
      <div><label class="f">Período</label><select class="i" id="tk-per" onchange="agTicketTexto()"><option value="sem">Esta semana</option><option value="prox">Próxima semana</option><option value="7">Próximos 7 dias</option><option value="hoje">Hoje</option><option value="pers">Escolher datas</option></select></div></div>
    <div class="row2" id="tk-datas" style="display:none"><div><label class="f">De</label><input class="i" type="date" id="tk-ini" value="${isoDia()}" onchange="agTicketTexto()"></div><div><label class="f">Até</label><input class="i" type="date" id="tk-fim" value="${somaDias(isoDia(), 6)}" onchange="agTicketTexto()"></div></div>
    <label class="chkl"><input type="checkbox" id="tk-plan" checked onchange="agTicketTexto()"> Incluir os itens do planejamento das obras</label>
    <div class="tkprev"><img id="tk-img" alt="Agenda"></div>
    <div class="acts" style="margin-top:8px"><button class="btn gold" onclick="agTicketEnviarImg()">${ICO.share} Enviar imagem</button><a class="btn lt" id="tk-baixar">Baixar imagem</a></div>
    <details class="tkdet"><summary>Mandar só o texto</summary><label class="f">Mensagem (pode editar)</label><textarea class="i tktxt" id="tk-txt" rows="12"></textarea>
    <div class="acts"><button class="btn lt" onclick="agTicketCopiar()">Copiar</button>${navigator.share ? `<button class="btn lt" onclick="navigator.share({text:$('#tk-txt').value}).catch(()=>{})">${ICO.share} Compartilhar</button>` : ''}<button class="btn" onclick="window.open('https://wa.me/?text='+encodeURIComponent($('#tk-txt').value),'_blank')">WhatsApp</button></div></details>
    <p class="muted" style="margin:8px 0 0">Compromissos "só eu" não entram.</p><div class="acts"><button class="btn lt" onclick="fecharModal()">Fechar</button></div></div>`);
  agTicketTexto();
}
/* imagem do ticket (identidade Brio: azul-marinho #111143, dourado #B1822A, Arial) */
function agTkQuebra(c, t, larg) { const ps = String(t).split(' '), ls = []; let l = ''; ps.forEach(p => { const n = l ? l + ' ' + p : p; if (c.measureText(n).width > larg && l) { ls.push(l); l = p; } else l = n; }); if (l) ls.push(l); return ls; }
async function agTicketImg() {
  const k = window._tk, el = $('#tk-img'); if (!k || !el) return;
  const W = 1080, P = 64, NAVY = '#111143', GOLD = '#B1822A', c0 = document.createElement('canvas').getContext('2d');
  // altura
  c0.font = 'bold 30px Arial'; const TW = Math.max(150, ...k.dias.flatMap(d => d.ls.map(x => c0.measureText(x.h || 'Dia').width))) + 48;
  c0.font = '30px Arial'; let h = 300 + 40;
  k.dias.forEach(d => { h += 78; d.ls.forEach(x => { h += Math.max(1, agTkQuebra(c0, x.t, W - P * 2 - TW - 24).length) * 40 + (x.prev ? 32 : 0) + 22; }); h += 18; });
  if (!k.dias.length) h += 80;
  c0.font = '24px Arial'; const nota = k.prev ? agTkQuebra(c0, 'Os horários previstos podem sofrer ajustes. Visitas extras serão alinhadas conforme o andamento do dia.', W - P * 2) : [];
  h += 40 + nota.length * 34 + 120;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = h; const c = cv.getContext('2d');
  c.fillStyle = '#F6F6FA'; c.fillRect(0, 0, W, h);
  // cabeçalho
  c.fillStyle = NAVY; c.fillRect(0, 0, W, 300); c.fillStyle = GOLD; c.fillRect(0, 300, W, 8);
  const logo = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = 'logo-branco.png'; });
  if (logo) { const lh = 74, lw = logo.width * lh / logo.height; c.drawImage(logo, P, 52, lw, lh); }
  c.textBaseline = 'alphabetic'; c.fillStyle = GOLD; c.font = 'bold 24px Arial'; c.textAlign = 'right'; c.fillText('AGENDA DA SEMANA', W - P, 96); c.textAlign = 'left';
  c.fillStyle = '#FFFFFF'; c.font = 'bold 46px Arial'; c.fillText(k.eu1 ? 'Minha agenda' : 'Agenda de ' + agPrim(k.nome), P, 206);
  c.fillStyle = GOLD; c.font = '32px Arial'; c.fillText(`${k.nome} · ${k.per}/${k.ano}`, P, 256);
  // dias
  let y = 340;
  if (!k.dias.length) { c.fillStyle = '#6b6e80'; c.font = '30px Arial'; c.fillText('Nada marcado neste período.', P, y + 50); y += 80; }
  k.dias.forEach(d => {
    c.fillStyle = GOLD; c.fillRect(P, y + 14, 8, 44); c.fillStyle = NAVY; c.font = 'bold 34px Arial'; c.fillText(d.rot, P + 26, y + 50); y += 78;
    d.ls.forEach(x => {
      c.fillStyle = '#FFFFFF'; const ln = (c.font = '30px Arial', agTkQuebra(c, x.t, W - P * 2 - TW - 24)); const bh = Math.max(1, ln.length) * 40 + (x.prev ? 32 : 0) + 12;
      c.beginPath(); c.roundRect ? c.roundRect(P, y - 4, W - P * 2, bh, 14) : c.rect(P, y - 4, W - P * 2, bh); c.fill();
      c.fillStyle = GOLD; c.font = 'bold 30px Arial'; c.fillText(x.h || 'Dia', P + 24, y + 34);
      c.fillStyle = NAVY; c.font = '30px Arial'; ln.forEach((l, i) => c.fillText(l, P + TW, y + 34 + i * 40));
      if (x.prev) { c.fillStyle = '#8a8ca0'; c.font = 'italic 22px Arial'; c.fillText('horário previsto', P + TW, y + 34 + ln.length * 40 - 4); }
      y += bh + 10;
    });
    y += 18;
  });
  // rodapé
  y += 10; nota.forEach(l => { c.fillStyle = '#55586b'; c.font = '24px Arial'; c.fillText(l, P, y + 24); y += 34; });
  c.fillStyle = NAVY; c.fillRect(0, h - 86, W, 86); c.fillStyle = GOLD; c.fillRect(0, h - 86, W, 4);
  c.fillStyle = '#FFFFFF'; c.font = '22px Arial'; c.textAlign = 'center'; c.fillText(CONTATO.replace(/\s+·\s+/g, '  ·  '), W / 2, h - 36); c.textAlign = 'left';
  const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
  window._tkArq = new File([blob], `Agenda ${agPrim(k.nome)} ${k.per.replace(/\//g, '-')}.png`, { type: 'image/png' });
  if (el._url) URL.revokeObjectURL(el._url); el._url = URL.createObjectURL(blob); el.src = el._url;
  const b = $('#tk-baixar'); if (b) { b.href = el._url; b.download = window._tkArq.name; }
}
function agTicketEnviarImg() {
  const f = window._tkArq; if (!f) return;
  if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: f.name }).catch(() => {});
  else { const a = $('#tk-baixar'); if (a) a.click(); toast('Imagem baixada. Anexe no WhatsApp.'); }
}
function agTicketCopiar() { const t = $('#tk-txt').value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Agenda copiada. Cole no WhatsApp.'), () => { $('#tk-txt').select(); document.execCommand('copy'); toast('Agenda copiada.'); }); }
function agExcluir(id) { if (!confirm('Excluir este compromisso?')) return; const x = (S.agenda || []).find(a => a.id === id); if (x) { x.del = true; x.upd = agora(); salvar(); } fecharModal(); render(); }
function agPesNovo() { const n = $('#ag-novo').value.trim(); if (!n) return toast('Informe o nome.'); S.agPessoas = S.agPessoas || []; S.agPessoas.push({ id: 'adm-' + novoId(), nome: n, adm: true, topico: agTopico(), upd: agora() }); salvar(); render(); toast(`${n} entrou na agenda.`); }
function agPesExcluir(id) { const p = (S.agPessoas || []).find(x => x.id === id); if (!p || !confirm(`Remover ${p.nome} da agenda?`)) return; p.del = true; p.upd = agora(); salvar(); render(); }
const agPessoasPara = aid => (S.agPessoas || []).map(p => p.id === aid ? p : { id: p.id, nome: p.nome, adm: p.adm, del: p.del, upd: p.upd }); // a equipe recebe só o próprio canal
function agResumoInicio() { const hoje = isoDia(), me = agEuId(), l = agItens().filter(x => x.dono === me && x.data === hoje && !(x.src === 'plan' && x.feito)), at = agItens().filter(x => x.dono === me && x.src === 'plan' && !x.feito && x.data < hoje);
  return `${l.length ? l.length + ' compromisso(s) hoje' : 'Nada marcado para hoje'}${at.length ? ` · <b style="color:var(--and)">${at.length} atrasado(s)</b>` : ''}`; }

/* ================= TELA: INÍCIO (administração) ================= */
async function telaInicio(app) {
  const us = unidadesOrdenadas(), hoje = isoDia(); const r = resumo(us.flatMap(u => u.projetos));
  const npend = us.reduce((a, u) => a + u.projetos.reduce((b, p) => b + pendAbertas(p).length, 0), 0);
  const j = janelaInfo(); const jTxt = j.antes ? `Início em ${1 - j.dia} dia(s) · ${fmtD(JANELA.ini)}` : j.depois ? `Janela encerrada em ${fmtD(JANELA.fim)}` : `Dia ${j.dia} de ${j.tot} da janela`;
  const rs = rbs(), aAprovar = rs.filter(x => x.status === 'pend'), aPagar = rs.filter(x => x.status === 'apr');
  const mes = mesDe(hoje), pagosMes = rs.filter(x => x.status === 'pago' && mesDe(x.pagoEm) === mes);
  const custoMes = rs.filter(x => (x.status === 'apr' || x.status === 'pago') && mesDe(x.data) === mes);
  const eq = S.equipe || [];
  const atencao = us.map(u => { const k = ehCrono(u) || false /* cronograma só nas obras em modo cronograma (Eleva) */ ? cronoK(u.projetos, hoje) : null; const np = u.projetos.reduce((b, p) => b + pendAbertas(p).length, 0); return { u, k, np, atr: k && k.desvio < -10 }; }).filter(x => x.atr || x.np);
  app.innerHTML = topo({ titulo: 'Brio Engenharia', sub: `Visão geral · ${fmtD(hoje)}`, acoes: `<button class="ico" onclick="ir('/config')">${ICO.gear}</button>` }) + `
  <div class="wrap">
    ${!S.unidades.length ? `<div class="card vazio"><b>Nenhum dado neste aparelho ainda.</b><br><br>Configure a sincronização para receber as obras.<br><br><button class="btn" onclick="ir('/config')">${ICO.gear} Abrir configurações</button></div>` : ''}
    <div class="kpis">
      <div class="kpi dest" onclick="ir('/fda')"><small>Avanço · fim de ano</small><b>${pctTxt(r.pct)}</b></div>
      <div class="kpi" onclick="ir('/fda')"><small>Obras ativas</small><b>${us.length}</b></div>
      <div class="kpi" onclick="ir('/equipe')"><small>Equipe de campo</small><b>${eq.length}</b></div>
      ${(() => { const cpP = (S.cpag || []).filter(x => !x.del && x.status === 'pend'), n = aAprovar.length + cpP.length; return `<div class="kpi" onclick="ir('${cpP.length && !aAprovar.length ? '/pagar' : '/fin'}')"><small>A aprovar · reembolsos e contas</small><b style="${n ? 'color:var(--and)' : ''}">${n}</b><span class="kv">${brl(soma(aAprovar) + soma(cpP))}${cpP.length ? ` · ${cpP.length} conta(s)` : ''}</span></div>`; })()}
    </div>
    <h2 class="sec">Áreas</h2>
    <div class="mods">
      <a class="mod" href="#/fda"><i>${ICO.obra}</i><div><b>Obras de Fim de Ano 26/27</b><span>${us.length} unidades · ${r.c.con}/${r.ativos} projetos concluídos</span>
        <div class="bar"><span style="width:${r.pct}%"></span></div><span>${esc(jTxt)}</span></div><em>›</em></a>
      <a class="mod" href="#/sup"><i>${ICO.caixa}</i><div><b>Suprimentos · todas as obras</b><span>${supLs().filter(s => !['entr', 'can'].includes(s.status)).length} lista(s) de material em aberto${supLs().filter(s => s.status === 'sol').length ? ` · <b style="color:var(--and)">${supLs().filter(s => s.status === 'sol').length} enviada(s) pela equipe</b>` : ''}</span></div><em>›</em></a>
      <a class="mod" href="#/pagar"><i>${ICO.doc}</i><div><b>Contas a pagar</b><span>${(() => { const p = (S.cpag || []).filter(r => !r.del), a = p.filter(r => r.status === 'pend').length, b = p.filter(r => r.status === 'apr').length, v = p.filter(r => (r.status === 'pend' || r.status === 'apr') && r.venc && diasAte(r.venc) <= 2).length; return `${a ? `<b style="color:var(--and)">${a} aguardando aprovação</b>` : '0 aguardando aprovação'} · ${b} aprovada(s) a pagar${v ? ` · <b style="color:var(--and)">${v} vence(m) até depois de amanhã</b>` : ''}`; })()}</span></div><em>›</em></a>
      <a class="mod" href="#/agenda"><i>${ICO.cal}</i><div><b>Agenda</b><span>${agResumoInicio()}</span></div><em>›</em></a>
      <a class="mod" href="#/pesq"><i>★</i><div><b>Pesquisas de satisfação</b><span>${pesqResumo()}</span></div><em>›</em></a>
      <a class="mod" href="#/cadfunc"><i>☰</i><div><b>Cadastro de funcionários</b><span>${cfLs().filter(p => p.ativo !== false).length} pessoa(s) · base das listas de acesso das obras</span></div><em>›</em></a>
      <a class="mod" href="#/prop"><i>${ICO.doc}</i><div><b>Propostas ${ICO.cadeado}</b><span>Registro de cada proposta (enviada, em negociação, aprovada, recusada), ajustes de valor e indicadores por cliente.</span></div><em>›</em></a>
      <a class="mod" href="#/fin"><i>${ICO.fin}</i><div><b>Financeiro ${ICO.cadeado}</b><span>Painel de resultados, lançamentos, centros de custo e metas.</span><span>Solicitações a aprovar: <b>${aAprovar.length}</b> · ${brl(soma(aAprovar))}</span>
        <span>Aprovados a pagar: <b>${brl(soma(aPagar))}</b> · pagos em ${nomeMes(mes).split(' ')[0]}: <b>${brl(soma(pagosMes))}</b></span><span>Custos de campo no mês: <b>${brl(soma(custoMes))}</b></span></div><em>›</em></a>
      <a class="mod" href="#/equipe"><i>${ICO.equipe}</i><div><b>Equipe de campo</b>${eq.length ? eq.map(a => `<span>${esc(a.nome)} · ${(a.unidades || []).length} obra(s)${rs.filter(x => x.pessoaId === a.id && x.status === 'pend').length ? ` · <b style="color:var(--and)">${rs.filter(x => x.pessoaId === a.id && x.status === 'pend').length} reembolso(s) a aprovar</b>` : ''}</span>`).join('') : '<span>Ninguém cadastrado ainda.</span>'}</div><em>›</em></a>
      <a class="mod" href="#/rel/geral"><i>${ICO.doc}</i><div><b>Relatório geral</b><span>Andamento de todas as unidades e projetos (PDF).</span></div><em>›</em></a>
    </div>
    <h2 class="sec">Precisa de atenção</h2>
    ${atencao.length ? `<div class="card hist">${atencao.map(x => `<div><b>${x.atr ? `<span class="nc-badge">Atrasada</span><br>${ppTxt(x.k.desvio)}` : `${x.np} pendência(s)`}</b><span><a href="#/u/${encodeURIComponent(x.u.id)}"><b>${esc(x.u.nome)}</b></a> · ${esc(x.u.acomp || '')}<br>${x.atr ? `Previsto ${pctTxt(x.k.prev)} · realizado ${pctTxt(x.k.real)}` : ''}${x.atr && x.np ? ' · ' : ''}${x.np ? `${x.np} pendência(s) aberta(s)` : ''}</span></div>`).join('')}</div>` : '<div class="card muted">Tudo em dia: nenhuma obra atrasada.</div>'}
    <h2 class="sec">Últimas atualizações das obras</h2>
    ${feedHtml(us, 8)}
  </div>`;
}

/* ================= REEMBOLSOS: equipe de campo lança · administração aprova ================= */
function rbLinha(r, admin) {
  const acoes = admin ? (r.status === 'pend' ? `<button class="btn sm" onclick="event.stopPropagation();rbDecidir('${r.id}','apr')">Aprovar</button><button class="btn sm red" onclick="event.stopPropagation();rbDecidir('${r.id}','rec')">Recusar</button>`
    : r.status === 'apr' ? `<button class="btn sm gold" onclick="event.stopPropagation();rbDecidir('${r.id}','pago')">Marcar pago</button><button class="btn sm lt" onclick="event.stopPropagation();rbDecidir('${r.id}','pend')">Desfazer</button>`
    : `<button class="btn sm lt" onclick="event.stopPropagation();rbDecidir('${r.id}','${r.status === 'pago' ? 'apr' : 'pend'}')">Desfazer</button>`) : '';
  const meu = admin && r.adm && (r.status === 'pend' || r.status === 'rec');
  return `<div class="rb rb-${r.status}" onclick="${admin && !meu ? `verReembolso('${r.id}')` : `modalReembolso('${r.id}')`}">
    <div class="rbv"><b>${brl(r.valor)}</b><small>${fmtD(r.data)}</small></div>
    <div class="rbc"><b>${esc(r.desc || CATS[r.cat])}</b>
      <div class="muted"><span class="ctag">${esc(CATS_CURTO[r.cat] || '')}</span>${LINHAS[pedLinha(r)] !== CATS_CURTO[r.cat] ? ` <span class="ctag">${LINHAS[pedLinha(r)]}</span>` : ''} ${esc(rbCCNome(r))} · ${esc(r.num)}${r.fornNome ? ` · ${esc(r.fornNome)}${r.fornNovo ? ' <span class="ctag">fornecedor novo</span>' : ''}` : ''}${admin ? ` · ${esc(r.pessoaNome || nomePessoa(r.pessoaId))}${r.adm ? ' <span class="ctag">administração</span>' : ''}` : ''}</div>
      ${r.status === 'rec' && r.motivo ? `<div class="nc-badge" style="font-size:13px">Motivo: ${esc(r.motivo)}</div>` : ''}${r.status === 'rec' && !admin ? '<div class="rbaj">Toque para ajustar e reenviar ›</div>' : ''}${r.status === 'pend' && r.motivoAnt && admin ? `<div class="muted" style="font-size:12.5px">Reenviado após recusa (${esc(r.motivoAnt)})</div>` : ''}</div>
    <div class="rba">${rbTag(r)}${r.fotoId ? `<button class="chip" onclick="event.stopPropagation();verComprovante('${r.id}')">${ICO.img} Comprovante</button>` : '<span class="muted">sem comprovante</span>'}${acoes ? `<div class="rbb">${acoes}</div>` : ''}</div>
  </div>`;
}
function rbResumoCard() {
  const rs = rbs(), g = st => soma(rs.filter(r => r.status === st));
  return `<div class="card rbcard"><div class="rbh"><i>${ICO.recibo}</i><div><b>Minhas solicitações</b><span class="muted">Aguardando: <b>${brl(g('pend'))}</b> · Aprovado a receber: <b>${brl(g('apr'))}</b> · Recebido: <b>${brl(g('pago'))}</b></span></div></div>
    <div class="acts" style="flex-wrap:wrap">${rbBotoes()}<button class="btn lt" onclick="ir('/reemb')">Ver minhas solicitações</button></div></div>`;
}
async function telaReembolsos(app) {
  const st = UI.rbSt || ''; const todos = rbs().sort((a, b) => b.data.localeCompare(a.data) || b.criado - a.criado);
  const ls = todos.filter(r => !st || r.status === st), g = s => todos.filter(r => r.status === s);
  const mes = mesDe(isoDia());
  app.innerHTML = topo({ titulo: 'Minhas solicitações', sub: `${eu().nome} · pedidos e situação`, voltar: HOME_OBRAS(), acoes: `<button class="ico" onclick="ir('/rel/reemb')">${ICO.doc} PDF</button>` }) + `
  <div class="wrap">
    <div class="acts" style="margin:0 0 14px;flex-wrap:wrap">${rbBotoes()}<button class="btn lt" onclick="ir('/rel/reemb')">${ICO.doc} Gerar PDF resumo</button></div>
    <div class="kpis">
      <div class="kpi dest"><small>Aguardando aprovação</small><b>${brl(soma(g('pend')))}</b><span class="kv">${g('pend').length} pedido(s)</span></div>
      <div class="kpi"><small>Aprovado · a receber</small><b>${brl(soma(g('apr')))}</b></div>
      <div class="kpi"><small>Recebido</small><b>${brl(soma(g('pago')))}</b></div>
      <div class="kpi"><small>Pedido em ${nomeMes(mes).split(' ')[0]}</small><b>${brl(soma(todos.filter(r => mesDe(r.data) === mes && r.status !== 'rec')))}</b></div>
    </div>
    <div class="chips" style="margin-top:14px">${[['', 'Todos'], ['pend', 'Aguardando'], ['apr', 'Aprovados'], ['pago', 'Pagos'], ['rec', 'Recusados']].map(([k, l]) => `<button class="chip ${st === k ? 'on' : ''}" onclick="UI.rbSt='${k}';render()">${l} (${k ? g(k).length : todos.length})</button>`).join('')}</div>
    ${ls.length ? `<div class="rbl">${ls.map(r => rbLinha(r, false)).join('')}</div>` : `<div class="card vazio">Nenhum pedido ${st ? 'nesta situação' : 'ainda'}.<br><br>Gastou com alguma obra (almoço, Uber, frete, material, mão de obra)? Toque em <b>Novo pedido de reembolso</b>, escolha a obra e tire a foto do comprovante.</div>`}
    <p class="muted" style="margin-top:14px">Escolha acima o que precisa: reembolso de um gasto, adiantamento de passagem ou adiantamento de salário. ${AVISO_ADSAL()}</p>
    <p class="muted" style="margin-top:8px">Enquanto o pedido está aguardando aprovação, você pode corrigir ou excluir. Se for recusado, você recebe o aviso com o motivo: toque no pedido, ajuste e reenvie. Aprovado, ele fica travado. Os avisos chegam pelo app ntfy, no mesmo canal da agenda.</p>
  </div>`;
}
let _rbCat = '', _rbFoto = null;
/* v3.27.0 (pedido do usuário, 15/12/2026): pagar fornecedor com boleto, PIX ou nota fiscal NÃO é solicitação: é CONTA A PAGAR,
   para todos (equipe, Danilo e financeiro). Solicitações ficam só para reembolso do que a pessoa pagou do bolso e adiantamentos. */
function cpNova() { fecharModal(); if (location.hash !== '#/pagar') ir('/pagar'); setTimeout(() => cpModal(), 350); }
const rbBotoes = () => `<button class="btn" onclick="cpNova()">${ICO.doc} Conta a pagar (boleto, PIX ou nota)</button><button class="btn gold" onclick="modalReembolso('','reemb')">${ICO.plus} Reembolso de gasto</button><button class="btn gold" onclick="modalReembolso('','adpass')">${ICO.plus} Adiantamento de passagem</button><button class="btn gold" onclick="modalReembolso('','adsal')">${ICO.plus} Adiantamento de salário</button>`;
function modalReembolso(id, tipo) {
  if (ehAdmin() && !id && !CFG.agEu) return quemAparelhoModal(() => modalReembolso('', tipo)); // o pedido sai no nome de quem usa o aparelho (pedido do usuário, 14/12/2026)
  const r = id ? rbs().find(x => x.id === id) : null; const pode = !r || r.status === 'pend' || (r.status === 'rec' && (!ehAdmin() || r.adm)); const dis = pode ? '' : 'disabled';
  const us = unidadesOrdenadas(); _rbCat = r ? r.cat : ''; _pedLinha = r ? pedLinha(r) : ''; _rbFoto = null;
  if (!us.length) return toast('Sincronize primeiro para receber as suas obras.');
  const escr = ehAdmin() && !r ? rbPessoasEscr() : null, meId = agEuId();
  const cs = rbCentros(), rk = r ? rbCCKey(r) : '', fl = fornLista(), fn = (r && r.fornNovo) || {};
  if (r && !cs.some(c => c.v === rk)) cs.push({ v: rk, nome: rbCCNome(r) }); // pedido antigo: mantém o centro de custo dele
  if (r && r.fornId && !fl.some(f => f.id === r.fornId)) fl.push({ id: r.fornId, nome: r.fornNome || 'Fornecedor' });
  const mostra = c => c ? '' : 'style="display:none"';
  const tp = r ? (rbAdi(r) ? r.cat : 'reemb') : 'reemb';
  modal(`<div class="modal"><h3>${r ? `Pedido ${esc(r.num)}${r.adm ? ' · ' + esc(r.pessoaNome) : ''}` : 'Novo pedido'}</h3>
    <label class="f">O que você está pedindo?</label><div class="chips rbtipos">${[['reemb', 'Reembolso de gasto'], ['adpass', 'Adiantamento de passagem'], ['adsal', 'Adiantamento de salário']].map(([k, l]) => `<button type="button" class="chip ${tp === k ? 'on' : ''}" data-t="${k}" ${dis} onclick="rbTipo('${k}')">${l}</button>`).join('')}</div>
    <div id="rb-adsal-aviso" class="card" style="margin:8px 0;padding:10px 12px;background:#fbf8f2;border-color:#b1822a${tp === 'adsal' ? '' : ';display:none'}">${AVISO_ADSAL()}</div>
    ${escr ? `<input type="hidden" id="rb-quem" value="${esc(meId)}"><p class="muted" style="margin:2px 0 8px">Pedido por <b>${esc((escr.find(p => p.id === meId) || {}).nome || agNome(meId))}</b> <span style="font-size:12px">(quem usa este aparelho · trocar na Agenda)</span></p>` : ''}
    ${r ? `<p style="margin:4px 0 10px">${rbTag(r)}${r.decisao ? ` <span class="muted">· por ${esc(r.decisao.por)} em ${fmtTs(r.decisao.ts)}</span>` : ''}${r.pagoEm ? ` <span class="muted">· pago em ${fmtD(r.pagoEm)}</span>` : ''}</p>${r.status === 'rec' ? `<p class="nc-badge">Motivo da recusa: ${esc(r.motivo || 'não informado')}</p><p class="muted" style="margin:6px 0">Ajuste o que for preciso (valor, obra, descrição ou foto do comprovante) e toque em <b>Reenviar</b>. O pedido volta para aprovação.</p>` : ''}` : `<p class="muted" style="margin:6px 0">${ehAdmin() ? 'Custo que você pagou do próprio bolso para uma obra. O pedido fica registrado e entra em <b>Solicitações</b> para aprovação, como os da equipe.' : 'O pedido vai para aprovação no financeiro da Brio.'}</p>`}
    <div class="row2"><div><label class="f" id="rb-data-l">${tp === 'reemb' ? 'Data do gasto' : 'Data em que precisa do valor'}</label><input class="i" type="date" id="rb-data" value="${r ? r.data : isoDia()}" ${tp === 'reemb' ? `max="${isoDia()}"` : ''} ${dis}></div>
    <div><label class="f">Valor (R$)</label><input class="i" id="rb-valor" data-rs inputmode="decimal" placeholder="0,00" value="${r ? valBR(r.valor) : ''}" ${dis}></div></div>
    <div id="rb-cc-box"><label class="f" id="rb-cc-l">${tp !== 'reemb' ? (ehAdmin() ? 'Obra (opcional)' : 'Obra')  : 'Centro de custo (obra)'}</label><select class="i" id="rb-uid" ${dis}>${cs.length > 1 && !r ? '<option value="">Escolha o centro de custo…</option>' : ''}${cs.map(c => `<option value="${esc(c.v)}" ${rk === c.v ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
    <div id="rb-cats-box" ${mostra(tp === 'reemb')}><label class="f">Tipo de custo</label><div class="chips rbcats">${Object.entries(CATS).filter(([k]) => !CATS_ADI.includes(k)).map(([k, l]) => `<button type="button" class="chip ${_rbCat === k ? 'on' : ''}" data-k="${k}" ${dis} onclick="rbCat('${k}')">${l}</button>`).join('')}</div>${pedLinhaChips(false, dis)}</div>
    <div id="rb-forn-box" ${mostra(_rbCat === 'mat')}>
      ${r ? '' : `<div class="card" style="margin:8px 0;padding:10px 12px;background:#fbf8f2;border-color:#b1822a"><b>Material: você já pagou do seu bolso?</b> Então é reembolso, siga aqui.<br>Se a Brio ainda vai pagar o fornecedor (boleto, PIX, nota faturada), é <b>Conta a pagar</b>. <button type="button" class="btn sm" style="margin-top:6px" onclick="cpNova()">${ICO.doc} Lançar como conta a pagar</button></div>`}
      <label class="f">Fornecedor do material *</label><select class="i" id="rb-forn" ${dis} onchange="$('#rb-fnovo').style.display=this.value==='novo'?'':'none'">
        <option value="">Escolha o fornecedor…</option>${fl.map(f => `<option value="${esc(f.id)}" ${r && r.fornId === f.id ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}
        <option value="novo" ${r && r.fornNovo ? 'selected' : ''}>+ Não está na lista: cadastrar fornecedor</option></select>
      <div id="rb-fnovo" class="card" style="margin-top:8px;padding:10px 12px${r && r.fornNovo ? '' : ';display:none'}">
        <label class="f">Razão social *</label><input class="i" id="rb-fn-nome" maxlength="120" value="${esc(fn.nome || '')}" ${dis}>
        <div class="row2"><div><label class="f">CNPJ *</label><input class="i" id="rb-fn-doc" data-mask="doc" inputmode="numeric" placeholder="00.000.000/0000-00" value="${esc(fn.doc || '')}" ${dis}></div>
        <div><label class="f">Telefone *</label><input class="i" id="rb-fn-tel" data-mask="tel" inputmode="tel" placeholder="(21) 99999-9999" value="${esc(fn.tel || '')}" ${dis}></div></div>
        <div class="row2"><div><label class="f">E-mail</label><input class="i" id="rb-fn-mail" type="email" autocapitalize="off" placeholder="contato@empresa.com.br" value="${esc(fn.email || '')}" ${dis}></div>
        <div><label class="f">Nome do responsável *</label><input class="i" id="rb-fn-resp" maxlength="80" value="${esc(fn.resp || '')}" ${dis}></div></div>
      </div>
    </div>
    <label class="f">Descrição</label><input class="i" id="rb-desc" maxlength="140" placeholder="${tp === 'reemb' ? 'Ex.: almoço da equipe · Uber até a obra · frete de areia' : 'Ex.: passagem da semana · adiantamento quinzenal'}" value="${esc(r ? r.desc : '')}" ${dis}>
    <label class="f">Comprovante (foto da nota ou recibo)</label>
    <div class="rbfoto"><div id="rb-prev" class="muted">${r && r.fotoId ? `<a href="javascript:verComprovante('${r.id}')">Ver comprovante anexado</a>` : 'Nenhum comprovante anexado.'}</div>
      ${pode ? `<button class="btn lt sm" onclick="$('#rb-file').click()">${ICO.cam} ${r && r.fotoId ? 'Trocar foto' : 'Tirar foto / anexar'}</button><input type="file" id="rb-file" accept="image/*" hidden onchange="rbFotoSel(this.files[0])">` : ''}</div>
    <div class="acts">${r && pode ? `<button class="btn red" onclick="rbExcluir('${r.id}')">Excluir</button><span style="flex:1"></span>` : ''}<button class="btn lt" onclick="fecharModal()">${pode ? 'Cancelar' : 'Fechar'}</button>${pode ? `<button class="btn gold" onclick="rbSalvar('${r ? r.id : ''}')">${r ? (r.status === 'rec' ? 'Reenviar para aprovação' : 'Salvar') : 'Enviar pedido'}</button>` : ''}</div>
  </div>`);
  if (!id && tipo && tipo !== 'reemb') rbTipo(tipo);
}
function rbAvisarEscr(r) { const top = S.aviso && S.aviso.topico; if (!top || !navigator.onLine) return;
  fetch('https://ntfy.sh/' + encodeURIComponent(top), { method: 'POST', body: `${r.pessoaNome} registrou o pedido de reembolso ${r.num} (${rbCCNome(r)}) para aprovação.`, headers: { Title: 'Brio - novo pedido de reembolso', Tags: 'receipt', Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/fin/reemb' } }).then(x => { if (x.ok) { r.avisado = true; } }).catch(() => {}); }
function rbTipo(t) {
  document.querySelectorAll('.rbtipos .chip').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  _rbCat = t === 'reemb' ? '' : t; pedLinhaSel(''); document.querySelectorAll('.rbcats .chip').forEach(b => b.classList.remove('on'));
  const sh = (s, v) => { const e = $(s); if (e) e.style.display = v ? '' : 'none'; };
  sh('#rb-cats-box', t === 'reemb'); sh('#rb-forn-box', false); sh('#rb-cc-box', true); sh('#rb-adsal-aviso', t === 'adsal');
  $('#rb-cc-l').textContent = t !== 'reemb' ? (ehAdmin() ? 'Obra (opcional)' : 'Obra') : 'Centro de custo (obra)'; $('#rb-data-l').textContent = t === 'reemb' ? 'Data do gasto' : 'Data em que precisa do valor';
  const dt = $('#rb-data'); if (t === 'reemb') { dt.max = isoDia(); dt.min = ''; if (dt.value > isoDia()) dt.value = isoDia(); } else { dt.max = ''; if (t === 'adsal') { dt.min = sextaAdi(); dt.value = sextaAdi(); } else dt.min = isoDia(); }
  $('#rb-desc').placeholder = t === 'reemb' ? 'Ex.: almoço da equipe · Uber até a obra · frete de areia' : 'Ex.: passagem da semana · adiantamento quinzenal';
}
function rbCat(k) { _rbCat = k; pedLinhaSel(RB_LINHA[k] || ''); /* sugere a linha; a pessoa pode trocar */ document.querySelectorAll('.rbcats .chip').forEach(b => b.classList.toggle('on', b.dataset.k === k)); const fb = $('#rb-forn-box'); if (fb) fb.style.display = k === 'mat' ? '' : 'none'; } // fornecedor só para material
async function rbFotoSel(file) {
  if (!file) return; const el = $('#rb-prev'); el.textContent = 'Processando a foto…';
  try { _rbFoto = await processarFoto(file, `${fmtDH(new Date().toISOString())}  ·  Comprovante de reembolso`); el.innerHTML = `<img src="${urlDe(_rbFoto.thumb)}" style="max-height:120px;border-radius:8px;display:block"> Comprovante pronto para enviar.`; }
  catch (e) { console.error(e); _rbFoto = null; el.textContent = 'Não consegui ler essa imagem. Tente outra foto.'; }
}
async function rbSalvar(id) {
  const valor = numBR($('#rb-valor').value), data = $('#rb-data').value, sel = $('#rb-uid').value, desc = $('#rb-desc').value.trim();
  const adi = CATS_ADI.includes(_rbCat), r00 = id ? (S.reembolsos || []).find(x => x.id === id) : null;
  if (!data) return toast(adi ? 'Informe a data em que precisa do valor.' : 'Informe a data do gasto.');
  if (!(valor > 0)) return toast('Informe o valor (ex.: 30,00).');
  if (!sel && (!adi || !ehAdmin())) return toast(adi ? 'Escolha a obra: o adiantamento entra como custo dela.' : 'Escolha o centro de custo.'); // v3.27.5: adiantamento da equipe é custo de obra
  if (!_rbCat) return toast('Escolha o tipo de custo.'); if (!adi && !_pedLinha) return toast('Escolha a linha de orçamento.');
  if (!adi && data > isoDia()) return toast('A data do gasto não pode ser no futuro.');
  if (_rbCat === 'adsal' && !(r00 && r00.data === data) && (dowIso(data) !== 5 || data < sextaAdi())) return toast(`Adiantamento de salário é pago só na sexta-feira, pedido com 2 dias de antecedência. A próxima data possível é ${fmtD(sextaAdi())}.`, 5000);
  if (_rbCat === 'adpass' && data < isoDia() && !(r00 && r00.data === data)) return toast('A data do adiantamento não pode ser no passado.');
  const ccId = sel.startsWith('cc:') ? sel.slice(3) : '', r0 = id ? (S.reembolsos || []).find(x => x.id === id) : null;
  const uid = !sel ? '' : ccId ? (((S.ccs || []).find(x => x.id === ccId) || {}).uid || (r0 && r0.uid) || '') : sel.slice(2);
  let forn = { fornId: '', fornNome: '', fornNovo: null }; // fornecedor: só no reembolso de material
  if (_rbCat === 'mat') {
    const fv = $('#rb-forn').value; if (!fv) return toast('Escolha o fornecedor do material (ou cadastre, se não estiver na lista).', 4000);
    if (fv === 'novo') {
      const fnv = { nome: $('#rb-fn-nome').value.trim(), doc: fmtDoc($('#rb-fn-doc').value), tel: $('#rb-fn-tel').value.trim(), email: $('#rb-fn-mail').value.trim(), resp: $('#rb-fn-resp').value.trim() };
      if (!fnv.nome) return toast('Informe a razão social do fornecedor.');
      if (fnv.doc.replace(/\D/g, '').length !== 14) return toast('Informe o CNPJ do fornecedor (14 números).');
      if (fnv.tel.replace(/\D/g, '').length < 10) return toast('Informe o telefone do fornecedor com DDD.');
      if (fnv.email && !/^\S+@\S+\.\S+$/.test(fnv.email)) return toast('O e-mail do fornecedor parece incompleto.');
      if (!fnv.resp) return toast('Informe o nome do responsável no fornecedor.');
      const ja = fornLista().find(f => f.nome.toLowerCase() === fnv.nome.toLowerCase());
      forn = ja ? { fornId: ja.id, fornNome: ja.nome, fornNovo: null } : { fornId: '', fornNome: fnv.nome, fornNovo: fnv };
    } else forn = { fornId: fv, fornNome: (fornLista().find(f => f.id === fv) || {}).nome || (r0 && r0.fornNome) || '', fornNovo: null };
  }
  S.reembolsos = S.reembolsos || []; let p = eu(); let r = id ? S.reembolsos.find(x => x.id === id) : null;
  if (ehAdmin() && !r) { const sel = $('#rb-quem'); const e = rbPessoasEscr().find(x => x.id === (sel && sel.value)) || { id: 'danilo', nome: RESPONSAVEL };
    if (e.novo) { S.agPessoas = S.agPessoas || []; S.agPessoas.push({ id: e.id, nome: e.nome, adm: true, topico: agTopico(), upd: agora() }); }
    p = { id: e.id, nome: e.nome }; }
  if (r && r.status !== 'pend' && r.status !== 'rec') return toast('Este pedido já foi analisado e não pode mais ser alterado.');
  const reenvio = !!(r && r.status === 'rec');
  if (!r) {
    const seq = Math.max(0, ...S.reembolsos.filter(x => x.pessoaId === p.id).map(x => x.seq || 0)) + 1;
    r = { id: novoId(), seq, num: `${iniciais(p.nome)}-${String(seq).padStart(4, '0')}`, pessoaId: p.id, pessoaNome: p.nome, status: 'pend', criado: agora(), hist: [{ ts: agora(), txt: 'Pedido lançado' + (ehAdmin() ? ' (administração)' : '') }], ...(ehAdmin() ? { adm: true } : {}) };
    S.reembolsos.push(r);
  } else if (reenvio) { r.hist.push({ ts: agora(), txt: 'Ajustado e reenviado para aprovação' }); r.status = 'pend'; r.motivoAnt = r.motivo; r.motivo = ''; delete r.decisao; r.avisado = false; }
  else r.hist.push({ ts: agora(), txt: 'Pedido corrigido' });
  Object.assign(r, { data, uid, ccId, cat: _rbCat, linha: adi ? (r.cat === _rbCat && r.linha) || 'adm' : _pedLinha, desc, valor, fornId: forn.fornId, fornNome: forn.fornNome });
  if (forn.fornNovo) r.fornNovo = forn.fornNovo; else delete r.fornNovo;
  if (_rbFoto) {
    if (r.fotoId) { const old = await DB.fotoGet(r.fotoId); if (old) { if (old.synced || old.remoto) await DB.fotoPut({ ...old, del: true, blob: null, thumb: null, upd: agora() }); else await DB.fotoDel(old.id); } }
    const f = { id: novoId(), tipo: 'comp', reembolsoId: r.id, unidadeId: '_reemb', projetoId: '', fase: 'comp', legenda: `${r.num} · ${CATS[r.cat]}`, data: new Date().toISOString(), noRel: false, ..._rbFoto, synced: false, del: false, upd: agora() };
    f.path = `reembolsos/${p.id || 'equipe'}/${r.num}-${f.id}.jpg`; await DB.fotoPut(f); r.fotoId = f.id; _rbFoto = null;
  }
  if (ehAdmin() && !id) rbAvisarEscr(r);
  tocar(r); salvar(); fecharModal(); toast(reenvio ? `Pedido ${r.num} reenviado para aprovação.` : id ? 'Pedido corrigido.' : `Pedido ${r.num} de ${brl(r.valor)} enviado para aprovação.${r.cat === 'adsal' ? ' Pagamento na sexta ' + fmtD(r.data) + ', se aprovado.' : ''}`, 4000); render();
}
function rbExcluir(id) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r || !(r.status === 'pend' || (r.status === 'rec' && !ehAdmin()))) return;
  if (!confirm(`Excluir o pedido ${r.num} de ${brl(r.valor)}?`)) return;
  r.del = true; r.hist.push({ ts: agora(), txt: 'Pedido excluído por quem lançou' }); tocar(r); salvar(); fecharModal(); render();
}
async function verComprovante(id) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r || !r.fotoId) return;
  const f = await DB.fotoGet(r.fotoId); if (!f) return toast('O comprovante ainda não chegou neste aparelho. Sincronize e tente de novo.');
  if (!f.blob && f.path) { toast('Baixando comprovante…'); if (!await baixarFoto(f)) return toast('Sem conexão para baixar o comprovante.'); }
  const src = URL.createObjectURL(f.blob);
  modal(`<div class="modal viewer"><img src="${src}"><div class="vb"><b>Reembolso ${esc(r.num)} · ${brl(r.valor)}</b><div class="muted">${fmtD(r.data)} · ${esc(CATS[r.cat])} · ${esc(rbCCNome(r))} · ${esc(r.pessoaNome || '')}</div>
    <div class="acts"><button class="btn" onclick="fecharModal()">Fechar</button></div></div></div>`, () => URL.revokeObjectURL(src));
}
function verReembolso(id) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r) return;
  modal(`<div class="modal"><h3>Reembolso ${esc(r.num)} · ${brl(r.valor)}</h3><p>${rbTag(r)}</p>
    <div class="card" style="margin:10px 0"><b>${esc(r.desc || CATS[r.cat])}</b><div class="muted">${fmtD(r.data)} · ${esc(CATS[r.cat])} · centro de custo <b>${esc(rbCCNome(r))}</b>${r.fornNome ? `<br>Fornecedor: <b>${esc(r.fornNome)}</b>${r.fornNovo ? ` (novo · CNPJ ${esc(r.fornNovo.doc)} · ${esc(r.fornNovo.tel)}${r.fornNovo.email ? ' · ' + esc(r.fornNovo.email) : ''} · resp. ${esc(r.fornNovo.resp)})` : ''}` : ''}<br>Pedido por ${esc(r.pessoaNome || nomePessoa(r.pessoaId))} em ${fmtTs(r.criado)}${r.motivo ? `<br>Motivo da recusa: ${esc(r.motivo)}` : ''}</div></div>
    ${pedLinhaAdm(r, false)}<div class="card hist" style="margin:10px 0 0">${(r.hist || []).slice().reverse().map(h => `<div><b>${fmtTs(h.ts)}</b><span>${esc(h.txt)}</span></div>`).join('')}</div>
    <div class="acts">${r.fotoId ? `<button class="btn lt" onclick="verComprovante('${r.id}')">${ICO.img} Comprovante</button>` : ''}<span style="flex:1"></span><button class="btn" onclick="fecharModal()">Fechar</button></div></div>`);
}
const ST_ACAO = { apr: 'Aprovado', rec: 'Recusado', pago: 'Pago', pend: 'Voltou para análise' };
function rbDecidir(id, st, lote) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r) return;
  if (st === 'rec' && !lote && !r._motivoOk) return rbRecusarModal(id);
  if (ehAdmin() && !CFG.agEu && !lote) return quemAparelhoModal(() => rbDecidir(id, st, lote)); // precisa saber quem decide (mesmo token para Danilo e Financeiro)
  delete r._motivoOk;
  const quem = ehAdmin() ? agNome(agEuId()) : (CFG.nome || 'Brio');
  if (st === 'apr' || st === 'rec') r.decisao = { por: quem, porId: agEuId(), ts: agora() };
  if (st === 'pago') r.pagoEm = isoDia(); else delete r.pagoEm;
  if (st === 'pend') { delete r.decisao; r.motivo = ''; }
  r.status = st; (r.hist = r.hist || []).push({ ts: agora(), txt: `${ST_ACAO[st]} por ${quem}${st === 'rec' && r.motivo ? ' · motivo: ' + r.motivo : ''}` });
  tocar(r); if (!lote) { salvar(); render(); toast(`${r.num}: ${ST_ACAO[st].toLowerCase()}.${st !== 'pend' ? ' ' + (navigator.onLine ? 'Avisando quem pediu…' : 'Quem pediu será avisado quando houver internet.') : ''}`, 3200); avisarDecisoes().then(() => syncAgora(false)).catch(() => {}); }
}
function rbRecusarModal(id) {
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r) return;
  modal(`<div class="modal"><h3>Recusar o pedido ${esc(r.num)}</h3><p class="muted" style="margin:0 0 8px">${esc(r.pessoaNome || nomePessoa(r.pessoaId))} · ${brl(r.valor)} · ${esc(r.desc || CATS[r.cat])}</p>
    <label class="f">Motivo da recusa (vai no aviso para ${esc(agPrim(r.pessoaNome || nomePessoa(r.pessoaId)))} ajustar)</label><textarea class="i" id="rb-mot" rows="4" maxlength="300" placeholder="Ex.: comprovante ilegível, mande outra foto · valor diferente da nota · obra errada">${esc(r.motivo || '')}</textarea>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn red" onclick="rbRecusarOk('${r.id}')">Recusar e avisar</button></div></div>`);
  setTimeout(() => $('#rb-mot') && $('#rb-mot').focus(), 50);
}
function rbRecusarOk(id) {
  const m = ($('#rb-mot').value || '').trim(); if (m.length < 3) return toast('Escreva o motivo da recusa.');
  const r = (S.reembolsos || []).find(x => x.id === id); if (!r) return; r.motivo = m; r._motivoOk = true; fecharModal(); rbDecidir(id, 'rec');
}
function rbLote(ids, st, txt) {
  if (!ids.length) return;
  if (ehAdmin() && !CFG.agEu) return quemAparelhoModal(() => rbLote(ids, st, txt));
  if (!confirm(txt)) return;
  ids.forEach(id => rbDecidir(id, st, true)); salvar(); render(); toast(`${ids.length} pedido(s) atualizado(s). Avisando quem pediu…`); avisarDecisoes().then(() => syncAgora(false)).catch(() => {});
}
function tabelaCentros(ls) {
  const nm = {}; ls.forEach(r => { nm[rbCCKey(r)] = rbCCNome(r); }); // agrupado pelo centro de custo do financeiro
  const us = Object.keys(nm).sort((a, b) => nm[a].localeCompare(nm[b], 'pt'));
  const cel = (key, k) => { const v = soma(ls.filter(r => rbCCKey(r) === key && r.cat === k)); return v ? brl(v) : '—'; };
  return `<table class="rt"><thead><tr><th>Centro de custo</th>${Object.values(CATS_CURTO).map(c => `<th class="r">${c}</th>`).join('')}<th class="r">Total</th></tr></thead>
    <tbody>${us.map(key => `<tr><td><b>${esc(nm[key])}</b></td>${Object.keys(CATS).map(k => `<td class="r">${cel(key, k)}</td>`).join('')}<td class="r"><b>${brl(soma(ls.filter(r => rbCCKey(r) === key)))}</b></td></tr>`).join('')}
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
  app.innerHTML = topo({ titulo: 'Solicitações', sub: 'Pedidos da equipe e da administração · aprovação e pagamento', voltar: '/fin', acoes: `<button class="ico" onclick="ir('/rel/reemb')">${ICO.doc} Relatório</button>` }) + `
  <div class="wrap fin">${finAbas('reemb')}
    <div class="kpis">
      <div class="kpi dest"><small>A aprovar</small><b>${brl(soma(pend))}</b><span class="kv">${pend.length} pedido(s)</span></div>
      <div class="kpi"><small>Aprovado · a pagar</small><b>${brl(soma(apr))}</b><span class="kv">${apr.length} pedido(s)</span></div>
      <div class="kpi"><small>Pago em ${nomeMes(mes).split(' ')[0]}</small><b>${brl(soma(todos.filter(r => r.status === 'pago' && mesDe(r.pagoEm) === mes)))}</b></div>
      <div class="kpi"><small>Custos de campo em ${nomeMes(mes).split(' ')[0]}</small><b>${brl(soma(custos.filter(r => mesDe(r.data) === mes)))}</b></div>
    </div>
    <div class="acts rbnovo" style="flex-wrap:wrap">${rbBotoes()}</div>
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
    <div class="card muted" style="margin-top:18px">Reembolsos aprovados entram sozinhos na linha "Reembolso" da obra ligada à unidade, no financeiro. Quem pediu recebe no celular o aviso de aprovado, recusado (com o motivo, para ajustar e reenviar) e pago, pelo canal de aviso dele no ntfy.</div>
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
    comps = cs.length ? `<div class="rsec">Comprovantes</div><div class="rbcomp">${cs.map(({ r, f }) => `<figure>${f && f.blob ? `<img src="${urlDe(f.blob)}">` : '<div class="semimg">comprovante não baixado neste aparelho</div>'}<figcaption><b>${esc(r.num)}</b> · ${fmtD(r.data)} · ${brl(r.valor)}<br>${esc(CATS_CURTO[r.cat])} · ${esc(rbCCNome(r))}</figcaption></figure>`).join('')}</div>` : '';
  }
  app.innerHTML = relBarra('/reemb', `
    <select onchange="UI.rr.mes=this.value;render()"><option value="">Todos os meses</option>${meses.map(m => `<option value="${m}" ${F.mes === m ? 'selected' : ''}>${nomeMes(m)}</option>`).join('')}</select>
    <select onchange="UI.rr.st=this.value;render()"><option value="">Todas as situações</option>${Object.entries(RB_ST).map(([k, l]) => `<option value="${k}" ${F.st === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    ${admin && pessoas.length > 1 ? `<select onchange="UI.rr.pessoa=this.value;render()"><option value="">Toda a equipe</option>${pessoas.map(p => `<option value="${esc(p)}" ${F.pessoa === p ? 'selected' : ''}>${esc(nomePessoa(p))}</option>`).join('')}</select>` : ''}
    <label><input type="checkbox" ${F.comp ? 'checked' : ''} onchange="UI.rr.comp=this.checked;render()"> Comprovantes</label>`) + `
  <div class="rel"><div class="pg">${relTopo('RELATÓRIO DE REEMBOLSOS', 'Pedidos de reembolso de despesas de obra')}<div class="pg-in">
    <div class="rtitle">${esc(quem)}</div><div class="rsub">${nomeMes(F.mes)}${F.st ? ` · ${RB_ST[F.st]}` : ''} · ${ls.length} lançamento(s) · situação em ${fmtD(isoDia())}</div>
    <div class="rk"><div class="d"><b>${brl(soma(validos))}</b><small>Total pedido${g('rec').length ? ' (sem recusados)' : ''}</small></div><div><b>${brl(soma(g('pend')))}</b><small>Aguardando</small></div><div><b>${brl(soma(g('apr')))}</b><small>Aprovado · a pagar</small></div><div><b>${brl(soma(g('pago')))}</b><small>Pago</small></div><div><b>${brl(soma(g('rec')))}</b><small>Recusado</small></div></div>
    <div class="rsec">Lançamentos</div>
    ${ls.length ? `<table class="rt"><thead><tr><th>Nº</th><th>Data</th>${admin && !F.pessoa ? '<th>Solicitante</th>' : ''}<th>Centro de custo</th><th>Tipo</th><th>Descrição</th><th class="c">Situação</th><th class="r">Valor</th></tr></thead>
      <tbody>${ls.map(r => `<tr><td style="white-space:nowrap">${esc(r.num)}</td><td>${fmtD(r.data)}</td>${admin && !F.pessoa ? `<td>${esc(r.pessoaNome || nomePessoa(r.pessoaId))}</td>` : ''}<td>${esc(rbCCNome(r))}</td><td>${esc(CATS_CURTO[r.cat])}</td><td>${esc(r.desc || '')}${r.status === 'rec' && r.motivo ? `<br><span style="color:#b23b3b;font-size:8pt">Recusado: ${esc(r.motivo)}</span>` : ''}</td><td class="c"><span class="rbst rb-${r.status}">${RB_ST[r.status].replace(' · a pagar', '')}</span></td><td class="r" style="white-space:nowrap${r.status === 'rec' ? ';text-decoration:line-through;color:#999' : ''}">${brl(r.valor)}</td></tr>`).join('')}
      <tr class="tot"><td colspan="${admin && !F.pessoa ? 7 : 6}"><b>Total (sem recusados)</b></td><td class="r"><b>${brl(soma(validos))}</b></td></tr></tbody></table>` : '<p style="color:#6b6e80">Nenhum lançamento no período.</p>'}
    ${validos.length ? `<div class="rsec">Por centro de custo e tipo de custo</div>${tabelaCentros(validos)}` : ''}
    ${comps}
    <div class="rass rass2"><div>${esc(quem)}<br><span style="color:#6b6e80;font-size:8pt">Solicitante</span></div><div>${assinHtml()}${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Aprovação · Brio Engenharia</span></div></div>
  </div>${relRodape('Reembolsos')}</div></div>`;
}

/* ---------- visual: executivo (novo) ou clássico ---------- */
const tema = () => localStorage.getItem('brio-tema') || 'exec';
function aplicarTema() { document.documentElement.dataset.tema = tema(); }
function setTema(k) { localStorage.setItem('brio-tema', k); aplicarTema(); render(); toast(k === 'exec' ? 'Visual executivo aplicado.' : 'Visual clássico aplicado.'); }
aplicarTema();
async function buscarAtualizacao() { // v3.17.1: busca a versão publicada; os dados do aparelho não são apagados (só os arquivos do app)
  if (!navigator.onLine) return toast('Sem internet agora. Tente com Wi-Fi ou dados móveis.');
  toast('Buscando atualização…', 2500);
  try {
    const txt = await (await fetch('app.js?fresco=' + Date.now(), { cache: 'no-store' })).text(), m = txt.match(/APP_VERSAO = '([^']+)'/), nova = m ? m[1] : '';
    if (nova && nova === APP_VERSAO) return toast(`Você já está na versão mais nova (${APP_VERSAO}).`, 3500);
    if ('serviceWorker' in navigator) { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }
    if (window.caches) { for (const k of await caches.keys()) await caches.delete(k); }
    toast(`Atualizando para a versão ${nova || 'nova'}…`, 2500); setTimeout(() => location.reload(), 800);
  } catch (e) { toast('Não consegui buscar a atualização: ' + e.message, 4500); }
}
async function salvarTokenFin() {
  const v = $('#c-tokfin').value.replace(/\s+/g, '');
  if (v && !/^(github_pat_|ghp_)\w+$/.test(v)) return toast('O token parece incompleto: copie o código inteiro, começando por github_pat_.', 4500);
  CFG.tokenFin = v; await DB.put('cfg', CFG);
  if (!v) { toast('Token do financeiro removido: o financeiro passa a usar o token de acesso principal.'); return render(); }
  try { const r = await finLerNuvem(); toast(r.env ? 'Token OK: o cofre do financeiro já existe na nuvem.' : 'Token OK: o cofre será enviado à nuvem ao abrir o financeiro.', 4000); finSincronizar(false); }
  catch (e) { toast('Token salvo, mas: ' + e.message, 5000); }
  render();
}

/* =====================================================================
   MÓDULO FINANCEIRO — cofre criptografado (AES-256-GCM, chave derivada da senha do financeiro)
   Nada do financeiro é gravado aberto: nem no aparelho, nem no GitHub. A senha nunca é guardada.
   ===================================================================== */
ICO.cadeado = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10.5" width="16" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/></svg>';
const FIN_REPO = 'brio-financeiro-dados', FIN_PATH = 'cofre/financeiro.json', FIN_ITER = 310000, FIN_BLOQ_MS = 5 * 60 * 1000;
const LINHAS = { mat: 'Material', mo: 'Mão de obra', ferr: 'Ferramentas', epi: 'Uniformes e EPI', adm: 'Administrativo', rb: 'Reembolso', imp: 'Impostos' };
const OB_ST = { pla: 'Em negociação', and: 'Em andamento', con: 'Concluída', can: 'Cancelada' };
// centro de custo de estrutura (custos fixos da Brio): linhas próprias, orçamento mensal
const LINHAS_FIXO = { esc: 'Escritório', vei: 'Veículos', pes: 'Pessoal CLT e encargos', pl: 'Pró-labore', serv: 'Contabilidade e serviços', sist: 'Sistemas e telefonia', tax: 'Impostos e taxas', out: 'Outros' };
const EST_ID = 'estrutura';
const ehFixo = o => !!o && o.tipo === 'fixo';
const linhasDe = o => ehFixo(o) ? LINHAS_FIXO : LINHAS;
const nomeLinha = k => LINHAS[k] || LINHAS_FIXO[k] || k;
const PES_T = { emp: 'Empreiteiro', forn: 'Fornecedor' };
let FIN = null, _finKey = null, _finSalt = null, _finUlt = 0, _finSalvarT = null, _finErros = 0, _finEspera = 0;
let _finSync = { rodando: false, erro: '', ult: 0 };
const finAberto = () => !!(FIN && _finKey);
const finNovo = () => ({ schema: 1, obras: [], lanc: [], pessoas: [], contratos: [], receb: [], boletos: [], metas: { margem: 25, resultado: 0, ano: new Date().getFullYear() }, metasUpd: 0, criado: agora() });
const pctBR = (v, d = 1) => v == null || !isFinite(v) ? '—' : `${v.toFixed(d).replace('.', ',')}%`;
const ppBR = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')} p.p.`;
const brl0 = brl; // a pedido do usuário: sempre valores completos, com centavos (antes arredondava para reais)
const brlK = v => { const a = Math.abs(+v || 0); return a >= 1e6 ? `R$ ${(v / 1e6).toFixed(2).replace('.', ',')} mi` : a >= 1e4 ? `R$ ${(v / 1e3).toFixed(1).replace('.', ',')} mil` : brl0(v); };
const valBR = v => v ? (+v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';

/* ---------- criptografia ---------- */
async function finDerivar(senha, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: FIN_ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function finCifrar(obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, _finKey, new TextEncoder().encode(JSON.stringify(obj))));
  return { v: 1, alg: `AES-256-GCM · PBKDF2-SHA256 ${FIN_ITER}`, salt: b64deBytes(_finSalt), iv: b64deBytes(iv), ct: b64deBytes(ct), ts: agora() };
}
async function finDecifrar(env, key) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytesDeB64(env.iv) }, key, bytesDeB64(env.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

/* ---------- GitHub do financeiro (token próprio, repositório próprio) ---------- */
const finTok = () => CFG.tokenFin || CFG.token; // sem token próprio, o financeiro usa o token principal (decisão do usuário, 13/12/2026)
const finTemNuvem = () => !!(finTok() && ehAdmin());
async function finGh(metodo, corpo) {
  return fetch(`https://api.github.com/repos/${GH_OWNER}/${FIN_REPO}/contents/${encPath(FIN_PATH)}${metodo === 'GET' ? `?ref=main&t=${agora()}` : ''}`, {
    method: metodo, cache: 'no-store',
    headers: { Authorization: `Bearer ${finTok()}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    body: corpo ? JSON.stringify({ branch: 'main', ...corpo }) : undefined,
  });
}
async function finLerNuvem() {
  const r = await finGh('GET'); if (r.status === 404) return { sha: null, env: null };
  if (r.status === 401 || r.status === 403) throw new Error('o token do financeiro não tem acesso ao repositório do financeiro');
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  const j = await r.json(); return { sha: j.sha, env: JSON.parse(new TextDecoder().decode(bytesDeB64(j.content))) };
}
function finMesclar(a, b) {
  if (!b) return a; if (!a) return b;
  const m = { ...a, obras: aditMesclar(mesclarLista(a.obras, b.obras), a.obras, b.obras), lanc: mesclarLista(a.lanc, b.lanc), pessoas: mesclarLista(a.pessoas, b.pessoas), contratos: mesclarLista(a.contratos, b.contratos), receb: mesclarLista(a.receb, b.receb), boletos: mesclarLista(a.boletos, b.boletos), avisos: { ...(b.avisos || {}), ...(a.avisos || {}) }, importados: [...new Set([...(a.importados || []), ...(b.importados || [])])] };
  if ((b.metasUpd || 0) > (a.metasUpd || 0)) { m.metas = b.metas; m.metasUpd = b.metasUpd; }
  m.propCh = a.propCh && b.propCh ? ((a.propCh.criado || 0) <= (b.propCh.criado || 0) ? a.propCh : b.propCh) : a.propCh || b.propCh; // a mais antiga vale
  m.propAj = propMescMapa(a.propAj, b.propAj); m.propDec = propMescMapa(a.propDec, b.propDec);
  return m;
}
const finCanon = f => JSON.stringify([ordId(f.obras), ordId(f.lanc), ordId(f.pessoas), ordId(f.contratos), ordId(f.receb || []), ordId(f.boletos || []), JSON.stringify(f.avisos || {}), f.metas, f.metasUpd || 0, [...(f.importados || [])].sort(), propCanon(f)]);
async function finSincronizar(manual) {
  if (!finAberto() || !finTemNuvem() || !navigator.onLine || _finSync.rodando) return;
  _finSync.rodando = true; _finSync.erro = ''; finSelo();
  try {
    for (let tent = 0; tent < 3; tent++) {
      const { sha, env } = await finLerNuvem();
      let remoto = null;
      if (env) {
        if (env.salt !== b64deBytes(_finSalt)) { // este aparelho estava com um cofre separado: guarda-o e passa a usar o principal
          await DB.put('fin-antigo', await finCifrar(FIN)); await DB.put('fin', env);
          _finSync.rodando = false; finBloquear('Este aparelho estava com um financeiro separado. Abra de novo com a senha do financeiro principal: os lançamentos deste aparelho serão unidos ao principal.');
          return;
        }
        remoto = await finDecifrar(env, _finKey);
      }
      const antes = finCanon(FIN); FIN = finMesclar(FIN, remoto);
      if (finCanon(FIN) !== antes) { await DB.put('fin', await finCifrar(FIN)); if (location.hash.startsWith('#/fin') && !$('#modal-root').innerHTML) render(); }
      if (remoto && finCanon(remoto) === finCanon(FIN)) break;
      try { await (async () => { const r = await finGh('PUT', { message: 'financeiro (criptografado)', content: b64deBytes(new TextEncoder().encode(JSON.stringify(await finCifrar(FIN)))), ...(sha ? { sha } : {}) }); if (r.status === 409 || r.status === 422) { const e = new Error('conflito'); e.conf = true; throw e; } if (!r.ok) throw new Error(`GitHub ${r.status}`); })(); break; }
      catch (e) { if (!e.conf || tent === 2) throw e; }
    }
    _finSync.ult = agora(); if (manual) toast('Financeiro sincronizado (criptografado).');
    try { finUnirRepetidos(); rbImportarForn(); finCentrosFaltando(); ccPublicar(); } catch (e) { log('Centros de custo: ' + e.message); }
  } catch (e) { _finSync.erro = e.message; log('Financeiro: ' + e.message); if (manual) toast('Financeiro: ' + e.message, 4500); }
  _finSync.rodando = false; finSelo();
}
function finSelo() {
  const el = $('#fin-selo'); if (!el) return;
  el.className = 'finselo ' + (!finTemNuvem() ? 'loc' : _finSync.rodando ? 'run' : _finSync.erro ? 'err' : 'ok');
  el.innerHTML = `${ICO.cadeado}<span>${!finTemNuvem() ? 'Criptografado · só neste aparelho' : _finSync.rodando ? 'Sincronizando…' : _finSync.erro ? 'Erro ao sincronizar' : 'Criptografado · sincronizado'}</span>`;
  el.title = _finSync.erro || 'Os dados do financeiro são criptografados com a senha do financeiro antes de sair da tela.';
}

/* ---------- abrir / criar / bloquear ---------- */
function finBloquear(motivo) {
  if (!FIN && !_finKey) return; FIN = null; _finKey = null; _finSalt = null; PROPF = null; _propChaveOk = false;
  if (location.hash.startsWith('#/fin') || location.hash.startsWith('#/rel/fin') || location.hash.startsWith('#/prop')) { fecharModal(); render(); }
  if (motivo) toast(motivo, 3500);
}
function finTocar() { if (finAberto()) _finUlt = agora(); }
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, finTocar, { passive: true }));
setInterval(() => { if (finAberto() && agora() - _finUlt > FIN_BLOQ_MS) finBloquear('Financeiro bloqueado após 5 minutos sem uso.'); }, 15000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && finAberto() && agora() - _finUlt > FIN_BLOQ_MS) finBloquear('Financeiro bloqueado após 5 minutos sem uso.'); else if (document.visibilityState === 'visible' && finAberto()) finSincronizar(false); });
// com o financeiro aberto, puxa o que os outros lançaram a cada minuto (todos veem a mesma coisa)
setInterval(() => { if (finAberto() && document.visibilityState === 'visible') finSincronizar(false); }, 60000);

async function telaCofre(app) {
  let local = await DB.get('fin'), nuvem = null, erroNuvem = '';
  // sempre consulta a nuvem: o cofre principal é o da nuvem, para todos verem exatamente a mesma coisa
  if (finTemNuvem() && navigator.onLine) { try { nuvem = (await finLerNuvem()).env; } catch (e) { erroNuvem = e.message; } }
  telaCofre._separado = !!(local && nuvem && local.salt !== nuvem.salt) ? local : null; // cofre separado neste aparelho
  telaCofre._local = local && nuvem && local.salt === nuvem.salt ? local : null; // cópia deste aparelho (pode ter algo ainda não enviado)
  const existe = !!(local || nuvem), semLigacao = !existe && !finTemNuvem(); telaCofre._env = nuvem || local;
  app.innerHTML = topo({ titulo: 'Financeiro', sub: 'Área protegida', voltar: '/' }) + `
  <div class="wrap"><div class="cofre">
    <div class="cofre-ic">${ICO.cadeado}</div>
    <h2>${existe ? 'Financeiro protegido' : semLigacao ? 'Ligar este aparelho ao financeiro' : 'Criar o cofre do financeiro'}</h2>
    <p class="muted">${existe ? 'Digite a senha do financeiro para abrir. Ela não fica salva em lugar nenhum: os dados só são abertos na sua tela.' : semLigacao ? 'O financeiro da Brio fica na nuvem, criptografado. Para este aparelho ver exatamente o mesmo que o escritório (empreiteiros, medições, centros de custo e lançamentos), cadastre o <b>token do financeiro</b> em Ajustes e volte aqui. Depois é só digitar a senha do financeiro.' : 'Os dados do financeiro serão criptografados com uma senha que só você e o financeiro sabem. Nem o GitHub, nem a Brio, nem o suporte conseguem ler sem ela.'}</p>
    ${existe && !finTemNuvem() ? `<div class="aviso" style="margin:10px 0;border-color:var(--can)"><b>Este aparelho não está ligado ao financeiro principal.</b> O que aparecer aqui pode ser diferente do que o escritório vê. Cadastre o <b>token do financeiro</b> em <a href="#/config">Ajustes</a> e abra de novo.</div>` : ''}
    ${erroNuvem && existe ? `<p class="muted" style="color:var(--can)">Não consegui consultar o financeiro principal: ${esc(erroNuvem)}.</p>` : ''}
    ${semLigacao ? `<div class="acts"><button class="btn gold" onclick="ir('/config')">Abrir Ajustes</button></div>` : existe ? `<label class="f">Senha do financeiro</label><input class="i" id="fs-1" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')finAbrir()">
      <div class="acts"><button class="btn gold" onclick="finAbrir()">${ICO.cadeado} Abrir financeiro</button></div>`
    : `<label class="f">Crie a senha (mínimo 10 caracteres)</label><input class="i" id="fs-1" type="password" autocomplete="new-password">
      <label class="f">Repita a senha</label><input class="i" id="fs-2" type="password" autocomplete="new-password" onkeydown="if(event.key==='Enter')finCriar()">
      <div class="aviso" style="margin-top:12px"><b>Importante:</b> se a senha for esquecida, os dados do financeiro não podem ser recuperados por ninguém. Anote-a em papel e guarde em local seguro.</div>
      <div class="acts"><button class="btn gold" onclick="finCriar()">Criar cofre e abrir</button></div>
      ${erroNuvem ? `<p class="muted" style="color:var(--can)">Não consegui consultar a nuvem: ${esc(erroNuvem)}. Se o financeiro já foi criado em outro aparelho, corrija o token antes de criar um cofre novo.</p>` : ''}`}
    <p class="muted cofre-pe">Criptografia AES-256 · bloqueio automático após 5 minutos sem uso</p>
  </div></div>`;
  setTimeout(() => { const i = $('#fs-1'); if (i && AP === 'pc') i.focus(); }, 50);
}
async function finAbrir() {
  if (agora() < _finEspera) return toast(`Muitas tentativas. Aguarde ${Math.ceil((_finEspera - agora()) / 1000)} s.`);
  const senha = $('#fs-1').value; if (!senha) return toast('Digite a senha do financeiro.');
  const env = telaCofre._env; toast('Abrindo…', 1500);
  try {
    const salt = bytesDeB64(env.salt), key = await finDerivar(senha, salt), dados = await finDecifrar(env, key);
    _finKey = key; _finSalt = salt; FIN = { ...finNovo(), ...dados }; _finErros = 0; _finUlt = agora();
    if (telaCofre._local) { try { FIN = finMesclar(FIN, { ...finNovo(), ...(await finDecifrar(telaCofre._local, key)) }); } catch (e) { } }
    // une ao principal o que havia num cofre separado deste aparelho (se abrir com a mesma senha)
    let uniu = false;
    for (const sep of [telaCofre._separado, await DB.get('fin-antigo')].filter(Boolean)) {
      if (sep.salt === env.salt) continue;
      try { const k2 = await finDerivar(senha, bytesDeB64(sep.salt)); FIN = finMesclar(FIN, { ...finNovo(), ...(await finDecifrar(sep, k2)) }); uniu = true; } catch (e) { /* senha diferente: o cofre separado fica guardado como 'fin-antigo' */ if (sep === telaCofre._separado) await DB.put('fin-antigo', sep); continue; }
    }
    if (uniu) { await DB.put('fin-antigo', null); finSalvar(); toast('Os lançamentos deste aparelho foram unidos ao financeiro principal.', 4500); }
    if (!(await DB.get('fin')) || (await DB.get('fin')).salt !== env.salt) await DB.put('fin', await finCifrar(FIN));
    try { finUnirRepetidos(); rbImportarForn(); ccPublicar(); } catch (e) { log('Centros de custo: ' + e.message); }
    render(); finSincronizar(false);
  } catch (e) {
    _finErros++; if (_finErros >= 5) { _finEspera = agora() + 30000; _finErros = 0; }
    $('#fs-1').value = ''; toast('Senha incorreta.', 2500);
  }
}
async function finCriar() {
  const a = $('#fs-1').value, b = $('#fs-2').value;
  if (a.length < 10) return toast('Use pelo menos 10 caracteres (dica: uma frase curta).', 3500);
  if (a !== b) return toast('As duas senhas não são iguais.');
  // o financeiro da Brio já existe: nunca criar um cofre separado num aparelho sem ligação com o principal
  if (!finTemNuvem() || !navigator.onLine) return toast('Antes, cadastre o token do financeiro em Ajustes (com internet). Assim este aparelho abre o mesmo financeiro do escritório, em vez de criar um separado.', 6000);
  try { if ((await finLerNuvem()).env) { toast('O financeiro já existe na nuvem. Recarregando para abrir com a senha do financeiro…', 4000); return render(); } } catch (e) { return toast('Não consegui consultar o financeiro principal: ' + e.message, 5000); }
  if (!confirm('Confirma a criação do cofre? Guarde a senha: sem ela os dados não podem ser recuperados.')) return;
  _finSalt = crypto.getRandomValues(new Uint8Array(16)); _finKey = await finDerivar(a, _finSalt); FIN = finNovo(); _finUlt = agora();
  await DB.put('fin', await finCifrar(FIN)); toast('Cofre do financeiro criado.'); render(); finSincronizar(false);
}
function finSalvar() {
  if (!finAberto()) return; FIN.alterado = agora(); clearTimeout(_finSalvarT);
  _finSalvarT = setTimeout(async () => { if (!finAberto()) return; try { ccPublicar(); } catch (e) { } await DB.put('fin', await finCifrar(FIN)); setTimeout(() => finSincronizar(false), 1500); setTimeout(finAgendarAvisos, 2500); }, 200);
}
async function finTrocarSenha() {
  const atual = prompt('Senha atual do financeiro:'); if (atual === null) return;
  try { await finDecifrar(await finCifrar({ t: 1 }), await finDerivar(atual, _finSalt)); } catch (e) { return toast('Senha atual incorreta.'); }
  const n1 = prompt('Nova senha (mínimo 10 caracteres):'); if (!n1) return; if (n1.length < 10) return toast('Use pelo menos 10 caracteres.');
  const n2 = prompt('Repita a nova senha:'); if (n1 !== n2) return toast('As senhas não são iguais.');
  _finSalt = crypto.getRandomValues(new Uint8Array(16)); _finKey = await finDerivar(n1, _finSalt);
  await DB.put('fin', await finCifrar(FIN));
  if (finTemNuvem()) { try { const { sha } = await finLerNuvem(); const r = await finGh('PUT', { message: 'financeiro: troca de senha', content: b64deBytes(new TextEncoder().encode(JSON.stringify(await finCifrar(FIN)))), ...(sha ? { sha } : {}) }); if (!r.ok) throw new Error('GitHub ' + r.status); } catch (e) { return toast('Senha trocada neste aparelho, mas falhou na nuvem: ' + e.message, 5000); } }
  toast('Senha trocada. Avise o financeiro da senha nova.', 4000);
}

/* ---------- dados e cálculos ---------- */
const finObras = () => (FIN.obras || []).filter(o => !o.del).sort((a, b) => String(a.cod).localeCompare(String(b.cod)));
const obrasProj = () => finObras().filter(o => !ehFixo(o));
const finEst = () => { const o = (FIN.obras || []).find(x => x.id === EST_ID); return o && !o.del ? o : null; };
const finPessoas = tipo => (FIN.pessoas || []).filter(p => !p.del && (!tipo || p.tipo === tipo)).sort((a, b) => a.nome.localeCompare(b.nome));
const finPessoa = id => (FIN.pessoas || []).find(p => p.id === id);
const finContratos = () => (FIN.contratos || []).filter(c => !c.del);
const pagosContrato = c => finLancs().filter(l => l.pid === c.pid && l.oid === c.oid).sort((a, b) => a.data.localeCompare(b.data));
const finObra = id => (FIN.obras || []).find(o => o.id === id);
const finLancs = () => (FIN.lanc || []).filter(l => !l.del);
/* v3.33: obra do acompanhamento com pedido da equipe e SEM centro de custo no financeiro (os gastos dela caíam em custos fixos da Brio):
   cria o centro sozinho, já ligado à obra, sem valor (o financeiro completa). Id fixo por obra: dois aparelhos não criam repetido.
   Só roda depois de sincronizar com a nuvem, e nunca recria um centro que alguém excluiu. */
function finCentrosFaltando() {
  if (!finAberto() || !ehAdmin()) return 0; let n = 0; FIN.obras = FIN.obras || [];
  new Set([...rbs(), ...(S.cpag || []).filter(r => !r.del)].filter(r => r.uid && !(r.ccId && finObra(r.ccId))).map(r => r.uid)).forEach(uid => {
    const u = unidade(uid); if (!u || FIN.obras.some(o => o.uid === uid || o.id === 'cc-' + uid)) return;
    FIN.obras.push({ id: 'cc-' + uid, cod: proxCodigo(), nome: u.nome, cliente: '', proposta: String(u.proposta || '').toUpperCase(), status: 'and', uid, ini: '', fim: '', valor: 0, orc: {}, meta: '', imp: impPadrao(), codNota: proxCodNota(), obs: 'Criado pelo app: a obra tinha pedidos da equipe e não tinha centro de custo. Informar o valor da obra.', criado: agora(), upd: agora() }); n++;
  });
  if (n) { finSalvar(); toast(`${n} centro(s) de custo criado(s) para obra que ainda não tinha. Informe o valor da obra.`, 5000); if (location.hash.startsWith('#/fin') && !$('#modal-root').innerHTML) render(); }
  return n;
}
function finRbAuto() { // v3.27.1: TUDO que foi aprovado/pago em Solicitações (reembolsos, adiantamentos) e em Contas a pagar entra sozinho nos lançamentos
  const map = {}; finObras().forEach(o => { if (o.uid) map[o.uid] = o.id; });
  const oidDe = r => r.ccId && finObra(r.ccId) && !finObra(r.ccId).del ? r.ccId : map[r.uid] || ''; // v3.17: o centro de custo escolhido no pedido vale primeiro
  const est = finEst() ? EST_ID : '', quem = r => r.pessoaNome || nomePessoa(r.pessoaId), ok = r => r.status === 'pago'; // v3.27.2: só o que já foi PAGO (pedido do usuário)
  /* v3.33.1 (decisão do usuário, 22/12/2026): custo fixo da Brio é só do Danilo e do financeiro. Pedido da EQUIPE nunca cai em custos fixos:
     se a obra não tiver centro de custo, o lançamento aparece como "definir a obra". */
  const podeFixo = r => !!r.adm || r.pessoaId === 'danilo' || r.pessoaId === 'adm-financeiro';
  const rb = rbs().filter(ok).map(r => {
    let oid = oidDe(r), linha = pedLinha(r); // v3.33: a linha escolhida no pedido
    if (!oid) { const pe = (S.equipe || []).find(e => e.id === r.pessoaId), us = (pe && pe.unidades) || []; if (us.length === 1) oid = map[us[0]] || ''; } // v3.27.5: pedido sem obra de quem acompanha UMA obra = custo dessa obra
    if (r.cat === 'adsal' && !oid && est && podeFixo(r)) { oid = est; linha = 'pes'; } // adiantamento conta como custo da OBRA (decisão do usuário, 15/12/2026); salário sem obra vai para Pessoal
    else if (!oid && est && podeFixo(r)) { oid = est; linha = 'out'; } // pedido sem obra: custos fixos · Outros
    return { id: 'rb-' + r.id, auto: 'rb', data: r.pagoEm || r.data, oid, linha, desc: `${r.num} · ${CATS[r.cat] || ''}${r.desc ? ' · ' + r.desc : ''}${r.fornNome ? ' · ' + r.fornNome : ''} · ${quem(r)}`, forn: r.fornNome || quem(r), valor: +r.valor || 0, pago: r.status === 'pago' };
  });
  const cp = (S.cpag || []).filter(r => !r.del && ok(r)).map(r => {
    let oid = oidDe(r), linha = pedLinha(r, true);
    if (!oid && est && podeFixo(r)) { oid = est; linha = 'out'; }
    return { id: 'cp-' + r.id, auto: 'cp', data: r.pagoEm || r.data || r.venc || isoDia(), oid, linha, desc: `${r.num} · ${(typeof CP_FORMAS !== 'undefined' && CP_FORMAS[r.forma]) || r.forma || ''}${r.desc ? ' · ' + r.desc : ''} · ${quem(r)}`, forn: r.forn || quem(r), doc: r.nf || '', valor: +r.valor || 0, pago: r.status === 'pago' };
  });
  // v3.27.2: se o financeiro já lançou o mesmo pagamento à mão (mesmo centro de custo e valor, até 15 dias de diferença), vale o lançamento manual e o automático some, para não somar duas vezes
  const usados = new Set(), dias = (a, b) => Math.abs(new Date(a + 'T12:00') - new Date(b + 'T12:00')) / 864e5;
  return [...rb, ...cp].filter(a => { const m = finLancs().find(l => !usados.has(l.id) && l.oid === a.oid && Math.abs((+l.valor || 0) - a.valor) < 0.01 && l.data && dias(l.data, a.data) <= 15); if (m) { usados.add(m.id); return false; } return true; });
}
const finTodos = () => [...finLancs(), ...finRbAuto()];
const metaGlobal = () => +((FIN.metas || {}).margem ?? 25);
/* ---------- ADITIVOS DA OBRA (v3.34, pedido do usuário em 22/12/2026) ----------
   o.aditivos = [{ id, num, tipo: 'mais'|'menos', valor, data, prop, desc, por, criado, upd, del }], só dentro do cofre (Danilo e financeiro).
   Valor da obra em TODAS as contas = valor original (o.valor) + aditivos: teto, impostos, meta, margem, falta faturar e relatórios. */
const obraAdits = o => ((o && o.aditivos) || []).filter(a => !a.del).sort((a, b) => (a.num || 0) - (b.num || 0));
const aditV = a => (a.tipo === 'menos' ? -1 : 1) * (+a.valor || 0);
const obraAditTot = o => Math.round(obraAdits(o).reduce((t, a) => t + aditV(a), 0) * 100) / 100;
const obraValor = o => Math.round(((+o.valor || 0) + obraAditTot(o)) * 100) / 100;
/* dois aparelhos podem lançar aditivo na mesma obra: junta os dois (a mesclagem da obra sozinha ficaria só com o mais recente) */
function aditMesclar(obras, a, b) {
  const pa = new Map((a || []).map(o => [o.id, o])), pb = new Map((b || []).map(o => [o.id, o]));
  return obras.map(o => { const x = (pa.get(o.id) || {}).aditivos, y = (pb.get(o.id) || {}).aditivos; if (!x && !y) return o;
    const j = mesclarLista(x || [], y || []).sort((m, n) => String(m.id).localeCompare(String(n.id))); return JSON.stringify(j) === JSON.stringify(o.aditivos) ? o : { ...o, aditivos: j }; });
}
const vSin = v => (v < 0 ? '− ' : '+ ') + brl(Math.abs(v));
function secAditivos(o) {
  const as = obraAdits(o), t = obraAditTot(o);
  return `<section class="fcard"><header><h3>Aditivos da obra${as.length ? ` (${as.length})` : ''}</h3><button class="btn gold sm" onclick="modalAditivo('${o.id}')">${ICO.plus} Lançar aditivo</button></header>
    ${as.length ? `<div class="ctrv" style="margin-bottom:10px"><span>Valor original <b>${brl(o.valor)}</b></span><span>Aditivos <b>${vSin(t)}</b></span><span>Valor atualizado <b>${brl(obraValor(o))}</b></span></div>
    <div class="tbw"><table class="ft"><thead><tr><th>Nº</th><th class="r">Valor</th><th>Data</th><th>Descrição</th><th>Proposta</th></tr></thead><tbody>${as.map(a => `<tr onclick="modalAditivo('${o.id}','${a.id}')"><td class="nw"><b>${String(a.num).padStart(2, '0')}</b></td><td class="r nw"><b>${vSin(aditV(a))}</b></td><td class="nw">${fmtD(a.data)}</td><td>${esc(a.desc || '')}</td><td class="nw">${esc(a.prop || '—')}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted" style="margin:0">Nenhum aditivo. Quando o cliente aprovar um, lance aqui: ele soma ao valor da obra.</p>'}</section>`;
}
let _adTipo = 'mais';
function modalAditivo(oid, aid) {
  const o = finObra(oid); if (!o || ehFixo(o)) return; const a = aid ? obraAdits(o).find(x => x.id === aid) : null; _adTipo = a ? a.tipo : 'mais';
  const num = a ? a.num : Math.max(0, ...(o.aditivos || []).filter(x => !x.del).map(x => x.num || 0)) + 1;
  modal(`<div class="modal fm"><h3>Aditivo ${String(num).padStart(2, '0')} <span class="cod">${esc(o.cod)}</span></h3><p class="muted" style="margin:0 0 6px">${esc(o.nome)}</p>
    <label class="f">Tipo</label><div class="chips adt">${[['mais', 'Acréscimo'], ['menos', 'Redução']].map(([k, l]) => `<button type="button" class="chip ${_adTipo === k ? 'on' : ''}" data-k="${k}" onclick="_adTipo='${k}';$$('.adt .chip').forEach(b=>b.classList.toggle('on',b.dataset.k==='${k}'));adCalc('${oid}','${aid || ''}')">${l}</button>`).join('')}</div>
    <div class="row2"><div><label class="f">Valor *</label><div class="money"><span>R$</span><input class="i" id="ad-val" inputmode="decimal" value="${a ? valBR(a.valor) : ''}" placeholder="0,00" oninput="adCalc('${oid}','${aid || ''}')"></div></div>
      <div><label class="f">Data da aprovação *</label><input class="i" type="date" id="ad-data" value="${a ? a.data : isoDia()}"></div></div>
    <label class="f">Descrição *</label><input class="i" id="ad-desc" maxlength="160" value="${esc(a ? a.desc : '')}" placeholder="Ex.: pintura da quadra poliesportiva">
    <label class="f">Nº da proposta do aditivo</label><input class="i" id="ad-prop" maxlength="40" autocapitalize="characters" value="${esc(a ? a.prop || '' : '')}" placeholder="Ex.: BEO-2026-0000-A01 (opcional)">
    <div class="orct" id="ad-calc"></div>
    <p class="muted fnota">Se este aditivo já foi somado à mão no valor da obra, corrija o valor original em Editar para não contar duas vezes.</p>
    <div class="acts">${a ? `<button class="btn red" onclick="excluirAditivo('${oid}','${aid}')">Excluir</button>` : ''}<span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="salvarAditivo('${oid}','${aid || ''}')">Salvar aditivo</button></div></div>`);
  adCalc(oid, aid || '');
}
function adCalc(oid, aid) {
  const el = $('#ad-calc'), o = finObra(oid); if (!el || !o) return; const at = aid ? obraAdits(o).find(x => x.id === aid) : null, antes = obraValor(o) - (at ? aditV(at) : 0), v = aditV({ tipo: _adTipo, valor: numBR($('#ad-val').value) });
  el.innerHTML = `<span>Valor da obra hoje${at ? ', sem este aditivo' : ''} <b>${brl(antes)}</b></span><span>Este aditivo <b>${vSin(v)}</b></span><span>Valor atualizado <b class="${antes + v < 0 ? 'neg' : ''}">${brl(antes + v)}</b></span>`;
}
function salvarAditivo(oid, aid) {
  const o = finObra(oid), valor = numBR($('#ad-val').value), data = $('#ad-data').value, desc = $('#ad-desc').value.trim(); if (!o) return;
  if (!(valor > 0)) return toast('Informe o valor do aditivo.'); if (!data) return toast('Informe a data da aprovação.'); if (!desc) return toast('Descreva o aditivo.');
  let a = aid ? (o.aditivos || []).find(x => x.id === aid) : null; const resto = obraValor(o) - (a ? aditV(a) : 0);
  if (resto + aditV({ tipo: _adTipo, valor }) < 0) return toast('A redução é maior que o valor da obra.', 4000);
  o.aditivos = o.aditivos || [];
  if (!a) { a = { id: novoId(), num: Math.max(0, ...o.aditivos.filter(x => !x.del).map(x => x.num || 0)) + 1, criado: agora(), por: agNome(agEuId()) || CFG.nome || '' }; o.aditivos.push(a); }
  Object.assign(a, { tipo: _adTipo, valor, data, desc, prop: $('#ad-prop').value.trim().toUpperCase(), upd: agora() }); o.upd = agora();
  finSalvar(); fecharModal(); render(); toast(`Aditivo ${String(a.num).padStart(2, '0')} salvo. Valor da obra: ${brl(obraValor(o))}.`, 4500);
}
function excluirAditivo(oid, aid) {
  const o = finObra(oid), a = o && (o.aditivos || []).find(x => x.id === aid); if (!a || !confirm(`Excluir o aditivo ${String(a.num).padStart(2, '0')} de ${brl(a.valor)}? O valor da obra volta a ser calculado sem ele.`)) return;
  a.del = true; a.upd = agora(); o.upd = agora(); finSalvar(); fecharModal(); render(); toast('Aditivo excluído.');
}
function obraNum(o, todos = finTodos()) {
  const lo = todos.filter(l => l.oid === o.id), orcL = o.orc || {}, real = {};
  Object.keys(LINHAS).forEach(k => { real[k] = soma(lo.filter(l => l.linha === k)); });
  const R = soma(lo), V = obraValor(o), meta = o.meta === '' || o.meta == null ? metaGlobal() : +o.meta, imp = +o.imp || 0;
  // modelo atual: sem orçamento por linha. Teto de custos = venda − resultado líquido da meta
  // (inclui os impostos previstos, que ficam como "orçado" só na linha Impostos)
  const somaL = Object.keys(LINHAS).reduce((a, k) => a + (+orcL[k] || 0), 0), porMeta = !somaL, impPrev = V * imp / 100;
  const O = porMeta ? (V ? Math.max(0, V * (1 - meta / 100)) : 0) : somaL, orc = porMeta ? (impPrev ? { imp: impPrev } : {}) : orcL;
  const u = o.uid ? unidade(o.uid) : null, av = o.status === 'con' ? 100 : u ? resumo(u.projetos).pct : null;
  const custoFinal = o.status === 'con' ? R : Math.max(R, O);
  const resProj = V - custoFinal, margProj = V ? resProj / V * 100 : null, margPrev = V ? (V - O) / V * 100 : null;
  return { lo, orc, real, O, R, V, av, custoFinal, resProj, margProj, margPrev, meta, imp, impPrev, porMeta, tetoDir: Math.max(0, O - impPrev), consumo: O ? R / O * 100 : null, aPagar: soma(lo.filter(l => !l.pago)) };
}
function carteira(todos = finTodos()) {
  const obs = obrasProj().filter(o => o.status !== 'can'), ns = obs.map(o => ({ o, n: obraNum(o, todos) }));
  const t = k => ns.reduce((a, x) => a + (x.n[k] || 0), 0);
  const V = t('V'), O = t('O'), R = t('R'), CF = t('custoFinal'), res = V - CF;
  const realLinha = {}, orcLinha = {}; Object.keys(LINHAS).forEach(k => { realLinha[k] = ns.reduce((a, x) => a + x.n.real[k], 0); orcLinha[k] = ns.reduce((a, x) => a + (+x.n.orc[k] || 0), 0); });
  const conc = ns.filter(x => x.o.status === 'con'), resRealizado = conc.reduce((a, x) => a + x.n.V - x.n.R, 0);
  const est = finEst(), ano = String(new Date().getFullYear()), mesesDec = new Date().getMonth() + 1;
  const fixoAno = est ? soma(todos.filter(l => l.oid === EST_ID && String(l.data).startsWith(ano))) : 0;
  const orcMensal = est ? Object.values(est.orc || {}).reduce((a, v) => a + (+v || 0), 0) : 0;
  const m0 = mesDe(isoDia()), lsA = est ? todos.filter(l => l.oid === EST_ID && String(l.data).startsWith(ano)) : [], noMes = soma(lsA.filter(l => mesDe(l.data) === m0)), resto = 12 - mesesDec;
  const mesesCom = new Set(lsA.map(l => mesDe(l.data))).size, base = orcMensal || (mesesCom ? fixoAno / mesesCom : 0);
  const fixoProj = fixoAno - noMes + Math.max(noMes, base) + base * resto; // realizado até o mês passado + mês atual (orçado ou real, o maior) + meses que faltam
  return { ns, V, O, R, CF, res, marg: V ? res / V * 100 : null, realLinha, orcLinha, resRealizado, conc, fixoAno, fixoProj, orcMensal, liq: res - fixoProj };
}
function situObra(n) { // status com ícone + texto (cor nunca sozinha)
  if (!n.V) return { k: 'in', t: 'Sem valor', i: '•' };
  if (n.porMeta && n.O && n.R > n.O + 0.005) return { k: 'cr', t: 'Estouro', i: '▲' };
  if (Object.keys(LINHAS).some(k => (+n.orc[k] || 0) > 0 && n.real[k] > +n.orc[k] + 0.005)) return { k: 'cr', t: 'Estouro', i: '▲' };
  if (n.margProj != null && n.margProj < n.meta - 0.05) return { k: 'at', t: 'Abaixo da meta', i: '!' };
  if (n.av != null && n.consumo != null && n.consumo - n.av > 15) return { k: 'at', t: 'Gasto adiantado', i: '!' };
  return { k: 'ok', t: 'Na meta', i: '✓' };
}
const situTag = s => `<span class="fst fst-${s.k}"><i>${s.i}</i>${s.t}</span>`;

/* ---------- inteligência: leituras automáticas ---------- */
function finLeituras(c, todos) {
  const L = [], add = (k, txt, link) => L.push({ k, txt, link }), meta = metaGlobal(), hoje = isoDia();
  if (!obrasProj().length) { add('in', 'Comece cadastrando as obras (centros de custo) com o valor de venda, a meta de resultado líquido e a previsão de impostos.', '/fin/obras'); return L; }
  if (c.V && c.marg != null) {
    if (c.marg >= meta) add('ok', `Margem projetada da carteira em <b>${pctBR(c.marg)}</b>, ${ppBR(c.marg - meta)} acima da meta de ${pctBR(meta, 0)}.`);
    else { const gap = c.V * meta / 100 - c.res; add(c.marg < meta - 5 ? 'cr' : 'at', `Margem projetada de <b>${pctBR(c.marg)}</b>, ${Math.abs(c.marg - meta).toFixed(1).replace('.', ',')} p.p. abaixo da meta de ${pctBR(meta, 0)}. Para bater a meta, os custos ainda a realizar precisam cair <b>${brl0(gap)}</b>.`); }
  }
  const mr = +((FIN.metas || {}).resultado || 0);
  if (mr > 0) { const p = c.liq / mr * 100; add(p >= 100 ? 'ok' : p >= 85 ? 'at' : 'cr', `Meta de resultado ${(FIN.metas || {}).ano || ''}: <b>${brl0(mr)}</b>. Projetado líquido (obras − estrutura): <b>${brl0(c.liq)}</b> (${pctBR(p, 0)} da meta)${c.conc.length ? `; já realizado nas obras concluídas: ${brl0(c.resRealizado)}` : ''}.`); }
  c.ns.forEach(({ o, n }) => {
    if (n.porMeta && n.O && n.R > n.O + 0.005) add('cr', `<b>${esc(o.cod)} · ${esc(o.nome)}</b>: custos em ${brl0(n.R)}, acima do teto de ${brl0(n.O)} para a meta de ${pctBR(n.meta, 0)} de resultado líquido (<b>+${brl0(n.R - n.O)}</b>).`, `/fin/obra/${o.id}`);
    else if (n.porMeta && n.O && n.R > n.O * 0.85 && o.status === 'and') add('at', `<b>${esc(o.cod)} · ${esc(o.nome)}</b>: ${pctBR(n.consumo, 0)} do teto de custos já usado. Restam ${brl0(n.O - n.R)} para fechar na meta.`, `/fin/obra/${o.id}`);
    Object.keys(LINHAS).forEach(k => { const orc = +n.orc[k] || 0; if (orc > 0 && n.real[k] > orc + 0.005) add('cr', `<b>${esc(o.cod)} · ${esc(o.nome)}</b>: ${LINHAS[k]} em ${pctBR(n.real[k] / orc * 100, 0)} do ${n.porMeta ? 'previsto' : 'orçado'} (<b>+${brl0(n.real[k] - orc)}</b>).`, `/fin/obra/${o.id}`); else if (!orc && !n.porMeta && n.real[k] > 0) add('at', `<b>${esc(o.cod)} · ${esc(o.nome)}</b>: ${brl0(n.real[k])} lançados em ${LINHAS[k]}, linha sem orçamento.`, `/fin/obra/${o.id}`); });
    if (o.status === 'and' && n.av != null && n.consumo != null && n.consumo - n.av > 15) add('at', `<b>${esc(o.cod)} · ${esc(o.nome)}</b>: ${pctBR(n.consumo, 0)} do orçamento consumido com ${pctBR(n.av, 0)} de avanço físico. Gasto andando à frente da obra.`, `/fin/obra/${o.id}`);
    else if (n.V && n.margProj != null && n.margProj < n.meta - 0.05 && !(n.porMeta && n.R > n.O)) add('at', `<b>${esc(o.cod)} · ${esc(o.nome)}</b>: margem projetada ${pctBR(n.margProj)}, abaixo da meta de ${pctBR(n.meta, 0)}.`, `/fin/obra/${o.id}`);
    if (!n.V || !n.O) add('in', `<b>${esc(o.cod)} · ${esc(o.nome)}</b>: falta cadastrar ${!n.V ? 'o valor da obra' : ''}${!n.V && !n.O ? ' e ' : ''}${!n.O ? (n.porMeta ? 'a meta de resultado' : 'o orçamento de custos') : ''}. Sem isso não dá para medir desvio.`, `/fin/obra/${o.id}`);
  });
  if (c.R > 0) { const [k, v] = Object.entries(c.realLinha).sort((a, b) => b[1] - a[1])[0]; add('in', `${LINHAS[k]} é a maior linha de custo: <b>${pctBR(v / c.R * 100, 0)}</b> do total lançado (${brl0(v)}).`); }
  const m0 = mesDe(hoje), d = new Date(hoje + 'T12:00'); d.setMonth(d.getMonth() - 1); const m1 = mesDe(isoDia(d));
  const s0 = soma(todos.filter(l => mesDe(l.data) === m0)), s1 = soma(todos.filter(l => mesDe(l.data) === m1));
  if (s1 > 0) add(s0 > s1 * 1.3 ? 'at' : 'in', `Custos lançados em ${nomeMes(m0).split(' ')[0]}: <b>${brl0(s0)}</b> (${s0 >= s1 ? '+' : '−'}${pctBR(Math.abs(s0 / s1 - 1) * 100, 0)} contra ${nomeMes(m1).split(' ')[0]}).`, '/fin/lanc');
  if (finEst()) { const m0 = mesDe(isoDia()), fm = soma(todos.filter(l => l.oid === EST_ID && mesDe(l.data) === m0)); if (c.orcMensal && fm > c.orcMensal) add('at', `Custos fixos de ${nomeMes(m0).split(' ')[0]}: <b>${brl0(fm)}</b>, acima do orçamento mensal de ${brl0(c.orcMensal)} (+${brl0(fm - c.orcMensal)}).`, '/fin/est'); if (c.res > 0 && c.fixoProj > 0) add('in', `A estrutura fixa projetada no ano (<b>${brl0(c.fixoProj)}</b>) consome ${pctBR(c.fixoProj / c.res * 100, 0)} do resultado projetado das obras.`, '/fin/est'); }
  const sEmp = finContratos().reduce((a, k) => a + Math.max(0, (+k.valor || 0) - soma(pagosContrato(k))), 0); if (sEmp > 0) add('in', `Saldo a pagar aos empreiteiros pelos contratos: <b>${brl0(sEmp)}</b>.`, '/fin/cad');
  { const P = resumoPrazos();
    if (P.venc.length) add('cr', `<b>${P.venc.length} conta(s) a pagar vencida(s)</b>: ${brl0(soma(P.venc))}.`, '/fin/contas');
    if (P.prox.length) add('at', `${P.prox.length} conta(s) vencem nos próximos 3 dias: <b>${brl0(soma(P.prox))}</b>.`, '/fin/contas');
    if (P.recAtr.length) add('at', `${P.recAtr.length} nota(s) emitida(s) com previsão de recebimento vencida: <b>${brl0(soma(P.recAtr))}</b>. Cobrar o cliente?`, '/fin/contas');
    if (P.recProx.length) add('in', `Previsto receber nos próximos 7 dias: <b>${brl0(soma(P.recProx))}</b> (${P.recProx.length} nota(s)).`, '/fin/contas'); }
  const ap = soma(finLancs().filter(l => !l.pago)); if (ap > 0) add('in', `<b>${brl0(ap)}</b> em lançamentos a pagar.`, '/fin/lanc');
  const rp = rbs().filter(r => r.status === 'pend'); if (rp.length) add('at', `${rp.length} pedido(s) de reembolso da equipe aguardando aprovação (${brl0(soma(rp))}).`, '/reemb');
  const ord = { cr: 0, at: 1, ok: 2, in: 3 }; return L.sort((a, b) => ord[a.k] - ord[b.k]);
}

/* ---------- gráficos (marcas finas, uma cor; estouro em vermelho com ícone e texto) ---------- */
function graficoLinhas(orc, real, L = LINHAS) {
  const ks = Object.keys(L), max = Math.max(1, ...ks.map(k => Math.max(+orc[k] || 0, real[k] || 0)));
  return `<div class="bul">${ks.map(k => {
    const o = +orc[k] || 0, r = real[k] || 0, est = o > 0 && r > o, p = o ? r / o * 100 : null;
    return `<div class="bulr" title="${L[k]} · realizado ${brl(r)} · orçado ${brl(o)}${p != null ? ` · ${pctBR(p, 0)}` : ''}"><span class="bl">${L[k]}</span>
      <div class="bt"><span class="bo" style="width:${o / max * 100}%"></span><span class="br ${est ? 'est' : ''}" style="width:${r / max * 100}%"></span>${o ? `<i style="left:${o / max * 100}%"></i>` : ''}</div>
      <span class="bv"><b>${brl(r)}</b><small>${o ? `de ${brl(o)} · ${est ? '▲ ' : ''}${pctBR(p, 0)}` : 'sem orçamento'}</small></span></div>`;
  }).join('')}<div class="bleg"><span><i class="lr"></i>Realizado</span><span><i class="lo"></i>Orçado</span><span><i class="lk"></i>Limite do orçamento</span></div></div>`;
}
function graficoMeses(todos) {
  const hoje = new Date(), ms = []; for (let i = 11; i >= 0; i--) { const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 15); ms.push(isoDia(d).slice(0, 7)); }
  const vs = ms.map(m => soma(todos.filter(l => mesDe(l.data) === m))), max = Math.max(1, ...vs), iMax = vs.indexOf(Math.max(...vs));
  if (!vs.some(v => v)) return '<p class="muted">Os custos mês a mês aparecem aqui conforme os lançamentos forem feitos.</p>';
  const ab = m => ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+m.slice(5) - 1];
  return `<div class="cols">${ms.map((m, i) => `<div class="col" title="${nomeMes(m)} · ${brl(vs[i])}"><span class="cv">${(i === iMax || i === 11) && vs[i] ? brlK(vs[i]) : ''}</span><span class="cb" style="height:${vs[i] / max * 100}%"></span><span class="cl">${ab(m)}</span></div>`).join('')}</div>`;
}
const barraConsumo = (n) => `<div class="cons" title="Consumo do orçamento ${pctBR(n.consumo, 0)}${n.av != null ? ` · avanço físico ${pctBR(n.av, 0)}` : ''}"><span class="${n.consumo > 100 ? 'est' : ''}" style="width:${Math.min(100, n.consumo || 0)}%"></span>${n.av != null ? `<i style="left:${Math.min(100, n.av)}%"></i>` : ''}</div>`;

/* ---------- moldura das telas do financeiro ---------- */
function finAbas(at) {
  const a = (k, h, t) => `<a href="#${h}" class="${at === k ? 'on' : ''}">${t}</a>`;
  return `<div class="fintabs">${a('painel', '/fin', 'Painel')}${a('res', '/fin/res', 'Resultado das obras')}${a('dre', '/fin/dre', 'Resultados (DRE)')}${a('lanc', '/fin/lanc', 'Lançamentos')}${a('contas', '/fin/contas', 'Contas e notas')}${a('obras', '/fin/obras', 'Centros de custo')}${a('cad', '/fin/cad', 'Empreiteiros e fornecedores')}${a('reemb', '/reemb', 'Solicitações')}${a('rel', '/rel/fin', 'Relatórios')}</div>`;
}
const finTopo = (titulo, sub, at, extra = '') => topo({ titulo, sub, voltar: at === 'painel' ? '/' : '/fin', acoes: `<span id="fin-selo" class="finselo"></span>${extra}<button class="ico" onclick="finBloquear()" title="Bloquear o financeiro">${ICO.cadeado}</button>` }) + `<div class="wrap fin">${finAvisoSync()}${finAbas(at)}`;
// aviso bem visível quando este aparelho não está vendo o mesmo financeiro do escritório
function finAvisoSync() {
  if (!finTemNuvem()) return `<div class="aviso" style="margin:0 0 12px;border-color:var(--can)"><b>Atenção: este aparelho NÃO está sincronizado com o financeiro principal.</b> Empreiteiros, medições, centros de custo e lançamentos daqui podem estar diferentes do escritório. Cadastre o token do financeiro em <a href="#/config">Ajustes</a>.</div>`;
  if (_finSync.erro) return `<div class="aviso" style="margin:0 0 12px;border-color:var(--can)"><b>O financeiro não sincronizou:</b> ${esc(_finSync.erro)}. O que está na tela pode estar desatualizado. <a href="javascript:finSincronizar(true)">Tentar de novo</a></div>`;
  return '';
}

/* importação de cadastros: o PC publica dados/importar-cadastros.json no repositório privado (só quando a Clara
   prepara um lote); com o cofre aberto, o app junta no cofre uma vez por lote, sem duplicar (CPF/CNPJ ou nome) */
async function finImportarCadastros() {
  if (!finAberto() || !ghOk()) return;
  let j; try { j = (await ghLerJson('dados/importar-cadastros.json')).dados; } catch (e) { return; }
  if (!j || !j.lote || !Array.isArray(j.pessoas) || !finAberto()) return;
  try { await finSincronizar(); } catch (e) { } // traz antes o que outro aparelho já importou (evita duplicar)
  if (!finAberto()) return;
  FIN.importados = FIN.importados || []; if (FIN.importados.includes(j.lote)) return;
  let novos = 0, comp = 0;
  j.pessoas.forEach(x => {
    if (!x || !x.nome) return;
    const ex = pessoaPorDoc(x.doc) || pessoaPorNome(x.nome);
    if (ex) { let m = false; ['doc', 'email', 'tel', 'pix', 'esp'].forEach(k => { if (!ex[k] && x[k]) { ex[k] = k === 'doc' ? fmtDoc(x[k]) : x[k]; m = true; } }); if (m) { ex.upd = agora(); comp++; } return; }
    FIN.pessoas = FIN.pessoas || [];
    FIN.pessoas.push({ id: novoId(), tipo: x.tipo === 'emp' ? 'emp' : 'forn', nome: String(x.nome).trim(), doc: fmtDoc(x.doc), email: x.email || '', tel: x.tel || '', pix: x.pix || '', esp: x.esp || '', obs: x.obs || '', criado: agora(), upd: agora() });
    novos++;
  });
  FIN.importados.push(j.lote); finSalvar();
  if (novos || comp) { toast(`${novos} cadastro(s) importado(s)${comp ? ` · ${comp} completado(s)` : ''}.`, 4000); render(); }
}
/* v3.17.3: ajustes que a Clara prepara para o cofre (ela não abre o cofre). O PC publica dados/ajustes-financeiro.json
   { lote, vincular: [{ cod, uid }] } no repositório privado; com o cofre aberto (admin), o app aplica uma vez por lote:
   liga o centro de custo (pelo código) à obra do acompanhamento, só se ele ainda não tiver obra ligada. */
async function finAplicarAjustes() {
  if (!finAberto() || !ghOk() || !ehAdmin()) return;
  let j; try { j = (await ghLerJson('dados/ajustes-financeiro.json')).dados; } catch (e) { return; }
  if (!j || !j.lote || !finAberto()) return;
  FIN.importados = FIN.importados || []; if (FIN.importados.includes(j.lote)) return;
  let n = 0;
  (j.vincular || []).forEach(x => { const o = (FIN.obras || []).find(k => !k.del && k.cod === x.cod); if (o && !o.uid && unidade(x.uid)) { o.uid = x.uid; o.upd = agora(); n++; } });
  /* v3.30.3: lancar: [{ chave, cc (id do centro de custo) ou cod, data, valor, linha, desc, forn, doc, pago }] — gastos que a
     Clara prepara (ex.: ARTs pagas); cada chave entra uma vez só, mesmo que o lote seja repetido */
  let nl = 0, tl = 0; FIN.lanc = FIN.lanc || [];
  (j.lancar || []).forEach(x => {
    if (!x.chave || FIN.lanc.some(l => l.chave === x.chave)) return;
    const o = (FIN.obras || []).find(k => !k.del && (k.id === x.cc || (x.cod && k.cod === x.cod))); const valor = +x.valor || 0;
    if (!o || !(valor > 0) || !x.data) return;
    const p = x.forn ? pessoaPorNome(x.forn) : null;
    FIN.lanc.push({ id: novoId(), criado: agora(), por: 'Clara', chave: x.chave, data: x.data, oid: o.id, linha: LINHAS[x.linha] ? x.linha : 'adm', desc: String(x.desc || '').slice(0, 140), forn: p ? p.nome : (x.forn || ''), pid: p ? p.id : '', doc: x.doc || '', pago: x.pago !== false, bol: '', valor, venc: '', upd: agora() });
    nl++; tl += valor;
  });
  FIN.importados.push(j.lote); finSalvar(); try { ccPublicar(); } catch (e) { }
  if (n) { toast(`${n} centro(s) de custo ligado(s) à obra do acompanhamento.`, 4000); render(); }
  if (nl) { toast(`${nl} gasto(s) lançado(s) pela Clara: ${brl(tl)}.`, 5000); render(); }
}
/* v3.36: contratos e pagamentos de empreiteiro que a Clara prepara (dados/ajustes-empreiteiros.json, repositório privado):
   { lote, contratos: [{ chave, emp, cc, valor, escopo, data, obs }], pagamentos: [{ chave, emp, cc, valor, data, desc, pago }] }.
   Arquivo separado do ajustes-financeiro para versão antiga do app não marcar o lote sem criar os contratos.
   Não duplica: contrato que já existe na obra fica como está; pagamento igual (mesmo valor, obra e pessoa, até 4 dias) é pulado. */
async function finAplicarEmpreiteiros() {
  if (!finAberto() || !ghOk() || !ehAdmin()) return;
  let j; try { j = (await ghLerJson('dados/ajustes-empreiteiros.json')).dados; } catch (e) { return; }
  if (!j || !j.lote || !finAberto()) return;
  try { await finSincronizar(); } catch (e) { } // traz antes o que outro aparelho já aplicou ou lançou
  if (!finAberto()) return;
  FIN.importados = FIN.importados || []; if (FIN.importados.includes(j.lote)) return;
  FIN.pessoas = FIN.pessoas || []; FIN.contratos = FIN.contratos || []; FIN.lanc = FIN.lanc || [];
  const nn = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const pes = nome => {
    let p = finPessoas().find(x => nn(x.nome) === nn(nome));
    if (!p) { p = { id: 'pes-' + nn(nome).replace(/[^a-z0-9]+/g, '-'), tipo: 'emp', nome: String(nome).trim(), doc: '', email: '', tel: '', pix: '', esp: '', obs: '', criado: agora(), upd: agora() }; FIN.pessoas.push(p); }
    else if (p.tipo !== 'emp') { p.tipo = 'emp'; p.upd = agora(); }
    return p;
  };
  const obra = cc => (FIN.obras || []).find(k => !k.del && k.id === cc); let nc = 0, np = 0, pul = 0;
  (j.contratos || []).forEach(x => {
    const o = obra(x.cc), valor = +x.valor || 0; if (!x.chave || !x.emp || !o || !(valor > 0) || FIN.contratos.some(c => c.id === 'ctr-' + x.chave)) return;
    const p = pes(x.emp); if (finContratos().some(c => c.pid === p.id && c.oid === o.id)) { pul++; return; }
    FIN.contratos.push({ id: 'ctr-' + x.chave, pid: p.id, criado: agora(), por: 'Clara', oid: o.id, valor, escopo: x.escopo || '', data: x.data || '', obs: x.obs || '', upd: agora() }); nc++;
  });
  (j.pagamentos || []).forEach(x => {
    const o = obra(x.cc), valor = +x.valor || 0; if (!x.chave || !x.emp || !o || !(valor > 0) || !x.data || FIN.lanc.some(l => l.id === 'pgt-' + x.chave)) return;
    const p = pes(x.emp); if (finLancs().some(l => (l.pid === p.id || nn(l.forn) === nn(p.nome)) && l.oid === o.id && Math.abs(l.valor - valor) < 0.005 && Math.abs(difDias(l.data, x.data)) <= 4)) { pul++; return; }
    FIN.lanc.push({ id: 'pgt-' + x.chave, criado: agora(), por: 'Clara', data: x.data, oid: o.id, linha: 'mo', desc: String(x.desc || 'Pagamento').slice(0, 140), forn: p.nome, pid: p.id, doc: '', pago: x.pago !== false, bol: '', valor, venc: x.pago === false ? x.data : '', upd: agora() }); np++;
  });
  FIN.importados.push(j.lote); finSalvar(); try { ccPublicar(); } catch (e) { }
  if (nc || np || pul) { toast(`Empreiteiros: ${nc} contrato(s) e ${np} pagamento(s) registrados${pul ? ` · ${pul} já existia(m)` : ''}.`, 6000); render(); }
}
let _finAvAg = false;
async function finRota(app, parts) {
  if (!finAberto()) return telaCofre(app);
  _finUlt = agora();
  if (!_finAvAg) { _finAvAg = true; setTimeout(finAgendarAvisos, 2000); setTimeout(finImportarCadastros, 1200); setTimeout(finAplicarAjustes, 1800); setTimeout(finAplicarEmpreiteiros, 3000); }
  if (parts[1] === 'lanc') await telaFinLanc(app);
  else if (parts[1] === 'contas') await telaFinContas(app);
  else if (parts[1] === 'obras') await telaFinObras(app);
  else if (parts[1] === 'obra' && parts[2]) await telaFinObra(app, parts[2]);
  else if (parts[1] === 'est') await telaFinEst(app);
  else if (parts[1] === 'cad') await telaFinCad(app);
  else if (parts[1] === 'dre') await telaFinDre(app);
  else if (parts[1] === 'res') await telaFinRes(app);
  else if (parts[1] === 'emp' && parts[2]) await telaFinEmp(app, parts[2]);
  else await telaFinPainel(app);
  finSelo();
}

/* ================= PROPOSTAS NO FINANCEIRO (v3.10) · ver, ajustar e decidir pelo celular =================
   O PC (Clara) lê o REGISTRO e as planilhas oficiais e publica fin/propostas.cifrado.json em brio-obras-dados, cifrado
   com a chave pública do app (FIN.propCh; a privada fica só no cofre). Ajustes e decisões ficam no cofre (FIN.propAj,
   FIN.propDec) e voltam cifrados para a chave do PC (fin/propostas-retorno.cifrado.json): o PC aplica as decisões no
   REGISTRO e a Clara gera a revisão oficial a partir dos ajustes. Esquema: ECDH P-256 + SHA-256 + AES-CBC + HMAC. */
const PROP_ST = ['Em elaboração', 'Enviada', 'Em negociação', 'Aprovada', 'Recusada', 'Cancelada'];
const PROP_ABERTA = ['Em elaboração', 'Enviada', 'Em negociação'];
const PROP_CHIP = { 'Aprovada': 'ok', 'Em negociação': 'at', 'Enviada': 'at', 'Em elaboração': 'in', 'Recusada': 'cr', 'Cancelada': 'cr', 'Vencida': 'cr' };
let PROPF = null, _propErro = '', _propCarregando = null;
const cx = {
  b64u: b => { const a = new Uint8Array(b); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  ub64: s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - String(s).length % 4) % 4)), c => c.charCodeAt(0)),
  async kdf(Z) { const j = n => { const a = new Uint8Array(Z.byteLength + 1); a.set(new Uint8Array(Z)); a[Z.byteLength] = n; return a; }; return [await crypto.subtle.digest('SHA-256', j(1)), await crypto.subtle.digest('SHA-256', j(2))]; },
  async abrir(privJwk, env, bin) {
    const m = typeof env === 'string' ? JSON.parse(env) : env;
    const priv = await crypto.subtle.importKey('jwk', privJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
    const eph = await crypto.subtle.importKey('raw', cx.ub64(m.e), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const [ke, km] = await cx.kdf(await crypto.subtle.deriveBits({ name: 'ECDH', public: eph }, priv, 256));
    const iv = cx.ub64(m.i), ct = cx.ub64(m.c), d = new Uint8Array(iv.length + ct.length); d.set(iv); d.set(ct, iv.length);
    const hk = await crypto.subtle.importKey('raw', km, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('HMAC', hk, cx.ub64(m.m), d)) throw new Error('pacote de propostas adulterado ou de outra chave');
    const ak = await crypto.subtle.importKey('raw', ke, 'AES-CBC', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, ak, ct);
    return bin ? new Uint8Array(pt) : new TextDecoder().decode(pt);
  },
  async abrirBin(privJwk, buf) { // PDF/Excel: chave efêmera (65) | iv (16) | hmac (32) | cifra
    const b = new Uint8Array(buf); if (b.length < 129 || b[0] !== 4) throw new Error('arquivo inválido');
    return cx.abrir(privJwk, { e: cx.b64u(b.slice(0, 65)), i: cx.b64u(b.slice(65, 81)), m: cx.b64u(b.slice(81, 113)), c: cx.b64u(b.slice(113)) }, true);
  },
  async selar(pubB64u, txt) {
    const pub = await crypto.subtle.importKey('raw', cx.ub64(pubB64u), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const [ke, km] = await cx.kdf(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, eph.privateKey, 256));
    const iv = crypto.getRandomValues(new Uint8Array(16)), ak = await crypto.subtle.importKey('raw', ke, 'AES-CBC', false, ['encrypt']);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, ak, new TextEncoder().encode(txt)));
    const d = new Uint8Array(16 + ct.length); d.set(iv); d.set(ct, 16);
    const hk = await crypto.subtle.importKey('raw', km, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return JSON.stringify({ v: 1, e: cx.b64u(await crypto.subtle.exportKey('raw', eph.publicKey)), i: cx.b64u(iv), c: cx.b64u(ct), m: cx.b64u(await crypto.subtle.sign('HMAC', hk, d)) });
  },
};
const propMescMapa = (a, b) => { const m = { ...(a || {}) }; Object.entries(b || {}).forEach(([k, v]) => { if (!m[k] || (v.upd || 0) > (m[k].upd || 0)) m[k] = v; }); return m; };
const propCanon = f => JSON.stringify([f.propCh ? f.propCh.pub : '', ...['propAj', 'propDec'].map(c => Object.keys(f[c] || {}).sort().map(k => k + ':' + (f[c][k].upd || 0)))]);
let _propChaveOk = false;
async function propGarantirChave() { // cria (uma vez) a chave das propostas e publica a parte pública para o PC
  if (_propChaveOk || !finAberto() || !ghOk()) return;
  try { await finSincronizar(); } catch (e) { } if (!finAberto()) return;
  if (!FIN.propCh) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    FIN.propCh = { pub: cx.b64u(await crypto.subtle.exportKey('raw', kp.publicKey)), priv: await crypto.subtle.exportKey('jwk', kp.privateKey), criado: agora() };
    finSalvar(); await new Promise(r => setTimeout(r, 400)); try { await finSincronizar(); } catch (e) { }
  }
  try {
    const { sha, dados } = await ghLerJson('fin/chave-propostas.json');
    if (!dados || dados.pub !== FIN.propCh.pub) await ghGravar('fin/chave-propostas.json', new TextEncoder().encode(JSON.stringify({ pub: FIN.propCh.pub, criado: new Date(FIN.propCh.criado).toISOString() })), 'propostas: chave pública do app', sha);
    _propChaveOk = true;
  } catch (e) { log('Propostas: não consegui publicar a chave (' + e.message + ')'); }
}
async function propCarregar(forcar) {
  if (!finAberto()) return null; if (PROPF && !forcar) return PROPF;
  if (_propCarregando) return _propCarregando;
  _propCarregando = (async () => {
    _propErro = '';
    try {
      await propGarantirChave();
      if (!FIN.propCh) { _propErro = 'sem chave'; return null; }
      const { dados } = await ghLerJson('fin/propostas.cifrado.json');
      if (!dados) { _propErro = 'O PC ainda não enviou as propostas. A Clara envia na próxima atualização (todo dia às 3h, ou quando você pedir).'; return null; }
      PROPF = JSON.parse(await cx.abrir(FIN.propCh.priv, dados));
      return PROPF;
    } catch (e) { _propErro = 'Não consegui abrir as propostas: ' + e.message; return null; }
    finally { _propCarregando = null; }
  })();
  return _propCarregando;
}
let _propRetT = null;
function propRetornoAgendar() { clearTimeout(_propRetT); _propRetT = setTimeout(propRetornoEnviar, 2500); }
async function propRetornoEnviar() { // ajustes e decisões, cifrados para a chave do PC
  if (!finAberto() || !ghOk()) return;
  try {
    const pc = (await ghLerJson('fin/chave-pc.json')).dados; if (!pc || !pc.pub) return log('Propostas: o PC ainda não publicou a chave dele.');
    const env = await cx.selar(pc.pub, JSON.stringify({ upd: agora(), aj: FIN.propAj || {}, dec: FIN.propDec || {} }));
    const { sha } = await ghLerJson('fin/propostas-retorno.cifrado.json').catch(() => ({ sha: null }));
    await ghGravar('fin/propostas-retorno.cifrado.json', new TextEncoder().encode(env), 'propostas: retorno do app (cifrado)', sha);
  } catch (e) { log('Propostas: retorno não enviado agora (' + e.message + ')'); }
}

/* ---------- cálculos ---------- */
const propDecV = p => { const d = (FIN.propDec || {})[p.k]; return d && d.status && !(+p.stEm > +d.upd) ? d : null; }; // vale a marcação mais recente: app (celular/computador) ou REGISTRO
const propSt = p => (propDecV(p) || {}).status || p.status || 'Em elaboração';
function propHist(p) { // histórico de situação: REGISTRO/PC + app, sem repetir
  const ev = [...(p.hist || []), ...(((FIN.propDec || {})[p.k] || {}).hist || [])], vis = new Set();
  return ev.filter(e => { const k = e.s + '|' + (e.d || ''); if (vis.has(k)) return false; vis.add(k); return true; })
    .sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')) || (+a.em || 0) - (+b.em || 0));
}
const propVence = p => p.data && p.val ? isoDia(new Date(new Date(p.data + 'T12:00').getTime() + p.val * 864e5)) : '';
const propStVis = p => { const s = propSt(p); return PROP_ABERTA.includes(s) && propVence(p) && propVence(p) < isoDia() ? 'Vencida' : s; };
const propRevN = r => parseInt(String(r || '').replace(/\D/g, '')) || 0;
const propGrupo = p => p.cod + (/-/.test(p.rev) ? '·' + p.rev.split('-').slice(1).join('-') : '');
function propAtuais() { // a revisão mais recente de cada proposta (e de cada parte: CIVIL, MARCENARIA, OPÇÃO 1…)
  const g = new Map(); (PROPF.propostas || []).forEach((p, i) => { const k = propGrupo(p), o = g.get(k); if (!o || propRevN(p.rev) > propRevN(o.rev) || (propRevN(p.rev) === propRevN(o.rev) && i > o._i)) g.set(k, { ...p, _i: i }); });
  return [...g.values()];
}
const propPorK = k => (PROPF.propostas || []).find(p => p.k === k);
function propCalc(p) {
  const aj = (FIN.propAj || {})[p.k] || {}, d = +aj.d || 0, its = (p.itens || []).filter(i => !i.e);
  let vg0 = 0, vg = 0;
  const linhas = its.map(i => {
    const q0 = +i.q || 0, p0 = +i.p || 0;
    const a = (aj.it || {})[i.i] || {}, q = a.q != null ? +a.q : q0, pu = a.p != null ? +a.p : p0, pf = Math.round(pu * (1 - d / 100) * 100) / 100;
    const t = Math.round(q * pf * 100) / 100;
    vg0 += Math.round(q0 * p0 * 100) / 100; vg += t;
    return { ...i, q0, p0, q, pu, pf, tt: t, mud: q !== q0 || pu !== p0 };
  });
  if (!its.length) { vg0 = vg = +p.vg || 0; }
  return { aj, d, linhas, vg0, vg, mudou: Math.abs(vg - vg0) > 0.004 || linhas.some(l => l.mud), difReg: its.length && Math.abs(vg0 - (+p.vg || 0)) > 1 };
}
const dataBR = d => d ? d.slice(0, 10).split('-').reverse().join('/') : '—';
const propChip = s => `<span class="fst fst-${PROP_CHIP[s] || 'in'}">${s}</span>`;

/* ---------- telas (menu próprio "Propostas", protegido pela senha do financeiro) ---------- */
function propTopo(titulo, sub, at, voltar) {
  const a = (k, h, t) => `<a href="#${h}" class="${at === k ? 'on' : ''}">${t}</a>`;
  return topo({ titulo, sub, voltar: voltar || '/', acoes: `<span id="fin-selo" class="finselo"></span><button class="ico" onclick="finBloquear()" title="Bloquear">${ICO.cadeado}</button>` })
    + `<div class="wrap fin">${at ? `<div class="fintabs">${a('reg', '/prop', 'Registro')}${a('cli', '/prop/cli', 'Por cliente')}${a('arq', '/prop/arq', 'Pastas')}</div>` : ''}`;
}
async function propRota(app, parts) {
  if (!finAberto()) return telaCofre(app);
  _finUlt = agora();
  if (parts[1] === 'cli') await telaPropCli(app);
  else if (parts[1] === 'arq') await telaPropArq(app);
  else if (parts[1] === 'p' && parts[2]) await telaFinPropDet(app, parts[2]);
  else await telaFinProp(app);
  finSelo();
}
async function propEsperar(app, at) {
  app.innerHTML = propTopo('Propostas', 'Abrindo (cifradas)…', at) + `<div class="card"><p class="muted">Abrindo as propostas…</p></div></div>`; finSelo();
  const P = await propCarregar(); if (!location.hash.startsWith('#/prop')) return null;
  if (!P) { app.innerHTML = propTopo('Propostas', '', at) + `<div class="card"><h3 class="rdoh">Propostas ainda não disponíveis</h3><p class="muted">${esc(_propErro)}</p><button class="btn sm lt" onclick="propRecarregar()">Tentar de novo</button></div></div>`; finSelo(); return null; }
  return P;
}
async function telaFinProp(app) {
  if (!await propEsperar(app, 'reg')) return;
  const at = propAtuais(), f = UI.propF || 'abertas', q = (UI.propQ || '').toLowerCase();
  const abertas = at.filter(p => PROP_ABERTA.includes(propSt(p))), semResp = at.filter(p => propSt(p) === 'Enviada'), aprov = at.filter(p => propSt(p) === 'Aprovada'), perd = at.filter(p => ['Recusada', 'Cancelada'].includes(propSt(p)));
  const vAb = abertas.reduce((s, p) => s + propCalc(p).vg, 0), vAp = aprov.reduce((s, p) => s + (+(propDecV(p) || {}).valor || +p.vContr || propCalc(p).vg), 0);
  const ls = (f === 'abertas' ? abertas : f === 'sem' ? semResp : f === 'aprov' ? aprov : f === 'perd' ? perd : at)
    .filter(p => !q || `${p.cod} ${p.rev} ${p.cliente} ${p.contratante} ${p.obj}`.toLowerCase().includes(q))
    .sort((a, b) => String(b.data).localeCompare(String(a.data)) || b._i - a._i);
  const chipF = (k, t, n) => `<button class="${f === k ? 'on' : ''}" onclick="UI.propF='${k}';render()">${t} <b>${n}</b></button>`;
  app.innerHTML = propTopo('Propostas', `${at.length} propostas · do PC em ${dataBR(String(PROPF.geradoEm).slice(0, 10))}`, 'reg') + `
    <div class="fk pqfk">
      <div class="fkc fh"><small>Em aberto</small><b>${brl(vAb)}</b><span>${abertas.length} proposta(s) em elaboração, enviadas ou em negociação</span></div>
      <div class="fkc"><small>Aprovadas</small><b>${brl(vAp)}</b><span>${aprov.length} proposta(s)</span></div>
      <div class="fkc"><small>Aprovação</small><b>${aprov.length + perd.length ? pctBR(aprov.length / (aprov.length + perd.length) * 100, 0) : '—'}</b><span>das decididas</span></div>
    </div>
    <div class="propbar"><div class="lsum propf">${chipF('abertas', 'Em aberto', abertas.length)}${chipF('sem', 'Sem resposta', semResp.length)}${chipF('aprov', 'Aprovadas', aprov.length)}${chipF('perd', 'Recusadas', perd.length)}${chipF('todas', 'Todas', at.length)}</div>
      <input class="i" id="prop-q" placeholder="Buscar cliente, código ou objeto…" value="${esc(UI.propQ || '')}" oninput="UI.propQ=this.value;clearTimeout(window._pqT);window._pqT=setTimeout(()=>{render();setTimeout(()=>{const i=$('#prop-q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},0)},350)"></div>
    <div class="card proplist">${ls.map(p => { const c = propCalc(p), s = propStVis(p), aj = c.mudou; return `<a class="propli" href="#/prop/p/${encodeURIComponent(p.k)}">
        <div class="pl1"><b>${esc(p.cliente)}</b><span class="muted">${esc(p.cod)} · ${esc(p.rev)}${p.data ? ' · ' + dataBR(p.data) : ''}</span></div>
        <div class="pl2 muted">${esc(p.obj || '')}</div>
        <div class="pl3">${propChip(s)}${aj ? '<span class="fst fst-at">ajustada</span>' : ''}${(FIN.propAj || {})[p.k] && FIN.propAj[p.k].revisao ? '<span class="fst fst-in">revisão pedida</span>' : ''}<span class="pv">${aj ? `<s>${brl(c.vg0)}</s> ` : ''}<b>${brl(c.vg)}</b></span></div></a>`; }).join('') || '<p class="muted">Nenhuma proposta neste filtro.</p>'}</div>
    <p class="muted fnota"><button class="lnk" onclick="propRecarregar()">Buscar de novo</button> · Valores e itens vêm das planilhas oficiais, cifrados no PC. As decisões entram no REGISTRO e os pedidos de revisão vão para a Clara.</p>
  </div>`;
  finSelo();
}
async function propRecarregar() { PROPF = null; _propChaveOk = false; render(); }
async function telaFinPropDet(app, k) {
  app.innerHTML = propTopo('Proposta', '', '', '/prop') + '<div class="card"><p class="muted">Abrindo…</p></div></div>';
  const P = await propCarregar(); const p = P && propPorK(k); if (!p) { app.innerHTML = propTopo('Proposta', '', '', '/prop') + `<div class="card"><p class="muted">${esc(_propErro || 'Proposta não encontrada.')}</p></div></div>`; finSelo(); return; }
  telaFinPropDet.k = k;
  const c = propCalc(p), s = propStVis(p), dec = propDecV(p) || {}, aj = c.aj;
  const outras = (PROPF.propostas || []).filter(x => x.cod === p.cod && x.k !== p.k);
  const etapas = (p.itens || []).filter(i => i.e);
  const blocos = etapas.length ? etapas.map(e => { const ls = c.linhas.filter(l => l.i.split('.')[0] === e.i); const st = ls.reduce((a, l) => a + l.tt, 0);
    return `<div class="propet"><div class="pet"><b>${esc(e.i)} · ${esc(e.d)}</b><span>${brl(st)}</span></div>${ls.map(l => propItemHtml(l)).join('')}</div>`; }).join('')
    : c.linhas.map(l => propItemHtml(l)).join('') || '<p class="muted">Esta proposta não tem planilha detalhada no PC (só o valor global do REGISTRO).</p>';
  const dv = c.vg - c.vg0, vC = +dec.valor || (dec.status ? 0 : +p.vContr || 0);
  app.innerHTML = propTopo(`${p.cod} · ${p.rev}`, p.cliente, '', '/prop') + `
    <div class="card"><div class="prophd"><div><small class="muted">${esc(p.contratante || '')}</small><h3 class="rdoh" style="margin:2px 0 6px">${esc(p.cliente)}</h3><div class="muted">${esc(p.obj || '')}</div></div>${propChip(s)}</div>
      <div class="propmeta muted"><span>Emissão ${dataBR(p.data)}</span>${p.val ? `<span>Validade ${p.val} dias (${dataBR(propVence(p))})</span>` : ''}${p.prazo ? `<span>Prazo ${p.prazo} dias</span>` : ''}</div></div>
    <div class="fk pqfk propk">
      <div class="fkc fh"><small>Valor ${c.mudou ? 'ajustado' : 'da proposta'}</small><b>${brl(c.vg)}</b><span>${c.mudou ? `original ${brl(c.vg0)} · ${dv < 0 ? '−' : '+'}${brl(Math.abs(dv))} (${pctBR(Math.abs(dv) / (c.vg0 || 1) * 100)})` : 'sem ajustes'}</span></div>
      ${vC ? `<div class="fkc"><small>Valor contratado</small><b>${brl(vC)}</b><span>${propSt(p) === 'Aprovada' ? 'aprovada' : ''}</span></div>` : ''}
    </div>
    ${c.difReg ? `<div class="aviso">A soma dos itens da planilha (${brl(c.vg0)}) difere do valor do REGISTRO (${brl(p.vg)}). Confira a planilha oficial.</div>` : ''}
    ${propArqsHtml(p)}
    <div class="card"><h3 class="rdoh">Ajuste rápido</h3>
      <div class="row2"><div><label class="f">Desconto geral (%)</label><input class="i" inputmode="decimal" value="${c.d ? String(c.d).replace('.', ',') : ''}" placeholder="0" onchange="propAjD(this.value)"></div>
        <div><label class="f">Fechar no valor (R$)</label><input class="i" data-mask="rs" inputmode="numeric" placeholder="${valBR(c.vg)}" onchange="propAlvo(this.value)"></div></div>
      <p class="muted" style="margin:8px 0 0">O desconto vale para todos os itens. Para mudar um item, altere a quantidade ou o preço unitário na lista abaixo.</p>
      ${c.mudou ? `<div class="acts"><button class="btn sm lt" onclick="propCopiar()">Copiar resumo</button><button class="btn sm lt" onclick="propDesfazer()">Desfazer ajustes</button></div>` : ''}
    </div>
    <div class="card"><h3 class="rdoh">Itens <span class="muted">${c.linhas.length} serviço(s)</span></h3>${blocos}</div>
    <div class="card"><h3 class="rdoh">Decisão do cliente</h3>
      <div class="propdec">${['Enviada', 'Em negociação', 'Aprovada', 'Recusada', 'Cancelada'].map(x => `<button class="${propSt(p) === x ? 'on' : ''} pd-${PROP_CHIP[x]}" onclick="propDecidir('${x}')">${x}</button>`).join('')}</div>
      ${dec.status ? `<p class="muted" style="margin:10px 0 0">${esc(dec.status)} em ${dataBR(dec.data)}${dec.valor ? ` · valor contratado ${brl(dec.valor)}` : ''}${dec.motivo ? ` · ${esc(dec.motivo)}` : ''}. Vai para o REGISTRO na próxima atualização do PC.</p>` : `<p class="muted" style="margin:10px 0 0">No REGISTRO: ${esc(p.status || '—')}${p.envio ? ` · enviada em ${dataBR(p.envio)}` : ''}.</p>`}
      ${propHistHtml(propHist(p))}
    </div>
    <div class="card"><h3 class="rdoh">Revisão oficial</h3>
      <label class="chkl"><input type="checkbox" ${aj.revisao ? 'checked' : ''} onchange="propRev(this.checked)"> Pedir à Clara a revisão oficial (${esc(proxRev(p))}) com estes ajustes</label>
      <label class="f">Observações para a revisão</label><textarea class="i" rows="3" placeholder="Ex.: cliente pediu para tirar o item 2.3 e fechar em 150 mil" onchange="propObs(this.value)">${esc(aj.obs || '')}</textarea>
    </div>
    ${outras.length ? `<div class="card"><h3 class="rdoh">Outras revisões</h3>${outras.map(o => `<a class="propli sm" href="#/prop/p/${encodeURIComponent(o.k)}"><div class="pl1"><b>${esc(o.rev)}</b><span class="muted">${dataBR(o.data)}</span></div><div class="pl3">${propChip(propStVis(o))}<span class="pv"><b>${brl(propCalc(o).vg)}</b></span></div></a>`).join('')}</div>` : ''}
  </div>`;
  finSelo();
}
const PROP_ORIG = { app: 'no app', PC: 'no REGISTRO (PC)', REGISTRO: 'no REGISTRO' };
function propHistHtml(h, comNome) {
  if (!h.length) return '';
  return `<div class="prophist"><small class="muted">HISTÓRICO</small>${h.slice().reverse().map(e => `<div class="phe"><i class="phd pd-${PROP_CHIP[e.s] || 'in'}"></i><div><b>${esc(e.s)}</b>${comNome ? ` · <a href="#/prop/p/${encodeURIComponent(e.k)}">${esc(e.nome)}</a>` : ''}<span class="muted"> · ${dataBR(e.d)}${e.v ? ' · ' + brl(e.v) : ''}${e.m ? ' · ' + esc(e.m) : ''} · ${PROP_ORIG[e.o] || ''}</span></div></div>`).join('')}</div>`;
}
const proxRev = p => { const n = Math.max(...(PROPF.propostas || []).filter(x => x.cod === p.cod).map(x => propRevN(x.rev))); return 'R' + String(n + 1).padStart(2, '0'); };
function propItemHtml(l) {
  return `<div class="propit ${l.q === 0 ? 'fora' : ''} ${l.mud ? 'mud' : ''}">
    <div class="pid"><b>${esc(l.i)}</b> ${esc(l.d)}</div>
    <div class="pin">
      <label>Qtd<input class="i" inputmode="decimal" value="${String(l.q).replace('.', ',')}" onchange="propAjIt('${esc(l.i)}','q',this.value)"></label>
      <span class="un">${esc(l.u || '')}</span>
      <label>Preço unit.<input class="i" data-mask="rs" inputmode="numeric" value="${valBR(l.pu)}" onchange="propAjIt('${esc(l.i)}','p',this.value)"></label>
      <div class="ptot"><small>Total</small><b>${brl(l.tt)}</b></div>
    </div>
    ${l.mud || !l.q ? `<div class="pcus muted">${l.mud ? `Original: ${String(l.q0).replace('.', ',')} × ${brl(l.p0)}` : ''}${l.q ? '' : ' · <b>fora da proposta</b>'}</div>` : ''}
  </div>`;
}
/* ---------- ações ---------- */
function propAjMud(f) { const k = telaFinPropDet.k; FIN.propAj = FIN.propAj || {}; const a = FIN.propAj[k] = FIN.propAj[k] || { it: {} }; a.it = a.it || {}; f(a); a.upd = agora(); finSalvar(); propRetornoAgendar(); render(); }
function propAjIt(i, campo, v) { const p = propPorK(telaFinPropDet.k), it = (p.itens || []).find(x => x.i === i); const n = numBR(v);
  propAjMud(a => { const o = a.it[i] = a.it[i] || {}; o[campo] = n; if (o.q === +it.q) delete o.q; if (o.p === +it.p) delete o.p; if (o.q == null && o.p == null) delete a.it[i]; }); }
function propAjD(v) { const n = Math.max(0, Math.min(90, numBR(v))); propAjMud(a => { a.d = n; }); }
function propAlvo(v) { const alvo = numBR(v); if (!(alvo > 0)) return; const p = propPorK(telaFinPropDet.k); // base: itens ajustados, sem o desconto geral
  const base = (() => { const a = (FIN.propAj || {})[p.k] || {}; FIN.propAj = FIN.propAj || {}; const sv = FIN.propAj.__tmp; FIN.propAj.__tmp = { ...a, d: 0 }; const r = propCalc({ ...p, k: '__tmp' }).vg; if (sv) FIN.propAj.__tmp = sv; else delete FIN.propAj.__tmp; return r; })();
  if (!base) return; const d = Math.round((1 - alvo / base) * 1e6) / 1e4; if (d < 0) return toast('O valor alvo é maior que o da proposta.'); propAjMud(a => { a.d = d; }); toast(`Desconto de ${pctBR(d, 2)} aplicado.`); }
function propDesfazer() { if (!confirm('Desfazer todos os ajustes desta proposta?')) return; const k = telaFinPropDet.k; delete FIN.propAj[k]; FIN.propAj[k] = { it: {}, d: 0, upd: agora(), limpo: true }; finSalvar(); propRetornoAgendar(); render(); }
function propRev(v) { propAjMud(a => { a.revisao = !!v; if (v) a.pedidaEm = agora(); }); if (v) toast('Pedido registrado. A Clara vê no PC e gera a revisão oficial.', 3500); }
function propObs(v) { propAjMud(a => { a.obs = v.trim(); }); }
function propDecGravar(p, o) { FIN.propDec = FIN.propDec || {}; const ant = FIN.propDec[p.k] || {}; const hist = [...(ant.hist || [])]; hist.push({ s: o.status, d: o.data, o: 'app', em: o.upd, ...(o.valor ? { v: o.valor } : {}), ...(o.motivo ? { m: o.motivo } : {}) }); FIN.propDec[p.k] = { ...o, hist }; finSalvar(); propRetornoAgendar(); render(); }
function propDecidir(st, k) {
  const p = propPorK(k || telaFinPropDet.k), c = propCalc(p); let valor = 0, motivo = ''; if (!p || !st) return;
  if (st === 'Aprovada') { const v = prompt('Valor contratado (R$):', valBR(c.vg)); if (v === null) return; valor = numBR(v); if (!(valor > 0)) return toast('Informe o valor contratado.'); }
  else if (st === 'Enviada') { const d = prompt('Data de envio ao cliente (dd/mm/aaaa):', dataBR(isoDia())); if (d === null) return; const m = d.match(/(\d{2})\/(\d{2})\/(\d{4})/); if (!m) return toast('Data inválida.'); propDecGravar(p, { status: st, data: `${m[3]}-${m[2]}-${m[1]}`, envio: `${m[3]}-${m[2]}-${m[1]}`, upd: agora() }); return toast('Marcada como enviada (aguardando resposta).'); }
  else { const m = prompt(st === 'Em negociação' ? 'O que está em negociação? (opcional)' : `Motivo (${st.toLowerCase()}):`, ''); if (m === null) return; motivo = m.trim(); if (st !== 'Em negociação' && !motivo) return toast('Informe o motivo.'); }
  const env0 = ((FIN.propDec || {})[p.k] || {}).envio; propDecGravar(p, { status: st, data: isoDia(), valor, motivo, upd: agora(), ...(env0 ? { envio: env0 } : {}) }); toast(`${st}. O REGISTRO é atualizado na próxima atualização do PC.`, 3500);
}
function propCopiar() {
  const p = propPorK(telaFinPropDet.k), c = propCalc(p);
  const t = [`*${p.cod} · ${p.rev}* — ${p.cliente}`, p.obj || '', '', `Valor original: ${brl(c.vg0)}`, `Valor ajustado: *${brl(c.vg)}*${c.d ? ` (desconto de ${pctBR(c.d, 2)})` : ''}`,
    ...c.linhas.filter(l => l.mud).map(l => `• ${l.i} ${l.d}: ${l.q ? `${String(l.q).replace('.', ',')} × ${brl(l.pu)}` : 'retirado'}`), '', 'Brio Engenharia'].join('\n');
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Resumo copiado.'), () => prompt('Copie o resumo:', t));
}

/* ---------- indicadores por cliente: o que envio, o que aprova, o que recusa e o que fica sem resposta ---------- */
const propDiasEntre = (a, b) => a && b ? Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5) : null;
const propEnvio = p => (propDecV(p) || {}).envio || p.envio || '';
const propDecData = p => { const d = propDecV(p); return d && ['Aprovada', 'Recusada', 'Cancelada'].includes(d.status) ? d.data : p.decisao || ''; };
const propValAprov = p => +(propDecV(p) || {}).valor || +p.vContr || propCalc(p).vg;
function propInd(ls) {
  const r = { n: ls.length, elab: 0, env: 0, vEnv: 0, apr: 0, vApr: 0, neg: 0, vNeg: 0, sem: 0, vSem: 0, rec: 0, vRec: 0, semVelhas: [], tempos: [] };
  ls.forEach(p => { const s = propSt(p), v = propCalc(p).vg;
    if (s === 'Em elaboração') { r.elab++; return; }
    r.env++; r.vEnv += v;
    if (s === 'Aprovada') { r.apr++; r.vApr += propValAprov(p); } else if (s === 'Em negociação') { r.neg++; r.vNeg += v; }
    else if (s === 'Enviada') { r.sem++; r.vSem += v; const d = propDiasEntre(propEnvio(p) || p.data, isoDia()); if (d != null && d > 15) r.semVelhas.push({ p, d }); }
    else { r.rec++; r.vRec += v; }
    const t = propDiasEntre(propEnvio(p), propDecData(p)); if (t != null && t >= 0) r.tempos.push(t); });
  r.tResp = r.tempos.length ? r.tempos.reduce((a, b) => a + b, 0) / r.tempos.length : null;
  r.txResp = r.env ? (r.env - r.sem) / r.env * 100 : null;
  r.txApr = r.apr + r.rec ? r.apr / (r.apr + r.rec) * 100 : null;
  r.txAprV = r.vApr + r.vRec ? r.vApr / (r.vApr + r.vRec) * 100 : null;
  return r;
}
function propBarra(r) {
  const t = r.vApr + r.vNeg + r.vSem + r.vRec; if (!t) return '';
  const seg = (v, k, nome) => v > 0 ? `<span class="pb-${k}" style="width:${v / t * 100}%" title="${nome}: ${brl(v)}"></span>` : '';
  return `<div class="propbarra">${seg(r.vApr, 'ok', 'Aprovadas')}${seg(r.vNeg, 'at', 'Em negociação')}${seg(r.vSem, 'sem', 'Sem resposta')}${seg(r.vRec, 'cr', 'Recusadas/canceladas')}</div>`;
}
async function telaPropCli(app) {
  if (!await propEsperar(app, 'cli')) return;
  const at = propAtuais(), g = new Map();
  at.forEach(p => { const k = p.contratante || p.cliente || '—'; if (!g.has(k)) g.set(k, []); g.get(k).push(p); });
  const tot = propInd(at), aberto = UI.propCli || {};
  const cls = [...g.entries()].map(([nome, ls]) => ({ nome, ls, r: propInd(ls) })).sort((a, b) => b.r.vEnv - a.r.vEnv || b.r.n - a.r.n);
  const kv = (t, v, s) => `<div><small>${t}</small><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`;
  const dias = v => v == null ? '—' : `${Math.round(v)} dia${Math.round(v) === 1 ? '' : 's'}`;
  app.innerHTML = propTopo('Propostas por cliente', `${cls.length} cliente(s) · ${at.length} proposta(s)`, 'cli') + `
    <div class="fk pqfk">
      <div class="fkc fh"><small>Enviado aos clientes</small><b>${brl(tot.vEnv)}</b><span>${tot.env} proposta(s) · ${tot.elab} em elaboração</span></div>
      <div class="fkc"><small>Aprovado</small><b>${brl(tot.vApr)}</b><span>${tot.apr} proposta(s) · ${pctBR(tot.txAprV, 0)} do valor decidido</span></div>
      <div class="fkc"><small>Sem resposta</small><b>${tot.sem}</b><span>${brl(tot.vSem)}${tot.semVelhas.length ? ` · <span style="color:var(--can);font-weight:700">${tot.semVelhas.length} há mais de 15 dias</span>` : ''}</span></div>
      <div class="fkc"><small>Tempo de resposta</small><b>${dias(tot.tResp)}</b><span>média entre envio e decisão</span></div>
    </div>
    <div class="legend proplg"><span><i class="pb-ok"></i>Aprovadas</span><span><i class="pb-at"></i>Em negociação</span><span><i class="pb-sem"></i>Sem resposta</span><span><i class="pb-cr"></i>Recusadas/canceladas</span></div>
    ${cls.map(({ nome, ls, r }, ix) => `<div class="card propcli">
      <button class="pch" onclick="UI.propCli=UI.propCli||{};UI.propCli['${ix}']=!UI.propCli['${ix}'];render()"><div><b>${esc(nome)}</b><span class="muted">${r.n} proposta(s) · enviado ${brl(r.vEnv)}</span></div><em>${aberto[ix] ? '▾' : '▸'}</em></button>
      ${propBarra(r)}
      <div class="pckv">${kv('Aprovadas', `${r.apr}`, brl(r.vApr))}${kv('Em negociação', `${r.neg}`, brl(r.vNeg))}${kv('Sem resposta', `${r.sem}`, brl(r.vSem))}${kv('Recusadas', `${r.rec}`, brl(r.vRec))}
        ${kv('Taxa de resposta', pctBR(r.txResp, 0), `${r.env - r.sem} de ${r.env} enviadas`)}${kv('Aprovação', pctBR(r.txApr, 0), r.txAprV == null ? 'nenhuma decidida' : `${pctBR(r.txAprV, 0)} em valor`)}${kv('Tempo de resposta', dias(r.tResp), r.tempos.length ? `${r.tempos.length} decidida(s) com data` : 'sem datas')}${kv('Em elaboração', `${r.elab}`, '')}</div>
      ${r.semVelhas.length ? `<div class="aviso" style="margin-top:10px">Sem resposta há mais de 15 dias: ${r.semVelhas.sort((a, b) => b.d - a.d).map(x => `<a href="#/prop/p/${encodeURIComponent(x.p.k)}">${esc(x.p.cliente)} (${esc(x.p.cod.slice(-4))}, ${x.d} dias)</a>`).join(' · ')}</div>` : ''}
      ${aberto[ix] ? propHistHtml(ls.flatMap(p => propHist(p).map(e => ({ ...e, k: p.k, nome: `${p.cliente} · ${p.cod.slice(-4)} ${p.rev}` }))).sort((a, b) => String(a.d || '').localeCompare(String(b.d || ''))).slice(-30), true) : ''}
      ${aberto[ix] ? `<div class="pcls">${ls.sort((a, b) => String(b.data).localeCompare(String(a.data))).map(p => { const s = propStVis(p), c = propCalc(p), e = propEnvio(p), dd = s === 'Enviada' ? propDiasEntre(e || p.data, isoDia()) : null;
        return `<a class="propli sm" href="#/prop/p/${encodeURIComponent(p.k)}"><div class="pl1"><b>${esc(p.cliente)}</b><span class="muted">${esc(p.cod)} · ${esc(p.rev)}</span></div><div class="pl2 muted">${esc(p.obj || '')}</div>
          <div class="pl3">${propChip(s)}<span class="muted">${e ? 'enviada ' + dataBR(e) : 'emitida ' + dataBR(p.data)}${dd != null ? ` · aguardando há ${dd} dias` : ''}</span><span class="pv"><b>${brl(c.vg)}</b></span></div></a>`; }).join('')}</div>` : ''}
    </div>`).join('')}
    <p class="muted fnota">Conta a revisão mais recente de cada proposta. "Enviada" = aguardando resposta do cliente; "Em negociação" já conta como respondida. Marque o andamento na própria proposta: as datas de envio e decisão vão para o REGISTRO.</p>
  </div>`;
  finSelo();
}

/* ---------- arquivos oficiais (PDF e Excel), cifrados, em pasta por cliente ---------- */
const _propArqCache = new Map();
const propTam = n => n > 1048576 ? `${(n / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
const propArqBtn = a => `<button class="propfile" onclick="propArqAbrir('${esc(a.c).replace(/'/g, "\\'")}')"><span class="pft pft-${a.t}">${a.t === 'pdf' ? 'PDF' : 'XLS'}</span><span class="pfn">${esc(a.n)}</span><small class="muted">${propTam(a.tam || 0)}</small></button>`;
function propArqsHtml(p) {
  const ls = p.arqs || []; if (!ls.length) return `<div class="card"><h3 class="rdoh">Arquivos</h3><p class="muted">O PC não achou o PDF nem o Excel desta revisão.</p></div>`;
  return `<div class="card"><h3 class="rdoh">Arquivos <span class="muted">${esc(p.contratante || '')} / ${esc((ls[0] || {}).pa || p.cliente || '')}</span></h3><div class="propfiles">${ls.map(propArqBtn).join('')}</div></div>`;
}
async function propArqAbrir(c) {
  const a = (PROPF.propostas || []).flatMap(p => p.arqs || []).find(x => x.c === c); if (!a) return;
  let blob = _propArqCache.get(c);
  if (!blob) {
    toast('Baixando e abrindo o arquivo…');
    try {
      const r = await gh('GET', c, null, 'application/vnd.github.raw'); if (!r.ok) throw new Error(r.status === 404 ? 'ainda não enviado pelo PC' : 'GitHub ' + r.status);
      const b = await cx.abrirBin(FIN.propCh.priv, await r.arrayBuffer());
      blob = new Blob([b], { type: a.t === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }); _propArqCache.set(c, blob);
    } catch (e) { return toast('Não consegui abrir: ' + e.message, 4000); }
  }
  const arq = new File([blob], a.n, { type: blob.type }), url = URL.createObjectURL(blob), comp = navigator.canShare && navigator.canShare({ files: [arq] });
  window._propArq = arq;
  modal(`<div class="modal"><h3>${a.t === 'pdf' ? 'PDF' : 'Excel'} da proposta</h3><p><b>${esc(a.n)}</b><br><span class="muted">${propTam(blob.size)}</span></p>
    <div class="acts">${comp ? `<button class="btn gold" onclick="navigator.share({files:[window._propArq],title:window._propArq.name}).catch(()=>{})">${ICO.share} Enviar ou salvar</button>` : ''}<a class="btn" href="${url}" download="${esc(a.n)}">Baixar</a>${a.t === 'pdf' ? `<a class="btn lt" href="${url}" target="_blank" rel="noopener">Visualizar</a>` : ''}<button class="btn lt" onclick="fecharModal()">Fechar</button></div></div>`, () => setTimeout(() => URL.revokeObjectURL(url), 60000));
}
async function telaPropArq(app) {
  if (!await propEsperar(app, 'arq')) return;
  const q = (UI.propAq || '').toLowerCase(), ab = UI.propPasta || {}, g = new Map(); let n = 0;
  propAtuais().forEach(p => { const arqs = (PROPF.propostas || []).filter(x => propGrupo(x) === propGrupo(p)).flatMap(x => x.arqs || []); if (q && !`${p.contratante} ${p.cliente} ${p.cod} ${p.obj} ${arqs.map(a => a.n).join(' ')}`.toLowerCase().includes(q)) return;
    const c = p.contratante || 'Sem contratante', sf = PROP_PASTA[propStVis(p)] || PROP_PASTA['Em elaboração']; if (!g.has(c)) g.set(c, new Map()); const gc = g.get(c); if (!gc.has(sf)) gc.set(sf, []); gc.get(sf).push({ p, arqs, pa: (arqs[0] || {}).pa || `${p.cliente} (${p.cod})` }); n++; });
  const pastas = [...g.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  app.innerHTML = propTopo('Propostas por pasta', `${n} proposta(s) · ${pastas.length} cliente(s)`, 'arq') + `
    <div class="propbar"><input class="i" id="prop-aq" placeholder="Buscar cliente, unidade, código…" value="${esc(UI.propAq || '')}" oninput="UI.propAq=this.value;clearTimeout(window._paT);window._paT=setTimeout(()=>{render();setTimeout(()=>{const i=$('#prop-aq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},0)},350)"></div>
    ${pastas.map(([c, us]) => { const k = 'c:' + c, open = q || ab[k], tot = [...us.values()].reduce((s, m) => s + m.length, 0);
      return `<div class="card propcli"><button class="pch" onclick="propPasta('${esc(k).replace(/'/g, "\\'")}')"><div><b>📁 ${esc(c)}</b><span class="muted">${tot} proposta(s) · ${PROP_PASTAS.filter(x => us.has(x)).map(x => `${x.toLowerCase()} ${us.get(x).length}`).join(' · ')}</span></div><em>${open ? '▾' : '▸'}</em></button>
      ${open ? PROP_PASTAS.filter(x => us.has(x)).map(sf => { const ks = k + '|' + sf, op2 = q || ab[ks] !== false; return `<div class="proppasta"><button class="ppn" onclick="propPasta2('${esc(ks).replace(/'/g, "\\'")}')">${op2 ? '▾' : '▸'} 📂 ${esc(sf)} <span class="muted">(${us.get(sf).length})</span></button>${op2 ? us.get(sf).sort((a, b) => String(b.p.data).localeCompare(String(a.p.data))).map(x => `<div class="proppa"><div class="ppa1"><a href="#/prop/p/${encodeURIComponent(x.p.k)}">📄 ${esc(x.pa)}</a><b>${brl(propCalc(x.p).vg)}</b></div>
          <div class="ppa2"><select class="i sm" onchange="propDecidir(this.value,'${esc(x.p.k)}');this.value=''"><option value="">Marcar situação: ${esc(propStVis(x.p))}</option>${['Enviada', 'Em negociação', 'Aprovada', 'Recusada', 'Cancelada'].map(s => `<option value="${s}">${s === 'Enviada' ? 'Enviada (aguardando resposta)' : s}</option>`).join('')}</select><span class="muted">${esc(x.p.rev)} · ${dataBR(x.p.data)}</span></div>
          <div class="propfiles">${x.arqs.map(propArqBtn).join('') || '<span class="muted">PDF e Excel ainda não enviados pelo PC.</span>'}</div></div>`).join('') : ''}</div>`; }).join('') : ''}</div>`; }).join('') || '<div class="card"><p class="muted">Nenhum arquivo ainda. O PC envia o PDF e o Excel de cada proposta na próxima atualização.</p></div>'}
    <p class="muted fnota">Uma pasta por cliente e, dentro, pastas por situação. Ao marcar a situação, a proposta muda de pasta e o histórico é guardado; dá para marcar aqui, na própria proposta ou pedir à Clara no computador. PDF e Excel oficiais cifrados no PC. Por enquanto: as propostas das obras cadastradas; as novas entram automaticamente.</p>
  </div>`;
  finSelo();
}
const PROP_PASTAS = ['Propostas aprovadas', 'Em negociação', 'Aguardando resposta', 'Em elaboração', 'Vencidas', 'Recusadas / canceladas'];
const PROP_PASTA = { Aprovada: 'Propostas aprovadas', 'Em negociação': 'Em negociação', Enviada: 'Aguardando resposta', 'Em elaboração': 'Em elaboração', Vencida: 'Vencidas', Recusada: 'Recusadas / canceladas', Cancelada: 'Recusadas / canceladas' };
function propPasta2(k) { UI.propPasta = UI.propPasta || {}; UI.propPasta[k] = UI.propPasta[k] === false; render(); }
function propPasta(k) { UI.propPasta = UI.propPasta || {}; UI.propPasta[k] = !UI.propPasta[k]; render(); }

/* ---------- RESULTADOS GERAIS (DRE) · regime de competência ----------
   Receita = notas emitidas (data de emissão). Impostos = linha "Impostos" das obras. Custos diretos = demais linhas
   das obras (reembolsos aprovados incluídos). Despesas fixas = centro de custo da estrutura. Tudo pela data do lançamento. */
const MES_AB = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesAdd = (m, n) => { const [a, b] = m.split('-').map(Number), d = new Date(a, b - 1 + n, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const mesCurto = m => `${MES_AB[+m.slice(5) - 1]}/${m.slice(2, 4)}`;
const DRE_TIPOS = { m: 'Mês', t: 'Trimestre', a: 'Ano', u: '12 meses' };
const LINHAS_CUSTO = Object.fromEntries(Object.entries(LINHAS).filter(([k]) => k !== 'imp'));
const dreV = (v, menos = '− ') => Math.abs(v) < 0.005 ? '—' : v < 0 ? menos + brl(-v) : brl(v);
function drePer(tipo, ref) {
  const a = +ref.slice(0, 4), mm = +ref.slice(5);
  if (tipo === 't') { const q = Math.floor((mm - 1) / 3), ini = `${a}-${String(q * 3 + 1).padStart(2, '0')}`; return { ini, fim: mesAdd(ini, 2), rot: `${q + 1}º trimestre de ${a}`, passo: 3 }; }
  if (tipo === 'a') return { ini: `${a}-01`, fim: `${a}-12`, rot: `Ano de ${a}`, passo: 12 };
  if (tipo === 'u') return { ini: mesAdd(ref, -11), fim: ref, rot: `12 meses · ${mesCurto(mesAdd(ref, -11))} a ${mesCurto(ref)}`, passo: 12 };
  return { ini: ref, fim: ref, rot: nomeMes(ref).replace(/^./, c => c.toUpperCase()), passo: 1 };
}
const dreAnt = (tipo, ref) => drePer(tipo, mesAdd(ref, -drePer(tipo, ref).passo));
function dreCalc(ini, fim) {
  const dentro = d => { const m = mesDe(d); return !!m && m >= ini && m <= fim; };
  const fixo = id => id === EST_ID || ehFixo(finObra(id));
  const rec = finReceb().filter(r => dentro(r.emis || r.prev)), L = finTodos().filter(l => dentro(l.data));
  const lO = L.filter(l => !fixo(l.oid)), lE = L.filter(l => fixo(l.oid)), custo = {}, desp = {};
  Object.keys(LINHAS_CUSTO).forEach(k => { custo[k] = soma(lO.filter(l => l.linha === k)); });
  Object.keys(LINHAS_FIXO).forEach(k => { desp[k] = soma(lE.filter(l => l.linha === k)); });
  custo.adm += soma(lO.filter(l => !LINHAS[l.linha])); desp.out += soma(lE.filter(l => !LINHAS_FIXO[l.linha])); // linha desconhecida não some
  const bruta = soma(rec), ded = soma(lO.filter(l => l.linha === 'imp')), liq = bruta - ded;
  const tc = Object.values(custo).reduce((a, v) => a + v, 0), td = Object.values(desp).reduce((a, v) => a + v, 0), lb = liq - tc, res = lb - td;
  const impEst = rec.reduce((a, r) => { const o = finObra(r.oid); return a + (+r.valor || 0) * (o ? +o.imp || 0 : 0) / 100; }, 0);
  const ob = {}, pega = id => (ob[id || ''] = ob[id || ''] || { id: id || '', rec: 0, ded: 0, custo: 0 });
  rec.forEach(r => { pega(r.oid).rec += +r.valor || 0; });
  lO.forEach(l => { const x = pega(l.oid); if (l.linha === 'imp') x.ded += +l.valor || 0; else x.custo += +l.valor || 0; });
  const porObra = Object.values(ob).map(x => ({ ...x, o: x.id ? finObra(x.id) : null, res: x.rec - x.ded - x.custo })).sort((a, b) => b.rec - a.rec || b.custo - a.custo);
  return { bruta, ded, liq, custo, tc, lb, desp, td, res, impEst, porObra, nRec: rec.length, recSemObra: soma(rec.filter(r => !r.oid)), vazio: !bruta && !ded && !tc && !td };
}
function dreLinhas(c) { // [rótulo, valor com sinal, tipo] · g = grupo, s = detalhe, r = subtotal, R = resultado final
  return [
    ['Receita bruta de serviços', c.bruta, 'g'],
    ['(−) Impostos sobre o faturamento', -c.ded, 'g'],
    ['= Receita líquida', c.liq, 'r'],
    ['(−) Custos diretos das obras', -c.tc, 'g'],
    ...Object.entries(LINHAS_CUSTO).map(([k, t]) => [t, -c.custo[k], 's']),
    ['= Lucro bruto das obras', c.lb, 'r'],
    ['(−) Despesas fixas da estrutura', -c.td, 'g'],
    ...Object.entries(LINHAS_FIXO).map(([k, t]) => [t, -c.desp[k], 's']),
    ['= Resultado do período', c.res, 'R'],
  ];
}
const drePct = (v, k, base) => !base ? '—' : pctBR((k === 'r' || k === 'R' ? v : Math.abs(v)) / base * 100);
function dreLeituras(c, a) {
  const L = [], add = (k, txt) => L.push({ k, txt });
  if (c.vazio) { add('in', 'Nenhuma nota emitida e nenhum custo lançado neste período.'); return L; }
  if (c.bruta) add(c.res >= 0 ? 'ok' : 'cr', `Resultado de <b>${dreV(c.res)}</b>, ${pctBR(c.res / c.bruta * 100)} da receita. Margem bruta das obras: <b>${pctBR(c.lb / c.bruta * 100)}</b>.`);
  else add('at', `Nenhuma nota emitida no período, mas há <b>${brl(c.tc + c.td + c.ded)}</b> em custos e despesas. O resultado fica negativo até o faturamento.`);
  if (!a.vazio) { const d = c.res - a.res; if (Math.abs(d) >= 0.005) add(d > 0 ? 'ok' : 'at', `Resultado <b>${brl(Math.abs(d))}</b> ${d > 0 ? 'melhor' : 'pior'} que no período anterior (${dreV(a.res)}).`); }
  if (!c.ded && c.impEst > 0.004) add('at', `Os impostos do faturamento ainda não foram lançados. Pelas alíquotas cadastradas nas obras, a estimativa é <b>${brl(c.impEst)}</b>.`);
  const mx = Object.entries(c.custo).sort((x, y) => y[1] - x[1])[0]; if (mx && mx[1] > 0) add('in', `${LINHAS[mx[0]]} é o maior custo das obras: <b>${pctBR(mx[1] / c.tc * 100, 0)}</b> do total (${brl(mx[1])}).`);
  if (c.td && c.bruta) add('in', `A estrutura fixa consumiu <b>${pctBR(c.td / c.bruta * 100, 0)}</b> da receita do período (${brl(c.td)}).`);
  const sr = c.porObra.filter(x => x.o && !x.rec && x.custo > 0); if (sr.length) add('at', `${sr.length} obra(s) com custos no período e nenhuma nota emitida (${brl(sr.reduce((s, x) => s + x.custo, 0))}). Falta faturar?`);
  if (c.recSemObra) add('in', `${brl(c.recSemObra)} em notas sem obra vinculada.`);
  const ord = { cr: 0, at: 1, ok: 2, in: 3 }; return L.sort((x, y) => ord[x.k] - ord[y.k]);
}
function dreGrafico(fimM) {
  const ms = []; for (let i = 11; i >= 0; i--) ms.push(mesAdd(fimM, -i));
  const cs = ms.map(m => dreCalc(m, m)); if (cs.every(c => c.vazio)) return '<p class="muted">O gráfico aparece conforme as notas e os custos forem lançados.</p>';
  const top = Math.max(1, ...cs.map(c => Math.max(c.bruta, c.res))), bot = Math.max(0, ...cs.map(c => -Math.min(0, c.res))), H = 190;
  const hp = Math.round(H * top / (top + bot)), hn = H - hp;
  return `<div class="dreg" style="--hp:${hp}px;--hn:${hn}px">${ms.map((m, i) => { const c = cs[i]; return `<div class="dgc" title="${nomeMes(m)} · receita ${brl(c.bruta)} · resultado ${dreV(c.res)}" onclick="UI.dreTipo='m';UI.dreRef='${m}';render()">
    <div class="dgp"><span class="dgr" style="height:${c.bruta / top * 100}%"></span><span class="dgs" style="height:${Math.max(0, c.res) / top * 100}%"></span></div>
    <div class="dgn"><span class="dgr"></span><span class="dgs neg" style="height:${c.res < 0 && bot ? -c.res / bot * 100 : 0}%"></span></div><span class="dgl">${MES_AB[+m.slice(5) - 1]}</span></div>`; }).join('')}</div>
    <div class="dgleg"><span><i class="r"></i>Receita bruta</span><span><i class="s"></i>Resultado positivo</span><span><i class="n"></i>Resultado negativo</span><span class="muted">Toque num mês para abrir a DRE dele.</span></div>`;
}
function dreIr(d) { const t = UI.dreTipo || 'm', ref = UI.dreRef || mesDe(isoDia()); UI.dreRef = mesAdd(ref, d * drePer(t, ref).passo); render(); }
function dreHoje() { UI.dreRef = mesDe(isoDia()); render(); }
async function telaFinDre(app) {
  const tipo = UI.dreTipo || 'm', ref = UI.dreRef || mesDe(isoDia()), modo = UI.dreModo || 'res', hoje = mesDe(isoDia());
  const per = drePer(tipo, ref), ant = dreAnt(tipo, ref), c = dreCalc(per.ini, per.fim), a = dreCalc(ant.ini, ant.fim), lt = dreLeituras(c, a);
  const L = dreLinhas(c), LA = dreLinhas(a), mc = c.bruta ? c.res / c.bruta * 100 : null;
  const varC = (v, va) => { const d = v - va; return Math.abs(d) < 0.005 ? '<td class="r mut">—</td>' : `<td class="r ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+ ' : '− '}${brl(Math.abs(d))}</td>`; };
  let tabela;
  if (modo === 'mes') {
    const ms = []; const i0 = tipo === 'm' ? mesAdd(ref, -5) : per.ini, f0 = tipo === 'm' ? ref : per.fim; for (let m = i0; m <= f0; m = mesAdd(m, 1)) ms.push(m);
    const cs = ms.map(m => dreLinhas(dreCalc(m, m)));
    tabela = `<div class="tbw"><table class="ft dre dremes"><thead><tr><th>Descrição</th>${ms.map(m => `<th class="r">${mesCurto(m)}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>
      ${L.map((l, i) => { const vs = cs.map(x => x[i][1]); if (l[2] === 's' && vs.every(v => Math.abs(v) < 0.005)) return ''; const tot = vs.reduce((s, v) => s + v, 0);
        return `<tr class="nl dre-${l[2]}"><td>${l[0]}</td>${vs.map(v => `<td class="r${(l[2] === 'r' || l[2] === 'R') && v < -0.004 ? ' neg' : ''}">${dreV(v)}</td>`).join('')}<td class="r"><b>${dreV(tot)}</b></td></tr>`; }).join('')}
      </tbody></table></div>`;
  } else {
    tabela = `<div class="tbw"><table class="ft dre"><thead><tr><th>Descrição</th><th class="r">Período</th><th class="r">% receita</th><th class="r ca">Anterior</th><th class="r">Variação</th></tr></thead><tbody>
      ${L.map((l, i) => { const [t, v, k] = l, va = LA[i][1]; if (k === 's' && Math.abs(v) < 0.005 && Math.abs(va) < 0.005) return '';
        return `<tr class="nl dre-${k}"><td>${t}</td><td class="r${(k === 'r' || k === 'R') && v < -0.004 ? ' neg' : ''}">${dreV(v)}</td><td class="r mut">${drePct(v, k, c.bruta)}</td><td class="r mut ca">${dreV(va)}</td>${varC(v, va)}</tr>`; }).join('')}
      </tbody></table></div>
      <p class="muted fnota">Anterior: ${ant.rot}. Variação em verde melhora o resultado; em vermelho, piora. Detalhes zerados nos dois períodos ficam ocultos.</p>`;
  }
  const po = c.porObra, tp = k => po.reduce((s, x) => s + x[k], 0);
  app.innerHTML = finTopo('Resultados gerais (DRE)', per.rot, 'dre', `<button class="ico txt-opc" onclick="drePdf()" title="Gerar PDF da DRE">${ICO.doc}<span>PDF</span></button>`) + `
    <div class="drebar">
      <div class="chips" style="margin:0">${Object.entries(DRE_TIPOS).map(([k, t]) => `<button class="chip ${tipo === k ? 'on' : ''}" onclick="UI.dreTipo='${k}';render()">${t}</button>`).join('')}</div>
      <div class="drenav"><button class="btn sm lt" onclick="dreIr(-1)" title="Período anterior">‹</button><b>${per.rot}</b><button class="btn sm lt" onclick="dreIr(1)" ${per.fim >= hoje ? 'disabled' : ''} title="Próximo período">›</button>${per.fim < hoje || per.ini > hoje ? '<button class="btn sm lt" onclick="dreHoje()">Hoje</button>' : ''}</div>
    </div>
    <div class="fk">
      <div class="fkc fh"><small>Resultado do período</small><b>${dreV(c.res)}</b><span>${mc == null ? 'sem notas emitidas no período' : `${pctBR(mc)} da receita bruta`} · anterior ${dreV(a.res)}</span>
        <em class="${c.res >= 0 ? 'ok' : 'nok'}">${c.vazio ? 'Sem movimento' : c.res >= 0 ? '✓ Lucro no período' : '! Prejuízo no período'}</em></div>
      <div class="fkc"><small>Receita bruta</small><b>${brl(c.bruta)}</b><span>${c.nRec} nota(s) emitida(s)</span></div>
      <div class="fkc"><small>Lucro bruto das obras</small><b>${dreV(c.lb)}</b><span>margem bruta ${drePct(c.lb, 'r', c.bruta)}</span></div>
      <div class="fkc"><small>Custos diretos</small><b>${brl(c.tc)}</b><span>${drePct(c.tc, 'g', c.bruta)} da receita</span></div>
      <div class="fkc" onclick="ir('/fin/est')" style="cursor:pointer"><small>Despesas fixas</small><b>${brl(c.td)}</b><span>${drePct(c.td, 'g', c.bruta)} da receita</span></div>
    </div>
    <div class="fgrid">
      <section class="fcard"><header><h3>Demonstração do resultado</h3><div class="chips" style="margin:0">${[['res', 'Resumo'], ['mes', 'Mês a mês']].map(([k, t]) => `<button class="chip ${modo === k ? 'on' : ''}" onclick="UI.dreModo='${k}';render()">${t}</button>`).join('')}</div></header>${tabela}</section>
      <section class="fcard"><header><h3>Leituras do período</h3></header>
        <div class="leit">${lt.map(x => `<div class="lei lei-${x.k}"><i>${{ cr: '▲', at: '!', ok: '✓', in: 'i' }[x.k]}</i><span>${x.txt}</span></div>`).join('')}</div></section>
    </div>
    <section class="fcard"><header><h3>Receita e resultado por mês</h3><span class="muted">12 meses até ${mesCurto(per.fim > hoje ? hoje : per.fim)}</span></header>${dreGrafico(per.fim > hoje ? hoje : per.fim)}</section>
    <section class="fcard"><header><h3>Resultado por obra no período</h3><span class="muted">antes das despesas fixas</span></header>
      ${po.length ? `<div class="tbw"><table class="ft dreob"><thead><tr><th>Obra</th><th class="r">Receita</th><th class="r">Impostos</th><th class="r">Custos diretos</th><th class="r">Resultado</th><th class="r">Margem</th></tr></thead><tbody>
      ${po.map(x => `<tr ${x.o ? `onclick="ir('/fin/obra/${x.o.id}')"` : 'class="nl"'}><td>${x.o ? `<b>${esc(x.o.cod || '')} · ${esc(x.o.nome)}</b><small>${esc(x.o.cliente || '')}</small>` : '<b>Notas sem obra vinculada</b>'}</td><td class="r">${brl(x.rec)}</td><td class="r">${dreV(-x.ded)}</td><td class="r">${dreV(-x.custo)}</td><td class="r ${x.res < -0.004 ? 'neg' : ''}"><b>${dreV(x.res)}</b></td><td class="r">${x.rec ? pctBR(x.res / x.rec * 100) : '—'}</td></tr>`).join('')}
      <tr class="tot"><td>Total das obras</td><td class="r">${brl(tp('rec'))}</td><td class="r">${dreV(-tp('ded'))}</td><td class="r">${dreV(-tp('custo'))}</td><td class="r">${dreV(tp('res'))}</td><td class="r">${tp('rec') ? pctBR(tp('res') / tp('rec') * 100) : '—'}</td></tr></tbody></table></div>`
      : '<p class="muted">Nenhuma obra com nota ou custo neste período.</p>'}
    </section>
    <p class="muted fnota">Como ler: regime de competência. A receita entra pela data de emissão da nota (aba Contas e notas); os custos e despesas, pela data do lançamento. Reembolsos aprovados da equipe entram como custo da obra. Boletos não entram, porque o gasto já foi lançado no centro de custo.</p>
  </div>`;
}
/* ---------- RESULTADO DAS OBRAS EM ANDAMENTO (v3.29.1) · tabela simples, pedido do usuário ----------
   Orçado = valor da obra. Realizado = custos lançados (sem a linha Impostos). Impostos = 15,5% do orçado.
   Resultado parcial = orçado − realizado − impostos. Sem previsão de gastos. */
const RES_IMP = 15.5;
function resObraNum(o, todos) {
  const lo = todos.filter(l => l.oid === o.id), V = obraValor(o), real = soma(lo.filter(l => l.linha !== 'imp')), imp = V * RES_IMP / 100;
  return { o, V, real, imp, res: V - real - imp };
}
async function telaFinRes(app) {
  const todos = finTodos(), xs = obrasProj().filter(o => o.status === 'and').map(o => resObraNum(o, todos)).sort((a, b) => b.V - a.V);
  const T = k => xs.reduce((a, x) => a + x[k], 0), tot = { V: T('V'), real: T('real'), imp: T('imp'), res: T('res') };
  const ng = v => v < -0.004 ? ' neg' : '', pc = (v, b) => b ? pctBR(v / b * 100) : '—', r0 = v => (v < -0.5 ? '− ' : '') + 'R$ ' + Math.abs(Math.round(v)).toLocaleString('pt-BR');
  app.innerHTML = finTopo('Resultado das obras', `Obras em andamento · ${fmtD(isoDia())}`, 'res') + (xs.length ? `
    <div class="fk">
      <div class="fkc fh"><small>Resultado parcial</small><b>${r0(tot.res)}</b><span>${pc(tot.res, tot.V)} do orçado</span></div>
      <div class="fkc"><small>Orçado</small><b>${r0(tot.V)}</b><span>${xs.length} obra(s) em andamento</span></div>
      <div class="fkc"><small>Realizado</small><b>${r0(tot.real)}</b><span>${pc(tot.real, tot.V)} do orçado</span></div>
      <div class="fkc"><small>Impostos (${pctBR(RES_IMP)})</small><b>${r0(tot.imp)}</b><span>previsão sobre o orçado</span></div>
    </div>
    <section class="fcard"><header><h3>Resumo por obra</h3></header>
      <div class="tbw"><table class="ft resob"><thead><tr><th>Obra</th><th class="r">Orçado</th><th class="r">Realizado</th><th class="r">Impostos (${pctBR(RES_IMP)})</th><th class="r">Resultado parcial</th></tr></thead><tbody>
      ${xs.map(x => `<tr onclick="ir('/fin/obra/${x.o.id}')"><td><b>${esc(x.o.cod || '')} · ${esc(x.o.nome)}</b><small>${esc(x.o.cliente || '')}</small></td><td class="r">${brl(x.V)}${obraAditTot(x.o) ? `<small>aditivos ${vSin(obraAditTot(x.o))}</small>` : ''}</td><td class="r">${brl(x.real)}</td><td class="r">${brl(x.imp)}</td><td class="r${ng(x.res)}"><b>${dreV(x.res)}</b><small>${pc(x.res, x.V)}</small></td></tr>`).join('')}
      <tr class="tot"><td>Total das obras em andamento</td><td class="r">${brl(tot.V)}</td><td class="r">${brl(tot.real)}</td><td class="r">${brl(tot.imp)}</td><td class="r${ng(tot.res)}">${dreV(tot.res)}<small>${pc(tot.res, tot.V)}</small></td></tr>
      </tbody></table></div>
      <p class="muted fnota">Orçado: valor da obra com os aditivos. Realizado: gastos já pagos e lançados (reembolsos, adiantamentos e contas pagas incluídos). Impostos: ${pctBR(RES_IMP)} do orçado. Resultado parcial: orçado − realizado − impostos. Toque na obra para ver os lançamentos.</p>
    </section>`
    : `<div class="vazio2"><b>Nenhuma obra em andamento.</b><span>As obras com situação "Em andamento" em Centros de custo aparecem aqui.</span></div>`) + `</div>`;
}
async function drePdf() {
  const tipo = UI.dreTipo || 'm', ref = UI.dreRef || mesDe(isoDia()), per = drePer(tipo, ref), ant = dreAnt(tipo, ref), c = dreCalc(per.ini, per.fim), a = dreCalc(ant.ini, ant.fim);
  const NAVY = '#111143', GOLD = '#B1822A', TX = '#1F2333', MUT = '#6B6E80', LN = '#D9D4C9', FD = '#F5F2EC', VERM = '#B23B3B', VERD = '#2E7D4F';
  const d = new PdfDoc(), M = 34, W = PDF_W - 2 * M, LIM = PDF_H - 50, logo = await rdoLogo(), iLogo = logo ? d.addImg(logo.bytes, logo.w, logo.h) : -1;
  const V = v => dreV(v, '- '), sem = s => String(s).replace(/−/g, '-');
  let y = 0;
  const cab = () => {
    d.nova(); d.ret(0, 0, PDF_W, 66, NAVY); d.ret(0, 66, PDF_W, 3, GOLD);
    let x = M; if (iLogo >= 0) { const h = 30, w = logo.w / logo.h * h; d.img(iLogo, M, 18, w, h); x = M + w + 16; }
    d.txt(x, 31, 'DEMONSTRAÇÃO DE RESULTADO (DRE)', 13, true, '#FFFFFF'); d.txt(x, 47, `${per.rot}  ·  emitido em ${fmtD(isoDia())}`, 9, false, '#CC9A39'); y = 92;
  };
  cab();
  d.txt(M, y, `Período: ${per.rot}`, 9.5, true, NAVY); d.txt(M, y + 14, `Comparado com: ${ant.rot}  ·  regime de competência (notas pela emissão, custos pela data do lançamento)`, 8, false, MUT); y += 30;
  // quadro-resumo
  const kp = [['Receita bruta', brl(c.bruta)], ['Lucro bruto das obras', V(c.lb)], ['Despesas fixas', brl(c.td)], ['Resultado do período', V(c.res)]], kw = W / 4;
  kp.forEach(([t, v], i) => { const x = M + i * kw, ult = i === 3; d.ret(x, y, kw - 6, 40, ult ? NAVY : FD, ult ? null : LN); d.txt(x + 8, y + 14, t.toUpperCase(), 6.5, true, ult ? '#CC9A39' : MUT); d.txt(x + 8, y + 31, v, 11, true, ult ? '#FFFFFF' : NAVY); });
  y += 56;
  const tab = (tit, cols, linhas) => { // linhas: [{cel:[..], k}]
    const xs = cols.reduce((acc, w, i) => (acc.push(i ? acc[i - 1] + cols[i - 1] : M), acc), []);
    const hdr = () => { tit.forEach((t, i) => { d.ret(xs[i], y, cols[i], 20, NAVY); d.txt(i ? xs[i] + cols[i] - 5 : xs[i] + 5, y + 13, t, 7.5, true, '#FFFFFF', i ? 'r' : 'l'); }); y += 20; };
    hdr();
    linhas.forEach(({ cel, k, cor }) => {
      const ls = pdfQuebra(sem(cel[0]), 8.5, k !== 's', cols[0] - (k === 's' ? 22 : 10)), h = Math.max(k === 'R' ? 22 : 18, ls.length * 10.5 + 8);
      if (y + h > LIM) { cab(); hdr(); }
      const bg = k === 'g' ? FD : k === 'R' ? '#E8E9F3' : null; cols.forEach((w, j) => d.ret(xs[j], y, w, h, bg, LN));
      const fs = k === 'R' ? 9.5 : 8.5, b = k !== 's', c0 = k === 's' ? TX : NAVY;
      ls.forEach((t, j) => d.txt(xs[0] + (k === 's' ? 17 : 5), y + 12 + j * 10.5, t, fs, b, c0));
      cel.slice(1).forEach((s, j) => d.txt(xs[j + 1] + cols[j + 1] - 5, y + 12, sem(s), fs, b && j === 0, (cor && cor[j]) || (j === 0 ? c0 : MUT), 'r'));
      y += h;
    });
  };
  const L = dreLinhas(c), LA = dreLinhas(a);
  tab(['Descrição', 'Período', '% receita', 'Anterior', 'Variação'], [W - 320, 90, 60, 90, 80], L.map((l, i) => {
    const [t, v, k] = l, va = LA[i][1], dv = v - va; if (k === 's' && Math.abs(v) < 0.005 && Math.abs(va) < 0.005) return null;
    return { k, cel: [t, V(v), drePct(v, k, c.bruta), V(va), Math.abs(dv) < 0.005 ? '—' : (dv > 0 ? '+ ' : '- ') + brl(Math.abs(dv))], cor: [(k === 'r' || k === 'R') && v < -0.004 ? VERM : null, null, null, dv > 0.004 ? VERD : dv < -0.004 ? VERM : null] };
  }).filter(Boolean));
  if (c.porObra.length) {
    y += 20; if (y + 60 > LIM) cab();
    d.txt(M, y, 'RESULTADO POR OBRA NO PERÍODO (antes das despesas fixas)', 8, true, NAVY); y += 10;
    const po = c.porObra, tp = k => po.reduce((s, x) => s + x[k], 0);
    tab(['Obra', 'Receita', 'Impostos', 'Custos diretos', 'Resultado', 'Margem'], [W - 370, 80, 70, 85, 85, 50], [
      ...po.map(x => ({ k: 's2', cel: [x.o ? `${x.o.cod || ''} · ${x.o.nome}` : 'Notas sem obra vinculada', brl(x.rec), V(-x.ded), V(-x.custo), V(x.res), x.rec ? pctBR(x.res / x.rec * 100) : '—'], cor: [TX, null, null, x.res < -0.004 ? VERM : NAVY, null] })),
      { k: 'R', cel: ['Total das obras', brl(tp('rec')), V(-tp('ded')), V(-tp('custo')), V(tp('res')), tp('rec') ? pctBR(tp('res') / tp('rec') * 100) : '—'], cor: [NAVY, NAVY, NAVY, NAVY, NAVY] }]);
  }
  const lt = dreLeituras(c, a).map(x => x.txt.replace(/<[^>]+>/g, ''));
  if (lt.length) { y += 20; if (y + 40 > LIM) cab(); d.txt(M, y, 'LEITURAS DO PERÍODO', 8, true, NAVY); y += 8;
    lt.forEach(t => { const ls = pdfQuebra(sem('• ' + t), 8.5, false, W - 6); if (y + ls.length * 11.5 + 4 > LIM) cab(); ls.forEach(l => { y += 11.5; d.txt(M, y, l, 8.5, false, TX); }); y += 3; }); }
  d.pgs.forEach((pg, i) => { d.pg = pg; d.linha(M, PDF_H - 34, PDF_W - M, PDF_H - 34, GOLD, 0.8); d.txt(M, PDF_H - 22, 'BRIO ENGENHARIA  ·  documento interno · confidencial', 7, false, MUT); d.txt(PDF_W - M, PDF_H - 22, `DRE · ${per.rot}  ·  Página ${i + 1} de ${d.pgs.length}`, 7, true, NAVY, 'r'); });
  rdoPdfPronto(d.gerar(`DRE - ${per.rot} - Brio Engenharia`), `DRE Brio - ${nomeArq(per.rot)}.pdf`, 0);
}

/* ---------- PAINEL ---------- */
async function telaFinPainel(app) {
  const todos = finTodos(), c = carteira(todos), meta = metaGlobal(), lt = finLeituras(c, todos);
  const mr = +((FIN.metas || {}).resultado || 0), ano = (FIN.metas || {}).ano || new Date().getFullYear();
  const pMeta = c.V ? Math.max(0, Math.min(100, (c.marg || 0) / Math.max(meta, 1) * 100)) : 0;
  const ativos = c.ns.filter(x => x.o.status !== 'con'), ordem = [...c.ns].sort((a, b) => ({ cr: 0, at: 1, in: 2, ok: 3 }[situObra(a.n).k] - { cr: 0, at: 1, in: 2, ok: 3 }[situObra(b.n).k]) || b.n.V - a.n.V);
  app.innerHTML = finTopo('Financeiro', `Painel de resultados · ${fmtD(isoDia())}`, 'painel', `<button class="ico txt-opc gold" onclick="modalLanc()" title="Lançar gasto">${ICO.plus}<span>Lançar gasto</span></button>`) + `
    <div class="fk">
      <div class="fkc fh"><small>Resultado líquido projetado</small><b>${brl0(c.liq)}</b>
        <span>Obras ${brl0(c.res)} − estrutura ${brl0(c.fixoProj)} · margem das obras ${pctBR(c.marg)} (meta ${pctBR(meta, 0)})</span>
        <div class="mt"><span style="width:${pMeta}%"></span><i style="left:100%"></i></div>
        <em class="${c.marg != null && c.marg >= meta ? 'ok' : 'nok'}">${c.marg == null ? 'Cadastre valores das obras' : c.marg >= meta ? `✓ Margem das obras na meta (${ppBR(c.marg - meta)})` : `! Margem das obras ${ppBR(c.marg - meta)} da meta`}</em></div>
      <div class="fkc"><small>Carteira contratada</small><b>${brl0(c.V)}</b><span>${c.ns.length} obra(s) · ${ativos.length} em andamento/negociação</span></div>
      <div class="fkc"><small>Custos das obras</small><b>${brl0(c.R)}</b><span>${c.O ? `${pctBR(c.R / c.O * 100, 0)} do orçado (${brl0(c.O)})` : 'sem orçamento cadastrado'}</span></div>
      <div class="fkc" onclick="ir('/fin/est')" style="cursor:pointer"><small>Custos fixos ${ano}</small><b>${brl0(c.fixoAno)}</b><span>${finEst() ? `projeção no ano ${brl0(c.fixoProj)}${c.orcMensal ? ` · orçamento ${brl0(c.orcMensal)}/mês` : ''}` : '<a href="#/fin/est">criar centro de estrutura</a>'}</span></div>
      <div class="fkc"><small>Meta de resultado ${ano}</small><b>${mr ? brl0(mr) : '—'}</b><span>${mr ? `${pctBR(c.liq / mr * 100, 0)} projetado · ${brl0(c.resRealizado)} realizado nas obras concluídas` : '<a href="javascript:modalMetas()">definir meta</a>'}</span></div>
    </div>
    <div class="fgrid">
      <section class="fcard"><header><h3>Leituras do período</h3><button class="lnk" onclick="modalMetas()">Metas</button></header>
        <div class="leit">${lt.slice(0, 9).map(x => `<${x.link ? `a href="#${x.link}"` : 'div'} class="lei lei-${x.k}"><i>${{ cr: '▲', at: '!', ok: '✓', in: 'i' }[x.k]}</i><span>${x.txt}</span></${x.link ? 'a' : 'div'}>`).join('') || '<p class="muted">Nada a destacar.</p>'}</div></section>
      <section class="fcard"><header><h3>Orçado × realizado por linha</h3><span class="muted">obras ativas e concluídas</span></header>${graficoLinhas(c.orcLinha, c.realLinha)}</section>
    </div>
    <section class="fcard"><header><h3>Obras · centros de custo</h3><button class="lnk" onclick="modalObra()">+ Nova obra</button></header>
      ${c.ns.length ? `<div class="tbw"><table class="ft"><thead><tr><th>Código</th><th>Obra</th><th class="r">Valor</th><th class="r">Orçado</th><th class="r">Realizado</th><th>Consumo × avanço</th><th class="r">Resultado proj.</th><th class="r">Margem</th><th>Situação</th></tr></thead><tbody>
      ${ordem.map(({ o, n }) => `<tr onclick="ir('/fin/obra/${o.id}')"><td class="cod">${esc(o.cod)}</td><td><b>${esc(o.nome)}</b><small>${esc(o.cliente || '')}${o.status !== 'and' ? ` · ${OB_ST[o.status]}` : ''}</small></td><td class="r">${brl0(n.V)}</td><td class="r">${brl0(n.O)}</td><td class="r">${brl0(n.R)}</td><td>${n.O ? barraConsumo(n) : '<span class="muted">—</span>'}</td><td class="r"><b>${brl0(n.resProj)}</b></td><td class="r">${pctBR(n.margProj)}<small>meta ${pctBR(n.meta, 0)}</small></td><td>${situTag(situObra(n))}</td></tr>`).join('')}
      <tr class="tot"><td></td><td>Total da carteira</td><td class="r">${brl0(c.V)}</td><td class="r">${brl0(c.O)}</td><td class="r">${brl0(c.R)}</td><td></td><td class="r">${brl0(c.res)}</td><td class="r">${pctBR(c.marg)}</td><td></td></tr></tbody></table></div>
      <p class="muted fnota">Consumo: barra = % do orçamento já gasto; traço = avanço físico da obra (quando ligada ao acompanhamento). Resultado projetado = valor − maior entre orçado e realizado.</p>` : `<div class="vazio2"><b>Nenhuma obra cadastrada.</b><span>Cadastre a obra com o valor de venda e o orçamento por linha para acompanhar resultado e desvios.</span><button class="btn gold" onclick="modalObra()">${ICO.plus} Cadastrar primeira obra</button></div>`}
    </section>
    <section class="fcard"><header><h3>Custos lançados por mês</h3><span class="muted">últimos 12 meses</span></header>${graficoMeses(todos)}</section>
  </div>`;
}

/* ---------- OBRAS (centros de custo) ---------- */
async function telaFinObras(app) {
  const todos = finTodos(), obs = obrasProj();
  app.innerHTML = finTopo('Centros de custo', `Estrutura + ${obs.length} obra(s)`, 'obras', `<button class="ico txt-opc" onclick="modalObra()" title="Nova obra">${ICO.plus}<span>Nova obra</span></button>`) + `
    ${cardEst(todos)}
    <h2 class="sec">Obras</h2>
    ${obs.length ? `<button class="btn gold obnova2" onclick="modalObra()">${ICO.plus} Nova obra</button>` : ''}
    ${obs.length ? `<div class="obgrid">${obs.map(o => { const n = obraNum(o, todos), s = situObra(n); return `<a class="obc" href="#/fin/obra/${o.id}">
      <div class="obh"><span class="cod">${esc(o.cod)}</span>${situTag(s)}</div><b>${esc(o.nome)}</b><small>${esc([o.cliente, OB_ST[o.status]].filter(Boolean).join(' · '))}</small>
      <div class="obn"><div><small>Valor</small><b>${brl(n.V)}</b></div><div><small>Realizado</small><b>${brl(n.R)}</b></div><div><small>Margem proj.</small><b>${pctBR(n.margProj)}</b></div></div>
      ${n.O ? barraConsumo(n) : '<div class="muted" style="font-size:12.5px">Informe o valor e a meta da obra</div>'}</a>`; }).join('')}
      </div>`
    : `<div class="fcard"><div class="vazio2"><b>Nenhuma obra cadastrada.</b><span>Cada obra vira um centro de custo com código próprio (OB-AAAA-NNN).</span><button class="btn gold" onclick="modalObra()">${ICO.plus} Cadastrar obra</button></div></div>`}
  </div>`;
}
function proxCodigo() {
  const ano = new Date().getFullYear(), n = Math.max(0, ...(FIN.obras || []).map(o => (String(o.cod).match(new RegExp(`^OB-${ano}-(\\d+)$`)) || [])[1] || 0).map(Number));
  return `OB-${ano}-${String(n + 1).padStart(3, '0')}`;
}
/* catálogo de propostas (dados/propostas.json no repositório privado, publicado pelo PC a partir do
   REGISTRO DE PROPOSTAS; só identificação, sem valores) → preenche a proposta pelo nome da obra */
let PROPS = null;
async function propsCarregar() {
  if (PROPS) return PROPS; if (!ghOk()) return [];
  try { const r = await ghLerJson('dados/propostas.json'); PROPS = (r.dados && r.dados.propostas) || []; } catch (e) { return []; }
  return PROPS;
}
const semAc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const PROP_STOP = new Set(['obra', 'obras', 'reforma', 'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'na', 'no', 'nas', 'nos', 'a', 'o', 'para', 'escola', 'unidade', 'servico', 'servicos', 'projeto', 'melhoria', 'melhorias', 'fim', 'ano', 'grupo', 'colegio']);
const dataProp = d => { const m = String(d || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const codProp = p => p.rev && p.rev !== 'R00' ? `${p.cod} ${p.rev}` : p.cod;
function propsSugerir(nome) {
  const tk = [...new Set(semAc(nome).split(/[^a-z0-9]+/).filter(t => t.length >= 2 && !PROP_STOP.has(t)))];
  if (!tk.length || !PROPS || !PROPS.length) return [];
  return PROPS.map(p => {
    const cli = ' ' + semAc(p.cliente).replace(/[^a-z0-9]+/g, ' ') + ' ', resto = ' ' + semAc([p.contratante, p.local, p.obj, p.cat].join(' ')).replace(/[^a-z0-9]+/g, ' ') + ' ';
    let s = 0, nc = 0; tk.forEach(t => { if (cli.includes(' ' + t)) { s += 3; nc++; } else if (resto.includes(' ' + t)) s += 1; });
    if (!nc && s < 2) return null;
    if (nc === tk.length) s += 2;                       // todas as palavras batem com a unidade
    if (/aprov/i.test(p.status)) s += 4; else if (/cancel|recus/i.test(p.status)) s -= 5;
    return { p, s };
  }).filter(x => x && x.s > 0).sort((a, b) => b.s - a.s || dataProp(b.p.data).localeCompare(dataProp(a.p.data)) || String(b.p.rev).localeCompare(String(a.p.rev))).slice(0, 4);
}
let _moPropMan = false, _moNomeT = 0;
// preenche em silêncio só a versão mais recente da proposta que combina com o nome (sem lista de sugestões)
let _moAuto = '';
function moNome() {
  clearTimeout(_moNomeT); _moNomeT = setTimeout(() => {
    const pr = $('#mo-prop'); if (!pr || _moPropMan) return;
    const s = propsSugerir($('#mo-nome').value);
    if (!s.length) { if (_moAuto && pr.value === _moAuto) pr.value = ''; _moAuto = ''; return; }
    const cod = s[0].p.cod;
    const v = PROPS.filter(p => p.cod === cod && !/cancel|recus/i.test(p.status)).sort((a, b) => dataProp(b.data).localeCompare(dataProp(a.data)) || String(b.rev).localeCompare(String(a.rev)))[0] || s[0].p;
    pr.value = _moAuto = codProp(v);
    const cli = $('#mo-cli'); if (cli && !cli.value.trim()) cli.value = v.contratante || '';
  }, 250);
}
/* liga a obra do financeiro à unidade do acompanhamento sozinho, pelo nome (ex.: "Reforma pH Jockey" ↔ "pH Jockey"):
   traz o avanço físico, o alerta de gasto adiantado e os reembolsos aprovados da equipe. Só liga se houver uma única unidade livre. */
function uidPorNome(nome, oid) {
  const n = ' ' + semAc(nome).replace(/[^a-z0-9]+/g, ' ') + ' ', usados = new Set(finObras().filter(x => x.id !== oid && x.uid).map(x => x.uid));
  const c = unidadesOrdenadas().filter(u => !usados.has(u.id) && u.nome && n.includes(' ' + semAc(u.nome).replace(/[^a-z0-9]+/g, ' ').trim() + ' '));
  if (!c.length) return '';
  const max = Math.max(...c.map(u => u.nome.length)), top = c.filter(u => u.nome.length === max); // "Elite Campo Grande 1" vence "Elite Campo Grande"
  return top.length === 1 ? top[0].id : '';
}
/* código da obra nas notas fiscais: sequência CO### (CO008 já foi usado antes do app) */
function proxCodNota() {
  const ns = [...(FIN.obras || []).map(o => o.codNota), ...(FIN.receb || []).map(r => r.codObra)].map(c => (String(c || '').toUpperCase().match(/^CO(\d+)$/) || [])[1]).filter(Boolean).map(Number);
  return 'CO' + String(Math.max(8, ...ns) + 1).padStart(3, '0');
}
const impPadrao = () => { const c = (FIN.obras || []).filter(o => !o.del && o.imp !== '' && o.imp != null).sort((a, b) => (b.criado || 0) - (a.criado || 0))[0]; return c ? +c.imp : ''; };
const pctIn = v => v === '' || v == null ? '' : String(v).replace('.', ',');
let _moAdit = 0;
function modalObra(id) {
  const o = id ? finObra(id) : { cod: proxCodigo(), status: 'and', meta: '', imp: impPadrao(), codNota: proxCodNota() };
  const usados = new Set(finObras().filter(x => x.id !== id && x.uid).map(x => x.uid));
  _moAdit = id ? obraAditTot(o) : 0; _moPropMan = !!o.proposta; _moAuto = '';
  modal(`<div class="modal fm"><h3>${id ? 'Editar obra' : 'Nova obra'} <span class="cod">${esc(o.cod)}</span></h3>
    <label class="f">Nome da obra *</label><input class="i" id="mo-nome" value="${esc(o.nome || '')}" placeholder="Ex.: Reforma pH Jockey" oninput="moNome()">
    <div class="row2"><div><label class="f">Proposta aprovada</label><input class="i" id="mo-prop" value="${esc(o.proposta || '')}" placeholder="preenchida pelo nome" oninput="_moPropMan=!!this.value.trim()"></div>
      <div><label class="f">Cliente / contratante</label><input class="i" id="mo-cli" value="${esc(o.cliente || '')}" placeholder="Ex.: Grupo Salta"></div></div>
    <label class="f">Situação</label><select class="i" id="mo-st">${Object.entries(OB_ST).map(([k, l]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <div class="row2"><div><label class="f">Início</label><input class="i" type="date" id="mo-ini" value="${esc(o.ini || '')}"></div><div><label class="f">Término previsto</label><input class="i" type="date" id="mo-fim" value="${esc(o.fim || '')}"></div></div>
    <div class="fbox"><label class="f" style="margin-top:0">Valor original da obra (venda, sem aditivos) *</label><div class="money"><span>R$</span><input class="i" id="mo-val" inputmode="decimal" value="${valBR(o.valor)}" placeholder="0,00" oninput="moCalc()"></div>
      <div class="row2"><div><label class="f">Meta de resultado líquido (LL %)</label><input class="i" id="mo-meta" inputmode="decimal" value="${pctIn(o.meta)}" placeholder="padrão: ${pctBR(metaGlobal(), 0)}" oninput="moCalc()"></div>
        <div><label class="f">Previsão de impostos (%)</label><input class="i" id="mo-imp" inputmode="decimal" value="${pctIn(o.imp)}" placeholder="Ex.: 13,33" oninput="moCalc()"></div></div>
      <div class="orct" id="mo-calc"></div></div>
    <label class="f">Código da obra nas notas fiscais</label><input class="i" id="mo-cn" value="${esc(o.codNota || '')}" placeholder="CO000">
    <p class="muted fnota" style="margin-top:4px">Gerado automaticamente. O financeiro coloca na descrição da nota (ex.: “Cod. Obra ${esc(o.codNota || 'CO009')}”) e o app reconhece a obra sozinho ao ler a nota.</p>
    <label class="f">Observações</label><textarea class="i" id="mo-obs" style="min-height:60px">${esc(o.obs || '')}</textarea>
    <div class="acts">${id ? `<button class="btn red" onclick="excluirObra('${id}')">Excluir</button>` : ''}${id && !ehFixo(o) && obrasProj().some(x => x.id !== id) ? `<button class="btn lt" onclick="modalUnirObra('${id}')">Unir com outra obra</button>` : ''}<span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="salvarObra('${id || ''}')">Salvar obra</button></div></div>`);
  moCalc(); propsCarregar().then(() => { if ($('#mo-prop')) moNome(); });
}
function moCalc() {
  const el = $('#mo-calc'); if (!el) return;
  const V = numBR($('#mo-val').value) + _moAdit, mt = $('#mo-meta').value.trim(), meta = mt === '' ? metaGlobal() : numBR(mt), imp = numBR($('#mo-imp').value);
  const I = V * imp / 100, L = V * meta / 100, T = V - I - L;
  el.innerHTML = (_moAdit ? `<span>Valor com os aditivos <b>${brl(V)}</b></span>` : '') + `<span>Impostos previstos <b>${brl(I)}</b></span><span>Resultado líquido na meta <b>${brl(L)}</b></span><span>Teto para os custos da obra <b class="${V && T < 0 ? 'neg' : ''}">${V ? brl(T) : '—'}</b></span>`;
}
function salvarObra(id) {
  const nome = $('#mo-nome').value.trim(); if (!nome) return toast('Informe o nome da obra.');
  const mt = $('#mo-meta').value.trim(), ip = $('#mo-imp').value.trim();
  let o = id ? finObra(id) : null; if (!o) { o = { id: novoId(), cod: proxCodigo(), criado: agora() }; FIN.obras.push(o); }
  Object.assign(o, { nome, cliente: $('#mo-cli').value.trim(), proposta: $('#mo-prop').value.trim().toUpperCase(), status: $('#mo-st').value, uid: o.uid || uidPorNome(nome, o.id), ini: $('#mo-ini').value, fim: $('#mo-fim').value, valor: numBR($('#mo-val').value), orc: {}, meta: mt === '' ? '' : numBR(mt), imp: ip === '' ? '' : numBR(ip), codNota: $('#mo-cn').value.trim().toUpperCase(), obs: $('#mo-obs').value.trim(), upd: agora() });
  finSalvar(); fecharModal(); toast(`Obra ${o.cod} salva.`); ir(`/fin/obra/${o.id}`); render();
}
/* v3.28 (pedido do usuário, 15/12/2026): obra cadastrada duas vezes (ex.: "pH Jockey" repetido no filtro dos lançamentos,
   vindo da união de cofres de dois aparelhos). Une as duas: lançamentos, contratos, recebimentos, boletos e os pedidos de
   reembolso/contas da equipe passam para a obra que fica; a repetida é retirada. Nada é apagado. */
function modalUnirObra(id) {
  const o = finObra(id), outras = obrasProj().filter(x => x.id !== id), n = semAc(o.nome || '');
  outras.sort((a, b) => (semAc(b.nome || '') === n) - (semAc(a.nome || '') === n));
  const qt = oid => finLancs().filter(l => l.oid === oid).length;
  modal(`<div class="modal"><h3>Unir obra <span class="cod">${esc(o.cod)}</span></h3>
    <p class="muted">Tudo o que está em <b>${esc(o.cod)} · ${esc(o.nome)}</b> (${qt(id)} lançamento(s), contratos, recebimentos e boletos) passa para a obra escolhida abaixo, e esta sai da lista. Nenhum lançamento é apagado.</p>
    <label class="f">Juntar com</label><select class="i" id="uo-dest">${outras.map(x => `<option value="${x.id}">${esc(x.cod)} · ${esc(x.nome)} — ${qt(x.id)} lançamento(s)</option>`).join('')}</select>
    <div class="acts"><span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="unirObra('${id}', $('#uo-dest').value)">Unir</button></div></div>`);
}
function unirObra(id, dest) {
  const o = finObra(id), d = finObra(dest); if (!o || !d || id === dest) return;
  if (!confirm(`Passar tudo de ${o.cod} para ${d.cod} · ${d.nome} e retirar ${o.cod} da lista?`)) return;
  const t = agora(); let n = 0;
  for (const k of ['lanc', 'contratos', 'receb', 'boletos']) (FIN[k] || []).forEach(x => { if (x.oid === id) { x.oid = dest; x.upd = t; n++; } });
  for (const f of ['uid', 'proposta', 'cliente', 'codNota', 'ini', 'fim', 'valor', 'meta', 'imp']) if ((d[f] === '' || d[f] == null || d[f] === 0) && o[f] !== '' && o[f] != null) d[f] = o[f]; // completa o que faltar na que fica
  if (o.obs && !String(d.obs || '').includes(o.obs)) d.obs = [d.obs, o.obs].filter(Boolean).join('\n');
  if ((o.aditivos || []).length) { let k = Math.max(0, ...obraAdits(d).map(a => a.num || 0)); d.aditivos = [...(d.aditivos || []), ...o.aditivos.map(a => ({ ...a, num: a.del ? a.num : ++k, upd: t }))]; }
  d.upd = t; o.del = true; o.unidaEm = dest; o.upd = t;
  let m = 0; for (const k of ['reembolsos', 'cpag']) (S[k] || []).forEach(r => { if (r.ccId === id) { r.ccId = dest; r.upd = t; m++; } });
  if (m) salvar();
  finSalvar(); fecharModal(); toast(`${o.cod} unida a ${d.cod}: ${n} registro(s) do financeiro${m ? ` e ${m} pedido(s) da equipe` : ''} passaram para ela.`, 4500); ir(`/fin/obra/${dest}`); render();
}
function excluirObra(id) {
  const o = finObra(id), n = finLancs().filter(l => l.oid === id).length;
  if (!confirm(`Excluir a obra ${o.cod}?${n ? ` Os ${n} lançamento(s) dela também serão excluídos.` : ''}`)) return;
  o.del = true; o.upd = agora(); finLancs().filter(l => l.oid === id).forEach(l => { l.del = true; l.upd = agora(); });
  finSalvar(); fecharModal(); ir('/fin/obras');
}

/* ---------- OBRA (detalhe do centro de custo) ---------- */
async function telaFinObra(app, id) {
  const o = finObra(id); if (!o || o.del) return ir('/fin/obras'); if (ehFixo(o)) return telaFinEst(app);
  const n = obraNum(o), s = situObra(n), ls = [...n.lo].sort((a, b) => b.data.localeCompare(a.data));
  app.innerHTML = finTopo(`${o.cod} · ${o.nome}`, [o.cliente, OB_ST[o.status], o.proposta].filter(Boolean).join(' · '), 'obras', `<button class="ico" onclick="modalObra('${id}')">Editar</button><button class="ico" onclick="UI.rf={...(UI.rf||{}),oid:'${id}'};ir('/rel/fin')">${ICO.doc} Relatório</button>`) + `
    <div class="fk">
      <div class="fkc fh"><small>Resultado projetado</small><b>${brl(n.resProj)}</b><span>Margem ${pctBR(n.margProj)} · meta ${pctBR(n.meta, 0)}</span>
        <div class="mt"><span style="width:${n.V ? Math.max(0, Math.min(100, (n.margProj || 0) / Math.max(n.meta, 1) * 100)) : 0}%"></span><i style="left:100%"></i></div><em class="${s.k === 'ok' ? 'ok' : 'nok'}">${s.i} ${s.t}</em></div>
      <div class="fkc"><small>Valor da obra</small><b>${brl(n.V)}</b><span>${obraAdits(o).length ? `Original ${brl(o.valor)} · aditivos ${vSin(obraAditTot(o))}<br>` : ''}${n.porMeta ? `Meta LL ${pctBR(n.meta, 0)} · impostos ${n.imp ? pctBR(n.imp, 2) : 'não informados'}` : `Margem prevista no orçamento ${pctBR(n.margPrev)}`}</span></div>
      <div class="fkc"><small>Custo realizado</small><b>${brl(n.R)}</b><span>${n.O ? `${pctBR(n.consumo, 0)} de ${brl(n.O)} ${n.porMeta ? 'do teto' : 'orçado'}` : n.porMeta ? 'informe o valor da obra' : 'sem orçamento'}${n.aPagar ? ` · ${brl(n.aPagar)} a pagar` : ''}</span></div>
      <div class="fkc"><small>Avanço físico</small><b>${n.av == null ? '—' : pctBR(n.av, 0)}</b><span>${o.uid ? esc(nomeUnidade(o.uid)) : 'fora do acompanhamento de campo'}</span></div>
    </div>
    ${secAditivos(o)}
    ${n.porMeta ? blocoTeto(o, n) : `<div class="fgrid">
      <section class="fcard"><header><h3>Orçado × realizado por linha</h3></header>${graficoLinhas(n.orc, n.real)}</section>
      <section class="fcard"><header><h3>Desvios por linha</h3></header><div class="tbw"><table class="ft"><thead><tr><th>Linha</th><th class="r">Orçado</th><th class="r">Realizado</th><th class="r">Desvio</th><th class="r">%</th></tr></thead><tbody>
        ${Object.entries(LINHAS).map(([k, l]) => { const ob = +n.orc[k] || 0, r = n.real[k], d = r - ob; return `<tr class="nl"><td>${l}</td><td class="r">${brl(ob)}</td><td class="r">${brl(r)}</td><td class="r ${ob && d > 0 ? 'neg' : ''}">${ob || r ? `${d > 0 ? '+' : ''}${brl(d)}` : '—'}</td><td class="r">${ob ? pctBR(r / ob * 100, 0) : '—'}</td></tr>`; }).join('')}
        <tr class="tot nl"><td>Total</td><td class="r">${brl(n.O)}</td><td class="r">${brl(n.R)}</td><td class="r ${n.R > n.O && n.O ? 'neg' : ''}">${n.O ? `${n.R - n.O > 0 ? '+' : ''}${brl(n.R - n.O)}` : '—'}</td><td class="r">${n.O ? pctBR(n.consumo, 0) : '—'}</td></tr></tbody></table></div>
        <p class="muted fnota">Desvio positivo = gastou mais que o orçado na linha. ${o.uid ? 'Reembolsos aprovados da equipe nesta obra entram sozinhos na linha Reembolso.' : ''}</p></section>
    </div>`}
    ${secFatObra(o, n)}
    <section class="fcard"><header><h3>Empreiteiros da obra</h3><button class="lnk" onclick="modalContrato(null,'','${id}')">+ Contrato</button></header>${tabEmpObra(id)}</section>
    <section class="fcard"><header><h3>Lançamentos da obra (${ls.length})</h3><button class="lnk" onclick="modalLanc(null,'${id}')">+ Lançar gasto</button></header>${tabelaLanc(ls, false)}</section>
  </div>`;
}

/* obra sem orçamento por linha: teto de custos = venda − resultado líquido da meta (impostos previstos dentro do teto) */
function blocoTeto(o, n) {
  const L = n.V * n.meta / 100, ri = n.real.imp || 0, rd = n.R - ri, sal = n.O - n.R;
  const lin = (t, v, cls = '') => `<tr class="nl ${cls}"><td>${t}</td><td class="r">${v}</td></tr>`;
  const cmp = (t, prev, real) => `<tr class="nl"><td>${t}</td><td class="r">${prev ? brl(prev) : '—'}</td><td class="r">${brl(real)}</td><td class="r ${prev && real > prev + 0.005 ? 'neg' : ''}">${prev ? pctBR(real / prev * 100, 0) : '—'}</td></tr>`;
  return `<div class="fgrid">
    <section class="fcard"><header><h3>Teto de custos para a meta</h3></header><div class="tbw"><table class="ft"><tbody>
      ${obraAdits(o).length ? lin('Valor original', brl(o.valor)) + lin('(+) Aditivos', vSin(obraAditTot(o))) : ''}${lin(obraAdits(o).length ? '(=) Valor atualizado da obra' : 'Valor da obra (venda)', brl(n.V))}
      ${lin(`(−) Impostos previstos${n.imp ? ` · ${pctBR(n.imp, 2)}` : ''}`, n.imp ? brl(n.impPrev) : '<span class="muted">não informados</span>')}
      ${lin(`(−) Resultado líquido da meta · ${pctBR(n.meta, 0)}`, brl(L))}
      ${lin('(=) Teto de custos diretos', brl(n.tetoDir), 'tot')}</tbody></table></div>
      <p class="muted fnota">Sem orçamento por linha: a obra fecha na meta enquanto os custos diretos ficarem abaixo de ${brl0(n.tetoDir)} e os impostos dentro do previsto.</p></section>
    <section class="fcard"><header><h3>Previsto × realizado</h3></header><div class="tbw"><table class="ft"><thead><tr><th></th><th class="r">Previsto</th><th class="r">Realizado</th><th class="r">%</th></tr></thead><tbody>
      ${cmp('Custos diretos', n.tetoDir, rd)}${cmp('Impostos', n.impPrev, ri)}
      <tr class="tot nl"><td>Total</td><td class="r">${brl(n.O)}</td><td class="r">${brl(n.R)}</td><td class="r ${n.R > n.O + 0.005 ? 'neg' : ''}">${n.O ? pctBR(n.consumo, 0) : '—'}</td></tr></tbody></table></div>
      <p class="fnota"><b class="${sal < 0 ? 'neg' : ''}">${sal >= 0 ? `Saldo disponível: ${brl(sal)}` : `Acima do teto: ${brl(-sal)}`}</b></p>
      ${n.R ? `<h4 class="muted" style="margin:14px 0 6px;font-size:12.5px">Realizado por linha</h4>${graficoLinhas(n.orc, n.real)}` : ''}
      ${o.uid ? '<p class="muted fnota">Reembolsos aprovados da equipe nesta obra entram sozinhos na linha Reembolso.</p>' : ''}</section>
  </div>`;
}

/* ---------- LANÇAMENTOS ---------- */
function tabelaLanc(ls, comObra = true) {
  if (!ls.length) return '<p class="muted">Nenhum lançamento.</p>';
  return `<div class="tbw"><table class="ft fl"><thead><tr><th>Data</th>${comObra ? '<th>Centro de custo</th>' : ''}<th>Linha</th><th>Descrição</th><th>Fornecedor</th><th class="r">Valor</th><th></th></tr></thead><tbody>
    ${ls.map(l => { const o = finObra(l.oid); return `<tr ${l.auto ? `class="auto" title="${l.auto === 'cp' ? 'Conta paga' : 'Solicitação paga'} — vem automático (Solicitações / Contas a pagar). Toque para ver o pedido ou trocar a linha." onclick="${l.auto === 'cp' ? 'cpVer' : 'verReembolso'}('${esc(l.id.slice(3))}')"` : `onclick="modalLanc('${l.id}')"`}><td class="nw">${fmtD(l.data)}</td>${comObra ? `<td><span class="cod">${esc(o ? o.cod : '—')}</span> ${esc(o ? o.nome : 'Definir a obra')}</td>` : ''}<td><span class="ltag">${nomeLinha(l.linha)}</span></td><td>${esc(l.desc || '')}${l.doc ? `<small>Doc. ${esc(l.doc)}</small>` : ''}</td><td>${esc(l.forn || '')}</td><td class="r nw"><b>${brl(l.valor)}</b></td><td class="nw">${l.auto ? `<span class="pg1">pago</span><small style="display:block;color:#6b6e80">via ${l.auto === 'cp' ? 'contas a pagar' : 'solicitações'}</small>` : l.pago ? '<span class="pg1">pago</span>' : '<span class="pg2">a pagar</span>'}</td></tr>`; }).join('')}
    <tr class="tot"><td colspan="${comObra ? 5 : 4}">Total · ${ls.length} lançamento(s)</td><td class="r nw">${brl(soma(ls))}</td><td></td></tr></tbody></table></div>`;
}
async function telaFinLanc(app) {
  const F = UI.fl || (UI.fl = { mes: '', oid: '', linha: '', q: '', sit: '' });
  const todos = finTodos().sort((a, b) => b.data.localeCompare(a.data) || (b.upd || 0) - (a.upd || 0));
  const meses = [...new Set(todos.map(l => mesDe(l.data)))].sort().reverse(), q = F.q.toLowerCase();
  const ls = todos.filter(l => (!F.mes || mesDe(l.data) === F.mes) && (!F.oid || l.oid === F.oid) && (!F.linha || l.linha === F.linha) && (!F.sit || (F.sit === 'ap' ? !l.pago : l.pago)) && (!q || `${l.desc} ${l.forn} ${l.doc}`.toLowerCase().includes(q)));
  app.innerHTML = finTopo('Lançamentos', 'Gastos por centro de custo e linha de orçamento', 'lanc', `<button class="ico txt-opc gold" onclick="modalLanc()" title="Lançar gasto">${ICO.plus}<span>Lançar gasto</span></button>`) + `
    <div class="ffil">
      <select class="i" onchange="UI.fl.mes=this.value;render()"><option value="">Todos os meses</option>${meses.map(m => `<option value="${m}" ${F.mes === m ? 'selected' : ''}>${nomeMes(m)}</option>`).join('')}</select>
      <select class="i" onchange="UI.fl.oid=this.value;render()"><option value="">Todas as obras</option>${finObras().map(o => `<option value="${o.id}" ${F.oid === o.id ? 'selected' : ''}>${esc(o.cod)} · ${esc(o.nome)}</option>`).join('')}</select>
      <select class="i" onchange="UI.fl.linha=this.value;render()"><option value="">Todas as linhas</option><optgroup label="Obras">${Object.entries(LINHAS).map(([k, l]) => `<option value="${k}" ${F.linha === k ? 'selected' : ''}>${l}</option>`).join('')}</optgroup><optgroup label="Custos fixos">${Object.entries(LINHAS_FIXO).map(([k, l]) => `<option value="${k}" ${F.linha === k ? 'selected' : ''}>${l}</option>`).join('')}</optgroup></select>
      <select class="i" onchange="UI.fl.sit=this.value;render()"><option value="">Pagos e a pagar</option><option value="pg" ${F.sit === 'pg' ? 'selected' : ''}>Pagos</option><option value="ap" ${F.sit === 'ap' ? 'selected' : ''}>A pagar</option></select>
      <input class="i" placeholder="Buscar descrição, fornecedor, nota…" value="${esc(F.q)}" onchange="UI.fl.q=this.value;render()">
    </div>
    <div class="lsum">${Object.entries(F.oid === EST_ID ? LINHAS_FIXO : LINHAS).map(([k, l]) => `<button class="${F.linha === k ? 'on' : ''}" onclick="UI.fl.linha=UI.fl.linha==='${k}'?'':'${k}';render()"><small>${l}</small><b>${brl0(soma(ls.filter(x => x.linha === k)))}</b></button>`).join('')}${F.oid || !finEst() ? '' : `<button onclick="UI.fl.oid='${EST_ID}';UI.fl.linha='';render()"><small>Custos fixos</small><b>${brl0(soma(ls.filter(x => x.oid === EST_ID)))}</b></button>`}<div class="tt"><small>Total filtrado</small><b>${brl0(soma(ls))}</b></div></div>
    <section class="fcard">${todos.length ? tabelaLanc(ls) : `<div class="vazio2"><b>Nenhum gasto lançado ainda.</b><span>Toque em “Lançar gasto”: data, obra, linha e valor. Leva 10 segundos.</span>${finObras().length ? `<button class="btn gold" onclick="modalLanc()">${ICO.plus} Lançar gasto</button>` : `<button class="btn gold" onclick="modalObra()">${ICO.plus} Cadastrar uma obra primeiro</button>`}</div>`}</section>
  </div>`;
}
let _lcLinha = 'mat', _lcPago = true, _lcNota = null;
function lcChips(oid) {
  const L = linhasDe(finObra(oid)); if (!L[_lcLinha]) _lcLinha = Object.keys(L)[0];
  return Object.entries(L).map(([k, t]) => `<button class="chip ${_lcLinha === k ? 'on' : ''}" data-k="${k}" onclick="_lcLinha='${k}';$$('.lcl .chip').forEach(b=>b.classList.toggle('on',b.dataset.k==='${k}'))">${t}</button>`).join('');
}
function lcObraMudou() { $('.lcl').innerHTML = lcChips($('#lc-obra').value); lcDica(); }
const pessoaPorNome = nome => { const n = String(nome || '').trim().toLowerCase(); return n ? finPessoas().find(p => p.nome.toLowerCase() === n) : null; };
const pessoaPorDoc = doc => { const d = String(doc || '').replace(/\D/g, ''); return d ? finPessoas().find(p => String(p.doc || '').replace(/\D/g, '') === d) : null; };
function lcDica() {
  const el = $('#lc-dica'); if (!el) return; const nome = $('#lc-forn').value.trim(), p = pessoaPorNome(nome), oid = $('#lc-obra').value;
  const nv = $('#lc-novo');
  if (!p) {
    if (!nome && nv) nv.innerHTML = '';
    if (_lcNota && _lcNota.prestDoc) { el.innerHTML = nome ? '<span class="muted">Fornecedor novo: será cadastrado com o CNPJ da nota.</span>' : ''; return; }
    el.innerHTML = !nome ? ($('#lc-fsel') && $('#lc-fsel').value === '__novo' ? '<span class="muted">Digite o nome do fornecedor novo.</span>' : '<span class="muted">Escolha o fornecedor na lista. Se não estiver, use a última opção: “Outro / fornecedor novo”.</span>')
      : nv && nv.innerHTML ? `<span class="muted">Novo cadastro: <b>${esc(nome)}</b> será salvo junto com o lançamento.</span>`
      : `<span class="muted">Não está no cadastro.</span> <button type="button" class="lnk" onclick="lcNovoForn()">+ Cadastrar “${esc(nome)}”</button>`;
    return;
  }
  if (nv) nv.innerHTML = '';
  const c = finContratos().find(k => k.pid === p.id && k.oid === oid);
  el.innerHTML = `<b>${PES_T[p.tipo]}</b>${p.pix ? ` · PIX <code>${esc(p.pix)}</code>` : ''}${p.tipo === 'emp' ? (c ? ` · contrato ${brl(c.valor)} · pago ${brl(pagoDe(c))} · <b>saldo ${brl((+c.valor || 0) - pagoDe(c))}</b>` : oid ? ' · sem contrato nesta obra' : '') : ''}`;
}
/* v3.30.2: lista suspensa de fornecedor reaproveitável (no iPhone o <datalist> não abre lista). Mantém o input #<pref>-forn,
   que é o que as funções de salvar leem; a última opção libera digitar um nome novo. */
function fornSel(pref, atual, nomes, extra = '') {
  const n = [...new Set((nomes || []).filter(Boolean).map(x => String(x).trim()))].sort((a, b) => a.localeCompare(b, 'pt')), tem = !atual || n.includes(atual);
  return `<select class="i" id="${pref}-fsel" onchange="fornSelMudou('${pref}')" ${extra}><option value="">Escolha na lista…</option>${n.map(x => `<option ${x === atual ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="__novo" ${tem ? '' : 'selected'}>+ Outro / fornecedor novo (digitar)</option></select>
    <input class="i" id="${pref}-forn" value="${esc(atual || '')}" maxlength="120" placeholder="Nome do fornecedor" style="margin-top:6px;${tem ? 'display:none' : ''}" ${extra}>`;
}
function fornSelMudou(pref) { const s = $('#' + pref + '-fsel'), i = $('#' + pref + '-forn'); if (!s || !i) return; if (s.value === '__novo') { i.style.display = ''; if ([...s.options].some(o => o.value === i.value)) i.value = ''; i.focus(); } else { i.style.display = 'none'; i.value = s.value; } }
function fornSelSync(pref) { const s = $('#' + pref + '-fsel'), i = $('#' + pref + '-forn'); if (!s || !i || !i.value.trim()) return; const v = i.value.trim(); if ([...s.options].some(o => o.value === v && v !== '__novo')) { s.value = v; i.style.display = 'none'; } else { s.value = '__novo'; i.style.display = ''; } }
function lcFornSel(v) {
  const inp = $('#lc-forn'); if (!inp) return;
  if (v === '__novo') { inp.style.display = ''; if (pessoaPorNome(inp.value.trim())) inp.value = ''; inp.focus(); }
  else { inp.style.display = 'none'; inp.value = v ? ((finPessoa(v) || {}).nome || '') : ''; const nv = $('#lc-novo'); if (nv) nv.innerHTML = ''; }
  lcDica();
}
function lcNovoForn() { // cadastro rápido sem sair do lançamento: salvo junto com o gasto
  const nv = $('#lc-novo'); if (!nv) return;
  nv.innerHTML = `<div class="fbox lcnovo"><b>Novo cadastro</b>
    <div class="row2"><div><label class="f">Tipo</label><select class="i" id="lc-nf-tipo">${Object.entries(PES_T).map(([k, l]) => `<option value="${k}" ${k === 'forn' ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div><label class="f">CPF / CNPJ</label><input class="i" id="lc-nf-doc" data-mask="doc" inputmode="numeric" placeholder="00.000.000/0000-00"></div></div>
    <div class="row2"><div><label class="f">Telefone</label><input class="i" id="lc-nf-tel" data-mask="tel" inputmode="tel" placeholder="(21) 99999-9999"></div>
      <div><label class="f">E-mail</label><input class="i" id="lc-nf-mail" type="email" autocapitalize="off" placeholder="opcional"></div></div>
    <button type="button" class="lnk" onclick="$('#lc-novo').innerHTML='';lcDica()">Cancelar cadastro</button></div>`;
  lcDica(); const d = $('#lc-nf-doc'); if (d) d.focus();
}
function lcSit(pago) { _lcPago = pago; $$('.lcp .chip').forEach((b, i) => b.classList.toggle('on', i === (pago ? 0 : 1))); }
function lcBoleto(v) {
  const b = lerBoleto(v), el = $('#lc-bdica'); if (!el) return;
  if (!String(v || '').replace(/\D/g, '')) { el.textContent = ''; return; }
  if (!b) { el.innerHTML = '<span class="muted">Cole os 47 números da linha digitável (ou 48 de conta de consumo).</span>'; return; }
  if (b.valor) $('#lc-val').value = valBR(b.valor); if (b.venc) $('#lc-venc').value = b.venc;
  el.innerHTML = `✓ Boleto lido: <b>${b.valor ? brl(b.valor) : 'valor não informado'}</b>${b.venc ? ` · vence <b>${fmtD(b.venc)}</b>` : ' · informe o vencimento'}`;
}
function modalLanc(id, oid, pre = {}) {
  if (!finObras().length) { toast('Cadastre uma obra (centro de custo) primeiro.'); return modalObra(); }
  const nt = _lcNota = pre.nota || null, dup = nt && nt.dups && nt.dups[0];
  const fornNota = nt ? (pessoaPorDoc(nt.prestDoc) || {}).nome || nt.prest : '';
  const oidNota = nt ? sugerirObra(nt) : '';
  const l = id ? (FIN.lanc || []).find(x => x.id === id) : { data: (nt && nt.emis) || isoDia(), oid: oid || oidNota || (nt ? '' : UI.ultOid) || '', linha: pre.linha || (oid === EST_ID ? 'esc' : UI.ultLinha) || 'mat', pago: pre.pago !== false, forn: pre.pid ? (finPessoa(pre.pid) || {}).nome : fornNota, valor: nt ? nt.valor : '', desc: nt ? String(nt.desc || nt.servico || '').slice(0, 140) : '', doc: nt && nt.num ? `NF ${nt.num}` : '', venc: dup ? dup.venc : '' };
  _lcLinha = l.linha; _lcPago = l.pago !== false;
  const est = finEst(), obs = obrasProj().filter(o => o.status !== 'can' || o.id === l.oid);
  const nomes = [...new Set([...finPessoas().map(p => p.nome), ...finLancs().map(x => x.forn)].filter(Boolean))].slice(0, 200);
  modal(`<div class="modal fm"><h3>${id ? 'Editar lançamento' : nt ? 'Nota recebida' : 'Lançar gasto'}</h3>
    ${nt ? `<div class="lido">✓ Lido da nota${nt.num ? ` nº ${esc(nt.num)}` : ''} de <b>${esc(nt.prest || '')}</b>${nt.dups && nt.dups.length > 1 ? ` · ${nt.dups.length} parcelas: serão lançadas separadas, cada uma com seu vencimento` : ''}. Confira, escolha a obra e a linha.</div>${sugestaoHtml(nt, oidNota)}` : id ? '' : `<div class="lcimp"><button class="btn sm lt" onclick="$('#nf-file').click()">${ICO.doc} Ler nota fiscal (PDF/XML)</button>${inputNota('pag')}</div>`}
    <div class="row2"><div><label class="f">Data</label><input class="i" type="date" id="lc-data" value="${esc(l.data)}"></div>
      <div><label class="f">Valor</label><div class="money"><span>R$</span><input class="i" id="lc-val" inputmode="decimal" value="${valBR(l.valor)}" placeholder="0,00"></div></div></div>
    <label class="f">Centro de custo</label><select class="i" id="lc-obra" onchange="lcObraMudou()"><option value="">Escolha…</option>${est ? `<optgroup label="Estrutura (custos fixos)"><option value="${EST_ID}" ${l.oid === EST_ID ? 'selected' : ''}>${esc(est.cod)} · ${esc(est.nome)}</option></optgroup>` : ''}<optgroup label="Obras">${obs.map(o => `<option value="${o.id}" ${l.oid === o.id ? 'selected' : ''}>${esc(o.cod)} · ${esc(o.nome)}</option>`).join('')}</optgroup></select>
    <label class="f">Linha de orçamento</label><div class="chips lcl">${lcChips(l.oid)}</div>
    <label class="f">Descrição</label><input class="i" id="lc-desc" value="${esc(l.desc || '')}" placeholder="Ex.: Tinta acrílica 18 L · 2ª medição pintura · aluguel do escritório">
    <div class="row2"><div><label class="f">Fornecedor / empreiteiro</label>${(() => { const pSel = l.forn ? pessoaPorNome(l.forn) : null, outro = !!(l.forn && !pSel); /* v3.30.1: lista suspensa de verdade (no iPhone o datalist não abre lista) */
        return `<select class="i" id="lc-fsel" onchange="lcFornSel(this.value)"><option value="">Escolha na lista…</option>${Object.entries(PES_T).map(([t, lb]) => { const ps = finPessoas(t); return ps.length ? `<optgroup label="${esc(lb)}">${ps.map(p => `<option value="${esc(p.id)}" ${pSel && pSel.id === p.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</optgroup>` : ''; }).join('')}<option value="__novo" ${outro ? 'selected' : ''}>+ Outro / fornecedor novo (digitar)</option></select>
        <input class="i" id="lc-forn" value="${esc(l.forn || '')}" oninput="lcDica()" placeholder="Nome do fornecedor novo" style="margin-top:6px;${outro ? '' : 'display:none'}">`; })()}</div>
      <div><label class="f">Nota / documento (opcional)</label><input class="i" id="lc-doc" value="${esc(l.doc || '')}" placeholder="NF 1234"></div></div>
    <div class="lcd" id="lc-dica"></div><div id="lc-novo"></div>
    <label class="f">Situação</label><div class="chips lcp"><button class="chip ${_lcPago ? 'on' : ''}" onclick="lcSit(true)">Pago</button><button class="chip ${!_lcPago ? 'on' : ''}" onclick="lcSit(false)">A pagar</button></div>
    <div class="acts">${id ? `<button class="btn red" onclick="excluirLanc('${id}')">Excluir</button>` : ''}<span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button>${id || nt ? '' : '<button class="btn lt" onclick="salvarLanc(\'\',true)">Salvar e lançar outro</button>'}<button class="btn gold" onclick="salvarLanc('${id || ''}')">Salvar</button></div></div>`);
  setTimeout(() => { lcDica(); const v = $('#lc-val'); if (v && AP === 'pc' && !id) v.focus(); }, 50);
}
function salvarLanc(id, outro) {
  const valor = numBR($('#lc-val').value), oid = $('#lc-obra').value, data = $('#lc-data').value;
  if (!data) return toast('Informe a data.'); if (!oid) return toast('Escolha o centro de custo.'); if (!(valor > 0)) return toast('Informe o valor.');
  const venc = '', bol = '';
  let forn = $('#lc-forn').value.trim(), p = pessoaPorNome(forn);
  if (!p && forn && $('#lc-nf-tipo')) { p = { id: novoId(), tipo: $('#lc-nf-tipo').value, nome: forn, doc: fmtDoc($('#lc-nf-doc').value), tel: $('#lc-nf-tel').value.trim(), email: $('#lc-nf-mail').value.trim(), pix: '', esp: '', obs: 'Cadastrado ao lançar um gasto', criado: agora(), upd: agora() }; FIN.pessoas = FIN.pessoas || []; FIN.pessoas.push(p); }
  if (!p && _lcNota && forn && _lcNota.prestDoc) { p = { id: novoId(), tipo: 'forn', nome: forn, doc: fmtDoc(_lcNota.prestDoc), pix: '', tel: '', esp: '', obs: 'Cadastrado a partir de nota fiscal', criado: agora(), upd: agora() }; FIN.pessoas = FIN.pessoas || []; FIN.pessoas.push(p); }
  const base = { data, oid, linha: _lcLinha, desc: $('#lc-desc').value.trim(), forn: p ? p.nome : forn, pid: p ? p.id : '', doc: $('#lc-doc').value.trim(), pago: _lcPago, bol, upd: agora() };
  const dups = null;
  let l;
  if (dups) dups.forEach((d, i) => { l = { id: novoId(), criado: agora(), por: CFG.nome || '', ...base, valor: d.valor, venc: d.venc, desc: `${base.desc} · parcela ${i + 1}/${dups.length}`.trim() }; FIN.lanc.push(l); });
  else { l = id ? FIN.lanc.find(x => x.id === id) : null; if (!l) { l = { id: novoId(), criado: agora(), por: CFG.nome || '' }; FIN.lanc.push(l); } Object.assign(l, base, { valor, venc }); }
  _lcNota = null; UI.ultOid = oid; if (oid !== EST_ID) UI.ultLinha = _lcLinha; finSalvar(); setTimeout(finAgendarAvisos, 800);
  const o = finObra(oid), c = p ? finContratos().find(k => k.pid === p.id && k.oid === oid) : null;
  let msg = `Lançado em ${o.cod} · ${nomeLinha(_lcLinha)}: ${brl(valor)}${venc ? ` · vence ${fmtD(venc)}` : ''}`;
  if (dups) msg = `${dups.length} parcelas lançadas a pagar, cada uma com seu vencimento.`;
  else if (c) msg = `Pagamento de ${p.nome} lançado. Saldo do contrato: ${brl((+c.valor || 0) - pagoDe(c))}.`;
  else if (!ehFixo(o)) { const n = obraNum(o), orc = +n.orc[_lcLinha] || 0; if (orc && n.real[_lcLinha] > orc) msg = `Lançado. Atenção: ${nomeLinha(_lcLinha)} de ${o.cod} passou do orçado (${pctBR(n.real[_lcLinha] / orc * 100, 0)}).`; }
  const oferta = c && _lcPago && !id && !outro; if (!oferta) toast(msg, 3500); fecharModal(); render(); if (outro) setTimeout(() => modalLanc(null, oid), 80);
  else if (oferta) setTimeout(() => ofertaEnvio(p.id, oid, l.id), 120);
}
function excluirLanc(id) { if (!confirm('Excluir este lançamento?')) return; const l = FIN.lanc.find(x => x.id === id); l.del = true; l.upd = agora(); finSalvar(); fecharModal(); render(); }

/* ---------- ESTRUTURA (custos fixos da Brio) ---------- */
async function telaFinEst(app) {
  const est = finEst();
  if (!est) { app.innerHTML = finTopo('Estrutura · custos fixos', 'Centro de custo dos custos fixos da Brio', 'obras') + `<section class="fcard"><div class="vazio2"><b>Centro de custo de estrutura</b><span>Reúne os custos fixos da Brio que não pertencem a uma obra: escritório, veículos, pessoal CLT, pró-labore, contabilidade, sistemas… Com ele o painel passa a mostrar o resultado líquido da empresa.</span><button class="btn gold" onclick="modalEst()">${ICO.plus} Criar centro de estrutura</button></div></section></div>`; return; }
  const todos = finTodos(), lo = todos.filter(l => l.oid === EST_ID), hoje = isoDia(), m0 = mesDe(hoje), ano = hoje.slice(0, 4), mesesDec = +hoje.slice(5, 7);
  const orc = est.orc || {}, orcM = Object.values(orc).reduce((a, v) => a + (+v || 0), 0), mn = nomeMes(m0).split(' ')[0];
  const mes = k => soma(lo.filter(l => mesDe(l.data) === m0 && (!k || l.linha === k))), noAno = k => soma(lo.filter(l => String(l.data).startsWith(ano) && (!k || l.linha === k)));
  const ls = [...lo].sort((a, b) => b.data.localeCompare(a.data)), mm = mes();
  app.innerHTML = finTopo(est.nome, `${est.cod} · custos fixos da Brio`, 'obras', `<button class="ico txt-opc" onclick="modalEst()" title="Editar">✎<span>Editar</span></button><button class="ico txt-opc" onclick="UI.rf={...(UI.rf||{}),oid:'${EST_ID}'};ir('/rel/fin')" title="Relatório">${ICO.doc}<span>Relatório</span></button>`) + `
    <div class="fk">
      <div class="fkc fh"><small>Custos fixos em ${mn}</small><b>${brl0(mm)}</b><span>${orcM ? `orçamento ${brl0(orcM)}/mês` : 'sem orçamento mensal'}</span>${orcM ? `<div class="mt"><span style="width:${Math.min(100, mm / orcM * 100)}%"></span><i style="left:100%"></i></div><em class="${mm <= orcM ? 'ok' : 'nok'}">${mm <= orcM ? `✓ ${pctBR(mm / orcM * 100, 0)} do orçamento` : `▲ ${brl0(mm - orcM)} acima do orçamento`}</em>` : ''}</div>
      <div class="fkc"><small>No ano (${ano})</small><b>${brl0(noAno())}</b><span>média ${brl0(noAno() / mesesDec)}/mês</span></div>
      <div class="fkc"><small>Orçamento no ano</small><b>${brl0(orcM * 12)}</b><span>${orcM ? `${pctBR(noAno() / (orcM * mesesDec) * 100, 0)} do orçado até ${mn}` : '—'}</span></div>
      <div class="fkc"><small>Previsto no ano</small><b>${brl0(carteira(todos).fixoProj)}</b><span>realizado + orçamento dos meses que faltam</span></div>
      <div class="fkc"><small>A pagar</small><b>${brl0(soma(lo.filter(l => !l.pago)))}</b><span>lançamentos em aberto</span></div>
    </div>
    <div class="fgrid">
      <section class="fcard"><header><h3>${mn} × orçamento mensal</h3></header>${graficoLinhas(orc, Object.fromEntries(Object.keys(LINHAS_FIXO).map(k => [k, mes(k)])), LINHAS_FIXO)}</section>
      <section class="fcard"><header><h3>Por linha</h3></header><div class="tbw"><table class="ft"><thead><tr><th>Linha</th><th class="r">Orç./mês</th><th class="r">${mn}</th><th class="r">Desvio</th><th class="r">No ano</th></tr></thead><tbody>
        ${Object.entries(LINHAS_FIXO).map(([k, l]) => { const ob = +orc[k] || 0, r = mes(k), d = r - ob; return `<tr class="nl"><td>${l}</td><td class="r">${brl(ob)}</td><td class="r">${brl(r)}</td><td class="r ${ob && d > 0 ? 'neg' : ''}">${r ? `${d > 0 ? '+' : ''}${brl(d)}` : '—'}</td><td class="r">${brl(noAno(k))}</td></tr>`; }).join('')}
        <tr class="tot nl"><td>Total</td><td class="r">${brl(orcM)}</td><td class="r">${brl(mm)}</td><td class="r ${orcM && mm > orcM ? 'neg' : ''}">${orcM ? `${mm - orcM > 0 ? '+' : ''}${brl(mm - orcM)}` : '—'}</td><td class="r">${brl(noAno())}</td></tr></tbody></table></div></section>
    </div>
    <section class="fcard"><header><h3>Custos fixos por mês</h3><span class="muted">últimos 12 meses</span></header>${graficoMeses(lo)}</section>
    <section class="fcard"><header><h3>Lançamentos (${ls.length})</h3><button class="lnk" onclick="modalLanc(null,'${EST_ID}')">+ Lançar custo fixo</button></header>${tabelaLanc(ls, false)}</section>
  </div>`;
}
function modalEst() {
  const e = finEst() || { nome: 'Estrutura Brio · custos fixos', orc: {} };
  modal(`<div class="modal fm"><h3>Centro de custo de estrutura <span class="cod">EST-BRIO</span></h3>
    <p class="muted" style="margin-top:0">Custos fixos da Brio que não pertencem a uma obra. O nome pode ser trocado quando quiser.</p>
    <label class="f">Nome do centro de custo</label><input class="i" id="me-nome" value="${esc(e.nome)}">
    <div class="fbox"><label class="f" style="margin-top:0">Orçamento mensal por linha</label>
      <div class="orcg">${Object.entries(LINHAS_FIXO).map(([k, l]) => `<div><small>${l}</small><div class="money"><span>R$</span><input class="i me-orc" data-k="${k}" inputmode="decimal" value="${valBR((e.orc || {})[k])}" placeholder="0,00" oninput="meCalc()"></div></div>`).join('')}</div><div class="orct" id="me-calc"></div></div>
    <div class="acts"><span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="salvarEst()">Salvar</button></div></div>`);
  meCalc();
}
function meCalc() { const t = $$('.me-orc').reduce((a, i) => a + numBR(i.value), 0); $('#me-calc').innerHTML = `<span>Por mês <b>${brl(t)}</b></span><span>No ano <b>${brl(t * 12)}</b></span>`; }
function salvarEst() {
  let e = (FIN.obras || []).find(x => x.id === EST_ID); if (!e) { e = { id: EST_ID, cod: 'EST-BRIO', tipo: 'fixo', status: 'and', criado: agora() }; FIN.obras.push(e); }
  const orc = {}; $$('.me-orc').forEach(i => { orc[i.dataset.k] = numBR(i.value); });
  Object.assign(e, { nome: $('#me-nome').value.trim() || 'Estrutura Brio · custos fixos', orc, del: false, upd: agora() });
  finSalvar(); fecharModal(); ir('/fin/est'); render(); toast('Centro de estrutura salvo.');
}

/* ---------- CADASTROS: empreiteiros e fornecedores ---------- */
const pagoDe = c => soma(pagosContrato(c).filter(l => l.pago));
function resumoEmp(pid) { const cs = finContratos().filter(c => c.pid === pid), V = soma(cs), P = cs.reduce((a, c) => a + pagoDe(c), 0); return { cs, V, P, S: V - P }; }
function copiar(txt) { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Chave PIX copiada.'), () => prompt('Copie a chave PIX:', txt)); }
const fmtDoc = s => { const d = String(s || '').replace(/\D/g, ''); return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : String(s || '').trim(); };
const pixHtml = p => p.pix ? `<div class="pix"><span>PIX</span><code>${esc(p.pix)}</code><button data-pix="${esc(p.pix)}" onclick="event.stopPropagation();copiar(this.dataset.pix)">copiar</button></div>` : '<div class="muted" style="font-size:12.5px">PIX não cadastrado</div>';
function cardPessoa(p) {
  const r = p.tipo === 'emp' ? resumoEmp(p.id) : null, gasto = soma(finLancs().filter(l => l.pid === p.id));
  return `<div class="obc pes" onclick="${p.tipo === 'emp' ? `ir('/fin/emp/${p.id}')` : `modalPessoa('${p.id}')`}">
    <div class="obh"><span class="cod">${PES_T[p.tipo].toUpperCase()}</span>${p.esp ? `<span class="muted" style="font-size:12.5px">${esc(p.esp)}</span>` : ''}</div>
    <b>${esc(p.nome)}</b><small>${esc(p.doc ? fmtDoc(p.doc) : 'sem CPF/CNPJ')}${p.tel ? ` · ${esc(MASCARAS.tel(p.tel))}` : ''}</small>${p.email ? `<small class="pmail">${esc(p.email)}</small>` : ''}${pixHtml(p)}
    ${r ? `<div class="obn"><div><small>Contratado</small><b>${brl(r.V)}</b></div><div><small>Pago</small><b>${brl(r.P)}</b></div><div><small>A receber</small><b>${brl(r.S)}</b></div></div>${r.V ? `<div class="cons"><span style="width:${Math.min(100, r.P / r.V * 100)}%"></span></div>` : ''}` : `<div class="obn"><div><small>Total lançado</small><b>${brl(gasto)}</b></div></div>`}</div>`;
}
async function telaFinCad(app) {
  const tab = UI.cadTab || 'emp', q = (UI.cadQ || '').toLowerCase(), vis = finPessoas(tab).filter(p => !q || `${p.nome} ${p.doc} ${String(p.doc || '').replace(/\D/g, '')} ${p.pix} ${p.esp} ${p.email || ''} ${p.tel || ''}`.toLowerCase().includes(q));
  app.innerHTML = finTopo('Empreiteiros e fornecedores', 'Cadastro com CPF/CNPJ e PIX', 'cad', `<button class="ico txt-opc" onclick="modalPessoa(null,'${tab}')" title="Novo cadastro">${ICO.plus}<span>${tab === 'emp' ? 'Novo empreiteiro' : 'Novo fornecedor'}</span></button>`) + `
    <div class="chips">${[['emp', `Empreiteiros (${finPessoas('emp').length})`], ['forn', `Fornecedores (${finPessoas('forn').length})`]].map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" onclick="UI.cadTab='${k}';render()">${l}</button>`).join('')}
      <input class="i cadq" placeholder="Buscar nome, CNPJ, PIX…" value="${esc(UI.cadQ || '')}" onchange="UI.cadQ=this.value;render()"></div>
    ${vis.length ? `<div class="obgrid">${vis.map(cardPessoa).join('')}</div>` : `<section class="fcard"><div class="vazio2"><b>${tab === 'emp' ? 'Nenhum empreiteiro cadastrado.' : 'Nenhum fornecedor cadastrado.'}</b><span>${tab === 'emp' ? 'Cadastre nome, CPF/CNPJ e PIX. Depois registre o contrato dele em cada obra e acompanhe pagamentos e saldo a receber.' : 'Nome, CNPJ e PIX. Ao lançar um gasto, o fornecedor aparece para escolher.'}</span><button class="btn gold" onclick="modalPessoa(null,'${tab}')">${ICO.plus} Cadastrar</button></div></section>`}
  </div>`;
}
function modalPessoa(id, tipo) {
  const p = id ? finPessoa(id) : { tipo: tipo || 'forn' };
  modal(`<div class="modal fm"><h3>${id ? 'Editar cadastro' : 'Novo cadastro'}</h3>
    <div class="chips mpt">${Object.entries(PES_T).map(([k, l]) => `<button class="chip ${p.tipo === k ? 'on' : ''}" data-k="${k}" onclick="$$('.mpt .chip').forEach(b=>b.classList.toggle('on',b===this))">${l}</button>`).join('')}</div>
    <label class="f">Nome / razão social *</label><input class="i" id="mp-nome" value="${esc(p.nome || '')}">
    <div class="row2"><div><label class="f">CPF / CNPJ</label><input class="i" id="mp-doc" data-mask="doc" value="${esc(p.doc ? MASCARAS.doc(p.doc) : '')}" inputmode="numeric" placeholder="00.000.000/0000-00" onblur="this.value=fmtDoc(this.value)"></div>
      <div><label class="f">Chave PIX</label><input class="i" id="mp-pix" value="${esc(p.pix || '')}" autocapitalize="off" placeholder="CPF, CNPJ, e-mail, celular ou aleatória"></div></div>
    <div class="row2"><div><label class="f">Telefone (opcional)</label><input class="i" id="mp-tel" data-mask="tel" value="${esc(p.tel ? MASCARAS.tel(p.tel) : '')}" inputmode="tel" placeholder="(21) 99999-9999"></div>
      <div><label class="f">E-mail (opcional)</label><input class="i" id="mp-mail" type="email" autocapitalize="off" value="${esc(p.email || '')}" placeholder="contato@empresa.com.br"></div></div>
    <label class="f">Nome do responsável (opcional)</label><input class="i" id="mp-resp" value="${esc(p.resp || '')}" placeholder="Pessoa de contato no fornecedor">
    <label class="f">Especialidade / ramo (opcional)</label><input class="i" id="mp-esp" value="${esc(p.esp || '')}" placeholder="Ex.: pintura, elétrica, material">
    <label class="f">Observações</label><textarea class="i" id="mp-obs" style="min-height:56px">${esc(p.obs || '')}</textarea>
    <div class="acts">${id ? `<button class="btn red" onclick="excluirPessoa('${id}')">Excluir</button>` : ''}<span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="salvarPessoa('${id || ''}')">Salvar</button></div></div>`);
}
function salvarPessoa(id) {
  const nome = $('#mp-nome').value.trim(); if (!nome) return toast('Informe o nome.');
  const on = $('.mpt .chip.on'), tipo = on ? on.dataset.k : 'forn';
  if (finPessoas().some(x => x.id !== id && x.nome.toLowerCase() === nome.toLowerCase())) return toast('Já existe um cadastro com esse nome.');
  let p = id ? finPessoa(id) : null; if (!p) { p = { id: novoId(), criado: agora() }; FIN.pessoas = FIN.pessoas || []; FIN.pessoas.push(p); }
  Object.assign(p, { tipo, nome, doc: fmtDoc($('#mp-doc').value), pix: $('#mp-pix').value.trim(), tel: $('#mp-tel').value.trim(), email: $('#mp-mail').value.trim(), resp: $('#mp-resp').value.trim(), esp: $('#mp-esp').value.trim(), obs: $('#mp-obs').value.trim(), upd: agora() });
  finSalvar(); fecharModal(); toast(`${PES_T[tipo]} salvo.`); render();
}
function excluirPessoa(id) {
  const p = finPessoa(id); if (!confirm(`Excluir o cadastro de ${p.nome}? Os lançamentos já feitos continuam.`)) return;
  p.del = true; p.upd = agora(); finContratos().filter(c => c.pid === id).forEach(c => { c.del = true; c.upd = agora(); });
  finSalvar(); fecharModal(); if (location.hash.includes('/emp/')) ir('/fin/cad'); render();
}

/* ---------- EMPREITEIRO: contratos por obra, pagamentos e saldo ---------- */
async function telaFinEmp(app, pid) {
  const p = finPessoa(pid); if (!p || p.del) return ir('/fin/cad');
  const r = resumoEmp(pid), todosP = finLancs().filter(l => l.pid === pid), avulsos = todosP.filter(l => !r.cs.some(c => c.oid === l.oid));
  app.innerHTML = finTopo(p.nome, [PES_T[p.tipo], p.esp, p.doc].filter(Boolean).join(' · '), 'cad', `<button class="ico" onclick="modalPessoa('${pid}')">Editar</button><button class="ico" onclick="compartilharExtrato('${pid}')" title="Enviar extrato pelo WhatsApp">WhatsApp</button><button class="ico" onclick="UI.re={oid:''};ir('/rel/emp/${pid}')">${ICO.doc} Extrato</button>`) + `
    <div class="fk">
      <div class="fkc fh"><small>A receber (saldo dos contratos)</small><b>${brl0(r.S)}</b><span>Pago ${brl0(r.P)} de ${brl0(r.V)} contratado</span>${r.V ? `<div class="mt"><span style="width:${Math.min(100, r.P / r.V * 100)}%"></span></div><em class="ok">${pctBR(r.P / r.V * 100, 0)} pago</em>` : ''}</div>
      <div class="fkc"><small>Obras</small><b>${r.cs.length}</b><span>${r.cs.length ? r.cs.map(c => esc((finObra(c.oid) || {}).cod || '')).join(' · ') : 'nenhum contrato'}</span></div>
      <div class="fkc"><small>Total contratado</small><b>${brl0(r.V)}</b><span>todas as obras</span></div>
      <div class="fkc"><small>Total pago</small><b>${brl0(r.P)}</b><span>${todosP.filter(l => l.pago).length} pagamento(s)${todosP.some(l => !l.pago) ? ` · ${brl0(soma(todosP.filter(l => !l.pago)))} programado` : ''}</span></div>
      <div class="fkc"><small>Chave PIX</small><b class="pixb">${esc(p.pix || '—')}</b>${p.pix ? `<span><a href="javascript:void 0" data-pix="${esc(p.pix)}" onclick="copiar(this.dataset.pix)">copiar chave</a></span>` : ''}</div>
    </div>
    <section class="fcard"><header><h3>Contratos por obra</h3><button class="lnk" onclick="modalContrato(null,'${pid}')">+ Novo contrato</button></header>
      ${r.cs.length ? r.cs.map(c => blocoContrato(c, pid)).join('') : `<div class="vazio2"><b>Nenhum contrato.</b><span>Registre o valor combinado com ${esc(p.nome)} em cada obra. Os pagamentos lançados para ele nessa obra abatem o saldo.</span><button class="btn gold" onclick="modalContrato(null,'${pid}')">${ICO.plus} Novo contrato</button></div>`}
    </section>
    ${avulsos.length ? `<section class="fcard"><header><h3>Pagamentos sem contrato</h3></header>${tabelaLanc(avulsos)}</section>` : ''}
  </div>`;
}
function blocoContrato(c, pid) {
  const o = finObra(c.oid), ps = pagosContrato(c), pg = pagoDe(c), sd = (+c.valor || 0) - pg;
  return `<div class="ctr"><div class="ctrh"><div><span class="cod">${esc(o ? o.cod : '—')}</span> <b>${esc(o ? o.nome : 'obra excluída')}</b><small>${esc(c.escopo || 'sem escopo descrito')}${c.data ? ` · contrato de ${fmtD(c.data)}` : ''}</small></div>
    <div class="ctrv"><span>Contrato <b>${brl(c.valor)}</b></span><span>Pago <b>${brl(pg)}</b></span><span class="${sd < 0 ? 'neg' : ''}">${sd < 0 ? 'Pago a mais' : 'A receber'} <b>${brl(Math.abs(sd))}</b></span></div></div>
    <div class="cons"><span class="${sd < 0 ? 'est' : ''}" style="width:${c.valor ? Math.min(100, pg / c.valor * 100) : 0}%"></span></div>
    ${ps.length ? `<div class="tbw"><table class="ft fl" style="margin-top:8px"><tbody>${ps.map(l => `<tr onclick="modalLanc('${l.id}')"><td class="nw">${fmtD(l.data)}</td><td>${esc(l.desc || 'Pagamento')}</td><td>${l.pago ? '<span class="pg1">pago</span>' : '<span class="pg2">programado</span>'}</td><td class="r nw"><b>${brl(l.valor)}</b></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted" style="margin:8px 0 0">Nenhum pagamento ainda.</p>'}
    <div class="acts">${pid ? `<button class="btn sm gold" onclick="modalLanc(null,'${c.oid}',{pid:'${pid}',linha:'mo'})">${ICO.plus} Registrar pagamento</button>` : ''}<button class="btn sm lt" onclick="modalContrato('${c.id}')">Editar contrato</button><button class="btn sm lt" onclick="UI.re={oid:'${c.oid}'};ir('/rel/emp/${c.pid}')">${ICO.doc} Extrato (PDF)</button></div></div>`;
}
function modalContrato(id, pid, oid) {
  const c = id ? (FIN.contratos || []).find(x => x.id === id) : { pid: pid || '', oid: oid || '', data: isoDia() }, p = c.pid ? finPessoa(c.pid) : null;
  if (!p && !finPessoas('emp').length) { toast('Cadastre o empreiteiro primeiro.'); return modalPessoa(null, 'emp'); }
  modal(`<div class="modal fm"><h3>${id ? 'Editar contrato' : 'Novo contrato de empreiteiro'}</h3>
    ${p ? `<div class="muted">${esc(p.nome)}</div>` : `<label class="f">Empreiteiro</label><select class="i" id="mc-pes"><option value="">Escolha…</option>${finPessoas('emp').map(x => `<option value="${x.id}">${esc(x.nome)}</option>`).join('')}</select>`}
    <label class="f">Obra</label><select class="i" id="mc-obra"><option value="">Escolha a obra…</option>${obrasProj().filter(o => o.status !== 'can' || o.id === c.oid).map(o => `<option value="${o.id}" ${c.oid === o.id ? 'selected' : ''}>${esc(o.cod)} · ${esc(o.nome)}</option>`).join('')}</select>
    <label class="f">Escopo do serviço</label><input class="i" id="mc-esc" value="${esc(c.escopo || '')}" placeholder="Ex.: pintura das salas e corredores">
    <div class="row2"><div><label class="f">Valor do contrato</label><div class="money"><span>R$</span><input class="i" id="mc-val" inputmode="decimal" value="${valBR(c.valor)}" placeholder="0,00"></div></div>
      <div><label class="f">Data do contrato</label><input class="i" type="date" id="mc-data" value="${esc(c.data || '')}"></div></div>
    <label class="f">Observações (ex.: aditivos)</label><textarea class="i" id="mc-obs" style="min-height:56px">${esc(c.obs || '')}</textarea>
    <div class="acts">${id ? `<button class="btn red" onclick="excluirContrato('${id}')">Excluir</button>` : ''}<span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="salvarContrato('${id || ''}','${c.pid || ''}')">Salvar contrato</button></div></div>`);
}
function salvarContrato(id, pid) {
  pid = pid || ($('#mc-pes') || {}).value; const oid = $('#mc-obra').value, valor = numBR($('#mc-val').value);
  if (!pid) return toast('Escolha o empreiteiro.'); if (!oid) return toast('Escolha a obra.'); if (!(valor > 0)) return toast('Informe o valor do contrato.');
  if (finContratos().some(x => x.id !== id && x.pid === pid && x.oid === oid)) return toast('Já existe contrato deste empreiteiro nesta obra: edite o existente (aditivo).', 4000);
  let c = id ? FIN.contratos.find(x => x.id === id) : null; if (!c) { c = { id: novoId(), pid, criado: agora() }; FIN.contratos = FIN.contratos || []; FIN.contratos.push(c); }
  Object.assign(c, { oid, valor, escopo: $('#mc-esc').value.trim(), data: $('#mc-data').value, obs: $('#mc-obs').value.trim(), upd: agora() });
  finSalvar(); fecharModal(); render(); toast('Contrato salvo.');
}
function excluirContrato(id) { if (!confirm('Excluir este contrato? Os pagamentos lançados continuam.')) return; const c = FIN.contratos.find(x => x.id === id); c.del = true; c.upd = agora(); finSalvar(); fecharModal(); render(); }

function cardEst(todos) {
  const est = finEst();
  if (!est) return `<button class="obc estc nova" onclick="modalEst()"><b>+ Criar centro de custo de estrutura</b><small>Para os custos fixos da Brio: escritório, carro da empresa, pessoal CLT, pró-labore, contabilidade…</small></button>`;
  const lo = todos.filter(l => l.oid === EST_ID), m0 = mesDe(isoDia()), mE = soma(lo.filter(l => mesDe(l.data) === m0)), oE = Object.values(est.orc || {}).reduce((a, v) => a + (+v || 0), 0);
  return `<a class="obc estc" href="#/fin/est"><div class="obh"><span class="cod">${esc(est.cod)}</span><span class="muted" style="font-size:12.5px">Custos fixos</span></div><b>${esc(est.nome)}</b><small>Escritório, veículos, pessoal, pró-labore, serviços…</small>
    <div class="obn"><div><small>Este mês</small><b>${brl(mE)}</b></div><div><small>Orçamento/mês</small><b>${brl(oE)}</b></div><div><small>No ano</small><b>${brl(soma(lo.filter(l => String(l.data).startsWith(m0.slice(0, 4)))))}</b></div></div>
    ${oE ? `<div class="cons"><span class="${mE > oE ? 'est' : ''}" style="width:${Math.min(100, mE / oE * 100)}%"></span></div>` : ''}</a>`;
}
function tabEmpObra(id) {
  const cs = finContratos().filter(c => c.oid === id); if (!cs.length) return '<p class="muted">Nenhum contrato de empreiteiro nesta obra.</p>';
  const V = soma(cs), P = cs.reduce((a, c) => a + pagoDe(c), 0);
  return `<div class="tbw"><table class="ft"><thead><tr><th>Empreiteiro</th><th>Escopo</th><th class="r">Contrato</th><th class="r">Pago</th><th class="r">A receber</th></tr></thead><tbody>
    ${cs.map(c => { const p = finPessoa(c.pid) || {}, pg = pagoDe(c); return `<tr onclick="ir('/fin/emp/${c.pid}')" style="cursor:pointer"><td><b>${esc(p.nome || '—')}</b></td><td>${esc(c.escopo || '')}</td><td class="r">${brl(c.valor)}</td><td class="r">${brl(pg)}</td><td class="r"><b>${brl((+c.valor || 0) - pg)}</b></td></tr>`; }).join('')}
    <tr class="tot"><td colspan="2">Total</td><td class="r">${brl(V)}</td><td class="r">${brl(P)}</td><td class="r">${brl(V - P)}</td></tr></tbody></table></div>`;
}
function relFixo(lsFix) {
  if (!lsFix.length) return ''; const orc = (finEst() || {}).orc || {};
  return `<div class="rsec">Estrutura · custos fixos no período</div><table class="rt"><thead><tr><th>Linha</th><th class="r">Orçamento mensal</th><th class="r">No período</th></tr></thead><tbody>
    ${Object.entries(LINHAS_FIXO).map(([k, l]) => `<tr><td>${l}</td><td class="r">${brl(orc[k])}</td><td class="r">${brl(soma(lsFix.filter(x => x.linha === k)))}</td></tr>`).join('')}
    <tr class="tot"><td><b>Total</b></td><td class="r"><b>${brl(Object.values(orc).reduce((a, v) => a + (+v || 0), 0))}</b></td><td class="r"><b>${brl(soma(lsFix))}</b></td></tr></tbody></table>`;
}

/* ---------- EXTRATO EM IMAGEM para WhatsApp (gerado no aparelho, nada sai sem o usuário compartilhar) ---------- */
function carregaImg(src) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
async function imagemExtrato(pid, oidFoco, lidFoco) {
  const p = finPessoa(pid), cs = finContratos().filter(c => c.pid === pid && (!oidFoco || c.oid === oidFoco));
  const W = 1080, P = 64, NAVY = '#111143', GOLD = '#B1822A', MUT = '#6b6e80', LINE = '#e4e2da';
  const blocos = cs.map(c => ({ c, o: finObra(c.oid), ps: pagosContrato(c).filter(l => l.pago), pg: pagoDe(c) }));
  let H = 560 + 120; blocos.forEach(b => { H += 250 + Math.max(1, b.ps.length) * 54; }); H += 150;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); if (!g.roundRect) g.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  const F = (w, s) => `${w} ${s}px Arial, Helvetica, sans-serif`;
  const tx = (t, x, y, f, cor = NAVY, al = 'left') => { g.font = f; g.fillStyle = cor; g.textAlign = al; g.fillText(t, x, y); };
  const corta = (t, f, max) => { g.font = f; if (g.measureText(t).width <= max) return t; while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; };
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  // cabeçalho
  g.fillStyle = NAVY; g.fillRect(0, 0, W, 190); g.fillStyle = GOLD; g.fillRect(0, 190, W, 6);
  const logo = await carregaImg('logo-branco.png'); if (logo) { const h = 86, w = logo.width * h / logo.height; g.drawImage(logo, P, 52, w, h); } else tx('BRIO ENGENHARIA', P, 112, F('bold', 44), '#fff');
  tx('EXTRATO DO EMPREITEIRO', W - P, 92, F('bold', 32), '#CC9A39', 'right'); tx(`Situação em ${fmtD(isoDia())}`, W - P, 136, F('', 26), '#d9d9e6', 'right');
  let y = 270;
  tx(corta(p.nome, F('bold', 46), W - 2 * P), P, y, F('bold', 46)); y += 44;
  tx(corta([p.doc, p.esp].filter(Boolean).join(' · ') || ' ', F('', 26), W - 2 * P), P, y, F('', 26), MUT); y += 40;
  if (p.pix) { tx(corta(`PIX: ${p.pix}`, F('bold', 26), W - 2 * P), P, y, F('bold', 26), '#1f6b40'); y += 20; }
  // resumo
  const V = soma(cs), Pg = blocos.reduce((a, b) => a + b.pg, 0); y += 30;
  const bw = (W - 2 * P - 40) / 3, box = (i, rot, val, dest) => { const x = P + i * (bw + 20); g.fillStyle = dest ? NAVY : '#f6f5f1'; g.beginPath(); g.roundRect(x, y, bw, 130, 14); g.fill(); tx(rot, x + 24, y + 44, F('bold', 21), dest ? '#CC9A39' : MUT); tx(brl(val), x + 24, y + 98, F('bold', 36), dest ? '#fff' : NAVY); };
  box(0, 'SALDO A RECEBER', V - Pg, true); box(1, 'CONTRATADO', V); box(2, 'RECEBIDO', Pg); y += 130 + 60;
  // uma seção por obra
  blocos.forEach(({ c, o, ps, pg }) => {
    g.fillStyle = NAVY; g.fillRect(P, y, 8, 44); tx(corta(o ? `${o.cod} · ${o.nome}` : 'Obra', F('bold', 30), W - 2 * P - 30), P + 24, y + 33, F('bold', 30)); y += 78;
    tx(corta(`${c.escopo ? c.escopo + ' · ' : ''}Contrato ${brl(c.valor)}`, F('', 25), W - 2 * P), P, y, F('', 25), MUT); y += 30;
    g.fillStyle = LINE; g.fillRect(P, y, W - 2 * P, 2); y += 46;
    if (!ps.length) { tx('Nenhum pagamento até o momento.', P, y, F('', 26), MUT); y += 54; }
    ps.forEach(l => {
      const foco = l.id === lidFoco; if (foco) { g.fillStyle = '#fbf4e4'; g.fillRect(P - 12, y - 36, W - 2 * P + 24, 52); }
      tx(fmtD(l.data), P, y, F(foco ? 'bold' : '', 26)); tx(corta(l.desc || 'Pagamento', F(foco ? 'bold' : '', 26), 470), P + 170, y, F(foco ? 'bold' : '', 26));
      tx(brl(l.valor), W - P, y, F('bold', 26), NAVY, 'right'); y += 54;
    });
    g.fillStyle = LINE; g.fillRect(P, y - 30, W - 2 * P, 2);
    tx('Recebido nesta obra', P, y + 10, F('', 26), MUT); tx(brl(pg), W - P, y + 10, F('bold', 26), NAVY, 'right'); y += 50;
    tx('Saldo a receber nesta obra', P, y + 10, F('bold', 28)); tx(brl((+c.valor || 0) - pg), W - P, y + 10, F('bold', 30), GOLD, 'right'); y += 90;
  });
  g.fillStyle = NAVY; g.fillRect(0, H - 90, W, 90); tx(`BRIO ENGENHARIA · ${CONTATO}`, W / 2, H - 38, F('', 22), '#d9d9e6', 'center');
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
function textoExtrato(pid, oidFoco, lidFoco) {
  const p = finPessoa(pid), cs = finContratos().filter(c => c.pid === pid && (!oidFoco || c.oid === oidFoco)), l0 = lidFoco ? FIN.lanc.find(x => x.id === lidFoco) : null;
  const ls = [`*BRIO ENGENHARIA · Extrato de pagamentos*`, `${p.nome} · ${fmtD(isoDia())}`, ''];
  if (l0) ls.push(`✅ Pagamento de ${fmtD(l0.data)}: *${brl(l0.valor)}*${l0.desc ? ` (${l0.desc})` : ''}`, '');
  cs.forEach(c => { const o = finObra(c.oid), pg = pagoDe(c); ls.push(`*${o ? `${o.cod} · ${o.nome}` : 'Obra'}*`, `Contrato: ${brl(c.valor)}`, ...pagosContrato(c).filter(l => l.pago).map(l => `• ${fmtD(l.data)} — ${brl(l.valor)}`), `Recebido: ${brl(pg)}`, `*Saldo a receber: ${brl((+c.valor || 0) - pg)}*`, ''); });
  return ls.join('\n').trim();
}
async function compartilharExtrato(pid, oidFoco = '', lidFoco = '') {
  const p = finPessoa(pid); if (!p) return;
  toast('Gerando o extrato…');
  const blob = await imagemExtrato(pid, oidFoco, lidFoco), nome = `Extrato Brio - ${p.nome} - ${isoDia()}.png`.replace(/[\\/:*?"<>|]/g, '');
  const file = new File([blob], nome, { type: 'image/png' }), txt = textoExtrato(pid, oidFoco, lidFoco);
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `Extrato de pagamentos · ${p.nome}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  // computador / sem compartilhamento: baixa a imagem e abre o WhatsApp com o texto
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  const tel = String(p.tel || '').replace(/\D/g, ''), num = tel ? (tel.length <= 11 ? '55' + tel : tel) : '';
  window.open(`https://wa.me/${num}?text=${encodeURIComponent(txt)}`, '_blank');
  toast('Imagem salva. Anexe no WhatsApp junto com a mensagem.', 4500);
}
function ofertaEnvio(pid, oid, lid) {
  const p = finPessoa(pid);
  const k = finContratos().find(x => x.pid === pid && x.oid === oid), sd = k ? (+k.valor || 0) - pagoDe(k) : 0;
  modal(`<div class="modal fm"><h3>Pagamento registrado</h3>${k ? `<p class="muted" style="margin-top:0">Saldo do contrato nesta obra: <b>${brl(sd)}</b></p>` : ''}<p>Enviar o extrato atualizado para <b>${esc(p.nome)}</b> pelo WhatsApp?</p>
    <p class="muted" style="margin-top:0">Vai uma imagem com o pagamento de hoje em destaque, e todas as obras dele, cada uma separada: contrato, pagamentos e quanto falta receber.</p>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Agora não</button><span style="flex:1"></span><button class="btn gold" onclick="fecharModal();compartilharExtrato('${pid}','','${lid}')">Enviar extrato no WhatsApp</button></div></div>`);
}

/* ---------- EXTRATO DO EMPREITEIRO (ticket para enviar a ele) — cada obra em bloco separado ---------- */
async function relEmp(app, pid) {
  if (!finAberto()) { ir('/fin'); return; }
  const p = finPessoa(pid); if (!p) return ir('/fin/cad');
  const F = UI.re || (UI.re = { oid: '' }), todosC = finContratos().filter(c => c.pid === pid), cs = todosC.filter(c => !F.oid || c.oid === F.oid);
  const V = soma(cs), P = cs.reduce((a, c) => a + pagoDe(c), 0);
  document.title = `BRIO - Extrato - ${p.nome}`;
  app.innerHTML = relBarra(`/fin/emp/${pid}`, `<button class="btn sm gold" onclick="compartilharExtrato('${pid}')">Enviar no WhatsApp</button><select onchange="UI.re.oid=this.value;render()"><option value="">Todas as obras</option>${todosC.map(c => { const o = finObra(c.oid); return `<option value="${c.oid}" ${F.oid === c.oid ? 'selected' : ''}>${esc(o ? `${o.cod} · ${o.nome}` : '—')}</option>`; }).join('')}</select>`) + `
  <div class="rel"><div class="pg">${relTopo('EXTRATO DO EMPREITEIRO', 'Contrato, pagamentos e saldo a receber')}<div class="pg-in">
    <div class="rtitle">${esc(p.nome)}</div><div class="rsub">${[p.doc, p.pix ? `PIX ${p.pix}` : '', p.esp].filter(Boolean).map(esc).join(' · ')} · situação em ${fmtD(isoDia())}</div>
    <div class="rk"><div class="d"><b>${brl(V - P)}</b><small>Saldo a receber</small></div><div><b>${brl(V)}</b><small>Valor contratado</small></div><div><b>${brl(P)}</b><small>Total recebido</small></div><div><b>${cs.length}</b><small>Obra(s)</small></div><div><b>${V ? pctBR(P / V * 100, 0) : '—'}</b><small>Recebido do contrato</small></div></div>
    ${cs.length ? cs.map(c => { const o = finObra(c.oid), ps = pagosContrato(c), pg = pagoDe(c); let ac = 0; return `<div class="rsec">${esc(o ? `${o.cod} · ${o.nome}` : 'Obra')}</div>
      <p style="margin:0 0 2mm;font-size:9pt">${c.escopo ? `<b>Serviço:</b> ${esc(c.escopo)} · ` : ''}<b>Valor do contrato:</b> ${brl(c.valor)}${c.data ? ` · contratado em ${fmtD(c.data)}` : ''}</p>
      <table class="rt"><thead><tr><th>Data</th><th>Descrição</th><th class="c">Situação</th><th class="r">Valor</th><th class="r">Recebido acumulado</th><th class="r">Saldo a receber</th></tr></thead><tbody>
      ${ps.length ? ps.map(l => { if (l.pago) ac += +l.valor || 0; return `<tr><td style="white-space:nowrap">${fmtD(l.data)}</td><td>${esc(l.desc || 'Pagamento')}</td><td class="c">${l.pago ? 'Pago' : 'Programado'}</td><td class="r" style="white-space:nowrap">${brl(l.valor)}</td><td class="r" style="white-space:nowrap">${brl(ac)}</td><td class="r" style="white-space:nowrap">${brl((+c.valor || 0) - ac)}</td></tr>`; }).join('') : '<tr><td colspan="6" style="color:#6b6e80">Nenhum pagamento até o momento.</td></tr>'}
      <tr class="tot"><td colspan="3"><b>Total recebido nesta obra</b></td><td class="r"><b>${brl(pg)}</b></td><td class="r">saldo a receber</td><td class="r"><b>${brl((+c.valor || 0) - pg)}</b></td></tr></tbody></table>`; }).join('') : '<p style="color:#6b6e80">Nenhum contrato registrado.</p>'}
    <div class="rass rass2"><div>${esc(p.nome)}<br><span style="color:#6b6e80;font-size:8pt">Empreiteiro · confere os valores recebidos acima</span></div><div>${assinHtml()}${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Brio Engenharia</span></div></div>
  </div>${relRodape('Extrato do empreiteiro')}</div></div>`;
}

/* ================= NOTAS FISCAIS, BOLETOS, CONTAS A PAGAR E A RECEBER ================= */
/* Tudo é lido no próprio aparelho: nenhuma nota ou boleto é enviado a serviço externo. */
const ehBrio = (nome, doc) => /\bBRIO\b/i.test(nome || '') || ['69640675000100', '54033726000150'].includes(String(doc || '').replace(/\D/g, ''));
const numNota = s => { const m = String(s || '').match(/-?[\d.]*\d,\d{2}/); return m ? +m[0].replace(/\./g, '').replace(',', '.') : (/^\d+(\.\d+)?$/.test(String(s || '').trim()) ? +s : 0); };
const dataNota = s => { const m = String(s || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); if (m) return `${m[3]}-${m[2]}-${m[1]}`; const n = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/); return n ? n[0] : ''; };
const somaDias = (iso, d) => { const x = new Date(iso + 'T12:00:00'); x.setDate(x.getDate() + d); return isoDia(x); };
const diasAte = iso => Math.round((new Date(iso + 'T12:00:00') - new Date(isoDia() + 'T12:00:00')) / 864e5);

/* --- PDF: extrai o texto com posição (DANFSe nacional e PDFs com texto) --- */
async function inflar(raw) { // deflate sem exigir o checksum final (alguns emissores, como o da NFS-e, o omitem)
  const rd = new Blob([raw.slice(2)]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), partes = []; let n = 0;
  try { for (;;) { const { done, value } = await rd.read(); if (done) break; partes.push(value); n += value.length; } } catch (e) { if (!n) throw e; }
  const out = new Uint8Array(n); let o = 0; partes.forEach(p => { out.set(p, o); o += p.length; }); return out;
}
async function pdfItens(buf) {
  const b = new Uint8Array(buf), s = new TextDecoder('latin1').decode(b), itens = [];
  let p = 0;
  while ((p = s.indexOf('stream', p)) >= 0) {
    if (s.slice(p - 3, p) === 'end') { p += 6; continue; }
    const dic = s.slice(Math.max(s.lastIndexOf(' obj', p), p - 2000), p); let ini = p + 6; if (s[ini] === '\r') ini++; if (s[ini] === '\n') ini++;
    let len = +(dic.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/) || [])[1];
    if (!len || s.slice(ini + len, ini + len + 12).indexOf('endstream') < 0) { const f = s.indexOf('endstream', ini); if (f < 0) break; len = f - ini; while (len > 0 && /[\r\n]/.test(s[ini + len - 1])) len--; }
    p = ini + len;
    if (/\/Subtype\s*\/(Image|XML)|\/Type\s*\/(XObject|Metadata)/.test(dic) && !/\/Subtype\s*\/Form/.test(dic)) continue;
    let txt;
    try {
      const raw = b.slice(ini, ini + len);
      if (/FlateDecode/.test(dic)) txt = new TextDecoder('latin1').decode(await inflar(raw));
      else if (!/\/Filter/.test(dic)) txt = new TextDecoder('latin1').decode(raw); else continue;
    } catch (e) { continue; }
    if (/\bBT\b/.test(txt)) lerConteudoPdf(txt, itens);
  }
  return itens;
}
function lerConteudoPdf(c, itens) {
  let i = 0, ops = [], bloco = 0, lx = 0, ly = 0, lead = 0;
  const lit = () => { let d = 1, o = ''; i++; while (i < c.length && d) { const ch = c[i]; if (ch === '\\') { const n = c[i + 1]; const mp = { n: '\n', r: '', t: ' ', b: '', f: '', '(': '(', ')': ')', '\\': '\\' }; if (n in mp) { o += mp[n]; i += 2; continue; } if (/[0-7]/.test(n)) { const oc = c.substr(i + 1, 3).match(/^[0-7]{1,3}/)[0]; o += String.fromCharCode(parseInt(oc, 8)); i += 1 + oc.length; continue; } i += 2; continue; } if (ch === '(') d++; if (ch === ')') { d--; if (!d) break; } o += ch; i++; } i++; return o; };
  const hex = () => { const f = c.indexOf('>', i); const h = c.slice(i + 1, f).replace(/\s/g, ''); i = f + 1; let o = ''; for (let k = 0; k < h.length; k += 2) o += String.fromCharCode(parseInt(h.substr(k, 2).padEnd(2, '0'), 16)); return o; };
  const push = t => { if (!t) return; const u = itens[itens.length - 1]; if (u && u.bl === bloco && Math.abs(u.y - ly) < 0.6) u.t += (/-$/.test(u.t) ? '' : ' ') + t; else itens.push({ x: lx, y: ly, t, bl: bloco }); };
  while (i < c.length) {
    const ch = c[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '%') { while (i < c.length && c[i] !== '\n') i++; continue; }
    if (ch === '(') { ops.push({ s: lit() }); continue; }
    if (ch === '<' && c[i + 1] !== '<') { ops.push({ s: hex() }); continue; }
    if (ch === '[') { ops.push('['); i++; continue; }
    if (ch === ']') { const arr = []; while (ops.length && ops[ops.length - 1] !== '[') arr.unshift(ops.pop()); ops.pop(); ops.push({ a: arr }); i++; continue; }
    if (ch === '<' || ch === '>') { i += 2; continue; }
    const m = c.slice(i, i + 40).match(/^[^\s()<>\[\]\/%]+|^\/[^\s()<>\[\]\/%]*/); if (!m) { i++; continue; }
    const tok = m[0]; i += tok.length;
    if (tok[0] === '/' || /^[-+.\d]/.test(tok)) { ops.push(tok); continue; }
    const n = k => +ops[ops.length - k];
    switch (tok) {
      case 'BT': bloco++; lx = ly = 0; break;
      case 'Tm': lx = n(2); ly = n(1); break;
      case 'Td': lx += n(2); ly += n(1); break;
      case 'TD': lead = -n(1); lx += n(2); ly += n(1); break;
      case 'TL': lead = n(1); break;
      case 'T*': ly -= lead; break;
      case 'Tj': push((ops[ops.length - 1] || {}).s); break;
      case "'": case '"': ly -= lead; push((ops[ops.length - 1] || {}).s); break;
      case 'TJ': { const a = (ops[ops.length - 1] || {}).a || []; push(a.map(x => x.s != null ? x.s : (+x < -200 ? ' ' : '')).join('')); break; }
    }
    ops = [];
  }
}
function lerDanfse(itens) {
  const T = t => t.replace(/\s+/g, ' ').trim(), it = itens.map(x => ({ ...x, t: T(x.t) }));
  const achar = (re, abaixoDe) => it.filter(x => re.test(x.t) && (abaixoDe == null || x.y < abaixoDe)).sort((a, b) => b.y - a.y)[0];
  const abaixo = (lb, multi) => { if (!lb) return ''; const cand = it.filter(x => x.y < lb.y - 0.5 && lb.y - x.y < 14 && Math.abs(x.x - lb.x) < 4).sort((a, b) => b.y - a.y); if (!cand.length) return ''; if (!multi) return cand[0].t; const out = [cand[0]]; for (;;) { const u = out[out.length - 1], nx = it.filter(x => x.y < u.y - 0.5 && u.y - x.y < 11 && Math.abs(x.x - u.x) < 4).sort((a, b) => b.y - a.y)[0]; if (!nx || nx.t === nx.t.toUpperCase() && nx.t.length > 12) break; out.push(nx); } return out.map(x => x.t).join(' '); };
  const tudo = [...it].sort((a, b) => b.y - a.y || a.x - b.x).map(x => x.t).join('\n');
  const hTom = achar(/^TOMADOR/i), hPre = achar(/^PRESTADOR/i), hInt = achar(/^INTERMEDI/i), hServ = achar(/^SERVI[ÇC]O PRESTADO/i);
  const nomeEm = (h, lim) => h ? abaixo(it.filter(x => /^Nome \/ Nome Empresarial/i.test(x.t) && x.y < h.y && (!lim || x.y > lim.y)).sort((a, b) => b.y - a.y)[0]) : '';
  const docEm = h => h ? abaixo(it.filter(x => /^CNPJ \/ CPF/i.test(x.t) && Math.abs(x.y - h.y) < 3).sort((a, b) => a.x - b.x)[0]) : '';
  const r = {
    fonte: 'pdf', num: abaixo(achar(/^N[ÚU]MERO DA NFS-?e$/i)) || abaixo(achar(/^N[ºo°]?\s*NFS-?e/i)).split('/')[0].trim(),
    emis: dataNota(abaixo(achar(/EMISS[ÃA]O DA NFS-?e/i))) || dataNota(abaixo(achar(/^COMPET[ÊE]NCIA/i))),
    prest: nomeEm(hPre, hTom), prestDoc: docEm(hPre), toma: nomeEm(hTom, hInt || hServ), tomaDoc: docEm(hTom),
    valor: numNota(abaixo(achar(/VALOR DA OPERA[ÇC][ÃA]O/i)) || abaixo(achar(/^VALOR L[ÍI]QUIDO DA NFS-?e$/i)) || abaixo(achar(/VALOR (TOTAL )?DO SERVI[ÇC]O/i))),
    servico: hServ ? (it.filter(x => x.y < hServ.y - 8 && hServ.y - x.y < 26 && Math.abs(x.x - hServ.x) < 4).sort((a, b) => b.y - a.y)[0] || {}).t || '' : '',
    desc: abaixo(achar(/^Descri[çc][ãa]o do Servi[çc]o$/i), true),
    inf: (tudo.split(/INFORMA[ÇC][ÕO]ES COMPLEMENTARES/i)[1] || '').split('\n').slice(0, 4).join(' '),
  };
  { const lbE = hTom ? it.filter(x => /^Endere[çc]o$/i.test(x.t) && x.y < hTom.y && (!(hInt || hServ) || x.y > (hInt || hServ).y)).sort((a, b) => b.y - a.y)[0] : null; r.tomaEnd = abaixo(lbE); const lbC = hTom ? it.filter(x => /C[óo]digo IBGE \/ CEP/i.test(x.t) && x.y < hTom.y && (!(hInt || hServ) || x.y > (hInt || hServ).y)).sort((a, b) => b.y - a.y)[0] : null; r.tomaCep = (abaixo(lbC).split('/')[1] || '').trim(); }
  r.obraEnd = ((r.inf + ' ' + r.desc).match(/(?:Endere[çc]o(?: da Obra)?|(?<!C[óo]d(?:igo)?\.?\s{0,2})\bOBRA)\s*:\s*((?!CO\d)[^;|]+(?:;[^;|]+)?)/i) || [])[1] || '';
  if (!/\d{11}/.test(String(r.prestDoc).replace(/\D/g, ''))) { const reDoc = /\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|\d{3}\.\d{3}\.\d{3}-\d{2}/, d1 = ((tudo.split(/PRESTADOR \/ FORNECEDOR|PRESTADOR DO SERVI[ÇC]O|EMITENTE DA NFS-?e/i)[1] || '').match(reDoc) || [])[0], ch = (tudo.match(/\b\d{7}\d{2}(\d{14})\d{20,}/) || [])[1]; r.prestDoc = d1 || (ch ? ch.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : r.prestDoc); } // o rótulo "Prestador" do topo (situação da nota) confundia a busca
  if (!r.valor) { const m = tudo.match(/VALOR (?:TOTAL|L[ÍI]QUIDO)[^\n]*\n?[^\n]*?R\$\s*([\d.]+,\d{2})/i); if (m) r.valor = numNota(m[1]); }
  r.codObra = ((r.inf + ' ' + r.desc).match(/C[óo]d(?:igo)?\.?\s*(?:da\s*)?Obra\s*:?\s*([A-Z0-9][\w./-]*)/i) || [])[1] || '';
  r.txt = tudo; return r;
}
/* --- XML: NFS-e nacional e NF-e (produtos) --- */
function lerXmlNota(txt) {
  const d = new DOMParser().parseFromString(txt, 'application/xml'), q = (tag, el = d) => { const e = el.getElementsByTagNameNS('*', tag)[0] || el.getElementsByTagName(tag)[0]; return e ? e.textContent.trim() : ''; }, el = tag => d.getElementsByTagNameNS('*', tag)[0] || d.getElementsByTagName(tag)[0];
  if (d.getElementsByTagName('parsererror').length) throw new Error('XML inválido');
  if (el('infNFe')) { // NF-e de produtos
    const em = el('emit'), de = el('dest'), dups = [...d.getElementsByTagNameNS('*', 'dup')].map(x => ({ n: q('nDup', x), venc: q('dVenc', x), valor: +q('vDup', x) }));
    return { fonte: 'nfe', num: q('nNF'), emis: dataNota(q('dhEmi') || q('dEmi')), prest: q('xNome', em), prestDoc: q('CNPJ', em) || q('CPF', em), toma: de ? q('xNome', de) : '', tomaDoc: de ? (q('CNPJ', de) || q('CPF', de)) : '', valor: +q('vNF'), desc: q('xProd'), inf: q('infCpl'), dups };
  }
  const em = el('emit') || el('prest'), to = el('toma');
  const r = { fonte: 'nfse', num: q('nNFSe') || q('nDPS') || q('Numero'), emis: dataNota(q('dhEmi') || q('dhProc') || q('dCompet') || q('DataEmissao')), prest: em ? q('xNome', em) : q('RazaoSocial'), prestDoc: em ? (q('CNPJ', em) || q('CPF', em)) : '', toma: to ? q('xNome', to) : '', tomaDoc: to ? (q('CNPJ', to) || q('CPF', to)) : '', valor: +(q('vServ') || q('vLiq') || q('ValorServicos') || 0), desc: q('xDescServ') || q('Discriminacao'), servico: q('xTribNac'), inf: q('xInfComp') || q('infAdic') };
  r.codObra = ((r.inf + ' ' + r.desc).match(/C[óo]d(?:igo)?\.?\s*(?:da\s*)?Obra\s*:?\s*([A-Z0-9][\w./-]*)/i) || [])[1] || ''; return r;
}
async function lerNotaArquivo(f) {
  const nome = (f.name || '').toLowerCase();
  if (nome.endsWith('.xml') || /xml/.test(f.type)) return lerXmlNota(await f.text());
  if (nome.endsWith('.pdf') || /pdf/.test(f.type)) { const it = await pdfItens(await f.arrayBuffer()); if (!it.length) throw new Error('este PDF não tem texto (parece digitalizado/foto). Preencha os campos à mão.'); return lerDanfse(it); }
  throw new Error('envie o PDF ou o XML da nota');
}
/* v3.23 (14/12/2026): sugere a obra somando indícios, não só o "Cod. Obra".
   O usuário reclamou que a nota entrava em outra obra. Causa: a Brio emite por DUAS empresas (Brio Engenharia 54.033.726 e
   Brio Gestão de Projetos 69.640.675), cada uma com a sua sequência de "Cod. Obra" no emissor (CO002, CO008, CO069…), e o app
   gerava os próprios CO009, CO010… e comparava só o código, sem olhar quem emitiu: um código igual de outra empresa (ou um
   aprendido errado, que nunca era corrigido) mandava a nota para outra obra.
   Agora: código só vale junto com o CNPJ de quem emitiu (aprendido a cada nota salva, e corrigido quando o usuário troca a obra);
   a descrição, as informações complementares e o endereço da nota contam (nome da unidade, bairro, CEP, rua, código da proposta);
   e, se o resultado for duvidoso, o app NÃO escolhe sozinho: mostra as opções. */
const _nNorm = s => String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const _nGen = new Set('DE DA DO DAS DOS E EM NA NO OBRA OBRAS REFORMA REFORMAS UNIDADE ESCOLA COLEGIO INFANTIL SISTEMA ENSINO EDUCACAO EDUCACIONAL LTDA SA S A EIRELI SERVICO SERVICOS EXECUCAO PROJETO PROJETOS FIM ANO FERIAS MEIO RJ RIO JANEIRO RUA AV AVENIDA ESTRADA N BRIO ENGENHARIA GESTAO CIVIL MANUTENCAO GERAL'.split(' '));
const _nPal = s => _nNorm(s).split(' ').filter(w => w.length > 2 && !_nGen.has(w) && !/^\d+$/.test(w));
const _nDig = s => String(s || '').replace(/\D/g, '');
const chaveCodNota = (prestDoc, cod) => cod ? `${_nDig(prestDoc) || '?'}|${String(cod).toUpperCase()}` : '';
function rankObras(r) {
  const obs = obrasProj().filter(o => o.status !== 'can');
  const texto = _nNorm([r.desc, r.inf, r.servico, r.obraEnd].join(' ')), endT = _nNorm([r.tomaEnd, r.obraEnd].join(' ')), tudo = texto + ' ' + endT;
  const ceps = new Set((String([r.tomaEnd, r.obraEnd, r.inf, r.tomaCep].join(' ')).match(/\d{2}\.?\d{3}-?\d{3}/g) || []).map(_nDig));
  const chave = chaveCodNota(r.prestDoc, r.codObra), toma = _nPal(r.toma);
  const out = obs.map(o => {
    const u = o.uid ? unidade(o.uid) : null, mot = []; let pts = 0;
    if (chave && (o.codsNota || []).includes(chave)) { pts += 60; mot.push(`código ${r.codObra} já usado nesta obra`); }
    else if (r.codObra && String(o.codNota || '').toUpperCase() === r.codObra.toUpperCase()) { const nn = +(r.codObra.match(/\d+/) || [0])[0]; pts += nn > 8 ? 40 : 10; mot.push(`código ${r.codObra}`); } // CO009+ são gerados pelo app e postos na nota de propósito; CO008 e anteriores vêm de antes do app e se repetem
    if (o.proposta && tudo.includes(_nNorm(o.proposta))) { pts += 60; mot.push(`proposta ${o.proposta}`); }
    const nomes = [o.nome, u && u.nome].filter(Boolean), pal = [...new Set(nomes.flatMap(_nPal))];
    const achou = pal.filter(w => new RegExp(`\\b${w}\\b`).test(tudo));
    if (achou.length) { pts += Math.min(45, achou.length * 18); mot.push(`“${achou.join(' ').toLowerCase()}” na nota`); }
    if (u) {
      if (u.cep && ceps.has(_nDig(u.cep))) { pts += 40; mot.push('CEP da unidade'); }
      const rua = _nPal(u.endereco).slice(0, 3); if (rua.length && rua.every(w => endT.includes(w))) { pts += 30; mot.push('endereço da unidade'); }
      const b = _nPal(u.bairro); if (b.length && b.every(w => new RegExp(`\\b${w}\\b`).test(tudo))) { pts += 12; mot.push('bairro'); }
    }
    const cli = _nPal(o.cliente || (u && u.contratante) || ''); const cliOk = toma.length && cli.some(w => toma.includes(w));
    if (cliOk) { pts += 8; mot.push('mesmo cliente'); } else if (toma.length && cli.length) pts -= 25; // cliente diferente do tomador: quase certeza que não é
    if (r.valor && [+o.valor, obraValor(o), ...obraAdits(o).map(aditV)].some(v => v > 0 && Math.abs(v - r.valor) < 0.01)) { pts += 6; mot.push('mesmo valor da obra'); }
    return { o, pts, mot };
  }).filter(x => x.pts > 0).sort((a, b) => b.pts - a.pts);
  return out;
}
function sugerirObra(r) {
  const rk = rankObras(r); r._rank = rk.slice(0, 4);
  if (!rk.length) return '';
  const [a, b] = rk; return a.pts >= 20 && (!b || a.pts - b.pts >= 12) ? a.o.id : '';
}
function aprenderCodNota(oid, prestDoc, cod) { // a nota salva ensina: este código desta empresa é desta obra (e de nenhuma outra)
  const k = chaveCodNota(prestDoc, cod); if (!k || !oid) return;
  (FIN.obras || []).forEach(o => { if (o.id !== oid && (o.codsNota || []).includes(k)) { o.codsNota = o.codsNota.filter(x => x !== k); o.upd = agora(); } });
  const o = finObra(oid); if (o && !(o.codsNota || []).includes(k)) { o.codsNota = [...(o.codsNota || []), k]; o.upd = agora(); }
}
const sugestaoHtml = (r, oid) => { const rk = r && r._rank || []; if (!rk.length) return '<div class="lido" style="background:#fff7e6;border-color:#f0d9a8;color:#7a5200">Não deu para identificar a obra pela nota (descrição e endereço não citam nenhuma obra cadastrada). Escolha a obra abaixo: o app aprende o código desta nota.</div>';
  const a = rk[0]; return oid ? `<div class="muted" style="font-size:12.5px;margin-top:4px">Obra sugerida por: ${esc(a.mot.join(' · '))}.</div>` : `<div class="lido" style="background:#fff7e6;border-color:#f0d9a8;color:#7a5200">Ficou em dúvida entre: ${rk.slice(0, 3).map(x => `<b>${esc(x.o.nome)}</b> (${esc(x.mot.join(', ') || 'indício fraco')})`).join(' · ')}. Escolha a obra certa abaixo.</div>`; };async function importarNota(f, destino) {
  if (!f) return; toast('Lendo a nota…');
  try {
    const r = await lerNotaArquivo(f);
    if (ehBrio(r.prest, r.prestDoc)) return modalReceb(null, r);
    if (destino === 'rec') toast('Esta nota não foi emitida pela Brio: lançando como gasto (a pagar).', 3500);
    modalLanc(null, '', { nota: r, pago: false });
  } catch (e) { toast('Não consegui ler a nota: ' + e.message, 5000); }
}
const inputNota = (destino = '') => `<input type="file" id="nf-file" accept=".pdf,.xml,application/pdf,text/xml,application/xml" hidden onchange="importarNota(this.files[0],'${destino}');this.value=''">`;

/* --- Boleto: linha digitável / código de barras → valor e vencimento --- */
function lerBoleto(s) {
  const d = String(s || '').replace(/\D/g, ''); if (!d) return null;
  const venc = f => { f = +f; if (!f) return ''; const base = f >= 1000 ? new Date(2025, 1, 22) : new Date(1997, 9, 7); base.setDate(base.getDate() + (f >= 1000 ? f - 1000 : f)); return isoDia(base); };
  if (d[0] === '8') { // contas de consumo / tributos (48 ou 44 dígitos): valor sim, vencimento normalmente não
    const cb = d.length === 48 ? d.slice(0, 11) + d.slice(12, 23) + d.slice(24, 35) + d.slice(36, 47) : d.length === 44 ? d : ''; if (!cb) return null;
    return { tipo: 'conv', valor: /[6-9]/.test(cb[2]) ? +cb.slice(4, 15) / 100 : 0, venc: '' };
  }
  if (d.length === 47) return { tipo: 'banco', banco: d.slice(0, 3), valor: +d.slice(37, 47) / 100, venc: venc(d.slice(33, 37)) };
  if (d.length === 44) return { tipo: 'banco', banco: d.slice(0, 3), valor: +d.slice(9, 19) / 100, venc: venc(d.slice(5, 9)) };
  return null;
}
const fmtLinha = s => { const d = String(s || '').replace(/\D/g, ''); return d.length === 47 ? `${d.slice(0, 5)}.${d.slice(5, 10)} ${d.slice(10, 15)}.${d.slice(15, 21)} ${d.slice(21, 26)}.${d.slice(26, 32)} ${d[32]} ${d.slice(33)}` : d; };

/* --- Contas a receber (notas emitidas pela Brio / medições) --- */
const finReceb = () => (FIN.receb || []).filter(r => !r.del);
const recebDaObra = oid => finReceb().filter(r => r.oid === oid);
function modalReceb(id, nota, oidPre) {
  const r = id ? FIN.receb.find(x => x.id === id) : nota ? { oid: sugerirObra(nota), cliente: nota.toma, valor: nota.valor, num: nota.num, emis: nota.emis || isoDia(), desc: [nota.desc, nota.codObra ? `Cód. obra ${nota.codObra}` : ''].filter(Boolean).join(' · '), codObra: nota.codObra, fonte: nota.fonte } : { emis: isoDia(), oid: oidPre || '', cliente: oidPre ? (finObra(oidPre) || {}).cliente || '' : '' };
  const o = r.oid ? finObra(r.oid) : null;
  modal(`<div class="modal fm"><h3>${id ? 'Nota emitida / a receber' : nota ? 'Nota emitida lida' : 'Nova conta a receber'}</h3>
    ${nota ? `<div class="lido">✓ Lido da nota${nota.num ? ` nº ${esc(nota.num)}` : ''}: confira e informe a previsão de pagamento.${nota.codObra ? ` Código da obra na nota: <b>${esc(nota.codObra)}</b>.` : ''}</div>` : ''}
    <label class="f">Cliente</label><input class="i" id="rc-cli" value="${esc(r.cliente || '')}">
    <div class="row2"><div><label class="f">Valor medido / faturado</label><div class="money"><span>R$</span><input class="i" id="rc-val" inputmode="decimal" value="${valBR(r.valor)}" placeholder="0,00"></div></div>
      <div><label class="f">Previsão de pagamento *</label><input class="i" type="date" id="rc-prev" value="${esc(r.prev || '')}"></div></div>
    <label class="f">Obra</label>${nota ? sugestaoHtml(nota, r.oid) : ''}<select class="i" id="rc-obra"><option value="">Escolha a obra…</option>${obrasProj().filter(x => x.status !== 'can' || x.id === r.oid).map(x => `<option value="${x.id}" ${r.oid === x.id ? 'selected' : ''}>${esc(x.cod)} · ${esc(x.nome)}${x.cliente ? ` (${esc(x.cliente)})` : ''}</option>`).join('')}</select>
    <label class="f">Descrição</label><input class="i" id="rc-desc" value="${esc(r.desc || '')}" placeholder="Ex.: 1ª medição">
    <div class="row2"><div><label class="f">Nº da nota</label><input class="i" id="rc-num" value="${esc(r.num || '')}"></div><div><label class="f">Emissão</label><input class="i" type="date" id="rc-emis" value="${esc(r.emis || '')}"></div></div>
    ${id ? `<label class="f">Recebimento</label><div class="row2"><div><div class="chips rcq"><button class="chip ${!r.rec ? 'on' : ''}" onclick="$$('.rcq .chip').forEach((b,i)=>b.classList.toggle('on',i===0))">A receber</button><button class="chip ${r.rec ? 'on' : ''}" onclick="$$('.rcq .chip').forEach((b,i)=>b.classList.toggle('on',i===1));if(!$('#rc-drec').value)$('#rc-drec').value=isoDia()">Recebido</button></div></div><div><input class="i" type="date" id="rc-drec" value="${esc(r.dRec || '')}" title="Data do recebimento"></div></div>` : ''}
    <div class="acts">${id ? `<button class="btn red" onclick="excluirReceb('${id}')">Excluir</button>` : ''}<span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="salvarReceb('${id || ''}','${esc(r.codObra || '')}','${r.fonte || ''}','${esc(nota ? nota.prestDoc || '' : r.prestDoc || '')}')">Salvar</button></div></div>`);
}
function salvarReceb(id, codObra, fonte, prestDoc) {
  const valor = numBR($('#rc-val').value), prev = $('#rc-prev').value, oid = $('#rc-obra').value;
  if (!(valor > 0)) return toast('Informe o valor.'); if (!prev) return toast('Informe a previsão de pagamento.');
  let r = id ? FIN.receb.find(x => x.id === id) : null; if (!r) { r = { id: novoId(), criado: agora(), fonte }; FIN.receb = FIN.receb || []; FIN.receb.push(r); }
  const q = $('.rcq .chip.on'), rec = q ? q.textContent === 'Recebido' : !!r.rec;
  Object.assign(r, { cliente: $('#rc-cli').value.trim(), valor, prev, oid, desc: $('#rc-desc').value.trim(), num: $('#rc-num').value.trim(), emis: $('#rc-emis').value, codObra: codObra || r.codObra || '', rec, dRec: rec ? ($('#rc-drec') ? $('#rc-drec').value || isoDia() : isoDia()) : '', prestDoc: prestDoc || r.prestDoc || '', upd: agora() });
  if (oid && r.codObra) aprenderCodNota(oid, r.prestDoc, r.codObra);
  finSalvar(); fecharModal(); toast(rec ? 'Recebimento registrado.' : `A receber: ${brl(valor)} em ${fmtD(prev)}.`, 3000); render();
}
function excluirReceb(id) { if (!confirm('Excluir esta conta a receber?')) return; const r = FIN.receb.find(x => x.id === id); r.del = true; r.upd = agora(); finSalvar(); fecharModal(); render(); }
function marcarRecebido(id) { const r = FIN.receb.find(x => x.id === id); r.rec = true; r.dRec = isoDia(); r.upd = agora(); finSalvar(); toast(`Recebido: ${brl(r.valor)}.`); render(); }
/* --- Boletos: SÓ controle de pagamento. Não entram como custo (o custo já foi lançado no centro de custo). --- */
const finBoletos = () => (FIN.boletos || []).filter(b => !b.del);
function bolLer(v) {
  const b = lerBoleto(v), el = $('#bo-dica'); if (!el) return;
  if (!String(v || '').replace(/\D/g, '')) { el.textContent = ''; return; }
  if (!b) { el.innerHTML = '<span class="muted">Cole os 47 números da linha digitável (ou 48 de conta de consumo).</span>'; return; }
  if (b.valor) $('#bo-val').value = valBR(b.valor); if (b.venc) $('#bo-venc').value = b.venc;
  el.innerHTML = `✓ Boleto lido: <b>${b.valor ? brl(b.valor) : 'valor não informado'}</b>${b.venc ? ` · vence <b>${fmtD(b.venc)}</b>` : ' · informe o vencimento'}`;
}
function modalBoleto(id) {
  const b = id ? FIN.boletos.find(x => x.id === id) : {}, nomes = [...new Set([...finPessoas().map(p => p.nome), ...finLancs().map(x => x.forn)].filter(Boolean))].slice(0, 200);
  modal(`<div class="modal fm"><h3>${id ? 'Boleto' : 'Novo boleto'}</h3>
    <p class="muted" style="margin-top:0">Só para controlar o pagamento e o vencimento. <b>Não entra como custo</b>: o gasto é lançado no centro de custo pelo financeiro.</p>
    <label class="f">Linha digitável</label><input class="i" id="bo-bol" inputmode="numeric" value="${esc(fmtLinha(b.bol || ''))}" placeholder="Cole aqui: o app lê valor e vencimento" oninput="bolLer(this.value)"><div class="lcd" id="bo-dica"></div>
    <div class="row2"><div><label class="f">Valor</label><div class="money"><span>R$</span><input class="i" id="bo-val" inputmode="decimal" value="${valBR(b.valor)}" placeholder="0,00"></div></div>
      <div><label class="f">Vencimento *</label><input class="i" type="date" id="bo-venc" value="${esc(b.venc || '')}"></div></div>
    <div class="row2"><div><label class="f">Fornecedor / beneficiário</label>${fornSel('bo', b.forn || '', nomes)}</div>
      <div><label class="f">Obra (só referência, opcional)</label><select class="i" id="bo-obra"><option value="">—</option>${finObras().filter(o => o.status !== 'can' || o.id === b.oid).map(o => `<option value="${o.id}" ${b.oid === o.id ? 'selected' : ''}>${esc(o.cod)} · ${esc(o.nome)}</option>`).join('')}</select></div></div>
    <label class="f">Descrição</label><input class="i" id="bo-desc" value="${esc(b.desc || '')}" placeholder="Ex.: NF 1234 · cimento">
    ${id ? `<label class="f">Situação</label><div class="row2"><div><div class="chips boq"><button class="chip ${!b.pago ? 'on' : ''}" onclick="$$('.boq .chip').forEach((x,i)=>x.classList.toggle('on',i===0))">A pagar</button><button class="chip ${b.pago ? 'on' : ''}" onclick="$$('.boq .chip').forEach((x,i)=>x.classList.toggle('on',i===1));if(!$('#bo-dpag').value)$('#bo-dpag').value=isoDia()">Pago</button></div></div><div><input class="i" type="date" id="bo-dpag" value="${esc(b.dPag || '')}" title="Data do pagamento"></div></div>` : ''}
    <div class="acts">${id ? `<button class="btn red" onclick="excluirBoleto('${id}')">Excluir</button>` : ''}<span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button>${id ? '' : '<button class="btn lt" onclick="salvarBoleto(\'\',true)">Salvar e lançar outro</button>'}<button class="btn gold" onclick="salvarBoleto('${id || ''}')">Salvar</button></div></div>`);
  setTimeout(() => { if (b.bol) bolLer(b.bol); else if (AP === 'pc') $('#bo-bol').focus(); }, 50);
}
function salvarBoleto(id, outro) {
  const valor = numBR($('#bo-val').value), venc = $('#bo-venc').value;
  if (!(valor > 0)) return toast('Informe o valor.'); if (!venc) return toast('Informe o vencimento.');
  let b = id ? FIN.boletos.find(x => x.id === id) : null; if (!b) { b = { id: novoId(), criado: agora(), pago: false }; FIN.boletos = FIN.boletos || []; FIN.boletos.push(b); }
  const q = $('.boq .chip.on'), pago = q ? q.textContent === 'Pago' : !!b.pago;
  Object.assign(b, { valor, venc, bol: $('#bo-bol').value.replace(/\D/g, ''), forn: $('#bo-forn').value.trim(), oid: $('#bo-obra').value, desc: $('#bo-desc').value.trim(), pago, dPag: pago ? (($('#bo-dpag') || {}).value || isoDia()) : '', upd: agora() });
  finSalvar(); setTimeout(finAgendarAvisos, 800); fecharModal(); toast(pago ? 'Boleto pago.' : `Boleto de ${brl(valor)} · vence ${fmtD(venc)}. Você será avisado.`, 3000); render();
  if (outro) setTimeout(() => modalBoleto(), 80);
}
function excluirBoleto(id) { if (!confirm('Excluir este boleto?')) return; const b = FIN.boletos.find(x => x.id === id); b.del = true; b.upd = agora(); finSalvar(); fecharModal(); render(); }
function marcarPago(id) { const b = FIN.boletos.find(x => x.id === id); b.pago = true; b.dPag = isoDia(); b.upd = agora(); finSalvar(); toast(`Pago: ${brl(b.valor)}.`); render(); }

/* --- prazos --- */
const finAPagar = () => finBoletos().filter(b => !b.pago);
const prazoTag = (iso, feito) => { if (feito) return '<span class="pz ok">✓ quitado</span>'; if (!iso) return '<span class="pz">sem data</span>'; const d = diasAte(iso); return d < 0 ? `<span class="pz cr">▲ vencido há ${-d} dia(s)</span>` : d === 0 ? '<span class="pz cr">! vence hoje</span>' : d <= 3 ? `<span class="pz at">! em ${d} dia(s)</span>` : `<span class="pz">em ${d} dias</span>`; };
function resumoPrazos() {
  const ap = finAPagar(), ar = finReceb().filter(r => !r.rec);
  return { ap, ar, venc: ap.filter(l => l.venc && diasAte(l.venc) < 0), prox: ap.filter(l => l.venc && diasAte(l.venc) >= 0 && diasAte(l.venc) <= 3), recAtr: ar.filter(r => diasAte(r.prev) < 0), recProx: ar.filter(r => diasAte(r.prev) >= 0 && diasAte(r.prev) <= 7) };
}

/* --- TELA: Contas (a pagar e a receber) --- */
async function telaFinContas(app) {
  const P = resumoPrazos(), ordV = (a, b) => String(a.venc || '9999').localeCompare(String(b.venc || '9999')), fb = UI.fpag || '', apTodos = [...P.ap].sort(ordV), ap = apTodos.filter(l => !fb || (fb === 'bol' ? l.bol : fb === 'venc' ? l.venc && diasAte(l.venc) < 0 : l.venc && diasAte(l.venc) >= 0 && diasAte(l.venc) <= 7)), ar = [...P.ar].sort((a, b) => a.prev.localeCompare(b.prev));
  const recebidos = finReceb().filter(r => r.rec).sort((a, b) => String(b.dRec).localeCompare(String(a.dRec))).slice(0, 8);
  const tot30 = (ls, k) => soma(ls.filter(x => x[k] && diasAte(x[k]) <= 30));
  app.innerHTML = finTopo('Contas a pagar e a receber', 'Notas fiscais, boletos e vencimentos', 'contas', `<button class="ico txt-opc" onclick="$('#nf-file').click()" title="Importar nota fiscal (PDF ou XML)">${ICO.doc}<span>Importar nota</span></button><button class="ico txt-opc" onclick="modalBoleto()" title="Lançar boleto">${ICO.plus}<span>Boleto</span></button>${inputNota()}`) + `
    <div class="fk">
      <div class="fkc fh"><small>A receber</small><b>${brl0(soma(ar))}</b><span>${ar.length} nota(s) · ${brl0(tot30(ar, 'prev'))} previsto em até 30 dias</span>${P.recAtr.length ? `<em class="nok">▲ ${P.recAtr.length} com previsão vencida (${brl0(soma(P.recAtr))})</em>` : `<em class="ok">✓ nenhum recebimento atrasado</em>`}</div>
      <div class="fkc"><small>A pagar</small><b>${brl0(soma(ap))}</b><span>${ap.length} conta(s) · ${brl0(tot30(ap, 'venc'))} vence em até 30 dias</span></div>
      <div class="fkc"><small>Vencidas</small><b>${brl0(soma(P.venc))}</b><span>${P.venc.length ? `▲ ${P.venc.length} conta(s) em atraso` : '✓ nada vencido'}</span></div>
      <div class="fkc"><small>Vencem em 3 dias</small><b>${brl0(soma(P.prox))}</b><span>${P.prox.length} conta(s)</span></div>
      <div class="fkc"><small>Saldo previsto 30 dias</small><b>${brl0(tot30(ar, 'prev') - tot30(ap, 'venc'))}</b><span>a receber − a pagar</span></div>
    </div>
    <section class="fcard"><header><h3>A receber · notas emitidas</h3><span><button class="lnk" onclick="$('#nf-file').click()">Importar nota emitida</button> · <button class="lnk" onclick="modalReceb()">+ Manual</button></span></header>
      ${ar.length ? `<div class="tbw"><table class="ft"><thead><tr><th>Previsão</th><th>Prazo</th><th>Cliente</th><th>Obra</th><th>Descrição</th><th class="r">Valor</th><th></th></tr></thead><tbody>
        ${ar.map(r => { const o = finObra(r.oid); return `<tr onclick="modalReceb('${r.id}')"><td class="nw">${fmtD(r.prev)}</td><td class="nw">${prazoTag(r.prev)}</td><td>${esc(r.cliente || '')}</td><td>${o ? `<span class="cod">${esc(o.cod)}</span> ${esc(o.nome)}` : '<span class="muted">—</span>'}</td><td>${esc(r.desc || '')}${r.num ? `<small>NF ${esc(r.num)}</small>` : ''}</td><td class="r nw"><b>${brl(r.valor)}</b></td><td><button class="btn sm lt" onclick="event.stopPropagation();marcarRecebido('${r.id}')">Recebido</button></td></tr>`; }).join('')}
        <tr class="tot"><td colspan="5">Total a receber</td><td class="r nw">${brl(soma(ar))}</td><td></td></tr></tbody></table></div>`
      : `<div class="vazio2"><b>Nada a receber lançado.</b><span>Importe o PDF ou o XML da nota que a Brio emitiu: o app lê o cliente, o valor e a descrição. Você só informa a previsão de pagamento.</span><button class="btn gold" onclick="$('#nf-file').click()">${ICO.doc} Importar nota emitida</button></div>`}
    </section>
    ${(() => { const ls = (S.cpag || []).filter(r => !r.del && (r.status === 'pend' || r.status === 'apr')).sort((a, b) => (a.status === 'apr') - (b.status === 'apr') || String(a.venc || '9').localeCompare(String(b.venc || '9'))); return `<section class="fcard"><header><h3>A pagar · enviadas pela equipe, Danilo e financeiro${ls.length ? ` <span class="muted">(${ls.length} · ${brl(soma(ls))})</span>` : ''}</h3><span><button class="lnk" onclick="cpNova()">+ Conta a pagar</button> · <button class="lnk" onclick="ir('/pagar')">Ver todas</button></span></header>${ls.length ? `<div class="rbl">${ls.map(r => cpLinha(r)).join('')}</div>` : '<p class="muted" style="margin:0">Nenhuma conta enviada aguardando aprovação ou pagamento.</p>'}</section>`; })()}
    <section class="fcard"><header><h3>A pagar · boletos (todas as obras)</h3><span><button class="lnk" onclick="modalBoleto()">+ Boleto</button> · <button class="lnk" onclick="$('#nf-file').click()">Importar nota</button></span></header>
      ${apTodos.length ? `<div class="pagres"><div><small>Total a pagar</small><b>${brl(soma(apTodos))}</b><span>${apTodos.length} conta(s)</span></div><div><small>Vencidos</small><b class="${P.venc.length ? 'neg' : ''}">${brl(soma(P.venc))}</b><span>${P.venc.length} conta(s)</span></div><div><small>Próximos 7 dias</small><b>${brl(soma(apTodos.filter(l => l.venc && diasAte(l.venc) >= 0 && diasAte(l.venc) <= 7)))}</b></div><div><small>Até o fim do mês</small><b>${brl(soma(apTodos.filter(l => l.venc && l.venc <= isoDia().slice(0, 8) + '31')))}</b></div><div><small>Pagos este mês</small><b>${brl(soma(finBoletos().filter(x => x.pago && String(x.dPag).slice(0, 7) === isoDia().slice(0, 7))))}</b></div></div><div class="chips" style="margin:4px 0 10px">${[['', 'Todos'], ['venc', 'Vencidos'], ['7d', 'Próximos 7 dias']].map(([k, l]) => `<button class="chip ${fb === k ? 'on' : ''}" onclick="UI.fpag='${k}';render()">${l}</button>`).join('')}</div>` : ''}
      ${ap.length ? `<div class="tbw"><table class="ft"><thead><tr><th>Vencimento</th><th>Prazo</th><th>Fornecedor</th><th>Obra (ref.)</th><th>Descrição</th><th class="r">Valor</th><th></th></tr></thead><tbody>
        ${ap.map(l => { const o = finObra(l.oid); return `<tr onclick="modalBoleto('${l.id}')"><td class="nw">${l.venc ? fmtD(l.venc) : '—'}</td><td class="nw">${prazoTag(l.venc)}</td><td>${esc(l.forn || '')}</td><td>${o ? `<span class="cod">${esc(o.cod)}</span> ${esc(o.nome)}` : ''}</td><td>${esc(l.desc || '')}${l.bol ? '<small>boleto</small>' : l.doc ? `<small>${esc(l.doc)}</small>` : ''}</td><td class="r nw"><b>${brl(l.valor)}</b></td><td class="nw">${l.bol ? `<button class="btn sm lt" data-b="${esc(l.bol)}" onclick="event.stopPropagation();copiarLinha(this.dataset.b)" title="Copiar a linha digitável para pagar no banco">Copiar código</button> ` : ''}<button class="btn sm lt" onclick="event.stopPropagation();marcarPago('${l.id}')">Pago</button></td></tr>`; }).join('')}
        <tr class="tot"><td colspan="5">Total ${fb ? 'filtrado' : 'a pagar'}</td><td class="r nw">${brl(soma(ap))}</td><td></td></tr></tbody></table></div>`
      : apTodos.length ? '<p class="muted">Nada neste filtro.</p>' : `<div class="vazio2"><b>Nenhum boleto a pagar.</b><span>Toque em “Boleto” e cole a linha digitável: o app lê o valor e o vencimento e te avisa antes de vencer. Boleto é só controle de pagamento, não entra como custo.</span><button class="btn gold" onclick="modalBoleto()">${ICO.plus} Lançar boleto</button></div>`}
    </section>
    ${recebidos.length ? `<section class="fcard"><header><h3>Últimos recebimentos</h3></header><div class="tbw"><table class="ft"><tbody>${recebidos.map(r => { const o = finObra(r.oid); return `<tr onclick="modalReceb('${r.id}')"><td class="nw">${fmtD(r.dRec)}</td><td>${esc(r.cliente || '')}</td><td>${o ? esc(o.cod) : ''}</td><td>${esc(r.desc || '')}</td><td class="r nw">${brl(r.valor)}</td></tr>`; }).join('')}</tbody></table></div></section>` : ''}
    <section class="fcard"><header><h3>Avisos de vencimento</h3></header><p class="muted" style="margin:0">${S.aviso && S.aviso.topico ? `Todo dia às 8h chega no app <b>ntfy</b> do celular (mesmo canal dos reembolsos) um resumo do que vence amanhã, hoje e do que está vencido, mais os recebimentos previstos, sem mostrar valores nem nomes. Funciona sozinho, mesmo sem abrir o app: basta lançar o boleto ou a previsão de recebimento. ${_finAvisoInfo}` : 'Configure o aviso no celular (ntfy) em Solicitações › Avisos para receber lembretes de vencimento.'}</p></section>
  </div>`;
}
function copiarLinha(b) { (navigator.clipboard ? navigator.clipboard.writeText(b) : Promise.reject()).then(() => toast('Código do boleto copiado. Cole no app do banco.'), () => prompt('Copie o código do boleto:', b)); }

/* --- avisos de vencimento (v3.5): o app grava em avisos/agenda.json (repositório privado brio-obras-dados) só as
   DATAS e o tipo (bol = boleto a pagar, rec = recebimento previsto), sem valores, nomes ou ids. Uma rotina diária do
   GitHub (.github/workflows/avisos.yml, 8h) lê a agenda e manda o aviso pelo ntfy: não depende de abrir o app. --- */
let _finAvisoInfo = '', _agUlt = '';
async function finAgendarAvisos() {
  if (!finAberto() || !ghOk() || !navigator.onLine || (typeof ehAdmin === 'function' && !ehAdmin())) return;
  const it = [...finAPagar().filter(l => l.venc).map(l => ({ t: 'bol', d: l.venc })), ...(S.cpag || []).filter(r => !r.del && (r.status === 'pend' || r.status === 'apr') && r.venc).map(r => ({ t: 'bol', d: r.venc })), ...finReceb().filter(r => !r.rec && r.prev).map(r => ({ t: 'rec', d: r.prev }))]
    .sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t));
  const c = JSON.stringify(it); if (c === _agUlt) return;
  try {
    const { sha, dados } = await ghLerJson('avisos/agenda.json');
    if (!dados || JSON.stringify(dados.itens || []) !== c) await ghGravar('avisos/agenda.json', new TextEncoder().encode(JSON.stringify({ geradoEm: new Date().toISOString(), itens: it }, null, 1)), 'agenda de vencimentos', sha);
    _agUlt = c; _finAvisoInfo = '';
  } catch (e) { _finAvisoInfo = 'Não consegui atualizar a agenda de avisos agora; tento de novo na próxima alteração.'; }
}
async function finAgendarAvisosNtfyAntigo() { // substituído pela rotina diária do GitHub (mantido só como referência)
  const top = S.aviso && S.aviso.topico; if (!top || !navigator.onLine || !finAberto()) return;
  const ag = FIN.avisos || (FIN.avisos = {}), agora_ = Date.now(), lim = agora_ + 71 * 36e5, fila = {};
  const add = (dia, k, txt) => { const at = new Date(dia + 'T08:00:00').getTime(); if (at < agora_ - 6e5 || at > lim) return; (fila[dia + k] = fila[dia + k] || { at, k, n: 0, txt }).n++; };
  finAPagar().filter(l => l.venc).forEach(l => { add(somaDias(l.venc, -1), 'pv', 'vence amanhã'); add(l.venc, 'ph', 'vence hoje'); });
  finReceb().filter(r => !r.rec && r.prev).forEach(r => { add(r.prev, 'rh', 'tem previsão de recebimento hoje'); });
  let n = 0;
  for (const [chave, f] of Object.entries(fila)) {
    const ass = `${chave}:${f.n}`; if (ag[chave] === ass) continue;
    const corpo = f.k[0] === 'r' ? `${f.n === 1 ? '1 nota emitida' : f.n + ' notas emitidas'} ${f.txt}. Confira se o cliente pagou.` : `${f.n === 1 ? '1 conta' : f.n + ' contas'} a pagar ${f.n === 1 ? f.txt : f.txt.replace('vence', 'vencem')}.`;
    try {
      const r = await fetch('https://ntfy.sh/' + encodeURIComponent(top), { method: 'POST', body: corpo + ' Abra o financeiro da Brio.', headers: { Title: f.k[0] === 'r' ? 'Brio - previsão de recebimento' : 'Brio - vencimento', Tags: f.k[0] === 'r' ? 'moneybag' : 'calendar', Priority: f.k === 'ph' ? 'high' : 'default', At: String(Math.floor(Math.max(f.at, agora_ + 6e4) / 1000)), Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/fin/contas' } });
      if (r.ok) { ag[chave] = ass; n++; }
    } catch (e) { }
  }
  Object.keys(ag).forEach(k => { if (k.slice(0, 10) < somaDias(isoDia(), -5)) delete ag[k]; });
  if (n) { FIN.avisosUpd = agora(); finSalvar(); }
  _finAvisoInfo = n ? `Agendei ${n} aviso(s) agora.` : '';
}

function secFatObra(o, n) {
  const rs = recebDaObra(o.id).sort((a, b) => String(a.emis).localeCompare(String(b.emis))), F = soma(rs), R = soma(rs.filter(r => r.rec));
  return `<section class="fcard"><header><h3>Faturamento · notas emitidas</h3><button class="lnk" onclick="modalReceb(null,null,'${o.id}')">+ Conta a receber</button></header>
    <div class="ctrv" style="margin-bottom:10px"><span>Faturado <b>${brl(F)}</b>${n.V ? ` (${pctBR(F / n.V * 100, 0)} do valor da obra)` : ''}</span><span>Recebido <b>${brl(R)}</b></span><span>A receber <b>${brl(F - R)}</b></span>${n.V ? `<span>Falta faturar <b>${brl(n.V - F)}</b></span>` : ''}</div>
    ${rs.length ? `<div class="tbw"><table class="ft"><thead><tr><th>Emissão</th><th>Nota</th><th>Descrição</th><th>Previsão</th><th>Situação</th><th class="r">Valor</th></tr></thead><tbody>${rs.map(r => `<tr onclick="modalReceb('${r.id}')"><td class="nw">${fmtD(r.emis)}</td><td>${esc(r.num || '—')}</td><td>${esc(r.desc || '')}</td><td class="nw">${fmtD(r.prev)}</td><td class="nw">${r.rec ? `<span class="pz ok">✓ recebido ${fmtD(r.dRec)}</span>` : prazoTag(r.prev)}</td><td class="r nw"><b>${brl(r.valor)}</b></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted" style="margin:0">Nenhuma nota emitida para esta obra. Importe em Contas › Importar nota.</p>'}</section>`;
}
/* ---------- METAS ---------- */
function modalMetas() {
  const m = FIN.metas || {};
  modal(`<div class="modal fm"><h3>Metas de resultado</h3><p class="muted">O painel compara o projetado com as metas e mostra quanto falta para batê-las.</p>
    <div class="row2"><div><label class="f">Meta de margem da carteira (%)</label><input class="i" id="mm-marg" inputmode="decimal" value="${String(m.margem ?? 25).replace('.', ',')}"></div>
      <div><label class="f">Meta de resultado (R$) no ano</label><div class="money"><span>R$</span><input class="i" id="mm-res" inputmode="decimal" value="${valBR(m.resultado)}" placeholder="0,00"></div></div></div>
    <div class="row2"><div><label class="f">Ano da meta</label><input class="i" id="mm-ano" inputmode="numeric" value="${m.ano || new Date().getFullYear()}"></div><div></div></div>
    <p class="muted">Cada obra pode ter uma meta de margem própria (no cadastro da obra); sem ela, vale a da carteira.</p>
    <div class="acts"><span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="salvarMetas()">Salvar metas</button></div></div>`);
}
function salvarMetas() { FIN.metas = { margem: numBR($('#mm-marg').value), resultado: numBR($('#mm-res').value), ano: +$('#mm-ano').value || new Date().getFullYear() }; FIN.metasUpd = agora(); finSalvar(); fecharModal(); render(); toast('Metas salvas.'); }

/* ---------- RELATÓRIO DE GASTOS (PDF) ---------- */
async function relFin(app) {
  if (!finAberto()) { ir('/fin'); return; }
  const F = UI.rf || (UI.rf = {}); F.de = F.de || `${new Date().getFullYear()}-01-01`; F.ate = F.ate || isoDia(); if (F.det == null) F.det = true;
  const todos = finTodos(), noPer = l => l.data >= F.de && l.data <= F.ate;
  const ls = todos.filter(l => noPer(l) && (!F.oid || l.oid === F.oid) && (!F.linha || l.linha === F.linha)).sort((a, b) => a.data.localeCompare(b.data));
  const obs = obrasProj().filter(o => !F.oid || o.id === F.oid), o1 = F.oid ? finObra(F.oid) : null, lsFix = ls.filter(l => l.oid === EST_ID);
  const porObra = obs.map(o => { const n = obraNum(o, todos), lp = ls.filter(l => l.oid === o.id); return { o, n, lp }; }).filter(x => x.lp.length || F.oid || x.n.V);
  const tl = k => soma(ls.filter(l => l.linha === k));
  app.innerHTML = relBarra('/fin', `
    <label>De <input type="date" value="${F.de}" onchange="UI.rf.de=this.value;render()"></label><label>Até <input type="date" value="${F.ate}" onchange="UI.rf.ate=this.value;render()"></label>
    <select onchange="UI.rf.oid=this.value;render()"><option value="">Todas as obras</option>${finObras().map(o => `<option value="${o.id}" ${F.oid === o.id ? 'selected' : ''}>${esc(o.cod)} · ${esc(o.nome)}</option>`).join('')}</select>
    <select onchange="UI.rf.linha=this.value;render()"><option value="">Todas as linhas</option>${Object.entries({ ...LINHAS, ...LINHAS_FIXO }).map(([k, l]) => `<option value="${k}" ${F.linha === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label><input type="checkbox" ${F.det ? 'checked' : ''} onchange="UI.rf.det=this.checked;render()"> Detalhar lançamentos</label>`) + `
  <div class="rel"><div class="pg">${relTopo('RELATÓRIO DE GASTOS', 'Financeiro · custos por centro de custo e linha de orçamento')}<div class="pg-in">
    <div class="rtitle">${o1 ? `${esc(o1.cod)} · ${esc(o1.nome)}` : 'Todas as obras'}${F.linha ? ` · ${nomeLinha(F.linha)}` : ''}</div><div class="rsub">Período de ${fmtD(F.de)} a ${fmtD(F.ate)} · ${ls.length} lançamento(s) · documento confidencial</div>
    <div class="rk rk8"><div class="d"><b>${brl(soma(ls))}</b><small>Total no período</small></div>${Object.entries(LINHAS).map(([k, l]) => `<div><b>${brl(tl(k))}</b><small>${l}</small></div>`).join('')}${lsFix.length ? `<div><b>${brl(soma(lsFix))}</b><small>Custos fixos</small></div>` : ''}</div>
    ${relFixo(lsFix)}
    <div class="rsec">Orçado × realizado por centro de custo (acumulado da obra até hoje)</div>
    ${porObra.length ? `<table class="rt"><thead><tr><th>Centro de custo</th><th class="r">Valor da obra</th><th class="r">Orçado</th><th class="r">Realizado</th><th class="r">Desvio</th><th class="r">No período</th><th class="r">Margem proj.</th></tr></thead><tbody>
      ${porObra.map(({ o, n, lp }) => `<tr><td><b>${esc(o.cod)}</b> ${esc(o.nome)}</td><td class="r">${brl(n.V)}</td><td class="r">${brl(n.O)}</td><td class="r">${brl(n.R)}</td><td class="r" style="${n.O && n.R > n.O ? 'color:#b23b3b;font-weight:bold' : ''}">${n.O ? `${n.R - n.O > 0 ? '+' : ''}${brl(n.R - n.O)}` : '—'}</td><td class="r">${brl(soma(lp))}</td><td class="r">${pctBR(n.margProj)} <span style="color:#6b6e80;font-size:7.5pt">(meta ${pctBR(n.meta, 0)})</span></td></tr>`).join('')}</tbody></table>` : '<p style="color:#6b6e80">Nenhuma obra com lançamentos no período.</p>'}
    ${(() => { const as = porObra.flatMap(({ o }) => obraAdits(o).map(a => ({ o, a }))); return as.length ? `<div class="rsec">Aditivos (já somados ao valor da obra)</div><table class="rt"><thead><tr><th>Centro de custo</th><th>Aditivo</th><th>Data</th><th>Proposta</th><th>Descrição</th><th class="r">Valor</th></tr></thead><tbody>${as.map(({ o, a }) => `<tr><td><b>${esc(o.cod)}</b> ${esc(o.nome)}</td><td>${String(a.num).padStart(2, '0')}</td><td>${fmtD(a.data)}</td><td>${esc(a.prop || '—')}</td><td>${esc(a.desc || '')}</td><td class="r">${vSin(aditV(a))}</td></tr>`).join('')}</tbody></table>` : ''; })()}
    <div class="rsec">Desvios por linha de orçamento${o1 ? '' : ' (todas as obras)'}</div>
    <table class="rt"><thead><tr><th>Linha</th><th class="r">Orçado</th><th class="r">Realizado (acumulado)</th><th class="r">Desvio</th><th class="r">Consumo</th><th class="r">No período</th></tr></thead><tbody>
      ${Object.entries(LINHAS).map(([k, l]) => { const ob = porObra.reduce((a, x) => a + (+x.n.orc[k] || 0), 0), r = porObra.reduce((a, x) => a + x.n.real[k], 0); return `<tr><td>${l}</td><td class="r">${brl(ob)}</td><td class="r">${brl(r)}</td><td class="r" style="${ob && r > ob ? 'color:#b23b3b;font-weight:bold' : ''}">${ob ? `${r - ob > 0 ? '+' : ''}${brl(r - ob)}` : '—'}</td><td class="r">${ob ? pctBR(r / ob * 100, 0) : '—'}</td><td class="r">${brl(tl(k))}</td></tr>`; }).join('')}</tbody></table>
    ${F.det && ls.length ? `<div class="rsec">Lançamentos do período</div><table class="rt"><thead><tr><th>Data</th>${o1 ? '' : '<th>Centro de custo</th>'}<th>Linha</th><th>Descrição</th><th>Fornecedor</th><th class="c">Situação</th><th class="r">Valor</th></tr></thead><tbody>
      ${ls.map(l => { const o = finObra(l.oid); return `<tr><td style="white-space:nowrap">${fmtD(l.data)}</td>${o1 ? '' : `<td style="white-space:nowrap">${esc(o ? o.cod : '')}</td>`}<td>${nomeLinha(l.linha)}</td><td>${esc(l.desc || '')}${l.doc ? ` <span style="color:#6b6e80">· ${esc(l.doc)}</span>` : ''}</td><td>${esc(l.forn || '')}</td><td class="c">${l.auto ? (l.auto === 'cp' ? 'Conta a pagar' : 'Solicitação') + (l.pago ? ' · paga' : ' · a pagar') : l.pago ? 'Pago' : 'A pagar'}</td><td class="r" style="white-space:nowrap">${brl(l.valor)}</td></tr>`; }).join('')}
      <tr class="tot"><td colspan="${o1 ? 5 : 6}"><b>Total</b></td><td class="r"><b>${brl(soma(ls))}</b></td></tr></tbody></table>` : ''}
    <div class="rass rass2"><div>${esc(CFG.nome || RESPONSAVEL)}<br><span style="color:#6b6e80;font-size:8pt">Emitido por</span></div><div>${assinHtml()}${RESPONSAVEL}<br><span style="color:#6b6e80;font-size:8pt">Brio Engenharia</span></div></div>
  </div>${relRodape('Relatório de gastos · confidencial')}</div></div>`;
}

/* ================= DIÁRIO DE OBRA (RDO) =================
   Um relatório por obra e por dia, com numeração automática por obra (nº 1, 2, 3…).
   Fica em S.rdos (lista própria, mesclada por id/upd como os reembolsos) e vai para a equipe de campo
   junto com as obras dela: quem acompanha a obra preenche pelo celular. Sem valores em R$.
   As fotos do RDO ficam no mesmo banco de fotos, com unidadeId 'rdo:<obra>' e projetoId = id do RDO,
   para não se misturarem com as fotos dos projetos. O PDF é gerado no próprio aparelho (sem servidor). */
const RDO_TEMPO = ['Claro', 'Parcialmente nublado', 'Nublado', 'Chuvoso', 'Chuva forte'];
const RDO_COND = ['Praticável', 'Impraticável'];
const RDO_ATV = { ini: 'Iniciada', and: 'Em andamento', con: 'Concluída', par: 'Paralisada' };
const RDO_ST = { and: 'Em preenchimento', fin: 'Finalizado' };
const RDO_FUNCOES = ['Engenheiro', 'Encarregado', 'Mestre de obras', 'Pedreiro', 'Servente', 'Ajudante', 'Pintor', 'Eletricista', 'Bombeiro hidráulico', 'Gesseiro', 'Carpinteiro', 'Serralheiro', 'Marceneiro', 'Soldador', 'Técnico de segurança', 'Vidraceiro', 'Montador'];
const RDO_EQUIP = ['Ferramentas diversas', 'Andaime', 'Escada', 'Betoneira', 'Martelo rompedor', 'Furadeira', 'Esmerilhadeira', 'Serra mármore', 'Lixadeira', 'Compressor', 'Gerador', 'Caçamba', 'Máquina de solda', 'Pistola de pintura'];
const DIAS_SEM = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const diaSemana = iso => iso ? DIAS_SEM[new Date(iso + 'T12:00').getDay()] : '';
const rdoN3 = n => String(n || 0).padStart(3, '0');
const rdosDa = uid => (S.rdos || []).filter(r => r.uid === uid && !r.del).sort((a, b) => (b.n || 0) - (a.n || 0));
const rdoPorId = id => (S.rdos || []).find(r => r.id === id);
const quemSou = () => ehAdmin() ? RESPONSAVEL : eu().nome;
const rdoTotMo = r => (r.mo || []).reduce((a, m) => a + (+m.q || 0), 0);
function prazoRdo(u, dia) {
  if (!u.inicio || !u.termino) return null;
  const tot = difDias(u.inicio, u.termino) + 1;
  return { tot, dec: Math.max(0, Math.min(tot, difDias(u.inicio, dia) + 1)), venc: Math.max(0, difDias(dia, u.termino)) };
}
/* ---------- endereço completo da obra (com CEP) e acompanhamento: usados no diário de obra e nos suprimentos ---------- */
const endCompleto = u => !u ? '' : [String(u.endereco || '').trim(), u.cep ? `CEP ${u.cep}` : ''].filter(Boolean).join(' · ');
const acompTxt = u => !u || !u.acomp ? '' : u.acomp + (u.acompTel ? ` · ${MASCARAS.tel(u.acompTel)}` : '');
// responsável do RDO = acompanhamento da obra (o padrão antigo era o nome do Danilo; um nome digitado à mão é mantido)
const rdoResp = (r, u) => r.resp && r.resp !== RESPONSAVEL ? r.resp : (u && u.acomp) || RESPONSAVEL;
const locOuEnd = (loc, u) => loc && (!u || loc.trim() !== String(u.endereco || '').trim()) ? loc : endCompleto(u) || loc || ''; // o endereço antigo sem CEP vira o completo
const supLocal = (s, u) => locOuEnd(s.local, u);
const supReceb = (s, u) => s.receb != null && s.receb !== '' ? s.receb : acompTxt(u);
let _cepT = null;
function cepBuscar(v) { // CEP completo → preenche rua, bairro e cidade/UF (número e complemento ficam com você)
  const d = String(v).replace(/\D/g, ''), en = $('#mu-endereco'); clearTimeout(_cepT); if (d.length !== 8 || !en) return;
  _cepT = setTimeout(async () => { try {
    const r = await fetch(`https://viacep.com.br/ws/${d}/json/`).then(x => x.json()); if (!r || r.erro) return toast('CEP não encontrado.');
    const resto = [r.bairro, `${r.localidade}/${r.uf}`].filter(Boolean).join(', ');
    const novo = r.logradouro ? `${r.logradouro}, nº , ${resto}` : resto;
    if (!en.value.trim() || confirm(`Trocar o endereço por:\n${novo}?`)) { en.value = novo; en.focus(); }
  } catch (e) { toast('Sem conexão para buscar o CEP.'); } }, 300);
}
let _rdoId = null;
function rdoNovo(uid) {
  const u = unidade(uid); if (!u) return;
  const hoje = isoDia(), ja = rdosDa(uid).find(r => r.data === hoje);
  if (ja) { toast(`O RDO de hoje já existe (nº ${rdoN3(ja.n)}).`); return ir(`/rdo/${encodeURIComponent(uid)}/${ja.id}`); }
  const ant = rdosDa(uid)[0], n = 1 + Math.max(0, ...(S.rdos || []).filter(r => r.uid === uid).map(r => +r.n || 0));
  const r = { id: 'rdo-' + novoId(), uid, n, data: hoje, status: 'and',
    clima: { manha: { tempo: 'Claro', cond: 'Praticável' }, tarde: { tempo: 'Claro', cond: 'Praticável' } },
    mo: ant ? JSON.parse(JSON.stringify(ant.mo || [])) : [{ f: 'Encarregado', q: 1, tipo: 'Própria' }],
    eq: ant ? JSON.parse(JSON.stringify(ant.eq || [])) : [{ n: 'Ferramentas diversas', q: 1 }],
    atv: [], ocor: '', obs: '', local: endCompleto(u) || (ant && ant.local) || '', resp: u.acomp || RESPONSAVEL,
    criadoPor: quemSou(), criado: agora(), modPor: quemSou(), upd: agora() };
  (S.rdos = S.rdos || []).push(r); salvar();
  if (ant) toast('Equipe e equipamentos copiados do RDO anterior. Ajuste o que mudou.', 3200);
  ir(`/rdo/${encodeURIComponent(uid)}/${r.id}`);
}
function rdoMud(fn, redesenhar) {
  const r = rdoPorId(_rdoId); if (!r) return;
  fn(r); r.upd = agora(); r.modPor = quemSou(); salvar(); if (redesenhar) render();
}
const rdoSet = (k, v, red) => rdoMud(r => { r[k] = v; }, red);
const rdoClima = (per, k, v) => rdoMud(r => { r.clima = r.clima || {}; r.clima[per] = { ...(r.clima[per] || {}), [k]: v }; });
const rdoItem = (lista, i, k, v) => rdoMud(r => { if (r[lista] && r[lista][i]) r[lista][i][k] = v; });
function rdoAdd(lista) {
  rdoMud(r => { r[lista] = r[lista] || []; r[lista].push(lista === 'mo' ? { f: '', q: 1, tipo: 'Própria' } : lista === 'eq' ? { n: '', q: 1 } : { id: novoId(), txt: '', st: 'and' }); }, true);
  setTimeout(() => { const el = $$(`[data-l="${lista}"]`).pop(); if (el) el.focus(); }, 60);
}
function rdoDel(lista, i) { rdoMud(r => { (r[lista] || []).splice(i, 1); }, true); }
function rdoDoProjeto(uid, pid) {
  const p = projeto(unidade(uid), pid); if (!p) return;
  rdoMud(r => { r.atv = r.atv || []; r.atv.push({ id: novoId(), pid, txt: `${p.item} · ${p.desc}`, st: p.status === 'con' ? 'con' : p.status === 'nao' ? 'ini' : 'and' }); }, true);
}
function rdoExcluir(uid, rid) {
  const r = rdoPorId(rid); if (!r || !confirm(`Excluir o RDO nº ${rdoN3(r.n)} de ${fmtD(r.data)}? O número não é reaproveitado.`)) return;
  r.del = true; r.upd = agora(); r.modPor = quemSou(); salvar(); ir(`/rdo/${encodeURIComponent(uid)}`);
}
/* fotos do RDO (câmera ou galeria) */
function rdoPedirFotos(rid) { _fotoAlvo = { rdo: rid }; const inp = $('#file-foto'); inp.value = ''; inp.click(); }
async function rdoReceberFotos(files) {
  const r = rdoPorId(_fotoAlvo.rdo), u = r && unidade(r.uid); if (!u) return;
  toast(`Processando ${files.length} foto(s)…`, 8000); let n = 0;
  for (const file of files) {
    try {
      const data = new Date(file.lastModified && Math.abs(agora() - file.lastModified) < 864e5 * 400 ? file.lastModified : agora()).toISOString();
      const { blob, thumb, w, h } = await processarFoto(file, ''); // sem carimbo: data e hora vão na legenda do PDF
      const d = new Date(data), car = `${d.getFullYear()}${z2(d.getMonth() + 1)}${z2(d.getDate())}-${z2(d.getHours())}${z2(d.getMinutes())}`;
      const f = { id: novoId(), unidadeId: 'rdo:' + u.id, projetoId: r.id, fase: 'rdo', semCarimbo: true, legenda: '', data, noRel: true, blob, thumb, w, h, synced: false, del: false, upd: agora() };
      f.path = `fotos/${nomeArq(`${z2(u.ordem ?? 0)} ${u.nome}`)}/RDO/rdo-${rdoN3(r.n)}-${car}-${f.id}.jpg`;
      await DB.fotoPut(f); n++;
    } catch (e) { console.error(e); }
  }
  r.upd = agora(); r.modPor = quemSou(); S.alterado = agora(); await DB.put('state', S);
  toast(`${n} foto(s) no RDO nº ${rdoN3(r.n)}`); syncAgendar(3000); render();
}
async function rdoLegenda(fid, v) {
  const f = await DB.fotoGet(fid); if (!f) return; f.legenda = v.trim(); f.upd = agora(); await DB.fotoPut(f);
  S.alterado = agora(); await DB.put('state', S); syncAgendar(4000);
}

/* ---------- telas ---------- */
async function telaRdoLista(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const ls = rdosDa(uid), nf = {};
  (await DB.fotosPor('uni', 'rdo:' + uid)).filter(f => !f.del).forEach(f => { nf[f.projetoId] = (nf[f.projetoId] || 0) + 1; });
  app.innerHTML = topo({ titulo: 'Diário de obra', sub: `${u.nome} · ${ls.length} relatório(s)`, voltar: `/u/${encodeURIComponent(uid)}` }) + `
  <div class="wrap">
    <div class="card rdohero"><div><b>Relatório Diário de Obra (RDO)</b><span class="muted">Registre o dia: clima, equipe, equipamentos, atividades, ocorrências e fotos. A numeração é automática e o PDF sai pronto para salvar no Drive ou enviar ao cliente.</span></div>
      <button class="btn gold" onclick="rdoNovo('${esc(uid)}')">${ICO.plus} Novo RDO de hoje</button></div>
    ${ls.length ? ls.map(r => `<div class="card rdoc" onclick="ir('/rdo/${encodeURIComponent(uid)}/${r.id}')">
      <div class="rdon"><small>RDO nº</small><b>${rdoN3(r.n)}</b></div>
      <div class="rdoi"><b>${fmtD(r.data)} · ${diaSemana(r.data)}</b><span>${(r.atv || []).length} atividade(s) · ${rdoTotMo(r)} pessoa(s) · ${nf[r.id] || 0} foto(s)</span><span class="muted">por ${esc(r.criadoPor || '—')} · atualizado ${fmtTs(r.upd)}</span></div>
      <div class="rdoa"><span class="rdost ${r.status}">${RDO_ST[r.status] || ''}</span><button class="btn sm lt" onclick="event.stopPropagation();rdoPdf('${r.id}')">${ICO.doc} PDF</button></div>
    </div>`).join('') : '<div class="vazio">Nenhum diário ainda. Toque em “Novo RDO de hoje”.</div>'}
  </div>`;
}
async function telaRdo(app, uid, rid) {
  const u = unidade(uid), r = rdoPorId(rid); if (!u || !r || r.del) return ir(`/rdo/${encodeURIComponent(uid)}`);
  _rdoId = rid;
  const fotos = (await DB.fotosPor('proj', rid)).filter(f => !f.del).sort((a, b) => a.data.localeCompare(b.data));
  const pz = prazoRdo(u, r.data), cl = r.clima || {};
  const sel = (opts, v, on) => `<select class="i" onchange="${on}">${opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  const xb = (lista, i) => `<button class="rdox" title="Remover" onclick="rdoDel('${lista}',${i})">✕</button>`;
  const projs = u.projetos.filter(p => p.status !== 'can');
  app.innerHTML = topo({ titulo: `RDO nº ${rdoN3(r.n)}`, sub: `${u.nome} · ${fmtD(r.data)} · ${diaSemana(r.data)}`, voltar: `/rdo/${encodeURIComponent(uid)}`,
    acoes: `<button class="ico" onclick="rdoPdf('${rid}')">${ICO.doc} PDF</button>` }) + `
  <div class="wrap rdoed">
    <div class="card">
      <div class="rdo3">
        <div><label class="f">Data do relatório</label><input class="i" type="date" value="${r.data}" onchange="rdoSet('data', this.value, true)"></div>
        <div><label class="f">Situação</label><select class="i" onchange="rdoSet('status', this.value)">${Object.entries(RDO_ST).map(([k, v]) => `<option value="${k}" ${r.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div><label class="f">Responsável (acompanhamento)</label><input class="i" value="${esc(rdoResp(r, u))}" oninput="rdoSet('resp', this.value)"></div>
      </div>
      <label class="f">Local / endereço da obra</label><input class="i" value="${esc(locOuEnd(r.local, u))}" placeholder="Ex.: Av. Rio Branco, 138 - 14º andar" oninput="rdoSet('local', this.value)">
      <div class="rdokv"><span>Prazo contratual <b>${pz ? `${pz.tot} dias` : '—'}</b></span><span>Decorrido <b>${pz ? `${pz.dec} dias` : '—'}</b></span><span>A vencer <b>${pz ? `${pz.venc} dias` : '—'}</b></span><span class="muted">${u.inicio ? `${fmtD(u.inicio)} a ${fmtD(u.termino)}` : 'Informe início e término em “Editar dados” da obra'}</span></div>
    </div>

    <div class="card"><h3 class="rdoh">Condição climática</h3>
      ${['manha', 'tarde'].map(per => `<div class="rdocl"><b>${per === 'manha' ? 'Manhã' : 'Tarde'}</b>${sel(RDO_TEMPO, (cl[per] || {}).tempo, `rdoClima('${per}','tempo',this.value)`)}${sel(RDO_COND, (cl[per] || {}).cond, `rdoClima('${per}','cond',this.value)`)}</div>`).join('')}
    </div>

    <div class="card"><h3 class="rdoh">Mão de obra <span class="muted">${rdoTotMo(r)} pessoa(s)</span></h3>
      <datalist id="rdo-funcoes">${RDO_FUNCOES.map(f => `<option value="${esc(f)}">`).join('')}</datalist>
      ${(r.mo || []).map((m, i) => `<div class="rdomo"><input class="i" data-l="mo" list="rdo-funcoes" placeholder="Função ou nome" value="${esc(m.f || '')}" oninput="rdoItem('mo',${i},'f',this.value)">
        <input class="i" type="number" min="0" inputmode="numeric" value="${+m.q || 0}" oninput="rdoItem('mo',${i},'q',+this.value||0)" onchange="render()">
        ${sel(['Própria', 'Terceirizada'], m.tipo || 'Própria', `rdoItem('mo',${i},'tipo',this.value)`)}${xb('mo', i)}</div>`).join('') || '<p class="muted">Ninguém informado.</p>'}
      <button class="btn sm lt" onclick="rdoAdd('mo')">${ICO.plus} Função</button>
    </div>

    <div class="card"><h3 class="rdoh">Equipamentos <span class="muted">${(r.eq || []).length}</span></h3>
      <datalist id="rdo-equip">${RDO_EQUIP.map(f => `<option value="${esc(f)}">`).join('')}</datalist>
      ${(r.eq || []).map((m, i) => `<div class="rdoeq"><input class="i" data-l="eq" list="rdo-equip" placeholder="Equipamento" value="${esc(m.n || '')}" oninput="rdoItem('eq',${i},'n',this.value)">
        <input class="i" type="number" min="0" inputmode="numeric" value="${+m.q || 0}" oninput="rdoItem('eq',${i},'q',+this.value||0)">${xb('eq', i)}</div>`).join('') || '<p class="muted">Nenhum equipamento informado.</p>'}
      <button class="btn sm lt" onclick="rdoAdd('eq')">${ICO.plus} Equipamento</button>
    </div>

    <div class="card"><h3 class="rdoh">Atividades do dia <span class="muted">${(r.atv || []).length}</span></h3>
      ${(r.atv || []).map((a, i) => `<div class="rdoat"><textarea class="i" data-l="atv" placeholder="Descreva o serviço executado" oninput="rdoItem('atv',${i},'txt',this.value)">${esc(a.txt || '')}</textarea>
        <div class="rdoatb"><select class="i" onchange="rdoItem('atv',${i},'st',this.value)">${Object.entries(RDO_ATV).map(([k, v]) => `<option value="${k}" ${a.st === k ? 'selected' : ''}>${v}</option>`).join('')}</select>${xb('atv', i)}</div></div>`).join('') || '<p class="muted">Nenhuma atividade ainda.</p>'}
      <div class="acts" style="margin-top:8px"><button class="btn sm lt" onclick="rdoAdd('atv')">${ICO.plus} Atividade</button>
        ${projs.length ? `<select class="i rdoproj" onchange="if(this.value)rdoDoProjeto('${esc(uid)}',this.value)"><option value="">+ Puxar de um projeto da obra…</option>${projs.map(p => `<option value="${esc(p.id)}">${esc(p.item)} · ${esc(String(p.desc).slice(0, 70))}</option>`).join('')}</select>` : ''}</div>
    </div>

    <div class="card"><h3 class="rdoh">Ocorrências</h3>
      <textarea class="i" placeholder="Interferências, atrasos, acidentes, visitas, falta de material, chuva…" oninput="rdoSet('ocor', this.value)">${esc(r.ocor || '')}</textarea>
      <h3 class="rdoh" style="margin-top:14px">Observações / comentários</h3>
      <textarea class="i" placeholder="Orientações, pedidos do cliente, próximos passos…" oninput="rdoSet('obs', this.value)">${esc(r.obs || '')}</textarea>
    </div>

    <div class="card"><h3 class="rdoh">Fotos <span class="muted">${fotos.length}</span></h3>
      <div class="rdofotos">${fotos.map(f => { const src = f.thumb ? urlDe(f.thumb) : f.blob ? urlDe(f.blob) : ''; return `<div class="rdof"><button class="fth" data-f="${f.id}" onclick="verFoto('${f.id}')">${src ? `<img src="${src}" loading="lazy">` : fotoEspera(f)}<span>${fmtDH(f.data).slice(11)}</span>${f.synced ? '' : '<i class="nup" title="ainda não sincronizada"></i>'}</button>
        <input class="i" placeholder="Legenda da foto" value="${esc(f.legenda || '')}" onchange="rdoLegenda('${f.id}', this.value)"></div>`; }).join('')}</div>
      <button class="btn" style="margin-top:10px" onclick="rdoPedirFotos('${rid}')">${ICO.cam} Adicionar fotos</button>
    </div>

    <div class="acts rdofim"><button class="btn gold" onclick="rdoPdf('${rid}')">${ICO.doc} Gerar PDF do RDO nº ${rdoN3(r.n)}</button><span style="flex:1"></span>
      <button class="btn red" onclick="rdoExcluir('${esc(uid)}','${rid}')">Excluir RDO</button></div>
    <p class="muted" style="margin-top:12px">Criado por ${esc(r.criadoPor || '—')} em ${fmtTs(r.criado)} · última modificação: ${esc(r.modPor || '—')} em ${fmtTs(r.upd)}. Tudo fica salvo sozinho no aparelho e sincroniza com a Brio quando houver internet.</p>
  </div>`;
}

/* ---------- PDF gerado no aparelho (texto em Helvetica + fotos JPEG) ---------- */
const PDF_W = 595.28, PDF_H = 841.89;
const PDF_ANSI = { 8211: 150, 8212: 151, 8216: 145, 8217: 146, 8218: 130, 8220: 147, 8221: 148, 8226: 149, 8230: 133, 8364: 128, 8482: 153, 8249: 139, 8250: 155 };
function pdfTxt(s) {
  let o = '';
  for (const ch of String(s ?? '')) {
    let c = ch.codePointAt(0);
    if (c < 32 || (c >= 127 && c < 160)) c = 32; else if (c > 255) c = PDF_ANSI[c] || 63;
    const x = String.fromCharCode(c); o += (x === '(' || x === ')' || x === '\\') ? '\\' + x : x;
  }
  return o;
}
const _pdfCtx = document.createElement('canvas').getContext('2d');
function pdfLarg(s, sz, b) { _pdfCtx.font = `${b ? 'bold ' : ''}${sz}px Arial, Helvetica, sans-serif`; return _pdfCtx.measureText(String(s ?? '')).width; }
function pdfQuebra(s, sz, b, w) {
  const out = [];
  for (const par of String(s ?? '').split(/\r?\n/)) {
    let l = '';
    for (let p of par.split(/\s+/).filter(Boolean)) {
      while (pdfLarg(p, sz, b) > w && p.length > 1) { let k = p.length - 1; while (k > 1 && pdfLarg(p.slice(0, k), sz, b) > w) k--; if (l) { out.push(l); l = ''; } out.push(p.slice(0, k)); p = p.slice(k); }
      const t = l ? l + ' ' + p : p;
      if (pdfLarg(t, sz, b) <= w) l = t; else { out.push(l); l = p; }
    }
    out.push(l);
  }
  return out;
}
class PdfDoc {
  constructor() { this.pgs = []; this.imgs = []; this.pg = null; }
  static rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => (v / 255).toFixed(3)).join(' '); }
  nova() { this.pg = []; this.pgs.push(this.pg); }
  ret(x, y, w, h, fill, stroke, lw = 0.6) { // y = topo do retângulo
    let s = ''; if (fill) s += PdfDoc.rgb(fill) + ' rg '; if (stroke) s += `${PdfDoc.rgb(stroke)} RG ${lw} w `;
    this.pg.push(s + `${x.toFixed(2)} ${(PDF_H - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fill && stroke ? 'B' : fill ? 'f' : 'S'}`);
  }
  linha(x1, y1, x2, y2, cor = '#D9D4C9', lw = 0.6) { this.pg.push(`${PdfDoc.rgb(cor)} RG ${lw} w ${x1.toFixed(2)} ${(PDF_H - y1).toFixed(2)} m ${x2.toFixed(2)} ${(PDF_H - y2).toFixed(2)} l S`); }
  txt(x, y, s, sz = 9, b = false, cor = '#1F2333', alin = 'l') { // y = linha de base
    if (alin !== 'l') { const w = pdfLarg(s, sz, b); x = alin === 'r' ? x - w : x - w / 2; }
    this.pg.push(`BT /${b ? 'F2' : 'F1'} ${sz} Tf ${PdfDoc.rgb(cor)} rg ${x.toFixed(2)} ${(PDF_H - y).toFixed(2)} Td (${pdfTxt(s)}) Tj ET`);
  }
  txtAj(x, y, s, sz, b, cor, larg, ls = 0) { // texto na largura medida na tela; ✓ ✗ ○ → saem em ZapfDingbats
    const ps = []; for (const ch of pdfLimpa(s)) { const z = PDF_ZAPF[ch] ? 1 : 0, u = ps[ps.length - 1]; if (u && u.z === z) u.s += ch; else ps.push({ z, s: ch }); }
    let w = 0; ps.forEach(p => { p.w = (p.z ? p.s.length * 0.8 : pdfAfm(p.s, b)) * sz + [...p.s].length * ls; w += p.w; }); if (!w) return;
    const k = Math.max(0.6, Math.min(1.4, larg / w)), tz = Math.abs(k - 1) > 0.004 ? k : 1;
    ps.forEach(p => { this.pg.push(`BT /${p.z ? 'F3' : b ? 'F2' : 'F1'} ${sz.toFixed(2)} Tf ${(tz * 100).toFixed(1)} Tz ${ls.toFixed(2)} Tc ${PdfDoc.rgb(cor)} rg ${x.toFixed(2)} ${(PDF_H - y).toFixed(2)} Td (${p.z ? [...p.s].map(c => PDF_ZAPF[c]).join('') : pdfTxt(p.s)}) Tj 100 Tz 0 Tc ET`); x += p.w * tz; });
  }
  retR(x, y, w, h, r, fill, stroke, lw = 0.6) {
    if (stroke) { x += lw / 2; y += lw / 2; w -= lw; h -= lw; } r = Math.max(0, Math.min(r, w / 2, h / 2)); const c = r * 0.448, f = v => v.toFixed(2), B = PDF_H - y - h, T = PDF_H - y, D = x + w;
    let s = ''; if (fill) s += PdfDoc.rgb(fill) + ' rg '; if (stroke) s += `${PdfDoc.rgb(stroke)} RG ${f(lw)} w `;
    this.pg.push(s + `${f(x + r)} ${f(B)} m ${f(D - r)} ${f(B)} l ${f(D - c)} ${f(B)} ${f(D)} ${f(B + c)} ${f(D)} ${f(B + r)} c ${f(D)} ${f(T - r)} l ${f(D)} ${f(T - c)} ${f(D - c)} ${f(T)} ${f(D - r)} ${f(T)} c ${f(x + r)} ${f(T)} l ${f(x + c)} ${f(T)} ${f(x)} ${f(T - c)} ${f(x)} ${f(T - r)} c ${f(x)} ${f(B + r)} l ${f(x)} ${f(B + c)} ${f(x + c)} ${f(B)} ${f(x + r)} ${f(B)} c h ${fill && stroke ? 'B' : fill ? 'f' : 'S'}`);
  }
  addImg(bytes, w, h) { this.imgs.push({ bytes, w, h }); return this.imgs.length - 1; }
  img(i, x, y, w, h, mult) { this.pg.push(`q ${mult ? '/GM gs ' : ''}${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${(PDF_H - y - h).toFixed(2)} cm /Im${i} Do Q`); }
  gerar(titulo) {
    const partes = [], offs = []; let tam = 0;
    const put = p => { partes.push(p); tam += p.length; };
    const obj = (n, ...corpo) => { offs[n] = tam; put(`${n} 0 obj\n`); corpo.forEach(put); put('\nendobj\n'); };
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const nI = 6, nP = nI + this.imgs.length, nObj = nP + this.pgs.length * 2;
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Kids [${this.pgs.map((_, i) => `${nP + i * 2} 0 R`).join(' ')}] /Count ${this.pgs.length} >>`);
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    obj(5, `<< /Title (${pdfTxt(titulo || '')}) /Author (Brio Engenharia) /Producer (Brio Obras) >>`);
    this.imgs.forEach((im, i) => obj(nI + i, `<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`, im.bytes, '\nendstream'));
    const xo = this.imgs.map((_, i) => `/Im${i} ${nI + i} 0 R`).join(' ');
    this.pgs.forEach((ops, i) => {
      const c = ops.join('\n');
      obj(nP + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_W} ${PDF_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 << /Type /Font /Subtype /Type1 /BaseFont /ZapfDingbats >> >> /ExtGState << /GM << /BM /Multiply >> >> /XObject << ${xo} >> >> /Contents ${nP + i * 2 + 1} 0 R >>`);
      obj(nP + i * 2 + 1, `<< /Length ${c.length} >>\nstream\n`, c, '\nendstream');
    });
    const xref = tam; let x = `xref\n0 ${nObj}\n0000000000 65535 f \n`;
    for (let n = 1; n < nObj; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
    put(x + `trailer\n<< /Size ${nObj} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(tam); let o = 0;
    for (const p of partes) { if (typeof p === 'string') { for (let i = 0; i < p.length; i++) out[o++] = p.charCodeAt(i) & 255; } else { out.set(p, o); o += p.length; } }
    return new Blob([out], { type: 'application/pdf' });
  }
}
async function pdfJpeg(fonte, max, fundo, q = 0.82, corte = 0) { // reamostra para JPEG RGB (fotos e logo); corte = px removidos do rodapé
  const im = await carregarImg(fonte); const ch = Math.max(1, im.naturalHeight - corte); let w = im.naturalWidth, h = ch; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  g.fillStyle = fundo || '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, im.naturalWidth, ch, 0, 0, w, h);
  return { bytes: new Uint8Array(await (await canvasBlob(cv, q)).arrayBuffer()), w, h };
}
let _rdoLogo = null;
async function rdoLogo() { if (_rdoLogo) return _rdoLogo; try { const b = await (await fetch('logo-branco.png')).blob(); _rdoLogo = await pdfJpeg(b, 600, '#111143', 0.92); } catch (e) { _rdoLogo = null; } return _rdoLogo; }

/* ---------- v3.32: PDF de QUALQUER relatório gerado no aparelho (sem a tela de impressão) ----------
   Monta uma cópia do relatório em largura A4 num quadro invisível (sem os estilos de celular), lê a posição de cada
   texto, fundo, borda e foto e desenha tudo no PdfDoc, escolhendo onde quebrar as páginas (sem cortar linha nem foto). */
const PDF_AFM = [
  '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584',
  '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'].map(t => t.split(' ').map(Number));
const PDF_AFMX = { '·': [278, 278], '–': [556, 556], '—': [1000, 1000], '•': [350, 350], '…': [1000, 1000], 'º': [365, 365], 'ª': [370, 370], '“': [333, 500], '”': [333, 500], '‘': [222, 278], '’': [222, 278], '²': [333, 333], '³': [333, 333], '°': [400, 400], '×': [584, 584], '‹': [333, 333], '›': [333, 333] };
const pdfAfm = (s, b) => { let w = 0; for (const ch of s.normalize('NFC')) { const c = ch.normalize('NFD').charCodeAt(0); w += PDF_AFMX[ch] ? PDF_AFMX[ch][b ? 1 : 0] : c >= 32 && c < 127 ? PDF_AFM[b ? 1 : 0][c - 32] : 556; } return w / 1000; };
const PDF_ZAPF = { '✓': '3', '✔': '4', '✗': '7', '✘': '8', '○': 'm', '●': 'l', '★': 'H', '→': '\xD5' };
const pdfLimpa = s => s.replace(/\u2212/g, '-').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[\u00A0\u2009\u202F]/g, ' ').replace(/[\u{1F000}-\u{1FFFF}\u2600-\u2704\u2706-\u2712\uFE0F\u200B-\u200D]/gu, '');
function pdfCor(c, sobre = [255, 255, 255]) { // rgb/rgba → [r,g,b] já misturado com o fundo; null = transparente
  const m = String(c || '').match(/[\d.]+/g); if (!m || m.length < 3) return null; const a = m.length > 3 ? +m[3] : 1; if (!a) return null;
  return [0, 1, 2].map(i => Math.round(+m[i] * a + sobre[i] * (1 - a)));
}
const pdfHex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

async function relParaPdf(titulo) {
  const orig = document.querySelector('.rel'); if (!orig) throw new Error('relatório não encontrado');
  const css = await (await fetch('app.css')).text();
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = 'position:fixed;left:-12000px;top:0;width:1000px;height:1300px;border:0;visibility:hidden';
  document.body.appendChild(fr);
  try {
    const fd = fr.contentDocument, fw = fr.contentWindow;
    fd.open(); fd.write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><base href="' + document.baseURI.replace(/#.*$/, '') + '"></head><body></body></html>'); fd.close();
    const st = fd.createElement('style'); st.textContent = css + '\nhtml{-webkit-text-size-adjust:100%;text-size-adjust:100%}html,body,.rel{background:#fff!important;padding:0!important;margin:0!important}.pg{zoom:1!important;margin:0!important;box-shadow:none!important;min-height:0!important;padding-bottom:0!important}.rfoot{display:none!important}'; fd.head.appendChild(st);
    fd.body.appendChild(fd.importNode(orig, true));
    fd.querySelectorAll('img').forEach(i => i.removeAttribute('loading'));
    await Promise.all([...fd.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 15000); })));
    if (fd.fonts && fd.fonts.ready) await fd.fonts.ready;
    const K = 0.75, d = new PdfDoc(), fotosN = fd.querySelectorAll('figure img').length, maxFoto = fotosN > 60 ? 640 : fotosN > 30 ? 800 : 1000;
    const logo = await rdoLogo(), iLogo = logo ? d.addImg(logo.bytes, logo.w, logo.h) : -1;
    const rods = [], origPgs = [...orig.querySelectorAll('.pg')], cacheImg = new Map();
    const pgs = [...fd.querySelectorAll('.pg')];
    for (let n = 0; n < pgs.length; n++) {
      const pg = pgs[n], R0 = pg.getBoundingClientRect(), ox = R0.left, oy = R0.top, X = v => (v - ox) * K, its = [], atomos = [], tabs = [];
      const caixa = e => { const r = e.getBoundingClientRect(); return { x: X(r.left), y: (r.top - oy) * K, w: r.width * K, h: r.height * K }; };
      const limpo = t => t.replace(/\s+/g, ' ').trim();
      const subt = [limpo((pg.querySelector('.rh .rt b') || {}).textContent || titulo), limpo((pg.querySelector('.rtitle') || {}).textContent || '')];
      const rodape = origPgs[n] && origPgs[n].querySelector('.rfoot span:last-child');
      const andar = async (el, fundo, tb) => {
        const cs = fw.getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'collapse' || +cs.opacity === 0) return;
        const tag = el.tagName.toLowerCase(), c = caixa(el); let f = fundo;
        if (tag === 'style' || tag === 'script' || (el !== pg && el.classList.contains('no-print'))) return;
        if (tag === 'table') { const h = el.tHead; tabs.push({ y: c.y, f: c.y + c.h, hy: h ? caixa(h).y : 0, hh: h ? caixa(h).h : 0 }); tb = tabs.length - 1; }
        const cab = tag === 'thead' || (el.parentElement && el.closest('thead')) ? tb : -1, pôr = o => its.push({ cab, ...o });
        if (el !== pg && cs.display !== 'inline' || (tag === 'span' && c.w)) {
          let bg = pdfCor(cs.backgroundColor, fundo);
          if (!bg && /gradient/.test(cs.backgroundImage)) bg = pdfCor((cs.backgroundImage.match(/rgba?\([^)]*\)/) || [])[0], fundo);
          if (bg && el !== pg) f = bg;
          const L = ['Top', 'Right', 'Bottom', 'Left'].map(s => ({ w: cs['border' + s + 'Style'] === 'none' || cs['border' + s + 'Style'] === 'hidden' ? 0 : parseFloat(cs['border' + s + 'Width']) * K, c: pdfCor(cs['border' + s + 'Color'], fundo) }));
          const raio = Math.min(parseFloat(cs.borderTopLeftRadius) * K || 0, c.w / 2, c.h / 2), igual = L.every(b => b.w > 0 && b.c && b.w === L[0].w && String(b.c) === String(L[0].c));
          if (c.w > 0 && c.h > 0) {
            if (raio > 0.5 && (bg || igual)) pôr({ y: c.y, h: c.h, t: 'rr', x: c.x, w: c.w, r: raio, fill: bg && pdfHex(bg), st: igual ? pdfHex(L[0].c) : null, lw: L[0].w });
            else if (bg) pôr({ y: c.y, h: c.h, t: 'r', x: c.x, w: c.w, fill: pdfHex(bg) });
            if (!(raio > 0.5 && igual)) L.forEach((b, i) => { if (!b.w || !b.c) return; const q = i === 0 ? [c.x, c.y, c.w, b.w] : i === 1 ? [c.x + c.w - b.w, c.y, b.w, c.h] : i === 2 ? [c.x, c.y + c.h - b.w, c.w, b.w] : [c.x, c.y, b.w, c.h]; pôr({ t: 'r', x: q[0], y: q[1], w: q[2], h: q[3], fill: pdfHex(b.c) }); });
          }
        }
        if (tag === 'img') {
          if (!el.naturalWidth || !c.w || !c.h) return;
          const cover = cs.objectFit === 'cover', cont = cs.objectFit === 'contain', mult = cs.mixBlendMode === 'multiply', foto = !!el.closest('figure'); let { x, y, w, h } = c;
          let sx = 0, sy = 0, sw = el.naturalWidth, sh = el.naturalHeight;
          if (cover) { const s = Math.max(w / sw, h / sh), nw = w / s, nh = h / s; sx = (sw - nw) / 2; sy = (sh - nh) / 2; sw = nw; sh = nh; }
          else if (cont) { const s = Math.min(w / sw, h / sh); x += (w - sw * s) / 2; y += (h - sh * s) / 2; w = sw * s; h = sh * s; }
          const k = Math.min(1, (foto ? maxFoto : 900) / Math.max(sw, sh)), chave = el.src + '|' + pdfHex(fundo) + Math.round(w / h * 100); let id = cacheImg.get(chave);
          if (id === undefined) {
            const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k)); const g = cv.getContext('2d');
            g.fillStyle = pdfHex(mult ? [255, 255, 255] : fundo); g.fillRect(0, 0, cv.width, cv.height); g.drawImage(el, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
            id = d.addImg(new Uint8Array(await (await canvasBlob(cv, foto ? 0.78 : 0.92)).arrayBuffer()), cv.width, cv.height); cacheImg.set(chave, id); cv.width = cv.height = 1;
          }
          pôr({ t: 'i', x, y, w, h, id, mult }); return;
        }
        if (tag === 'svg') {
          if (!c.w || !c.h) return;
          const s = el.cloneNode(true), q = 3; s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', c.w / K * q); s.setAttribute('height', c.h / K * q); s.setAttribute('style', `color:${cs.color}`);
          ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'].forEach(a => { if (!s.hasAttribute(a) && cs.getPropertyValue(a)) s.setAttribute(a, cs.getPropertyValue(a)); });
          try {
            const im = new Image(); await new Promise((ok, er) => { im.onload = ok; im.onerror = er; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); });
            const cv = document.createElement('canvas'); cv.width = Math.round(c.w / K * q); cv.height = Math.round(c.h / K * q); const g = cv.getContext('2d'); g.fillStyle = pdfHex(fundo); g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
            pôr({ t: 'i', x: c.x, y: c.y, w: c.w, h: c.h, id: d.addImg(new Uint8Array(await (await canvasBlob(cv, 0.92)).arrayBuffer()), cv.width, cv.height) }); atomos.push([c.y, c.y + c.h]);
          } catch (e) { /* gráfico ilegível neste aparelho: segue sem ele */ }
          return;
        }
        for (const no of el.childNodes) {
          if (no.nodeType === 1) { await andar(no, f, tb); continue; }
          if (no.nodeType !== 3 || !no.nodeValue.trim()) continue;
          const sz = parseFloat(cs.fontSize), b = (parseInt(cs.fontWeight) || 400) >= 600, cor = pdfHex(pdfCor(cs.color, f) || [0, 0, 0]), ls = parseFloat(cs.letterSpacing) || 0, maius = cs.textTransform === 'uppercase';
          const rg = fd.createRange(), v = no.nodeValue, re = /\S+/g; let m, ln = null; const linhas = [];
          const junta = (t, r, sep) => { if (ln && Math.abs(r.top - ln.top) < r.height * 0.4 && r.left >= ln.l - 1) { ln.s += (sep ? ' ' : '') + t; ln.r = r.right; } else { ln = { s: t, l: r.left, r: r.right, top: r.top, h: r.height }; linhas.push(ln); } };
          while ((m = re.exec(v))) {
            rg.setStart(no, m.index); rg.setEnd(no, m.index + m[0].length); const rs = rg.getClientRects(); if (!rs.length) continue;
            if (rs.length === 1 || [...rs].every(r => Math.abs(r.top - rs[0].top) < 2)) junta(m[0], rg.getBoundingClientRect(), true);
            else for (let i = 0; i < m[0].length; i++) { rg.setStart(no, m.index + i); rg.setEnd(no, m.index + i + 1); junta(m[0][i], rg.getBoundingClientRect(), i === 0); }
          }
          linhas.forEach(l => { const y = (l.top - oy) * K, h = l.h * K; atomos.push([y, y + h]); pôr({ t: 't', x: X(l.l), y, h, w: (l.r - l.l) * K, s: maius ? l.s.toLocaleUpperCase('pt-BR') : l.s, sz: sz * K, b, cor, ls: ls * K, base: y + h / 2 + sz * K * 0.347 }); });
        }
      };
      await andar(pg, [255, 255, 255], -1);
      // o que não pode ser partido entre páginas; títulos levam junto o começo do que vem depois
      const add = (e, ate = 0) => { const c = caixa(e); if (c.h) atomos.push([c.y, Math.max(c.y + c.h, ate)]); };
      pg.querySelectorAll('tr,figure,.rk,.rbox,.rposts>div,.acass,.rchk>div,.ck').forEach(e => add(e));
      pg.querySelectorAll('.rass,.acass').forEach(e => { const c = caixa(e), i = e.querySelector('.assimg'); atomos.push([Math.min(c.y, i ? caixa(i).y : c.y) - 2, c.y + c.h]); });
      const comeco = e => { if (!e) return 0; const c = caixa(e); if (!c.h) return comeco(e.nextElementSibling); if (e.tagName === 'TABLE') { const l = e.rows[Math.min(3, e.rows.length - 1)]; return l ? caixa(l).y + caixa(l).h : 0; } const fg = e.matches('figure') ? e : e.querySelector('figure'); if (fg) return caixa(fg).y + caixa(fg).h; if (e.classList.contains('ck') && c.h < 30 && e.nextElementSibling) return Math.max(c.y + c.h, comeco(e.nextElementSibling)); return c.y + Math.min(c.h, 110); };
      pg.querySelectorAll('.rsec,.rfl,.rsub2,.rgrp,h3,h4,tr.et,thead').forEach(e => add(e, comeco(e.tagName === 'THEAD' ? null : e.nextElementSibling)));
      // páginas
      const fim = Math.max(...its.map(i => i.y + i.h), 10), TOPO = 52, RODA = PDF_H - 44; let ini = 0, prim = true;
      while (ini < fim - 1) {
        const t0 = prim ? 0 : TOPO, tab = prim ? null : tabs.find(t => t.hh && t.hh < 60 && ini > t.hy + t.hh + 1 && ini < t.f - 1), hh = tab ? tab.hh : 0, util = RODA - t0 - hh;
        let corte = ini + util;
        if (corte < fim) { for (let mudou = true, g = 0; mudou && g < 400; g++) { mudou = false; for (const [a, b] of atomos) if (a < corte - 0.3 && b > corte + 0.3 && b - a < util && a > ini + 1) { corte = a; mudou = true; } } if (corte - ini < util * 0.15) corte = ini + util; } else corte = fim + 1;
        d.nova(); rods.push(limpo(rodape ? rodape.textContent : subt[1] || titulo));
        const dy = t0 + hh - ini;
        const desenha = (i, dy, a, b) => {
          const y = i.y + dy;
          if (i.t === 't') return d.txtAj(i.x, i.base + dy, i.s, i.sz, i.b, i.cor, i.w, i.ls);
          if (i.t === 'i') return d.img(i.id, i.x, y, i.w, i.h, i.mult);
          const y1 = Math.max(y, a), y2 = Math.min(y + i.h, b); if (y2 - y1 <= 0.01) return;
          if (i.t === 'rr') d.retR(i.x, y1, i.w, y2 - y1, i.r, i.fill, i.st, i.lw); else d.ret(i.x, y1, i.w, y2 - y1, i.fill);
        };
        its.forEach(i => { const dentro = i.t === 't' || i.t === 'i' ? i.y + i.h / 2 >= ini && i.y + i.h / 2 < corte : i.y + i.h > ini + 0.05 && i.y < corte - 0.05; if (dentro) desenha(i, dy, t0 + hh, corte + dy); });
        if (tab) { const k = tabs.indexOf(tab); its.forEach(i => { if (i.cab === k) desenha(i, t0 - tab.hy, 0, PDF_H); }); }
        if (!prim) { d.ret(0, 0, PDF_W, 34, '#111143'); d.ret(0, 34, PDF_W, 2.5, '#B1822A'); if (iLogo >= 0) d.img(iLogo, 39.7, 8, logo.w / logo.h * 18, 18); d.txt(PDF_W - 39.7, 15, subt[0], 8.5, true, '#CC9A39', 'r'); d.txt(PDF_W - 39.7, 26, subt[1], 7.5, false, '#FFFFFF', 'r'); }
        ini = corte; prim = false;
      }
    }
    d.pgs.forEach((p, i) => { d.pg = p; d.linha(39.7, PDF_H - 32, PDF_W - 39.7, PDF_H - 32, '#B1822A', 0.8); d.txt(39.7, PDF_H - 21, `BRIO ENGENHARIA  ·  ${CONTATO}`, 7, false, '#6B6E80'); d.txt(PDF_W - 39.7, PDF_H - 21, `${rods[i] ? rods[i].slice(0, 60) + '  ·  ' : ''}Página ${i + 1} de ${d.pgs.length}`, 7, true, '#111143', 'r'); });
    return { blob: d.gerar(titulo), pgs: d.pgs.length };
  } finally { fr.remove(); }
}
let _relGerando = false;
async function relEnviar() {
  if (_relGerando) return; _relGerando = true; const bt = document.getElementById('bt-relpdf'); if (bt) bt.disabled = true;
  try {
    toast('Gerando o PDF… com muitas fotos pode levar alguns segundos.', 20000); await new Promise(r => setTimeout(r, 60));
    const tx = q => { const e = document.querySelector('.rel ' + q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, t1 = tx('.rh .rt b').toLocaleLowerCase('pt-BR'), tit = /^Brio Obras$/i.test(document.title.trim()) ? `BRIO - ${t1.charAt(0).toUpperCase() + t1.slice(1)}${tx('.rtitle') ? ' - ' + tx('.rtitle') : ''} - ${fmtD(isoDia()).replace(/\//g, '-')}` : document.title, r = await relParaPdf(tit), h = new Date().getHours(), sd = h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite', oq = tit.replace(/^BRIO( ENGENHARIA)?\s*-\s*/i, '');
    const nome = tit.replace(/[\\/:*?"<>|#%{}~&]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 140) + '.pdf';
    _acArq = new File([r.blob], nome, { type: 'application/pdf' }); _acAss = oq + ' - Brio Engenharia';
    UI.acMsg = `Prezados, ${sd}!\n\nSegue em anexo, em PDF: *${oq}*.\n\nQualquer dúvida, estamos à disposição.\n\nAtenciosamente,\n${eu().nome || RESPONSAVEL}\nBrio Engenharia`;
    const url = URL.createObjectURL(r.blob), comp = !!(navigator.canShare && navigator.canShare({ files: [_acArq] })), mb = r.blob.size / 1048576;
    toast('PDF pronto.');
    modal(`<div class="modal"><h3>Relatório pronto</h3><p><b>${esc(nome)}</b><br><span class="muted">${r.pgs} página(s) · ${mb >= 1 ? mb.toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(mb * 1024)) + ' KB'}${_fotosFaltando && /^#\/rel\/u\//.test(location.hash) ? ` · ${_fotosFaltando} foto(s) ficaram de fora porque não foi possível baixá-las agora` : ''}</span></p>
      <p class="muted">${comp ? 'Toque em <b>Enviar PDF</b> e escolha WhatsApp, e-mail ou outro app. Depois é só escolher o contato: o PDF vai anexado.' : 'Toque em WhatsApp ou E-mail: o PDF é baixado e a conversa abre com a mensagem pronta. Anexe o arquivo baixado antes de enviar.'}</p>
      <label class="f">Mensagem (pode editar)</label><textarea class="i" id="ac-msg" style="min-height:130px" oninput="UI.acMsg=this.value">${esc(UI.acMsg)}</textarea>
      <div class="acts">${comp ? `<button class="btn gold" onclick="acCompartilhar()">${ICO.share} Enviar PDF</button>` : ''}
        ${!comp || AP === 'pc' ? `<button class="btn${comp ? '' : ' gold'}" onclick="acWhats()">WhatsApp</button><button class="btn" onclick="acEmail()">E-mail</button>` : ''}
        <button class="btn lt" onclick="acCopiarMsg()">Copiar mensagem</button><a class="btn lt" href="${url}" download="${esc(nome)}">Baixar</a><a class="btn lt" href="${url}" target="_blank" rel="noopener">Visualizar</a><button class="btn lt" onclick="fecharModal()">Fechar</button></div></div>`, () => setTimeout(() => URL.revokeObjectURL(url), 120000));
  } catch (e) { console.error(e); toast('Não consegui gerar o PDF: ' + e.message + '. Use o botão Imprimir.', 7000); }
  finally { _relGerando = false; const b = document.getElementById('bt-relpdf'); if (b) b.disabled = false; }
}

async function rdoPdf(rid) {
  const r = rdoPorId(rid), u = r && unidade(r.uid); if (!u) return;
  toast('Gerando o PDF…', 10000);
  let fotos = (await DB.fotosPor('proj', rid)).filter(f => !f.del && f.noRel !== false).sort((a, b) => a.data.localeCompare(b.data));
  for (const f of fotos) if (!f.blob && f.path) await baixarFoto(f);
  const faltam = fotos.filter(f => !f.blob).length; fotos = fotos.filter(f => f.blob);
  const NAVY = '#111143', GOLD = '#B1822A', TX = '#1F2333', MUT = '#6B6E80', LN = '#D9D4C9', FD = '#F5F2EC';
  const d = new PdfDoc(), M = 34, W = PDF_W - 2 * M, LIM = PDF_H - 50, num = rdoN3(r.n);
  const logo = await rdoLogo(), iLogo = logo ? d.addImg(logo.bytes, logo.w, logo.h) : -1;
  let y = 0;
  const cab = () => {
    d.nova(); d.ret(0, 0, PDF_W, 66, NAVY); d.ret(0, 66, PDF_W, 3, GOLD);
    let x = M; if (iLogo >= 0) { const h = 30, w = logo.w / logo.h * h; d.img(iLogo, M, 18, w, h); x = M + w + 16; }
    d.txt(x, 31, 'RELATÓRIO DIÁRIO DE OBRA (RDO)', 13, true, '#FFFFFF');
    d.txt(x, 47, `${u.nome}  ·  ${fmtD(r.data)}  ·  ${diaSemana(r.data)}`, 9, false, '#CC9A39');
    d.txt(PDF_W - M, 25, 'RDO nº', 8, false, '#FFFFFF', 'r'); d.txt(PDF_W - M, 50, num, 22, true, '#CC9A39', 'r');
    y = 86;
  };
  const cabe = h => { if (y + h > LIM) cab(); };
  const secao = (t, prox = 0) => { cabe(44 + prox); d.ret(M, y, W, 18, FD); d.ret(M, y, 3, 18, GOLD); d.txt(M + 10, y + 12.5, t.toUpperCase(), 8.5, true, NAVY); y += 24; };
  cab();
  // identificação
  const pz = prazoRdo(u, r.data), c1 = 84, v1 = W / 2 - c1, c2 = 92, v2 = W / 2 - c2;
  const linhas = [
    ['Obra', u.nome, 'Data do relatório', fmtD(r.data)],
    ['Contratante', u.contratante || '—', 'Dia da semana', diaSemana(r.data)],
    ['Local', locOuEnd(r.local, u) || '—', 'Prazo contratual', pz ? `${pz.tot} dias (${fmtD(u.inicio)} a ${fmtD(u.termino)})` : '—'],
    ['Proposta / contrato', u.proposta || '—', 'Prazo decorrido', pz ? `${pz.dec} dias` : '—'],
    ['Responsável', rdoResp(r, u), 'Prazo a vencer', pz ? `${pz.venc} dias` : '—'],
    ['Preenchido por', r.criadoPor || '—', 'Emitido em', fmtDH(new Date().toISOString())],
  ];
  linhas.forEach(([l1, a, l2, b]) => {
    const la = pdfQuebra(a, 8.5, false, v1 - 10), lb = pdfQuebra(b, 8.5, false, v2 - 10), h = Math.max(la.length, lb.length) * 11 + 8;
    cabe(h);
    d.ret(M, y, c1, h, FD, LN); d.ret(M + c1, y, v1, h, null, LN); d.ret(M + W / 2, y, c2, h, FD, LN); d.ret(M + W / 2 + c2, y, v2, h, null, LN);
    d.txt(M + 5, y + 12, l1, 8, true, NAVY); d.txt(M + W / 2 + 5, y + 12, l2, 8, true, NAVY);
    la.forEach((t, i) => d.txt(M + c1 + 5, y + 12 + i * 11, t, 8.5, l1 === 'Obra', TX)); lb.forEach((t, i) => d.txt(M + W / 2 + c2 + 5, y + 12 + i * 11, t, 8.5, false, TX));
    y += h;
  });
  y += 14;
  // clima
  secao('Condição climática');
  const cw = W / 3, cl = r.clima || {};
  [['Período', 'Tempo', 'Condição'], ['Manhã', (cl.manha || {}).tempo || '—', (cl.manha || {}).cond || '—'], ['Tarde', (cl.tarde || {}).tempo || '—', (cl.tarde || {}).cond || '—']].forEach((row, k) => {
    row.forEach((t, i) => { d.ret(M + i * cw, y, cw, 17, k === 0 || i === 0 ? FD : null, LN); d.txt(M + i * cw + 6, y + 11.5, t, 8.5, k === 0 || i === 0, k === 0 ? NAVY : TX); });
    y += 17;
  });
  y += 14;
  // grade de itens (mão de obra / equipamentos)
  const grade = (itens, rotulo) => {
    if (!itens.length) { cabe(16); d.txt(M + 2, y + 9, 'Não informado.', 8.5, false, MUT); y += 18; return; }
    const n = 4, gw = W / n;
    for (let i = 0; i < itens.length; i += n) {
      const fila = itens.slice(i, i + n), ls = fila.map(it => pdfQuebra(rotulo(it), 8, false, gw - 10).slice(0, 2)), h = 14 + Math.max(...ls.map(x => x.length)) * 10 + 4;
      cabe(h);
      fila.forEach((it, k) => { const x = M + k * gw; d.ret(x, y, gw, h, null, LN); ls[k].forEach((t, j) => d.txt(x + gw / 2, y + 11 + j * 10, t, 8, false, MUT, 'c')); d.txt(x + gw / 2, y + h - 5, String(+it.q || 0), 10.5, true, NAVY, 'c'); });
      for (let k = fila.length; k < n; k++) d.ret(M + k * gw, y, gw, h, null, LN);
      y += h;
    }
  };
  const mo = (r.mo || []).filter(m => (m.f || '').trim()), tP = mo.filter(m => m.tipo !== 'Terceirizada').reduce((a, m) => a + (+m.q || 0), 0), tT = rdoTotMo({ mo }) - tP;
  secao(`Mão de obra (${rdoTotMo({ mo })})`); grade(mo, m => m.f);
  if (mo.length) { cabe(14); d.txt(M + 2, y + 11, `Própria: ${tP}   ·   Terceirizada: ${tT}`, 8, false, MUT); y += 16; }
  y += 10;
  const eq = (r.eq || []).filter(m => (m.n || '').trim());
  secao(`Equipamentos (${eq.length})`); grade(eq, m => m.n); y += 14;
  // atividades
  const atv = (r.atv || []).filter(a => (a.txt || '').trim());
  secao(`Atividades executadas (${atv.length})`);
  if (!atv.length) { d.txt(M + 2, y + 9, 'Nenhuma atividade registrada.', 8.5, false, MUT); y += 18; }
  const corSt = { con: '#2E7D4F', and: '#B1822A', ini: '#111143', par: '#B23B3B' };
  atv.forEach((a, i) => {
    const ls = pdfQuebra(a.txt, 9, false, W - 120), h = ls.length * 12 + 8;
    cabe(h);
    d.txt(M + 2, y + 11, `${i + 1}.`, 9, true, NAVY); ls.forEach((t, j) => d.txt(M + 18, y + 11 + j * 12, t, 9, false, TX));
    d.txt(PDF_W - M - 2, y + 11, RDO_ATV[a.st] || '', 8, true, corSt[a.st] || MUT, 'r'); d.linha(M, y + h, M + W, y + h);
    y += h;
  });
  y += 14;
  // ocorrências e observações
  [['Ocorrências', r.ocor], ['Observações', r.obs]].forEach(([t, v]) => {
    if (!(v || '').trim()) return;
    secao(t); pdfQuebra(v, 9, false, W - 6).forEach(l => { cabe(13); d.txt(M + 2, y + 10, l, 9, false, TX); y += 12.5; }); y += 14;
  });
  // fotos (2 por linha)
  if (fotos.length) {
    secao(`Registro fotográfico (${fotos.length})`, 250);
    const fw = (W - 12) / 2, fh = 205;
    for (let i = 0; i < fotos.length; i += 2) {
      const par = fotos.slice(i, i + 2), leg = par.map((f, k) => pdfQuebra(`Foto ${i + k + 1}${f.legenda ? ': ' + f.legenda : ''} · ${fmtDH(f.data)}`, 8, false, fw - 4).slice(0, 3)), h = fh + 8 + Math.max(...leg.map(x => x.length)) * 10 + 10;
      cabe(h);
      for (let k = 0; k < par.length; k++) {
        const x = M + k * (fw + 12), fk = par[k];
        // fotos antigas do RDO (antes da 3.7.1) têm o carimbo gravado no rodapé: corta essa faixa
        const corte = fk.fase === 'rdo' && !fk.semCarimbo && fk.w ? Math.ceil(Math.max(14, Math.round(fk.w * 0.019)) * 2.32) + 2 : 0;
        const j = await pdfJpeg(fk.blob, 1400, '#fff', 0.82, corte);
        const s = Math.min(fw / j.w, fh / j.h), iw = j.w * s, ih = j.h * s;
        d.ret(x, y, fw, fh, FD); d.img(d.addImg(j.bytes, j.w, j.h), x + (fw - iw) / 2, y + (fh - ih) / 2, iw, ih);
        leg[k].forEach((t, n) => d.txt(x + 2, y + fh + 13 + n * 10, t, 8, false, MUT));
      }
      y += h;
    }
  }
  // assinaturas
  cabe(110); y += 60;
  // v3.21: assinatura do Danilo (responsável técnico) sai automática; quem elaborou o RDO, se for outra pessoa, assina ao lado
  let iAss = -1, ass = null; if (assinOk()) { try { ass = await pdfJpeg(await (await fetch(S.assin.img)).blob(), 500, '#fff', 0.9); iAss = d.addImg(ass.bytes, ass.w, ass.h); } catch (e) { iAss = -1; } }
  const resp = rdoResp(r, u), blocos = [...(resp !== RESPONSAVEL ? [[resp, 'Brio Engenharia · acompanhamento', false]] : []), [RESPONSAVEL, 'Brio Engenharia · responsável técnico', true], ['Contratante / fiscalização', u.contratante || '', false]];
  const gap = 24, sw = (W - 20 - gap * (blocos.length - 1)) / blocos.length;
  blocos.forEach(([a, b, eu], i) => { const x = M + 10 + i * (sw + gap);
    if (eu && iAss >= 0) { const ih = 40, iw = Math.min(sw, ass.w / ass.h * ih); d.img(iAss, x + (sw - iw) / 2, y - ih + 6, iw, ih); }
    d.linha(x, y, x + sw, y, '#8A8CA0', 0.8); d.txt(x + sw / 2, y + 12, a, 8.5, true, NAVY, 'c'); if (b) d.txt(x + sw / 2, y + 23, b, 7.5, false, MUT, 'c');
  });
  y += 38; d.txt(M, y, `Criado por ${r.criadoPor || '—'} em ${fmtTs(r.criado)}  ·  última modificação: ${r.modPor || '—'} em ${fmtTs(r.upd)}`, 7, false, MUT);
  // rodapé com paginação
  d.pgs.forEach((pg, i) => { d.pg = pg; d.linha(M, PDF_H - 34, PDF_W - M, PDF_H - 34, GOLD, 0.8); d.txt(M, PDF_H - 22, `BRIO ENGENHARIA  ·  ${CONTATO}`, 7, false, MUT); d.txt(PDF_W - M, PDF_H - 22, `RDO nº ${num}  ·  Página ${i + 1} de ${d.pgs.length}`, 7, true, NAVY, 'r'); });
  const nome = `RDO ${num} - ${nomeArq(u.nome)} - ${fmtD(r.data).replace(/\//g, '-')}.pdf`;
  const blob = d.gerar(`RDO nº ${num} - ${u.nome} - ${fmtD(r.data)}`);
  rdoPdfPronto(blob, nome, faltam);
}
let _rdoArq = null;
function rdoPdfPronto(blob, nome, faltam, titulo = 'PDF do diário pronto') {
  _rdoArq = new File([blob], nome, { type: 'application/pdf' }); const url = URL.createObjectURL(blob);
  const comp = navigator.canShare && navigator.canShare({ files: [_rdoArq] });
  toast('PDF pronto.');
  modal(`<div class="modal"><h3>${titulo}</h3><p><b>${esc(nome)}</b><br><span class="muted">${Math.max(1, Math.round(blob.size / 1024))} KB${faltam ? ` · ${faltam} foto(s) ficaram de fora porque não foi possível baixá-las agora` : ''}</span></p>
    <p class="muted">${comp ? 'Em “Enviar ou salvar” você escolhe Google Drive, Arquivos, WhatsApp ou e-mail.' : 'Baixe o arquivo e salve na pasta da obra no Drive, ou anexe no e-mail do cliente.'}</p>
    <div class="acts">${comp ? `<button class="btn gold" onclick="rdoCompartilhar()">${ICO.share} Enviar ou salvar</button>` : ''}<a class="btn" href="${url}" download="${esc(nome)}">Baixar PDF</a><a class="btn lt" href="${url}" target="_blank" rel="noopener">Visualizar</a><button class="btn lt" onclick="fecharModal()">Fechar</button></div></div>`, () => setTimeout(() => URL.revokeObjectURL(url), 60000));
}
function rdoCompartilhar() { if (_rdoArq) navigator.share({ files: [_rdoArq], title: _rdoArq.name }).catch(() => {}); }

/* ================= SUPRIMENTOS: listas de material por obra + pedido de cotação =================
   As listas ficam em S.supr (sem preços: quantidades e descrições), mescladas por id/upd e enviadas à equipe de
   campo junto com as obras dela. A equipe monta a lista e envia ao escritório (aviso no ntfy). A administração
   gera o pedido de cotação: mensagem pronta no WhatsApp do fornecedor (telefone vindo do cadastro do financeiro,
   quando ele está aberto) e PDF com colunas em branco para o fornecedor preencher os preços. */
const SUP_ST = { mont: 'Em montagem', sol: 'Enviada ao escritório', cot: 'Em cotação', comp: 'Comprada', entr: 'Entregue', can: 'Cancelada' };
const SUP_UN = ['un', 'pç', 'm', 'm²', 'm³', 'kg', 'L', 'gl', 'lata', 'sc', 'cx', 'rolo', 'barra', 'par', 'kit', 'cj', 'tb', 'saco', 'verba'];
const supLs = () => (S.supr || []).filter(s => !s.del && unidade(s.uid));
const supPorId = id => (S.supr || []).find(s => s.id === id);
const supCod = s => { const u = unidade(s.uid); return `PC-${String((u && (u.sigla || iniciais(u.nome))) || 'OB').toUpperCase().replace(/\s+/g, '')}-${rdoN3(s.n)}`; };
const supItens = s => (s.itens || []).filter(i => (i.d || '').trim());
let _supId = null, _supVolta = '/sup';
function supNova(uid) {
  if (!uid) { const us = unidadesOrdenadas(); if (!us.length) return toast('Nenhuma obra cadastrada.');
    return modal(`<div class="modal"><h3>Nova lista de material</h3><label class="f">Obra</label><select class="i" id="sup-obra">${us.map(u => `<option value="${esc(u.id)}">${esc(u.nome)}</option>`).join('')}</select>
      <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="const v=$('#sup-obra').value;fecharModal();supNova(v)">Criar lista</button></div></div>`); }
  const u = unidade(uid); if (!u) return;
  const n = 1 + Math.max(0, ...(S.supr || []).filter(s => s.uid === uid).map(s => +s.n || 0));
  const s = { id: 'sup-' + novoId(), uid, n, titulo: '', data: isoDia(), prazo: '', local: endCompleto(u), status: 'mont', itens: [{ id: novoId(), d: '', q: 1, un: 'un' }], obs: '', envios: [],
    criadoPor: quemSou(), criado: agora(), modPor: quemSou(), upd: agora() };
  (S.supr = S.supr || []).push(s); salvar(); ir(`/sup/${s.id}`);
  setTimeout(() => { const el = $('#sup-tit'); if (el) el.focus(); }, 150);
}
function supMud(fn, red) { const s = supPorId(_supId); if (!s) return; fn(s); s.upd = agora(); s.modPor = quemSou(); salvar(); if (red) render(); }
const supSet = (k, v, red) => supMud(s => { s[k] = v; }, red);
const supItem = (i, k, v) => supMud(s => { if (s.itens[i]) s.itens[i][k] = v; });
function supAdd() { supMud(s => { s.itens.push({ id: novoId(), d: '', q: 1, un: 'un' }); }, true); setTimeout(() => { const el = $$('[data-l="sup"]').pop(); if (el) el.focus(); }, 60); }
function supDel(i) { supMud(s => { s.itens.splice(i, 1); }, true); }
function supMover(i, d) { supMud(s => { const j = i + d; if (j < 0 || j >= s.itens.length) return; [s.itens[i], s.itens[j]] = [s.itens[j], s.itens[i]]; }, true); }
/* colar uma lista pronta: uma linha por item ("10 sc cimento CP-II", "cimento - 10 sc" ou só a descrição) */
function supColar() {
  modal(`<div class="modal"><h3>Colar lista de material</h3><p class="muted">Uma linha por item. Exemplos: <b>10 sc cimento CP-II</b> · <b>Tinta acrílica branco neve 18 L - 4 lata</b> · <b>fita crepe 48 mm</b></p>
    <textarea class="i" id="sup-colar" style="min-height:180px" placeholder="Cole aqui (do WhatsApp, e-mail, planilha…)"></textarea>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="supColarOk()">Adicionar itens</button></div></div>`);
}
function supInterpretar(l) {
  l = l.replace(/^\s*(?:[-•*]|\d+[.)-])\s+/, '').trim(); if (!l) return null;
  const un = SUP_UN.map(x => x.replace(/[²³]/g, m => m === '²' ? '[²2]' : '[³3]')).join('|');
  const num = '(\\d+(?:[.,]\\d+)?)';
  let m = l.match(new RegExp(`^${num}\\s*(${un})?\\.?\\s+(?:de\\s+)?(.+)$`, 'i'));
  if (m) return { d: m[3].trim(), q: numBR(m[1]), un: supUn(m[2]) };
  m = l.match(new RegExp(`^(.+?)\\s*[-–:x]\\s*${num}\\s*(${un})?\\.?$`, 'i'));
  if (m) return { d: m[1].trim(), q: numBR(m[2]), un: supUn(m[3]) };
  return { d: l, q: 1, un: 'un' };
}
function supUn(t) { if (!t) return 'un'; const x = t.toLowerCase().replace('m2', 'm²').replace('m3', 'm³'); return SUP_UN.find(u => u.toLowerCase() === x) || 'un'; }
function supColarOk() {
  const novos = $('#sup-colar').value.split(/\r?\n/).map(supInterpretar).filter(Boolean); if (!novos.length) return toast('Nada para adicionar.');
  supMud(s => { s.itens = s.itens.filter(i => (i.d || '').trim()); novos.forEach(x => s.itens.push({ id: novoId(), ...x })); }, false);
  fecharModal(); render(); toast(`${novos.length} item(ns) adicionado(s). Confira quantidades e unidades.`, 3000);
}
function supExcluir(id) {
  const s = supPorId(id); if (!s || !confirm(`Excluir a lista ${supCod(s)}?`)) return;
  s.del = true; s.upd = agora(); s.modPor = quemSou(); salvar(); ir(`/sup/o/${encodeURIComponent(s.uid)}`);
}
function supEnviarEscritorio() { supMud(s => { s.status = 'sol'; s.enviadaEm = agora(); s.avisado = false; }, true); toast('Lista enviada ao escritório. Eles recebem um aviso quando o app sincronizar.', 3200); syncAgendar(1500); }

/* ---------- texto do pedido de cotação (WhatsApp) ---------- */
function supTexto(s, nomeForn) {
  const u = unidade(s.uid), it = supItens(s), fq = q => (+q || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  return [`*BRIO ENGENHARIA — Pedido de cotação ${supCod(s)}*`, 'Olá! Tudo bem?', 'Poderia nos passar a cotação dos itens abaixo?', '',
    `*Obra:* ${u ? u.nome : ''}`, supLocal(s, u) ? `*Entrega:* ${supLocal(s, u)}` : '', supReceb(s, u) ? `*Procurar na entrega:* ${supReceb(s, u)}` : '', s.prazo ? `*Necessidade:* até ${fmtD(s.prazo)}` : '', s.titulo ? `*Referência:* ${s.titulo}` : '', '',
    '*Itens:*', ...it.map((i, k) => `${k + 1}. ${i.d} — *${fq(i.q)} ${i.un}*`), '',
    s.obs ? `*Observações:* ${s.obs}\n` : '',
    'Favor informar preço unitário, prazo de entrega, frete, condição de pagamento e validade da proposta.', '',
    `${RESPONSAVEL} · Brio Engenharia`, CONTATO].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim();
}
const supTel = t => { let d = String(t || '').replace(/\D/g, ''); if (!d) return ''; if (d.length <= 11) d = '55' + d; return d; };
function supFornecedores() { if (!(typeof finAberto === 'function' && finAberto())) return null; return finPessoas('forn').filter(p => p.tel); }
function supWhats(id) {
  const s = supPorId(id); if (!s) return; if (!supItens(s).length) return toast('A lista está vazia.');
  const sel = $('#sup-forn'), man = $('#sup-tel'), fs = supFornecedores() || [];
  const f = sel && sel.value ? fs.find(p => p.id === sel.value) : null, tel = f ? f.tel : man ? man.value : '';
  const url = `https://wa.me/${supTel(tel)}?text=${encodeURIComponent(supTexto(s, f ? f.nome : ''))}`;
  window.open(url, '_blank');
  supMud(x => { x.envios = x.envios || []; x.envios.push({ ts: agora(), forn: f ? f.nome : (tel ? MASCARAS.tel(tel) : 'contato escolhido no WhatsApp'), por: quemSou() }); if (x.status === 'mont' || x.status === 'sol') x.status = 'cot'; }, true);
}
function supCopiar(id) { const s = supPorId(id); const t = supTexto(s, ''); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Texto copiado. Cole no WhatsApp ou e-mail.'), () => prompt('Copie o texto:', t)); }

/* ---------- telas ---------- */
async function telaSup(app, uidFixo) {
  if (uidFixo && !unidade(uidFixo)) return ir('/');
  const us = unidadesOrdenadas(), fo = uidFixo || (UI.supObra && unidade(UI.supObra) ? UI.supObra : ''), f = UI.supSt || 'abertas', ls = supLs().filter(s => !fo || s.uid === fo).filter(s => f === 'todas' || (f === 'abertas' ? !['entr', 'can'].includes(s.status) : s.status === f))
    .sort((a, b) => (b.upd || 0) - (a.upd || 0));
  const nSol = supLs().filter(s => s.status === 'sol').length;
  _supVolta = uidFixo ? `/sup/o/${encodeURIComponent(uidFixo)}` : '/sup';
  app.innerHTML = topo({ titulo: 'Suprimentos', sub: uidFixo ? `${nomeUnidade(uidFixo)} · listas de material e cotações` : 'Todas as obras · listas de material e cotações', voltar: uidFixo ? `/u/${encodeURIComponent(uidFixo)}` : '/' }) + `
  <div class="wrap">
    <div class="card rdohero"><div><b>Lista de material</b><span class="muted">${ehAdmin() ? 'Monte a lista da obra (ou cole uma pronta) e envie o pedido de cotação pelo WhatsApp do fornecedor, com PDF para ele preencher os preços.' : 'Monte a lista de material da obra e envie ao escritório para cotação e compra.'}</span></div>
      <button class="btn gold" onclick="supNova('${esc(fo)}')">${ICO.plus} Nova lista</button></div>
    ${ehAdmin() && nSol ? `<div class="card supalerta"><b>${nSol} lista(s) enviada(s) pela equipe aguardando cotação.</b></div>` : ''}
    ${uidFixo ? '' : `<div class="supfil"><select class="i" onchange="UI.supObra=this.value;render()"><option value="">Todas as obras</option>${us.map(u => `<option value="${esc(u.id)}" ${fo === u.id ? 'selected' : ''}>${esc(u.nome)}</option>`).join('')}</select></div>`}
    <div class="chips">${[['abertas', 'Abertas'], ...Object.entries(SUP_ST), ['todas', 'Todas']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" onclick="UI.supSt='${k}';render()">${l}</button>`).join('')}</div>
    ${ls.length ? ls.map(s => { const u = unidade(s.uid), it = supItens(s); return `<div class="card rdoc" onclick="ir('/sup/${s.id}')">
      <div class="rdon"><small>${esc(supCod(s).split('-').slice(0, 2).join('-'))}</small><b>${rdoN3(s.n)}</b></div>
      <div class="rdoi"><b>${esc(s.titulo || 'Lista de material')}</b><span>${fo ? '' : esc(u.nome) + ' · '}${it.length} item(ns)${s.prazo ? ` · precisa até ${fmtD(s.prazo)}` : ''}</span><span class="muted">por ${esc(s.criadoPor || '—')} · atualizada ${fmtTs(s.upd)}${(s.envios || []).length ? ` · ${(s.envios || []).length} envio(s) para cotação` : ''}</span></div>
      <div class="rdoa"><span class="supst st-${s.status}">${SUP_ST[s.status] || ''}</span></div></div>`; }).join('') : '<div class="vazio">Nenhuma lista neste filtro.</div>'}
  </div>`;
}
async function telaSupLista(app, id) {
  const s = supPorId(id); const u = s && unidade(s.uid); if (!u || s.del) return ir('/sup');
  _supId = id;
  const it = s.itens || [], fs = ehAdmin() ? supFornecedores() : null;
  const descs = [...new Set(supLs().flatMap(x => (x.itens || []).map(i => (i.d || '').trim())).filter(Boolean))].slice(0, 300);
  const selUn = (v, i) => `<select class="i" onchange="supItem(${i},'un',this.value)">${SUP_UN.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  if (!_supVolta.startsWith('/sup/o/') || !_supVolta.endsWith(encodeURIComponent(s.uid))) _supVolta = `/sup/o/${encodeURIComponent(s.uid)}`;
  app.innerHTML = topo({ titulo: `Lista ${supCod(s)}`, sub: `${u.nome} · ${SUP_ST[s.status]}`, voltar: _supVolta,
    acoes: `<button class="ico" onclick="supPdf('${id}')">${ICO.doc} PDF</button>` }) + `
  <div class="wrap rdoed">
    <div class="card">
      <label class="f">Título / referência</label><input class="i" id="sup-tit" value="${esc(s.titulo || '')}" placeholder="Ex.: Pintura das salas do 2º andar" oninput="supSet('titulo', this.value)">
      <div class="rdo3">
        <div><label class="f">Precisa até</label><input class="i" type="date" value="${s.prazo || ''}" onchange="supSet('prazo', this.value)"></div>
        <div><label class="f">Situação</label><select class="i" onchange="supSet('status', this.value, true)">${Object.entries(SUP_ST).map(([k, v]) => `<option value="${k}" ${s.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div><label class="f">Obra</label><div class="supobra">${esc(u.nome)}</div></div>
      </div>
      <label class="f">Local de entrega (endereço completo com CEP)</label><input class="i" value="${esc(supLocal(s, u))}" placeholder="Rua, nº, bairro, cidade/UF · CEP" oninput="supSet('local', this.value)">
      ${endCompleto(u) ? '' : `<p class="muted" style="margin:4px 0 0">Cadastre o endereço e o CEP em “Editar dados” da obra para preencher automaticamente.</p>`}
      <label class="f">Quem procurar na entrega</label><input class="i" value="${esc(supReceb(s, u))}" placeholder="Acompanhamento da obra · telefone" oninput="supSet('receb', this.value)">
    </div>

    <div class="card"><h3 class="rdoh">Itens <span class="muted">${supItens(s).length}</span></h3>
      <datalist id="sup-descs">${descs.map(d => `<option value="${esc(d)}">`).join('')}</datalist>
      <div class="suphd"><span>Descrição / especificação</span><span>Qtd</span><span>Un</span><span></span></div>
      ${it.map((i, k) => `<div class="supit"><span class="supn">${k + 1}</span><input class="i" data-l="sup" list="sup-descs" placeholder="Material, marca, cor, medida…" value="${esc(i.d || '')}" oninput="supItem(${k},'d',this.value)">
        <input class="i" inputmode="decimal" value="${(+i.q || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 })}" oninput="supItem(${k},'q',numBR(this.value))">${selUn(i.un, k)}
        <div class="supb"><button class="rdox lt" title="Subir" onclick="supMover(${k},-1)">↑</button><button class="rdox" title="Remover" onclick="supDel(${k})">✕</button></div></div>`).join('')}
      <div class="acts" style="margin-top:8px"><button class="btn sm lt" onclick="supAdd()">${ICO.plus} Item</button><button class="btn sm lt" onclick="supColar()">Colar lista pronta</button></div>
      <label class="f">Observações para o fornecedor</label><textarea class="i" placeholder="Ex.: entrega pela garagem, horário 8h às 16h, aceitamos similar…" oninput="supSet('obs', this.value)">${esc(s.obs || '')}</textarea>
    </div>

    ${ehAdmin() ? '' : `<div class="card"><h3 class="rdoh">Enviar ao escritório</h3><p class="muted">Quando a lista estiver pronta, envie ao escritório, ou peça você mesmo a cotação ao fornecedor logo abaixo.</p>
      ${s.status === 'mont' ? `<button class="btn gold" onclick="supEnviarEscritorio()">${ICO.share} Enviar lista ao escritório</button>` : `<span class="supst st-${s.status}">${SUP_ST[s.status]}</span>${s.enviadaEm ? ` <span class="muted">em ${fmtTs(s.enviadaEm)}</span>` : ''}`}</div>`}
    <div class="card supenv"><h3 class="rdoh">Pedido de cotação</h3>
      ${fs ? (fs.length ? `<label class="f">Fornecedor</label><select class="i" id="sup-forn" onchange="$('#sup-telbox').style.display=this.value?'none':''"><option value="">Outro contato (digitar o WhatsApp)</option>${fs.map(p => `<option value="${p.id}">${esc(p.nome)}${p.esp ? ` · ${esc(p.esp)}` : ''}</option>`).join('')}</select>` : '<p class="muted">Nenhum fornecedor com telefone no cadastro. Cadastre em Financeiro › Empreiteiros e fornecedores.</p>')
        : ehAdmin() ? `<p class="muted">Abra o <a href="#/fin">Financeiro</a> para escolher o fornecedor pelo cadastro, ou digite o WhatsApp abaixo.</p>` : ''}
      <div id="sup-telbox"><label class="f">WhatsApp do fornecedor (opcional)</label><input class="i" id="sup-tel" data-mask="tel" inputmode="tel" placeholder="(21) 99999-9999 · em branco: você escolhe o contato no WhatsApp"></div>
      <div class="acts"><button class="btn gold" onclick="supWhats('${id}')">${ICO.share} Enviar pelo WhatsApp</button><button class="btn" onclick="supPdf('${id}')">${ICO.doc} PDF para cotação</button><button class="btn lt" onclick="supCopiar('${id}')">Copiar texto</button></div>
      ${(s.envios || []).length ? `<div class="supenvs"><b>Enviado para</b>${s.envios.map(e => `<span>${fmtTs(e.ts)} · ${esc(e.forn)}</span>`).join('')}</div>` : ''}
    </div>

    <div class="acts rdofim"><span style="flex:1"></span><button class="btn red" onclick="supExcluir('${id}')">Excluir lista</button></div>
    <p class="muted" style="margin-top:12px">Criada por ${esc(s.criadoPor || '—')} em ${fmtTs(s.criado)} · última modificação: ${esc(s.modPor || '—')} em ${fmtTs(s.upd)}.</p>
  </div>`;
}

/* ---------- PDF do pedido de cotação (colunas de preço em branco para o fornecedor) ---------- */
async function supPdf(id) {
  const s = supPorId(id), u = s && unidade(s.uid); if (!u) return; const it = supItens(s); if (!it.length) return toast('A lista está vazia.');
  const NAVY = '#111143', GOLD = '#B1822A', TX = '#1F2333', MUT = '#6B6E80', LN = '#D9D4C9', FD = '#F5F2EC';
  const d = new PdfDoc(), M = 34, W = PDF_W - 2 * M, LIM = PDF_H - 50, cod = supCod(s);
  const logo = await rdoLogo(), iLogo = logo ? d.addImg(logo.bytes, logo.w, logo.h) : -1;
  let y = 0;
  const cab = () => {
    d.nova(); d.ret(0, 0, PDF_W, 66, NAVY); d.ret(0, 66, PDF_W, 3, GOLD);
    let x = M; if (iLogo >= 0) { const h = 30, w = logo.w / logo.h * h; d.img(iLogo, M, 18, w, h); x = M + w + 16; }
    d.txt(x, 31, 'PEDIDO DE COTAÇÃO', 13, true, '#FFFFFF'); d.txt(x, 47, `${u.nome}  ·  emitido em ${fmtD(isoDia())}`, 9, false, '#CC9A39');
    d.txt(PDF_W - M, 25, 'Pedido', 8, false, '#FFFFFF', 'r'); d.txt(PDF_W - M, 49, cod, 15, true, '#CC9A39', 'r'); y = 86;
  };
  cab();
  const c1 = 92, v1 = W - c1;
  [['Solicitante', `Brio Engenharia · ${RESPONSAVEL}`], ['Contato', CONTATO], ['Obra', u.nome], ['Local de entrega', supLocal(s, u) || '—'], ['Procurar na entrega', supReceb(s, u) || '—'], ['Necessidade', s.prazo ? `até ${fmtD(s.prazo)}` : 'a combinar'], ...(s.titulo ? [['Referência', s.titulo]] : [])].forEach(([a, b]) => {
    const lb = pdfQuebra(b, 8.5, false, v1 - 10), h = lb.length * 11 + 8;
    d.ret(M, y, c1, h, FD, LN); d.ret(M + c1, y, v1, h, null, LN); d.txt(M + 5, y + 12, a, 8, true, NAVY); lb.forEach((t, i) => d.txt(M + c1 + 5, y + 12 + i * 11, t, 8.5, a === 'Obra', TX)); y += h;
  });
  y += 16;
  // tabela de itens: Item | Descrição | Qtd | Un | Preço unit. | Total
  const cols = [26, W - 26 - 50 - 36 - 78 - 82, 50, 36, 78, 82], xs = cols.reduce((a, w, i) => (a.push(i ? a[i - 1] + cols[i - 1] : M), a), []);
  const hdr = () => { ['Item', 'Descrição / especificação', 'Qtd', 'Un', 'Preço unit. (R$)', 'Total (R$)'].forEach((t, i) => { d.ret(xs[i], y, cols[i], 20, NAVY); d.txt(i === 1 ? xs[i] + 5 : xs[i] + cols[i] / 2, y + 13, t, 7.5, true, '#FFFFFF', i === 1 ? 'l' : 'c'); }); y += 20; };
  hdr();
  it.forEach((i, k) => {
    const ls = pdfQuebra(i.d, 8.5, false, cols[1] - 10), h = Math.max(20, ls.length * 11 + 9);
    if (y + h > LIM - 40) { cab(); hdr(); }
    cols.forEach((w, c) => d.ret(xs[c], y, w, h, k % 2 ? FD : null, LN));
    d.txt(xs[0] + cols[0] / 2, y + 13, String(k + 1), 8.5, true, NAVY, 'c'); ls.forEach((t, j) => d.txt(xs[1] + 5, y + 13 + j * 11, t, 8.5, false, TX));
    d.txt(xs[2] + cols[2] / 2, y + 13, (+i.q || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 }), 8.5, true, TX, 'c'); d.txt(xs[3] + cols[3] / 2, y + 13, i.un || 'un', 8.5, false, TX, 'c');
    y += h;
  });
  // linhas para o fornecedor preencher
  const campos = ['Frete (R$)', 'Total geral (R$)'];
  campos.forEach(t => { if (y + 20 > LIM) cab(); d.ret(xs[4], y, cols[4], 20, FD, LN); d.ret(xs[5], y, cols[5], 20, null, LN); d.txt(xs[4] + 5, y + 13, t, 7.5, true, NAVY); y += 20; });
  y += 18;
  const blocos = [['Observações', s.obs], ['Informar na cotação', 'Preço unitário de cada item, frete, prazo de entrega, condição de pagamento e validade da proposta. Caso algum item seja substituído por similar, indicar a marca/modelo.']];
  blocos.forEach(([t, v]) => { if (!(v || '').trim()) return; const ls = pdfQuebra(v, 8.5, false, W - 6); if (y + 22 + ls.length * 11 > LIM) cab(); d.txt(M, y + 10, t.toUpperCase(), 8, true, NAVY); y += 16; ls.forEach(l => { d.txt(M, y + 9, l, 8.5, false, TX); y += 11.5; }); y += 10; });
  if (y + 70 > LIM) cab(); y += 14;
  [['Fornecedor', 'Nome / CNPJ'], ['Prazo de entrega', 'Condição de pagamento'], ['Validade da proposta', 'Responsável / telefone']].forEach(([a, b]) => {
    d.txt(M, y, a, 7.5, true, NAVY); d.linha(M + 98, y + 2, M + W / 2 - 10, y + 2, '#8A8CA0'); d.txt(M + W / 2 + 6, y, b, 7.5, true, NAVY); d.linha(M + W / 2 + 120, y + 2, M + W, y + 2, '#8A8CA0'); y += 22;
  });
  d.pgs.forEach((pg, i) => { d.pg = pg; d.linha(M, PDF_H - 34, PDF_W - M, PDF_H - 34, GOLD, 0.8); d.txt(M, PDF_H - 22, `BRIO ENGENHARIA  ·  ${CONTATO}`, 7, false, MUT); d.txt(PDF_W - M, PDF_H - 22, `${cod}  ·  Página ${i + 1} de ${d.pgs.length}`, 7, true, NAVY, 'r'); });
  const nome = `Cotação ${cod} - ${nomeArq(u.nome)}.pdf`;
  rdoPdfPronto(d.gerar(`Pedido de cotação ${cod} - ${u.nome}`), nome, 0);
}

/* aviso no celular do escritório quando a equipe envia uma lista (mesmo canal ntfy dos reembolsos, sem detalhes) */
async function avisarSupr() {
  const top = topEquipe()[0]; if (ehAdmin() || !top) return;
  const novas = supLs().filter(s => s.status === 'sol' && !s.avisado); if (!novas.length) return;
  try {
    const r = await ntfyEquipe({ body: `${eu().nome} enviou ${novas.length === 1 ? '1 lista' : novas.length + ' listas'} de material para cotação.`,
      headers: { Title: 'Brio - lista de material', Tags: 'package', Priority: 'high', Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/sup' } });
    if (r.ok) { novas.forEach(s => { s.avisado = true; }); await DB.put('state', S); }
  } catch (e) { }
}

/* tela única do diário de obra: todas as obras (a equipe de campo vê só as dela) */
async function telaRdoGeral(app) {
  const us = unidadesOrdenadas(), f = UI.rdoObra && unidade(UI.rdoObra) ? UI.rdoObra : '';
  const ls = (S.rdos || []).filter(r => !r.del && unidade(r.uid) && (!f || r.uid === f)).sort((a, b) => b.data.localeCompare(a.data) || (b.n || 0) - (a.n || 0));
  const hoje = isoDia(), feitosHoje = new Set((S.rdos || []).filter(r => !r.del && r.data === hoje).map(r => r.uid));
  app.innerHTML = topo({ titulo: 'Diário de obra', sub: `${ls.length} relatório(s)${f ? ' · ' + nomeUnidade(f) : ' · todas as obras'}`, voltar: ehAdmin() ? '/' : null }) + `
  <div class="wrap">
    <div class="card rdohero"><div><b>Relatório Diário de Obra (RDO)</b><span class="muted">Um relatório por obra e por dia, numerado automaticamente. O PDF sai pronto para salvar no Drive ou enviar ao cliente.</span>
      <span class="muted">Hoje: <b>${feitosHoje.size}</b> de ${us.length} obra(s) com RDO.</span></div>
      <button class="btn gold" onclick="rdoNovoEscolher()">${ICO.plus} Novo RDO</button></div>
    <div class="supfil"><select class="i" onchange="UI.rdoObra=this.value;render()"><option value="">Todas as obras</option>${us.map(u => `<option value="${esc(u.id)}" ${f === u.id ? 'selected' : ''}>${esc(u.nome)}${feitosHoje.has(u.id) ? ' ✓ hoje' : ''}</option>`).join('')}</select></div>
    ${ls.length ? ls.map(r => `<div class="card rdoc" onclick="ir('/rdo/${encodeURIComponent(r.uid)}/${r.id}')">
      <div class="rdon"><small>RDO nº</small><b>${rdoN3(r.n)}</b></div>
      <div class="rdoi"><b>${esc(rbCCNome(r))}</b><span>${fmtD(r.data)} · ${diaSemana(r.data)} · ${(r.atv || []).length} atividade(s) · ${rdoTotMo(r)} pessoa(s)</span><span class="muted">por ${esc(r.criadoPor || '—')} · atualizado ${fmtTs(r.upd)}</span></div>
      <div class="rdoa"><span class="rdost ${r.status}">${RDO_ST[r.status] || ''}</span><button class="btn sm lt" onclick="event.stopPropagation();rdoPdf('${r.id}')">${ICO.doc} PDF</button></div>
    </div>`).join('') : '<div class="vazio">Nenhum diário ainda. Toque em “Novo RDO”.</div>'}
  </div>`;
}
function rdoNovoEscolher() {
  const us = unidadesOrdenadas(); if (!us.length) return toast('Nenhuma obra cadastrada.');
  if (UI.rdoObra && unidade(UI.rdoObra)) return rdoNovo(UI.rdoObra);
  if (us.length === 1) return rdoNovo(us[0].id);
  modal(`<div class="modal"><h3>Novo RDO de hoje</h3><label class="f">Obra</label><select class="i" id="rdo-obra">${us.map(u => `<option value="${esc(u.id)}">${esc(u.nome)}</option>`).join('')}</select>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="const v=$('#rdo-obra').value;fecharModal();rdoNovo(v)">Criar RDO</button></div></div>`);
}
/* ================= LISTA DE ACESSO DE FUNCIONÁRIOS (v3.20) =================
   Um registro por obra em S.acesso { id:'ac-<uid>', uid, horario, obs, pessoas[], veiculos[], emis[{rev,ts,por}], alt, upd }.
   Mesclado por id/upd como as demais listas; vai só para o repositório de quem acompanha a obra (dados pessoais).
   A cada alteração depois de uma emissão, o próximo documento sai com nova revisão (Rev 00, 01, …). */
const AC_OBS = 'Solicitamos que a unidade tenha acesso a esta lista de funcionários para não termos impedimento ao local da obra. É imprescindível que a entrada ocorra no horário demarcado. Qualquer inclusão ou substituição de pessoas será comunicada por nova revisão desta lista.';
const AC_FUNCOES = ['Responsável Técnico', 'Engenheiro Civil', 'Encarregado', 'Encarregado de Logística', 'Pedreiro', 'Servente', 'Pintor', 'Ajudante de Pintor', 'Eletricista', 'Ajudante de Eletricista', 'Bombeiro Hidráulico', 'Profissional de Drywall', 'Ajudante de Drywall', 'Gesseiro', 'Marceneiro', 'Serralheiro', 'Vidraceiro', 'Técnico de Segurança', 'Profissional de TI', 'Motorista'];
const acDe = uid => (S.acesso || []).find(a => a.uid === uid && !a.del);
function acGarantir(uid) {
  let a = acDe(uid); if (a) return a;
  a = { id: 'ac-' + uid, uid, horario: '', obs: AC_OBS, pessoas: [], veiculos: [], emis: [], alt: 0, upd: agora() };
  (S.acesso = S.acesso || []).push(a); return a;
}
const acRevTxt = n => String(n).padStart(2, '0');
const acUlt = a => (a.emis || []).at(-1) || null;
const acMudou = a => { const e = acUlt(a); return !e || (a.alt || 0) > e.ts; };
function acAlterou(a) { a.alt = agora(); a.upd = agora(); salvar(); }
const acDocFmt = v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 11 && !/[a-z]/i.test(v) ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : String(v || '').trim(); };
const acNorm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function acConhecidos() { // pessoas já cadastradas em qualquer obra — para não digitar de novo
  const m = new Map(); (S.acesso || []).filter(a => !a.del).forEach(a => a.pessoas.forEach(p => { const k = acNorm(p.nome); if (k && !m.has(k)) m.set(k, p); })); cfLs().filter(p => p.ativo !== false).forEach(p => { const k = acNorm(p.nome); if (k && !m.has(k)) m.set(k, p); }); return m;
}

async function telaAcesso(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const a = acDe(uid) || { pessoas: [], veiculos: [], emis: [], horario: '', obs: AC_OBS }, ult = acUlt(a), mud = acMudou(a);
  const prox = ult ? (mud ? ult.rev + 1 : ult.rev) : 0, hp = a.horario || '';
  app.innerHTML = topo({ titulo: `Lista de acesso · ${u.nome}`, sub: `${a.pessoas.length} pessoa(s) · ${a.veiculos.length} veículo(s)${ult ? ` · Rev ${acRevTxt(ult.rev)} emitida em ${fmtTs(ult.ts)}` : ' · ainda não emitida'}`, voltar: `/u/${encodeURIComponent(uid)}` }) + `
  <div class="wrap">
    ${ult && mud && a.pessoas.length ? `<div class="aviso">A lista mudou depois da Rev ${acRevTxt(ult.rev)}. Gere a <b>Rev ${acRevTxt(prox)}</b> e envie à unidade para que ela fique atualizada.</div>` : ''}
    <div class="acts rbnovo" style="margin-top:0"><button class="btn gold" ${a.pessoas.length ? '' : 'disabled'} onclick="acPdf('${esc(uid)}')">${ICO.share} ${ult && !mud ? `Enviar PDF · Rev ${acRevTxt(ult.rev)}` : `Gerar PDF e enviar · Rev ${acRevTxt(prox)}`}</button><button class="btn lt" ${a.pessoas.length ? '' : 'disabled'} onclick="acEmitir('${esc(uid)}')">${ICO.doc} Ver documento</button></div>
    <div class="card">
      <div class="chkhead"><h2 class="sec" style="margin:0;flex:1">Funcionários <span class="muted">${a.pessoas.length}</span></h2><span style="display:flex;gap:8px">${cfLs().length ? `<button class="btn lt" onclick="acCadModal('${esc(uid)}')">Do cadastro</button>` : ''}<button class="btn lt" onclick="acPessoaModal('${esc(uid)}')">${ICO.plus} Pessoa</button></span></div>
      ${a.pessoas.length ? `<div class="aclist">${a.pessoas.map((p, i) => `<div class="acli" onclick="acPessoaModal('${esc(uid)}','${esc(p.id)}')"><span class="acn">${i + 1}</span><div><b>${esc(p.nome)}</b><small>${esc(p.funcao || '—')}${p.empresa ? ' · ' + esc(p.empresa) : ''}</small></div><div class="acd"><span>${esc(p.doc || 'sem documento')}</span><small>${esc(p.hor || hp || 'horário padrão')}</small></div></div>`).join('')}</div>`
        : `<p class="muted">Nenhuma pessoa na lista. Toque em <b>+ Pessoa</b>${(S.acesso || []).some(x => x.uid !== uid && !x.del && x.pessoas.length) ? ' ou copie a equipe de outra obra' : ''}.</p>`}
      ${(S.acesso || []).some(x => x.uid !== uid && !x.del && x.pessoas.length) ? `<button class="lnk" onclick="acCopiarModal('${esc(uid)}')">Copiar pessoas e veículos de outra obra</button>` : ''}
    </div>
    <div class="card">
      <div class="chkhead"><h2 class="sec" style="margin:0;flex:1">Veículos <span class="muted">${a.veiculos.length}</span></h2><button class="btn lt" onclick="acVeiculoModal('${esc(uid)}')">${ICO.plus} Veículo</button></div>
      ${a.veiculos.length ? `<div class="aclist">${a.veiculos.map(v => `<div class="acli" onclick="acVeiculoModal('${esc(uid)}','${esc(v.id)}')"><div><b>${esc(v.placa || '—')}</b><small>${esc([v.tipo, v.modelo, v.cor].filter(Boolean).join(' · '))}</small></div></div>`).join('')}</div>` : '<p class="muted">Nenhum veículo informado (opcional).</p>'}
    </div>
    <div class="card">
      <h2 class="sec" style="margin-top:0">Dados do documento</h2>
      <label class="f">Horário de acesso padrão</label><input class="i" id="ac-hor" value="${esc(hp)}" placeholder="ex.: 19h às 05h" onchange="acCampo('${esc(uid)}','horario',this.value)">
      <label class="f">Observações para a unidade</label><textarea class="i" style="min-height:90px" onchange="acCampo('${esc(uid)}','obs',this.value)">${esc(a.obs || '')}</textarea>
      <p class="muted" style="margin:8px 0 0">Endereço, contratante e período saem dos dados da obra${!u.endereco ? ` — <b>falta o endereço</b>: <button class="lnk" onclick="modalUnidade('${esc(uid)}')">preencher</button>` : ''}.</p>
    </div>
    ${(a.emis || []).length ? `<div class="card"><h2 class="sec" style="margin-top:0">Revisões emitidas</h2><div class="hist">${[...a.emis].reverse().map(e => `<div><b>Rev ${acRevTxt(e.rev)}</b><span>${fmtTs(e.ts)} · ${e.n || 0} pessoa(s)${e.por ? ' · ' + esc(e.por) : ''}</span></div>`).join('')}</div></div>` : ''}
  </div>`;
}
function acCampo(uid, k, v) { const a = acGarantir(uid); v = String(v || '').trim(); if ((a[k] || '') === v) return; a[k] = v; acAlterou(a); render(); }

function acPessoaModal(uid, pid) {
  const a = acGarantir(uid), p = pid ? a.pessoas.find(x => x.id === pid) : null, conh = [...acConhecidos().values()].filter(x => !a.pessoas.some(y => acNorm(y.nome) === acNorm(x.nome)));
  const funcs = [...new Set([...AC_FUNCOES, ...(S.acesso || []).flatMap(x => x.pessoas.map(y => y.funcao)).filter(Boolean)])];
  modal(`<div class="modal"><h3>${p ? 'Editar pessoa' : 'Adicionar pessoa'}</h3>
    <label class="f">Nome completo *</label><input class="i" id="ap-nome" list="ap-conh" value="${esc(p ? p.nome : '')}" placeholder="Nome e sobrenome, como no documento" onchange="acAutoPreencher(this.value)">
    <datalist id="ap-conh">${conh.map(x => `<option value="${esc(x.nome)}">`).join('')}</datalist>
    <div class="row2"><div><label class="f">CPF ou RG *</label><input class="i" id="ap-doc" value="${esc(p ? p.doc : '')}" placeholder="000.000.000-00"></div>
    <div><label class="f">Cargo / função *</label><input class="i" id="ap-fun" list="ap-funcs" value="${esc(p ? p.funcao : '')}"><datalist id="ap-funcs">${funcs.map(f => `<option value="${esc(f)}">`).join('')}</datalist></div></div>
    <div class="row2"><div><label class="f">Horário (se diferente do padrão)</label><input class="i" id="ap-hor" value="${esc(p ? p.hor || '' : '')}" placeholder="${esc(a.horario || 'ex.: 19h às 05h')}"></div>
    <div><label class="f">Empresa (se terceirizado)</label><input class="i" id="ap-emp" value="${esc(p ? p.empresa || '' : '')}" placeholder="Brio Engenharia"></div></div>
    ${!p && conh.length ? '<p class="muted" style="margin:8px 0 0">Comece a digitar o nome: quem já está em outra lista vem com documento e função preenchidos.</p>' : ''}
    <div class="acts">${p ? `<button class="btn red" onclick="acPessoaExcluir('${esc(uid)}','${esc(pid)}')">Remover</button><span style="flex:1"></span>` : ''}<button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="acPessoaSalvar('${esc(uid)}','${p ? esc(pid) : ''}')">Salvar</button></div></div>`);
  setTimeout(() => { const n = $('#ap-nome'); if (n && !p) n.focus(); }, 50);
}
function acAutoPreencher(nome) {
  const x = acConhecidos().get(acNorm(nome)); if (!x) return;
  if (!$('#ap-doc').value) $('#ap-doc').value = x.doc || ''; if (!$('#ap-fun').value) $('#ap-fun').value = x.funcao || ''; if (!$('#ap-emp').value) $('#ap-emp').value = x.empresa || '';
}
function acPessoaSalvar(uid, pid) {
  const a = acGarantir(uid), nome = $('#ap-nome').value.trim().replace(/\s+/g, ' '), doc = acDocFmt($('#ap-doc').value), funcao = $('#ap-fun').value.trim(), hor = $('#ap-hor').value.trim(), empresa = $('#ap-emp').value.trim();
  if (nome.split(' ').length < 2) return toast('Informe o nome completo.');
  if (String(doc).replace(/\D/g, '').length < 5) return toast('Informe o CPF ou RG.');
  if (!funcao) return toast('Informe o cargo ou função.');
  if (a.pessoas.some(x => x.id !== pid && (acNorm(x.nome) === acNorm(nome) || (doc && x.doc === doc)))) return toast('Esta pessoa já está na lista.');
  let p = pid ? a.pessoas.find(x => x.id === pid) : null; if (!p) { p = { id: novoId() }; a.pessoas.push(p); }
  Object.assign(p, { nome, doc, funcao, hor, empresa }); cfUpsert(p);
  acAlterou(a); fecharModal(); render(); toast(pid ? 'Dados atualizados.' : `${nome.split(' ')[0]} incluído(a) na lista.`);
}
function acPessoaExcluir(uid, pid) {
  const a = acGarantir(uid), p = a.pessoas.find(x => x.id === pid); if (!p || !confirm(`Remover ${p.nome} da lista de acesso?`)) return;
  a.pessoas = a.pessoas.filter(x => x.id !== pid); acAlterou(a); fecharModal(); render();
}
function acVeiculoModal(uid, vid) {
  const a = acGarantir(uid), v = vid ? a.veiculos.find(x => x.id === vid) : null;
  modal(`<div class="modal"><h3>${v ? 'Editar veículo' : 'Adicionar veículo'}</h3>
    <div class="row2"><div><label class="f">Tipo</label><input class="i" id="av-tipo" list="av-tipos" value="${esc(v ? v.tipo : 'Carro')}"><datalist id="av-tipos">${['Carro', 'Caminhonete', 'Van', 'Caminhão', 'Moto'].map(t => `<option value="${t}">`).join('')}</datalist></div>
    <div><label class="f">Placa *</label><input class="i" id="av-placa" value="${esc(v ? v.placa : '')}" placeholder="ABC1D23" style="text-transform:uppercase"></div></div>
    <div class="row2"><div><label class="f">Modelo</label><input class="i" id="av-mod" value="${esc(v ? v.modelo : '')}" placeholder="ex.: Strada"></div>
    <div><label class="f">Cor</label><input class="i" id="av-cor" value="${esc(v ? v.cor : '')}" placeholder="ex.: Cinza"></div></div>
    <div class="acts">${v ? `<button class="btn red" onclick="acVeiculoExcluir('${esc(uid)}','${esc(vid)}')">Remover</button><span style="flex:1"></span>` : ''}<button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="acVeiculoSalvar('${esc(uid)}','${v ? esc(vid) : ''}')">Salvar</button></div></div>`);
}
function acVeiculoSalvar(uid, vid) {
  const a = acGarantir(uid), placa = $('#av-placa').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (placa.length < 7) return toast('Informe a placa (7 caracteres).');
  let v = vid ? a.veiculos.find(x => x.id === vid) : null; if (!v) { v = { id: novoId() }; a.veiculos.push(v); }
  Object.assign(v, { tipo: $('#av-tipo').value.trim(), placa, modelo: $('#av-mod').value.trim(), cor: $('#av-cor').value.trim() });
  acAlterou(a); fecharModal(); render();
}
function acVeiculoExcluir(uid, vid) { const a = acGarantir(uid); if (!confirm('Remover este veículo da lista?')) return; a.veiculos = a.veiculos.filter(x => x.id !== vid); acAlterou(a); fecharModal(); render(); }
function acCopiarModal(uid) {
  const outras = (S.acesso || []).filter(x => x.uid !== uid && !x.del && x.pessoas.length && unidade(x.uid));
  modal(`<div class="modal"><h3>Copiar de outra obra</h3><label class="f">Obra</label><select class="i" id="acc-de">${outras.map(x => `<option value="${esc(x.uid)}">${esc(nomeUnidade(x.uid))} · ${x.pessoas.length} pessoa(s)</option>`).join('')}</select>
    <p class="muted" style="margin:8px 0 0">Quem já está nesta lista não é duplicado. Depois é só remover quem não vai.</p>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="acCopiar('${esc(uid)}')">Copiar</button></div></div>`);
}
function acCopiar(uid) {
  const de = acDe($('#acc-de').value), a = acGarantir(uid); if (!de) return; let n = 0;
  de.pessoas.forEach(p => { if (!a.pessoas.some(x => acNorm(x.nome) === acNorm(p.nome))) { a.pessoas.push({ ...p, id: novoId() }); n++; } });
  de.veiculos.forEach(v => { if (!a.veiculos.some(x => x.placa === v.placa)) a.veiculos.push({ ...v, id: novoId() }); });
  if (!a.horario && de.horario) a.horario = de.horario;
  acAlterou(a); fecharModal(); render(); toast(`${n} pessoa(s) copiada(s).`);
}
function acRegistrar(a) { // registra nova revisão se a lista mudou desde a última emissão
  if (!acMudou(a)) return;
  const ult = acUlt(a); if (!ult) a.pessoas.forEach(p => { cfUpsert(p); const c = cfAchar(p.doc, p.nome); if (c) c.listas = (c.listas || 0) + 1; });
  (a.emis = a.emis || []).push({ rev: ult ? ult.rev + 1 : 0, ts: agora(), n: a.pessoas.length, por: eu().nome || '' }); a.upd = agora(); salvar();
}
function acEmitir(uid) {
  const a = acGarantir(uid); if (!a.pessoas.length) return toast('Inclua ao menos uma pessoa.');
  acRegistrar(a);
  ir(`/rel/acesso/${encodeURIComponent(uid)}`);
}
function acMensagem(u, a, rev) {
  const h = new Date().getHours(), sd = h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite', hp = a.horario || 'a combinar';
  return `Prezados, ${sd}!\n\nSegue a *lista de acesso de funcionários da Brio Engenharia* para a obra na unidade *${u.nome}* (Rev ${rev}), com ${a.pessoas.length} pessoa(s)${a.veiculos.length ? ` e ${a.veiculos.length} veículo(s)` : ''}.\nHorário de acesso: ${hp}.\n\nO documento em PDF segue em anexo. Pedimos, por gentileza, que seja repassado à portaria/segurança da unidade.\n\nAtenciosamente,\n${RESPONSAVEL}\nBrio Engenharia`;
}

/* ---------- PDF da lista de acesso gerado no aparelho (v3.31): um toque gera e abre o envio por WhatsApp / e-mail ---------- */
let _acArq = null, _acUid = '', _acAss = '';
async function acPdf(uid) {
  const u = unidade(uid), a = acDe(uid); if (!u || !a || !a.pessoas.length) return toast('Inclua ao menos uma pessoa.');
  acRegistrar(a);
  toast('Gerando o PDF…', 8000);
  const e = acUlt(a), rev = acRevTxt(e.rev), hp = a.horario || 'a combinar', end = endCompleto(u);
  const NAVY = '#111143', GOLD = '#B1822A', TX = '#1F2333', MUT = '#6B6E80', LN = '#D9D4C9', FD = '#F5F2EC';
  const d = new PdfDoc(), M = 34, W = PDF_W - 2 * M, LIM = PDF_H - 50;
  const logo = await rdoLogo(), iLogo = logo ? d.addImg(logo.bytes, logo.w, logo.h) : -1;
  let y = 0;
  const cab = () => {
    d.nova(); d.ret(0, 0, PDF_W, 66, NAVY); d.ret(0, 66, PDF_W, 3, GOLD);
    let x = M; if (iLogo >= 0) { const h = 30, w = logo.w / logo.h * h; d.img(iLogo, M, 18, w, h); x = M + w + 16; }
    d.txt(x, 31, 'LISTA DE ACESSO DE FUNCIONÁRIOS', 13, true, '#FFFFFF'); d.txt(x, 47, `${u.nome}  ·  emitida em ${fmtD(isoDia(new Date(e.ts)))}`, 9, false, '#CC9A39');
    d.txt(PDF_W - M, 25, 'Revisão', 8, false, '#FFFFFF', 'r'); d.txt(PDF_W - M, 50, `Rev ${rev}`, 18, true, '#CC9A39', 'r'); y = 86;
  };
  const cabe = h => { if (y + h > LIM) cab(); };
  const secao = (t, prox = 0) => { cabe(44 + prox); d.ret(M, y, W, 18, FD); d.ret(M, y, 3, 18, GOLD); d.txt(M + 10, y + 12.5, t.toUpperCase(), 8.5, true, NAVY); y += 24; };
  cab();
  // identificação
  const resp = [u.encarregado && 'Encarregado: ' + u.encarregado, u.acomp && 'Acompanhamento: ' + u.acomp].filter(Boolean).join('  ·  ');
  const c1 = 108, v1 = W - c1;
  [['Contratada', 'Brio Engenharia  ·  CNPJ 54.033.726/0001-50'], ['Unidade', u.nome], ['Endereço', end || 'a informar'], ...(u.contratante ? [['Contratante', u.contratante]] : []),
    ['Período da obra', u.inicio ? `${fmtD(u.inicio)} a ${fmtD(u.termino)}` : 'a definir'], ['Horário de acesso', hp], ...(resp ? [['Responsáveis no local', resp]] : [])].forEach(([l, v]) => {
    const lb = pdfQuebra(v, 8.5, false, v1 - 10), h = lb.length * 11 + 8; cabe(h);
    d.ret(M, y, c1, h, FD, LN); d.ret(M + c1, y, v1, h, null, LN); d.txt(M + 5, y + 12, l, 8, true, NAVY);
    lb.forEach((t, i) => d.txt(M + c1 + 5, y + 12 + i * 11, t, 8.5, l === 'Unidade' || l === 'Horário de acesso', TX)); y += h;
  });
  y += 12;
  const intro = `A Brio Engenharia, inscrita no CNPJ 54.033.726/0001-50, apresenta formalmente a relação de funcionários${a.veiculos.length ? ' e veículos' : ''} autorizados a acessar a unidade ${u.nome}${end ? `, localizada em ${end}` : ''}, para a execução ${u.objeto ? `de: ${u.objeto}` : 'dos serviços contratados'}.`;
  pdfQuebra(intro, 9, false, W).forEach(l => { cabe(12); d.txt(M, y + 9, l, 9, false, TX); y += 12; }); y += 12;
  // funcionários
  secao(`Funcionários autorizados (${a.pessoas.length})`, 40);
  const cols = [24, 0, 96, 118, 70]; cols[1] = W - cols.reduce((s, x) => s + x, 0);
  const xs = cols.reduce((acc, w, i) => (acc.push(i ? acc[i - 1] + cols[i - 1] : M), acc), []), cen = [true, false, false, false, true];
  const hdr = () => { ['Nº', 'Nome completo', 'CPF / RG', 'Cargo / função', 'Horário'].forEach((t, i) => { d.ret(xs[i], y, cols[i], 18, NAVY); d.txt(cen[i] ? xs[i] + cols[i] / 2 : xs[i] + 5, y + 12, t, 7.5, true, '#FFFFFF', cen[i] ? 'c' : 'l'); }); y += 18; };
  hdr();
  a.pessoas.forEach((p, k) => {
    const emp = p.empresa && acNorm(p.empresa) !== 'brio engenharia' ? p.empresa : '';
    const ln = pdfQuebra(p.nome, 8.5, true, cols[1] - 10), lm = emp ? pdfQuebra(emp, 7.5, false, cols[1] - 10) : [], ld = pdfQuebra(p.doc || '—', 8.5, false, cols[2] - 10), lf = pdfQuebra(p.funcao || '—', 8.5, false, cols[3] - 10), lh = pdfQuebra(p.hor || hp, 8, false, cols[4] - 8);
    const h = Math.max(20, (ln.length + lm.length) * 10.5 + 9, ld.length * 10.5 + 9, lf.length * 10.5 + 9, lh.length * 10 + 9);
    if (y + h > LIM) { cab(); hdr(); }
    cols.forEach((w, c) => d.ret(xs[c], y, w, h, k % 2 ? FD : null, LN));
    d.txt(xs[0] + cols[0] / 2, y + 13, String(k + 1), 8.5, true, NAVY, 'c');
    ln.forEach((t, j) => d.txt(xs[1] + 5, y + 13 + j * 10.5, t, 8.5, true, TX)); lm.forEach((t, j) => d.txt(xs[1] + 5, y + 13 + (ln.length + j) * 10.5, t, 7.5, false, MUT));
    ld.forEach((t, j) => d.txt(xs[2] + 5, y + 13 + j * 10.5, t, 8.5, false, TX)); lf.forEach((t, j) => d.txt(xs[3] + 5, y + 13 + j * 10.5, t, 8.5, false, TX));
    lh.forEach((t, j) => d.txt(xs[4] + cols[4] / 2, y + 13 + j * 10, t, 8, false, TX, 'c'));
    y += h;
  });
  y += 14;
  // veículos
  if (a.veiculos.length) {
    secao(`Veículos autorizados (${a.veiculos.length})`, 40);
    const vw = W / 4, vh = () => { ['Tipo', 'Modelo', 'Placa', 'Cor'].forEach((t, i) => { d.ret(M + i * vw, y, vw, 18, NAVY); d.txt(M + i * vw + 5, y + 12, t, 7.5, true, '#FFFFFF'); }); y += 18; };
    vh();
    a.veiculos.forEach((v, k) => {
      if (y + 20 > LIM) { cab(); vh(); }
      [v.tipo || '—', v.modelo || '—', String(v.placa || '').replace(/^([A-Z]{3})/, '$1-'), v.cor || '—'].forEach((t, i) => { d.ret(M + i * vw, y, vw, 20, k % 2 ? FD : null, LN); d.txt(M + i * vw + 5, y + 13, pdfQuebra(t, 8.5, i === 2, vw - 10)[0], 8.5, i === 2, TX); });
      y += 20;
    });
    y += 14;
  }
  // observações
  if ((a.obs || '').trim()) { secao('Observações'); pdfQuebra(a.obs, 9, false, W - 6).forEach(l => { cabe(13); d.txt(M + 2, y + 10, l, 9, false, TX); y += 12.5; }); y += 10; }
  // assinaturas: Danilo (assinatura automática) e recebimento pela unidade
  cabe(110); y += 62;
  let iAss = -1, ass = null; if (assinOk()) { try { ass = await pdfJpeg(await (await fetch(S.assin.img)).blob(), 500, '#fff', 0.9); iAss = d.addImg(ass.bytes, ass.w, ass.h); } catch (er) { iAss = -1; } }
  const gap = 50, sw = (W - 20 - gap) / 2;
  [[RESPONSAVEL, 'Diretor Técnico · Brio Engenharia', true], ['Recebido pela unidade', 'Nome, assinatura e data', false]].forEach(([n, s, eu], i) => {
    const x = M + 10 + i * (sw + gap);
    if (eu && iAss >= 0) { const ih = 42, iw = Math.min(sw, ass.w / ass.h * ih); d.img(iAss, x + (sw - iw) / 2, y - ih + 6, iw, ih); }
    d.linha(x, y, x + sw, y, '#8A8CA0', 0.8); d.txt(x + sw / 2, y + 12, n, 8.5, true, NAVY, 'c'); d.txt(x + sw / 2, y + 23, s, 7.5, false, MUT, 'c');
  });
  d.pgs.forEach((pg, i) => { d.pg = pg; d.linha(M, PDF_H - 34, PDF_W - M, PDF_H - 34, GOLD, 0.8); d.txt(M, PDF_H - 22, `BRIO ENGENHARIA  ·  ${CONTATO}`, 7, false, MUT); d.txt(PDF_W - M, PDF_H - 22, `Lista de acesso · Rev ${rev}  ·  Página ${i + 1} de ${d.pgs.length}`, 7, true, NAVY, 'r'); });
  const nome = `BRIO ENGENHARIA - LISTA DE ACESSO ${nomeArq(u.nome).toUpperCase()} rev ${rev}.pdf`;
  const blob = d.gerar(`Lista de acesso - ${u.nome} - Rev ${rev}`);
  _acArq = new File([blob], nome, { type: 'application/pdf' }); _acUid = uid; _acAss = ''; UI.acMsg = acMensagem(u, a, rev);
  const url = URL.createObjectURL(blob), comp = !!(navigator.canShare && navigator.canShare({ files: [_acArq] }));
  toast('PDF pronto.');
  modal(`<div class="modal"><h3>Lista de acesso pronta · Rev ${rev}</h3><p><b>${esc(nome)}</b><br><span class="muted">${a.pessoas.length} pessoa(s) · ${Math.max(1, Math.round(blob.size / 1024))} KB</span></p>
    <p class="muted">${comp ? 'Toque em <b>Enviar PDF</b> e escolha WhatsApp, e-mail ou outro app. Depois é só escolher o contato: o PDF vai anexado com a mensagem abaixo.' : 'Toque em WhatsApp ou E-mail: o PDF é baixado e a conversa abre com a mensagem pronta. Anexe o arquivo baixado antes de enviar.'}</p>
    <label class="f">Mensagem (pode editar)</label><textarea class="i" id="ac-msg" style="min-height:130px" oninput="UI.acMsg=this.value">${esc(UI.acMsg)}</textarea>
    <div class="acts">${comp ? `<button class="btn gold" onclick="acCompartilhar()">${ICO.share} Enviar PDF</button>` : ''}
      ${!comp || AP === 'pc' ? `<button class="btn${comp ? '' : ' gold'}" onclick="acWhats()">WhatsApp</button><button class="btn" onclick="acEmail()">E-mail</button>` : ''}
      <button class="btn lt" onclick="acCopiarMsg()">Copiar mensagem</button><a class="btn lt" href="${url}" download="${esc(nome)}">Baixar</a><a class="btn lt" href="${url}" target="_blank" rel="noopener">Visualizar</a><button class="btn lt" onclick="fecharModal()">Fechar</button></div></div>`, () => setTimeout(() => URL.revokeObjectURL(url), 120000));
}
function acCompartilhar() {
  if (!_acArq) return;
  navigator.share({ files: [_acArq], title: _acArq.name.replace(/\.pdf$/, ''), text: UI.acMsg || '' }).then(() => toast('PDF enviado.'), er => { if (er && er.name !== 'AbortError') navigator.share({ files: [_acArq] }).catch(() => {}); });
}
function acBaixarArq() { if (!_acArq) return; const l = document.createElement('a'); l.href = URL.createObjectURL(_acArq); l.download = _acArq.name; document.body.appendChild(l); l.click(); setTimeout(() => { URL.revokeObjectURL(l.href); l.remove(); }, 4000); }
function acWhats() { acBaixarArq(); window.open('https://wa.me/?text=' + encodeURIComponent(UI.acMsg || ''), '_blank'); toast('PDF baixado. Anexe o arquivo na conversa do WhatsApp.', 4500); }
function acEmail() {
  const u = unidade(_acUid), rev = (_acArq && (_acArq.name.match(/rev (\d+)/) || [])[1]) || '';
  acBaixarArq(); location.href = `mailto:?subject=${encodeURIComponent(_acAss || `Lista de acesso de funcionários - ${u ? u.nome : ''} - Rev ${rev} - Brio Engenharia`)}&body=${encodeURIComponent((UI.acMsg || '').replace(/\*/g, ''))}`;
  toast('PDF baixado. Anexe o arquivo no e-mail.', 4500);
}
function acCopiarMsg() { const t = UI.acMsg || ''; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Mensagem copiada.'), () => prompt('Copie a mensagem:', t)); }

async function relAcesso(app, uid) {
  const u = unidade(uid), a = acDe(uid); if (!u || !a) return ir('/');
  const e = acUlt(a) || { rev: 0, ts: agora() }, rev = acRevTxt(e.rev), hp = a.horario || 'a combinar', end = endCompleto(u);
  document.title = `BRIO ENGENHARIA - LISTA DE ACESSO ${u.nome.toUpperCase()} rev ${rev}`;
  UI.acMsg = acMensagem(u, a, rev);
  app.innerHTML = relBarra(`/acesso/${encodeURIComponent(uid)}`, `<button class="btn gold" onclick="acPdf('${esc(uid)}')">${ICO.share} Enviar PDF (WhatsApp / e-mail)</button>`).replace(/<button class="btn gold" id="bt-relpdf".*?<\/button>/, '') + `
  <div class="rel"><div class="pg">${relTopo('CONTROLE DE ACESSO DE FUNCIONÁRIOS', `Lista de acesso · Rev ${rev}`)}<div class="pg-in">
    <div class="acrevb"><div><small>Documento</small><b>Lista de acesso de funcionários</b></div><div><small>Revisão</small><b>Rev ${rev}</b></div><div><small>Emissão</small><b>${fmtD(isoDia(new Date(e.ts)))}</b></div></div>
    <div class="acid">
      <div><small>Contratada</small><b>Brio Engenharia</b><span>CNPJ 54.033.726/0001-50</span></div>
      <div><small>Unidade</small><b>${esc(u.nome)}</b><span>${esc(end || 'endereço a informar')}</span></div>
      ${u.contratante ? `<div><small>Contratante</small><b>${esc(u.contratante)}</b></div>` : ''}
      <div><small>Período da obra</small><b>${u.inicio ? `${fmtD(u.inicio)} a ${fmtD(u.termino)}` : 'a definir'}</b></div>
      <div><small>Horário de acesso</small><b>${esc(hp)}</b></div>
      ${u.encarregado || u.acomp ? `<div><small>Responsáveis no local</small><b>${esc([u.encarregado && 'Encarregado: ' + u.encarregado, u.acomp && 'Acompanhamento: ' + u.acomp].filter(Boolean).join(' · '))}</b></div>` : ''}
    </div>
    <p class="actx">A <b>Brio Engenharia</b>, inscrita no CNPJ 54.033.726/0001-50, apresenta formalmente a relação de funcionários e veículos autorizados a acessar a unidade <b>${esc(u.nome)}</b>${end ? `, localizada em ${esc(end)}` : ''}, para a execução ${u.objeto ? `de: ${esc(u.objeto)}` : 'dos serviços contratados'}.</p>
    <div class="rsec">Funcionários autorizados (${a.pessoas.length})</div>
    <table class="rt actb"><thead><tr><th class="c" style="width:9mm">Nº</th><th>Nome completo</th><th style="width:34mm">CPF / RG</th><th style="width:44mm">Cargo / função</th><th class="c" style="width:26mm">Horário</th></tr></thead><tbody>
      ${a.pessoas.map((p, i) => `<tr><td class="c">${i + 1}</td><td><b>${esc(p.nome)}</b>${p.empresa && acNorm(p.empresa) !== 'brio engenharia' ? `<br><span class="acemp">${esc(p.empresa)}</span>` : ''}</td><td>${esc(p.doc)}</td><td>${esc(p.funcao)}</td><td class="c">${esc(p.hor || hp)}</td></tr>`).join('')}
    </tbody></table>
    ${a.veiculos.length ? `<div class="rsec">Veículos autorizados (${a.veiculos.length})</div><table class="rt actb"><thead><tr><th>Tipo</th><th>Modelo</th><th>Placa</th><th>Cor</th></tr></thead><tbody>${a.veiculos.map(v => `<tr><td>${esc(v.tipo || '—')}</td><td>${esc(v.modelo || '—')}</td><td><b>${esc(v.placa.replace(/^([A-Z]{3})/, '$1-'))}</b></td><td>${esc(v.cor || '—')}</td></tr>`).join('')}</tbody></table>` : ''}
    ${a.obs ? `<div class="rsec">Observações</div><p class="actx" style="margin-top:0">${esc(a.obs)}</p>` : ''}
    <div class="acass"><div>${assinHtml()}<span class="acl"></span><b>${RESPONSAVEL}</b><small>Diretor Técnico · Brio Engenharia</small></div>
      <div><span class="acl"></span><b>Recebido pela unidade</b><small>Nome, assinatura e data</small></div></div>
  </div>${relRodape(`Lista de acesso · ${esc(u.nome)} · Rev ${rev}`)}</div></div>`;
}
function acMandar() {
  const t = UI.acMsg || '';
  if (navigator.share) navigator.share({ text: t }).catch(() => {});
  else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  toast('Lembre de anexar o PDF da lista.', 4000);
}

/* ================= CADASTRO DE FUNCIONÁRIOS (v3.22) =================
   Base de pessoas que já entraram em listas de acesso da Brio: S.cadFunc [{id:'cf-<dígitos>', nome, doc, doc2, funcao, empresa, tel, obs, listas, ultima, ativo, upd}].
   Só da administração (dados pessoais): fica no obras.json privado e NÃO vai para os repositórios da equipe.
   Carga inicial: dados/cadastro-funcionarios.json (repositório privado), coletado das listas de acesso antigas.
   Toda pessoa incluída/alterada numa lista de acesso pela administração entra/atualiza aqui sozinha. */
const cfLs = () => (S.cadFunc || []).filter(p => !p.del);
const cfDig = d => String(d || '').replace(/\D/g, '');
const cfId = (doc, nome) => 'cf-' + (cfDig(doc).length >= 7 ? cfDig(doc) : acNorm(nome).replace(/\s+/g, '-'));
function cfAchar(doc, nome) { const d = cfDig(doc), n = acNorm(nome); return cfLs().find(p => (d.length >= 7 && (cfDig(p.doc) === d || cfDig(p.doc2) === d)) || (n && acNorm(p.nome) === n)); }
function cfUpsert(x) {
  if (!x || !x.nome) return; S.cadFunc = S.cadFunc || [];
  let p = cfAchar(x.doc, x.nome);
  if (!p) { p = { id: cfId(x.doc, x.nome), nome: x.nome, doc: x.doc || '', funcao: x.funcao || '', empresa: x.empresa || '', listas: 0, ativo: true }; S.cadFunc.push(p); }
  else { if (x.funcao) p.funcao = x.funcao; if (x.empresa) p.empresa = x.empresa; if (x.doc && cfDig(x.doc) !== cfDig(p.doc) && cfDig(x.doc) !== cfDig(p.doc2)) p.doc2 = p.doc2 ? p.doc2 : x.doc; }
  p.ultima = isoDia(); p.upd = agora();
}
async function cadCarregar() {
  if (!ehAdmin() || !navigator.onLine || ((S.cadFunc || []).length && agora() - (CFG.cadChk || 0) < 6 * 3600e3)) return;
  try { const { dados } = await ghLerJson('dados/cadastro-funcionarios.json', GH_REPO); CFG.cadChk = agora(); await DB.put('cfg', CFG);
    if (!dados || !Array.isArray(dados.pessoas)) return; S.cadFunc = S.cadFunc || []; let n = 0;
    dados.pessoas.forEach(fp => { const i = S.cadFunc.findIndex(p => p.id === fp.id); if (i < 0) { S.cadFunc.push(fp); n++; } else if ((fp.upd || 0) > (S.cadFunc[i].upd || 0)) { S.cadFunc[i] = fp; n++; } });
    if (n) { S.alterado = agora(); await DB.put('state', S); }
  } catch (e) { console.warn(e); }
}

async function telaCadFunc(app) {
  const q = acNorm(UI.cfQ || ''), F = UI.cfF || 'ativos', ls = cfLs().filter(p => (F === 'todos' || (F === 'ativos' ? p.ativo !== false : F === 'conf' ? !!p.obs || !p.funcao : p.ativo === false)) && (!q || acNorm(p.nome + ' ' + p.funcao + ' ' + p.doc + ' ' + (p.empresa || '')).includes(q) || cfDig(p.doc).includes(cfDig(q) || '#')))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  const nConf = cfLs().filter(p => p.obs || !p.funcao).length;
  app.innerHTML = topo({ titulo: 'Cadastro de funcionários', sub: `${cfLs().filter(p => p.ativo !== false).length} pessoa(s) ativas · base para as listas de acesso`, voltar: '/' }) + `
  <div class="wrap">
    <div class="acts rbnovo" style="margin-top:0"><button class="btn gold" onclick="cfModal()">${ICO.plus} Nova pessoa</button></div>
    <div class="card">
      <input class="i" placeholder="Buscar por nome, função ou documento" value="${esc(UI.cfQ || '')}" oninput="UI.cfQ=this.value;clearTimeout(window._cfT);window._cfT=setTimeout(()=>{render().then(()=>{const e=document.querySelector('#cf-q');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length)}})},250)" id="cf-q">
      <div class="chips" style="margin-top:10px">${[['ativos', 'Ativos'], ['conf', `A conferir (${nConf})`], ['inat', 'Inativos'], ['todos', 'Todos']].map(([k, l]) => `<button class="chip ${F === k ? 'on' : ''}" onclick="UI.cfF='${k}';render()">${l}</button>`).join('')}</div>
      <div class="aclist" style="margin-top:6px">${ls.map(p => `<div class="acli" onclick="cfModal('${esc(p.id)}')"><div><b>${esc(p.nome)}${p.ativo === false ? ' <span class="muted">(inativo)</span>' : ''}</b><small>${esc(p.funcao || 'função a informar')}${p.empresa ? ' · ' + esc(p.empresa) : ''}${p.obs ? ' · <span class="agnc">conferir</span>' : ''}</small></div><div class="acd"><span>${esc(p.doc || '—')}</span><small>${p.listas ? `${p.listas} lista(s)` : 'novo'}${p.ultima ? ' · ' + fmtD(p.ultima).slice(3) : ''}</small></div></div>`).join('') || '<p class="muted">Ninguém encontrado.</p>'}</div>
    </div>
    <p class="muted" style="margin:0 4px 20px">Dados pessoais (uso interno da Brio). Antes do início de cada obra, confira se todos que vão trabalhar estão aqui; quem não estiver, cadastre. Quem for incluído numa lista de acesso também entra aqui sozinho.</p>
  </div>`;
}
function cfModal(id) {
  const p = id ? cfLs().find(x => x.id === id) : null;
  modal(`<div class="modal"><h3>${p ? 'Editar pessoa' : 'Nova pessoa'}</h3>
    <label class="f">Nome completo *</label><input class="i" id="cf-nome" value="${esc(p ? p.nome : '')}">
    <div class="row2"><div><label class="f">CPF ou RG *</label><input class="i" id="cf-doc" value="${esc(p ? p.doc : '')}"></div><div><label class="f">Outro documento</label><input class="i" id="cf-doc2" value="${esc(p ? p.doc2 || '' : '')}" placeholder="opcional"></div></div>
    <div class="row2"><div><label class="f">Cargo / função</label><input class="i" id="cf-fun" list="cf-funcs" value="${esc(p ? p.funcao || '' : '')}"><datalist id="cf-funcs">${AC_FUNCOES.map(f => `<option value="${esc(f)}">`).join('')}</datalist></div><div><label class="f">Empresa (se terceirizado)</label><input class="i" id="cf-emp" value="${esc(p ? p.empresa || '' : '')}" placeholder="Brio Engenharia"></div></div>
    <label class="f">Telefone</label><input class="i" id="cf-tel" data-mask="tel" inputmode="tel" value="${esc(p ? p.tel || '' : '')}" placeholder="opcional">
    <label class="f">Observações</label><textarea class="i" id="cf-obs" style="min-height:60px">${esc(p ? p.obs || '' : '')}</textarea>
    ${p ? `<label class="chkl"><input type="checkbox" id="cf-ativo" ${p.ativo !== false ? 'checked' : ''}> Ativo (aparece para escolher nas listas)</label><p class="muted" style="margin:6px 0 0">${p.listas ? `Já esteve em ${p.listas} lista(s) de acesso${p.obras ? ': ' + esc(p.obras) : ''}.` : ''}</p>` : ''}
    <div class="acts">${p && ehAdmin() ? `<button class="btn red" onclick="cfExcluir('${esc(p.id)}')">Excluir</button><span style="flex:1"></span>` : ''}<button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="cfSalvar('${p ? esc(p.id) : ''}')">Salvar</button></div></div>`);
}
function cfSalvar(id) {
  const nome = $('#cf-nome').value.trim().replace(/\s+/g, ' '), doc = acDocFmt($('#cf-doc').value);
  if (nome.split(' ').length < 2) return toast('Informe o nome completo.'); if (cfDig(doc).length < 5) return toast('Informe o CPF ou RG.');
  const outro = cfAchar(doc, nome); if (outro && outro.id !== id) return toast(`Já cadastrado: ${outro.nome}.`);
  let p = id ? cfLs().find(x => x.id === id) : null; if (!p) { p = { id: cfId(doc, nome), listas: 0 }; (S.cadFunc = S.cadFunc || []).push(p); }
  Object.assign(p, { nome, doc, doc2: $('#cf-doc2').value.trim(), funcao: $('#cf-fun').value.trim(), empresa: $('#cf-emp').value.trim(), tel: $('#cf-tel').value.trim(), obs: $('#cf-obs').value.trim(), ativo: $('#cf-ativo') ? $('#cf-ativo').checked : true, upd: agora() });
  salvar(); fecharModal(); render(); toast('Cadastro salvo.');
}
function cfExcluir(id) { const p = cfLs().find(x => x.id === id); if (!p || !confirm(`Excluir ${p.nome} do cadastro? (As listas já emitidas não mudam.)`)) return; p.del = true; p.upd = agora(); salvar(); fecharModal(); render(); }

function acCadModal(uid) { // escolher pessoas do cadastro para a lista da obra
  const a = acGarantir(uid), ja = new Set(a.pessoas.map(p => cfDig(p.doc) || acNorm(p.nome)));
  const ls = cfLs().filter(p => p.ativo !== false).sort((x, y) => (y.listas || 0) - (x.listas || 0) || x.nome.localeCompare(y.nome, 'pt'));
  modal(`<div class="modal"><h3>Incluir do cadastro</h3>
    <input class="i" id="acc-q" placeholder="Buscar nome ou função" oninput="const q=acNorm(this.value);document.querySelectorAll('.cfpick label').forEach(l=>l.style.display=!q||acNorm(l.dataset.k).includes(q)?'':'none')">
    <div class="cfpick">${ls.map(p => { const tem = ja.has(cfDig(p.doc)) || ja.has(acNorm(p.nome)); return `<label data-k="${esc(p.nome + ' ' + (p.funcao || ''))}" class="${tem ? 'ja' : ''}"><input type="checkbox" value="${esc(p.id)}" ${tem ? 'checked disabled' : ''} onchange="document.getElementById('acc-n').textContent=document.querySelectorAll('.cfpick input:checked:not(:disabled)').length"><span><b>${esc(p.nome)}</b><small>${esc(p.funcao || 'função a informar')} · ${esc(p.doc)}${tem ? ' · já na lista' : ''}</small></span></label>`; }).join('')}</div>
    <div class="acts"><a class="lnk" href="#/cadfunc" onclick="fecharModal()">Abrir cadastro</a><span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="acCadIncluir('${esc(uid)}')">Incluir <span id="acc-n">0</span></button></div></div>`);
}
function acCadIncluir(uid) {
  const a = acGarantir(uid), ids = [...document.querySelectorAll('.cfpick input:checked:not(:disabled)')].map(i => i.value); let n = 0;
  ids.forEach(id => { const p = cfLs().find(x => x.id === id); if (!p) return; a.pessoas.push({ id: novoId(), nome: p.nome, doc: p.doc, funcao: p.funcao || '', empresa: p.empresa || '', hor: '' }); n++; });
  if (n) acAlterou(a); fecharModal(); render(); toast(`${n} pessoa(s) incluída(s).${ids.some(id => !(cfLs().find(x => x.id === id) || {}).funcao) ? ' Confira as funções em branco.' : ''}`);
}

/* ================= CONTAS A PAGAR DA EQUIPE (v3.23, pedido do usuário em 14/12/2026) =================
   Todos (equipe de campo, Danilo e financeiro) sobem notas e boletos de compras das obras para pagar.
   S.cpag [{id, num, pessoaId, pessoaNome, uid, ccId, forma: boleto|pix|cartao|faturado, valor, data, venc, prazo, bol, pix, link,
            forn, nf, desc, fotoId, status: pend|apr|pago|rec, decisao, pagoEm, motivo, hist, avisado, avisoDec}]
   - Quem envia escolhe a forma: BOLETO (linha digitável: o app lê valor e vencimento), PIX (chave ou copia e cola),
     CARTÃO, ou FATURADO (prazo em dias: o vencimento sai da data do pedido + prazo).
   - Danilo e o financeiro são avisados no celular (mesmo canal dos reembolsos), sem valores na mensagem, com a forma e o vencimento.
   - Na hora de pagar, o código de barras e a chave PIX aparecem separados, com botão de copiar.
   - Vencimentos (todas as formas) entram na rotina diária de avisos (vence amanhã / hoje / vencido).
   - A equipe vê só o que ela enviou; a administração vê tudo. Nada disso abre o cofre do financeiro. */
const CP_FORMAS = { boleto: 'Boleto', pix: 'PIX', cartao: 'Cartão', faturado: 'Faturado' };
const CP_ST = { pend: 'Aguardando aprovação', apr: 'Aprovado · a pagar', rec: 'Recusado', pago: 'Pago' };
const cps = () => (S.cpag || []).filter(r => !r.del && (ehAdmin() || r.pessoaId === eu().id));
const cpTag = r => `<span class="rbst rb-${r.status}">${CP_ST[r.status] || r.status}</span>`;
const cpVence = r => r.venc ? (r.status === 'pago' ? `vencia ${fmtD(r.venc)}` : diasAte(r.venc) < 0 ? `<b style="color:var(--red,#b3261e)">venceu ${fmtD(r.venc)}</b>` : diasAte(r.venc) === 0 ? '<b style="color:var(--and,#b1822a)">vence hoje</b>' : `vence ${fmtD(r.venc)}`) : 'sem vencimento';
const pixTipo = k => { const s = String(k || '').trim(), d = s.replace(/\D/g, ''); if (/^000201/.test(s)) return 'PIX copia e cola'; if (/@/.test(s)) return 'e-mail'; if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s)) return 'chave aleatória'; if (/^\+?55|^\(?\d{2}\)?\s?9/.test(s) && d.length >= 10 && d.length <= 13 && !/[.\/]/.test(s)) return 'telefone'; if (d.length === 14) return 'CNPJ'; if (d.length === 11) return 'CPF'; return 'chave'; };
const cpAPagar = () => cps().filter(r => r.status === 'pend' || r.status === 'apr');

async function telaCpag(app) {
  const st = UI.cpSt || '', todos = cps().sort((a, b) => (a.status === 'pago') - (b.status === 'pago') || String(a.venc || '9').localeCompare(String(b.venc || '9')) || b.criado - a.criado);
  const ls = todos.filter(r => !st || r.status === st), g = s => todos.filter(r => r.status === s), adm = ehAdmin();
  const venc7 = cpAPagar().filter(r => r.venc && diasAte(r.venc) <= 7);
  app.innerHTML = topo({ titulo: 'Contas a pagar', sub: adm ? 'Notas e boletos enviados pela equipe, por você e pelo financeiro' : `${eu().nome} · notas e boletos das obras para a Brio pagar`, voltar: adm ? '/' : HOME_OBRAS() }) + `
  <div class="wrap">
    <div class="acts" style="margin:0 0 14px"><button class="btn gold" onclick="cpModal()">${ICO.plus} Nova conta a pagar</button></div>
    <div class="kpis">
      <div class="kpi dest"><small>Aguardando aprovação</small><b>${brl(soma(g('pend')))}</b><span class="kv">${g('pend').length} conta(s)</span></div>
      <div class="kpi"><small>Aprovado · a pagar</small><b>${brl(soma(g('apr')))}</b><span class="kv">${g('apr').length} conta(s)</span></div>
      <div class="kpi"><small>Vence em até 7 dias</small><b>${brl(soma(venc7))}</b><span class="kv">${venc7.length} conta(s)</span></div>
      <div class="kpi"><small>Pago</small><b>${brl(soma(g('pago')))}</b></div>
    </div>
    <div class="chips" style="margin-top:14px">${[['', 'Todas'], ['pend', 'Aguardando'], ['apr', 'A pagar'], ['pago', 'Pagas'], ['rec', 'Recusadas']].map(([k, l]) => `<button class="chip ${st === k ? 'on' : ''}" onclick="UI.cpSt='${k}';render()">${l} (${k ? g(k).length : todos.length})</button>`).join('')}</div>
    ${ls.length ? `<div class="rbl">${ls.map(r => cpLinha(r)).join('')}</div>` : `<div class="card vazio">Nenhuma conta ${st ? 'nesta situação' : 'ainda'}.<br><br>Comprou material ou serviço para uma obra e a Brio precisa pagar? Toque em <b>Nova conta a pagar</b>, escolha a obra, a forma de pagamento (boleto, PIX, cartão ou faturado) e anexe a foto da nota.</div>`}
    <p class="muted" style="margin-top:14px">${adm ? 'Toque na conta para ver o código de barras ou a chave PIX separados, com botão de copiar. Vencimentos entram no aviso diário do celular.' : 'Enquanto a conta está aguardando aprovação, você pode corrigir ou excluir. Se for recusada, você recebe o aviso com o motivo: toque na conta, ajuste e reenvie.'}</p>
  </div>`;
}
function cpLinha(r) {
  const adm = ehAdmin();
  return `<div class="rb rb-${r.status}" onclick="${adm ? `cpVer('${r.id}')` : `cpModal('${r.id}')`}">
    <div class="rbv"><b>${brl(r.valor)}</b><small>${cpVence(r)}</small></div>
    <div class="rbc"><b>${esc(r.forn || r.desc || 'Conta a pagar')}</b>
      <div class="muted"><span class="ctag">${CP_FORMAS[r.forma] || ''}${r.forma === 'faturado' && r.prazo ? ' ' + r.prazo + ' dias' : ''}</span> <span class="ctag">${LINHAS[pedLinha(r, true)]}</span> ${esc(rbCCNome(r))} · ${esc(r.num)}${r.nf ? ' · NF ' + esc(r.nf) : ''}${adm ? ' · ' + esc(r.pessoaNome || '') : ''}</div>
      ${r.desc && r.forn ? `<div class="muted" style="font-size:12.5px">${esc(r.desc)}</div>` : ''}
      ${r.status === 'rec' && r.motivo ? `<div class="nc-badge" style="font-size:13px">Motivo: ${esc(r.motivo)}</div>` : ''}</div>
    <div class="rba">${cpTag(r)}${adm && (r.status === 'pend' || r.status === 'apr') && (r.bol || r.pix) ? `<button class="chip" onclick="event.stopPropagation();${r.bol ? `copiarLinha('${esc(String(r.bol).replace(/\D/g, ''))}')` : `copiar('${esc(r.pix)}')`}">${r.bol ? 'Copiar código' : 'Copiar PIX'}</button>` : ''}</div>
  </div>`;
}
let _cpForma = '', _cpFoto = null;
function cpModal(id) {
  const r = id ? (S.cpag || []).find(x => x.id === id) : null, pode = !r || r.status === 'pend' || r.status === 'rec' || ehAdmin(), dis = pode ? '' : 'disabled';
  const cs = rbCentros(), rk = r ? rbCCKey(r) : ''; if (r && !cs.some(c => c.v === rk)) cs.push({ v: rk, nome: rbCCNome(r) });
  if (!cs.length) return toast('Sincronize primeiro para receber as suas obras.');
  _cpForma = r ? r.forma : ''; _pedLinha = r ? pedLinha(r, true) : ''; _cpFoto = null; const fl = fornLista();
  modal(`<div class="modal"><h3>${r ? `Conta ${esc(r.num)}` : 'Nova conta a pagar'}</h3>
    ${r ? `<p style="margin:4px 0 10px">${cpTag(r)}${r.decisao ? ` <span class="muted">· por ${esc(r.decisao.por)} em ${fmtTs(r.decisao.ts)}</span>` : ''}</p>${r.status === 'rec' ? `<p class="nc-badge">Motivo da recusa: ${esc(r.motivo || 'não informado')}</p>` : ''}` : `<p class="muted" style="margin:6px 0">Nota ou boleto de compra/serviço de uma obra para a Brio pagar. Danilo e o financeiro recebem o aviso no celular.</p>`}
    <div class="lcimp" style="margin-bottom:6px">${pode ? `<button class="btn sm lt" onclick="$('#cp-nf-file').click()">${ICO.doc} Ler nota fiscal (PDF/XML)</button><input type="file" id="cp-nf-file" accept=".pdf,.xml,application/pdf,text/xml,application/xml" hidden onchange="cpLerNota(this.files[0]);this.value=''"><span class="muted" id="cp-nf-dica" style="font-size:12.5px"></span>` : ''}</div>
    <label class="f">Obra (centro de custo) *</label><select class="i" id="cp-uid" ${dis}>${cs.length > 1 && !r ? '<option value="">Escolha a obra…</option>' : ''}${cs.map(c => `<option value="${esc(c.v)}" ${rk === c.v ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
    <div class="row2"><div><label class="f">Fornecedor *</label>${fornSel('cp', r ? r.forn || '' : '', fl.map(f => f.nome), dis)}</div>
      <div><label class="f">Nº da nota</label><input class="i" id="cp-nf" maxlength="30" value="${esc(r ? r.nf || '' : '')}" placeholder="opcional" ${dis}></div></div>
    <label class="f">O que foi comprado *</label><input class="i" id="cp-desc" maxlength="140" value="${esc(r ? r.desc : '')}" placeholder="Ex.: material civil para os banheiros · material civil geral" ${dis}>
    ${pedLinhaChips(true, dis)}
    <div class="row2"><div><label class="f">Valor *</label><input class="i" id="cp-val" data-rs inputmode="decimal" placeholder="0,00" value="${r ? valBR(r.valor) : ''}" ${dis}></div>
      <div><label class="f">Data do pedido / nota</label><input class="i" type="date" id="cp-data" value="${r ? r.data : isoDia()}" onchange="cpPrazo()" ${dis}></div></div>
    <label class="f">Forma de pagamento *</label><div class="chips cpf">${Object.entries(CP_FORMAS).map(([k, l]) => `<button type="button" class="chip ${_cpForma === k ? 'on' : ''}" data-k="${k}" ${dis} onclick="cpForma('${k}')">${l}</button>`).join('')}</div>
    <div id="cp-box-boleto" ${_cpForma === 'boleto' ? '' : 'style="display:none"'}><label class="f">Linha digitável do boleto *</label><input class="i" id="cp-bol" inputmode="numeric" value="${esc(fmtLinha(r ? r.bol || '' : ''))}" placeholder="Cole ou digite os números: o app lê valor e vencimento" oninput="cpBol(this.value)" ${dis}><div class="lcd" id="cp-bol-dica"></div></div>
    <div id="cp-box-pix" ${_cpForma === 'pix' ? '' : 'style="display:none"'}><label class="f">Chave PIX do fornecedor * <span class="muted">(CNPJ, CPF, e-mail, telefone, aleatória ou PIX copia e cola)</span></label><input class="i" id="cp-pix" autocapitalize="off" value="${esc(r ? r.pix || '' : '')}" oninput="$('#cp-pix-dica').textContent=this.value.trim()?'Tipo: '+pixTipo(this.value):''" ${dis}><div class="lcd" id="cp-pix-dica">${r && r.pix ? 'Tipo: ' + pixTipo(r.pix) : ''}</div></div>
    <div id="cp-box-cartao" ${_cpForma === 'cartao' ? '' : 'style="display:none"'}><label class="f">Link de pagamento ou observação</label><input class="i" id="cp-link" value="${esc(r ? r.link || '' : '')}" placeholder="Ex.: link do site · pagar no cartão da Brio em 3x" ${dis}></div>
    <div id="cp-box-faturado" ${_cpForma === 'faturado' ? '' : 'style="display:none"'}><label class="f">Prazo do faturamento (dias) *</label><div class="chips cpprz">${[7, 14, 21, 28, 30, 45, 60].map(d => `<button type="button" class="chip ${r && +r.prazo === d ? 'on' : ''}" ${dis} onclick="$('#cp-prazo').value=${d};cpPrazo()">${d}</button>`).join('')}<input class="i" id="cp-prazo" inputmode="numeric" style="width:80px;display:inline-block" value="${esc(r ? r.prazo || '' : '')}" placeholder="dias" oninput="cpPrazo()" ${dis}></div><p class="muted" style="margin:6px 0 0;font-size:12.5px">Se o fornecedor mandar o boleto ou o PIX depois, abra a conta e acrescente.</p></div>
    <label class="f">Vencimento *</label><input class="i" type="date" id="cp-venc" value="${esc(r ? r.venc || '' : '')}" ${dis}>
    <label class="f">Foto da nota / boleto</label>
    <div class="rbfoto"><div id="cp-prev" class="muted">${r && r.fotoId ? `<a href="javascript:cpFotoVer('${r.id}')">Ver foto anexada</a>` : 'Nenhuma foto anexada.'}</div>
      ${pode ? `<button class="btn lt sm" onclick="$('#cp-file').click()">${ICO.cam} ${r && r.fotoId ? 'Trocar foto' : 'Tirar foto / anexar'}</button><input type="file" id="cp-file" accept="image/*" hidden onchange="cpFotoSel(this.files[0])">` : ''}</div>
    <div class="acts">${r && pode && (r.status === 'pend' || r.status === 'rec') ? `<button class="btn red" onclick="cpExcluir('${r.id}')">Excluir</button><span style="flex:1"></span>` : ''}<button class="btn lt" onclick="fecharModal()">${pode ? 'Cancelar' : 'Fechar'}</button>${pode ? `<button class="btn gold" onclick="cpSalvar('${r ? r.id : ''}')">${r ? (r.status === 'rec' ? 'Reenviar para aprovação' : 'Salvar') : 'Enviar'}</button>` : ''}</div>
  </div>`);
  if (r && r.bol) cpBol(r.bol);
}
function cpForma(k) { _cpForma = k; document.querySelectorAll('.cpf .chip').forEach(b => b.classList.toggle('on', b.dataset.k === k)); Object.keys(CP_FORMAS).forEach(f => { const e = $('#cp-box-' + f); if (e) e.style.display = f === k ? '' : 'none'; }); if (k === 'faturado') cpPrazo(); }
function cpPrazo() { const d = parseInt($('#cp-prazo') && $('#cp-prazo').value, 10), base = $('#cp-data').value || isoDia(); document.querySelectorAll('.cpprz .chip').forEach(b => b.classList.toggle('on', +b.textContent === d)); if (_cpForma === 'faturado' && d > 0) $('#cp-venc').value = somaDias(base, d); }
function cpBol(v) {
  const b = lerBoleto(v), el = $('#cp-bol-dica'); if (!el) return;
  if (!String(v || '').replace(/\D/g, '')) { el.textContent = ''; return; }
  if (!b) { el.innerHTML = '<span class="muted">Cole os 47 números da linha digitável (ou 48 de conta de consumo).</span>'; return; }
  if (b.valor && !numBR($('#cp-val').value)) $('#cp-val').value = valBR(b.valor); if (b.venc) $('#cp-venc').value = b.venc;
  el.innerHTML = `✓ Boleto lido: <b>${b.valor ? brl(b.valor) : 'valor não informado'}</b>${b.venc ? ` · vence <b>${fmtD(b.venc)}</b>` : ' · informe o vencimento'}`;
}
async function cpLerNota(f) {
  if (!f) return; const el = $('#cp-nf-dica'); if (el) el.textContent = 'Lendo a nota…';
  try {
    const r = await lerNotaArquivo(f), d = r.dups && r.dups[0];
    if (r.prest && !$('#cp-forn').value) { $('#cp-forn').value = r.prest; fornSelSync('cp'); } if (r.num) $('#cp-nf').value = r.num;
    if (r.valor && !numBR($('#cp-val').value)) $('#cp-val').value = valBR(r.valor); if (r.emis) $('#cp-data').value = r.emis;
    if (!$('#cp-desc').value) $('#cp-desc').value = String(r.desc || r.servico || '').slice(0, 140);
    if (d && d.venc) $('#cp-venc').value = d.venc;
    if (el) el.textContent = `✓ Nota ${r.num || ''} lida${r.dups && r.dups.length > 1 ? ` (${r.dups.length} parcelas: confira o 1º vencimento)` : ''}. Confira os campos.`;
  } catch (e) { if (el) el.textContent = 'Não consegui ler: ' + e.message; }
}
async function cpFotoSel(file) {
  if (!file) return; const el = $('#cp-prev'); el.textContent = 'Processando a foto…';
  try { _cpFoto = await processarFoto(file, `${fmtDH(new Date().toISOString())}  ·  Conta a pagar`); el.innerHTML = `<img src="${urlDe(_cpFoto.thumb)}" style="max-height:120px;border-radius:8px;display:block"> Foto pronta para enviar.`; }
  catch (e) { console.error(e); _cpFoto = null; el.textContent = 'Não consegui ler essa imagem. Tente outra foto.'; }
}
async function cpSalvar(id) {
  const sel = $('#cp-uid').value, forn = $('#cp-forn').value.trim(), desc = $('#cp-desc').value.trim(), valor = numBR($('#cp-val').value), data = $('#cp-data').value || isoDia();
  const bol = String($('#cp-bol').value || '').replace(/\D/g, ''), pix = $('#cp-pix').value.trim(), prazo = parseInt($('#cp-prazo').value, 10) || 0;
  let venc = $('#cp-venc').value;
  if (!sel) return toast('Escolha a obra.'); if (!forn) return toast('Informe o fornecedor.'); if (!desc) return toast('Diga o que foi comprado.'); if (!_pedLinha) return toast('Escolha a linha de orçamento.');
  if (!(valor > 0)) return toast('Informe o valor (ex.: 350,00).'); if (!_cpForma) return toast('Escolha a forma de pagamento.');
  if (_cpForma === 'boleto' && !lerBoleto(bol)) return toast('Informe a linha digitável do boleto (47 ou 48 números).', 4000);
  if (_cpForma === 'pix' && pix.length < 5) return toast('Informe a chave PIX do fornecedor.');
  if (_cpForma === 'faturado' && !(prazo > 0)) return toast('Informe o prazo do faturamento em dias.');
  if (_cpForma === 'faturado' && !venc) venc = somaDias(data, prazo);
  if (!venc) return toast('Informe o vencimento (a data para pagar).');
  const ccId = sel.startsWith('cc:') ? sel.slice(3) : '', uid = ccId ? (((S.ccs || []).find(x => x.id === ccId) || {}).uid || '') : sel.slice(2);
  S.cpag = S.cpag || []; let r = id ? S.cpag.find(x => x.id === id) : null; const reenvio = !!(r && r.status === 'rec');
  if (r && !ehAdmin() && !(r.status === 'pend' || r.status === 'rec')) return toast('Esta conta já foi analisada e não pode mais ser alterada.');
  const p = ehAdmin() ? { id: agEuId(), nome: agNome(agEuId()) || RESPONSAVEL } : eu();
  if (!r) {
    const seq = Math.max(0, ...S.cpag.filter(x => x.pessoaId === p.id).map(x => x.seq || 0)) + 1;
    r = { id: novoId(), seq, num: `CP-${iniciais(p.nome)}-${String(seq).padStart(4, '0')}`, pessoaId: p.id, pessoaNome: p.nome, status: 'pend', criado: agora(), hist: [{ ts: agora(), txt: 'Conta lançada' + (ehAdmin() ? ' (administração)' : '') }], ...(ehAdmin() ? { adm: true } : {}) };
    S.cpag.push(r);
  } else if (reenvio) { r.hist.push({ ts: agora(), txt: 'Ajustada e reenviada para aprovação' }); r.status = 'pend'; r.motivoAnt = r.motivo; r.motivo = ''; delete r.decisao; r.avisado = false; }
  else r.hist.push({ ts: agora(), txt: 'Conta corrigida' + (ehAdmin() ? ' (administração)' : '') });
  Object.assign(r, { uid, ccId, linha: _pedLinha, forn, desc, nf: $('#cp-nf').value.trim(), valor, data, venc, forma: _cpForma, prazo: _cpForma === 'faturado' ? prazo : 0, bol: _cpForma === 'boleto' || (_cpForma === 'faturado' && bol) ? bol : '', pix: _cpForma === 'pix' || (_cpForma === 'faturado' && pix) ? pix : '', link: _cpForma === 'cartao' ? $('#cp-link').value.trim() : '' });
  if (_cpFoto) {
    if (r.fotoId) { const old = await DB.fotoGet(r.fotoId); if (old) { if (old.synced || old.remoto) await DB.fotoPut({ ...old, del: true, blob: null, thumb: null, upd: agora() }); else await DB.fotoDel(old.id); } }
    const f = { id: novoId(), tipo: 'comp', cpagId: r.id, unidadeId: '_cpag', projetoId: '', fase: 'comp', legenda: `${r.num} · ${CP_FORMAS[r.forma]}`, data: new Date().toISOString(), noRel: false, ..._cpFoto, synced: false, del: false, upd: agora() };
    f.path = `contas-a-pagar/${p.id || 'equipe'}/${r.num}-${f.id}.jpg`; await DB.fotoPut(f); r.fotoId = f.id; _cpFoto = null;
  }
  tocar(r); salvar(); fecharModal(); render(); setTimeout(finAgendarAvisos, 800);
  toast(id && !reenvio ? 'Conta corrigida.' : `Conta ${r.num} enviada. ${navigator.onLine ? 'Danilo e o financeiro foram avisados.' : 'O aviso sai quando houver internet.'}`, 3500);
  if (!id || reenvio) { if (ehAdmin()) cpAvisarAdm([r]); else { syncAgora(false).then(() => avisarCpag()).catch(() => {}); } }
}
function cpExcluir(id) { const r = (S.cpag || []).find(x => x.id === id); if (!r || !confirm(`Excluir a conta ${r.num} de ${brl(r.valor)}?`)) return; r.del = true; r.hist.push({ ts: agora(), txt: 'Conta excluída' }); tocar(r); salvar(); fecharModal(); render(); }
async function cpFotoVer(id) {
  const r = (S.cpag || []).find(x => x.id === id); if (!r || !r.fotoId) return;
  const f = await DB.fotoGet(r.fotoId); if (!f) return toast('A foto ainda não chegou neste aparelho. Sincronize e tente de novo.');
  if (!f.blob && f.path) { toast('Baixando a foto…'); if (!await baixarFoto(f)) return toast('Sem conexão para baixar a foto.'); }
  const src = URL.createObjectURL(f.blob);
  modal(`<div class="modal viewer"><img src="${src}"><div class="vb"><b>${esc(r.num)} · ${brl(r.valor)}</b><div class="muted">${esc(r.forn || '')} · ${esc(rbCCNome(r))}</div><div class="acts"><button class="btn lt" onclick="cpVer('${r.id}')">Voltar</button><button class="btn" onclick="fecharModal()">Fechar</button></div></div></div>`, () => URL.revokeObjectURL(src));
}
/* tela de aprovar e pagar: código de barras e PIX separados, prontos para copiar */
function cpVer(id) {
  const r = (S.cpag || []).find(x => x.id === id); if (!r) return; const bol = String(r.bol || '').replace(/\D/g, ''), b = bol ? lerBoleto(bol) : null;
  const pagar = r.status === 'pend' || r.status === 'apr';
  modal(`<div class="modal"><h3>${esc(r.num)} · ${brl(r.valor)}</h3><p>${cpTag(r)} <span class="muted">· ${CP_FORMAS[r.forma] || ''}${r.forma === 'faturado' && r.prazo ? ` ${r.prazo} dias` : ''} · ${cpVence(r)}</span></p>
    <div class="card" style="margin:10px 0"><b>${esc(r.forn || '')}</b>${r.nf ? ` <span class="muted">· NF ${esc(r.nf)}</span>` : ''}<div class="muted">${esc(r.desc || '')}<br>Obra <b>${esc(rbCCNome(r))}</b> · pedido de ${fmtD(r.data)} · enviado por ${esc(r.pessoaNome || '')} em ${fmtTs(r.criado)}${r.link ? `<br>${/^https?:/.test(r.link) ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">Link de pagamento</a>` : esc(r.link)}` : ''}${r.motivo ? `<br>Motivo da recusa: ${esc(r.motivo)}` : ''}</div></div>
    ${bol ? `<div class="cppay"><small>Código de barras (linha digitável)${b && b.valor ? ` · ${brl(b.valor)}` : ''}${b && b.venc ? ` · vence ${fmtD(b.venc)}` : ''}</small><code>${esc(fmtLinha(bol))}</code><button class="btn gold" onclick="copiarLinha('${esc(bol)}')">Copiar código de barras</button></div>` : ''}
    ${r.pix ? `<div class="cppay"><small>PIX · ${esc(pixTipo(r.pix))}</small><code>${esc(r.pix)}</code><button class="btn gold" onclick="copiar('${esc(r.pix)}')">Copiar chave PIX</button></div>` : ''}
    ${r.forma === 'faturado' && !bol && !r.pix && pagar ? '<p class="muted">Faturado: o fornecedor ainda não mandou boleto nem PIX. Quando chegar, toque em <b>Editar</b> e acrescente.</p>' : ''}
    ${pedLinhaAdm(r, true)}<div class="card hist" style="margin:10px 0 0">${(r.hist || []).slice().reverse().map(h => `<div><b>${fmtTs(h.ts)}</b><span>${esc(h.txt)}</span></div>`).join('')}</div>
    <div class="acts" style="flex-wrap:wrap">${r.fotoId ? `<button class="btn lt" onclick="cpFotoVer('${r.id}')">${ICO.img} Foto da nota</button>` : ''}<button class="btn lt" onclick="cpModal('${r.id}')">${ICO.edit} Editar</button><span style="flex:1"></span>
      ${r.status === 'pend' ? `<button class="btn red" onclick="cpRecusar('${r.id}')">Recusar</button><button class="btn" onclick="cpDecidir('${r.id}','apr')">Aprovar</button>` : ''}
      ${pagar ? `<button class="btn gold" onclick="cpDecidir('${r.id}','pago')">Marcar como pago</button>` : `<button class="btn lt" onclick="cpDecidir('${r.id}','${r.status === 'pago' ? 'apr' : 'pend'}')">Desfazer</button>`}</div></div>`);
}
function cpRecusar(id) {
  const r = (S.cpag || []).find(x => x.id === id); if (!r) return;
  modal(`<div class="modal"><h3>Recusar a conta ${esc(r.num)}</h3><p class="muted" style="margin:0 0 8px">${esc(r.pessoaNome || '')} · ${brl(r.valor)} · ${esc(r.forn || '')}</p>
    <label class="f">Motivo (vai no aviso para quem enviou ajustar)</label><textarea class="i" id="cp-mot" rows="4" maxlength="300" placeholder="Ex.: boleto vencido, peça outro · valor diferente da nota · obra errada"></textarea>
    <div class="acts"><button class="btn lt" onclick="cpVer('${r.id}')">Voltar</button><button class="btn red" onclick="cpRecusarOk('${r.id}')">Recusar e avisar</button></div></div>`);
}
function cpRecusarOk(id) { const m = ($('#cp-mot').value || '').trim(); if (m.length < 3) return toast('Escreva o motivo.'); const r = (S.cpag || []).find(x => x.id === id); r.motivo = m; cpDecidir(id, 'rec'); }
function cpDecidir(id, st) {
  const r = (S.cpag || []).find(x => x.id === id); if (!r) return;
  if (ehAdmin() && !CFG.agEu) return quemAparelhoModal(() => cpDecidir(id, st));
  const quem = agNome(agEuId());
  if (st === 'apr' || st === 'rec') r.decisao = { por: quem, porId: agEuId(), ts: agora() };
  if (st === 'pago') { r.pagoEm = isoDia(); if (!r.decisao) r.decisao = { por: quem, porId: agEuId(), ts: agora() }; } else delete r.pagoEm;
  if (st === 'pend') { delete r.decisao; r.motivo = ''; }
  r.status = st; (r.hist = r.hist || []).push({ ts: agora(), txt: `${ST_ACAO[st]} por ${quem}${st === 'rec' && r.motivo ? ' · motivo: ' + r.motivo : ''}` });
  tocar(r); salvar(); fecharModal(); render(); setTimeout(finAgendarAvisos, 800);
  toast(`${r.num}: ${ST_ACAO[st].toLowerCase()}.`, 2500); cpAvisarDecisoes().then(() => syncAgora(false)).catch(() => {});
  if (false) /* v3.27.2: o pagamento já entra sozinho nos Lançamentos; lançar à mão duplicava */ modalLanc(null, r.ccId && finObra(r.ccId) ? r.ccId : '', { nota: { prest: r.forn, valor: r.valor, emis: r.pagoEm, desc: r.desc, num: r.nf }, pago: true });
}
/* avisos (sem valores): equipe → Danilo e financeiro; administração → o outro da administração; decisão → quem enviou */
const cpAvisoTxt = r => `${r.pessoaNome || 'Equipe'} enviou ${CP_FORMAS[r.forma] === 'PIX' ? 'um PIX' : CP_FORMAS[r.forma] === 'Cartão' ? 'uma conta no cartão' : CP_FORMAS[r.forma] === 'Faturado' ? `um pedido faturado (${r.prazo} dias)` : 'um boleto'} para pagar: ${r.forn || ''} · ${rbCCNome(r)} · ${r.venc ? 'vence ' + fmtD(r.venc) : 'sem vencimento'}${r.nf ? ' · NF ' + r.nf : ''}.`;
async function avisarCpag() {
  const top = topEquipe()[0]; if (ehAdmin() || !top || !navigator.onLine) return;
  const novos = (S.cpag || []).filter(r => !r.del && r.pessoaId === eu().id && r.status === 'pend' && !r.avisado); if (!novos.length) return;
  for (const r of novos) {
    try { const x = await ntfyEquipe({ body: cpAvisoTxt(r), headers: { Title: `Brio - ${CP_FORMAS[r.forma]} para pagar`.normalize('NFD').replace(/[̀-ͯ]/g, ''), Tags: 'money_with_wings', Priority: 'high', Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/pagar' } });
      if (x.ok) { r.avisado = true; tocar(r); } } catch (e) { break; }
  }
  await DB.put('state', S);
}
function cpAvisarAdm(ls) { const top = S.aviso && S.aviso.topico; if (!top || !navigator.onLine) return;
  ls.forEach(r => fetch('https://ntfy.sh/' + encodeURIComponent(top), { method: 'POST', body: cpAvisoTxt(r), headers: { Title: `Brio - ${CP_FORMAS[r.forma]} para pagar`.normalize('NFD').replace(/[̀-ͯ]/g, ''), Tags: 'money_with_wings', Priority: 'high', Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/pagar' } }).then(x => { if (x.ok) { r.avisado = true; tocar(r); salvar(); } }).catch(() => {})); }
async function cpAvisarDecisoes() {
  if (!ehAdmin() || !navigator.onLine) return; let n = 0;
  for (const r of (S.cpag || []).filter(x => !x.del)) {
    const k = r.status === 'pago' ? 'pago:' + (r.pagoEm || '') : (r.status === 'apr' || r.status === 'rec') && r.decisao ? r.status + ':' + r.decisao.ts : '';
    if (!k || r.avisoDec === k || !r.pessoaId) continue;
    if (r.pessoaId === agEuId() || r.adm) { r.avisoDec = k; tocar(r); n++; continue; }
    const p = agVivos(S.agPessoas).find(x => x.id === r.pessoaId); if (!p || !p.topico) continue;
    const m = r.status === 'apr' ? { t: `Conta ${r.num} aprovada`, b: `${r.forn} · ${rbCCNome(r)}: aprovada para pagamento.`, tag: 'white_check_mark' }
      : r.status === 'rec' ? { t: `Conta ${r.num} recusada - ajustar`, b: `${r.forn} · ${rbCCNome(r)}: recusada.\nMotivo: ${r.motivo || '-'}\nAbra o app, toque na conta, ajuste e reenvie.`, tag: 'warning' }
      : { t: `Conta ${r.num} paga`, b: `${r.forn} · ${rbCCNome(r)}: paga em ${fmtD(r.pagoEm)}.`, tag: 'moneybag' };
    try { const x = await fetch('https://ntfy.sh/' + encodeURIComponent(p.topico), { method: 'POST', body: m.b, headers: { Title: m.t.normalize('NFD').replace(/[̀-ͯ]/g, ''), Tags: m.tag, Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/pagar' } });
      if (x.ok) { r.avisoDec = k; tocar(r); n++; } } catch (e) { break; }
  }
  // decisão tomada pelo financeiro (ou por outro aparelho da administração) avisa o Danilo, como nos reembolsos
  const dan = agVivos(S.agPessoas).find(x => x.id === 'danilo');
  for (const r of dan && dan.topico ? (S.cpag || []).filter(x => !x.del) : []) {
    if (!(r.status === 'apr' || r.status === 'rec' || r.status === 'pago') || !r.decisao || !r.decisao.porId || r.decisao.porId === 'danilo' || r.decisao.porId !== agEuId()) continue;
    const k = r.status + ':' + (r.status === 'pago' ? r.pagoEm : r.decisao.ts); if (r.avisoAdm === k) continue;
    const quem = agPrim(r.decisao.por || agNome(r.decisao.porId)), acao = r.status === 'apr' ? 'aprovou' : r.status === 'rec' ? 'recusou' : 'pagou';
    try { const x = await fetch('https://ntfy.sh/' + encodeURIComponent(dan.topico), { method: 'POST', body: `${r.forn} · ${rbCCNome(r)} · enviada por ${r.pessoaNome || ''}.${r.status === 'rec' ? `\nMotivo: ${r.motivo || '-'}` : ''}`, headers: { Title: `${quem} ${acao} a conta ${r.num}`.normalize('NFD').replace(/[̀-ͯ]/g, ''), Tags: r.status === 'rec' ? 'x' : r.status === 'pago' ? 'moneybag' : 'white_check_mark', Click: 'https://danilocarvalho-brio.github.io/brio-obras/#/pagar' } });
      if (x.ok) { r.avisoAdm = k; tocar(r); n++; } } catch (e) { break; }
  }  if (n) { S.alterado = agora(); await DB.put('state', S); }
}

/* ================= DETALHAMENTO PARA A EQUIPE (v3.25, pedido do usuário em 14/12/2026) =================
   Documentos internos, sem valores, que orientam a equipe em cada obra (detalhamento dos serviços, escopo da mão de
   obra civil, resumos de elétrica e ar-condicionado). Ficam em S.dets [{id, uid, tipo, titulo, sub, campos:[[rótulo, valor]],
   nota, cols:[títulos das colunas], linhas:[{id, g (linha de grupo), c:[valores por coluna], exec}], gerais:[orientações],
   origem, emitido, criado, upd, modPor, del}], mesclados por id/upd como os diários e enviados à equipe junto com as obras dela.
   O formato é livre: as colunas vêm de cada planilha, por isso layouts diferentes entram sem perda.
   A administração edita tudo; a equipe de campo vê, gera o PDF e marca "executado / data" em cada item.
   A primeira carga veio das planilhas mais recentes da pasta DETALHAMENTO PARA EQUIPE de cada obra (dados/detalhamentos-equipe.json). */
const DET_TIPO = { serv: 'Detalhamento dos serviços', civil: 'Escopo da mão de obra civil', ele: 'Elétrica', ar: 'Ar-condicionado', outro: 'Outro' };
const DET_ORD = ['serv', 'civil', 'ele', 'ar', 'outro'];
const DET_GERAIS = ['Conferir todas as medidas in loco antes de comprar materiais e informar divergências ao engenheiro responsável.', 'Uso obrigatório de EPIs; isolamento e sinalização das frentes; NR-06, NR-10 (elétrica), NR-18 e NR-35 (trabalho em altura, com linha de vida).', 'Proteger pisos, mobiliário e equipamentos da unidade antes de iniciar; manter as frentes limpas e organizadas, com remoção diária de resíduos.', 'Registrar diariamente no diário de obra e enviar fotos de antes, durante e depois de cada item.', 'Qualquer serviço fora desta lista só pode ser executado com autorização do engenheiro responsável.'];
const detsDa = uid => (S.dets || []).filter(d => !d.del && d.uid === uid).sort((a, b) => DET_ORD.indexOf(a.tipo) - DET_ORD.indexOf(b.tipo) || (a.criado || 0) - (b.criado || 0));
const detPorId = id => (S.dets || []).find(d => d.id === id);
const detItens = d => (d.linhas || []).filter(l => !l.g);
const detMod = d => { d.upd = agora(); d.modPor = ehAdmin() ? agNome(agEuId()) || RESPONSAVEL : eu().nome; S.alterado = agora(); salvar(); };

async function detCarregar() { // carga inicial / novas versões vindas do PC (não sobrescreve o que foi editado no app depois)
  if (!ehAdmin() || !navigator.onLine || agora() - (CFG.detChk || 0) < 6 * 3600e3) return;
  try { const { dados } = await ghLerJson('dados/detalhamentos-equipe.json', GH_REPO); CFG.detChk = agora(); await DB.put('cfg', CFG);
    if (!dados || !Array.isArray(dados.docs)) return; S.dets = S.dets || []; let n = 0;
    dados.docs.forEach(fd => { const i = S.dets.findIndex(d => d.id === fd.id); if (i < 0) { S.dets.push(fd); n++; } else if ((fd.upd || 0) > (S.dets[i].upd || 0)) { S.dets[i] = fd; n++; } });
    if (n) { S.alterado = agora(); await DB.put('state', S); if (/^#\/det/.test(location.hash)) render(); }
  } catch (e) { console.warn(e); }
}

async function telaDetLista(app, uid) {
  const u = unidade(uid); if (!u) return ir('/');
  const ds = detsDa(uid), adm = ehAdmin();
  app.innerHTML = topo({ titulo: 'Detalhamento para a equipe', sub: u.nome, voltar: `/u/${encodeURIComponent(uid)}` }) + `<div class="wrap">
    ${adm ? `<div class="acts" style="margin:0 0 14px"><button class="btn gold" onclick="detNovo('${esc(uid)}')">${ICO.plus} Novo detalhamento</button></div>` : ''}
    ${ds.length ? ds.map(d => { const it = detItens(d), ex = it.filter(l => (l.exec || '').trim()).length; return `<a class="mod" href="#/det/${encodeURIComponent(uid)}/${d.id}"><i>${ICO.doc}</i><div><b>${esc(DET_TIPO[d.tipo] || d.titulo)}</b><span>${esc(d.sub || d.titulo || '')}<br>${it.length} item(ns)${ex ? ` · ${ex} marcado(s) como executado` : ''} · atualizado em ${fmtTs(d.upd || d.criado)}${d.modPor ? ' por ' + esc(d.modPor) : ''}</span></div><em>›</em></a>`; }).join('')
      : `<div class="card vazio">Nenhum detalhamento nesta obra ainda.${adm ? '<br><br>Toque em <b>Novo detalhamento</b> para montar o documento da equipe.' : ''}</div>`}
    <p class="muted" style="margin-top:14px">Documento de uso interno da equipe, sem valores. ${adm ? 'Toque em um item para editar. ' : ''}Em cada item, marque <b>executado / data</b> quando terminar. O botão <b>PDF</b> gera o arquivo para enviar no WhatsApp.</p></div>`;
}
async function telaDet(app, uid, id) {
  const d = detPorId(id), u = unidade(uid); if (!d || d.del || !u) return ir(`/det/${encodeURIComponent(uid)}`);
  const adm = ehAdmin(), cols = d.cols || [], it = detItens(d), ex = it.filter(l => (l.exec || '').trim()).length;
  app.innerHTML = topo({ titulo: DET_TIPO[d.tipo] || 'Detalhamento', sub: u.nome, voltar: `/det/${encodeURIComponent(uid)}`, acoes: `<button class="ico" onclick="detPdf('${d.id}')">${ICO.doc} PDF</button>` }) + `<div class="wrap">
    <div class="acts" style="margin:0 0 12px;flex-wrap:wrap"><button class="btn gold" onclick="detPdf('${d.id}')">${ICO.share} Gerar PDF para o WhatsApp</button>${adm ? `<button class="btn lt" onclick="detCab('${d.id}')">${ICO.edit} Cabeçalho e orientações</button><button class="btn lt" onclick="detLinha('${d.id}','',false)">${ICO.plus} Item</button><button class="btn lt" onclick="detLinha('${d.id}','',true)">${ICO.plus} Grupo / etapa</button>` : ''}</div>
    <div class="card"><b style="color:var(--navy,#111143)">${esc(d.titulo || '')}</b><div class="muted">${esc(d.sub || '')}</div>
      ${(d.campos || []).length ? `<table class="dettab">${d.campos.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>` : ''}
      ${d.nota ? `<p class="muted" style="margin:8px 0 0;white-space:pre-wrap">${esc(d.nota)}</p>` : ''}
      <p class="muted" style="margin:8px 0 0;font-size:12px">${it.length} item(ns) · ${ex} executado(s) · atualizado em ${fmtTs(d.upd || d.criado)}${d.modPor ? ' por ' + esc(d.modPor) : ''}</p></div>
    <div class="detl">${(d.linhas || []).map((l, i) => l.g
      ? `<div class="detg" onclick="${adm ? `detLinha('${d.id}','${l.id}')` : ''}"><b>${esc([l.c[0], l.c[1]].filter(Boolean).join(' · '))}</b>${l.c.slice(2).filter(Boolean).length ? `<span>${esc(l.c.slice(2).filter(Boolean).join(' · '))}</span>` : ''}</div>`
      : `<div class="deti${(l.exec || '').trim() ? ' ok' : ''}" onclick="detLinha('${d.id}','${l.id}')">
          <div class="detn">${esc(l.c[0] || '')}</div><div class="detc">${cols.slice(1).map((c, k) => (l.c[k + 1] || '').trim() ? `<div><small>${esc(c)}</small><p>${esc(l.c[k + 1])}</p></div>` : '').join('')}
          <div class="detx">${(l.exec || '').trim() ? `✓ Executado: ${esc(l.exec)}` : '<span class="muted">Executado / data: —</span>'}</div></div></div>`).join('')}</div>
    ${(d.gerais || []).length ? `<div class="card" style="margin-top:14px"><b>Orientações gerais</b><ul class="detul">${d.gerais.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}
    ${adm ? `<div class="acts" style="margin-top:18px"><button class="btn red sm" onclick="detExcluir('${d.id}')">Excluir este detalhamento</button></div>` : ''}
    ${d.origem ? `<p class="muted" style="font-size:12px;margin-top:10px">Origem: ${esc(d.origem)}</p>` : ''}</div>`;
}
function detNovo(uid) {
  const u = unidade(uid); if (!u) return;
  modal(`<div class="modal"><h3>Novo detalhamento · ${esc(u.nome)}</h3>
    <label class="f">Tipo</label><select class="i" id="dn-tipo">${Object.entries(DET_TIPO).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
    <p class="muted">Começa com o cabeçalho da obra, as colunas padrão (item, descrição, detalhamento técnico e observações) e as orientações gerais. Depois é só acrescentar os itens.</p>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="detCriar('${esc(uid)}')">Criar</button></div></div>`);
}
function detCriar(uid) {
  const u = unidade(uid), tipo = $('#dn-tipo').value;
  const d = { id: novoId(), uid, tipo, titulo: 'DETALHAMENTO DOS SERVIÇOS — EQUIPE DE ENGENHARIA E MÃO DE OBRA', sub: `${u.nome}${u.proposta ? ' · Ref. ' + u.proposta : ''}`, campos: [['Unidade', u.nome], ['Endereço', u.endereco || ''], ['Responsável técnico', `${RESPONSAVEL} — Diretor Técnico · Brio Engenharia`], ['Contratante', u.contratante || ''], ['Emitido em', fmtD(isoDia())]],
    nota: 'Documento de uso interno da equipe, sem valores. Quantidades devem ser conferidas in loco antes da compra.', cols: ['ITEM', 'DESCRIÇÃO DO SERVIÇO', 'DETALHAMENTO TÉCNICO — MATERIAIS, QUANTIDADES E EXECUÇÃO', 'OBSERVAÇÕES PARA A EQUIPE'], linhas: [], gerais: [...DET_GERAIS], criado: agora() };
  (S.dets = S.dets || []).push(d); detMod(d); fecharModal(); ir(`/det/${encodeURIComponent(uid)}/${d.id}`);
}
function detLinha(id, lid, grupo) {
  const d = detPorId(id); if (!d) return; const adm = ehAdmin(), cols = d.cols || [];
  const l = lid ? d.linhas.find(x => x.id === lid) : { id: '', g: !!grupo, c: cols.map(() => ''), exec: '' }; if (!l) return;
  const i = d.linhas.indexOf(l), rot = l.g ? ['Nº do grupo', 'Nome do grupo / etapa', 'Observação', 'Período'] : cols;
  if (!adm && l.g) return;
  modal(`<div class="modal"><h3>${lid ? (l.g ? 'Grupo / etapa' : `Item ${esc(l.c[0] || '')}`) : (l.g ? 'Novo grupo / etapa' : 'Novo item')}</h3>
    ${adm ? (l.g ? [0, 1, 2, 3].filter(k => k < Math.max(cols.length, 2)) : cols.map((_, k) => k)).map(k => `<label class="f">${esc(rot[k] || cols[k] || 'Coluna ' + (k + 1))}</label>${k === 0 ? `<input class="i" id="dl-${k}" value="${esc(l.c[k] || '')}" style="max-width:160px">` : `<textarea class="i" id="dl-${k}" rows="${l.g ? 2 : k === 2 ? 6 : 3}">${esc(l.c[k] || '')}</textarea>`}`).join('')
      : `<div class="card" style="margin:6px 0 10px">${cols.slice(1).map((c, k) => (l.c[k + 1] || '').trim() ? `<small class="muted">${esc(c)}</small><p style="white-space:pre-wrap;margin:2px 0 8px">${esc(l.c[k + 1])}</p>` : '').join('')}</div>`}
    ${l.g ? '' : `<label class="f">Executado / data</label><div style="display:flex;gap:8px"><input class="i" id="dl-ex" value="${esc(l.exec || '')}" placeholder="Ex.: ${fmtD(isoDia())} · concluído"><button class="btn lt sm" onclick="$('#dl-ex').value='${fmtD(isoDia())} · concluído'">Hoje</button></div>`}
    <div class="acts" style="flex-wrap:wrap">${adm && lid ? `<button class="btn red sm" onclick="detLinhaDel('${d.id}','${l.id}')">Excluir</button><button class="btn lt sm" onclick="detMover('${d.id}','${l.id}',-1)" ${i <= 0 ? 'disabled' : ''}>↑</button><button class="btn lt sm" onclick="detMover('${d.id}','${l.id}',1)" ${i >= d.linhas.length - 1 ? 'disabled' : ''}>↓</button>` : ''}<span style="flex:1"></span><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="detLinhaOk('${d.id}','${lid}',${!!l.g})">Salvar</button></div></div>`);
}
function detLinhaOk(id, lid, g) {
  const d = detPorId(id); if (!d) return; const adm = ehAdmin();
  let l = lid ? d.linhas.find(x => x.id === lid) : null;
  if (!l) { if (!adm) return; l = { id: novoId(), g, c: (d.cols || []).map(() => ''), exec: '' }; d.linhas.push(l); }
  if (adm) for (let k = 0; k < Math.max((d.cols || []).length, 4); k++) { const e = $('#dl-' + k); if (e) l.c[k] = e.value.trim(); }
  if (!g) { const e = $('#dl-ex'); if (e) l.exec = e.value.trim(); }
  if (adm && !l.c.some(Boolean)) return toast('Preencha pelo menos a descrição.');
  detMod(d); fecharModal(); render();
}
function detLinhaDel(id, lid) { const d = detPorId(id); const l = d && d.linhas.find(x => x.id === lid); if (!l || !confirm(`Excluir ${l.g ? 'o grupo' : 'o item'} ${l.c[0] || ''}?`)) return; d.linhas = d.linhas.filter(x => x !== l); detMod(d); fecharModal(); render(); }
function detMover(id, lid, k) { const d = detPorId(id), i = d.linhas.findIndex(x => x.id === lid), j = i + k; if (i < 0 || j < 0 || j >= d.linhas.length) return; [d.linhas[i], d.linhas[j]] = [d.linhas[j], d.linhas[i]]; detMod(d); fecharModal(); render(); }
function detExcluir(id) { const d = detPorId(id); if (!d || !confirm(`Excluir o ${(DET_TIPO[d.tipo] || 'detalhamento').toLowerCase()} desta obra?`)) return; d.del = true; detMod(d); ir(`/det/${encodeURIComponent(d.uid)}`); }
function detCab(id) {
  const d = detPorId(id); if (!d) return;
  modal(`<div class="modal"><h3>Cabeçalho e orientações</h3>
    <label class="f">Tipo</label><select class="i" id="dc-tipo">${Object.entries(DET_TIPO).map(([k, l]) => `<option value="${k}" ${d.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label class="f">Título</label><input class="i" id="dc-tit" value="${esc(d.titulo || '')}">
    <label class="f">Subtítulo (obra · referência)</label><input class="i" id="dc-sub" value="${esc(d.sub || '')}">
    <label class="f">Dados do cabeçalho <span class="muted">(um por linha: Rótulo: valor)</span></label><textarea class="i" id="dc-campos" rows="6">${esc((d.campos || []).map(([k, v]) => `${k}: ${v}`).join('\n'))}</textarea>
    <label class="f">Nota de abertura</label><textarea class="i" id="dc-nota" rows="3">${esc(d.nota || '')}</textarea>
    <label class="f">Colunas da tabela <span class="muted">(uma por linha; a 1ª é o nº do item)</span></label><textarea class="i" id="dc-cols" rows="4">${esc((d.cols || []).join('\n'))}</textarea>
    <label class="f">Orientações gerais <span class="muted">(uma por linha)</span></label><textarea class="i" id="dc-ger" rows="7">${esc((d.gerais || []).join('\n'))}</textarea>
    <div class="acts"><button class="btn lt" onclick="fecharModal()">Cancelar</button><button class="btn gold" onclick="detCabOk('${d.id}')">Salvar</button></div></div>`);
}
function detCabOk(id) {
  const d = detPorId(id); if (!d) return; const ls = s => $(s).value.split('\n').map(x => x.trim()).filter(Boolean);
  const cols = ls('#dc-cols'); if (cols.length < 2) return toast('A tabela precisa de pelo menos 2 colunas (item e descrição).');
  Object.assign(d, { tipo: $('#dc-tipo').value, titulo: $('#dc-tit').value.trim(), sub: $('#dc-sub').value.trim(), nota: $('#dc-nota').value.trim(), cols, gerais: ls('#dc-ger'),
    campos: ls('#dc-campos').map(x => { const k = x.indexOf(':'); return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : [x, '']; }) });
  d.linhas.forEach(l => { while (l.c.length < cols.length) l.c.push(''); });
  detMod(d); fecharModal(); render();
}

/* PDF A4 no padrão Brio (faixa azul, logo, tabela com cabeçalho repetido em cada página e coluna executado/data) */
async function detPdf(id) {
  const d = detPorId(id), u = d && unidade(d.uid); if (!d || !u) return;
  toast('Gerando o PDF…', 8000);
  const NAVY = '#111143', GOLD = '#B1822A', TX = '#1F2333', MUT = '#6B6E80', LN = '#D9D4C9', FD = '#F5F2EC';
  const pdf = new PdfDoc(), M = 28, W = PDF_W - 2 * M, LIM = PDF_H - 46, FS = 7.4, LH = 9.2;
  const logo = await rdoLogo(), iLogo = logo ? pdf.addImg(logo.bytes, logo.w, logo.h) : -1;
  const cols = d.cols || [], EXW = 58, NW = 34;
  // larguras proporcionais ao volume de texto de cada coluna
  const pesos = cols.map((_, k) => k === 0 ? 0 : Math.min(3, Math.max(1, Math.sqrt((detItens(d).reduce((a, l) => a + String(l.c[k] || '').length, 0) / Math.max(1, detItens(d).length)) / 40))));
  const livre = W - NW - EXW, soma = pesos.reduce((a, b) => a + b, 0) || 1, ws = cols.map((_, k) => k === 0 ? NW : livre * pesos[k] / soma);
  let y = 0;
  const cabTab = () => { let x = M; const hs = cols.map((c, k) => pdfQuebra(c, 6.6, true, ws[k] - 6)), h = Math.max(...hs.map(a => a.length), 2) * 8 + 6;
    cols.forEach((c, k) => { pdf.ret(x, y, ws[k], h, NAVY, NAVY); hs[k].forEach((t, j) => pdf.txt(x + 3, y + 9 + j * 8, t, 6.6, true, '#FFFFFF')); x += ws[k]; });
    pdf.ret(x, y, EXW, h, NAVY, NAVY); ['EXECUTADO', '/ DATA'].forEach((t, j) => pdf.txt(x + EXW / 2, y + 9 + j * 8, t, 6.6, true, '#FFFFFF', 'c')); y += h; };
  const pag = (tab) => { pdf.nova(); pdf.ret(0, 0, PDF_W, 58, NAVY); pdf.ret(0, 58, PDF_W, 3, GOLD);
    let x = M; if (iLogo >= 0) { const h = 26, w = logo.w / logo.h * h; pdf.img(iLogo, M, 16, w, h); x = M + w + 14; }
    pdfQuebra(d.titulo || DET_TIPO[d.tipo], 10.5, true, PDF_W - x - M).slice(0, 2).forEach((t, j) => pdf.txt(x, 27 + j * 12, t, 10.5, true, '#FFFFFF'));
    pdf.txt(x, 51, pdfQuebra(d.sub || u.nome, 8, false, PDF_W - x - M)[0], 8, false, '#CC9A39'); y = 74; if (tab) cabTab(); };
  pag(false);
  // cabeçalho do documento
  const c1 = 112;
  (d.campos || []).forEach(([k, v]) => { const ls = pdfQuebra(v || '—', 8, false, W - c1 - 10), h = ls.length * 10 + 6; if (y + h > LIM) pag(false);
    pdf.ret(M, y, c1, h, FD, LN); pdf.ret(M + c1, y, W - c1, h, null, LN); pdf.txt(M + 5, y + 11, k, 7.6, true, NAVY); ls.forEach((t, j) => pdf.txt(M + c1 + 5, y + 11 + j * 10, t, 8, false, TX)); y += h; });
  if (d.nota) { y += 8; pdfQuebra(d.nota, 7.6, false, W - 4).forEach(t => { if (y + 10 > LIM) pag(false); pdf.txt(M + 2, y + 8, t, 7.6, false, MUT); y += 9.5; }); }
  y += 10; if (y + 60 > LIM) pag(false); cabTab();
  // linhas (quebram entre páginas quando são maiores que o espaço que sobra)
  for (const l of d.linhas || []) {
    if (l.g) { const t = [l.c[0], l.c[1]].filter(Boolean).join('  ·  '), r = l.c.slice(2).filter(Boolean).join(' · '), ls = pdfQuebra(t, 7.8, true, W - 150), h = ls.length * 10 + 7;
      if (y + h + 24 > LIM) pag(true); pdf.ret(M, y, W, h, FD, LN); pdf.ret(M, y, 3, h, GOLD); ls.forEach((s, j) => pdf.txt(M + 8, y + 11 + j * 10, s, 7.8, true, NAVY)); if (r) pdf.txt(PDF_W - M - 5, y + 11, pdfQuebra(r, 7, false, 140)[0], 7, false, MUT, 'r'); y += h; continue; }
    const txt = cols.map((_, k) => pdfQuebra(l.c[k] || '', FS, k === 0, ws[k] - 7)), ex = pdfQuebra(l.exec || '', 6.8, false, EXW - 6);
    let ini = 0; const tot = Math.max(...txt.map(a => a.length), ex.length, 1);
    while (ini < tot) {
      let cabe = Math.floor((LIM - y - 6) / LH); if (cabe < 3) { pag(true); cabe = Math.floor((LIM - y - 6) / LH); }
      const n = Math.min(cabe, tot - ini), h = n * LH + 6; let x = M;
      cols.forEach((_, k) => { pdf.ret(x, y, ws[k], h, k === 0 ? FD : null, LN); txt[k].slice(ini, ini + n).forEach((s, j) => pdf.txt(x + 3.5, y + 9.5 + j * LH, s, FS, k === 0, k === 0 ? NAVY : TX)); x += ws[k]; });
      pdf.ret(x, y, EXW, h, null, LN); ex.slice(ini, ini + n).forEach((s, j) => pdf.txt(x + 3, y + 9.5 + j * LH, s, 6.8, false, '#2E7D4F'));
      y += h; ini += n; if (ini < tot) pag(true);
    }
  }
  if ((d.gerais || []).length) { y += 14; if (y + 40 > LIM) pag(false); pdf.ret(M, y, W, 17, FD); pdf.ret(M, y, 3, 17, GOLD); pdf.txt(M + 9, y + 12, 'ORIENTAÇÕES GERAIS', 8.4, true, NAVY); y += 23;
    d.gerais.forEach(g => { const ls = pdfQuebra(g, 8, false, W - 16); if (y + ls.length * 10.5 > LIM) pag(false); pdf.txt(M + 3, y + 8, '•', 8, true, GOLD); ls.forEach((s, j) => pdf.txt(M + 12, y + 8 + j * 10.5, s, 8, false, TX)); y += ls.length * 10.5 + 3; }); }
  y += 10; if (y + 14 > LIM) pag(false); pdf.txt(M, y + 6, `Documento de uso interno, sem valores · atualizado em ${fmtTs(d.upd || d.criado)}${d.modPor ? ' por ' + d.modPor : ''}`, 7, false, MUT);
  pdf.pgs.forEach((pg, i) => { pdf.pg = pg; pdf.linha(M, PDF_H - 32, PDF_W - M, PDF_H - 32, GOLD, 0.8); pdf.txt(M, PDF_H - 20, `BRIO ENGENHARIA  ·  ${CONTATO}`, 7, false, MUT); pdf.txt(PDF_W - M, PDF_H - 20, `${u.nome}  ·  Página ${i + 1} de ${pdf.pgs.length}`, 7, true, NAVY, 'r'); });
  const nome = `BRIO ENGENHARIA - ${nomeArq(u.nome)} - ${(['ele', 'ar', 'outro'].includes(d.tipo) ? 'DETALHAMENTO ' : '') + nomeArq(DET_TIPO[d.tipo] || 'Detalhamento').toUpperCase()} - ${fmtD(isoDia()).replace(/\//g, '-')}.pdf`;
  rdoPdfPronto(pdf.gerar(`${DET_TIPO[d.tipo] || 'Detalhamento'} - ${u.nome}`), nome, 0, 'PDF do detalhamento pronto');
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
    if (p.obs && p.obs.trim() && !(p.posts || []).length) { p.posts = [{ id: novoId(), ts: p.upd > 1e6 ? p.upd : agora(), txt: p.obs.trim() }]; p.obs = ''; tocar(p); S.alterado = agora(); }
  }));
  S.unidades.forEach(u => { u.projetos.forEach(p => { if (!p.status) p.status = 'nao'; if (!Array.isArray(p.hist)) p.hist = []; if (!Array.isArray(p.checklist)) p.checklist = modeloChecklist(p); }); garantirVistoria(u); });
  await DB.put('state', S);
  $('#file-foto').addEventListener('change', e => receberFotos([...e.target.files]));
  $('#file-import').addEventListener('change', e => { if (e.target.files[0]) importarArquivo(e.target.files[0]); e.target.value = ''; });
  window.addEventListener('online', () => { atualizarSelo(); syncAgendar(1500); });
  window.addEventListener('offline', atualizarSelo);
  if (ehAdmin() && CFG.token && !CFG.agEu) setTimeout(() => { if (!CFG.agEu && !$('#modal-root').innerHTML) quemAparelhoModal(); }, 2500); // v3.16: pergunta uma vez quem usa o aparelho
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncAgendar(1500); });
  setInterval(() => { if ((S.alterado || 0) > (CFG.ultimaSync || 0)) syncAgendar(100); }, 120000);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(e => console.warn(e));
    // v3.17.1: o iPhone retoma o app do segundo plano sem recarregar; procura versão nova sempre que o app volta para a tela
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && navigator.onLine) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); }); let _rec = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (_rec || location.hash.startsWith('#/rel/')) return; _rec = true; location.reload(); }); }
  await render();
  syncAgendar(1200);
}
iniciar();
