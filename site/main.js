// Nơi nhận form tư vấn: Lambda Function URL (xem `terraform output lead_endpoint` trong infra/).
const FORM_ENDPOINT = "https://eeoou3ycjo54gomwqjwc35e5cy0jldjx.lambda-url.ap-southeast-1.on.aws/";

// Danh sách xe. Giá và thông số chưa có nên để "Liên hệ"; thêm trường `specs: [...]` khi có dữ liệu thật.
const PRODUCTS = [
  { id: "ga-trang-hong", name: "Xe ga điện trắng hồng", img: "images/products/xe-1.webp", w: 756, h: 800 },
  { id: "ga-xam-do", name: "Xe ga điện xám đỏ", img: "images/products/xe-2.webp", w: 800, h: 554 },
  { id: "ga-trang", name: "Xe ga điện trắng", img: "images/products/xe-3.webp", w: 427, h: 424 },
  { id: "ga-xam-mo", name: "Xe ga điện xám mờ", img: "images/products/xe-4.webp", w: 674, h: 800 },
  { id: "the-thao-den-do", name: "Xe điện thể thao đen đỏ", img: "images/products/xe-5.webp", w: 800, h: 578 },
];

const list = document.getElementById("products");
const select = document.getElementById("product-select");

for (const p of PRODUCTS) {
  const card = document.createElement("div");
  card.className = "card product";

  const thumb = document.createElement("div");
  thumb.className = "thumb";
  const img = document.createElement("img");
  img.src = p.img;
  img.alt = p.name;
  img.width = p.w;
  img.height = p.h;
  img.loading = "lazy";
  img.decoding = "async";
  thumb.appendChild(img);

  const h = document.createElement("h3");
  h.textContent = p.name;
  const price = document.createElement("div");
  price.className = "price";
  price.textContent = p.price || "Liên hệ báo giá";

  const cta = document.createElement("a");
  cta.className = "btn small";
  cta.href = "#tu-van";
  cta.textContent = "Nhận tư vấn mẫu này";
  cta.addEventListener("click", () => (select.value = p.id));

  card.append(thumb, h, price);
  if (p.specs && p.specs.length) {
    const ul = document.createElement("ul");
    for (const t of p.specs) {
      const li = document.createElement("li");
      li.textContent = t;
      ul.appendChild(li);
    }
    card.appendChild(ul);
  }
  card.appendChild(cta);
  list.appendChild(card);

  select.add(new Option(p.name, p.id));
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
    const h = document.createElement("h3");
    h.textContent = d.name;
    const addr = document.createElement("p");
    addr.className = "meta";
    addr.textContent = `📍 ${d.address}`;
    const hours = document.createElement("p");
    hours.className = "meta";
    hours.textContent = `🕒 ${d.hours}`;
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
    card.append(h, addr, hours, actions);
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
