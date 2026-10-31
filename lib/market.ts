export type Product = {
  id: string;
  name: string;
  category: "fruits" | "vegetables";
  price: number;
  photo: string;
  description: string;
  tip: string;
};
export const products: Product[] = [
  {
    id: "apple",
    name: "Maçã vermelha",
    category: "fruits",
    price: 1290,
    photo: "apple",
    description: "Crocância para o intervalo do dia.",
    tip: "Guarde na gaveta da geladeira, separada de folhas delicadas.",
  },
  {
    id: "banana",
    name: "Banana",
    category: "fruits",
    price: 690,
    photo: "banana",
    description: "Do café da manhã à massa do bolo.",
    tip: "Mantenha em lugar arejado. Mais madura, fica ótima em receitas.",
  },
  {
    id: "citrus",
    name: "Mix de cítricos",
    category: "fruits",
    price: 890,
    photo: "citrus",
    description: "Laranja, limão e um pouco de acidez.",
    tip: "Use as raspas de frutas bem lavadas para perfumar preparos.",
  },
  {
    id: "tomato",
    name: "Tomate",
    category: "vegetables",
    price: 990,
    photo: "tomato",
    description: "Um começo simples para saladas e molhos.",
    tip: "Para molho, escolha os mais maduros e aproveite também o suco.",
  },
  {
    id: "carrot",
    name: "Cenoura",
    category: "vegetables",
    price: 590,
    photo: "carrot",
    description: "Cor e textura, crua ou assada.",
    tip: "Folhas e raízes se conservam melhor quando guardadas separadas.",
  },
  {
    id: "broccoli",
    name: "Brócolis",
    category: "vegetables",
    price: 1490,
    photo: "broccoli",
    description: "Floretes, talos e muitas possibilidades.",
    tip: "O talo também entra na panela: retire a parte mais fibrosa e fatie.",
  },
];
export type Cart = Record<string, number>;
export type Mode = "pickup" | "delivery";
export type Order = {
  id: string;
  at: number;
  cart: Cart;
  mode: Mode;
  slot: string;
  coupon: boolean;
};
export type Store = {
  version: 1;
  cart: Cart;
  mode: Mode;
  slot: string;
  coupon: boolean;
  orders: Order[];
};
export const slots = ["Manhã · 09h às 12h", "Tarde · 14h às 17h"];
export const findProduct = (id: string) => products.find((p) => p.id === id);
export const money = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    cents / 100,
  );
export const weight = (grams: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(
    grams / 1000,
  ) + " kg";
export function validWeight(n: unknown): n is number {
  return (
    typeof n === "number" &&
    Number.isInteger(n) &&
    n >= 250 &&
    n <= 3000 &&
    n % 250 === 0
  );
}
export function linePrice(id: string, grams: number) {
  const p = findProduct(id);
  if (!p || !validWeight(grams)) throw new Error("Item ou peso inválido");
  return Math.round((p.price * grams) / 1000);
}
export function setWeight(cart: Cart, id: string, grams: number): Cart {
  if (!findProduct(id)) return cart;
  if (grams === 0) {
    const next = { ...cart };
    delete next[id];
    return next;
  }
  return validWeight(grams) ? { ...cart, [id]: grams } : cart;
}
export function addWeight(cart: Cart, id: string, grams: number): Cart {
  const next = (cart[id] || 0) + grams;
  return validWeight(grams) ? setWeight(cart, id, next) : cart;
}
export function totals(cart: Cart, mode: Mode, coupon: boolean) {
  const subtotal = Object.entries(cart).reduce(
    (n, [id, g]) => n + linePrice(id, g),
    0,
  );
  const discount = coupon ? Math.round(subtotal * 0.1) : 0;
  const delivery =
    mode === "delivery" && subtotal > 0 && subtotal < 6000 ? 700 : 0;
  return {
    subtotal,
    discount,
    delivery,
    total: subtotal - discount + delivery,
    grams: Object.values(cart).reduce((n, g) => n + g, 0),
  };
}
export function fresh(): Store {
  return {
    version: 1,
    cart: {},
    mode: "pickup",
    slot: slots[0],
    coupon: false,
    orders: [],
  };
}
function validCart(v: unknown): v is Cart {
  return (
    !!v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.entries(v).every(([id, g]) => !!findProduct(id) && validWeight(g))
  );
}
function validMode(v: unknown): v is Mode {
  return v === "pickup" || v === "delivery";
}
export function parseStore(raw: string): Store | null {
  try {
    const d = JSON.parse(raw);
    if (
      d.version !== 1 ||
      !validCart(d.cart) ||
      !validMode(d.mode) ||
      !slots.includes(d.slot) ||
      typeof d.coupon !== "boolean" ||
      !Array.isArray(d.orders) ||
      d.orders.length > 10
    )
      return null;
    const ids = new Set();
    for (const o of d.orders) {
      if (
        !o ||
        typeof o.id !== "string" ||
        !/^BANCA-[A-Z0-9-]{1,40}$/.test(o.id) ||
        o.id.length > 60 ||
        ids.has(o.id) ||
        !Number.isSafeInteger(o.at) ||
        o.at < 0 ||
        !validCart(o.cart) ||
        !Object.keys(o.cart).length ||
        !validMode(o.mode) ||
        !slots.includes(o.slot) ||
        typeof o.coupon !== "boolean"
      )
        return null;
      ids.add(o.id);
    }
    return {
      version: 1,
      cart: d.cart,
      mode: d.mode,
      slot: d.slot,
      coupon: d.coupon,
      orders: d.orders,
    };
  } catch {
    return null;
  }
}
export function checkout(
  d: Store,
  consent: boolean,
  id: string,
  at: number,
): Store {
  if (!consent || !Object.keys(d.cart).length) return d;
  const order: Order = {
    id,
    at,
    cart: { ...d.cart },
    mode: d.mode,
    slot: d.slot,
    coupon: d.coupon,
  };
  return {
    ...d,
    cart: {},
    coupon: false,
    orders: [...d.orders, order].slice(-10),
  };
}
export function selectProducts(query: string, category: string, sort: string) {
  const q = query
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  let list = products.filter(
    (p) =>
      (category === "all" || p.category === category) &&
      (p.name + " " + p.description)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .includes(q),
  );
  if (sort === "price") list = list.sort((a, b) => a.price - b.price);
  if (sort === "name")
    list = list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  return list;
}
export function receipt(o: Order) {
  const t = totals(o.cart, o.mode, o.coupon);
  return `BANCA — COMPROVANTE DE SIMULAÇÃO\n${o.id}\n${new Date(o.at).toLocaleString("pt-BR")}\n\n${Object.entries(
    o.cart,
  )
    .map(
      ([id, g]) =>
        `${findProduct(id)!.name} · ${weight(g)} · ${money(linePrice(id, g))}`,
    )
    .join(
      "\n",
    )}\n\nSubtotal: ${money(t.subtotal)}\nDesconto: ${money(t.discount)}\nEntrega: ${money(t.delivery)}\nTotal simulado: ${money(t.total)}\n${o.mode === "pickup" ? "Retirada" : "Entrega"} · ${o.slot}\n\nNenhuma compra, cobrança ou reserva real foi feita. Preços e disponibilidade fictícios.\nhttps://gustapaz.github.io/banca/`;
}
