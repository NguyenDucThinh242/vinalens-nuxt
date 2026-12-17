export default defineEventHandler(async (event) => {
  const body = await readBody<{
    role?: string;
    name?: string;
    contact?: string;
    topic?: string;
    message?: string;
    page?: string;
  }>(event);

  const name = (body?.name || '').trim();
  const contact = (body?.contact || '').trim();
  const message = (body?.message || '').trim();

  if (!contact || !message) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Vui lòng nhập thông tin liên hệ và nội dung câu hỏi.',
    });
  }

  const record = {
    id: `inq_${Date.now()}`,
    role: body?.role === 'business' ? 'business' : 'tourist',
    name: name || 'Khách ghé thăm VINALENS',
    contact,
    topic: (body?.topic || 'general').trim(),
    message,
    page: (body?.page || '/').trim(),
    createdAt: new Date().toISOString(),
  };

  // Ghi bổ sung vào file JSON khi chạy localhost/Node (bỏ qua êm nếu môi trường edge read-only)
  try {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const filePath = path.resolve(process.cwd(), 'server/data/inquiries.json');
    let existing: unknown[] = [];
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) existing = parsed;
    } catch {
      existing = [];
    }
    existing.unshift(record);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(existing.slice(0, 500), null, 2), 'utf-8');
  } catch {
    // Môi trường Cloudflare Workers không ghi file cục bộ
  }

  return {
    ok: true,
    inquiry: record,
  };
});
