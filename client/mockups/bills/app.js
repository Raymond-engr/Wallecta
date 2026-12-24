(() => {
  const toast = document.getElementById("toast");
  const toastText = document.getElementById("toastText");
  let toastTimer;

  function showToast(message) {
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }

  const supportBtn = document.getElementById("supportBtn");
  if (supportBtn) {
    supportBtn.addEventListener("click", () => {
      showToast("Support chat opens here in the live app.");
    });
  }

  const aliases = {
    electricity: "electricity",
    betting: "betting",
    tv: "tv-cable",
    cable: "tv-cable",
    "tv-cable": "tv-cable",
    exam: "exam-pins",
    "exam-pins": "exam-pins",
    international: "international-airtime",
    intl: "international-airtime",
    "international-airtime": "international-airtime",
  };

  const requested = new URLSearchParams(window.location.search).get("category");
  if (requested) {
    const category = aliases[requested.toLowerCase()];
    const card = category
      ? Array.from(document.querySelectorAll(".service-card")).find(
          (item) => item.dataset.category === category
        )
      : null;
    if (card) {
      window.location.replace(card.getAttribute("href"));
      return;
    }
  }

  const retryBtn = document.getElementById("retryBtn");
  const retryModal = document.getElementById("retryModal");
  const closeRetryBtn = document.getElementById("closeRetry");
  const confirmRetry = document.getElementById("confirmRetry");
  let retryTrigger = null;

  function openRetry() {
    retryTrigger = document.activeElement;
    retryModal.hidden = false;
    document.body.style.overflow = "hidden";
    const sheet = retryModal.querySelector(".sheet");
    if (sheet) sheet.scrollTop = 0;
    if (closeRetryBtn) closeRetryBtn.focus();
  }

  function closeRetryModal() {
    retryModal.hidden = true;
    document.body.style.overflow = "";
    if (retryTrigger && typeof retryTrigger.focus === "function") {
      retryTrigger.focus();
    }
  }

  if (retryBtn && retryModal) {
    retryBtn.addEventListener("click", openRetry);

    if (closeRetryBtn) {
      closeRetryBtn.addEventListener("click", closeRetryModal);
    }

    retryModal.addEventListener("click", (event) => {
      if (event.target === retryModal) closeRetryModal();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !retryModal.hidden) closeRetryModal();
    });

    if (confirmRetry) {
      confirmRetry.addEventListener("click", () => {
        window.location.href = "./international-airtime.html";
      });
    }
  }
})();
