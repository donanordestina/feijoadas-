const CONFIG = {
  whatsappPrimary: "5584987176550",
  whatsappSecondary: "5584994527534",
  storeName: "A Dona Sertaneja",
  deliveryFee: 5.0,
};

const form = document.getElementById("order-form");
const addressField = document.getElementById("address-field");
const summaryDetails = document.getElementById("summary-details");
const summaryTotal = document.getElementById("summary-total");
const formWarning = document.getElementById("form-warning");

function formatBRL(value) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function buildWhatsAppUrl(phone, message) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

// Links diretos para contato rápido
const quickGreeting = `Olá! Vim pelo cardápio online da ${CONFIG.storeName} e gostaria de fazer um pedido.`;
["header-wa-link", "hero-wa-link", "float-wa-link", "footer-wa-1"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.href = buildWhatsAppUrl(CONFIG.whatsappPrimary, quickGreeting);
});

const footerWa2 = document.getElementById("footer-wa-2");
if (footerWa2) {
  footerWa2.href = buildWhatsAppUrl(CONFIG.whatsappSecondary, quickGreeting);
}

function getOrderState() {
  const qtyInputs = Array.from(form.querySelectorAll(".item-qty"));
  const items = qtyInputs
    .map((input) => {
      const qty = Math.max(0, parseInt(input.value, 10) || 0);
      const card = input.closest("[data-item-card]");
      if (card) card.classList.toggle("is-selected", qty > 0);
      return {
        category: input.dataset.category,
        name: input.dataset.name,
        price: parseFloat(input.dataset.price),
        qty,
      };
    })
    .filter((item) => item.qty > 0);

  const hasFeijoada = items.some((i) => i.category === "Feijoada");
  const hasBaiao = items.some((i) => i.category === "Baião");

  const feijoadaAllSides = Array.from(form.querySelectorAll('input[name="feijoadaSide"]'));
  const feijoadaRemovedSides = feijoadaAllSides.filter((el) => !el.checked).map((el) => el.value);

  const baiaoAllSides = Array.from(form.querySelectorAll('input[name="baiaoSide"]'));
  const baiaoSelectedSides = baiaoAllSides.filter((el) => el.checked).map((el) => el.value);

  const selectedExtras = Array.from(form.querySelectorAll('input[name="extra"]:checked')).map((el) => ({
    name: el.value,
    price: parseFloat(el.dataset.price),
  }));

  const deliveryType = form.querySelector('input[name="deliveryType"]:checked')?.value || "Entrega";
  const customerName = document.getElementById("customer-name").value.trim();
  const customerAddress = document.getElementById("customer-address").value.trim();
  const paymentMethod = document.getElementById("payment-method").value;
  const waTarget = document.getElementById("wa-target").value || CONFIG.whatsappPrimary;
  const orderNotes = document.getElementById("order-notes").value.trim();

  const itemsTotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const extrasTotal = selectedExtras.reduce((sum, extra) => sum + extra.price, 0);
  const hasAnyProduct = items.length > 0 || selectedExtras.length > 0;
  const deliveryFee = hasAnyProduct && deliveryType === "Entrega" ? CONFIG.deliveryFee : 0;
  const total = itemsTotal + extrasTotal + deliveryFee;

  return {
    items,
    hasFeijoada,
    hasBaiao,
    feijoadaRemovedSides,
    baiaoSelectedSides,
    selectedExtras,
    deliveryType,
    deliveryFee,
    customerName,
    customerAddress,
    paymentMethod,
    waTarget,
    orderNotes,
    hasAnyProduct,
    total,
  };
}

