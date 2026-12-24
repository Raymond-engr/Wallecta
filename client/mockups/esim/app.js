/* Travel eSIM mockup — sample data + interactions (no build step). */
(() => {
  const DESTINATIONS = {
    usa: {
      name: "United States",
      plans: [
        { gb: "1 GB", days: 7, price: 8500 },
        { gb: "3 GB", days: 15, price: 14000, popular: true },
        { gb: "5 GB", days: 30, price: 21500 },
        { gb: "10 GB", days: 30, price: 36000 }
      ]
    },
    uk: {
      name: "United Kingdom",
      plans: [
        { gb: "1 GB", days: 7, price: 8000 },
        { gb: "3 GB", days: 15, price: 13500, popular: true },
        { gb: "5 GB", days: 30, price: 20500 },
        { gb: "10 GB", days: 30, price: 34500 }
      ]
    },
    uae: {
      name: "UAE",
      plans: [
        { gb: "1 GB", days: 7, price: 9000 },
        { gb: "3 GB", days: 15, price: 15000, popular: true },
        { gb: "5 GB", days: 30, price: 23000 },
        { gb: "10 GB", days: 30, price: 38000 }
      ]
    },
    canada: {
      name: "Canada",
      plans: [
        { gb: "1 GB", days: 7, price: 9500 },
        { gb: "3 GB", days: 15, price: 15500, popular: true },
        { gb: "5 GB", days: 30, price: 24000 },
        { gb: "10 GB", days: 30, price: 39000 }
      ]
    }
  };

  const nf = new Intl.NumberFormat("en-NG");
  const money = (value) => "₦" + nf.format(Math.round(value));

  const WALLET_BALANCE = 204678.33;
  const WRONG_PIN = "0000";
  const MAX_PIN_ATTEMPTS = 5;
  const PIN_LOCK_MS = 30 * 60 * 1000;

  const state = {
    dest: "usa",
    plan: 1,
    email: "vivian.v@gmail.com",
    pin: "",
    pinAttempts: 0,
    pinLockedUntil: 0,
    pinReturn: "review",
    topupDest: "usa",
    topupGb: "3",
    topupPlan: 0
  };

  const $ = (id) => document.getElementById(id);
  const destination = () => DESTINATIONS[state.dest];
  const plan = () => destination().plans[state.plan] || destination().plans[0];
  const planLabel = () => `${plan().gb} · ${plan().days} days`;
  const topupPlan = () =>
    DESTINATIONS[state.topupDest].plans[state.topupPlan] ||
    DESTINATIONS[state.topupDest].plans[0];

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
    const amount = state.pinReturn === "topup" ? topupPlan().price : plan().price;
    if (amount <= WALLET_BALANCE) {
      clearFundsError();
      return false;
    }
    $("fundsShortfall").textContent = money(amount - WALLET_BALANCE);
    $("fundsAlert").hidden = false;
    return true;
  }

  /* ---------- rendering ---------- */

  function renderDestinations() {
    document.querySelectorAll("[data-provider]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.provider === state.dest));
    });
  }

  function renderPlans() {
    $("planGrid").innerHTML = destination()
      .plans.map((p, index) => {
        const active = index === state.plan;
        return `
          <button class="plan" type="button" data-plan="${index}" aria-pressed="${active}">
            <span class="plan-top">
              <span class="plan-name">${p.gb}</span>
              <span class="radio" aria-hidden="true"></span>
            </span>
            <span class="plan-meta">${p.days} days · 4G/5G</span>
            <span class="plan-price-row">
              <span class="plan-price">${money(p.price)}</span>
              <span class="plan-per">one-time</span>
            </span>
            ${p.popular ? '<span class="badge-popular">Most popular</span>' : ""}
          </button>`;
      })
      .join("");
  }

  function renderSummary() {
    $("sumDest").textContent = destination().name;
    $("sumPlan").textContent = planLabel();
    $("sumDelivery").textContent = state.email.trim() || "Not provided";
    $("sumTotal").textContent = money(plan().price);
    $("ctaPrice").textContent = money(plan().price);
    $("modalDest").textContent = destination().name;
    $("modalPlan").textContent = planLabel();
    $("modalDelivery").textContent = state.email.trim() || "—";
    $("modalTotal").textContent = money(plan().price);
    $("payAmount").textContent = money(plan().price);
  }

  function renderEmail() {
    const input = $("email");
    if (document.activeElement !== input) input.value = state.email;
  }

  function renderAll() {
    renderDestinations();
    renderPlans();
    renderSummary();
    renderEmail();
  }

  /* ---------- actions ---------- */

  function setDestination(id) {
    if (!DESTINATIONS[id] || id === state.dest) return;
    state.dest = id;
    state.plan = Math.max(
      0,
      DESTINATIONS[id].plans.findIndex((p) => p.popular)
    );
    clearFundsError();
    renderDestinations();
    renderPlans();
    renderSummary();
  }

  function setPlan(index) {
    state.plan = Number(index);
    clearFundsError();
    renderPlans();
    renderSummary();
  }

  function hideSteps() {
    $("reviewStep").hidden = true;
    $("pinStep").hidden = true;
    $("activationStep").hidden = true;
    $("topupStep").hidden = true;
  }

  function compatConfirmed() {
    return $("compatUnlocked").checked && $("compatEsim").checked;
  }

  function openModal() {
    const email = state.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      $("emailError").textContent = "Enter a valid email to receive your QR code.";
      $("emailError").hidden = false;
      $("email").focus();
      showToast("Add a delivery email to continue.", "error");
      return;
    }
    $("emailError").hidden = true;
    if (!compatConfirmed()) {
      $("compatError").hidden = false;
      ($("compatUnlocked").checked ? $("compatEsim") : $("compatUnlocked")).focus();
      return;
    }
    $("compatError").hidden = true;
    state.email = email;
    state.pin = "";
    state.pinReturn = "review";
    renderSummary();
    hideSteps();
    $("pinError").hidden = true;
    $("reviewStep").hidden = false;
    $("modal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    $("modal").hidden = true;
    document.body.style.overflow = "";
    state.pin = "";
  }

  function openPin() {
    if (state.pinReturn !== "topup" && showFundsError()) {
      $("reviewStep").hidden = false;
      $("pinStep").hidden = true;
      return;
    }
    state.pin = "";
    renderPin();
    renderPinCopy();
    $("pinError").hidden = true;
    hideSteps();
    $("pinStep").hidden = false;
    renderPinLock();
  }

  function renderPinCopy() {
    const box = $("pinCopy");
    if (state.pinReturn === "topup") {
      const d = DESTINATIONS[state.topupDest];
      const p = topupPlan();
      box.innerHTML = `Top up <strong>${d.name}</strong> with <strong>${p.gb}</strong>.<br />Added to your existing eSIM.`;
    } else {
      box.innerHTML = `Buy <strong>${destination().name}</strong> <strong>${plan().gb}</strong> eSIM.<br />QR sent to <strong>${state.email.trim()}</strong>`;
    }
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

  function openTopup(dest, gb) {
    if (!DESTINATIONS[dest]) return;
    state.topupDest = dest;
    state.topupGb = gb || DESTINATIONS[dest].plans[0].gb.replace(/\s*GB$/, "");
    state.topupPlan = 0;
    state.pinReturn = "topup";
    clearFundsError();
    renderTopup();
    hideSteps();
    $("topupStep").hidden = false;
    $("modal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function renderTopup() {
    const d = DESTINATIONS[state.topupDest];
    $("topupSub").textContent = `${d.name} · currently ${state.topupGb} GB`;
    $("topupGrid").innerHTML = d.plans
      .slice(0, 3)
      .map((p, i) => {
        const active = i === state.topupPlan;
        return `
          <button class="plan" type="button" data-topup-plan="${i}" aria-pressed="${active}">
            <span class="plan-top">
              <span class="plan-name">${p.gb}</span>
              <span class="radio" aria-hidden="true"></span>
            </span>
            <span class="plan-meta">Add-on · ${p.days} days</span>
            <span class="plan-price-row">
              <span class="plan-price">${money(p.price)}</span>
              <span class="plan-per">add-on</span>
            </span>
          </button>`;
      })
      .join("");
    $("topupPrice").textContent = money(d.plans[state.topupPlan].price);
  }

  function drawQr(text) {
    const svg = $("qrSvg");
    const size = 25;
    const quiet = 2;
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const rand = () => {
      hash ^= hash << 13;
      hash ^= hash >>> 17;
      hash ^= hash << 5;
      return (hash >>> 0) / 4294967296;
    };
    const cells = new Set();
    const reserved = new Set();
    const reserve = (x0, y0, w, h) => {
      for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) reserved.add(`${x},${y}`);
    };
    const finder = (x0, y0) => {
      reserve(x0 - 1, y0 - 1, 9, 9);
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 7; x++) {
          const on =
            x === 0 || x === 6 || y === 0 || y === 6 ||
            (x >= 2 && x <= 4 && y >= 2 && y <= 4);
          if (on) cells.add(`${x0 + x},${y0 + y}`);
        }
    };
    finder(0, 0);
    finder(size - 7, 0);
    finder(0, size - 7);
    reserve(size - 9, size - 9, 5, 5);
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++) {
        const on = x === 0 || x === 4 || y === 0 || y === 4 || (x === 2 && y === 2);
        if (on) cells.add(`${size - 9 + x},${size - 9 + y}`);
      }
    for (let i = 8; i < size - 8; i++) {
      if (!reserved.has(`${i},6`)) cells.add(`${i},6`);
      if (!reserved.has(`6,${i}`)) cells.add(`6,${i}`);
    }
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (reserved.has(`${x},${y}`)) continue;
        if (x === 6 || y === 6) continue;
        if (rand() > 0.54) cells.add(`${x},${y}`);
      }
    svg.innerHTML =
      `<rect x="0" y="0" width="${size + quiet * 2}" height="${size + quiet * 2}" fill="#fff" />` +
      Array.from(cells)
        .map((key) => {
          const [x, y] = key.split(",").map(Number);
          return `<rect x="${x + quiet}" y="${y + quiet}" width="1" height="1" fill="#06064A" />`;
        })
        .join("");
  }

  function openActivation() {
    const smdp = "rsp.wallecta.com";
    const activationCode = `WLT-${state.dest.toUpperCase()}-${plan().gb.replace(/\s/g, "")}`;
    const lpa = `LPA:1$${smdp}$${activationCode}`;
    let hash = 0;
    for (const char of activationCode) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    const iccid = "8925403" + String(hash % 1e12).padStart(12, "0");
    $("activationPlan").textContent = `${destination().name} · ${planLabel()}`;
    $("activationEmail").textContent = state.email.trim();
    $("lpaCode").textContent = lpa;
    $("smdpCode").textContent = smdp;
    $("activationCode").textContent = activationCode;
    $("iccidCode").textContent = iccid;
    drawQr(lpa);
    hideSteps();
    $("activationStep").hidden = false;
    $("modal").hidden = false;
    document.body.style.overflow = "hidden";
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
    const wasTopup = state.pinReturn === "topup";
    const destName = wasTopup ? DESTINATIONS[state.topupDest].name : destination().name;
    const gb = wasTopup ? topupPlan().gb : plan().gb;
    closeModal();
    if (wasTopup) {
      showToast(`${destName} eSIM topped up with ${gb}.`);
    } else {
      openActivation();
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

  /* ---------- events ---------- */

  document.querySelectorAll("[data-provider]").forEach((btn) => {
    btn.addEventListener("click", () => setDestination(btn.dataset.provider));
  });

  $("planGrid").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-plan]");
    if (!btn) return;
    setPlan(btn.dataset.plan);
  });

  $("email").addEventListener("input", (event) => {
    state.email = event.target.value;
    $("emailError").hidden = true;
    renderSummary();
  });

  $("continueBtn").addEventListener("click", openModal);
  $("proceedBtn").addEventListener("click", openPin);
  $("backToReview").addEventListener("click", () => {
    $("pinStep").hidden = true;
    if (state.pinReturn === "topup") {
      $("topupStep").hidden = false;
    } else {
      $("reviewStep").hidden = false;
    }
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

  document.querySelectorAll("[data-topup]").forEach((btn) => {
    btn.addEventListener("click", () => openTopup(btn.dataset.topup, btn.dataset.gb));
  });

  $("topupGrid").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-topup-plan]");
    if (!btn) return;
    state.topupPlan = Number(btn.dataset.topupPlan);
    renderTopup();
  });

  $("topupBtn").addEventListener("click", () => {
    state.pinReturn = "topup";
    openPin();
  });

  async function copyField(id, label) {
    try {
      await navigator.clipboard.writeText($(id).textContent);
      showToast(`${label} copied.`);
    } catch {
      showToast("Copy isn't available in this mockup.", "error");
    }
  }

  $("copyLpa").addEventListener("click", () => copyField("lpaCode", "LPA code"));
  $("copySmdp").addEventListener("click", () => copyField("smdpCode", "SM-DP+ address"));
  $("copyActivation").addEventListener("click", () => copyField("activationCode", "Activation code"));
  $("copyIccid").addEventListener("click", () => copyField("iccidCode", "ICCID"));

  $("addIphone").addEventListener("click", () => {
    showToast("One-tap install requires iOS 17.4 or newer. Use the QR or manual details instead.");
  });

  document.querySelectorAll("#compatUnlocked, #compatEsim").forEach((box) => {
    box.addEventListener("change", () => {
      if (compatConfirmed()) $("compatError").hidden = true;
    });
  });

  $("fundWallet").addEventListener("click", () => {
    showToast("Wallet funding isn't wired in this mockup.");
  });

  document.querySelectorAll("[data-retry]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.dest = "uae";
      state.plan = 2;
      clearFundsError();
      renderDestinations();
      renderPlans();
      renderSummary();
      document.querySelector(".buy").scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("UAE 5 GB plan restored. Review and buy again.");
    });
  });

  $("doneBtn").addEventListener("click", closeModal);
  $("closeActivation").addEventListener("click", closeModal);
  $("closeTopup").addEventListener("click", closeModal);

  $("compatBtn").addEventListener("click", () => {
    showToast("Check Settings > General > About for carrier lock, and your phone specs for eSIM support.");
  });

  $("supportBtn").addEventListener("click", () => {
    showToast("Support chat isn't wired in this mockup.");
  });

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
  });

  renderAll();
})();
