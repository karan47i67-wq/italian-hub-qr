export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatIdsRaw = String(process.env.TELEGRAM_CHAT_ID || '').trim();

  if (!botToken || !chatIdsRaw) {
    return res.status(200).json({ ok: true, skipped: 'Telegram env vars not set yet' });
  }

  try {
    const { order } = req.body || {};
    if (!order) return res.status(400).json({ ok: false, error: 'Missing order payload' });

    const tokenNo = order.token_number || '-';
    const oType = order.order_type === 'DELIVERY' ? '🛵 HOME DELIVERY' : order.order_type === 'PACK' ? '🥡 PACK' : '🍽️ EAT HERE';
    const payMode = order.payment_mode === 'UPI' ? '📲 UPI' : '💵 CASH / COD';
    const rawCust = String(order.customer_name || 'Guest');

    let addrLine = '';
    let gpsLine = '';
    const dm = rawCust.match(/^\[DELIVERY:\s*([^\]]+)\]\s*/i);
    let cleanCust = rawCust;
    if (dm) {
      cleanCust = rawCust.slice(dm[0].length);
      const parts = dm[1].split('| GPS:');
      if (parts[0]) addrLine = `\n📍 Address: ${parts[0].trim()}`;
       else {
      const tm = rawCust.match(/^\[Table #([^\]]+)\]\s*/i);
      if (tm) {
        cleanCust = `Table #${tm[1]} — ` + rawCust.slice(tm[0].length);
      }
    }

    const itemsText = (Array.isArray(order.items) ? order.items : [])
      .map((it) => `• ${it.qty} × ${it.name} (₹${(Number(it.price) || 0) * (Number(it.qty) || 1)})`)
      .join('\n');

    const msg = `🔔 NEW ORDER — GOLDEN FOOD\n\n🎫 Token: #${tokenNo}\n📦 Type: ${oType}\n💳 Payment: ${payMode}\n👤 Customer: ${cleanCust}${addrLine}\n\n🧾 Items:\n${itemsText}\n\n💰 TOTAL: ₹${order.total || 0}`;

    const tgUrl = ['https://', 'api.telegram.org', '/bot', botToken, '/sendMessage'].join('');
    const chatIds = chatIdsRaw.split(',').map((s) => s.trim()).filter(Boolean);
    await Promise.all(
      chatIds.map((chatId) =>
        fetch(tgUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: msg,
            disable_web_page_preview: true,
          }),
        })
      )
    );

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(200).json({ ok: false, error: err.message });
  }
}