function updateSummary() {
  const state = getOrderState();

  addressField.classList.toggle("hidden", state.deliveryType !== "Entrega");
  if (state.hasAnyProduct) {
    formWarning.classList.add("hidden");
  }

  const lines = [];

  if (state.items.length === 0 && state.selectedExtras.length === 0) {
    lines.push("<div>Selecione suas porções de <strong>Feijoada</strong> ou <strong>Baião</strong> ao lado.</div>");
  } else {
    state.items.forEach((item) => {
      lines.push(
        `<div><strong>${item.qty}x ${item.name}</strong> — ${formatBRL(item.price * item.qty)}</div>`
      );
    });

    if (state.hasFeijoada) {
      lines.push(
        `<div><strong>Acomp. Feijoada:</strong> ${
          state.feijoadaRemovedSides.length === 0
            ? "Completa"
            : `Sem ${state.feijoadaRemovedSides.join(", ")}`
        }</div>`
      );
    }

    if (state.hasBaiao) {
      lines.push(
        `<div><strong>Acomp. Baião:</strong> ${
          state.baiaoSelectedSides.length > 0 ? state.baiaoSelectedSides.join(", ") : "Sem Farofa D'água"
        }</div>`
      );
    }

    if (state.selectedExtras.length > 0) {
      lines.push(
        `<div><strong>Extras:</strong> ${state.selectedExtras.map((e) => e.name).join(", ")}</div>`
      );
    }

    lines.push(
      `<div><strong>Recebimento:</strong> ${state.deliveryType}${
        state.deliveryFee > 0 ? ` (+ ${formatBRL(state.deliveryFee)})` : ""
      }</div>`
    );
    lines.push(`<div><strong>Pagamento:</strong> ${state.paymentMethod}</div>`);
  }

  summaryDetails.innerHTML = lines.join("");
  summaryTotal.textContent = formatBRL(state.total);
}

form.addEventListener("click", (event) => {
  const btn = event.target.closest(".qty-btn");
  if (!btn) return;

  const control = btn.closest(".qty-control");
  const input = control?.querySelector(".item-qty");
  if (!input) return;

  const current = parseInt(input.value, 10) || 0;
  if (btn.dataset.action === "plus" && current < 20) {
    input.value = current + 1;
    updateSummary();
  } else if (btn.dataset.action === "minus" && current > 0) {
    input.value = current - 1;
    updateSummary();
  }
});

form.addEventListener("change", updateSummary);
form.addEventListener("input", updateSummary);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const state = getOrderState();

  if (!state.hasAnyProduct) {
    formWarning.classList.remove("hidden");
    return;
  }

  const messageLines = [`🍲 *NOVO PEDIDO — ${CONFIG.storeName}*`, ""];

  state.items.forEach((item) => {
    messageLines.push(`• ${item.qty}x ${item.name} (${formatBRL(item.price * item.qty)})`);
  });

  if (state.hasFeijoada) {
    messageLines.push(
      `*Acomp. Feijoada:* ${
        state.feijoadaRemovedSides.length === 0
          ? "Completa"
          : `Sem ${state.feijoadaRemovedSides.join(", ")}`
      }`
    );
  }

  if (state.hasBaiao) {
    messageLines.push(
      `*Acomp. Baião:* ${
        state.baiaoSelectedSides.length > 0 ? state.baiaoSelectedSides.join(", ") : "Sem Farofa D'água"
      }`
    );
  }

  if (state.selectedExtras.length > 0) {
    messageLines.push(
      `*Porções Extras:* ${state.selectedExtras.map((e) => `${e.name} (${formatBRL(e.price)})`).join(", ")}`
    );
  }

  messageLines.push(
    "",
    `*Tipo:* ${state.deliveryType}${
      state.deliveryFee > 0 ? ` (Taxa: ${formatBRL(state.deliveryFee)})` : ""
    }`,
    `*Pagamento:* ${state.paymentMethod}`
  );

  if (state.customerName) {
    messageLines.push(`*Nome:* ${state.customerName}`);
  }
  if (state.deliveryType === "Entrega" && state.customerAddress) {
    messageLines.push(`*Endereço:* ${state.customerAddress}`);
  }
  if (state.orderNotes) {
    messageLines.push(`*Observações:* ${state.orderNotes}`);
  }

  messageLines.push("", `*Total estimado:* ${formatBRL(state.total)}`);

  const url = buildWhatsAppUrl(state.waTarget, messageLines.join("\n"));
  window.open(url, "_blank", "noopener,noreferrer");
});

updateSummary();
