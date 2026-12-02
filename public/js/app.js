document.addEventListener("DOMContentLoaded", () => {
  // Connect quote form to Fastify API
  const quoteForm = document.getElementById("quote-form");
  if (quoteForm) {
    quoteForm.addEventListener("submit", async e => {
      e.preventDefault();
      const submitBtn = quoteForm.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.innerHTML : "Submit";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML =
          '<span class="inline-flex items-center gap-2"><svg class="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg> Scheduling...</span>';
      }

      const formData = {
        fullName: document.getElementById("full-name")?.value || "",
        phone: document.getElementById("phone-number")?.value || "",
        email: document.getElementById("email-address")?.value || undefined,
        location: document.getElementById("site-location")?.value || "Coimbatore",
        serviceType: document.getElementById("service-type")?.value || "Interior Painting",
        paintableAreaSqFt: Number(document.getElementById("approx-area")?.value) || 1500,
        preferredDate:
          document.getElementById("preferred-date")?.value ||
          new Date().toISOString().split("T")[0],
        notes: document.getElementById("project-notes")?.value || ""
      };

      try {
        const response = await fetch("/api/v1/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData)
        });
        const result = await response.json();
        console.log("Lead booked:", result);
      } catch (err) {
        console.warn("API submission notice:", err);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
        }
      }
    });
  }

  // Initialize Lucide Icons
  if (window.lucide) {
    lucide.createIcons();
  }

  // Set current year in footer
  document.getElementById("current-year").textContent = new Date().getFullYear();

  // Mobile Menu Toggle
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  mobileMenuBtn.addEventListener("click", () => {
    mobileMenu.classList.toggle("hidden");
  });

  // Close mobile menu when clicking a link
  mobileMenu.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mobileMenu.classList.add("hidden");
    });
  });

  // ==========================================
  // INTERACTIVE COST ESTIMATOR LOGIC
  // ==========================================
  // Realistic INR per sq.ft rate matrix (Material + Labour in Coimbatore/Tiruppur)
  const rateMatrix = {
    interior_repaint: {
      label: "Interior Repainting",
      economy: [14, 17],
      premium: [20, 24],
      luxury: [28, 34]
    },
    fresh_interior: {
      label: "Fresh Interior with Putty",
      economy: [24, 28],
      premium: [30, 36],
      luxury: [38, 45]
    },
    exterior: {
      label: "Exterior Painting",
      economy: [18, 22],
      premium: [25, 30],
      luxury: [34, 42]
    },
    wood_polish: {
      label: "Wood Polish (Melamine / PU)",
      economy: [65, 80],
      premium: [95, 115],
      luxury: [135, 165]
    }
  };

  const tierLabels = {
    economy: "Economy Tier",
    premium: "Premium Tier",
    luxury: "Luxury Tier"
  };

  let currentService = "interior_repaint";
  let currentTier = "premium";

  const sqftInput = document.getElementById("sqft-input");
  const sqftSlider = document.getElementById("sqft-slider");
  const estRateBadge = document.getElementById("est-rate-badge");
  const estTotalDisplay = document.getElementById("est-total-display");
  const estSummaryText = document.getElementById("est-summary-text");
  const applyEstimateBtn = document.getElementById("apply-estimate-btn");

  function formatINR(num) {
    return "₹" + Math.round(num).toLocaleString("en-IN");
  }

  function updateEstimate() {
    let sqft = parseInt(sqftInput.value, 10);
    if (isNaN(sqft) || sqft < 50) sqft = 100;
    if (sqft > 50000) sqft = 50000;

    const serviceData = rateMatrix[currentService];
    const [minRate, maxRate] = serviceData[currentTier];

    const minTotal = sqft * minRate;
    const maxTotal = sqft * maxRate;

    estRateBadge.textContent = `₹${minRate} – ₹${maxRate} / sq.ft`;
    estTotalDisplay.textContent = `${formatINR(minTotal)} – ${formatINR(maxTotal)}`;
    estSummaryText.innerHTML = `For <strong>${sqft.toLocaleString("en-IN")} sq.ft</strong> • ${serviceData.label} • ${tierLabels[currentTier]}`;
  }

  // Sync Slider & Input
  sqftSlider.addEventListener("input", e => {
    sqftInput.value = e.target.value;
    updateEstimate();
  });

  sqftInput.addEventListener("input", e => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) {
      sqftSlider.value = Math.min(Math.max(val, 200), 10000);
    }
    updateEstimate();
  });

  // Service Buttons
  document.querySelectorAll(".service-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".service-btn").forEach(b => {
        b.classList.remove("active", "border-2", "border-terracotta-500", "bg-terracotta-500/15");
        b.classList.add("border", "border-slate-700", "bg-slate-900/60");
      });
      btn.classList.remove("border", "border-slate-700", "bg-slate-900/60");
      btn.classList.add("active", "border-2", "border-terracotta-500", "bg-terracotta-500/15");
      currentService = btn.dataset.service;
      updateEstimate();
    });
  });

  // Tier Buttons
  document.querySelectorAll(".tier-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tier-btn").forEach(b => {
        b.classList.remove("active", "border-2", "border-amber-500", "bg-amber-500/15");
        b.classList.add("border", "border-slate-700", "bg-slate-900/60");
        b.querySelector("div:last-child").classList.replace("text-amber-300", "text-slate-400");
      });
      btn.classList.remove("border", "border-slate-700", "bg-slate-900/60");
      btn.classList.add("active", "border-2", "border-amber-500", "bg-amber-500/15");
      btn.querySelector("div:last-child").classList.replace("text-slate-400", "text-amber-300");
      currentTier = btn.dataset.tier;
      updateEstimate();
    });
  });

  // Transfer Estimator Values to Quote Form
  applyEstimateBtn.addEventListener("click", () => {
    const sqft = sqftInput.value || "1500";
    const serviceLabel = rateMatrix[currentService].label;
    const estText = estTotalDisplay.textContent;

    document.getElementById("client-sqft").value = `${sqft} sq.ft`;
    document.getElementById("client-notes").value =
      `Ballpark estimate generated: ${estText} (${serviceLabel}, ${tierLabels[currentTier]}). Please schedule a free site visit.`;

    // Match dropdown if possible
    const projectSelect = document.getElementById("client-project");
    if (currentService === "fresh_interior") {
      projectSelect.value = "Fresh Interior Painting with 2-Coat Putty";
    } else if (currentService === "wood_polish") {
      projectSelect.value = "Wood Polishing & Restoration (Melamine/PU)";
    } else {
      projectSelect.value = "Interior & Exterior Wall Painting";
    }

    document.getElementById("quote").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      document.getElementById("client-name").focus();
    }, 600);
  });

  // Initialize calculation on load
  updateEstimate();

  // ==========================================
  // QUOTE FORM SUBMISSION & MODAL
  // ==========================================
  const quoteForm = document.getElementById("quote-form");
  const confirmationModal = document.getElementById("confirmation-modal");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const modalSummary = document.getElementById("modal-summary");
  const modalMailtoLink = document.getElementById("modal-mailto-link");

  quoteForm.addEventListener("submit", e => {
    e.preventDefault();

    const name = document.getElementById("client-name").value.trim();
    const phone = document.getElementById("client-phone").value.trim();
    const location = document.getElementById("client-location").value.trim();
    const sqft = document.getElementById("client-sqft").value.trim() || "Not specified";
    const project = document.getElementById("client-project").value;
    const notes = document.getElementById("client-notes").value.trim() || "None";

    // Populate confirmation message
    modalSummary.innerHTML = `Thank you, <strong>${name}</strong>! We have logged your inquiry for <strong>${project}</strong> in <strong>${location}</strong>. Our team will reach out to <strong>${phone}</strong> shortly.`;

    // Construct pre-filled mailto link to info@sricolorscorporation.in
    const subject = encodeURIComponent(`New Painting Quote Request - ${name} (${location})`);
    const body = encodeURIComponent(
      `Hello Sri color corporation,\n\n` +
        `I would like to request a free painting estimate:\n\n` +
        `Name: ${name}\n` +
        `Phone: ${phone}\n` +
        `Location: ${location}\n` +
        `Project Type: ${project}\n` +
        `Approx. Area: ${sqft}\n` +
        `Additional Notes: ${notes}\n`
    );
    modalMailtoLink.href = `mailto:info@sricolorscorporation.in?subject=${subject}&body=${body}`;

    // Show modal
    confirmationModal.classList.remove("hidden");
    confirmationModal.classList.add("flex");
    quoteForm.reset();
  });

  closeModalBtn.addEventListener("click", () => {
    confirmationModal.classList.add("hidden");
    confirmationModal.classList.remove("flex");
  });

  confirmationModal.addEventListener("click", e => {
    if (e.target === confirmationModal) {
      confirmationModal.classList.add("hidden");
      confirmationModal.classList.remove("flex");
    }
  });
});
