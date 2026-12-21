// Nơi nhận form tư vấn: Lambda Function URL (xem `terraform output lead_endpoint` trong infra/).
const FORM_ENDPOINT = "https://eeoou3ycjo54gomwqjwc35e5cy0jldjx.lambda-url.ap-southeast-1.on.aws/";

// Danh sách xe. Giá và thông số chưa có nên để "Liên hệ"; thêm trường `specs: [...]` khi có dữ liệu thật.
// `images`: nhiều ảnh của cùng một mẫu (xem bằng ảnh nhỏ). `variants`: các màu khác nhau của cùng một mẫu.
const IMG = { w: 800, h: 875 };
const PRODUCTS = [
  {
    id: "ga-den-nham",
    name: "Xe ga điện đen nhám",
    images: [
      { src: "images/products/den-nham-1.webp" },
      { src: "images/products/den-nham-2.webp" },
      { src: "images/products/den-nham-3.webp" },
    ],
  },
  {
    id: "ga-tui-da",
    name: "Xe ga điện kèm túi da",
    variants: [
      { id: "ga-tui-da-do", label: "Đỏ đô", color: "#7a1022", src: "images/products/do-do.webp" },
      { id: "ga-tui-da-xam", label: "Xám nhám", color: "#8a8d92", src: "images/products/xam-nham.webp" },
    ],
  },
  {
    id: "vc",
    name: "Xe ga điện VC",
    variants: [
      { id: "vc-do-man", label: "Đỏ mận nhám", color: "#7a2140", src: "images/products/vc-do-man.webp" },
      { id: "vc-trang", label: "Trắng", color: "#f2f2f2", src: "images/products/vc-trang.webp" },
      { id: "vc-xam", label: "Xám", color: "#aab0b6", src: "images/products/vc-xam.webp" },
      { id: "vc-hong-pastel", label: "Hồng pastel", color: "#e9a9b8", src: "images/products/vc-hong-pastel.webp" },
    ],
  },
  {
    id: "vc-co-dien",
    name: "Xe ga điện VC cổ điển",
    variants: [
      { id: "vc-co-dien-kem", label: "Kem", color: "#e7d6ab", src: "images/products/vc-co-dien-kem.webp" },
      { id: "vc-co-dien-do-do", label: "Đỏ đô", color: "#6e1f1f", src: "images/products/vc-co-dien-do-do.webp" },
      {
        id: "vc-co-dien-dior",
        label: "Phiên bản Dior",
        color: "#e3d5b8",
        src: "images/products/vc-co-dien-dior.webp",
        images: [
          { src: "images/products/vc-co-dien-dior.webp" },
          { src: "images/products/vc-co-dien-dior-model-1.webp" },
          { src: "images/products/vc-co-dien-dior-model-2.webp" },
        ],
      },
    ],
  },
  {
    id: "co-dien-hong-pastel",
    name: "Xe ga điện cổ điển hồng pastel",
    images: [{ src: "images/products/hong-pastel.webp" }],
  },
];

const list = document.getElementById("products");
const select = document.getElementById("product-select");

