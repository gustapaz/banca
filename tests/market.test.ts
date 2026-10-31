import { describe, it, expect } from "vitest";
import {
  products,
  linePrice,
  validWeight,
  setWeight,
  addWeight,
  totals,
  fresh,
  parseStore,
  checkout,
  selectProducts,
  receipt,
  slots,
} from "../lib/market";
describe("pesos e valores inteiros", () => {
  it("calcula cada faixa de peso em centavos, arredondando por alimento", () => {
    for (const p of products)
      for (let g = 250; g <= 3000; g += 250)
        expect(linePrice(p.id, g)).toBe(Math.round((p.price * g) / 1000));
    expect(linePrice("apple", 250)).toBe(323);
  });
  it.each([0, 249, 251, 3250, 500.5, NaN, "500"])(
    "rejeita peso fora dos passos: %s",
    (g) => expect(validWeight(g)).toBe(false),
  );
  it("não ultrapassa limite ao adicionar e permite remover", () => {
    const c = { apple: 2750 };
    expect(addWeight(c, "apple", 500)).toBe(c);
    expect(addWeight(c, "apple", 250)).toEqual({ apple: 3000 });
    expect(setWeight(c, "apple", 0)).toEqual({});
    expect(setWeight(c, "unknown", 500)).toBe(c);
  });
  it("aplica desconto só aos alimentos e entrega separadamente", () => {
    expect(totals({ apple: 1000 }, "delivery", true)).toEqual({
      subtotal: 1290,
      discount: 129,
      delivery: 700,
      total: 1861,
      grams: 1000,
    });
  });
  it("calcula o limite de entrega grátis antes do desconto", () => {
    const c = { broccoli: 3000, apple: 1250 };
    expect(totals(c, "delivery", true).subtotal).toBe(6083);
    expect(totals(c, "delivery", true).delivery).toBe(0);
    expect(
      totals({ broccoli: 3000, apple: 1000 }, "delivery", false).delivery,
    ).toBe(700);
  });
  it("sacola vazia e retirada não têm taxa", () => {
    expect(totals({}, "delivery", true).total).toBe(0);
    expect(totals({ apple: 250 }, "pickup", false).delivery).toBe(0);
  });
});
describe("simulações e persistência", () => {
  it("exige sacola e consentimento; guarda um snapshot e esvazia a sacola", () => {
    const d = { ...fresh(), cart: { apple: 500 }, coupon: true };
    expect(checkout(d, false, "BANCA-TEST", 10)).toBe(d);
    expect(checkout(fresh(), true, "BANCA-TEST", 10).orders).toEqual([]);
    const n = checkout(d, true, "BANCA-TEST", 10);
    expect(n.cart).toEqual({});
    expect(n.coupon).toBe(false);
    expect(n.orders[0].cart).toEqual({ apple: 500 });
    expect(n.orders[0].cart).not.toBe(d.cart);
    expect(d.cart.apple).toBe(500);
  });
  it("mantém apenas as últimas dez simulações", () => {
    let d = fresh();
    for (let i = 0; i < 12; i++)
      d = checkout({ ...d, cart: { banana: 250 } }, true, `BANCA-${i}`, i);
    expect(d.orders.length).toBe(10);
    expect(d.orders[0].id).toBe("BANCA-2");
  });
  it("restaura escolhas e comprovantes válidos", () => {
    const d = checkout(
      { ...fresh(), cart: { carrot: 750 }, mode: "delivery" },
      true,
      "BANCA-ABC123",
      1000,
    );
    expect(parseStore(JSON.stringify(d))).toEqual(d);
  });
  it.each([
    { version: 2 },
    { cart: { apple: 251 } },
    { cart: { foo: 500 } },
    { mode: "taxi" },
    { slot: "ontem" },
    { orders: [{ id: "BANCA-<img>" }] },
    { coupon: "yes" },
  ])("descarta estado inválido %j", (patch) =>
    expect(parseStore(JSON.stringify({ ...fresh(), ...patch }))).toBeNull(),
  );
  it("rejeita ordens com IDs repetidos", () => {
    const d = checkout(
      { ...fresh(), cart: { apple: 250 } },
      true,
      "BANCA-A",
      1000,
    );
    d.orders.push(d.orders[0]);
    expect(parseStore(JSON.stringify(d))).toBeNull();
  });
  it("não interpreta JSON malformado", () =>
    expect(parseStore("{x")).toBeNull());
  it("exporta valores e aviso de simulação real do registro", () => {
    const o = {
      id: "BANCA-ABC",
      at: 1000,
      cart: { apple: 1000 },
      mode: "delivery" as const,
      slot: slots[1],
      coupon: true,
    };
    const txt = receipt(o);
    expect(txt).toContain("Maçã vermelha");
    expect(txt).toContain("18,61");
    expect(txt).toContain("Nenhuma compra, cobrança ou reserva real");
  });
});
describe("catálogo", () => {
  it("busca sem acentos, combina categoria e retorna vazio", () => {
    expect(
      selectProducts("MACA", "fruits", "featured").map((p) => p.id),
    ).toEqual(["apple"]);
    expect(selectProducts("maçã", "vegetables", "featured")).toEqual([]);
    expect(selectProducts("xyz", "all", "featured")).toEqual([]);
  });
  it("ordena sem alterar a ordem original do catálogo", () => {
    expect(selectProducts("", "all", "price")[0].id).toBe("carrot");
    expect(products[0].id).toBe("apple");
  });
});
