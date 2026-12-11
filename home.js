(() => {
  "use strict";

  const homePage = document.getElementById("homePage");
  const homeFooter = document.getElementById("homeFooter");
  const servicePage = document.getElementById("serviceInfoPage");
  const marketPage = document.getElementById("marketPage");
  const serviceTitle = document.getElementById("servicePageTitle");
  const serviceMessage = document.getElementById("servicePageMessage");
  const serviceDetails = document.getElementById("servicePageDetails");

  function goHome() {
    homePage.hidden = false;
    homeFooter.hidden = false;
    servicePage.hidden = true;
    marketPage.hidden = true;
    document.body.classList.remove("market-active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openCars() {
    homePage.hidden = true;
    homeFooter.hidden = true;
    servicePage.hidden = true;
    marketPage.hidden = false;
    document.body.classList.add("market-active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openFilters() {
    openCars();
    document.body.classList.add("menu-open");
    document.getElementById("sidePanel")?.setAttribute("aria-hidden", "false");
    document.getElementById("menuBackdrop")?.setAttribute("aria-hidden", "false");
    const toggle = document.getElementById("menuToggle");
    toggle?.setAttribute("aria-expanded", "true");
    toggle?.setAttribute("aria-label", "إغلاق القائمة");
  }

  window.AlmalhalabNavigation = { goHome, openMarket: openCars, openFilters, openService: openInfo };

  function openInfo(kind) {
    const pages = {
      insurance: {
        title: "أسعار التأمين",
        message: "تابع أسعار التأمين ومعلومات التغطية قبل ما تتحرك. يجري تجهيز بيانات الأسعار ونشر التحديثات هنا.",
        heading: "قبل ما تختار التأمين",
        points: [
          "اتأكد إن وثيقة التأمين سارية قبل قيادة المركبة.",
          "اسأل عن نوع التغطية وحدودها والاستثناءات؛ كلمة شامل ما معناها إن كل حالة مغطاة.",
          "احتفظ ببيانات الوثيقة وجهة التأمين للرجوع ليها عند الحاجة."
        ]
      },
      licensing: {
        title: "أسعار الترخيص",
        message: "تابع رسوم الترخيص والتجديد ومعلومات الإجراءات. يجري تجهيز بيانات الأسعار ونشر التحديثات هنا.",
        heading: "قبل ما تستخدم عربيتك",
        points: [
          "راجع تاريخ انتهاء الترخيص وجدده قبل انتهاء صلاحيته.",
          "اتأكد من تطابق بيانات المركبة مع مستنداتها.",
          "راجع الرسوم السارية قبل بداية الإجراء."
        ]
      }
    };
    const page = pages[kind];
    if (!page) return;

    homePage.hidden = true;
    homeFooter.hidden = true;
    marketPage.hidden = true;
    servicePage.hidden = false;
    serviceTitle.textContent = page.title;
    serviceMessage.textContent = page.message;
    serviceDetails.innerHTML =
      '<section class="service-detail-panel">' +
        '<h2>' + page.heading + '</h2>' +
        '<ul>' + page.points.map(point => '<li>' + point + '</li>').join('') + '</ul>' +
      '</section>' +
      '<section class="service-warning-panel" role="note">' +
        '<strong>تنبيه مهم للسائقين</strong>' +
        '<p>لو حصل حادث، تأمين الطرف التاني ما بضمن تلقائياً تغطية كل الأضرار. عدم وجود رخصة قيادة سارية أو ترخيص ساري ممكن يأثر على التغطية أو المطالبة، حسب شروط الوثيقة والقواعد المعمول بها.</p>' +
        '<p><strong>وما تدي القاصر مفتاح العربية، حتى لو المشوار قريب.</strong></p>' +
      '</section>' +
      '<p class="service-disclaimer">المعلومات دي للتوعية العامة، والتغطية والإجراءات النهائية بتتحدد حسب وثيقة التأمين والجهة المختصة.</p>';
    serviceDetails.hidden = false;
    document.body.classList.remove("market-active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll("[data-open-market]").forEach(button => {
    button.addEventListener("click", openCars);
  });

  document.querySelectorAll("[data-open-service]").forEach(button => {
    button.addEventListener("click", () => openInfo(button.dataset.openService));
  });

  document.querySelectorAll("[data-go-home]").forEach(button => {
    button.addEventListener("click", goHome);
  });

  // The offers feed is the homepage; the hamburger is the only section navigation.
  document.getElementById("menuToggle")?.addEventListener("click", () => {
    if (!servicePage.hidden) openCars();
  });
  openCars();
  homeFooter.hidden = true;
})();