(function () {
  "use strict";

  /* --------------------------------------------------------------------------
     Security, Anti-Bot & Anti-Scraping Deterrents
     -------------------------------------------------------------------------- */
  const pageLoadedAt = Date.now();
  const SUBMIT_COOLDOWN_MS = 30000;
  let lastSubmitAt = 0;

  // Disable right-click context menu on page content (allow inside form inputs)
  document.addEventListener("contextmenu", function (e) {
    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
    if (tag !== "input" && tag !== "textarea") {
      e.preventDefault();
    }
  });

  // Deter common DevTools, view-source, and save-page keyboard shortcuts
  document.addEventListener("keydown", function (e) {
    const key = (e.key || "").toUpperCase();
    const isCtrlOrMeta = e.ctrlKey || e.metaKey;
    if (
      e.key === "F12" ||
      (isCtrlOrMeta && e.shiftKey && (key === "I" || key === "J" || key === "C")) ||
      (isCtrlOrMeta && (key === "U" || key === "S"))
    ) {
      e.preventDefault();
    }
  });

  // Prevent image dragging
  document.addEventListener("dragstart", function (e) {
    if (e.target && e.target.tagName && e.target.tagName.toLowerCase() === "img") {
      e.preventDefault();
    }
  });

  function sanitizeText(value, maxLen) {
    if (typeof value !== "string") return "";
    // Remove ASCII control chars and angle brackets to harden against injection
    const cleaned = value.replace(/[\u0000-\u001F\u007F<>]/g, " ").trim();
    return cleaned.slice(0, maxLen);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  function isValidPhone(phone) {
    const digits = phone.replace(/\D/g, "");
    return digits.length >= 7 && digits.length <= 15;
  }

  function setFieldError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) return;
    if (message) {
      inputEl.classList.add("invalid");
      inputEl.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
    } else {
      inputEl.classList.remove("invalid");
      inputEl.removeAttribute("aria-invalid");
      errorEl.textContent = "";
    }
  }

  /* --------------------------------------------------------------------------
     DOM References
     -------------------------------------------------------------------------- */
  const header = document.getElementById("siteHeader");
  const scrollProgress = document.getElementById("scrollProgress");
  const backToTop = document.getElementById("backToTop");
  const mobileToggle = document.getElementById("mobileToggle");
  const mainNav = document.getElementById("mainNav");
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll("main section[id]");

  /* --------------------------------------------------------------------------
     Scroll Effects: Progress Bar, Sticky Header, Back-to-Top, Active Nav
     -------------------------------------------------------------------------- */
  let ticking = false;

  function updateOnScroll() {
    const scrollY = window.scrollY || window.pageYOffset;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;

    if (scrollProgress) {
      scrollProgress.style.width = progress.toFixed(2) + "%";
    }

    if (header) {
      header.classList.toggle("scrolled", scrollY > 16);
    }

    if (backToTop) {
      backToTop.hidden = scrollY < 420;
    }

    // Highlight active section in navigation
    let currentId = "home";
    sections.forEach(function (sec) {
      const top = sec.offsetTop - 130;
      if (scrollY >= top) {
        currentId = sec.getAttribute("id");
      }
    });

    navLinks.forEach(function (link) {
      const href = link.getAttribute("href");
      link.classList.toggle("active", href === "#" + currentId);
    });

    ticking = false;
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
      }
    },
    { passive: true }
  );

  if (backToTop) {
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* --------------------------------------------------------------------------
     Mobile Navigation Drawer
     -------------------------------------------------------------------------- */
  function closeMobileNav() {
    if (!mainNav || !mobileToggle) return;
    mainNav.classList.remove("open");
    mobileToggle.setAttribute("aria-expanded", "false");
  }

  if (mobileToggle && mainNav) {
    mobileToggle.addEventListener("click", function () {
      const isOpen = mainNav.classList.toggle("open");
      mobileToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.forEach(function (link) {
      link.addEventListener("click", closeMobileNav);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mainNav.classList.contains("open")) {
        closeMobileNav();
        mobileToggle.focus();
      }
    });

    // Close drawer when tapping/clicking anywhere outside the menu
    document.addEventListener("click", function (e) {
      if (
        mainNav.classList.contains("open") &&
        !mainNav.contains(e.target) &&
        !mobileToggle.contains(e.target)
      ) {
        closeMobileNav();
      }
    });
  }

  /* --------------------------------------------------------------------------
     IntersectionObserver: Reveal Animations & Animated Stat Counters
     -------------------------------------------------------------------------- */
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls = document.querySelectorAll("[data-reveal]");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) {
      el.classList.add("revealed");
    });
  } else {
    // Apply smooth staggered delay to grid sibling cards
    document.querySelectorAll(".treatments-bento-grid, .team-page-grid, .testimonials-cards").forEach(function (grid) {
      const items = grid.querySelectorAll("[data-reveal]");
      items.forEach(function (item, idx) {
        item.style.transitionDelay = Math.min(idx * 80, 320) + "ms";
      });
    });

    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  // Animated Stat Counters
  const statNumbers = document.querySelectorAll(".stat-number[data-target]");

  function animateCounter(el) {
    const target = parseInt(el.getAttribute("data-target"), 10);
    if (isNaN(target)) return;
    if (prefersReducedMotion) {
      el.textContent = String(target);
      return;
    }

    const duration = 1200;
    const start = performance.now();

    function step(now) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(eased * target));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = String(target);
      }
    }

    window.requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window && statNumbers.length > 0) {
    const statsObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    statNumbers.forEach(function (el) {
      statsObserver.observe(el);
    });
  } else {
    statNumbers.forEach(animateCounter);
  }

  /* --------------------------------------------------------------------------
     Treatments Filter Tabs
     -------------------------------------------------------------------------- */
  const filterTabs = document.querySelectorAll(".filter-tab");
  const treatmentCards = document.querySelectorAll(".treatment-card");

  filterTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      const filter = tab.getAttribute("data-filter");

      filterTabs.forEach(function (t) {
        const isActive = t === tab;
        t.classList.toggle("active", isActive);
        t.setAttribute("aria-selected", String(isActive));
      });

      treatmentCards.forEach(function (card) {
        const category = card.getAttribute("data-category");
        const show = filter === "all" || category === filter;
        card.classList.toggle("is-hidden", !show);
      });
    });
  });

  /* --------------------------------------------------------------------------
     Quick-Book Buttons (Treatments & Medical Team -> Appointment Form)
     -------------------------------------------------------------------------- */
  const aptSection = document.getElementById("appointment");
  const aptTreatmentSelect = document.getElementById("aptTreatment");
  const aptDoctorSelect = document.getElementById("aptDoctor");

  function scrollToAppointment() {
    if (aptSection) {
      aptSection.scrollIntoView({ behavior: "smooth" });
    }
  }

  document.querySelectorAll(".book-treatment-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const treatment = btn.getAttribute("data-treatment");
      if (aptTreatmentSelect && treatment) {
        aptTreatmentSelect.value = treatment;
        scrollToAppointment();
      } else if (treatment) {
        window.location.href = "/contact-us/?treatment=" + encodeURIComponent(treatment) + "#appointment";
      }
    });
  });

  document.querySelectorAll(".book-doctor-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const doctor = btn.getAttribute("data-doctor");
      if (aptDoctorSelect && doctor) {
        aptDoctorSelect.value = doctor;
        scrollToAppointment();
      } else if (doctor) {
        window.location.href = "/contact-us/?doctor=" + encodeURIComponent(doctor) + "#appointment";
      }
    });
  });

  // Pre-fill treatment or doctor from query params on contact.html
  if (aptTreatmentSelect || aptDoctorSelect) {
    const params = new URLSearchParams(window.location.search);
    const qTreatment = sanitizeText(params.get("treatment") || "", 60);
    const qDoctor = sanitizeText(params.get("doctor") || "", 60);
    if (aptTreatmentSelect && qTreatment) {
      aptTreatmentSelect.value = qTreatment;
    }
    if (aptDoctorSelect && qDoctor) {
      aptDoctorSelect.value = qDoctor;
    }
  }

  /* --------------------------------------------------------------------------
     Book Appointment Form (Secure Validation & Time Slot Picker)
     -------------------------------------------------------------------------- */
  const aptForm = document.getElementById("appointmentForm");
  const aptDateInput = document.getElementById("aptDate");
  const aptTimeInput = document.getElementById("aptTime");
  const timeSlotButtons = document.querySelectorAll(".time-slot");
  const aptSuccessCard = document.getElementById("aptSuccessCard");
  const aptSuccessSummary = document.getElementById("aptSuccessSummary");
  const aptResetBtn = document.getElementById("aptResetBtn");

  // Restrict appointment date to today or future
  if (aptDateInput) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    aptDateInput.setAttribute("min", yyyy + "-" + mm + "-" + dd);
  }

  timeSlotButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      timeSlotButtons.forEach(function (b) {
        b.classList.remove("selected");
      });
      btn.classList.add("selected");
      if (aptTimeInput) {
        aptTimeInput.value = btn.getAttribute("data-time") || "";
      }
      setFieldError(aptTimeInput, document.getElementById("errAptTime"), "");
    });
  });

  let aptSubmitting = false;

  if (aptForm) {
    aptForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (aptSubmitting) return;

      // Honeypot check
      const hp = document.getElementById("aptWebsite");
      if (hp && hp.value.trim() !== "") return;

      // Bot timing & cooldown rate-limit check
      const now = Date.now();
      if (now - pageLoadedAt < 2000) return;
      if (now - lastSubmitAt < SUBMIT_COOLDOWN_MS) {
        setFieldError(
          document.getElementById("aptNotes"),
          document.getElementById("errAptTime"),
          "Please wait 30 seconds before submitting another request."
        );
        return;
      }

      const nameEl = document.getElementById("aptName");
      const phoneEl = document.getElementById("aptPhone");
      const emailEl = document.getElementById("aptEmail");
      const dateEl = document.getElementById("aptDate");
      const treatmentEl = document.getElementById("aptTreatment");
      const doctorEl = document.getElementById("aptDoctor");
      const notesEl = document.getElementById("aptNotes");

      const name = sanitizeText(nameEl ? nameEl.value : "", 80);
      const phone = sanitizeText(phoneEl ? phoneEl.value : "", 24);
      const email = sanitizeText(emailEl ? emailEl.value : "", 120);
      const date = sanitizeText(dateEl ? dateEl.value : "", 20);
      const treatment = sanitizeText(treatmentEl ? treatmentEl.value : "", 60);
      const doctor = sanitizeText(doctorEl ? doctorEl.value : "", 60);
      const time = sanitizeText(aptTimeInput ? aptTimeInput.value : "", 20);
      sanitizeText(notesEl ? notesEl.value : "", 400);

      let valid = true;

      if (name.length < 2) {
        setFieldError(nameEl, document.getElementById("errAptName"), "Please enter your full name.");
        valid = false;
      } else {
        setFieldError(nameEl, document.getElementById("errAptName"), "");
      }

      if (!isValidPhone(phone)) {
        setFieldError(phoneEl, document.getElementById("errAptPhone"), "Please enter a valid phone number.");
        valid = false;
      } else {
        setFieldError(phoneEl, document.getElementById("errAptPhone"), "");
      }

      if (!isValidEmail(email)) {
        setFieldError(emailEl, document.getElementById("errAptEmail"), "Please enter a valid email address.");
        valid = false;
      } else {
        setFieldError(emailEl, document.getElementById("errAptEmail"), "");
      }

      if (!date) {
        setFieldError(dateEl, document.getElementById("errAptDate"), "Please choose a preferred date.");
        valid = false;
      } else {
        setFieldError(dateEl, document.getElementById("errAptDate"), "");
      }

      if (!treatment) {
        setFieldError(treatmentEl, document.getElementById("errAptTreatment"), "Please select a treatment.");
        valid = false;
      } else {
        setFieldError(treatmentEl, document.getElementById("errAptTreatment"), "");
      }

      if (!time) {
        setFieldError(aptTimeInput, document.getElementById("errAptTime"), "Please pick a time slot.");
        valid = false;
      } else {
        setFieldError(aptTimeInput, document.getElementById("errAptTime"), "");
      }

      if (!valid) return;

      aptSubmitting = true;
      lastSubmitAt = Date.now();

      // Safe textContent rendering (prevents XSS)
      if (aptSuccessSummary) {
        aptSuccessSummary.textContent =
          "Thank you, " +
          name +
          ". Your request for " +
          treatment +
          " with " +
          doctor +
          " on " +
          date +
          " at " +
          time +
          " has been logged. Our clinic coordinator will confirm via " +
          phone +
          ".";
      }

      aptForm.hidden = true;
      if (aptSuccessCard) {
        aptSuccessCard.hidden = false;
      }

      aptSubmitting = false;
    });
  }

  if (aptResetBtn && aptForm && aptSuccessCard) {
    aptResetBtn.addEventListener("click", function () {
      aptForm.reset();
      timeSlotButtons.forEach(function (b) {
        b.classList.remove("selected");
      });
      if (aptTimeInput) aptTimeInput.value = "";
      aptSuccessCard.hidden = true;
      aptForm.hidden = false;
    });
  }

  /* --------------------------------------------------------------------------
     Contact Us Form (Secure Validation)
     -------------------------------------------------------------------------- */
  const contactForm = document.getElementById("contactForm");
  const cntFeedback = document.getElementById("cntFeedback");
  let cntSubmitting = false;

  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (cntSubmitting) return;

      const hp = document.getElementById("cntWebsite");
      if (hp && hp.value.trim() !== "") return;

      const nameEl = document.getElementById("cntName");
      const emailEl = document.getElementById("cntEmail");
      const msgEl = document.getElementById("cntMessage");

      const name = sanitizeText(nameEl ? nameEl.value : "", 80);
      const email = sanitizeText(emailEl ? emailEl.value : "", 120);
      const message = sanitizeText(msgEl ? msgEl.value : "", 600);

      let valid = true;

      if (name.length < 2) {
        setFieldError(nameEl, document.getElementById("errCntName"), "Please enter your name.");
        valid = false;
      } else {
        setFieldError(nameEl, document.getElementById("errCntName"), "");
      }

      if (!isValidEmail(email)) {
        setFieldError(emailEl, document.getElementById("errCntEmail"), "Please enter a valid email address.");
        valid = false;
      } else {
        setFieldError(emailEl, document.getElementById("errCntEmail"), "");
      }

      if (message.length < 10) {
        setFieldError(msgEl, document.getElementById("errCntMessage"), "Please enter a message (at least 10 characters).");
        valid = false;
      } else {
        setFieldError(msgEl, document.getElementById("errCntMessage"), "");
      }

      if (!valid) return;

      cntSubmitting = true;

      if (cntFeedback) {
        cntFeedback.textContent = "Thank you, " + name + "! Your message has been sent to our clinic team.";
        cntFeedback.hidden = false;
      }

      contactForm.reset();
      cntSubmitting = false;
    });
  }

  // Initial scroll state check
  updateOnScroll();

  /* --------------------------------------------------------------------------
     FAQ Accordion (About & Treatments Pages)
     -------------------------------------------------------------------------- */
  document.querySelectorAll(".faq-question").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const item = btn.closest(".faq-item");
      const answer = item ? item.querySelector(".faq-answer") : null;
      if (!item || !answer) return;
      const isOpen = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(isOpen));
      answer.hidden = !isOpen;
    });
  });
})();
