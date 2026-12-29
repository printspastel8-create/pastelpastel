export const config = { maxDuration: 30 };

const CFG = {
  IN: { sym: 'Rs ', base: 799, extra: 40, ship: 60 },
  OTHER: { sym: '$', base: 12, extra: 1, ship: 15 }
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const b = req.body;
    const c = CFG[b.country];
    const pages = Number(b.pages);
    if (!c || !b.name || !b.phone || !b.address || ![12, 16, 20, 24].includes(pages) || !Array.isArray(b.photos) || b.photos.length < pages) {
      return res.status(400).json({ error: 'Missing details' });
    }
    const book = c.base + (pages - 12) * c.extra;
    const total = book + c.ship;
    const id = 'PP' + Date.now().toString().slice(-7);
    const attachments = b.photos.slice(0, pages).map((p, i) => ({
      filename: 'page-' + (i + 1) + '.jpg',
      content: p.split(',')[1]
    }));
    const text = 'Order ' + id +
      '\nName: ' + b.name +
      '\nPhone: ' + b.phone +
      '\nEmail: ' + (b.email || '-') +
      '\nAddress: ' + b.address +
      '\nCountry: ' + b.country +
      '\nPages: ' + pages +
      '\nBook: ' + c.sym + book +
      '\nShipping: ' + c.sym + c.ship +
      '\nTotal: ' + c.sym + total +
      '\nPayment: not collected yet';
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Pastel Prints <onboarding@resend.dev>',
        to: [process.env.OWNER_EMAIL],
        subject: 'New order ' + id,
        text: text,
        attachments: attachments
      })
    });
    if (!r.ok) {
      const e = await r.json();
      return res.status(500).json({ error: e.message || 'Email failed' });
    }
    res.status(200).json({ id: id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
