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
      message: "أسعار التأمين الإجباري المسجلة لدينا. تأكد من الجهة المختصة قبل السداد.",
      heading: "التأمين الإجباري",
      rows: [
        ["موتر", "77,908", "25,000"],
        ["ملاكي", "142,835", "45,000"],
        ["ركشة / تكتك", "84,953", "37,000 – 38,000"],
        ["أمجاد", "115,155", "50,000"],
        ["تاكسي", "142,835", "40,000"]
      ],
      note: "الأسعار بالجنيه السوداني. السعر السابق معروض للمقارنة فقط."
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
    serviceDetails.innerHTML =
      '<section class="service-detail-panel"><h2>' + page.heading + '</h2><div class="price-list">' +
      page.rows.map(row =>
        '<div class="price-row"><strong>' + row[0] + '</strong><span class="price-current">' + row[1] + ' <small>جنيه</small></span>' +
        (row[2] ? '<span class="price-old">السابق: ' + row[2] + '</span>' : '') + '</div>'
      ).join("") +
      '</div></section><p class="service-disclaimer">' + page.note + '</p>' +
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

  // Always land on the offers feed.
  showOffers();
})();