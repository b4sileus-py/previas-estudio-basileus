/* Luciana Caetano · abertura "o espelho" (v2)
   1. O C do monograma se desenha e vira a moldura oval; a luz corre na ponta do traço.
   2. O retrato sobe de dentro do espelho e passa por cima da moldura; uma faixa de vidro atravessa o oval.
   3. As marcas de leitura do rosto aparecem na borda e somem.
   4. As linhas do texto sobem de trás de uma máscara.
   Depois: a luz da moldura e a faixa de vidro andam só com a rolagem (previsível), e no computador com mouse
   as camadas fazem um micro-parallax de no máximo 8 px.
   Com "reduzir movimento" ou a chave desligada, tudo aparece pronto e parado. */
(() => {
  'use strict';

  const raiz = document.documentElement;
  const css = getComputedStyle(raiz);
  const segundos = (nome) => parseFloat(css.getPropertyValue(nome)) || 0;
  const pixels = (nome) => parseFloat(css.getPropertyValue(nome)) || 0;

  const abertura = document.querySelector('.abertura');
  const guia = document.querySelector('.traco-guia');
  const luz = document.getElementById('luz-moldura');
  const fundo = document.querySelector('.espelho-fundo');
  const vidro = document.querySelector('.espelho-vidro');
  const moldura = document.querySelector('.espelho-moldura');
  const retrato = document.querySelector('.retrato');
  const marcasSvg = document.querySelector('.espelho-marcas');
  const marcas = [...document.querySelectorAll('.marca-medida')];
  const linhas = [...document.querySelectorAll('.abertura .linha-texto')];
  const entradas = [...document.querySelectorAll('.abertura .entra')];
  const marca = document.querySelector('.topo .marca');
  const chave = document.querySelector('.chave-movimento');
  const dica = document.querySelector('.dica-rolar');

  // geometria da elipse (mesmo espaço do SVG, ver identidade/desenhar_moldura.py)
  const CX = 300, CY = 400, RX = 250, RY = 340;
  const LUZ_REPOUSO = -215;    // curva de baixo, à esquerda (o alto fica atrás dos cachos)
  const LUZ_FIM_ROLAGEM = -295; // base, à direita, quando a abertura sai da tela
  const VIDRO_REPOUSO = 40;    // posição da faixa de vidro (%)
  const reflexo = { angulo: LUZ_REPOUSO };

  function pintarReflexo() {
    const a = reflexo.angulo * Math.PI / 180;
    luz.setAttribute('cx', (CX + RX * Math.cos(a)).toFixed(1));
    luz.setAttribute('cy', (CY + RY * Math.sin(a)).toFixed(1));
  }
  pintarReflexo();

  /* ---------- WhatsApp: na demonstração, o botão mostra a mensagem em vez de enviar ---------- */
  const aviso = document.querySelector('.aviso-demo');
  const avisoMsg = document.querySelector('.aviso-demo-mensagem');
  document.querySelectorAll('[data-wa]').forEach((botao) => {
    botao.href = `https://wa.me/5521996655163?text=${encodeURIComponent(botao.dataset.wa)}`;
    botao.addEventListener('click', (e) => {
      if (!aviso || typeof aviso.showModal !== 'function') return;
      e.preventDefault();
      avisoMsg.textContent = `“${botao.dataset.wa}”`;
      aviso.showModal();
    });
  });

  /* ---------- barra fixa e botão do topo: aparecem quando o botão da abertura sai de vista ---------- */
  const acaoAbertura = document.getElementById('acao-abertura');
  const barra = document.querySelector('.barra-fixa');
  const botaoTopo = document.querySelector('.botao-topo');
  const barraBotao = barra.querySelector('a');
  // a barra se recolhe sempre que outro botão de WhatsApp da página está na tela (nada de dois botões empilhados)
  let passouAbertura = false;
  const botoesNaTela = new Set();
  function atualizarBarra() {
    const mostrar = passouAbertura && botoesNaTela.size === 0;
    barra.classList.toggle('visivel', mostrar);
    barra.setAttribute('aria-hidden', String(!mostrar));
    barraBotao.tabIndex = mostrar ? 0 : -1;
    // no computador, o botão do topo sai de cena enquanto o botão do fechamento está na tela
    botaoTopo.classList.toggle('visivel', passouAbertura && !botoesNaTela.has(document.querySelector('.fechamento-botao')));
  }
  new IntersectionObserver(([item]) => {
    passouAbertura = !item.isIntersecting && item.boundingClientRect.top < 0;
    atualizarBarra();
  }).observe(acaoAbertura);
  const vigiaBotoes = new IntersectionObserver((itens) => {
    itens.forEach((item) => { if (item.isIntersecting) botoesNaTela.add(item.target); else botoesNaTela.delete(item.target); });
    atualizarBarra();
  });
  document.querySelectorAll('main a[data-wa], section a[data-wa]').forEach((b) => {
    if (b !== acaoAbertura && !b.closest('.barra-fixa')) vigiaBotoes.observe(b);
  });

  // a dica de rolar some quando a pessoa começa a descer
  window.addEventListener('scroll', () => dica.classList.toggle('some', window.scrollY > 40), { passive: true });

  /* ---------- vitrine de serviços (celular): setas, teclado e contador ---------- */
  const vitrine = document.querySelector('.vitrine');
  const cartoes = [...vitrine.querySelectorAll('.servico')];
  const setas = [...document.querySelectorAll('.vitrine-seta')];
  const contador = document.querySelector('.vitrine-atual');
  let atual = 0;
  function indiceVisivel() {
    // no fim do deslize, o último cartão não consegue encostar na margem: conta como o último
    if (vitrine.scrollLeft >= vitrine.scrollWidth - vitrine.clientWidth - 4) return cartoes.length - 1;
    const base = vitrine.getBoundingClientRect().left;
    let melhor = 0, menor = Infinity;
    cartoes.forEach((c, i) => {
      const d = Math.abs(c.getBoundingClientRect().left - base - parseFloat(getComputedStyle(vitrine).scrollPaddingInlineStart || 0));
      if (d < menor) { menor = d; melhor = i; }
    });
    return melhor;
  }
  function mostrarIndice(i) {
    contador.textContent = String(i + 1);
    setas[0].disabled = i === 0;
    setas[1].disabled = i === cartoes.length - 1;
  }
  function irParaCartao(i) {
    atual = Math.max(0, Math.min(cartoes.length - 1, i));
    mostrarIndice(atual);
    vitrine.scrollTo({ left: cartoes[atual].offsetLeft - cartoes[0].offsetLeft, behavior: movimentoPermitido() ? 'smooth' : 'auto' });
  }
  let esperaFim = 0;
  function atualizarContador() {
    // durante o deslize das setas, o destino já está no contador; confere quando o movimento termina
    clearTimeout(esperaFim);
    esperaFim = setTimeout(() => { atual = indiceVisivel(); mostrarIndice(atual); }, 120);
  }
  setas.forEach((b) => b.addEventListener('click', () => irParaCartao(atual + Number(b.dataset.dir))));
  vitrine.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); irParaCartao(atual + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); irParaCartao(atual - 1); }
  });
  vitrine.addEventListener('scroll', atualizarContador, { passive: true });

  // celular: o cartão do centro fica em foco (os vizinhos recuam um pouco) e a linha fina mostra o avanço
  const progresso = document.querySelector('.vitrine-progresso span');
  const estreita = window.matchMedia('(max-width: 759.98px)');
  let pedidoFoco = 0;
  function focoVitrine() {
    pedidoFoco = 0;
    if (!estreita.matches) {
      cartoes.forEach((c) => { c.style.opacity = ''; c.style.transform = ''; });
      return;
    }
    const base = vitrine.getBoundingClientRect().left + (parseFloat(getComputedStyle(vitrine).scrollPaddingInlineStart) || 0);
    const escala = movimentoPermitido();
    cartoes.forEach((c) => {
      const r = c.getBoundingClientRect();
      const d = Math.min(1, Math.abs(r.left - base) / (r.width || 1));
      c.style.opacity = String(1 - 0.45 * d);
      c.style.transform = escala ? `scale(${(1 - 0.06 * d).toFixed(4)})` : '';
    });
    const total = vitrine.scrollWidth - vitrine.clientWidth;
    const p = total > 0 ? Math.min(1, vitrine.scrollLeft / total) : 0;
    progresso.style.transform = `scaleX(${(0.25 + 0.75 * p).toFixed(4)})`;
  }
  const pedirFoco = () => { if (!pedidoFoco) pedidoFoco = requestAnimationFrame(focoVitrine); };
  vitrine.addEventListener('scroll', pedirFoco, { passive: true });
  window.addEventListener('resize', pedirFoco);
  estreita.addEventListener('change', pedirFoco);
  focoVitrine();
  vitrine.addEventListener('scrollend', atualizarContador);
  mostrarIndice(0);
  function movimentoPermitido() {
    let ligado = true;
    try { ligado = localStorage.getItem('lc-movimento') !== 'desligado'; } catch (e) { /* segue ligado */ }
    return ligado && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---------- seção 4: liso ou cacho? O fio muda de forma e a mensagem se escreve sozinha ----------
     O fio é desenhado por fórmula, em três camadas: fios de trás (cacau, finos), fios da frente (rosé, com traço
     que afina nas pontas, como a pena do monograma) e mechas de luz (cobre, só nas luzes). Uma máscara apaga a raiz
     e a ponta no fundo escuro. Com movimento ligado, o cabelo balança devagar e um brilho percorre os fios. */
  const OPCOES = {
    liso: {
      resposta: 'Escova progressiva. Eu avalio o seu fio\u00a0antes.',
      mensagem: 'Oi, Luciana! Vi seu site e quero fazer escova progressiva. Posso te mandar uma foto do meu cabelo para você avaliar o fio e me passar o valor?',
      fio: { comp: 1, amp: 1, freq: 0.6, laco: 0, abert: 3.6, abre: 0, mel: 0, camadas: 0, dobra: 0, irregular: 0.12, harm: 0, respira: 0, feixe: 1 },
    },
    cachos: {
      resposta: 'Soltura dos cachos. Me mande uma foto do cabelo sem\u00a0creme.',
      mensagem: 'Oi, Luciana! Vi seu site e tenho interesse na soltura dos cachos. Vou te mandar uma foto do meu cabelo solto e sem creme para você avaliar, pode ser?',
      fio: { comp: 0.8, amp: 15, freq: 3.6, laco: 10, abert: 7.5, abre: 0.75, mel: 0, camadas: 0, dobra: 0, irregular: 1, harm: 0.5, respira: 0.25, feixe: 0 },
    },
    luzes: {
      resposta: 'Luzes, no tom da sua\u00a0pele.',
      mensagem: 'Oi, Luciana! Vi seu site e quero iluminar meu cabelo com luzes. Posso te mandar uma foto de como ele está hoje e do tom que eu imagino?',
      fio: { comp: 1, amp: 14, freq: 1.7, laco: 0, abert: 6.5, abre: 0.55, mel: 1, camadas: 0, dobra: 0, irregular: 0.45, harm: 0.25, respira: 0.3, feixe: 0 },
    },
    corte: {
      resposta: 'Corte pensado para o seu\u00a0rosto.',
      mensagem: 'Oi, Luciana! Vi seu site e quero agendar um corte pensado para o meu rosto. Quais dias e horários você tem disponíveis?',
      fio: { comp: 0.74, amp: 6, freq: 1.1, laco: 0, abert: 8.5, abre: 0.6, mel: 0, camadas: 1, dobra: 1, irregular: 0.7, harm: 0.2, respira: 0.3, feixe: 0 },
    },
    'nao-sei': {
      resposta: 'É para isso que serve a conversa. A gente decide\u00a0junto.',
      mensagem: 'Oi, Luciana! Vi seu site e quero mudar o cabelo, mas ainda não sei o que combina mais comigo. Posso te mandar uma foto para a gente conversar?',
      fio: { comp: 1, amp: 11, freq: 1.15, laco: 0, abert: 6, abre: 0.6, mel: 0, camadas: 0, dobra: 0, irregular: 0.4, harm: 0.3, respira: 1, feixe: 0 },
    },
  };
  const svgNS = 'http://www.w3.org/2000/svg';
  const svgFio = document.querySelector('.fio');
  const camadaTras = svgFio.querySelector('.fio-tras');
  const camadaFrente = svgFio.querySelector('.fio-frente');
  const camadaMel = svgFio.querySelector('.fio-luzes');
  const camadaBrilho = svgFio.querySelector('.fio-brilho');
  const faixaBrilho = document.getElementById('fio-faixa');
  const gotaFio = svgFio.querySelector('.fio-gota');
  const sorte = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  // cada fio: posição (o), espessura máxima (w), plano (profundidade do laço) e sorteios fixos
  const fios = [];
  function criarFio(camada, o, w, id) {
    const el = document.createElementNS(svgNS, 'path');
    camada.appendChild(el);
    const f = { el, o, w, id, plano: 0.6 + 0.8 * sorte(id, 9) };
    fios.push(f);
    return f;
  }
  for (let i = 0; i < 9; i++) criarFio(camadaTras, (i - 4) * 1.15 + (sorte(i, 1) - 0.5) * 0.8, 0.9 + 0.4 * sorte(i, 2), i);
  const frente = [];
  for (let i = 0; i < 5; i++) frente.push(criarFio(camadaFrente, (i - 2) * 1.5 + (sorte(i + 20, 1) - 0.5) * 0.6, 2.1 + 0.9 * sorte(i + 20, 2), i + 20));
  // as mechas que acendem nas luzes: duas da frente e uma de trás, com o mesmo desenho
  const mechasLuz = [frente[1], frente[3], fios[6]].map((base) => {
    const el = document.createElementNS(svgNS, 'path');
    camadaMel.appendChild(el);
    return { base, el };
  });
  const brilhos = fios.map((base) => {
    const el = document.createElementNS(svgNS, 'path');
    camadaBrilho.appendChild(el);
    return { base, el };
  });

  const fioAtual = { ...OPCOES['nao-sei'].fio };
  const luzFio = { varre: -100, forca: 0 }; // brilho que percorre os fios ao trocar de opção
  let relogio = 0;   // tempo do balanço (s)
  let balanco = 0;   // 0 parado, 1 balançando

  function linhaCentral(f, p) {
    const o = f.o, id = f.id, irr = p.irregular;
    const freq = p.freq * (1 + 0.22 * irr * (sorte(id, 3) - 0.5));
    const amp = p.amp * (1 + 0.5 * irr * (sorte(id, 4) - 0.5)) * (1 + p.respira * 0.14 * Math.sin(relogio * 0.8 + id) * balanco);
    const fase = id * 0.9 + 6 * irr * sorte(id, 5);
    const fase2 = 6 * sorte(id, 6);
    const camada = 1 - p.camadas * (0.55 * sorte(id, 7) + 0.1 * Math.abs(o) / 5);
    const comp = 430 * p.comp * camada;
    const ondula = balanco * 3.2;
    const pts = [];
    for (let k = 0; k <= 90; k++) {
      const t = k / 90;
      const giro = 2 * Math.PI * freq * t + fase;
      const abertura = o * p.abert * ((1 - p.abre) + p.abre * (0.3 + 0.7 * t));
      const curva = amp * Math.pow(t, 0.7) * (Math.sin(giro) + p.harm * Math.sin(2 * giro + fase2));
      const vento = ondula * Math.pow(t, 1.6) * Math.sin(relogio * 0.7 + id * 0.35 + t * 2.2);
      // no corte, as pontas se acomodam para dentro, cada camada num ponto
      const caimento = -Math.sign(o || 1) * p.dobra * (8 + 10 * sorte(id, 8)) * Math.pow(t, 2.4);
      pts.push([
        100 + abertura + curva + vento + caimento,
        24 + comp * t - p.laco * f.plano * Math.pow(t, 0.8) * Math.cos(giro),
      ]);
    }
    return pts;
  }
  // contorno de traço variável: grosso no meio, fino na raiz e na ponta
  function contorno(pts, w) {
    const n = pts.length, esq = [], dir = [];
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const t = k / (n - 1);
      const r = (w / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.55) * (1 - 0.3 * t) + 0.12;
      esq.push(`${(pts[k][0] - dy * r).toFixed(1)} ${(pts[k][1] + dx * r).toFixed(1)}`);
      dir.push(`${(pts[k][0] + dy * r).toFixed(1)} ${(pts[k][1] - dx * r).toFixed(1)}`);
    }
    return `M${esq.join('L')}L${dir.reverse().join('L')}Z`;
  }
  function desenharFio() {
    fios.forEach((f) => { f.pts = linhaCentral(f, fioAtual); f.el.setAttribute('d', contorno(f.pts, f.w)); });
    mechasLuz.forEach(({ base, el }) => el.setAttribute('d', contorno(base.pts, base.w * 1.25 + 0.6)));
    camadaMel.setAttribute('opacity', fioAtual.mel.toFixed(3));
    brilhos.forEach(({ base, el }) => el.setAttribute('d', contorno(base.pts, base.w + 0.5)));
    // no liso, um feixe de brilho desce sem parar; nas outras, o brilho passa uma vez ao trocar
    const ciclo = 30 + ((relogio * 70) % 520);
    const y = fioAtual.feixe > 0.5 ? (balanco ? ciclo : 210) : luzFio.varre;
    faixaBrilho.setAttribute('y1', (y - 90).toFixed(1));
    faixaBrilho.setAttribute('y2', (y + 90).toFixed(1));
    camadaBrilho.setAttribute('opacity', Math.max(luzFio.forca, fioAtual.feixe).toFixed(3));
    const ponta = frente[2].pts[frente[2].pts.length - 1];
    gotaFio.setAttribute('cx', ponta[0].toFixed(1));
    gotaFio.setAttribute('cy', (ponta[1] + 4).toFixed(1));
  }
  desenharFio();

  // balanço contínuo: só com movimento ligado e com a seção na tela
  let fioVisivel = false;
  let ultimoTique = 0;
  function tique(tempo) {
    const agora = tempo;
    relogio += Math.min(0.05, agora - (ultimoTique || agora));
    ultimoTique = agora;
    desenharFio();
  }
  function atualizarBalanco() {
    const g = window.gsap;
    const quer = !!g && fioVisivel && movimentoPermitido();
    if (!g) return;
    g.ticker.remove(tique);
    if (quer) { ultimoTique = 0; balanco = 1; g.ticker.add(tique); } else { balanco = 0; desenharFio(); }
  }
  new IntersectionObserver(([item]) => { fioVisivel = item.isIntersecting; atualizarBalanco(); }).observe(svgFio);

  const resposta = document.querySelector('.resposta');
  const respostaMsg = document.querySelector('.resposta-mensagem-texto');
  const botaoEscolha = document.querySelector('.botao-escolha');
  let trocaTexto = null;
  function escolher(chaveOpcao) {
    const op = OPCOES[chaveOpcao];
    botaoEscolha.dataset.wa = op.mensagem;
    botaoEscolha.href = `https://wa.me/5521996655163?text=${encodeURIComponent(op.mensagem)}`;
    const trocarTexto = () => { resposta.textContent = op.resposta; respostaMsg.textContent = `“${op.mensagem}”`; };
    const g = window.gsap;
    if (!g || !movimentoPermitido()) {
      trocarTexto();
      Object.assign(fioAtual, op.fio);
      desenharFio();
      return;
    }
    g.killTweensOf(fioAtual);
    g.to(fioAtual, { ...op.fio, duration: 1.4, ease: 'power3.inOut', onUpdate: desenharFio });
    // o brilho especular desce pelos fios enquanto a forma muda
    g.killTweensOf(luzFio);
    g.timeline({ onUpdate: desenharFio })
      .set(luzFio, { varre: -80 })
      .to(luzFio, { forca: 1, duration: 0.35, ease: 'power2.out' }, 0)
      .to(luzFio, { varre: 560, duration: 1.6, ease: 'power2.inOut' }, 0)
      .to(luzFio, { forca: 0, duration: 0.5, ease: 'power2.in' }, 1.1);
    const textos = [resposta, respostaMsg];
    if (trocaTexto) trocaTexto.kill(); // cliques seguidos: vale sempre a última escolha
    trocaTexto = g.timeline()
      .to(textos, { opacity: 0, y: -6, filter: 'blur(4px)', duration: 0.18, ease: 'power2.in' })
      .call(trocarTexto)
      .fromTo(textos, { opacity: 0, y: 6, filter: 'blur(4px)' },
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.42, ease: 'power3.out', stagger: 0.05, clearProps: 'filter' });
  }
  document.querySelectorAll('input[name="desejo"]').forEach((r) => r.addEventListener('change', () => { escolher(r.value); enquadrarEscolha(); }));

  // celular: o cartão fica em cima das opções. A altura dele é reservada pela resposta mais longa, para as pílulas
  // não pularem sob o dedo; e, ao tocar, a tela se ajeita para mostrar o cartão inteiro com as opções logo abaixo.
  const celularEscolha = window.matchMedia('(max-width: 899.98px)');
  const caixaResposta = document.querySelector('.escolha-resposta');
  const cartaoEscolha = document.querySelector('.escolha-cartao');
  function reservarAltura() {
    caixaResposta.style.minHeight = '';
    svgFio.style.height = '';
    if (!celularEscolha.matches) return;
    const antes = [resposta.textContent, respostaMsg.textContent];
    let maior = 0;
    Object.values(OPCOES).forEach((op) => {
      resposta.textContent = op.resposta; respostaMsg.textContent = `“${op.mensagem}”`;
      maior = Math.max(maior, caixaResposta.offsetHeight);
    });
    [resposta.textContent, respostaMsg.textContent] = antes;
    caixaResposta.style.minHeight = `${maior}px`;
    svgFio.style.height = `${maior}px`; // no celular, a mecha ocupa a lateral inteira do cartão
  }
  let esperaAltura = 0;
  window.addEventListener('resize', () => { clearTimeout(esperaAltura); esperaAltura = setTimeout(reservarAltura, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reservarAltura);
  reservarAltura();
  function enquadrarEscolha() {
    if (!celularEscolha.matches) return;
    const topo = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--altura-topo')) || 60;
    const alvo = window.scrollY + cartaoEscolha.getBoundingClientRect().top - topo - 12;
    if (Math.abs(alvo - window.scrollY) < 8) return;
    window.scrollTo({ top: alvo, behavior: movimentoPermitido() ? 'smooth' : 'auto' });
  }

  /* ---------- seção 6: perguntas que abrem e fecham (várias podem ficar abertas) ---------- */
  document.querySelectorAll('.faq-pergunta button').forEach((botao) => {
    const item = botao.closest('.faq-item');
    const respostaFaq = document.getElementById(botao.getAttribute('aria-controls'));
    botao.addEventListener('click', () => {
      const abrir = botao.getAttribute('aria-expanded') !== 'true';
      botao.setAttribute('aria-expanded', String(abrir));
      item.classList.toggle('aberta', abrir);
      respostaFaq.inert = !abrir;
    });
  });

  /* ---------- seção 5: no computador, uma luz discreta acompanha o cursor sobre os blocos ---------- */
  document.querySelectorAll('.onde-bloco, .escolha-cartao').forEach((bloco) => {
    bloco.addEventListener('pointermove', (e) => {
      const r = bloco.getBoundingClientRect();
      bloco.style.setProperty('--luz-x', `${e.clientX - r.left}px`);
      bloco.style.setProperty('--luz-y', `${e.clientY - r.top}px`);
    });
  });

  if (typeof gsap === 'undefined') return;
  if (typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  // se a altura da página muda depois de abrir (fontes, imagens), os gatilhos das entradas são recalculados
  if (typeof ScrollTrigger !== 'undefined') {
    window.addEventListener('load', () => ScrollTrigger.refresh());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* ---------- estado do movimento ---------- */
  const pedeParado = window.matchMedia('(prefers-reduced-motion: reduce)');
  const temMouse = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)');
  let guardada = null;
  try { guardada = localStorage.getItem('lc-movimento'); } catch (e) { /* sem armazenamento: segue ligado */ }
  let chaveLigada = guardada !== 'desligado';
  const movimentoAtivo = () => chaveLigada && !pedeParado.matches;

  const comprimento = guia.getTotalLength();
  marcas.forEach((m) => { m.dataset.x2 = m.getAttribute('x2'); });

  let intro = null;
  let rolagem = null;
  let introFeita = false;

  /* ---------- 1. abertura ---------- */
  function montarIntro() {
    gsap.set(guia, { strokeDasharray: comprimento, strokeDashoffset: comprimento });
    gsap.set([fundo, vidro], { opacity: 0 });
    gsap.set(vidro, { backgroundPosition: '118% 0' });
    gsap.set(retrato, { opacity: 0, y: 26, scale: 0.97, transformOrigin: '50% 70%' });
    gsap.set(linhas, { yPercent: 115 });
    gsap.set([...entradas, marca], { opacity: 0, y: 16 });
    marcas.forEach((m) => gsap.set(m, { attr: { x2: m.getAttribute('x1') }, opacity: 0 }));
    reflexo.angulo = -18;
    pintarReflexo();

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: depoisDaIntro });
    tl.to(fundo, { opacity: 1, duration: 1.0, ease: 'power1.inOut' }, 0.45)
      // o traço e a luz na ponta dele
      .to(guia, { strokeDashoffset: 0, duration: segundos('--dur-traco'), ease: 'power2.inOut' }, 0.15)
      .to(reflexo, { angulo: -325, duration: segundos('--dur-traco'), ease: 'power2.inOut', onUpdate: pintarReflexo }, 0.15)
      // o retrato sobe de dentro do espelho
      .to(retrato, { opacity: 1, duration: 1.0, ease: 'power2.out' }, 0.8)
      .to(retrato, { y: 0, scale: 1, duration: 1.6, ease: 'expo.out' }, 0.8)
      // a faixa de vidro atravessa o oval uma vez e para no repouso
      .to(vidro, { opacity: 1, duration: 0.4 }, 1.0)
      .to(vidro, { backgroundPosition: `${VIDRO_REPOUSO}% 0`, duration: 1.5, ease: 'power2.inOut' }, 1.0)
      // marcas de leitura do rosto
      .to(marcas, { opacity: 1, duration: 0.2, stagger: 0.12 }, 1.4)
      .to(marcas, { opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power1.in' }, 2.8)
      // a luz da moldura volta ao repouso, na curva de baixo à esquerda
      .to(reflexo, { angulo: LUZ_REPOUSO - 360, duration: 1.2, ease: 'power2.inOut', onUpdate: pintarReflexo }, 1.95)
      // texto: as linhas sobem de trás da máscara, o resto chega em seguida
      .to(linhas, { yPercent: 0, duration: segundos('--dur-linha'), stagger: 0.09, ease: 'expo.out' }, 1.45)
      .to(entradas, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 }, 1.85)
      .to(marca, { opacity: 1, y: 0, duration: 0.8 }, 1.6);
    marcas.forEach((m, i) => {
      tl.to(m, { attr: { x2: Number(m.dataset.x2) }, duration: 0.45, ease: 'power2.out' }, 1.4 + i * 0.12);
    });
    return tl;
  }

  function mostrarPronto() {
    if (intro) { intro.progress(1).kill(); intro = null; }
    gsap.set(guia, { clearProps: 'strokeDasharray,strokeDashoffset' });
    gsap.set([fundo, vidro], { opacity: 1 });
    gsap.set(vidro, { backgroundPosition: `${VIDRO_REPOUSO}% 0` });
    gsap.set(retrato, { opacity: 1, y: 0, scale: 1 });
    gsap.set(linhas, { yPercent: 0 });
    gsap.set([...entradas, marca], { opacity: 1, y: 0 });
    gsap.set(marcas, { opacity: 0 });
    reflexo.angulo = LUZ_REPOUSO;
    pintarReflexo();
  }

  /* ---------- 2. luz presa à rolagem ---------- */
  function ligarRolagem() {
    if (rolagem || typeof ScrollTrigger === 'undefined') return;
    reflexo.angulo = LUZ_REPOUSO;
    pintarReflexo();
    rolagem = gsap.timeline({
      scrollTrigger: { trigger: abertura, start: 'top top', end: 'bottom top', scrub: 0.8 },
    })
      .fromTo(reflexo, { angulo: LUZ_REPOUSO }, { angulo: LUZ_FIM_ROLAGEM, ease: 'none', onUpdate: pintarReflexo }, 0)
      .fromTo(vidro, { backgroundPosition: `${VIDRO_REPOUSO}% 0` }, { backgroundPosition: '-30% 0', ease: 'none' }, 0);
  }
  function desligarRolagem() {
    if (!rolagem) return;
    rolagem.scrollTrigger.kill();
    rolagem.kill();
    rolagem = null;
  }

  /* ---------- 3. micro-parallax (só computador com mouse) ---------- */
  const MAX = pixels('--parallax-max');
  const camadas = [
    { alvo: [fundo, vidro], forca: -0.35 },
    { alvo: [moldura, marcasSvg], forca: 0.55 },
    { alvo: [retrato], forca: 1 },
  ].map((c) => ({
    x: gsap.quickTo(c.alvo, 'x', { duration: 1.4, ease: 'power3.out' }),
    y: gsap.quickTo(c.alvo, 'y', { duration: 1.4, ease: 'power3.out' }),
    forca: c.forca,
  }));
  let parallaxLigado = false;
  function moverCamadas(nx, ny) {
    camadas.forEach((c) => { c.x(nx * MAX * c.forca); c.y(ny * MAX * c.forca); });
  }
  abertura.addEventListener('pointermove', (e) => {
    if (!parallaxLigado || e.pointerType !== 'mouse') return;
    const r = abertura.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
    const ny = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
    moverCamadas(nx, ny);
  });
  abertura.addEventListener('pointerleave', () => { if (parallaxLigado) moverCamadas(0, 0); });
  function atualizarParallax() {
    const antes = parallaxLigado;
    parallaxLigado = movimentoAtivo() && introFeita && temMouse.matches;
    if (antes && !parallaxLigado) {
      gsap.killTweensOf([fundo, vidro, moldura, marcasSvg, retrato], 'x,y');
      gsap.set([fundo, vidro, moldura, marcasSvg, retrato], { x: 0, y: 0 });
    }
  }

  /* ---------- 4. serviços: o anel se desenha e a foto acende ao chegar na tela ---------- */
  const aneis = [...document.querySelectorAll('.servico-anel ellipse')];
  const gotas = [...document.querySelectorAll('.servico-gota')];
  const fotos = [...document.querySelectorAll('.servico-foto img')];
  const textosServico = [...document.querySelectorAll('.servico-nome, .servico-frase, .servico-texto')];
  let entradaServicos = null;
  let servicosVistos = false;
  function mostrarServicos() {
    if (entradaServicos) { entradaServicos.scrollTrigger && entradaServicos.scrollTrigger.kill(); entradaServicos.kill(); entradaServicos = null; }
    gsap.set(aneis, { clearProps: 'strokeDasharray,strokeDashoffset' });
    gsap.set([...fotos, ...gotas, ...textosServico], { clearProps: 'opacity,filter,transform' });
  }
  function ligarServicos() {
    if (servicosVistos || entradaServicos || typeof ScrollTrigger === 'undefined') return;
    aneis.forEach((a) => { const L = a.getTotalLength(); gsap.set(a, { strokeDasharray: L, strokeDashoffset: L }); });
    gsap.set(gotas, { opacity: 0 });
    gsap.set(fotos, { opacity: 0, filter: 'brightness(0.35)' });
    gsap.set(textosServico, { opacity: 0, y: 14 });
    entradaServicos = gsap.timeline({
      scrollTrigger: { trigger: '.vitrine', start: 'top 82%', once: true },
      defaults: { ease: 'power3.out' },
      onComplete: () => { servicosVistos = true; entradaServicos = null; gsap.set(fotos, { clearProps: 'filter' }); },
    })
      .to(aneis, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', stagger: 0.12 }, 0)
      .to(gotas, { opacity: 1, duration: 0.3, stagger: 0.12 }, 1.0)
      .to(fotos, { opacity: 1, duration: 0.7, stagger: 0.12 }, 0.35)
      .to(fotos, { filter: 'brightness(1)', duration: 1.3, ease: 'power2.out', stagger: 0.12 }, 0.35)
      .to(textosServico, { opacity: 1, y: 0, duration: 0.8, stagger: 0.04 }, 0.6);
  }

  /* ---------- 5. serviços no computador: colunas em duas velocidades presas à rolagem ---------- */
  const telaGrande = window.matchMedia('(min-width: 1140px) and (hover: hover) and (pointer: fine)');
  let parallaxServicos = [];
  function desligarParallaxServicos() {
    parallaxServicos.forEach((t) => { t.scrollTrigger && t.scrollTrigger.kill(); t.kill(); });
    parallaxServicos = [];
    gsap.set(cartoes, { clearProps: 'y' });
  }
  function atualizarParallaxServicos() {
    const quer = movimentoAtivo() && telaGrande.matches && typeof ScrollTrigger !== 'undefined';
    if (!quer) { desligarParallaxServicos(); return; }
    if (parallaxServicos.length) return;
    const gatilho = { trigger: '.vitrine', start: 'top bottom', end: 'bottom top', scrub: 0.6 };
    parallaxServicos = [
      gsap.fromTo(cartoes.filter((c, i) => i % 2 === 0), { y: 12 }, { y: -12, ease: 'none', scrollTrigger: { ...gatilho } }),
      gsap.fromTo(cartoes.filter((c, i) => i % 2 === 1), { y: 30 }, { y: -30, ease: 'none', scrollTrigger: { ...gatilho } }),
    ];
  }
  telaGrande.addEventListener('change', () => atualizarParallaxServicos());

  /* ---------- 6. fechamento: a assinatura ----------
     Duas linhas finas chegam das bordas. A da direita encosta no início do C e o C se desenha; a da esquerda encosta
     no início da base do L e o L se desenha (base, haste, pena, cacho). O traço fino corre na frente e a folha rosé
     aparece por onde ele passou (máscara, como na moldura da abertura); depois a folha acende inteira, o traço some e
     a frase sobe linha por linha. Em seguida, de tempos em tempos, um reflexo atravessa o metal. */
  const fechamento = document.querySelector('.fechamento');
  const botaoFinal = fechamento.querySelector('.fechamento-botao');
  const linhasLado = [...fechamento.querySelectorAll('.assinatura-linha')];
  const tinta = fechamento.querySelector('.mono-tinta');
  const reflexoMono = fechamento.querySelector('.mono-reflexo');
  const gradReflexo = document.getElementById('mono-reflexo');
  const peca = (k) => [fechamento.querySelector(`.mono-mascara-${k}`), fechamento.querySelector(`.mono-traco-${k}`)];
  const tracosMono = [...fechamento.querySelectorAll('.mono-traco')];
  const mascarasMono = [...fechamento.querySelectorAll('[class^="mono-mascara-"]')];
  const rotuloFinal = fechamento.querySelector('.fechamento-rotulo');
  const linhasFrase = [...fechamento.querySelectorAll('.fechamento-frase .linha-texto')];
  const depoisFrase = [...fechamento.querySelectorAll('.fechamento-botao, .fechamento-numero')];
  const brilho = { x: -700 };
  const pintarBrilho = () => gradReflexo.setAttribute('gradientTransform', `translate(${brilho.x.toFixed(0)} ${(brilho.x * 0.6).toFixed(0)})`);
  let entradaFinal = null;
  let reflexoFinal = null;
  let assinaturaVista = false;
  function pararReflexo() {
    if (reflexoFinal) { reflexoFinal.kill(); reflexoFinal = null; }
    gsap.set(reflexoMono, { opacity: 0 });
  }
  function ligarReflexo() {
    if (reflexoFinal || !movimentoAtivo()) return;
    gsap.set(reflexoMono, { opacity: 0.8 });
    brilho.x = -700; pintarBrilho();
    // atravessa em 1,4 s e descansa ~5 s: um ciclo de 6,5 s
    reflexoFinal = gsap.to(brilho, { x: 1300, duration: 1.4, ease: 'power2.inOut', repeat: -1, repeatDelay: 5.1, onUpdate: pintarBrilho });
  }
  function mostrarAssinatura() {
    if (entradaFinal) { entradaFinal.scrollTrigger && entradaFinal.scrollTrigger.kill(); entradaFinal.kill(); entradaFinal = null; }
    pararReflexo();
    gsap.set([...mascarasMono, ...tracosMono], { clearProps: 'strokeDasharray,strokeDashoffset,opacity' });
    gsap.set([tinta, ...linhasLado, rotuloFinal, ...linhasFrase, ...depoisFrase], { clearProps: 'opacity,transform' });
  }
  function ligarAssinatura() {
    if (assinaturaVista) { ligarReflexo(); return; }
    if (entradaFinal || typeof ScrollTrigger === 'undefined') return;
    // a folga de 200 deixa a ponta redonda do traço fora do caminho até o desenho começar (sem pontinhos soltos)
    [...mascarasMono, ...tracosMono].forEach((el) => { const L = el.getTotalLength(); gsap.set(el, { strokeDasharray: `${L} ${L + 400}`, strokeDashoffset: L + 200 }); });
    gsap.set(tracosMono, { opacity: 1 });
    gsap.set(tinta, { opacity: 0.35 });
    gsap.set(linhasLado, { scaleX: 0 });
    gsap.set(rotuloFinal, { opacity: 0, y: 10 });
    gsap.set(linhasFrase, { yPercent: 115 });
    gsap.set(depoisFrase, { opacity: 0, y: 14 });
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.assinatura', start: 'top 78%', once: true },
      onComplete: () => { assinaturaVista = true; entradaFinal = null; ligarReflexo(); },
    });
    tl.to(linhasLado, { scaleX: 1, duration: 0.9, ease: 'power2.inOut' }, 0);
    // o C, vindo da direita, num gesto só
    tl.to(peca('c'), { strokeDashoffset: 0, duration: 1.35, ease: 'power1.inOut' }, 0.82);
    // o L, vindo da esquerda, em sequência de pena
    let t = 0.82;
    [['base', 0.42], ['haste', 0.42], ['pena', 0.16], ['cacho', 0.55]].forEach(([k, d]) => {
      tl.to(peca(k), { strokeDashoffset: 0, duration: d, ease: 'none' }, t);
      t += d - 0.04;
    });
    tl.to(tinta, { opacity: 1, duration: 0.8, ease: 'power2.out' }, 2.15)
      .to(tracosMono, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 2.3)
      .to(rotuloFinal, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 2.35)
      .to(linhasFrase, { yPercent: 0, duration: segundos('--dur-linha'), ease: 'expo.out', stagger: 0.09 }, 2.5)
      .to(depoisFrase, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, 2.85);
    entradaFinal = tl;
  }
  // ímã: até 5 px na direção do cursor, só no computador com mouse
  const imaX = gsap.quickTo(botaoFinal, 'x', { duration: 0.5, ease: 'power3.out' });
  const imaY = gsap.quickTo(botaoFinal, 'y', { duration: 0.5, ease: 'power3.out' });
  const IMA = 5;
  botaoFinal.addEventListener('pointermove', (e) => {
    if (!movimentoAtivo() || !temMouse.matches) return;
    const r = botaoFinal.getBoundingClientRect();
    const nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    imaX(gsap.utils.clamp(-1, 1, nx) * IMA);
    imaY(gsap.utils.clamp(-1, 1, ny) * IMA);
  });
  botaoFinal.addEventListener('pointerleave', () => { imaX(0); imaY(0); });

  /* ---------- rede de segurança das entradas ----------
     Se uma rolagem muito rápida passar pelo gatilho sem disparar, a entrada começa assim que o bloco estiver na tela.
     Conteúdo escondido esperando animação nunca pode ficar escondido. */
  const vigiaEntradas = new IntersectionObserver((itens) => {
    itens.forEach((item) => {
      if (!item.isIntersecting) return;
      setTimeout(() => {
        const tl = item.target.classList.contains('vitrine') ? entradaServicos : entradaFinal;
        if (tl && tl.progress() === 0 && !tl.isActive()) {
          if (tl.scrollTrigger) tl.scrollTrigger.kill();
          tl.play(0);
        }
      }, 400);
    });
  });
  [document.querySelector('.vitrine'), document.querySelector('.assinatura')].forEach((el) => vigiaEntradas.observe(el));

  /* ---------- liga e desliga ---------- */
  function depoisDaIntro() {
    intro = null;
    introFeita = true;
    if (movimentoAtivo()) { ligarRolagem(); atualizarParallax(); }
  }

  function aplicar() {
    raiz.classList.toggle('sem-movimento', !movimentoAtivo());
    atualizarBalanco();
    chave.setAttribute('aria-pressed', String(chaveLigada));
    // na conferência (?quadro=…) os serviços aparecem prontos
    if (movimentoAtivo() && !new URLSearchParams(location.search).has('quadro')) { ligarServicos(); ligarAssinatura(); }
    if (movimentoAtivo()) { atualizarParallaxServicos(); pedirFoco(); }
    if (!movimentoAtivo()) {
      mostrarPronto();
      introFeita = true;
      desligarRolagem();
      atualizarParallax();
      mostrarServicos();
      desligarParallaxServicos();
      pedirFoco();
      mostrarAssinatura();
      gsap.set(botaoFinal, { x: 0, y: 0 });
      return;
    }
    if (!introFeita && !intro) {
      intro = montarIntro();
      // conferência: ?quadro=1.2 congela a abertura nesse segundo
      const quadro = parseFloat(new URLSearchParams(location.search).get('quadro'));
      if (!Number.isNaN(quadro)) intro.pause(quadro);
      return;
    }
    if (introFeita) { ligarRolagem(); atualizarParallax(); }
  }

  chave.addEventListener('click', () => {
    chaveLigada = !chaveLigada;
    try { localStorage.setItem('lc-movimento', chaveLigada ? 'ligado' : 'desligado'); } catch (e) { /* ignora */ }
    aplicar();
  });
  // "reduzir movimento" mudado com a página aberta vale na hora
  pedeParado.addEventListener('change', aplicar);
  temMouse.addEventListener('change', atualizarParallax);

  aplicar();
})();
