// Efeitos visuais. Só rodam quando a pessoa não pediu para reduzir animações
// (a classe "fx" é colocada no <html> por um script no <head> de cada página).
if (document.documentElement.classList.contains("fx")) {
  const todos = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];
  const limitar = (n) => Math.min(1, Math.max(0, n));

  // Divide um texto em letras sem quebrar palavras no meio.
  const separarLetras = (el) => {
    const palavras = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    const letras = [];
    palavras.forEach((palavra, i) => {
      if (i) el.append(" ");
      const caixa = document.createElement("span");
      caixa.className = "palavra";
      for (const c of palavra) {
        const letra = document.createElement("span");
        letra.className = "letra";
        letra.textContent = c;
        caixa.append(letra);
        letras.push(letra);
      }
      el.append(caixa);
    });
    return letras;
  };

  /* ---------- Nome sendo digitado ---------- */
  const nome = document.querySelector(".hero .nome");
  if (nome) {
    const titulo = nome.closest("h1");
    titulo.setAttribute("aria-label", titulo.textContent.replace(/\s+/g, " ").trim());
    const letras = separarLetras(nome);
    const cursor = document.createElement("span");
    cursor.className = "cursor";
    letras[0].before(cursor);
    nome.classList.add("digitando");

    let i = 0;
    const digitar = () => {
      if (i === letras.length) {
        cursor.classList.add("piscando");
        return;
      }
      letras[i].classList.add("digitada");
      letras[i].after(cursor);
      i += 1;
      setTimeout(digitar, 80 + Math.random() * 90);
    };
    setTimeout(digitar, 700);
  }

  /* ---------- Título das páginas internas: letras sobem em sequência ---------- */
  const tituloCapa = document.querySelector(".capa h1");
  if (tituloCapa) {
    tituloCapa.setAttribute("aria-label", tituloCapa.textContent.trim());
    separarLetras(tituloCapa).forEach((l, i) => l.style.setProperty("--i", i));
    tituloCapa.classList.add("subindo");
  }

  /* ---------- Entradas: acontecem uma vez, quando o elemento aparece ---------- */
  const entradas = [
    [".titulo, .servicos h2, .pensamento h2", "titulo"],
    [".habilidades-lista li", "lado"],
    [".sobre-grade > img", "cortina"],
    [".pensamento li, .contexto-grade > div:not(.cores), .destaque-texto, .proximo", "subir"],
    [".cores ul", "abrir"],
    [".destaque--semana .arte, .peca", "carta"],
  ];
  const aoEntrar = new IntersectionObserver((lista) => {
    let ordem = 0;
    for (const { isIntersecting, target } of lista) {
      if (!isIntersecting) continue;
      target.style.setProperty("--atraso", `${Math.min(ordem, 5) * 90}ms`);
      ordem += 1;
      target.classList.add("entrou");
      aoEntrar.unobserve(target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  for (const [seletor, tipo] of entradas) {
    for (const el of todos(seletor)) {
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.classList.add("entra", `entra--${tipo}`);
      aoEntrar.observe(el);
    }
  }

  /* ---------- Texto "Sobre mim" acende conforme a leitura ---------- */
  const texto = document.querySelector(".sobre-grade p");
  let palavras = [];
  if (texto) {
    palavras = texto.textContent.trim().split(/\s+/).map((p) => {
      const span = document.createElement("span");
      span.className = "apagada";
      span.textContent = p;
      return span;
    });
    texto.replaceChildren(...palavras.flatMap((p, i) => (i ? [" ", p] : [p])));
  }

  /* ---------- Efeitos presos à rolagem ----------
     Cada bloco recebe --e (entrada, 0 a 1) e --c (posição na tela, -1 a 1).
     O CSS move os filhos, nunca o bloco medido. */
  const visiveis = new Set();
  const observador = new IntersectionObserver((lista) => {
    for (const { isIntersecting, target } of lista) visiveis[isIntersecting ? "add" : "delete"](target);
    pedir();
  }, { rootMargin: "25% 0px" });
  const blocos = todos(".servicos-lista, .servicos-lista li, .projetos-lista li, .habilidades-foto, .contato, .destaque--n1 .destaque-artes, .destaque--n2 .destaque-artes, .destaque--n3 .destaque-artes");
  blocos.forEach((b) => { b.style.setProperty("--e", 0); observador.observe(b); });

  const hero = document.querySelector(".hero");
  let agendado = false;
  function pedir() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(quadro);
  }
  function quadro() {
    agendado = false;
    const vh = innerHeight;
    // Primeiro mede tudo, depois escreve, para não forçar recálculos.
    const medidas = [...visiveis].map((b) => [b, b.getBoundingClientRect()]);
    const caixaTexto = texto && texto.getBoundingClientRect();
    const alturaHero = hero && hero.offsetHeight;

    for (const [b, { top, height }] of medidas) {
      b.style.setProperty("--e", limitar((vh - top) / (vh * 0.55)).toFixed(3));
      b.style.setProperty("--c", (2 * limitar((vh - top) / (vh + height)) - 1).toFixed(3));
    }
    if (hero) hero.style.setProperty("--h", limitar(scrollY / alturaHero).toFixed(3));
    if (texto) {
      const lidas = limitar((vh * 0.88 - caixaTexto.top) / (caixaTexto.height + vh * 0.05)) * palavras.length;
      palavras.forEach((p, i) => p.classList.toggle("apagada", i >= lidas));
    }
  }
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);
  pedir();

  /* ---------- Projetos: as artes saltam para fora do card ---------- */
  const abrirLeque = (card) => {
    const capa = card.querySelector(".projeto-capa");
    if (!capa.querySelector(".leque")) {
      const leque = document.createElement("span");
      leque.className = "leque";
      for (const src of card.dataset.artes.split(" ")) {
        const img = new Image();
        img.alt = "";
        img.src = src;
        leque.append(img);
      }
      capa.append(leque);
      leque.getBoundingClientRect(); // garante a animação na primeira abertura
    }
    card.classList.add("aberto");
  };
  const cards = todos(".projeto[data-artes]");
  if (matchMedia("(hover: hover)").matches) {
    for (const card of cards) {
      card.addEventListener("pointerenter", () => abrirLeque(card));
      card.addEventListener("pointerleave", () => card.classList.remove("aberto"));
      card.addEventListener("focus", () => abrirLeque(card));
      card.addEventListener("blur", () => card.classList.remove("aberto"));
    }
  } else {
    // No celular não existe "passar o mouse": abre o card que está no centro da tela.
    const noCentro = new IntersectionObserver((lista) => {
      for (const { isIntersecting, target } of lista) {
        if (isIntersecting) abrirLeque(target);
        else target.classList.remove("aberto");
      }
    }, { rootMargin: "-42% 0px -42% 0px" });
    cards.forEach((c) => noCentro.observe(c));
  }
}
