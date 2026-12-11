(() => {
  "use strict";
  const servicePage = document.getElementById("serviceInfoPage");
  const marketPage = document.getElementById("marketPage");
  const serviceTitle = document.getElementById("servicePageTitle");
  const serviceMessage = document.getElementById("servicePageMessage");
  const serviceDetails = document.getElementById("servicePageDetails");

  const pricePages = {
    insurance: {
      title: "أسعار التأمين",
      message: "قارن السعر السابق بالسعر الحالي، وخليك عارف إن الأسعار الجديدة متوقع تزيد مع بداية الشهر الجديد.",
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
      warning: "تنبيه مهم: أسعار التأمين قابلة للزيادة مع بداية الشهر الجديد. لو ناوي تأمّن، ما تأجل إجراءاتك لآخر لحظة — الما لحق قبل بداية الشهر الجديد، ممكن يدفع الفرق من جيبه! أنجز إجراءاتك بدري.",
      note: "الأسعار الحالية والسابقة بالجنيه السوداني، وهي للمعلومية والمقارنة. السعر النهائي يُؤكَّد عند إتمام الإجراء لدى الجهة المختصة."
    },
    licensing: {
      title: "أسعار الترخيص",
      message: "رسوم الترخيص المسجلة لدينا حسب نوع المركبة.",
      heading: "رسوم الترخيص",
      rows: [
        ["موتر", "630"],
        ["ركشة", "750"],
        ["تكتك", "700"]
      ],
      note: "الرسوم بالجنيه السوداني. تأكد من الرسوم النهائية لدى الجهة المختصة."
    }
  };

  function activateMenu(kind) {
    document.querySelectorAll("[data-menu-page]").forEach(button => {
      button.classList.toggle("is-active", button.dataset.menuPage === kind);
      if (button.dataset.menuPage === kind) button.setAttribute("aria-current","page");
      else button.removeAttribute("aria-current");
    });
  }

  function showOffers() {
    servicePage.hidden = true;
    marketPage.hidden = false;
    document.body.classList.remove("service-active");
    document.body.classList.add("market-active");
    activateMenu("offers");
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function showPricePage(kind) {
    const page = pricePages[kind];
    if (!page) return;
    marketPage.hidden = false;
    servicePage.hidden = false;
    document.body.classList.add("market-active","service-active");
    serviceTitle.textContent = page.title;
    serviceMessage.textContent = page.message;
    const warning = page.warning
      ? '<section class="service-warning-panel"><strong>⚠️ تنبيه قبل زيادة الأسعار</strong><p>' + page.warning + '</p></section>'
      : '';
    const serviceLabel = kind === "insurance" ? "تأمين" : "ترخيص";
    const requestTitle = kind === "insurance" ? "عايز تأمّن شنو؟" : "عايز ترخّص شنو؟";
    const vehicleOptions = kind === "insurance"
      ? ["موتر","ركشة","تكتك","ملاكي","أمجاد","تاكسي","دفار","حافلة","أخرى"]
      : ["موتر","ركشة","تكتك","ملاكي","أمجاد","تاكسي","دفار","حافلة","أخرى"];
    const requestForm = '<section class="service-detail-panel service-request-panel"><h2>📩 ' + requestTitle + '</h2><p>اختار نوع المركبة وحالتها، وحنفتح ليك واتساب برسالة جاهزة للملهلب.</p><form data-service-request="' + kind + '"><label for="requestVehicle">نوع المركبة</label><select id="requestVehicle" name="vehicle" required><option value="">اختار نوع المركبة</option>' + vehicleOptions.map(v => '<option value="' + v + '">' + v + '</option>').join('') + '</select><label for="requestStatus">حالة المركبة</label><select id="requestStatus" name="status" required><option value="">اختار الحالة</option><option value="وارد">وارد</option><option value="تجديد">تجديد</option></select><button type="submit" class="primary">تم — أرسل الطلب عبر واتساب</button></form></section>';
    const contact = kind === "insurance"
      ? '<section class="service-detail-panel"><h2>الملهلب معاك لحدي ما تكمّل</h2><ul><li>استخراج وتجديد التأمين ومساعدتك في الإجراءات.</li><li>خدمة التأمين عن بُعد عبر واتساب.</li><li>أرخص الأسعار في السوق، وأسعارنا فرقة لأننا عارفين الوضع والظروف — ربنا يصلح حال البلاد والعباد.</li><li>اسألنا عن السعر والإجراء المناسب لمركبتك قبل ما تتحرك.</li></ul><div class="home-safety-actions"><a class="contact-link primary" href="https://wa.me/24964499266" target="_blank" rel="noopener noreferrer">واتساب الملهلب 0964499266</a><a class="contact-link" href="https://chat.whatsapp.com/Jn6tIFizfHKKDwKx1Nxlpf" target="_blank" rel="noopener noreferrer">انضم لقروب الملهلب</a></div></section>'
      : '';
    serviceDetails.innerHTML =
      warning +
      requestForm +
      '<section class="service-detail-panel"><h2>' + page.heading + '</h2><div class="price-list">' +
      page.rows.map(row =>
        '<div class="price-row"><strong>' + row[0] + '</strong><span class="price-current">' + row[1] + ' <small>جنيه</small></span>' +
        (row[2] ? '<span class="price-old">السعر السابق: ' + row[2] + ' جنيه</span>' : '') + '</div>'
      ).join("") +
      '</div></section>' + contact +
      '<p class="service-disclaimer">' + page.note + '</p>' +
      '<button type="button" class="primary" data-show-offers>العودة للعروض</button>';
    serviceDetails.hidden = false;
    activateMenu(kind);
    window.scrollTo({top:0,behavior:"smooth"});
  }

  document.querySelectorAll("[data-menu-page]").forEach(button => {
    button.addEventListener("click", () => {
      const kind = button.dataset.menuPage;
      if (kind === "offers") showOffers();
      else showPricePage(kind);
    });
  });
  document.addEventListener("click",event => {
    if (event.target.closest("[data-show-offers]")) showOffers();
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
    const service = form.dataset.serviceRequest === "insurance" ? "التأمين" : "الترخيص";
    const message = "السلام عليكم، من طرف الملهلب.\nعايز أستفسر عن خدمة " + service + ".\nنوع المركبة: " + vehicle + ".\nالحالة: " + status + ".\nيرجى إفادتي بالإجراءات والتكلفة.";
    window.open("https://wa.me/24964499266?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  });

  // Always land on the offers feed.
  showOffers();
})();