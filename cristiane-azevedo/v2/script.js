/* Dra. Cristiane de Azevedo · protótipo Modo Elite
   Movimento descrito no DESIGN.md (cinco perguntas). Criado por Roberto Siqueira · Estúdio Basileus */
{
  const raiz = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  const comMouse = matchMedia('(hover: hover) and (pointer: fine)');

  /* Selo do plantão: aparece até 10/01/2027, depois some sozinho. */
  const plantao = $('[data-plantao]');
  if (new Date() <= new Date(2027, 0, 10, 23, 59, 59)) plantao.hidden = false;

  /* Marcas do mostrador: 24 horas, com as de 6 em 6 maiores. */
  const marcas = $('[data-marcas]');
  marcas.innerHTML = Array.from({ length: 24 }, (_, i) => {
    const a = (i * 15 - 90) * Math.PI / 180, maior = i % 6 === 0;
    const r1 = maior ? 146 : 154, r2 = 162;
    const p = r => `${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`;
    const [x1, y1] = p(r1).split(' '), [x2, y2] = p(r2).split(' ');
    return `<line class="${maior ? 'maior' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }).join('');

  /* Brilho do botão segue o dedo ou o cursor. */
  $$('[data-brilho]').forEach(b => {
    const mover = e => {
      const r = b.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
      b.style.setProperty('--bx', `${t.clientX - r.left}px`);
      b.style.setProperty('--by', `${t.clientY - r.top}px`);
    };
    b.addEventListener('pointermove', mover);
    b.addEventListener('touchstart', e => { mover(e); b.classList.add('toque'); }, { passive: true });
    b.addEventListener('touchmove', mover, { passive: true });
    b.addEventListener('touchend', () => setTimeout(() => b.classList.remove('toque'), 350));
  });

  /* Blocos de "Onde eu atuo": luz segue o cursor; no celular, o toque acende a borda. */
  $$('[data-luz-bloco]').forEach(f => {
    f.addEventListener('pointermove', e => {
      const r = f.getBoundingClientRect();
      f.style.setProperty('--mx', `${e.clientX - r.left}px`);
      f.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
    f.addEventListener('touchstart', e => {
      $$('[data-luz-bloco]').forEach(o => o !== f && o.classList.remove('acesa'));
      const r = f.getBoundingClientRect(), t = e.touches[0];
      f.style.setProperty('--mx', `${t.clientX - r.left}px`);
      f.style.setProperty('--my', `${t.clientY - r.top}px`);
      f.classList.add('acesa');
    }, { passive: true });
  });

  /* Botão flutuante (celular e computador): aparece só quando nenhum botão de seção está na tela. */
  const fixo = $('[data-fixo]');
  const vistos = new Set();
  let pronto = false;
  const obsFixo = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target));
    pronto = true;
    fixo.classList.toggle('visivel', pronto && vistos.size === 0);
  });
  $$('.cta').forEach(c => obsFixo.observe(c));

  /* Perguntas: uma aberta por vez (o atributo name já faz isso nos navegadores novos; aqui, o reforço). */
  const perguntas = $$('[data-pergunta]');
  perguntas.forEach(d => d.addEventListener('toggle', () => {
    if (d.open) perguntas.forEach(o => o !== d && o.open && (o.open = false));
    if (d.open && raiz.classList.contains('anima')) {
      gsap.fromTo($('.pergunta__resposta', d), { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.5, ease: 'power3.out', clearProps: 'height' });
    }
  }));

  /* Assinatura do estúdio: a coroa carimba como um selo em petição (1,2 s; parada sem movimento). */
  const assinatura = $('[data-assinatura]');
  assinatura.addEventListener('click', () => {
    assinatura.classList.remove('carimba'); void assinatura.offsetWidth; assinatura.classList.add('carimba');
    /* na versão 2 a coroa vira rubrica (traço + sublinhado), um pouco mais longa */
    setTimeout(() => assinatura.classList.remove('carimba'), raiz.hasAttribute('data-v2') ? 2200 : 1300);
  });

  /* Fecho: aro de 24 marcas (o mesmo desenho do mostrador da cena) e nome dividido em letras. */
  $('[data-fecho-marcas]').innerHTML = Array.from({ length: 24 }, (_, i) => {
    const a = (i * 15 - 90) * Math.PI / 180, maior = i % 6 === 0;
    const r1 = maior ? 176 : 184, r2 = 192;
    const p = r => [(200 + r * Math.cos(a)).toFixed(1), (200 + r * Math.sin(a)).toFixed(1)];
    const [x1, y1] = p(r1), [x2, y2] = p(r2);
    return `<line class="${maior ? 'maior' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }).join('');
  const nomeFecho = $('[data-fecho-nome]');
  nomeFecho.setAttribute('aria-label', nomeFecho.textContent);
  nomeFecho.innerHTML = nomeFecho.textContent.split(' ').map(p =>
    `<span style="display:inline-block;white-space:nowrap" aria-hidden="true">${[...p].map(l => `<span class="letra">${l}</span>`).join('')}</span>`
  ).join(' ');

  /* Voltar ao topo: aparece depois da primeira tela; o anel enche conforme a página passa. */
  const voltar = $('[data-voltar]');
  const anelVoltar = $('[data-voltar-anel]');
  const atualizaVoltar = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    anelVoltar.style.strokeDashoffset = (131.95 * (1 - p)).toFixed(2);
    voltar.classList.toggle('visivel', scrollY > innerHeight * 0.9);
    voltar.classList.toggle('sozinho', !fixo.classList.contains('visivel'));
  };
  addEventListener('scroll', atualizaVoltar, { passive: true });
  atualizaVoltar();
  voltar.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0, { duration: 1.6 });
    else scrollTo({ top: 0, behavior: 'auto' });
    const topo = document.getElementById('topo');
    topo.setAttribute('tabindex', '-1');
    topo.focus({ preventScroll: true });
  });

  /* ---------- Movimento ---------- */
  gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, SplitText);
  const cena = $('[data-cena]');
  const passos = $$('[data-passo]');
  const hora = $('[data-hora]');
  const limites = [0, 0.25, 0.5, 0.75];
  let lenis = null, ctx = null, titulo = null, dossie = null;
  const raf = t => lenis && lenis.raf(t * 1000);

  const marcaPassos = p => {
    let ativo = 0;
    limites.forEach((l, i) => { if (p >= l) ativo = i; });
    passos.forEach((el, i) => {
      el.classList.toggle('ativo', i === ativo);
      el.classList.toggle('feito', i < ativo);
    });
    hora.textContent = Math.round(p * 24);
  };

  function estatico() {
    raiz.classList.remove('anima');
    raiz.classList.add('parado');
    cena.classList.remove('viva');
    passos.forEach(el => el.classList.remove('ativo', 'feito'));
    hora.textContent = '24';
  }

  function ligar() {
    raiz.classList.add('anima');
    raiz.classList.remove('parado');
    cena.classList.add('viva');

    lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    ctx = gsap.context(() => {
      /* Abertura: o monograma se desenha como assinatura e recebe o ouro; o título sobe por trás da máscara. */
      const ab = gsap.timeline({ defaults: { ease: 'power3.out' } });
      ab.fromTo('[data-selo]', { drawSVG: '0%', fillOpacity: 0 }, { drawSVG: '100%', duration: 1.8, ease: 'power2.inOut' }, 0)
        .to('[data-selo]', { fillOpacity: 1, duration: 0.9 }, 1.3);

      document.fonts.ready.then(() => {
        titulo = SplitText.create('[data-titulo]', { type: 'lines,words', mask: 'lines', linesClass: 'linha' });
        gsap.from(titulo.words, {
          yPercent: 110, duration: 0.9, stagger: 0.05, ease: 'power4.out',
          onComplete: () => { if (titulo) { titulo.revert(); titulo = null; } }
        });
      });
      /* O texto de apoio e o botão não esperam as fontes: aparecem logo (orçamento de 2,5 s). */
      gsap.to('.abertura [data-entra]', { opacity: 1, y: 0, startAt: { y: 12 }, duration: 0.6, stagger: 0.06, delay: 0.1 });

      /* Luz de abajur segue o cursor de leve (só no computador). */
      if (comMouse.matches) {
        const luz = $('[data-luz]');
        const alvo = { x: 70, y: 10 };
        const qx = gsap.quickTo(alvo, 'x', { duration: 1.6, ease: 'power3.out', onUpdate: () => luz.style.setProperty('--lx', alvo.x) });
        const qy = gsap.quickTo(alvo, 'y', { duration: 1.6, ease: 'power3.out', onUpdate: () => luz.style.setProperty('--ly', alvo.y) });
        window.addEventListener('pointermove', e => { qx(e.clientX / innerWidth * 100); qy(e.clientY / innerHeight * 100); });
      }

      /* Entradas das seções. */
      $$('.atuo [data-entra], .horas__intro [data-entra], .quem [data-entra], .perguntas [data-entra], .contato [data-entra]').forEach(el => {
        gsap.to(el, { opacity: 1, y: 0, startAt: { y: 18 }, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
      ScrollTrigger.batch('.frente', {
        start: 'top 88%', once: true,
        onEnter: lote => {
          gsap.fromTo(lote, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12, ease: 'power3.out' });
          gsap.fromTo(lote.map(f => $('.frente__filete', f)), { scaleX: 0 }, { scaleX: 1, duration: 1.2, stagger: 0.12, ease: 'power2.inOut', delay: 0.2 });
          gsap.from(lote.map(f => $('.frente__num', f)), { yPercent: 40, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', delay: 0.1 });
        }
      });

      /* Cena-assinatura: o ponteiro percorre as 24 horas; na custódia, a balança se equilibra. */
      const celular = innerWidth < 900;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: cena, start: 'top top', end: () => `+=${(celular ? 1.7 : 2.4) * innerHeight}`,
          pin: true, scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: s => marcaPassos(s.progress), onLeaveBack: () => marcaPassos(0)
        }
      });
      tl.fromTo('[data-progresso]', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1 }, 0)
        .fromTo('[data-brilho-aro]', { drawSVG: '0%', opacity: 0.15 }, { drawSVG: '100%', opacity: 0.55, duration: 1 }, 0)
        .fromTo('[data-ponteiro]', { rotation: 0 }, { rotation: 360, svgOrigin: '200 200', duration: 1 }, 0)
        /* A balança, apagada no começo, acende em ouro conforme as horas passam. */
        .fromTo('[data-balanca]', { opacity: 0.18 }, { opacity: 1, duration: 1, ease: 'power1.in' }, 0)
        .fromTo('[data-balanca-luz]', { opacity: 0 }, { opacity: 0.55, duration: 0.5, ease: 'power2.in' }, 0.5);

      /* Versão 2, só no celular: os passos viram um dossiê. A cada passo, a folha atual recua para trás
         e a próxima desliza de baixo por cima dela; folhas de dois passos atrás somem. Tudo fica na mesma
         linha do tempo do ponteiro, então a troca acompanha o relógio e o contador. */
      if (document.documentElement.hasAttribute('data-v2')) {
        dossie = gsap.matchMedia();
        dossie.add('(max-width: 899px)', () => {
          cena.classList.add('dossie');
          gsap.set(passos, { transformOrigin: '50% 0%', zIndex: i => i + 1, force3D: true });
          gsap.set(passos, { '--po': i => (i === 0 ? 1 : 0), '--pulso': 0, y: i => (i === 0 ? 0 : 28), scale: 1 });
          const janela = 0.09;
          [1, 2, 3].forEach(k => {
            const t0 = limites[k] - janela / 2;
            tl.fromTo(passos[k - 1], { '--po': 1, scale: 1, y: 0 },
                { '--po': 0.35, scale: 0.95, y: -12, duration: janela, ease: 'power2.inOut' }, t0)
              .fromTo(passos[k], { y: 28 }, { y: 0, duration: janela, ease: 'power3.out' }, t0)
              /* a folha nova fica opaca na primeira metade, para o texto da anterior não transparecer */
              .fromTo(passos[k], { '--po': 0 }, { '--po': 1, duration: janela * 0.5, ease: 'power2.out' }, t0)
              .fromTo(passos[k], { '--pulso': 0 }, { '--pulso': 1, duration: janela * 0.45, ease: 'power1.out' }, t0 + janela * 0.35)
              .to(passos[k], { '--pulso': 0, duration: janela * 0.6, ease: 'power1.in' }, t0 + janela * 0.8);
            if (k >= 2) tl.fromTo(passos[k - 2], { '--po': 0.35 }, { '--po': 0, duration: janela, ease: 'power1.out' }, t0);
          });
          /* Enquanto a cena está presa, o botão de voltar ao topo sai do canto para não cobrir a folha. */
          const presa = ScrollTrigger.create({ trigger: cena, start: 'top top', end: () => `+=${1.7 * innerHeight}`,
            onToggle: s => raiz.classList.toggle('cena-presa', s.isActive) });
          return () => { cena.classList.remove('dossie'); raiz.classList.remove('cena-presa'); presa.kill(); };
        });
      }

      /* Card do habeas corpus: entra em profundidade depois do relógio. */
      gsap.fromTo('[data-habeas]', { opacity: 0, y: 60, rotationX: 22, scale: 0.94 },
        { opacity: 1, y: 0, rotationX: 0, scale: 1, duration: 1.2, ease: 'power3.out', transformPerspective: 1100,
          scrollTrigger: { trigger: '[data-habeas]', start: 'top 85%', once: true } });

      /* Quem atende: o nome gigante desliza devagar ao fundo e o retrato sobe um pouco (parallax). */
      gsap.set('[data-nome-fundo]', { xPercent: -50, yPercent: -50 });
      gsap.fromTo('[data-nome-fundo]', { x: () => innerWidth * 0.06 }, { x: () => -innerWidth * 0.06, ease: 'none',
        scrollTrigger: { trigger: '.quem', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
      gsap.fromTo('[data-retrato]', { y: 50 }, { y: -10, ease: 'none',
        scrollTrigger: { trigger: '.quem', start: 'top bottom', end: 'bottom top', scrub: true } });

      /* Perguntas e canais de contato entram em sequência, com o filete à frente. */
      ScrollTrigger.batch('.pergunta, .canal', {
        start: 'top 90%', once: true,
        onEnter: lote => gsap.fromTo(lote, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out' })
      });
      /* A Justiça desenhada sobe devagar ao fundo do contato. */
      gsap.fromTo('[data-justica]', { y: 80 }, { y: 0, ease: 'none',
        scrollTrigger: { trigger: '.contato', start: 'top bottom', end: 'bottom bottom', scrub: true } });

      /* Fecho: o aro se fecha, o monograma se desenha em ouro e o nome entra letra a letra. */
      gsap.timeline({ scrollTrigger: { trigger: '.fecho', start: 'top 62%', once: true } })
        .fromTo('[data-fecho-circulo]', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.4, ease: 'power2.inOut' }, 0)
        .from('[data-fecho-marcas] line', { opacity: 0, duration: 0.3, stagger: 0.035 }, 0.1)
        .fromTo('[data-fecho-traco]', { drawSVG: '0%', fillOpacity: 0 }, { drawSVG: '100%', duration: 2.2, ease: 'power2.inOut' }, 0.2)
        .to('[data-fecho-traco]', { fillOpacity: 1, duration: 0.9, ease: 'power2.out' }, 1.8)
        .fromTo('[data-fecho-luz]', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'power3.out' }, 1.9)
        .set('.fecho__nome', { opacity: 1 }, 2)
        .fromTo('.fecho__nome .letra', { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, stagger: 0.03, ease: 'power3.out' }, 2)
        .fromTo('.fecho__area, .fecho__oab', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'power3.out' }, 2.5)
        .fromTo('.fecho__acao, .fecho__nota', { y: 18, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out' }, 2.75);

      /* Inclinação 3D dos blocos e do card do habeas, só com mouse. */
      if (comMouse.matches) {
        document.querySelectorAll('.frente, [data-habeas]').forEach(el => {
          const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' });
          const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });
          gsap.set(el, { transformPerspective: 900 });
          el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            ry(((e.clientX - r.left) / r.width - 0.5) * 7);
            rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
          });
          el.addEventListener('pointerleave', () => { rx(0); ry(0); });
        });
      } else if (document.documentElement.hasAttribute('data-v2')) {
        /* Versão 2, celular e tablet: o 3D responde ao dedo e, nos blocos numerados, também à rolagem.
           O dedo inclina o card na direção do toque (sem travar a rolagem); a rolagem dá uma leve
           inclinação de perspectiva enquanto o bloco atravessa a tela. */
        document.querySelectorAll('.frente, [data-habeas]').forEach(el => {
          const st = { sx: 0, tx: 0, ty: 0 };
          const aplica = () => gsap.set(el, { rotationX: st.sx + st.tx, rotationY: st.ty });
          const tx = gsap.quickTo(st, 'tx', { duration: 0.5, ease: 'power3.out', onUpdate: aplica });
          const ty = gsap.quickTo(st, 'ty', { duration: 0.5, ease: 'power3.out', onUpdate: aplica });
          gsap.set(el, { transformPerspective: 800 });
          const toque = e => {
            const t = e.touches[0]; if (!t) return;
            const r = el.getBoundingClientRect();
            ty(gsap.utils.clamp(-1, 1, (t.clientX - r.left) / r.width - 0.5) * 12);
            tx(-gsap.utils.clamp(-1, 1, (t.clientY - r.top) / r.height - 0.5) * 12);
          };
          el.addEventListener('touchstart', toque, { passive: true });
          el.addEventListener('touchmove', toque, { passive: true });
          el.addEventListener('touchend', () => { tx(0); ty(0); }, { passive: true });
          el.addEventListener('touchcancel', () => { tx(0); ty(0); }, { passive: true });
          if (el.classList.contains('frente')) {
            ScrollTrigger.create({
              trigger: el, start: 'top bottom', end: 'bottom top', scrub: true,
              onUpdate: s => { st.sx = (0.5 - s.progress) * 14; aplica(); }
            });
          }
        });
      }
      marcaPassos(0);
    });
  }

  function desligar() {
    if (dossie) { dossie.revert(); dossie = null; }
    if (ctx) { ctx.revert(); ctx = null; }
    if (titulo) { titulo.revert(); titulo = null; }
    if (lenis) { gsap.ticker.remove(raf); lenis.destroy(); lenis = null; }
    estatico();
    ScrollTrigger.refresh();
  }

  /* Chave da prévia e preferência do sistema. */
  const chave = $('[data-chave]');
  const aplicaChave = ligado => {
    chave.setAttribute('aria-pressed', String(ligado));
    chave.textContent = `Movimento: ${ligado ? 'ligado' : 'desligado'}`;
    ligado ? ligar() : desligar();
  };
  chave.addEventListener('click', () => {
    const ligado = chave.getAttribute('aria-pressed') !== 'true';
    if (!ligado) desligar(); else { desligar(); ligar(); }
    chave.setAttribute('aria-pressed', String(ligado));
    chave.textContent = `Movimento: ${ligado ? 'ligado' : 'desligado'}`;
  });
  reduz.addEventListener('change', e => aplicaChave(!e.matches));
  reduz.matches ? aplicaChave(false) : aplicaChave(true);
}
