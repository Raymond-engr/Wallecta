(() => {
  const USD_RATE = 1590;
  const nf2 = new Intl.NumberFormat("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

  const money = (value, currency) => (currency === "USD" ? "$" : "₦") + nf2.format(value);
  const chipMoney = (value, currency) => (currency === "USD" ? "$" + nf0.format(value) : "₦" + nf0.format(value));
  const round2 = (value) => Math.round(value * 100) / 100;

  const cards = {
    usd: {
      id: "usd",
      name: "USD Virtual Card",
      currency: "USD",
      balance: 126.4,
      last4: "4821",
      expiry: "09/29",
      holder: "VIVIAN VEREM",
      number: "4242 4242 4242 4821",
      cvv: "314",
      status: "active",
      freezeReason: "",
      fundRateLabel: "₦1,590 / $1",
      chipAmounts: [10, 20, 50, 100],
      ledger: [
        { name: "OpenAI", meta: "Aug 29, 2026 · Online", amount: -20, status: "Completed" },
        { name: "Notion Labs", meta: "Aug 27, 2026 · Online", amount: -12, status: "Completed" },
        { name: "Wallet top-up", meta: "Aug 25, 2026 · NGN wallet", amount: 50, status: "Completed" },
        { name: "Spotify", meta: "Aug 23, 2026 · Online", amount: -10.99, status: "Completed" },
      ],
    },
    ngn: {
      id: "ngn",
      name: "NGN Virtual Card",
      currency: "NGN",
      balance: 45000,
      last4: "7314",
      expiry: "03/28",
      holder: "VIVIAN VEREM",
      number: "4242 4242 4242 7314",
      cvv: "927",
      status: "frozen",
      freezeReason: "Frozen after 3 declined payments caused by low balance.",
      fundRateLabel: "1:1",
      chipAmounts: [5000, 10000, 25000, 50000],
      ledger: [
        { name: "Jumia", meta: "Aug 30, 2026 · Online", amount: -18500, status: "Completed" },
        { name: "Uber", meta: "Aug 28, 2026 · Online", amount: -4200, status: "Completed" },
        { name: "Wallet top-up", meta: "Aug 25, 2026 · NGN wallet", amount: 25000, status: "Completed" },
        { name: "Netflix", meta: "Aug 23, 2026 · Online", amount: -5000, status: "Declined" },
        { name: "Showmax", meta: "Aug 22, 2026 · Online", amount: -3500, status: "Declined" },
        { name: "Bolt", meta: "Aug 21, 2026 · Online", amount: -2800, status: "Declined" },
      ],
    },
  };

  const state = {
    selected: "usd",
    wallet: 204678.33,
    fundAmount: 20,
    pin: "",
    pinAttempts: 0,
    pinLockedUntil: 0,
    pinContext: "fund",
  };

  const $ = (id) => document.getElementById(id);
  const current = () => cards[state.selected];
  const tabs = [...document.querySelectorAll(".card-tab")];
  const steps = ["fundStep", "pinStep", "revealStep"];

  const statusClass = (status) =>
    status === "Declined" ? "status-failed" : status === "Pending" ? "status-pending" : "status-done";

  function renderTabs() {
    tabs.forEach((tab) => {
      const active = tab.dataset.card === state.selected;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    $("tabUsdDot").className = `card-tab-dot ${cards.usd.status === "frozen" ? "is-frozen" : "is-active"}`;
    $("tabNgnDot").className = `card-tab-dot ${cards.ngn.status === "frozen" ? "is-frozen" : "is-active"}`;
  }

  function renderLedger(card) {
    $("ledger-title").textContent = `${card.currency} card activity`;
    $("ledgerList").innerHTML = card.ledger
      .map((item) => {
        const credit = item.amount > 0;
        const display = `${credit ? "+" : "-"}${money(Math.abs(item.amount), card.currency)}`;
        return `
          <li class="ledger-row">
            <span class="ledger-badge" aria-hidden="true"><svg class="ico-sm"><use href="#i-credit-card" /></svg></span>
            <div class="ledger-main">
              <p class="ledger-name">${item.name}</p>
              <p class="ledger-meta">${item.meta}</p>
            </div>
            <div class="ledger-right">
              <p class="ledger-amount${credit ? " is-credit" : ""}">${display}</p>
              <span class="status ${statusClass(item.status)}">${item.status}</span>
            </div>
          </li>`;
      })
      .join("");
  }

  function renderCard() {
    const card = current();
    const frozen = card.status === "frozen";

    $("cardStage").setAttribute("aria-labelledby", state.selected === "usd" ? "tab-usd" : "tab-ngn");
    $("cardVisual").dataset.currency = card.currency.toLowerCase();
    $("cardVisual").classList.toggle("is-frozen", frozen);
    $("cardFrozenBadge").hidden = !frozen;
    $("cardVisualNumber").textContent = `•••• •••• •••• ${card.last4}`;
    $("cardVisualHolder").textContent = card.holder;
    $("cardVisualExpiry").textContent = card.expiry;
    $("cardVisualCurrency").textContent = card.currency;

    $("cardName").textContent = card.name;
    $("cardBalance").textContent = money(card.balance, card.currency);
    $("cardStatus").textContent = frozen ? "Frozen" : "Active";
    $("cardStatus").className = `status ${frozen ? "status-pending" : "status-done"}`;
    $("cardLast4").textContent = `•••• ${card.last4}`;
    $("cardCurrency").textContent = card.currency;
    $("cardRate").textContent = card.fundRateLabel;
    $("freezeLabel").textContent = frozen ? "Unfreeze card" : "Freeze card";
    $("freezeIcon").setAttribute("href", frozen ? "#i-sun" : "#i-snowflake");
    $("fundBtn").disabled = frozen;
    $("cardFreezeReason").hidden = !frozen || !card.freezeReason;
    $("freezeReasonText").textContent = card.freezeReason || "";
    $("cardNote").innerHTML = frozen
      ? '<svg class="ico-xs"><use href="#i-snowflake" /></svg> Unfreeze this card to fund it.'
      : '<svg class="ico-xs"><use href="#i-lock" /></svg> Details require your PIN every time.';

    renderLedger(card);
  }

  function renderWallet() {
    $("walletBalance").textContent = money(state.wallet, "NGN");
    $("fundWalletBalance").textContent = money(state.wallet, "NGN");
  }

  function renderAll() {
    renderTabs();
    renderCard();
    renderWallet();
  }

  function selectCard(id) {
    if (!cards[id]) return;
    state.selected = id;
    state.fundAmount = current().currency === "USD" ? 20 : 10000;
    renderAll();
  }

  function showStep(stepId, labelId) {
    steps.forEach((id) => {
      $(id).hidden = id !== stepId;
    });
    $("modal").hidden = false;
    document.body.style.overflow = "hidden";
    $("modal").querySelector(".sheet").setAttribute("aria-labelledby", labelId);
  }

  function closeModal() {
    $("modal").hidden = true;
    document.body.style.overflow = "";
    state.pin = "";
    renderPin();
    $("pinError").hidden = true;
    $("revealNumber").textContent = "";
    $("revealCvv").textContent = "";
  }

  function fundNgn() {
    return current().currency === "USD" ? state.fundAmount * USD_RATE : state.fundAmount;
  }

  function updateFundReview() {
    const card = current();
    const amount = state.fundAmount;
    const ngn = fundNgn();
    const invalid = !Number.isFinite(amount) || amount <= 0;
    const insufficient = !invalid && ngn > state.wallet;

    $("fundRate").textContent = card.fundRateLabel;
    $("fundPay").textContent = money(ngn, "NGN");
    $("fundNewBalance").textContent = money(card.balance + (invalid ? 0 : amount), card.currency);
    $("fundWalletBalance").textContent = money(state.wallet, "NGN");
    $("fundHint").textContent = invalid
      ? "Enter an amount to continue."
      : card.currency === "USD"
        ? `You pay ${money(ngn, "NGN")} from your NGN wallet.`
        : `Moves ${money(ngn, "NGN")} from your NGN wallet.`;
    $("fundsAlert").hidden = !insufficient;
    if (insufficient) $("fundsShortfall").textContent = money(ngn - state.wallet, "NGN");
    $("fundProceed").disabled = invalid || insufficient;
    $("fundAmount").setAttribute("aria-invalid", String(invalid));

    document.querySelectorAll("#fundChips .amount-chip").forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.amount) === amount));
    });
  }

  function renderFund() {
    const card = current();
    $("fundTitle").textContent = `Fund ${card.currency} card`;
    $("fundCardName").textContent = card.name;
    $("fundRateHint").textContent = card.fundRateLabel;
    $("fundPrefix").textContent = card.currency === "USD" ? "$" : "₦";
    $("fundChips").innerHTML = card.chipAmounts
      .map(
        (value) =>
          `<button class="amount-chip" type="button" data-amount="${value}" aria-pressed="${value === state.fundAmount}">${chipMoney(value, card.currency)}</button>`
      )
      .join("");
    $("fundAmount").value = String(state.fundAmount);
    updateFundReview();
  }

  function openFund() {
    const card = current();
    if (card.status === "frozen") {
      showToast("Unfreeze this card before funding it.", "error");
      return;
    }
    state.fundAmount = card.currency === "USD" ? 20 : 10000;
    state.pinContext = "fund";
    renderFund();
    showStep("fundStep", "fundTitle");
  }

  function renderPin() {
    document.querySelectorAll("#pinSlots .pin-slot").forEach((slot, index) => {
      slot.textContent = state.pin[index] ? "•" : "";
      slot.classList.toggle("filled", Boolean(state.pin[index]));
    });
  }

  function renderPinCopy() {
    const card = current();
    if (state.pinContext === "fund") {
      $("pinCopy").innerHTML = `Fund <strong>${card.name}</strong> with <strong>${money(state.fundAmount, card.currency)}</strong>.<br />${money(fundNgn(), "NGN")} comes from your NGN wallet.`;
      $("payBtn").innerHTML = '<svg class="ico-sm"><use href="#i-lock" /></svg> Confirm top-up';
    } else {
      $("pinCopy").innerHTML = `Enter your PIN to reveal <strong>${card.name}</strong> details.<br />You will be asked again next time.`;
      $("payBtn").innerHTML = '<svg class="ico-sm"><use href="#i-lock" /></svg> Reveal details';
    }
  }

  function openPin(context) {
    state.pinContext = context;
    state.pin = "";
    renderPin();
    renderPinCopy();
    $("pinError").hidden = true;
    showStep("pinStep", "pinTitle");
    renderPinLock();
  }

  let pinLockTimer;
  const lockRemaining = () => Math.max(0, state.pinLockedUntil - Date.now());

  function renderPinLock() {
    const remaining = lockRemaining();
    const locked = remaining > 0;
    $("pinLocked").hidden = !locked;
    $("payBtn").disabled = locked;
    document.querySelectorAll(".numpad [data-key]").forEach((button) => {
      button.disabled = locked;
    });
    if (!locked) {
      if (state.pinLockedUntil) {
        state.pinLockedUntil = 0;
        state.pinAttempts = 0;
      }
      if (pinLockTimer) {
        clearInterval(pinLockTimer);
        pinLockTimer = null;
      }
      return;
    }
    const seconds = Math.ceil(remaining / 1000);
    $("pinLockTimer").textContent =
      String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
    if (!pinLockTimer) pinLockTimer = setInterval(renderPinLock, 1000);
  }

  function pressKey(key) {
    if (lockRemaining() > 0) return;
    $("pinError").hidden = true;
    if (key === "clear") state.pin = "";
    else if (key === "back") state.pin = state.pin.slice(0, -1);
    else if (state.pin.length < 4) state.pin += key;
    renderPin();
  }

  function openReveal() {
    const card = current();
    $("revealCardName").textContent = card.name;
    $("revealStatus").textContent = card.status === "frozen" ? "Frozen" : "Active";
    $("revealStatus").className = `status ${card.status === "frozen" ? "status-pending" : "status-done"}`;
    $("revealNumber").textContent = card.number;
    $("revealExpiry").textContent = card.expiry;
    $("revealCvv").textContent = card.cvv;
    $("revealHolder").textContent = card.holder;
    showStep("revealStep", "revealTitle");
  }

  function fundCard() {
    const card = current();
    const amount = round2(state.fundAmount);
    const ngn = round2(fundNgn());
    if (ngn > state.wallet) {
      showToast("Wallet balance changed. Review the amount again.", "error");
      return;
    }
    state.wallet = round2(state.wallet - ngn);
    card.balance = round2(card.balance + amount);
    card.ledger.unshift({
      name: "Wallet top-up",
      meta: "Just now · NGN wallet",
      amount,
      status: "Completed",
    });
    renderAll();
    closeModal();
    showToast(`${card.name} funded with ${money(amount, card.currency)}.`);
  }

  function pay() {
    if (lockRemaining() > 0) {
      renderPinLock();
      return;
    }
    if (state.pin.length < 4) {
      $("pinError").textContent = "Enter your 4-digit transaction PIN.";
      $("pinError").hidden = false;
      return;
    }
    if (state.pin === "0000") {
      state.pinAttempts += 1;
      state.pin = "";
      renderPin();
      if (state.pinAttempts >= 5) {
        state.pinLockedUntil = Date.now() + 30 * 60 * 1000;
        $("pinError").hidden = true;
        renderPinLock();
      } else {
        const left = 5 - state.pinAttempts;
        $("pinError").textContent = `Incorrect PIN. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.`;
        $("pinError").hidden = false;
      }
      return;
    }
    state.pinAttempts = 0;
    state.pinLockedUntil = 0;
    if (state.pinContext === "fund") {
      fundCard();
    } else {
      openReveal();
    }
  }

  let toastTimer;
  function showToast(message, type = "success") {
    const toast = $("toast");
    $("toastText").textContent = message;
    toast.classList.toggle("is-error", type === "error");
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3600);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied.`);
    } catch {
      showToast("Copy isn't available in this mockup.", "error");
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectCard(tab.dataset.card));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const next = (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus();
      selectCard(tabs[next].dataset.card);
    });
  });

  $("freezeBtn").addEventListener("click", () => {
    const card = current();
    if (card.status === "frozen") {
      card.status = "active";
      card.freezeReason = "";
      showToast(`${card.name} unfrozen.`);
    } else {
      card.status = "frozen";
      card.freezeReason = "Frozen by you. Unfreeze anytime.";
      showToast(`${card.name} frozen.`);
    }
    renderAll();
  });

  $("fundBtn").addEventListener("click", openFund);
  $("revealBtn").addEventListener("click", () => openPin("reveal"));
  $("fundProceed").addEventListener("click", () => openPin("fund"));

  $("fundChips").addEventListener("click", (event) => {
    const button = event.target.closest("[data-amount]");
    if (!button) return;
    state.fundAmount = Number(button.dataset.amount);
    $("fundAmount").value = String(state.fundAmount);
    updateFundReview();
  });

  $("fundAmount").addEventListener("input", (event) => {
    const cleaned = event.target.value.replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    const value = parts.length > 2 ? parts[0] + "." + parts.slice(1).join("") : cleaned;
    if (value !== event.target.value) event.target.value = value;
    state.fundAmount = Number(value) || 0;
    updateFundReview();
  });

  $("fundWallet").addEventListener("click", () => {
    showToast("Wallet funding isn't wired in this mockup.");
  });

  $("backFromPin").addEventListener("click", () => {
    if (state.pinContext === "fund") {
      showStep("fundStep", "fundTitle");
      renderFund();
    } else {
      closeModal();
    }
  });

  $("closeFund").addEventListener("click", closeModal);
  $("closePin").addEventListener("click", closeModal);
  $("closeReveal").addEventListener("click", closeModal);
  $("hideDetails").addEventListener("click", closeModal);
  $("modal").addEventListener("click", (event) => {
    if (event.target === $("modal")) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("modal").hidden) closeModal();
  });

  document.querySelectorAll(".numpad [data-key]").forEach((button) => {
    button.addEventListener("click", () => pressKey(button.dataset.key));
  });
  $("payBtn").addEventListener("click", pay);

  $("copyNumber").addEventListener("click", () => copyText(current().number, "Card number"));
  $("copyCvv").addEventListener("click", () => copyText(current().cvv, "CVV"));

  $("supportBtn").addEventListener("click", () => {
    showToast("Support chat isn't wired in this mockup.");
  });

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
  });

  renderAll();
})();
