import { db, collection, addDoc, getDocs, query, orderBy } from "./firebase.js";

const rupiah = (n) => "Rp " + (Number(n) || 0).toLocaleString("id-ID");

async function generateInvoiceNumber() {
  const snap = await getDocs(collection(db, "invoices"));
  const now = new Date();
  const ym = now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0");
  const seq = String(snap.size + 1).padStart(3, "0");
  return `INV-${ym}-${seq}`;
}

const tbody = document.querySelector("#itemsTable tbody");

function addRow(desc = "", qty = 1, price = 0) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input class="in-desc" type="text" value="${desc}" placeholder="Nama item"></td>
    <td><input class="in-qty" type="number" min="1" value="${qty}"></td>
    <td><input class="in-price" type="number" min="0" value="${price}"></td>
    <td class="row-total">${rupiah(qty * price)}</td>
    <td><button class="del">✕</button></td>`;
  tbody.appendChild(tr);
  tr.querySelector(".del").onclick = () => { tr.remove(); recalc(); };
  tr.querySelectorAll("input").forEach(i => i.oninput = recalc);
}

function recalc() {
  let subtotal = 0;
  tbody.querySelectorAll("tr").forEach(tr => {
    const q = Number(tr.querySelector(".in-qty").value) || 0;
    const p = Number(tr.querySelector(".in-price").value) || 0;
    const t = q * p;
    tr.querySelector(".row-total").textContent = rupiah(t);
    subtotal += t;
  });
  const taxRate = 11;
  const tax = subtotal * taxRate / 100;
  const disc = Number(document.getElementById("discount").value) || 0;
  const total = subtotal + tax - disc;
  document.getElementById("subtotal").textContent = rupiah(subtotal);
  document.getElementById("tax").textContent = rupiah(tax) + " (11%)";
  document.getElementById("total").textContent = rupiah(total);
}

document.getElementById("saveBtn").onclick = async (e) => {
  const btn = e.target;
  btn.disabled = true; btn.textContent = "Menyimpan...";
  try {
    const items = [...tbody.querySelectorAll("tr")].map(tr => ({
      desc: tr.querySelector(".in-desc").value,
      qty: Number(tr.querySelector(".in-qty").value),
      price: Number(tr.querySelector(".in-price").value)
    })).filter(i => i.desc);

    if (!items.length) { alert("Isi minimal 1 item dulu ya, Pak."); return; }

    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    const disc = Number(document.getElementById("discount").value) || 0;
    const total = subtotal + subtotal * 0.11 - disc;

    const data = {
      invoiceNumber: document.getElementById("invNumber").value,
      customerName: document.getElementById("custName").value,
      customerAddress: document.getElementById("custAddress").value,
      date: document.getElementById("invDate").value,
      dueDate: document.getElementById("dueDate").value,
      items, subtotal, discount: disc, total,
      status: "draft",
      createdAt: new Date().toISOString()
    };
    await addDoc(collection(db, "invoices"), data);
    btn.textContent = "✅ Tersimpan!";
    loadHistory();
    setTimeout(() => { btn.disabled = false; btn.textContent = "💾 Simpan"; }, 1500);
  } catch (err) {
    alert("Gagal simpan: " + err.message);
    btn.disabled = false; btn.textContent = "💾 Simpan";
  }
};

async function loadHistory() {
  const box = document.getElementById("history");
  box.innerHTML = "Memuat...";
  const q = query(collection(db, "invoices"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  box.innerHTML = snap.empty ? "Belum ada invoice." :
    snap.docs.map(d => {
      const i = d.data();
      return `<div class="inv-row"><b>${i.invoiceNumber}</b> — ${i.customerName}
        <span>${rupiah(i.total)}</span></div>`;
    }).join("");
}

document.getElementById("printBtn").onclick = () => {
  const g = id => document.getElementById(id).value;
  const rows = [...tbody.querySelectorAll("tr")].map(tr => `
    <tr><td>${tr.querySelector(".in-desc").value}</td>
    <td>${tr.querySelector(".in-qty").value}</td>
    <td>${rupiah(tr.querySelector(".in-price").value)}</td>
    <td>${tr.querySelector(".row-total").textContent}</td></tr>`).join("");
  const w = window.open("", "_blank");
  w.document.write(`<html><head><title>${g("invNumber")}</title>
    <style>body{font-family:Arial;padding:30px}h1{margin:0}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    td,th{border:1px solid #333;padding:8px;text-align:left}
    .tot{font-size:1.2em;font-weight:bold;margin-top:15px}</style></head><body>
    <h1>INVOICE</h1><p>${g("invNumber")}</p>
    <p><b>Ke:</b> ${g("custName")}<br>${g("custAddress")}</p>
    <p>Tgl: ${g("invDate")} | Jatuh tempo: ${g("dueDate")}</p>
    <table><tr><th>Item</th><th>Qty</th><th>Harga</th><th>Total</th></tr>${rows}</table>
    <p class="tot">TOTAL: ${document.getElementById("total").textContent}</p>
    <script>window.print()</script></body></html>`);
  w.document.close();
};

window.onload = async () => {
  document.getElementById("invDate").valueAsDate = new Date();
  document.getElementById("invNumber").value = await generateInvoiceNumber();
  addRow(); addRow();
  document.getElementById("addItem").onclick = () => addRow();
  document.getElementById("discount").oninput = recalc;
  loadHistory();
};
