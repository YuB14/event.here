import { createServer } from "node:http";

// Midtrans tiruan untuk tes browser. `use-fake-midtrans.mjs` mengalihkan panggilan server ke sini.
const amounts = new Map();
const paid = new Set();

createServer(async (request, response) => {
  const send = (status, body) => {
    response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  };
  const { pathname } = new URL(request.url, "http://localhost");
  if (pathname === "/snap/v1/transactions") {
    let text = "";
    for await (const chunk of request) text += chunk;
    const { transaction_details: order } = JSON.parse(text);
    amounts.set(order.order_id, order.gross_amount);
    return send(201, { token: "tiruan", redirect_url: `https://app.sandbox.midtrans.com/snap/v4/redirection/${order.order_id}` });
  }
  const [, id] = /^\/v2\/([^/]+)\/status$/.exec(pathname) ?? [];
  if (id && paid.has(id)) {
    return send(200, { status_code: "200", order_id: id, transaction_status: "settlement", gross_amount: `${amounts.get(id)}.00`, payment_type: "qris" });
  }
  const [, paidId] = /^\/tes\/bayar\/([^/]+)$/.exec(pathname) ?? [];
  if (paidId) {
    paid.add(paidId);
    return send(200, {});
  }
  send(200, { status_code: "404", status_message: "Transaction doesn't exist." });
}).listen(Number(process.env.FAKE_MIDTRANS_PORT));
