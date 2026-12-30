// Portfólio Maria Teresa: menu, seção ativa e visor de imagens.
document.documentElement.classList.add("js");

/* ---------- Menu ---------- */
const menu = document.querySelector(".menu");
const botaoMenu = document.querySelector(".menu-botao");

function alternarMenu(aberto) {
  menu.classList.toggle("aberto", aberto);
  botaoMenu.setAttribute("aria-expanded", String(aberto));
}
botaoMenu.addEventListener("click", () => alternarMenu(!menu.classList.contains("aberto")));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) alternarMenu(false); });
menu.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("aberto")) {
    alternarMenu(false);
    botaoMenu.focus();
  }
});

/* ---------- Seção ativa e menu compacto ---------- */
const linksMenu = [...menu.querySelectorAll("a")];
const secoes = linksMenu
  .filter((a) => a.getAttribute("href").startsWith("#"))
  .map((a) => ({ a, secao: document.querySelector(a.getAttribute("href")) }))
  .filter((s) => s.secao);
const linkPadrao = menu.querySelector(".ativo");

function aoRolar() {
  document.body.classList.toggle("rolou", window.scrollY > 80);
  const linha = window.innerHeight * 0.4;
  const noFim = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  let atual = linkPadrao;
  for (const { a, secao } of secoes) if (secao.getBoundingClientRect().top <= linha) atual = a;
  if (noFim && secoes.length) atual = secoes[secoes.length - 1].a;
  linksMenu.forEach((a) => a.classList.toggle("ativo", a === atual));
}
let agendado = false;
window.addEventListener("scroll", () => {
  if (agendado) return;
  agendado = true;
  requestAnimationFrame(() => { agendado = false; aoRolar(); });
}, { passive: true });
aoRolar();

/* ---------- Visor de imagens ---------- */
const itens = [...document.querySelectorAll("[data-grupo]")];

if (itens.length && "showModal" in HTMLDialogElement.prototype) {
  const visor = document.createElement("dialog");
  visor.className = "visor";
  visor.setAttribute("aria-label", "Visualização da arte");
  visor.innerHTML = `
    <div class="visor-topo">
      <p class="visor-legenda" aria-live="polite"></p>
      <button type="button" class="visor-fechar">Fechar</button>
    </div>
    <button type="button" class="visor-anterior" aria-label="Arte anterior">←</button>
    <img alt="">
    <button type="button" class="visor-proxima" aria-label="Próxima arte">→</button>`;
  document.body.append(visor);

  const imagem = visor.querySelector("img");
  const legenda = visor.querySelector(".visor-legenda");
  const anterior = visor.querySelector(".visor-anterior");
  const proxima = visor.querySelector(".visor-proxima");
  let grupo = [];
  let indice = 0;

  const mostrar = (i) => {
    indice = (i + grupo.length) % grupo.length;
    const { href, dataset } = grupo[indice];
    imagem.src = href;
    imagem.alt = dataset.legenda;
    legenda.textContent = dataset.legenda;
    if (grupo.length > 1) {
      const contador = document.createElement("span");
      contador.textContent = `${indice + 1} de ${grupo.length}`;
      legenda.append(contador);
    }
    anterior.hidden = proxima.hidden = grupo.length < 2;
  };

  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-grupo], [data-abre]");
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    grupo = itens.filter((a) => a.dataset.grupo === (link.dataset.grupo || link.dataset.abre));
    mostrar(Math.max(0, grupo.indexOf(link)));
    visor.showModal();
    document.documentElement.style.overflow = "hidden";
  });

  anterior.addEventListener("click", () => mostrar(indice - 1));
  proxima.addEventListener("click", () => mostrar(indice + 1));
  visor.querySelector(".visor-fechar").addEventListener("click", () => visor.close());
  visor.addEventListener("click", (e) => { if (e.target === visor) visor.close(); });
  visor.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    imagem.removeAttribute("src");
  });
  visor.addEventListener("keydown", (e) => {
    if (grupo.length < 2) return;
    if (e.key === "ArrowLeft") mostrar(indice - 1);
    if (e.key === "ArrowRight") mostrar(indice + 1);
  });

  let toqueX = null;
  visor.addEventListener("touchstart", (e) => { toqueX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  visor.addEventListener("touchend", (e) => {
    if (toqueX === null || grupo.length < 2) return;
    const distancia = e.changedTouches[0].clientX - toqueX;
    if (Math.abs(distancia) > 50) mostrar(indice + (distancia < 0 ? 1 : -1));
  });
}
