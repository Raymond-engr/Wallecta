(() => {
  const COUNTRIES = {
    us: {
      name: "United States",
      dial: "+1",
      symbol: "$",
      prefix: "$",
      rate: 1590,
      placeholder: "(415) 555-0132",
      phone: "4155550132",
      amounts: [5, 10, 20, 50],
      carriers: ["AT&T", "T-Mobile", "Verizon"]
    },
    uk: {
      name: "United Kingdom",
      dial: "+44",
      symbol: "£",
      prefix: "£",
      rate: 2010,
      placeholder: "7700 900123",
      phone: "",
      amounts: [5, 10, 20, 50],
      carriers: ["EE", "O2", "Vodafone"]
    },
    ca: {
      name: "Canada",
      dial: "+1",
      symbol: "C$",
      prefix: "C$",
      rate: 1165,
      placeholder: "(416) 555-0198",
      phone: "",
      amounts: [10, 25, 50, 100],
      carriers: ["Rogers", "Bell", "Telus"]
    },
    ae: {
      name: "UAE",
      dial: "+971",
      symbol: "AED ",
      prefix: "AED",
      rate: 433,
      placeholder: "50 123 4567",
      phone: "",
      amounts: [20, 50, 100, 200],
      carriers: ["Etisalat", "du"]
    }
  };

  const MIN_AMOUNT = 1;
  const MAX_AMOUNT = 1000;
  const WALLET_BALANCE = 204678.33;
  const WRONG_PIN = "0000";
  const MAX_PIN_ATTEMPTS = 5;
  const PIN_LOCK_MS = 30 * 60 * 1000;

  const nf = new Intl.NumberFormat("en-NG");
  const money = (value) => "₦" + nf.format(Math.round(value));

  const state = {
    country: "us",
    carrier: "AT&T",
    phone: "4155550132",
    amount: 10,
    pin: "",
    pinAttempts: 0,
    pinLockedUntil: 0
  };

  const $ = (id) => document.getElementById(id);
  const sheet = document.querySelector(".sheet");
  const country = () => COUNTRIES[state.country];
  const local = (value) => country().symbol + nf.format(value);
  const total = () => Math.round(state.amount * country().rate);
  const digits = (value, max) => value.replace(/\D/g, "").slice(0, max);
  const groupPhone = (value) => {
    if (value.length === 10) return value.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
    if (value.length === 9) return value.replace(/(\d{2})(\d{3})(\d{4})/, "$1 $2 $3");
    if (value.length === 11) return value.replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3");
    if (value.length === 12) return value.replace(/(\d{3})(\d{3})(\d{3})(\d{3})/, "$1 $2 $3 $4");
    return value;
  };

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

  function renderCountries() {
    document.querySelectorAll("[data-country]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.country === state.country));
    });
  }

  function renderCarriers() {
    const row = $("carrierRow");
    row.innerHTML = "";
    country().carriers.forEach((carrier) => {
      const btn = document.createElement("button");
      btn.className = "chip carrier-chip";
      btn.type = "button";
      btn.dataset.carrier = carrier;
      btn.textContent = carrier;
      row.appendChild(btn);
    });
    renderCarrierState();
  }

  function renderCarrierState() {
    document.querySelectorAll("[data-carrier]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.carrier === state.carrier));
    });
  }

  function renderChips() {
    const row = $("amountChips");
    row.innerHTML = "";
    country().amounts.forEach((amount) => {
      const btn = document.createElement("button");
      btn.className = "amount-chip";
      btn.type = "button";
      btn.dataset.amount = String(amount);
      btn.textContent = local(amount);
      row.appendChild(btn);
    });
    renderAmountState();
  }

  function renderAmountState() {
    document.querySelectorAll("[data-amount]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.amount) === state.amount));
    });
  }

  function renderAmount() {
    const input = $("amount");
    if (document.activeElement !== input) {
      input.value = state.amount ? nf.format(state.amount) : "";
    }
    input.placeholder = String(country().amounts[1]);
    $("amountPrefix").textContent = country().prefix;
  }

  function renderPhone() {
    const input = $("phone");
    if (document.activeElement !== input) input.value = groupPhone(state.phone);
    input.placeholder = country().placeholder;
  }

  function renderSummary() {
    const c = country();
    const recipient = state.phone ? `${c.dial} ${groupPhone(state.phone)}` : "Not provided";
    const localValue = local(state.amount);
    const rate = `${money(c.rate)} / ${local(1)}`;
    const amount = total();

    $("phoneCountry").textContent = c.name;
    $("dialCode").textContent = c.dial;
    $("carrierHint").textContent = `${c.name} operators`;
    $("rateHint").textContent = `Rate ${rate}`;
    $("amountHint").textContent = `Recipient gets ${localValue} of airtime.`;

    $("sumCountry").textContent = c.name;
    $("sumCarrier").textContent = state.carrier;
    $("sumPhone").textContent = recipient;
    $("sumLocal").textContent = localValue;
    $("sumRate").textContent = rate;
    $("sumTotal").textContent = money(amount);
    $("ctaPrice").textContent = money(amount);

    $("modalCountry").textContent = c.name;
    $("modalCarrier").textContent = state.carrier;
    $("modalPhone").textContent = recipient;
    $("modalLocal").textContent = localValue;
    $("modalRate").textContent = rate;
    $("modalTotal").textContent = money(amount);
    $("pinTotal").textContent = money(amount);
    $("pinLocal").textContent = localValue;
    $("pinPhone").textContent = recipient;
    $("payAmount").textContent = money(amount);
  }

  function renderAll() {
    renderCountries();
    renderCarriers();
    renderChips();
    renderAmount();
    renderPhone();
    renderSummary();
  }

  function setCountry(id) {
    if (!COUNTRIES[id] || id === state.country) return;
    state.country = id;
    state.carrier = COUNTRIES[id].carriers[0];
    state.phone = COUNTRIES[id].phone;
    state.amount = COUNTRIES[id].amounts[0];
    $("phoneError").hidden = true;
    $("amountError").hidden = true;
    clearFundsError();
    renderCountries();
    renderCarriers();
    renderChips();
    renderAmount();
    renderPhone();
    renderSummary();
  }

  function setCarrier(carrier) {
    if (!country().carriers.includes(carrier) || carrier === state.carrier) return;
    state.carrier = carrier;
    renderCarrierState();
    renderSummary();
  }

  function setPhone(value) {
    state.phone = digits(value, 12);
    $("phoneError").hidden = true;
    clearFundsError();
    renderSummary();
  }

  function setAmount(value) {
    state.amount = Number(digits(value, 4));
    $("amountError").hidden = true;
    clearFundsError();
    renderAmountState();
    renderSummary();
  }

  function openModal() {
    if (state.phone.length < 7) {
      $("phoneError").textContent = "Enter a valid recipient number (7–12 digits).";
      $("phoneError").hidden = false;
      $("phone").focus();
      return;
    }
    if (state.amount < MIN_AMOUNT) {
      $("amountError").textContent = `Enter at least ${local(MIN_AMOUNT)} of airtime.`;
      $("amountError").hidden = false;
      $("amount").focus();
      return;
    }
    if (state.amount > MAX_AMOUNT) {
      $("amountError").textContent = `Maximum ${local(MAX_AMOUNT)} per top-up.`;
      $("amountError").hidden = false;
      $("amount").focus();
      return;
    }
    state.pin = "";
    clearFundsError();
    renderSummary();
    renderPin();
    $("pinError").hidden = true;
    $("reviewStep").hidden = false;
    $("pinStep").hidden = true;
    $("modal").hidden = false;
    sheet.setAttribute("aria-labelledby", "sheetTitle");
    sheet.scrollTop = 0;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    $("modal").hidden = true;
    $("reviewStep").hidden = false;
    $("pinStep").hidden = true;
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
    const recipient = `${country().dial} ${groupPhone(state.phone)}`;
    const sent = local(state.amount);
    closeModal();
    showToast(`${recipient} topped up with ${sent}.`);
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

  document.querySelectorAll("[data-country]").forEach((btn) => {
    btn.addEventListener("click", () => setCountry(btn.dataset.country));
  });

  $("carrierRow").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-carrier]");
    if (btn) setCarrier(btn.dataset.carrier);
  });

  $("amountChips").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-amount]");
    if (btn) setAmount(btn.dataset.amount);
  });

  $("phone").addEventListener("input", (event) => {
    setPhone(event.target.value);
    event.target.value = groupPhone(state.phone);
  });

  $("amount").addEventListener("input", (event) => {
    setAmount(event.target.value);
    event.target.value = state.amount ? nf.format(state.amount) : "";
  });

  $("continueBtn").addEventListener("click", openModal);
  $("proceedBtn").addEventListener("click", openPin);
  $("backToReview").addEventListener("click", () => {
    $("pinStep").hidden = true;
    $("reviewStep").hidden = false;
    sheet.setAttribute("aria-labelledby", "sheetTitle");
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

  $("fundWallet").addEventListener("click", () => {
    showToast("Wallet funding isn't wired in this mockup.");
  });

  $("supportBtn").addEventListener("click", () => {
    showToast("Support chat isn't wired in this mockup.");
  });

  document.querySelectorAll("[data-retry]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.country = "ae";
      state.carrier = "du";
      state.phone = "501234567";
      state.amount = 20;
      $("phoneError").hidden = true;
      $("amountError").hidden = true;
      clearFundsError();
      renderCountries();
      renderCarriers();
      renderChips();
      renderAmount();
      renderPhone();
      renderSummary();
      document.querySelector(".buy").scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("UAE du top-up restored. Review and try again.");
    });
  });

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
  });

  renderAll();
})();
