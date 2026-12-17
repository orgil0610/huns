const { tx } = require("../config/db");
const { bad, HttpError } = require("../utils/httpError");

const NEXT = { received: "preparing", preparing: "ready", ready: "completed" };

// An order takes the stock at once and is paid later, so one customer may not hold the whole market.
const MAX_WAITING = 10;

exports.checkout = (customerId, items, fulfilment, checkoutKey = null) =>
  tx(async (c) => {
    // One checkout at a time per customer: the checks below see every earlier order.
    await c.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [customerId]);
    if (checkoutKey) {
      const { rows: earlier } = await c.query(
        "SELECT id, order_no, status, total_mnt FROM orders WHERE customer_id = $1 AND checkout_key = $2 ORDER BY order_no",
        [customerId, checkoutKey],
      );
      if (earlier.length) return earlier;
    }
    const waiting = (
      await c.query("SELECT count(*)::int AS n FROM orders WHERE customer_id = $1 AND status = 'received'", [customerId])
    ).rows[0].n;
    if (waiting >= MAX_WAITING)
      throw new HttpError(409, `Малчин хүлээж аваагүй ${waiting} захиалга байна. Түүний дараа дахин захиална уу.`);

    const ids = [...new Set(items.map((i) => i.productId))].sort();
    const { rows } = await c.query(
      `SELECT id, herder_id, name, price_mnt, quantity_available, pickup_available, delivery_available
     FROM products WHERE id = ANY($1::uuid[]) AND is_active ORDER BY id FOR UPDATE`,
      [ids],
    );
    const byId = new Map(rows.map((r) => [r.id, r]));
    const wanted = new Map();
    for (const i of items)
      wanted.set(i.productId, (wanted.get(i.productId) || 0) + i.quantity);

    const perHerder = new Map();
    for (const [pid, qty] of wanted) {
      const p = byId.get(pid);
      if (!p)
        throw bad("Сагсан дахь нэг бүтээгдэхүүн худалдаанаас хасагдсан байна.");
      if (qty > p.quantity_available)
        throw new HttpError(
          409,
          `"${p.name}" ердөө ${p.quantity_available} үлдсэн байна.`,
        );
      if (
        !(fulfilment === "pickup" ? p.pickup_available : p.delivery_available)
      )
        throw bad(
          `"${p.name}"-д ${fulfilment === "pickup" ? "очиж авах" : "хүргэлт"} боломжгүй.`,
        );
      if (!perHerder.has(p.herder_id)) perHerder.set(p.herder_id, []);
      perHerder.get(p.herder_id).push({ p, qty });
    }

    const created = [];
    for (const [herderId, lines] of perHerder) {
      const total = lines.reduce((s, l) => s + l.p.price_mnt * l.qty, 0);
      const o = (
        await c.query(
          `INSERT INTO orders (customer_id, herder_id, fulfilment, total_mnt, checkout_key) VALUES ($1,$2,$3,$4,$5) RETURNING id, order_no, status, total_mnt`,
          [customerId, herderId, fulfilment, total, checkoutKey],
        )
      ).rows[0];
      for (const { p, qty } of lines) {
        await c.query(
          "INSERT INTO order_items (order_id, product_id, product_name, unit_price_mnt, quantity) VALUES ($1,$2,$3,$4,$5)",
          [o.id, p.id, p.name, p.price_mnt, qty],
        );
        await c.query(
          "UPDATE products SET quantity_available = quantity_available - $2 WHERE id = $1",
          [p.id, qty],
        );
      }
      created.push(o);
    }
    return created;
  });

// Herder moves an order one stage forward.
exports.advance = (orderId, herderId) =>
  tx(async (c) => {
    const o = (
      await c.query(
        "SELECT status FROM orders WHERE id = $1 AND herder_id = $2 FOR UPDATE",
        [orderId, herderId],
      )
    ).rows[0];
    if (!o) throw new HttpError(404, "Захиалга олдсонгүй.");
    if (!NEXT[o.status]) throw bad("Энэ захиалга аль хэдийн дууссан.");
    return (
      await c.query(
        "UPDATE orders SET status = $2 WHERE id = $1 RETURNING id, order_no, status",
        [orderId, NEXT[o.status]],
      )
    ).rows[0];
  });