function makeCard(p) {
  const card = document.createElement("div");
  card.className = "card product";
  const first = p.images ? p.images[0].src : p.variants[0].src;
  let optionId = p.variants ? p.variants[0].id : p.id;

  const thumb = document.createElement("div");
  thumb.className = "thumb";
  const img = document.createElement("img");
  img.width = IMG.w;
  img.height = IMG.h;
  img.decoding = "async";
  img.loading = "lazy";
  thumb.appendChild(img);
  const show = (src, alt) => {
    img.src = src;
    img.alt = `${alt} tại showroom TG Bike`;
  };
  show(first, p.name);

  const h = document.createElement("h3");
  h.textContent = p.name;
  card.append(thumb, h);

  const strip = document.createElement("div");
  strip.className = "gallery";

  const renderGallery = (images, alt) => {
    strip.replaceChildren();
    if (!images || images.length < 2) {
      strip.hidden = true;
      return;
    }
    strip.hidden = false;
    images.forEach((im, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", `Xem ảnh ${i + 1} của ${alt}`);
      b.setAttribute("aria-pressed", String(i === 0));
      const t = document.createElement("img");
      t.src = im.src;
      t.alt = "";
      t.width = 64;
      t.height = 70;
      t.loading = "lazy";
      b.appendChild(t);
      b.addEventListener("click", () => {
        show(im.src, alt);
        strip.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      });
      strip.appendChild(b);
    });
  };

  if (p.images) renderGallery(p.images, p.name);
  else if (p.variants) renderGallery(p.variants[0].images, `${p.name} màu ${p.variants[0].label}`);
  card.appendChild(strip);

  if (p.variants) {
    const row = document.createElement("div");
    row.className = "swatches";
    const label = document.createElement("span");
    label.className = "swatch-label";
    label.setAttribute("aria-live", "polite");
    label.textContent = `Màu: ${p.variants[0].label}`;
    p.variants.forEach((v, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.style.background = v.color;
      b.title = v.label;
      b.setAttribute("aria-label", `Chọn màu ${v.label}`);
      b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", () => {
        show(v.src, `${p.name} màu ${v.label}`);
        label.textContent = `Màu: ${v.label}`;
        optionId = v.id;
        renderGallery(v.images, `${p.name} màu ${v.label}`);
        row.querySelectorAll(".swatch").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      });
      row.appendChild(b);
    });
    row.appendChild(label);
    card.appendChild(row);
  }

  const price = document.createElement("div");
  price.className = "price";
  price.textContent = p.price || "Liên hệ báo giá";
  const cta = document.createElement("a");
  cta.className = "btn small";
  cta.href = "#tu-van";
  cta.textContent = "Nhận tư vấn mẫu này";
  cta.addEventListener("click", () => (select.value = optionId));
  card.append(price, cta);
  return card;
}

for (const p of PRODUCTS) {
  list.appendChild(makeCard(p));
  if (p.variants) for (const v of p.variants) select.add(new Option(`${p.name} – ${v.label}`, v.id));
  else select.add(new Option(p.name, p.id));
}
select.add(new Option("Chưa chọn, cần tư vấn", "chua-chon"), 0);
select.value = "chua-chon";

const PROVINCES = ["Hà Nội","TP. Hồ Chí Minh","Hải Phòng","Đà Nẵng","Cần Thơ","Huế","Tuyên Quang","Lào Cai","Thái Nguyên","Phú Thọ","Bắc Ninh","Hưng Yên","Ninh Bình","Quảng Trị","Quảng Ngãi","Gia Lai","Khánh Hòa","Lâm Đồng","Đắk Lắk","Đồng Nai","Tây Ninh","Vĩnh Long","Đồng Tháp","Cà Mau","An Giang","Cao Bằng","Lạng Sơn","Lai Châu","Điện Biên","Sơn La","Quảng Ninh","Thanh Hóa","Nghệ An","Hà Tĩnh"];
const provinceList = document.getElementById("province-list");
for (const p of PROVINCES) provinceList.appendChild(new Option(p));

// Dùng chung cho form tư vấn và form đăng ký đại lý.
function bindForm(form, { extraCheck, onSent } = {}) {
  const msg = form.querySelector(".form-msg");
  const show = (text, cls) => {
    msg.textContent = text;
    msg.className = `form-msg ${cls}`;
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.phone = data.phone.replace(/[\s.\-]/g, "");

    if (!data.name.trim()) return show("Vui lòng nhập họ tên.", "err");
    if (!/^(0|\+84)\d{9,10}$/.test(data.phone)) return show("Số điện thoại chưa đúng.", "err");
    const problem = extraCheck && extraCheck(data);
    if (problem) return show(problem, "err");

    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    show("Đang gửi...", "");
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      if (onSent) onSent();
      show("Cảm ơn bạn! Chúng tôi sẽ liên hệ trong 24 giờ.", "ok");
    } catch {
      show("Gửi chưa được. Vui lòng thử lại hoặc gọi hotline.", "err");
    } finally {
      btn.disabled = false;
    }
  });
}

