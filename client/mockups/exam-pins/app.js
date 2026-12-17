(() => {
  const EXAMS = {
    waec: { name: "WAEC Result Checker", price: 3500 },
    neco: { name: "NECO Result Checker", price: 1500 },
    nabteb: { name: "NABTEB Result Checker", price: 1500 },
    nbais: { name: "NBAIS Result Checker", price: 1200 }
  };

  const MAX_QTY = 5;
  const WALLET_BALANCE = 204678.33;
  const WRONG_PIN = "0000";
  const MAX_PIN_ATTEMPTS = 5;
  const PIN_LOCK_MS = 30 * 60 * 1000;

  const nf = new Intl.NumberFormat("en-NG");
  const money = (value) => "₦" + nf.format(Math.round(value));

  const state = {
    exam: "waec",
    qty: 1,
    pin: "",
    pinAttempts: 0,
    pinLockedUntil: 0,
    generated: []
  };

  const $ = (id) => document.getElementById(id);
  const sheet = document.querySelector(".sheet");
  const exam = () => EXAMS[state.exam];
  const total = () => exam().price * state.qty;

  let pinLockTimer;
  const lockRemaining = () => Math.max(0, state.pinLockedUntil - Date.now());

  function renderPinLock() {
    const remaining = lockRemaining();
    const locked = remaining > 0;
    $("pinLocked").hidden = !locked;
    $("payBtn").disabled = locked;
    document.querySelectorAll(".numpad [data-key]").forEach((btn) => {
      btn.disabled = locked;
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
      String(Math.floor(seconds / 60)).padStart(2, "0") +
      ":" +
      String(seconds % 60).padStart(2, "0");
    if (!pinLockTimer) pinLockTimer = setInterval(renderPinLock, 1000);
  }

  function clearFundsError() {
    $("fundsAlert").hidden = true;
  }

  function showFundsError() {
    if (total() <= WALLET_BALANCE) {
      clearFundsError();
      return false;
    }
    $("fundsShortfall").textContent = money(total() - WALLET_BALANCE);
    $("fundsAlert").hidden = false;
    return true;
  }

  function renderExams() {
    document.querySelectorAll("[data-exam]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.exam === state.exam));
    });
  }

  function renderQty() {
    $("qtyValue").textContent = state.qty;
    $("qtyMinus").disabled = state.qty <= 1;
    $("qtyPlus").disabled = state.qty >= MAX_QTY;
    $("qtyHint").textContent = `${state.qty} ${state.qty === 1 ? "PIN" : "PINs"} · ${exam().name}`;
  }

  function renderSummary() {
    const amount = total();
    $("sumExam").textContent = exam().name;
    $("sumUnit").textContent = money(exam().price);
    $("sumQty").textContent = state.qty;
    $("sumTotal").textContent = money(amount);
    $("ctaPrice").textContent = money(amount);
    $("modalExam").textContent = exam().name;
    $("modalQty").textContent = state.qty;
    $("modalUnit").textContent = money(exam().price);
    $("modalTotal").textContent = money(amount);
    $("pinTotal").textContent = money(amount);
    $("pinSummary").textContent = `${state.qty} × ${exam().name}`;
    $("payAmount").textContent = money(amount);
  }

  function renderAll() {
    renderExams();
    renderQty();
    renderSummary();
  }

  function setExam(id) {
    if (!EXAMS[id] || id === state.exam) return;
    state.exam = id;
    clearFundsError();
    renderAll();
  }

  function setQty(next) {
    const clamped = Math.min(MAX_QTY, Math.max(1, next));
    if (clamped === state.qty) return;
    state.qty = clamped;
    clearFundsError();
    renderQty();
    renderSummary();
  }

  function openModal() {
    state.pin = "";
    clearFundsError();
    renderSummary();
    renderPin();
    $("pinError").hidden = true;
    $("reviewStep").hidden = false;
    $("pinStep").hidden = true;
    $("successStep").hidden = true;
    $("modal").hidden = false;
    sheet.setAttribute("aria-labelledby", "sheetTitle");
    sheet.scrollTop = 0;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    $("modal").hidden = true;
    $("reviewStep").hidden = false;
    $("pinStep").hidden = true;
    $("successStep").hidden = true;
    $("fundsAlert").hidden = true;
    sheet.setAttribute("aria-labelledby", "sheetTitle");
    document.body.style.overflow = "";
    state.pin = "";
  }

  function openPin() {
    if (showFundsError()) return;
    state.pin = "";
    renderPin();
    $("pinError").hidden = true;
    $("reviewStep").hidden = true;
    $("successStep").hidden = true;
    $("pinStep").hidden = false;
    sheet.setAttribute("aria-labelledby", "pinTitle");
    renderPinLock();
    sheet.scrollTop = 0;
  }

  function renderPin() {
    document.querySelectorAll("#pinSlots .pin-slot").forEach((slot, i) => {
      slot.textContent = state.pin[i] ? "•" : "";
      slot.classList.toggle("filled", Boolean(state.pin[i]));
    });
  }

  function pressKey(key) {
    if (lockRemaining() > 0) return;
    $("pinError").hidden = true;
    if (key === "clear") state.pin = "";
    else if (key === "back") state.pin = state.pin.slice(0, -1);
    else if (state.pin.length < 4) state.pin += key;
    renderPin();
  }

  function makeDigits(length) {
    return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("");
  }

  function groupDigits(value, size) {
    return value.match(new RegExp(`\\d{1,${size}}`, "g")).join(" ");
  }

  function makePin() {
    return {
      pin: groupDigits(makeDigits(12), 4),
      serial: groupDigits(makeDigits(16), 4)
    };
  }

  function renderSuccess() {
    $("successOrder").textContent = `${state.qty} × ${exam().name} · ${money(total())}`;
    $("pinResults").innerHTML = state.generated
      .map(
        (item, index) => `
          <div class="pin-result">
            <div class="pin-result-head">
              <span class="pin-result-title">${exam().name}</span>
              <span class="pin-result-index">PIN ${index + 1} of ${state.generated.length}</span>
            </div>
            <div class="pin-line">
              <span class="pin-line-label">PIN</span>
              <code class="pin-code">${item.pin}</code>
              <button class="copy-btn" type="button" data-copy="${item.pin}" data-label="PIN">Copy</button>
            </div>
            <div class="pin-line">
              <span class="pin-line-label">Serial</span>
              <code class="pin-code">${item.serial}</code>
              <button class="copy-btn" type="button" data-copy="${item.serial}" data-label="Serial number">Copy</button>
            </div>
          </div>`
      )
      .join("");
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
    if (state.pin === WRONG_PIN) {
      state.pinAttempts += 1;
      state.pin = "";
      renderPin();
      if (state.pinAttempts >= MAX_PIN_ATTEMPTS) {
        state.pinLockedUntil = Date.now() + PIN_LOCK_MS;
        $("pinError").hidden = true;
        renderPinLock();
      } else {
        const left = MAX_PIN_ATTEMPTS - state.pinAttempts;
        $("pinError").textContent = `Incorrect PIN. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.`;
        $("pinError").hidden = false;
      }
      return;
    }
    state.pinAttempts = 0;
    state.pinLockedUntil = 0;
    state.generated = Array.from({ length: state.qty }, makePin);
    renderSuccess();
    $("pinStep").hidden = true;
    $("successStep").hidden = false;
    sheet.setAttribute("aria-labelledby", "successTitle");
    sheet.scrollTop = 0;
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied.`);
    } catch {
      showToast("Copy isn't available in this mockup.", "error");
    }
  }

  let toastTimer;
  function showToast(message, type = "success") {
    const el = $("toast");
    $("toastText").textContent = message;
    el.classList.toggle("is-error", type === "error");
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 3600);
  }

  document.querySelectorAll("[data-exam]").forEach((btn) => {
    btn.addEventListener("click", () => setExam(btn.dataset.exam));
  });

  $("qtyMinus").addEventListener("click", () => setQty(state.qty - 1));
  $("qtyPlus").addEventListener("click", () => setQty(state.qty + 1));
  $("continueBtn").addEventListener("click", openModal);
  $("proceedBtn").addEventListener("click", openPin);
  $("backToReview").addEventListener("click", () => {
    $("pinStep").hidden = true;
    $("reviewStep").hidden = false;
    sheet.setAttribute("aria-labelledby", "sheetTitle");
  });
  $("closeModal").addEventListener("click", closeModal);
  $("closePin").addEventListener("click", closeModal);
  $("closeSuccess").addEventListener("click", closeModal);
  $("doneBtn").addEventListener("click", () => {
    closeModal();
    showToast("Exam PIN order complete.");
  });
  $("modal").addEventListener("click", (event) => {
    if (event.target === $("modal")) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("modal").hidden) closeModal();
  });

  document.querySelectorAll(".numpad [data-key]").forEach((btn) => {
    btn.addEventListener("click", () => pressKey(btn.dataset.key));
  });
  $("payBtn").addEventListener("click", pay);

  $("pinResults").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-copy]");
    if (btn) copyText(btn.dataset.copy, btn.dataset.label);
  });

  $("fundWallet").addEventListener("click", () => {
    showToast("Wallet funding isn't wired in this mockup.");
  });

  $("supportBtn").addEventListener("click", () => {
    showToast("Support chat isn't wired in this mockup.");
  });

  document.querySelectorAll("[data-retry]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.exam = "nabteb";
      state.qty = 1;
      clearFundsError();
      renderAll();
      document.querySelector(".buy").scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("NABTEB Result Checker order restored. Review and try again.");
    });
  });

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
  });

  renderAll();
})();
