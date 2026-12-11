(() => {
  "use strict";
  const servicePage = document.getElementById("serviceInfoPage");
  const marketPage = document.getElementById("marketPage");
  const serviceTitle = document.getElementById("servicePageTitle");
  const serviceMessage = document.getElementById("servicePageMessage");
  const serviceDetails = document.getElementById("servicePageDetails");
  const WHATSAPP = "249964499266";
  const icon = name => '<svg class="ui-icon" aria-hidden="true"><use href="#i-' + name + '" /></svg>';

  const pricePages = {
    insurance: {
      title: "أسعار التأمين",
      message: "أسعار التأمين الإجباري للمركبات بالجنيه السوداني، مع مقارنة السعر السابق بالسعر الحالي.",
      heading: "التأمين الإجباري — الأسعار بالجنيه السوداني",
      rows: [
        ["موتر", "77,908", "25,000"],
        ["ملاكي", "142,835", "45,000"],
        ["ركشة", "84,953", "37,000"],
        ["تكتك", "84,953", "38,000"],
        ["أمجاد", "115,155", "50,000"],
        ["تاكسي", "142,835", "40,000"],
        ["دفار", "177,687", "170,000"],
        ["حافلة 11 راكب / كريز 14 راكب", "193,941", "80,000"]
      ],
      warning: "تنبيه مهم: أسعار التأمين قابلة للزيادة مع بداية الشهر الجديد. لو ناوي تأمّن، أنجز إجراءاتك بدري؛ التأخير ممكن يحمّلك فرق السعر بعد الزيادة.",
      note: "ملاحظة: نحن مستمرون في العمل بالأسعار القديمة حتى نهاية السنة. الأسعار الموضحة بالجنيه السوداني للمقارنة والمعلومية، والسعر النهائي يُؤكَّد عند إتمام الإجراء لدى الجهة المختصة."
    },
    licensing: {
      title: "أسعار الترخيص",
      message: "رسوم الترخيص المتوفرة لدينا للمركبات في ولاية البحر الأحمر.",
      heading: "رسوم الترخيص — ولاية البحر الأحمر",
      rows: [
        ["موتر", "630"],
        ["ركشة", "750"],
        ["تكتك", "700"]
      ],
      renewalRows: [
        ["موتر", "580"],
        ["ركشة", "680"],
        ["تكتك", "650"]
      ],
      note: "ملاحظة: نحن مستمرون في العمل بالأسعار القديمة حتى نهاية السنة. الرسوم الموضحة خاصة بولاية البحر الأحمر، وقد تختلف رسوم الترخيص من ولاية إلى أخرى. للاستفسار عن بقية أنواع المركبات أو الولايات، راسلنا عبر واتساب."
    }
  };

  // Scroll reveal for cards and service panels.
  const motionObserver = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("motion-visible");
            motionObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" })
    : null;

  function watchMotion(root = document) {
    const selectors = "#listings .listing-card, .feed-title, .service-info-card, .service-detail-panel, .service-warning-panel, .price-row";
    const nodes = root.querySelectorAll ? root.querySelectorAll(selectors) : [];
    nodes.forEach(node => {
      if (node.classList.contains("motion-ready") || node.closest("[hidden]")) return;
      node.classList.add("motion-ready");
      if (motionObserver) motionObserver.observe(node);
      else node.classList.add("motion-visible");
    });
  }

  watchMotion();
  if ("MutationObserver" in window) {
    const motionMutations = new MutationObserver(() => watchMotion());
    const marketRoot = document.getElementById("marketPage");
    const serviceRoot = document.getElementById("serviceInfoPage");
    if (marketRoot) motionMutations.observe(marketRoot, { childList: true, subtree: true });
    if (serviceRoot) motionMutations.observe(serviceRoot, { childList: true, subtree: true });
  }

  function activateMenu(kind) {
    document.querySelectorAll("[data-menu-page]").forEach(button => {
      button.classList.toggle("is-active", button.dataset.menuPage === kind);
      if (button.dataset.menuPage === kind) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
  }

  function showOffers() {
    servicePage.hidden = true;
    marketPage.hidden = false;
    document.body.classList.remove("service-active");
    document.body.classList.add("market-active");
    activateMenu("offers");
    window.scrollTo({ top: 0, behavior: "smooth" });
    watchMotion();
  }

  function buildRequestForm(kind) {
    const isInsurance = kind === "insurance";
    const service = isInsurance ? "التأمين" : "الترخيص";
    const requestTitle = isInsurance ? "عايز تأمّن شنو؟" : "عايز ترخّص شنو؟";
    const vehicles = isInsurance
      ? ["موتر", "ركشة", "تكتك", "ملاكي", "أمجاد", "تاكسي", "دفار", "حافلة", "أخرى"]
      : ["موتر", "ركشة", "تكتك", "ملاكي", "أمجاد", "تاكسي", "دفار", "حافلة", "أخرى"];
    const statuses = isInsurance
      ? [["جديد", "تأمين جديد"], ["تمديد", "تمديد تأمين"]]
      : [["وارد", "ترخيص وارد"], ["تجديد", "تجديد ترخيص"]];
    return '<section class="service-detail-panel service-request-panel">' +
      '<button type="button" class="primary service-request-toggle" aria-expanded="false" aria-controls="serviceRequestForm">' + icon("send") + ' ' +
      icon("send") + ' ' + requestTitle + '</button>' +
      '<p>اضغط الزر، اختار نوع المركبة وحالتها، وبعدها اضغط «تم» لإرسال طلبك للملهلب عبر واتساب.</p>' +
      '<form id="serviceRequestForm" data-service-request="' + kind + '" hidden>' +
      '<label for="requestVehicle">نوع المركبة</label>' +
      '<select id="requestVehicle" name="vehicle" required><option value="">اختار نوع المركبة</option>' +
      vehicles.map(v => '<option value="' + v + '">' + v + '</option>').join("") +
      '</select>' +
      '<label for="requestStatus">نوع الإجراء</label>' +
      '<select id="requestStatus" name="status" required><option value="">اختار الإجراء</option>' +
      statuses.map(s => '<option value="' + s[0] + '">' + s[1] + '</option>').join("") +
      '</select>' +
      '<button type="submit" class="primary">تم — أرسل الطلب عبر واتساب</button>' +
      '</form></section>';
  }

  function showPricePage(kind) {
    const page = pricePages[kind];
    if (!page) return;
    marketPage.hidden = false;
    servicePage.hidden = false;
    document.body.classList.add("market-active", "service-active");
    serviceTitle.textContent = page.title;
    serviceMessage.textContent = page.message;

    const warning = page.warning
      ? '<section class="service-warning-panel"><strong>' + icon("clock") + ' تنبيه قبل زيادة الأسعار</strong><p>' + page.warning + '</p></section>'
      : "";
    const contact = kind === "insurance"
      ? '<section class="service-detail-panel"><h2>' + icon("shield") + ' مزايا التأمين مع الملهلب</h2><ul class="service-benefit-list">' +
        '<li><span class="benefit-icon">' + icon("camera") + '</span><span>ما ضروري تجينا المكتب؛ أرسل لينا صورة شهادة البحث (الإستيكر) عبر واتساب ونبدأ نتابع ليك الإجراءات.</span></li>' +
        '<li><span class="benefit-icon">' + icon("image") + '</span><span>حتى لو شهادة البحث ضاعت، أرسل لينا الصورة المتوفرة عندك ونفيدك بالإجراء المناسب.</span></li>' +
        '<li><span class="benefit-icon">' + icon("file") + '</span><span>بعد إكمال التأمين بنرسل ليك الوثيقة PDF أو صورة واضحة، مختومة وموثقة.</span></li>' +
        '<li><span class="benefit-icon">' + icon("printer") + '</span><span>تقدر تطبع وثيقة التأمين ملونة عند الحاجة من المرور.</span></li>' +
        '<li><span class="benefit-icon">' + icon("badge") + '</span><span>ممكن نساعدك في التأمين حتى قبل اكتمال ترخيص المركبة، حسب حالتها.</span></li>' +
        '<li><span class="benefit-icon">' + icon("globe") + '</span><span>التأمين ساري في جميع ولايات السودان.</span></li>' +
        '</ul><div class="home-safety-actions">' +
        '<a class="contact-link primary" href="https://wa.me/' + WHATSAPP + '" target="_blank" rel="noopener noreferrer">' + icon("whatsapp") + ' واتساب الملهلب 0964499266</a>' +
        '<a class="contact-link" href="https://chat.whatsapp.com/Jn6tIFizfHKKDwKx1Nxlpf" target="_blank" rel="noopener noreferrer">' + icon("whatsapp") + ' انضم لقروب الملهلب</a>' +
        '</div></section>'
      : '<section class="service-detail-panel"><h2>' + icon("file") + ' ملاحظات الترخيص</h2><ul class="service-benefit-list">' +
        '<li>الرسوم المعروضة تخص ولاية البحر الأحمر فقط.</li>' +
        '<li>الرسوم في الولايات الأخرى قد تختلف؛ أرسل اسم الولاية ونوع المركبة للاستفسار.</li>' +
        '<li>يمكنك اختيار وارد أو تجديد وإرسال طلبك مباشرة عبر واتساب.</li>' +
        '</ul><div class="home-safety-actions">' +
        '<a class="contact-link primary" href="https://wa.me/' + WHATSAPP + '" target="_blank" rel="noopener noreferrer">' + icon("whatsapp") + ' واتساب الملهلب 0964499266</a>' +
        '</div></section>';

    serviceDetails.innerHTML =
      warning +
      buildRequestForm(kind) +
      '<section class="service-detail-panel"><h2>' + page.heading + '</h2><div class="price-list">' +
      (kind === "licensing" ? '<h3 class="service-subheading">' + icon("file") + 'الترخيص الجديد</h3>' : '') + page.rows.map(row =>
        '<div class="price-row"><span class="vehicle-icon">' + icon(row[0] === "موتر" ? "bike" : "car") + '</span><strong>' + row[0] + '</strong><span class="price-current">' + row[1] + ' <small>جنيه</small></span>' +
        (row[2] ? '<span class="price-old">السعر السابق: ' + row[2] + ' جنيه</span>' : '') + '</div>'
      ).join("") +
      (page.renewalRows ? '<h3 class="service-subheading">' + icon("clock") + 'تجديد الترخيص</h3>' + page.renewalRows.map(row =>
        '<div class="price-row"><span class="vehicle-icon">' + icon(row[0] === "موتر" ? "bike" : "car") + '</span><strong>' + row[0] + '</strong><span class="price-current">' + row[1] + ' <small>جنيه</small></span></div>'
      ).join("") : '') +
      '</div></section>' + contact +
      '<p class="service-disclaimer">' + page.note + '</p>' +
      '<button type="button" class="primary" data-show-offers>' + icon("back") + ' العودة للعروض</button>';

    serviceDetails.hidden = false;
    activateMenu(kind);
    window.scrollTo({ top: 0, behavior: "smooth" });
    watchMotion();
  }

  document.querySelectorAll("[data-menu-page]").forEach(button => {
    button.addEventListener("click", () => {
      const kind = button.dataset.menuPage;
      if (kind === "offers") showOffers();
      else showPricePage(kind);
    });
  });

  document.addEventListener("click", event => {
    if (event.target.closest("[data-show-offers]")) {
      showOffers();
      return;
    }
    const toggle = event.target.closest(".service-request-toggle");
    if (toggle) {
      const form = toggle.parentElement.querySelector("[data-service-request]");
      const open = form.hidden;
      form.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open
        ? (form.dataset.serviceRequest === "insurance" ? "إخفاء طلب التأمين" : "إخفاء طلب الترخيص")
        : (form.dataset.serviceRequest === "insurance" ? icon("send") + " عايز تأمّن شنو؟" : icon("send") + " عايز ترخّص شنو؟");
    }
  });

  document.addEventListener("submit", event => {
    const form = event.target.closest("[data-service-request]");
    if (!form) return;
    event.preventDefault();
    const vehicle = form.elements.vehicle.value;
    const status = form.elements.status.value;
    if (!vehicle || !status) {
      form.reportValidity();
      return;
    }
    const isInsurance = form.dataset.serviceRequest === "insurance";
    const service = isInsurance ? "التأمين" : "الترخيص";
    const action = isInsurance
      ? (status === "جديد" ? "تأمين جديد" : "تجديد التأمين")
      : (status === "وارد" ? "ترخيص وارد" : "تجديد الترخيص");
    const message = "السلام عليكم، من طرف الملهلب.\nعايز أستفسر عن خدمة " + service +
      ".\nنوع المركبة: " + vehicle + ".\nالإجراء: " + action +
      (isInsurance ? "." : ".\nالولاية: أرجو تأكيد الرسوم حسب الولاية.") +
      "\nيرجى إفادتي بالإجراءات والتكلفة.";
    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  });

  // Always land on the offers feed.
  showOffers();
})();