bindForm(document.getElementById("lead-form"), { onSent: () => (select.value = "chua-chon") });
bindForm(document.getElementById("agent-form"), {
  extraCheck: (d) => (d.province.trim() ? "" : "Vui lòng nhập tỉnh, thành phố muốn mở đại lý."),
});

// ---- Tìm đại lý ----
const fold = (t) =>
  String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

const provinceSel = document.getElementById("dealer-province");
const dealerQ = document.getElementById("dealer-q");
const dealerList = document.getElementById("dealer-list");
const dealerCount = document.getElementById("dealer-count");
let DEALERS = [];

function renderDealers() {
  const prov = provinceSel.value;
  const q = fold(dealerQ.value.trim());
  const rows = DEALERS.filter(
    (d) => (!prov || d.province === prov) && (!q || fold(`${d.name} ${d.address}`).includes(q))
  );
  dealerList.replaceChildren();
  dealerCount.textContent = rows.length
    ? `Có ${rows.length} đại lý.`
    : "Chưa có đại lý phù hợp. Vui lòng chọn khu vực khác hoặc đăng ký tư vấn bên dưới.";
  for (const d of rows) {
    const card = document.createElement("div");
    card.className = "card dealer";

    if (d.photos && d.photos.length) {
      const frame = document.createElement("div");
      frame.className = "dealer-photo";
      const big = document.createElement("img");
      big.src = d.photos[0];
      big.alt = `${d.name}`;
      big.loading = "lazy";
      big.decoding = "async";
      frame.appendChild(big);
      card.appendChild(frame);
      if (d.photos.length > 1) {
        const strip = document.createElement("div");
        strip.className = "gallery";
        d.photos.forEach((src, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.setAttribute("aria-label", `Xem ảnh ${i + 1} của ${d.name}`);
          btn.setAttribute("aria-pressed", String(i === 0));
          const t = document.createElement("img");
          t.src = src;
          t.alt = "";
          t.loading = "lazy";
          btn.appendChild(t);
          btn.addEventListener("click", () => {
            big.src = src;
            strip.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === btn)));
          });
          strip.appendChild(btn);
        });
        card.appendChild(strip);
      }
    }

    const h = document.createElement("h3");
    h.textContent = d.name;
    card.appendChild(h);

    const addr = document.createElement("p");
    addr.className = "meta";
    addr.textContent = `📍 ${d.address}`;
    card.appendChild(addr);

    if (d.hours) {
      const hours = document.createElement("p");
      hours.className = "meta";
      hours.textContent = `🕒 ${d.hours}`;
      card.appendChild(hours);
    }

    const actions = document.createElement("div");
    actions.className = "actions";
    const tel = document.createElement("a");
    tel.href = `tel:${String(d.phone).replace(/[^\d+]/g, "")}`;
    tel.textContent = `📞 ${d.phone}`;
    const map = document.createElement("a");
    map.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.address)}`;
    map.target = "_blank";
    map.rel = "noopener noreferrer";
    map.textContent = "Chỉ đường";
    actions.append(tel, map);
    card.appendChild(actions);
    dealerList.appendChild(card);
  }
}

fetch("dealers.json")
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((data) => {
    DEALERS = data;
    const provinces = [...new Set(data.map((d) => d.province))].sort((a, b) => a.localeCompare(b, "vi"));
    for (const p of provinces) provinceSel.add(new Option(p, p));
    renderDealers();
  })
  .catch(() => {
    dealerCount.textContent = "Không tải được danh sách đại lý. Vui lòng thử lại sau.";
  });

provinceSel.addEventListener("change", renderDealers);
dealerQ.addEventListener("input", renderDealers);

// ---- Tin tức: liên kết tới bài viết của các báo (chỉ tiêu đề + nguồn + ngày, không sao chép nội dung) ----
const NEWS = [
  { cat: "env", tag: "Môi trường", title: "Xe điện có thể phát thải vòng đời thấp hơn 73% xe xăng", source: "VnExpress", url: "https://vnexpress.net/xe-dien-co-the-phat-thai-vong-doi-thap-hon-73-xe-xang-5115799.html" },
  { cat: "env", tag: "Môi trường", title: "Ô tô điện lần đầu vượt tổng doanh số xe xăng và diesel tại EU", source: "Dân trí", date: "2026-11-02", url: "https://dantri.com.vn/o-to-xe-may/o-to-dien-lan-dau-vuot-tong-doanh-so-xe-xang-va-diesel-tai-eu-20261102115029803.htm" },
  { cat: "benefit", tag: "Lợi ích", title: "Anh: Ô tô xăng cũ gặp nhiều vấn đề nghiêm trọng hơn ô tô điện cũ", source: "Dân trí", date: "2026-11-30", url: "https://dantri.com.vn/o-to-xe-may/anh-o-to-xang-cu-gap-nhieu-van-de-nghiem-trong-hon-o-to-dien-cu-20261130133907112.htm" },
  { cat: "tech", tag: "Công nghệ", title: "Chủ xe điện không quá lo về pin, nhưng vẫn tồn tại nhiều hiểu lầm", source: "Dân trí", date: "2026-11-20", url: "https://dantri.com.vn/o-to-xe-may/chu-xe-dien-khong-qua-lo-ve-pin-nhung-van-ton-tai-nhieu-hieu-lam-20261120171624042.htm" },
  { cat: "tech", tag: "Công nghệ", title: "Ô tô điện có thể trở thành “pin di động” nhờ công nghệ mới", source: "Dân trí", date: "2026-12-03", url: "https://dantri.com.vn/o-to-xe-may/o-to-dien-co-the-tro-thanh-pin-di-dong-nho-cong-nghe-moi-20261203132237954.htm" },
  { cat: "tech", tag: "Công nghệ", title: "Sạc nhanh xe điện sẽ đỡ tốn tiền hơn sạc chậm", source: "VnExpress", date: "2024-08-28", url: "https://vnexpress.net/sac-nhanh-xe-dien-se-do-ton-tien-hon-sac-cham-4786410.html" },
  { cat: "tech", tag: "Công nghệ", title: "Mô tô điện chạy 299km/lần sạc, tiết kiệm chi phí nhờ thiết kế pin đặc biệt", source: "24h", date: "2026-12-15", url: "https://www.24h.com.vn/xe-may-xe-dap/mo-to-dien-chay-299km-lan-sac-tiet-kiem-chi-phi-nho-thiet-ke-pin-dac-biet-c748a1819292.html" },
  { cat: "use", tag: "Sử dụng", title: "Những lưu ý an toàn khi dùng xe điện", source: "VnExpress", date: "2025-07-09", url: "https://vnexpress.net/nhung-luu-y-an-toan-khi-dung-xe-dien-4911573.html" },
  { cat: "use", tag: "Sử dụng", title: "Các yếu tố ảnh hưởng độ bền và an toàn của xe máy điện", source: "VnExpress", date: "2024-10-04", url: "https://vnexpress.net/cac-yeu-to-anh-huong-do-ben-va-an-toan-cua-xe-may-dien-4799761.html" },
];

const newsList = document.getElementById("news-list");
for (const n of NEWS) {
  const a = document.createElement("a");
  a.className = "card news";
  a.href = n.url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  const tag = document.createElement("span");
  tag.className = `tag ${n.cat}`;
  tag.textContent = n.tag;
  const h = document.createElement("h3");
  h.textContent = n.title;
  const meta = document.createElement("span");
  meta.className = "meta";
  const d = n.date ? n.date.split("-").reverse().join("/") : "";
  meta.textContent = [n.source, d].filter(Boolean).join(" · ") + " ↗";
  a.append(tag, h, meta);
  newsList.appendChild(a);
}
