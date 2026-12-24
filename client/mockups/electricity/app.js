/* Electricity bill mockup — sample data + interactions (no build step). */
(() => {
  const DISCOS = {
    ekedc: {
      name: "EKEDC",
      holder: "ADEYEMI OLUWASEUN",
      address: "12B Admiralty Way, Lekki",
      saved: "04123345671",
      placeholder: "0412 334 5671"
    },
    ikedc: {
      name: "Ikeja Electric",
      holder: "OKAFOR CHIAMAKA",
      address: "5 Allen Avenue, Ikeja",
      saved: "05231178902",
      placeholder: "0523 117 8902"
    },
    aedc: {
      name: "AEDC",
      holder: "MUSA ABDULLAHI",
      address: "Plot 24 Gwarinpa Estate",
      saved: "",
      placeholder: "0341 889 0213"
    },
    phed: {
      name: "PHED",
      holder: "EBIOWEI TAMUNO",
      address: "18 Woji Road, GRA",
      saved: "",
      placeholder: "0712 556 0918"
    }
  };

  const TYPES = {
    prepaid: {
      word: "Prepaid",
      meterLabel: "Meter number",
      hint: "Your prepaid meter number is 11 digits and is printed on the meter.",
      meta: (disco) => `Prepaid · Band A · ${disco.address}`,
      amountHint: "Token is sent by SMS after payment.",
      modalNote: "Token is sent by SMS after payment.",
      pinWord: "Meter"
    },
    postpaid: {
      word: "Postpaid",
      meterLabel: "Account number",
      hint: "Your postpaid account number is 11 digits and is on your bill.",
      meta: (disco) => `Postpaid · Band A · ${disco.address}`,
      amountHint: "Payment reflects on your next bill.",
      modalNote: "Your bill updates after payment.",
      pinWord: "Account"
    }
  };

  const MIN_AMOUNT = 500;
  const MAX_AMOUNT = 500000;
  const WALLET_BALANCE = 204678.33;
  const WRONG_PIN = "0000";
  const MAX_PIN_ATTEMPTS = 5;
  const PIN_LOCK_MS = 30 * 60 * 1000;

  const nf = new Intl.NumberFormat("en-NG");
  const money = (value) => "₦" + nf.format(Math.round(value));
  const digits = (value) => value.replace(/\D/g, "").slice(0, 11);
  const amountDigits = (value) => value.replace(/\D/g, "").slice(0, 7);
  const spaced = (value) =>
    digits(value).replace(/(\d{4})(\d{0,3})(\d{0,4})/, (_, a, b, c) =>
      [a, b, c].filter(Boolean).join(" ")
    );

  const state = {
    disco: "ekedc",
    type: "prepaid",
    meter: "04123345671",
    amount: 10000,
    verified: true,
    verifying: false,
    pin: "",
    pinAttempts: 0,
    pinLockedUntil: 0
  };

  const $ = (id) => document.getElementById(id);
  const disco = () => DISCOS[state.disco];
  const type = () => TYPES[state.type];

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
    if (state.amount <= WALLET_BALANCE) {
      clearFundsError();
      return false;
    }
    $("fundsShortfall").textContent = money(state.amount - WALLET_BALANCE);
    $("fundsAlert").hidden = false;
    return true;
  }

  /* ---------- rendering ---------- */

  function renderDiscos() {
    document.querySelectorAll("[data-provider]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.provider === state.disco));
    });
    document.querySelectorAll("[data-saved]").forEach((chip) => {
      chip.setAttribute(
        "aria-pressed",
        String(state.verified && chip.dataset.saved === state.disco)
      );
    });
  }

  function renderType() {
    document.querySelectorAll("[data-type]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.type === state.type));
    });
  }

  function renderAmount() {
    document.querySelectorAll("[data-amount]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.amount) === state.amount));
    });
    const input = $("amount");
    if (document.activeElement !== input) {
      input.value = state.amount ? nf.format(state.amount) : "";
    }
  }

  function renderSummary() {
    $("sumDisco").textContent = disco().name;
    $("sumType").textContent = type().word;
    $("sumMeter").textContent = spaced(state.meter) || "Not provided";
    $("sumTotal").textContent = money(state.amount);
    $("ctaPrice").textContent = money(state.amount);
    $("modalDisco").textContent = disco().name;
    $("modalType").textContent = type().word;
    $("modalMeter").textContent = spaced(state.meter) || "—";
    $("modalNote").textContent = type().modalNote;
    $("modalTotal").textContent = money(state.amount);
    $("pinDisco").textContent = disco().name;
    $("pinTypeLabel").textContent = type().pinWord;
    $("pinMeter").textContent = spaced(state.meter) || "—";
    $("pinTotal").textContent = money(state.amount);
    $("payAmount").textContent = money(state.amount);
  }

  function renderLabels() {
    $("meterLabel").innerHTML = '<span class="step">2</span> ' + type().meterLabel;
    $("meterNumber").placeholder = disco().placeholder;
    $("meterHint").textContent = type().hint;
    $("amountHint").textContent = type().amountHint;
  }

  function renderVerified() {
    $("verifiedPanel").hidden = !state.verified;
    if (state.verified) {
      $("verifiedName").textContent = disco().holder;
      $("verifiedMeta").textContent = type().meta(disco());
    }
    if (!state.verifying) {
      const done = state.verified;
      $("verifyBtn").classList.toggle("is-done", done);
      $("verifyBtn").innerHTML = done
        ? '<svg class="ico-xs"><use href="#i-check" /></svg>Verified'
        : "Verify";
      $("verifyBtn").disabled = false;
    }
  }

  function renderInput() {
    const input = $("meterNumber");
    if (document.activeElement !== input) input.value = spaced(state.meter);
  }

  function renderAll() {
    renderDiscos();
    renderType();
    renderAmount();
    renderSummary();
    renderLabels();
    renderVerified();
    renderInput();
  }

  /* ---------- actions ---------- */

  function setDisco(id) {
    if (!DISCOS[id] || id === state.disco) return;
    state.disco = id;
    state.meter = "";
    state.verified = false;
    $("meterError").hidden = true;
    clearFundsError();
    renderAll();
  }

  function setType(next) {
    if (!TYPES[next] || next === state.type) return;
    state.type = next;
    state.meter = "";
    state.verified = false;
    $("meterError").hidden = true;
    clearFundsError();
    renderAll();
  }

  function setMeter(value) {
    state.meter = digits(value);
    state.verified = false;
    $("meterError").hidden = true;
    renderSummary();
    renderVerified();
    renderDiscos();
  }

  function setAmount(value) {
    state.amount = Number(amountDigits(value));
    $("amountError").hidden = true;
    clearFundsError();
    renderAmount();
    renderSummary();
  }

  function verify() {
    const input = $("meterNumber");
    const value = digits(input.value);
    state.meter = value;

    if (value.length < 11) {
      $("meterError").textContent = `Enter a valid 11-digit ${type().meterLabel.toLowerCase()} to verify.`;
      $("meterError").hidden = false;
      input.focus();
      return;
    }

    $("meterError").hidden = true;
    state.verifying = true;
    $("verifyBtn").disabled = true;
    $("verifyBtn").innerHTML = '<span class="spinner"></span>';
    input.value = spaced(value);

    setTimeout(() => {
      state.verifying = false;
      state.verified = true;
      $("verifyBtn").disabled = false;
      renderVerified();
      renderSummary();
      renderDiscos();
      showToast(`${type().meterLabel} verified for ${disco().name}.`);
    }, 650);
  }

  function openModal() {
    if (!state.verified) {
      $("meterError").textContent = `Verify your ${type().meterLabel.toLowerCase()} before continuing.`;
      $("meterError").hidden = false;
      $("meterNumber").focus();
      showToast("Verify your meter to continue.", "error");
      return;
    }
    if (!state.amount || state.amount < MIN_AMOUNT) {
      $("amountError").textContent = `Enter at least ${money(MIN_AMOUNT)} to pay this bill.`;
      $("amountError").hidden = false;
      $("amount").focus();
      return;
    }
    if (state.amount > MAX_AMOUNT) {
      $("amountError").textContent = `Maximum ${money(MAX_AMOUNT)} per payment.`;
      $("amountError").hidden = false;
      $("amount").focus();
      return;
    }
    state.pin = "";
    renderSummary();
    renderPin();
    $("pinError").hidden = true;
    $("reviewStep").hidden = false;
    $("pinStep").hidden = true;
    $("modal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    $("modal").hidden = true;
    document.body.style.overflow = "";
    state.pin = "";
  }

  function openPin() {
    if (showFundsError()) {
      $("reviewStep").hidden = false;
      $("pinStep").hidden = true;
      return;
    }
    state.pin = "";
    renderPin();
    $("pinError").hidden = true;
    $("reviewStep").hidden = true;
    $("pinStep").hidden = false;
    renderPinLock();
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
    const paid = money(state.amount);
    const token = Array.from({ length: 5 }, () =>
      String(Math.floor(Math.random() * 10000)).padStart(4, "0")
    ).join(" ");
    closeModal();
    showToast(
      state.type === "prepaid"
        ? `${disco().name} paid ${paid}. Token: ${token}`
        : `${disco().name} paid ${paid}. Bill updated.`
    );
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

  /* ---------- events ---------- */

  document.querySelectorAll("[data-provider]").forEach((btn) => {
    btn.addEventListener("click", () => setDisco(btn.dataset.provider));
  });

  document.querySelectorAll("[data-type]").forEach((btn) => {
    btn.addEventListener("click", () => setType(btn.dataset.type));
  });

  document.querySelectorAll("[data-amount]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.amount = Number(btn.dataset.amount);
      $("amountError").hidden = true;
      renderAmount();
      renderSummary();
    });
  });

  document.querySelectorAll("[data-saved]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const id = chip.dataset.saved;
      if (!DISCOS[id].saved) return;
      state.disco = id;
      state.type = "prepaid";
      state.meter = DISCOS[id].saved;
      state.verified = false;
      state.verifying = false;
      $("meterError").hidden = true;
      renderAll();
      $("meterNumber").value = spaced(state.meter);
      verify();
    });
  });

  $("meterNumber").addEventListener("input", (event) => {
    setMeter(event.target.value);
    event.target.value = spaced(state.meter);
  });

  $("meterNumber").addEventListener("keydown", (event) => {
    if (event.key === "Enter") verify();
  });

  $("amount").addEventListener("input", (event) => {
    setAmount(event.target.value);
    event.target.value = state.amount ? nf.format(state.amount) : "";
  });

  $("verifyBtn").addEventListener("click", verify);

  $("verifiedChange").addEventListener("click", () => {
    state.verified = false;
    $("meterError").hidden = true;
    renderVerified();
    renderDiscos();
    $("meterNumber").focus();
  });

  $("meterHelp").addEventListener("click", () => {
    showToast(`Find your ${type().meterLabel.toLowerCase()} on the meter or your last bill.`);
  });

  $("continueBtn").addEventListener("click", openModal);
  $("proceedBtn").addEventListener("click", openPin);
  $("backToReview").addEventListener("click", () => {
    $("pinStep").hidden = true;
    $("reviewStep").hidden = false;
  });
  $("closeModal").addEventListener("click", closeModal);
  $("closePin").addEventListener("click", closeModal);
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

  $("supportBtn").addEventListener("click", () => {
    showToast("Support chat isn't wired in this mockup.");
  });

  $("fundWallet").addEventListener("click", () => {
    showToast("Wallet funding isn't wired in this mockup.");
  });

  document.querySelectorAll("[data-retry]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.disco = "aedc";
      state.type = "prepaid";
      state.meter = "03418890213";
      state.amount = 5000;
      state.verified = false;
      state.verifying = false;
      $("meterError").hidden = true;
      clearFundsError();
      renderAll();
      document.querySelector(".buy").scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("AEDC prepaid payment restored. Verify to retry.");
    });
  });

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
  });

  renderAll();
})();
