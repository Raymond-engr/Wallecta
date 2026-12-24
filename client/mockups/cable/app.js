/* Cable subscription mockup — sample data + interactions (no build step). */
(() => {
  const PROVIDERS = {
    dstv: {
      name: "DStv",
      label: "Smartcard / IUC number",
      placeholder: "7029 384 756",
      help: "Your DStv smartcard number is 10 digits and is printed on the decoder.",
      meta: "Active · renews Aug 28",
      plans: [
        { id: "padi", name: "Padi", meta: "65+ channels", price: 4400 },
        { id: "yanga", name: "Yanga", meta: "75+ channels", price: 6000 },
        { id: "confam", name: "Confam", meta: "90+ channels", price: 11000 },
        { id: "compact", name: "Compact", meta: "115+ channels", price: 19000, popular: true },
        { id: "compact-plus", name: "Compact Plus", meta: "135+ channels", price: 30000 },
        { id: "premium", name: "Premium", meta: "165+ channels", price: 44500 }
      ]
    },
    gotv: {
      name: "GOtv",
      label: "Smartcard / IUC number",
      placeholder: "7030 112 458",
      help: "Your GOtv IUC number is 10 digits and is printed on the decoder.",
      meta: "Active · renews Sep 02",
      plans: [
        { id: "smallie", name: "Smallie", meta: "48+ channels", price: 1900 },
        { id: "jinja", name: "Jinja", meta: "68+ channels", price: 3900 },
        { id: "jolli", name: "Jolli", meta: "85+ channels", price: 5700, popular: true },
        { id: "max", name: "Max", meta: "105+ channels", price: 8500 },
        { id: "supa", name: "Supa", meta: "125+ channels", price: 11400 },
        { id: "supa-plus", name: "Supa Plus", meta: "145+ channels", price: 15700 }
      ]
    },
    startimes: {
      name: "StarTimes",
      label: "Smartcard number",
      placeholder: "9033 847 561",
      help: "Your StarTimes smartcard number is 10 digits and is printed on the decoder.",
      meta: "Active · renews Sep 12",
      plans: [
        { id: "nova", name: "Nova", meta: "35+ channels", price: 1900 },
        { id: "basic", name: "Basic", meta: "60+ channels", price: 3700 },
        { id: "smart", name: "Smart", meta: "80+ channels", price: 4900 },
        { id: "classic", name: "Classic", meta: "95+ channels", price: 5500, popular: true },
        { id: "super", name: "Super", meta: "110+ channels", price: 9000 }
      ]
    },
    showmax: {
      name: "Showmax",
      label: "Showmax account number",
      placeholder: "5520 884 190",
      help: "Find your account number under Account settings in the Showmax app.",
      meta: "Active · renews Sep 12",
      plans: [
        { id: "entertainment", name: "Entertainment", meta: "Series & movies · 1 device", price: 3200, popular: true },
        { id: "premier-league", name: "Premier League", meta: "All football · Mobile", price: 4500 },
        { id: "full", name: "Full", meta: "Everything · 4 devices", price: 6500 }
      ]
    }
  };

  const SAVED = {
    dstv: "7029384756",
    gotv: "7030112458",
    startimes: "9033847561"
  };

  const WALLET_BALANCE = 204678.33;
  const WRONG_PIN = "0000";
  const MAX_PIN_ATTEMPTS = 5;
  const PIN_LOCK_MS = 30 * 60 * 1000;

  const nf = new Intl.NumberFormat("en-NG");
  const money = (value) => "₦" + nf.format(Math.round(value));
  const digits = (value) => value.replace(/\D/g, "").slice(0, 10);
  const spaced = (value) =>
    digits(value).replace(/(\d{4})(\d{0,3})(\d{0,3})/, (_, a, b, c) =>
      [a, b, c].filter(Boolean).join(" ")
    );

  const state = {
    provider: "dstv",
    planId: "compact",
    months: 1,
    smartcard: "7029384756",
    verified: true,
    verifying: false,
    pin: "",
    pinAttempts: 0,
    pinLockedUntil: 0
  };

  const $ = (id) => document.getElementById(id);
  const provider = () => PROVIDERS[state.provider];
  const plan = () => provider().plans.find((p) => p.id === state.planId) || provider().plans[0];
  const total = () => Math.round(plan().price * state.months);
  const durationLabel = () => (state.months === 1 ? "1 month" : `${state.months} months`);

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
    const amount = total();
    if (amount <= WALLET_BALANCE) {
      clearFundsError();
      return false;
    }
    $("fundsShortfall").textContent = money(amount - WALLET_BALANCE);
    $("fundsAlert").hidden = false;
    return true;
  }

  /* ---------- rendering ---------- */

  function renderProviders() {
    document.querySelectorAll("[data-provider]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.provider === state.provider));
    });
    document.querySelectorAll("[data-saved]").forEach((chip) => {
      chip.setAttribute(
        "aria-pressed",
        String(state.verified && chip.dataset.saved === state.provider)
      );
    });
  }

  function renderPlans() {
    const grid = $("planGrid");
    grid.innerHTML = provider()
      .plans.map((p) => {
        const active = p.id === state.planId;
        return `
          <button class="plan" type="button" data-plan="${p.id}" aria-pressed="${active}">
            <span class="plan-top">
              <span class="plan-name">${p.name}</span>
              <span class="radio" aria-hidden="true"></span>
            </span>
            <span class="plan-meta">${p.meta}</span>
            <span class="plan-price-row">
              <span class="plan-price">${money(p.price)}</span>
              <span class="plan-per">/month</span>
            </span>
            ${p.popular ? '<span class="badge-popular">Most popular</span>' : ""}
          </button>`;
      })
      .join("");
  }

  function renderDuration() {
    document.querySelectorAll("[data-months]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.months) === state.months));
    });
  }

  function renderSummary() {
    const selected = plan();
    $("sumPlan").textContent = `${provider().name} ${selected.name}`;
    $("sumCard").textContent = spaced(state.smartcard) || "Not provided";
    $("sumDuration").textContent = durationLabel();
    $("sumTotal").textContent = money(total());
    $("ctaPrice").textContent = money(total());
    $("modalTotal").textContent = money(total());
    $("pinTotal").textContent = money(total());
    $("payAmount").textContent = money(total());
    $("modalProvider").textContent = provider().name;
    $("modalPlan").textContent = selected.name;
    $("modalCard").textContent = spaced(state.smartcard) || "—";
    $("modalDuration").textContent = durationLabel();
    $("pinPlan").textContent = `${provider().name} ${selected.name}`;
    $("pinCard").textContent = spaced(state.smartcard) || "—";
  }

  function renderLabel() {
    $("smartLabel").innerHTML = '<span class="step">2</span> ' + provider().label;
    $("smartcard").placeholder = provider().placeholder;
    $("smartHint").textContent = provider().help;
  }

  function renderVerified() {
    $("verifiedPanel").hidden = !state.verified;
    if (state.verified) {
      $("verifiedName").textContent = "ADEYEMI OLUWASEUN";
      $("verifiedMeta").textContent = provider().meta;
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
    const input = $("smartcard");
    if (document.activeElement !== input) input.value = spaced(state.smartcard);
  }

  function renderAll() {
    renderProviders();
    renderPlans();
    renderDuration();
    renderSummary();
    renderLabel();
    renderVerified();
    renderInput();
  }

  /* ---------- actions ---------- */

  function setProvider(id) {
    if (!PROVIDERS[id] || id === state.provider) return;
    state.provider = id;
    state.planId = (PROVIDERS[id].plans.find((p) => p.popular) || PROVIDERS[id].plans[0]).id;
    state.smartcard = "";
    state.verified = false;
    $("smartError").hidden = true;
    clearFundsError();
    renderAll();
  }

  function setSmartcard(value) {
    state.smartcard = digits(value);
    state.verified = false;
    $("smartError").hidden = true;
    renderSummary();
    renderVerified();
    renderProviders();
  }

  function verify() {
    const input = $("smartcard");
    const value = digits(input.value);
    state.smartcard = value;

    if (value.length < 10) {
      $("smartError").textContent = "Enter a valid 10-digit number to verify.";
      $("smartError").hidden = false;
      input.focus();
      return;
    }

    $("smartError").hidden = true;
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
      renderProviders();
      showToast(`Smartcard verified for ${provider().name}.`);
    }, 650);
  }

  function openModal() {
    if (!state.verified) {
      $("smartError").textContent = "Verify your smartcard number before continuing.";
      $("smartError").hidden = false;
      $("smartcard").focus();
      showToast("Verify your smartcard to continue.", "error");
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
    showToast(`${provider().name} ${plan().name} renewed successfully for ${durationLabel()}.`);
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
    btn.addEventListener("click", () => setProvider(btn.dataset.provider));
  });

  $("planGrid").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-plan]");
    if (!btn) return;
    state.planId = btn.dataset.plan;
    clearFundsError();
    renderPlans();
    renderSummary();
  });

  document.querySelectorAll("[data-months]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.months = Number(btn.dataset.months);
      clearFundsError();
      renderDuration();
      renderSummary();
    });
  });

  document.querySelectorAll("[data-saved]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const id = chip.dataset.saved;
      if (id !== state.provider) {
        state.provider = id;
        state.planId = (PROVIDERS[id].plans.find((p) => p.popular) || PROVIDERS[id].plans[0]).id;
      }
      state.smartcard = SAVED[id];
      state.verified = false;
      state.verifying = false;
      $("smartError").hidden = true;
      renderAll();
      $("smartcard").value = spaced(state.smartcard);
      verify();
    });
  });

  $("smartcard").addEventListener("input", (event) => {
    setSmartcard(event.target.value);
    event.target.value = spaced(state.smartcard);
  });

  $("smartcard").addEventListener("keydown", (event) => {
    if (event.key === "Enter") verify();
  });

  $("verifyBtn").addEventListener("click", verify);

  $("verifiedChange").addEventListener("click", () => {
    state.verified = false;
    $("smartError").hidden = true;
    renderVerified();
    renderProviders();
    $("smartcard").focus();
  });

  $("smartHelp").addEventListener("click", () => {
    showToast("Find your smartcard number on the decoder, its box or the provider app.");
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
      state.provider = "startimes";
      state.planId = "super";
      state.months = 1;
      state.smartcard = SAVED.startimes;
      state.verified = false;
      state.verifying = false;
      $("smartError").hidden = true;
      clearFundsError();
      renderAll();
      document.querySelector(".buy").scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("StarTimes Super restored. Verify to retry.");
    });
  });

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
  });

  renderAll();
})();
