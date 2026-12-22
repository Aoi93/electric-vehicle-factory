import { DynamoDBClient, PutItemCommand, ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { SSMClient, GetParametersCommand } from "@aws-sdk/client-ssm";
import { randomUUID } from "node:crypto";

const ddb = new DynamoDBClient({});
const ssm = new SSMClient({});
const { TABLE_NAME, SSM_TOKEN, SSM_CHAT_ID } = process.env;

const RATE_LIMIT_SECONDS = 60; // Một số điện thoại chỉ được gửi tối đa 1 lần mỗi khoảng này.

// Chặn spam: ghi một item khoá theo số điện thoại, tự hết hạn qua TTL.
// Nếu item đó còn tồn tại (chưa hết hạn) thì coi là gửi quá nhanh.
async function checkRateLimit(phone) {
  const now = Math.floor(Date.now() / 1000);
  try {
    await ddb.send(new PutItemCommand({
      TableName: TABLE_NAME,
      Item: {
        id: { S: `ratelimit#${phone}` },
        ttl: { N: String(now + RATE_LIMIT_SECONDS) },
      },
      ConditionExpression: "attribute_not_exists(id) OR #ttl < :now",
      ExpressionAttributeNames: { "#ttl": "ttl" },
      ExpressionAttributeValues: { ":now": { N: String(now) } },
    }));
    return true;
  } catch (err) {
    if (err instanceof ConditionalCheckFailedException) return false;
    throw err;
  }
}

// Tránh lưu thẳng HTML thô vào DB; escape để an toàn nếu sau này có nơi hiển thị lại ra trang web.
const escapeHtml = (v) =>
  String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Tin Zalo là văn bản thường, không phải HTML, nên giải mã lại cho nhân viên đọc đúng ký tự gốc.
const unescapeHtml = (v) =>
  String(v).replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g, (e) => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" }[e]));

// Cache theo container để không gọi SSM mỗi request.
let zaloConf;
async function getZaloConf() {
  if (zaloConf) return zaloConf;
  const r = await ssm.send(new GetParametersCommand({ Names: [SSM_TOKEN, SSM_CHAT_ID], WithDecryption: true }));
  const v = Object.fromEntries(r.Parameters.map((p) => [p.Name, p.Value]));
  zaloConf = { token: v[SSM_TOKEN], chatId: v[SSM_CHAT_ID] };
  return zaloConf;
}

const ROLE_LABEL = { "hoc-sinh": "Học sinh", "sinh-vien": "Sinh viên", "nguoi-di-lam": "Người đi làm", "phu-huynh": "Phụ huynh", khac: "Khác" };
const ROLES = Object.keys(ROLE_LABEL);
const BUSINESS_LABEL = { "co-cua-hang": "Đã có cửa hàng/mặt bằng", "chua-co": "Chưa có mặt bằng", "doanh-nghiep": "Doanh nghiệp/công ty" };
const TYPES = ["tu-van", "dai-ly"];
const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const clean = (v, max) => String(v ?? "").trim().slice(0, max);

export const handler = async (event) => {
  if (event.requestContext?.http?.method !== "POST") return json(405, { error: "method" });

  let b;
  try {
    b = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64").toString() : event.body);
  } catch {
    return json(400, { error: "invalid json" });
  }

  // Honeypot: bot điền ô ẩn thì giả vờ thành công.
  if (clean(b.website, 10)) return json(200, { ok: true });

  const type = TYPES.includes(b.type) ? b.type : "tu-van";
  const lead = {
    type,
    name: escapeHtml(clean(b.name, 100)),
    phone: clean(b.phone, 15).replace(/[\s.\-]/g, ""),
    email: clean(b.email, 120),
    note: escapeHtml(clean(b.note, 500)),
  };
  if (type === "tu-van") {
    lead.product = clean(b.product, 40);
    lead.role = ROLES.includes(b.role) ? b.role : "khac";
  } else {
    lead.province = clean(b.province, 60);
    lead.area = escapeHtml(clean(b.area, 200));
    lead.business = Object.keys(BUSINESS_LABEL).includes(b.business) ? b.business : "";
    if (!lead.province) return json(400, { error: "invalid input" });
  }
  if (!lead.name || !/^(0|\+84)\d{9,10}$/.test(lead.phone)) return json(400, { error: "invalid input" });
  if (lead.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) return json(400, { error: "invalid email" });

  if (!(await checkRateLimit(lead.phone))) return json(429, { error: "too many requests" });

  const item = { id: randomUUID(), createdAt: new Date().toISOString(), ...lead };
  await ddb.send(new PutItemCommand({
    TableName: TABLE_NAME,
    Item: Object.fromEntries(Object.entries(item).filter(([, v]) => v !== "").map(([k, v]) => [k, { S: v }])),
  }));

  try {
    const { token, chatId } = await getZaloConf();
    const text = (type === "dai-ly"
      ? [
          "🏪 Đăng ký làm ĐẠI LÝ",
          `Tên: ${unescapeHtml(lead.name)}`,
          `SĐT: ${lead.phone}`,
          lead.email && `Email: ${lead.email}`,
          `Tỉnh/Thành phố: ${lead.province}`,
          lead.area && `Khu vực/địa chỉ dự kiến: ${unescapeHtml(lead.area)}`,
          lead.business && `Mặt bằng: ${BUSINESS_LABEL[lead.business]}`,
          lead.note && `Ghi chú: ${unescapeHtml(lead.note)}`,
        ]
      : [
          "🛵 Khách mới đăng ký tư vấn",
          `Tên: ${unescapeHtml(lead.name)}`,
          `SĐT: ${lead.phone}`,
          lead.email && `Email: ${lead.email}`,
          `Mẫu xe: ${lead.product}`,
          `Đối tượng: ${ROLE_LABEL[lead.role]}`,
          lead.note && `Ghi chú: ${unescapeHtml(lead.note)}`,
        ]
    ).filter(Boolean).join("\n");
    const res = await fetch(`https://bot-api.zaloplatforms.com/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 2000) }),
      signal: AbortSignal.timeout(5000),
    });
    const out = await res.json().catch(() => ({}));
    if (!out.ok) console.error("zalo failed", res.status, out.error_code);
  } catch (err) {
    console.error("zalo error", err.name); // đã lưu DB nên vẫn trả thành công
  }
  return json(200, { ok: true });
};
