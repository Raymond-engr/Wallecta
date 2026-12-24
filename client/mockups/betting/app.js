/* Betting wallet mockup — sample data + interactions (no build step). */
(() => {
  const PLATFORMS = {
    bet9ja: {
      name: "Bet9ja",
      label: "Bet9ja user ID",
      placeholder: "8094 221 330",
      help: "Your Bet9ja user ID is 10 digits and is found on your profile.",
      meta: "Account active · KYC verified",
      holder: "OKONKWO CHINEDU"
    },
    sportybet: {
      name: "SportyBet",
      label: "SportyBet account number",
      placeholder: "9012 445 780",
      help: "Your SportyBet account number is 10 digits and is found in the app profile.",
      meta: "Account active · KYC verified",
      holder: "BALOGUN FATIMA"
    },
    "1xbet": {
      name: "1xBet",
      label: "1xBet client ID",
      placeholder: "7742 118 903",
      help: "Your 1xBet client ID is 10 digits and is shown under My Account.",
      meta: "Account active · Verified",
      holder: "EZE SOMTOCHUKWU"
    },
    betway: {
      name: "Betway",
      label: "Betway account number",
      placeholder: "6620 559 114",
      help: "Your Betway account number is 10 digits and is shown on your profile.",
      meta: "Account active · KYC verified",
      holder: "ADEWALE TOBI"
    }
  };

  const SAVED = {
    bet9ja: "8094221330",
    sportybet: "9012445780"
  };

  const MIN_AMOUNT = 100;
  const MAX_AMOUNT = 500000;
  const WALLET_BALANCE = 204678.33;
  const WRONG_PIN = "0000";
  const MAX_PIN_ATTEMPTS = 5;
  const PIN_LOCK_MS = 30 * 60 * 1000;

  const nf = new Intl.NumberFormat("en-NG");
  const money = (value) => "₦" + nf.format(Math.round(value));
  const digits = (value) => value.replace(/\D/g, "").slice(0, 10);
  const amountDigits = (value) => value.replace(/\D/g, "").slice(0, 7);
  const spaced = (value) =>
    digits(value).replace(/(\d{4})(\d{0,3})(\d{0,3})/, (_, a, b, c) =>
      [a, b, c].filter(Boolean).join(" ")
    );

  const state = {
    platform: "bet9ja",
    account: "8094221330",
    amount: 5000,
    verified: true,
    verifying: false,
    pin: "",
    pinAttempts: 0,
    pinLockedUntil: 0
  };

  const $ = (id) => document.getElementById(id);
  const platform = () => PLATFORMS[state.platform];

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

  function renderPlatforms() {
    document.querySelectorAll("[data-provider]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.provider === state.platform));
    });
    document.querySelectorAll("[data-saved]").forEach((chip) => {
      chip.setAttribute(
        "aria-pressed",
        String(state.verified && chip.dataset.saved === state.platform)
      );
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
    $("sumPlatform").textContent = platform().name;
    $("sumAccount").textContent = spaced(state.account) || "Not provided";
    $("sumTotal").textContent = money(state.amount);
    $("ctaPrice").textContent = money(state.amount);
    $("modalPlatform").textContent = platform().name;
    $("modalAccount").textContent = spaced(state.account) || "—";
    $("modalTotal").textContent = money(state.amount);
    $("pinPlatform").textContent = platform().name;
    $("pinAccount").textContent = spaced(state.account) || "—";
    $("pinTotal").textContent = money(state.amount);
    $("payAmount").textContent = money(state.amount);
  }

  function renderLabel() {
    $("accountLabel").innerHTML = '<span class="step">2</span> ' + platform().label;
    $("accountId").placeholder = platform().placeholder;
    $("accountHint").textContent = platform().help;
  }

  function renderVerified() {
    $("verifiedPanel").hidden = !state.verified;
    if (state.verified) {
      $("verifiedName").textContent = platform().holder;
      $("verifiedMeta").textContent = platform().meta;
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
    const input = $("accountId");
    if (document.activeElement !== input) input.value = spaced(state.account);
  }

  function renderAll() {
    renderPlatforms();
    renderAmount();
    renderSummary();
    renderLabel();
    renderVerified();
    renderInput();
  }

  /* ---------- actions ---------- */

  function setPlatform(id) {
    if (!PLATFORMS[id] || id === state.platform) return;
    state.platform = id;
    state.account = "";
    state.verified = false;
    $("accountError").hidden = true;
    clearFundsError();
    renderAll();
  }

  function setAccount(value) {
    state.account = digits(value);
    state.verified = false;
    $("accountError").hidden = true;
    renderSummary();
    renderVerified();
    renderPlatforms();
  }

  function setAmount(value) {
    state.amount = Number(amountDigits(value));
    $("amountError").hidden = true;
    clearFundsError();
    renderAmount();
    renderSummary();
  }

  function verify() {
    const input = $("accountId");
    const value = digits(input.value);
    state.account = value;

    if (value.length < 10) {
      $("accountError").textContent = "Enter a valid 10-digit account ID to verify.";
      $("accountError").hidden = false;
      input.focus();
      return;
    }

    $("accountError").hidden = true;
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
      renderPlatforms();
      showToast(`Account verified for ${platform().name}.`);
    }, 650);
  }

  function openModal() {
    if (!state.verified) {
      $("accountError").textContent = "Verify your betting account before continuing.";
      $("accountError").hidden = false;
      $("accountId").focus();
      showToast("Verify your account to continue.", "error");
      return;
    }
    if (!state.amount || state.amount < MIN_AMOUNT) {
      $("amountError").textContent = `Enter at least ${money(MIN_AMOUNT)} to fund your wallet.`;
      $("amountError").hidden = false;
      $("amount").focus();
      return;
    }
    if (state.amount > MAX_AMOUNT) {
      $("amountError").textContent = `Maximum ${money(MAX_AMOUNT)} per funding.`;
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
    closeModal();
    showToast(`${platform().name} wallet funded with ${money(state.amount)}.`);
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
    btn.addEventListener("click", () => setPlatform(btn.dataset.provider));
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
      if (id !== state.platform) state.platform = id;
      state.account = SAVED[id];
      state.verified = false;
      state.verifying = false;
      $("accountError").hidden = true;
      renderAll();
      $("accountId").value = spaced(state.account);
      verify();
    });
  });

  $("accountId").addEventListener("input", (event) => {
    setAccount(event.target.value);
    event.target.value = spaced(state.account);
  });

  $("accountId").addEventListener("keydown", (event) => {
    if (event.key === "Enter") verify();
  });

  $("amount").addEventListener("input", (event) => {
    setAmount(event.target.value);
    event.target.value = state.amount ? nf.format(state.amount) : "";
  });

  $("verifyBtn").addEventListener("click", verify);

  $("verifiedChange").addEventListener("click", () => {
    state.verified = false;
    $("accountError").hidden = true;
    renderVerified();
    renderPlatforms();
    $("accountId").focus();
  });

  $("accountHelp").addEventListener("click", () => {
    showToast(`Find your ${platform().name} account ID in the app profile.`);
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
      state.platform = "1xbet";
      state.account = "7742118903";
      state.amount = 2500;
      state.verified = false;
      state.verifying = false;
      $("accountError").hidden = true;
      clearFundsError();
      renderAll();
      document.querySelector(".buy").scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("1xBet funding details restored. Verify to retry.");
    });
  });

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
  });

  renderAll();
})();
