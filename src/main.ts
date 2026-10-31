import $ from "jquery";
import "bootstrap/dist/css/bootstrap.min.css";
import "./style.css";
import {
  products,
  findProduct,
  money,
  weight,
  validWeight,
  linePrice,
  setWeight,
  addWeight,
  totals,
  fresh,
  parseStore,
  checkout,
  selectProducts,
  receipt,
  slots,
  type Order,
  type Mode,
} from "../lib/market";

let data = fresh(),
  category = "all",
  query = "",
  sort = "featured";
const selected: Record<string, number> = Object.fromEntries(
  products.map((p) => [p.id, 500]),
);
let lastOrder: Order | null = null;
const storageKey = "banca:market:1";
function notice(text: string) {
  $("#notice span").text(text);
  $("#notice").prop("hidden", false);
}
try {
  const raw = localStorage.getItem(storageKey);
  if (raw) {
    const parsed = parseStore(raw);
    if (parsed) data = parsed;
    else notice("A sacola salva não pôde ser lida. Começamos uma nova.");
  }
} catch {
  notice(
    "Armazenamento indisponível. Suas escolhas ficam apenas nesta visita.",
  );
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    notice(
      "Não foi possível salvar neste navegador. Baixe o comprovante de suas simulações.",
    );
  }
}
function openDialog(id: string) {
  (document.getElementById(id) as HTMLDialogElement).showModal();
}
function closeDialog(id: string) {
  (document.getElementById(id) as HTMLDialogElement).close();
}
function weights(value: number) {
  return Array.from({ length: 12 }, (_, i) => (i + 1) * 250)
    .map(
      (g) =>
        `<option value="${g}" ${g === value ? "selected" : ""}>${weight(g)}</option>`,
    )
    .join("");
}
function renderProducts() {
  const list = selectProducts(query, category, sort);
  $("#product-list").html(
    list
      .map(
        (p) =>
          `<article class="product-row" data-id="${p.id}"><div class="produce"><button class="photo-button" data-detail="${p.id}" aria-label="Ver detalhes de ${p.name}"><img src="${import.meta.env.BASE_URL}photos/${p.photo}.webp" width="220" height="180" alt="Fotografia de ${p.name.toLowerCase()}." loading="lazy"/></button><div><span class="produce-category">${p.category === "fruits" ? "FRUTA" : "HORTALIÇA"}</span><h3><button class="product-name" data-detail="${p.id}">${p.name} <span aria-hidden="true">↗</span></button></h3><p>${p.description}</p></div></div><div class="unit-price"><b>${money(p.price)}</b><small>/ kg</small></div><label class="weight-picker"><span class="visually-hidden">Peso de ${p.name}</span><select class="form-select product-weight" data-id="${p.id}">${weights(selected[p.id])}</select></label><button class="add-button" data-add="${p.id}" aria-label="Adicionar ${p.name} à sacola"><b>${money(linePrice(p.id, selected[p.id]))}</b><span>ADICIONAR <i aria-hidden="true">+</i></span></button></article>`,
      )
      .join(""),
  );
  $("#empty-market").prop("hidden", !!list.length);
  $("#result-count").text(`${list.length} alimentos encontrados.`);
  $("[data-category]").each((_, el) => {
    $(el).attr("aria-pressed", String($(el).data("category") === category));
  });
}
function renderBar() {
  const t = totals(data.cart, data.mode, data.coupon),
    count = Object.keys(data.cart).length;
  $("#cart-count").text(`${count} ${count === 1 ? "alimento" : "alimentos"}`);
  $("#cart-weight").text(
    count
      ? `${weight(t.grams)} escolhidos · total simulado`
      : "Vazia por enquanto.",
  );
  $("#cart-total").text(money(t.total));
  $("#order-count").text(data.orders.length);
}
function summary(cart = data.cart, mode = data.mode, coupon = data.coupon) {
  const t = totals(cart, mode, coupon);
  return `<dl class="bill"><div><dt>Alimentos</dt><dd>${money(t.subtotal)}</dd></div><div><dt>Desconto FEIRA10</dt><dd>− ${money(t.discount)}</dd></div><div><dt>${mode === "pickup" ? "Retirada" : "Entrega simulada"}</dt><dd>${money(t.delivery)}</dd></div><div class="bill-total"><dt>Total simulado</dt><dd>${money(t.total)}</dd></div></dl>`;
}
function renderCart() {
  const entries = Object.entries(data.cart);
  if (!entries.length) {
    $("#cart-content").html(
      '<div class="empty-basket"><span aria-hidden="true">▱</span><h3>Tem espaço para coisa boa.</h3><p>Sua sacola está vazia. Escolha um alimento e o peso que faz sentido para você.</p><button class="solid-button" data-close>Voltar para a banca</button></div>',
    );
    return;
  }
  $("#cart-content").html(
    `<ul class="basket-lines">${entries
      .map(([id, g]) => {
        const p = findProduct(id)!;
        return `<li><img src="${import.meta.env.BASE_URL}photos/${p.photo}.webp" width="80" height="80" alt=""/><div><h3>${p.name}</h3><span>${money(p.price)} / kg</span><div class="basket-controls"><button data-adjust="${id}" data-delta="-250" aria-label="Diminuir 250 gramas de ${p.name}" ${g === 250 ? "disabled" : ""}>−</button><b>${weight(g)}</b><button data-adjust="${id}" data-delta="250" aria-label="Aumentar 250 gramas de ${p.name}" ${g === 3000 ? "disabled" : ""}>+</button><button class="remove" data-remove="${id}" aria-label="Remover ${p.name}">Remover</button></div></div><strong>${money(linePrice(id, g))}</strong></li>`;
      })
      .join(
        "",
      )}</ul><form id="checkout-form"><fieldset><legend>Como seria?</legend><div class="mode-options"><label><input type="radio" name="mode" value="pickup" ${data.mode === "pickup" ? "checked" : ""}/> Retirar na banca <small>Sem taxa</small></label><label><input type="radio" name="mode" value="delivery" ${data.mode === "delivery" ? "checked" : ""}/> Receber em casa <small>R$ 7 · grátis a partir de R$ 60 em alimentos</small></label></div><p class="fine">Cenários fictícios. Não há endereço, reserva de horário ou entrega real.</p><label class="slot-label">Faixa de horário simulada<select id="slot" class="form-select">${slots.map((s) => `<option ${s === data.slot ? "selected" : ""}>${s}</option>`).join("")}</select></label></fieldset><div class="coupon-area"><label for="coupon">Um agrado na conta</label><div class="input-group"><input class="form-control" id="coupon" maxlength="20" aria-describedby="coupon-status" placeholder="Use FEIRA10" value="${data.coupon ? "FEIRA10" : ""}"/><button class="btn coupon-button" type="button" id="coupon-apply">${data.coupon ? "Remover cupom" : "Aplicar"}</button></div><p class="fine" id="coupon-status" role="status">FEIRA10 dá 10% nos alimentos. Sem compra mínima.</p></div>${summary()}<label class="consent"><input class="form-check-input" type="checkbox" id="consent" required/> Entendo que esta compra é uma simulação, sem pedido ou cobrança real.</label><button class="solid-button checkout-button" type="submit">Simular esta compra ↗</button><p class="fine text-center">NÃO PEDIMOS ENDEREÇO, CARTÃO OU DADOS PESSOAIS.</p></form>`,
  );
}
function commitCart() {
  save();
  renderBar();
  renderCart();
}
function photoCredits() {
  return `<h2 id="info-title">É foto.<br/>É de verdade.</h2><p>Fotografias reais de alimentos, licenciadas pelo Pexels e convertidas em WebP. As imagens não representam lotes à venda e não indicam parceria com os fotógrafos.</p><ul class="credits">${[
    ["Maçãs", "Matheus Cenali", "red-apples-2487443"],
    ["Bananas", "Thiago Calamita", "yellow-bananas-6200355"],
    ["Cítricos", "monicore", "oranges-and-citrus-in-a-fruit-tray-2880415"],
    ["Tomates", "Steve A Johnson", "close-up-photography-of-tomatoes-851302"],
    ["Cenouras", "Markus Spiske", "bunch-of-carrots-on-gray-concrete-6502330"],
    [
      "Brócolis",
      "Matheus Bertelli",
      "fresh-green-broccoli-close-up-in-natural-light-30893315",
    ],
  ]
    .map(
      ([name, author, slug]) =>
        `<li><a href="https://www.pexels.com/photo/${slug}/" target="_blank" rel="noreferrer">${name} · ${author} ↗</a></li>`,
    )
    .join(
      "",
    )}</ul><a href="https://www.pexels.com/legal-pages/license/" target="_blank" rel="noreferrer">Licença Pexels ↗</a><p class="fine mt-3">Código original MIT. Fontes Bowlby One SC e DM Sans sob OFL. Fontes e fotos hospedadas junto ao site.</p>`;
}
function showInfo(html: string) {
  $("#info-content").html(html);
  openDialog("info-dialog");
}
function showReceipt(o: Order) {
  lastOrder = o;
  $("#receipt-content").html(
    `<p class="receipt-id">${o.id}</p><p>${new Date(o.at).toLocaleString("pt-BR")}</p><ul class="receipt-items">${Object.entries(
      o.cart,
    )
      .map(
        ([id, g]) =>
          `<li><span>${findProduct(id)!.name} · ${weight(g)}</span><b>${money(linePrice(id, g))}</b></li>`,
      )
      .join(
        "",
      )}</ul>${summary(o.cart, o.mode, o.coupon)}<p>${o.mode === "pickup" ? "Retirada" : "Entrega"} · ${o.slot}</p><p class="simulated-stamp">NENHUM PEDIDO REAL FOI FEITO.</p><button id="download-receipt" class="solid-button">Baixar comprovante .txt ↓</button><p class="fine">Guardado somente neste navegador, junto às últimas 10 simulações.</p>`,
  );
  openDialog("receipt-dialog");
}
$(document).on("click", "[data-close]", function () {
  (this.closest("dialog") as HTMLDialogElement)?.close();
});
$("#notice button").on("click", () => $("#notice").prop("hidden", true));
$("[data-category]").on("click", function () {
  category = String($(this).data("category"));
  renderProducts();
});
$("#search").on("input", function () {
  query = String($(this).val());
  renderProducts();
});
$("#sort").on("change", function () {
  sort = String($(this).val());
  renderProducts();
});
$("#reset-filter").on("click", () => {
  query = "";
  category = "all";
  $("#search").val("");
  renderProducts();
  $("#search").trigger("focus");
});
$("#product-list").on("change", ".product-weight", function () {
  const id = String($(this).data("id")),
    g = Number($(this).val());
  if (validWeight(g)) {
    selected[id] = g;
    $(this)
      .closest(".product-row")
      .find(".add-button b")
      .text(money(linePrice(id, g)));
  }
});
$("#product-list").on("click", "[data-add]", function () {
  const id = String($(this).data("add")),
    next = addWeight(data.cart, id, selected[id]);
  if (next === data.cart) {
    notice("O limite por alimento é 3 kg. Ajuste o peso na sacola.");
    return;
  }
  data = { ...data, cart: next };
  save();
  renderBar();
  notice(
    `${weight(selected[id])} de ${findProduct(id)!.name.toLowerCase()} na sacola.`,
  );
  $(this).addClass("added");
  setTimeout(() => $(this).removeClass("added"), 450);
});
$("#product-list").on("click", "[data-detail]", function () {
  const p = findProduct(String($(this).data("detail")))!;
  showInfo(
    `<img class="detail-photo" src="${import.meta.env.BASE_URL}photos/${p.photo}.webp" width="1000" height="800" alt="Fotografia de ${p.name.toLowerCase()}."/><span class="eyebrow">DA BANCA PARA A COZINHA</span><h2 id="info-title">${p.name}</h2><p>${p.description}</p><h3>Uma ideia para aproveitar</h3><p>${p.tip}</p><p class="fine">${money(p.price)} / kg · preço fictício. A fotografia é uma referência visual.</p><button class="solid-button" data-close>Voltar e escolher o peso</button>`,
  );
});
$("#cart-open").on("click", () => {
  renderCart();
  openDialog("cart-dialog");
});
$("#cart-content").on("click", "[data-adjust]", function () {
  const id = String($(this).data("adjust")),
    delta = Number($(this).data("delta"));
  data = { ...data, cart: setWeight(data.cart, id, data.cart[id] + delta) };
  commitCart();
  const target = $(`[data-adjust="${id}"][data-delta="${delta}"]`);
  if (target.is(":enabled")) target.trigger("focus");
  else $(`[data-adjust="${id}"][data-delta="${-delta}"]`).trigger("focus");
});
$("#cart-content").on("click", "[data-remove]", function () {
  const id = String($(this).data("remove"));
  data = { ...data, cart: setWeight(data.cart, id, 0) };
  commitCart();
  $("#cart-title").attr("tabindex", "-1").trigger("focus");
});
$("#cart-content").on("change", 'input[name="mode"]', function () {
  data = { ...data, mode: String($(this).val()) as Mode };
  commitCart();
  $(`input[name="mode"][value="${data.mode}"]`).trigger("focus");
});
$("#cart-content").on("change", "#slot", function () {
  data = { ...data, slot: String($(this).val()) };
  save();
});
$("#cart-content").on("click", "#coupon-apply", () => {
  if (data.coupon) {
    data = { ...data, coupon: false };
    commitCart();
    $("#coupon").trigger("focus");
    return;
  }
  const code = String($("#coupon").val()).trim().toUpperCase();
  if (code !== "FEIRA10") {
    $("#coupon-status").text(
      "Esse cupom não está na banca. Experimente FEIRA10.",
    );
    $("#coupon").attr("aria-invalid", "true").trigger("focus");
    return;
  }
  data = { ...data, coupon: true };
  commitCart();
  $("#coupon-status").text("FEIRA10 aplicado: 10% de desconto nos alimentos.");
  $("#coupon-apply").trigger("focus");
});
$("#cart-content").on("submit", "#checkout-form", (e) => {
  e.preventDefault();
  const next = checkout(
    data,
    $("#consent").is(":checked"),
    "BANCA-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    Date.now(),
  );
  if (next === data) return;
  data = next;
  save();
  renderBar();
  closeDialog("cart-dialog");
  showReceipt(data.orders.at(-1)!);
});
$("#receipt-content").on("click", "#download-receipt", () => {
  if (!lastOrder) return;
  const u = URL.createObjectURL(
    new Blob([receipt(lastOrder)], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = u;
  a.download = `${lastOrder.id.toLowerCase()}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
});
$("#history-open").on("click", () =>
  showInfo(
    `<h2 id="info-title">As sacolas<br/>que passaram.</h2><p>Suas últimas 10 simulações, apenas neste navegador.</p>${
      data.orders.length
        ? `<ol class="order-list">${[...data.orders]
            .reverse()
            .map(
              (o) =>
                `<li><div><b>${o.id}</b><span>${new Date(o.at).toLocaleDateString("pt-BR")} · ${weight(totals(o.cart, o.mode, o.coupon).grams)}</span></div><strong>${money(totals(o.cart, o.mode, o.coupon).total)}</strong><button data-order="${o.id}" class="text-button">Ver comprovante ↗</button></li>`,
            )
            .join("")}</ol>`
        : '<div class="empty-basket"><h3>A primeira ainda está por vir.</h3><p>Monte sua sacola e simule uma compra. Nenhum pedido real é enviado.</p></div>'
    }`,
  ),
);
$("#info-content").on("click", "[data-order]", function () {
  const o = data.orders.find((o) => o.id === $(this).data("order"));
  if (o) {
    closeDialog("info-dialog");
    showReceipt(o);
  }
});
$("#credits-open").on("click", () => showInfo(photoCredits()));
$("#tips-open").on("click", () =>
  showInfo(
    `<h2 id="info-title">Da banca<br/>para a cozinha.</h2><div class="tips-list">${products.map((p) => `<article><h3>${p.name}</h3><p>${p.tip}</p></article>`).join("")}</div>`,
  ),
);
$("#about-open").on("click", () =>
  showInfo(
    `<h2 id="info-title">Parece feira.<br/>É experiência.</h2><ol class="how-list"><li><b>Escolha por peso.</b> De 250 g a 3 kg de cada alimento, em passos de 250 g.</li><li><b>Monte sua sacola.</b> Ajuste as quantidades e escolha retirada ou entrega fictícia.</li><li><b>Simule, sem compromisso.</b> Nenhum pagamento, pedido ou reserva acontece. Sem dados pessoais.</li></ol><p>Preços e disponibilidade são mockados. A entrega custa R$ 7 na simulação e fica gratuita com R$ 60 em alimentos, antes do desconto. FEIRA10 reduz 10% do subtotal dos alimentos.</p><p>Sacola e últimas 10 simulações ficam no armazenamento deste navegador. Não há conta ou sincronização. Limpar os dados do site apaga esse registro. O TXT é um comprovante legível, sem função de importação.</p><p>As fotografias são reais e licenciadas pelo Pexels. Banca é uma identidade autoral de portfólio, independente de estabelecimentos reais.</p>`,
  ),
);
renderProducts();
renderBar();
