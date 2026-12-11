/* Almalhalab multi-category marketplace */
(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const cfg = window.SUPABASE_CONFIG || {};
  const ready = Boolean(cfg.url && cfg.anonKey && window.supabase);
  const ADMIN_ROUTE = /^\/admin\/?$/.test(window.location.pathname);
  const adminMode = () => ADMIN_ROUTE && STATE.isAdmin;
  const db = ready ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;

  const CATEGORY_LABELS = {
    cars: "سيارات",
    motorcycles: "مواتر",
    rickshaws: "ركشات / تكاتك",
    phones: "هواتف",
    other: "أخرى"
  };
  const STATE = {
    listings: [],
    currentUser: null,
    profile: null,
    isAdmin: false,
    editing: null,
    filterResults: null,
    loading: false
  };

  const escapeHtml = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[ch]);

  const safeUrl = value => {
    try {
      const url = new URL(String(value || ""));
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (_) { return ""; }
  };

  const categoryName = value => CATEGORY_LABELS[value] || "أخرى";

  function toast(message) {
    const node = $("toast");
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { node.hidden = true; }, 4200);
  }

  function status(message) {
    const node = $("statusNote");
    if (node) node.textContent = message;
  }

  function normalizePhone(value) {
    let digits = String(value || "").replace(/\D/g, "");
    if (digits.startsWith("00")) digits = digits.slice(2);
    if (digits.startsWith("0")) digits = "249" + digits.slice(1);
    if (digits.startsWith("9") && digits.length === 9) digits = "249" + digits;
    return digits;
  }

  function currentFilters() {
    return {
      q: ($("search").value || "").trim().toLowerCase(),
      category: $("filterCategory").value || "",
      brand: $("filterBrand").value || "",
      state: $("filterState").value || "",
      year: Number($("filterYear").value || 0)
    };
  }

  function publicListings() {
    return STATE.listings.filter(item => item.status === "published" || item.status === "sold");
  }

  function filteredListings() {
    const f = currentFilters();
    const source = STATE.filterResults || (adminMode() ? STATE.listings : publicListings());
    return source.filter(item => {
      const text = [
        item.listing_number, item.category, item.vehicle_type, item.brand, item.model,
        item.year, item.city, item.state, item.condition, item.description,
        item.color, item.transmission, item.fuel, item.document_type, item.license_state,
        JSON.stringify(item.attributes || {})
      ].join(" ").toLowerCase();
      return (!f.q || text.includes(f.q)) &&
        (!f.category || item.category === f.category) &&
        (!f.brand || String(item.brand || "") === f.brand) &&
        (!f.state || String(item.state || item.city || "") === f.state) &&
        (!f.year || Number(item.year || 0) >= f.year);
    });
  }

  function fillSelect(id, values, firstLabel) {
    const select = $(id);
    const previous = select.value;
    const options = values.filter(Boolean).sort((a,b) => String(a).localeCompare(String(b), "ar"));
    select.innerHTML = '<option value="">' + escapeHtml(firstLabel) + '</option>' +
      options.map(value => '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + '</option>').join("");
    if (options.includes(previous)) select.value = previous;
  }

  function updateFilters() {
    const items = publicListings();
    const categories = [...new Set(items.map(item => item.category))];
    const brands = [...new Set(items.map(item => item.brand).filter(Boolean))];
    const states = [...new Set(items.map(item => item.state || item.city).filter(Boolean))];
    const categorySelect = $("filterCategory");
    const previousCategory = categorySelect.value;
    categorySelect.innerHTML = '<option value="">كل الأنواع</option>' + categories
      .map(value => '<option value="' + escapeHtml(value) + '">' + escapeHtml(categoryName(value)) + '</option>').join("");
    if (categories.includes(previousCategory)) categorySelect.value = previousCategory;
    fillSelect("filterBrand", brands, "كل الماركات");
    fillSelect("filterState", states, "كل المناطق");
  }

  function statusLabel(value) {
    return ({draft:"مسودة",published:"منشور",hidden:"مخفي",sold:"تم البيع"})[value] || value;
  }

  function render() {
    const list = filteredListings();
    $("count").textContent = list.length + " عرض";
    $("empty").hidden = list.length !== 0;
    $("listings").innerHTML = list.map(item => {
      const title = [item.brand, item.model, item.year].filter(Boolean).join(" ");
      const images = Array.isArray(item.image_urls) ? item.image_urls.map(safeUrl).filter(Boolean) : [];
      const gallery = images.length
        ? '<div class="listing-gallery">' + images.map((url,i) => '<img src="' + escapeHtml(url) + '" loading="lazy" alt="' + escapeHtml(title || categoryName(item.category)) + ' - صورة ' + (i+1) + '">').join("") + '</div>'
        : '<div class="listing-placeholder">📦</div>';
      const place = [item.city,item.state].filter(Boolean).join("، ");
      const meta = [
        item.vehicle_type && "النوع: " + item.vehicle_type,
        item.condition && "الحالة: " + item.condition,
        item.document_type && "المستند: " + item.document_type,
        item.license_state && "الترخيص: " + item.license_state,
        item.color && "اللون: " + item.color,
        item.transmission && "القير: " + item.transmission,
        item.fuel && "الوقود: " + item.fuel
      ].filter(Boolean);
      const adminActions = adminMode()
        ? '<div class="listing-admin-actions"><span class="listing-status status-' + escapeHtml(item.status) + '">' + escapeHtml(statusLabel(item.status)) + '</span>' +
          '<button type="button" data-action="edit" data-id="' + escapeHtml(item.id) + '">تعديل</button>' +
          '<button type="button" data-action="contact" data-id="' + escapeHtml(item.id) + '">بيانات المالك</button>' +
          (item.status === "published" ? '<button type="button" data-action="hide" data-id="' + escapeHtml(item.id) + '">إخفاء</button><button type="button" data-action="sold" data-id="' + escapeHtml(item.id) + '">تم البيع</button>' :
          item.status === "draft" || item.status === "hidden" ? '<button type="button" data-action="publish" data-id="' + escapeHtml(item.id) + '">نشر</button>' :
          '<button type="button" data-action="hide" data-id="' + escapeHtml(item.id) + '">إخفاء</button>') +
          '<button type="button" data-action="delete" data-id="' + escapeHtml(item.id) + '">حذف</button></div>' : "";
      const publicActions = item.status === "published"
        ? '<div class="listing-actions"><button class="primary" type="button" data-action="choose" data-id="' + escapeHtml(item.id) + '">اختر</button><button class="quiet-btn" type="button" data-action="buy" data-id="' + escapeHtml(item.id) + '">شراء</button></div>'
        : '<div class="listing-actions"><span class="muted-note">هذا العرض ' + escapeHtml(statusLabel(item.status)) + '</span></div>';
      return '<article class="listing-card" id="listing-' + escapeHtml(item.id) + '">' +
        '<div class="listing-card-top"><span class="listing-category">' + escapeHtml(categoryName(item.category)) + '</span><small>رقم العرض: ' + escapeHtml(item.listing_number) + '</small></div>' +
        gallery +
        '<div class="listing-card-body"><h3>' + escapeHtml(title || item.vehicle_type || categoryName(item.category)) + '</h3>' +
        (place ? '<p class="listing-place">📍 ' + escapeHtml(place) + '</p>' : '') +
        (meta.length ? '<div class="listing-meta">' + meta.map(value => '<span>' + escapeHtml(value) + '</span>').join("") + '</div>' : '') +
        '<p class="listing-description">' + escapeHtml(item.description || "") + '</p>' +
        (safeUrl(item.video_url) ? '<a class="video-link" href="' + escapeHtml(safeUrl(item.video_url)) + '" target="_blank" rel="noopener">▶ مشاهدة فيديو العرض</a>' : '') +
        publicActions + adminActions + '</div></article>';
    }).join("");
  }

  async function loadProfile() {
    STATE.profile = null;
    STATE.isAdmin = false;
    if (!db || !STATE.currentUser) return;
    const {data,error} = await db.from("profiles").select("id,display_name,role").eq("id",STATE.currentUser.id).maybeSingle();
    if (error) {
      console.warn("Profile read failed:", error.message);
      return;
    }
    STATE.profile = data;
    STATE.isAdmin = Boolean(data && data.role === "admin");
  }

  function updateAuthUi() {
    $("adminPanel").hidden = !adminMode();
    if (adminMode()) status("دخلت لوحة الإدارة. العروض الجديدة تُحفظ كمسودات ولا تُنشر إلا بعد مراجعتك.");
  }

  async function refreshListings() {
    if (!db) {
      STATE.listings = [];
      render();
      status("إعداد الاتصال بقاعدة البيانات غير مكتمل.");
      return;
    }
    STATE.loading = true;
    status("جاري تحميل العروض...");
    let query = db.from("listings").select("*").order("created_at", {ascending:false});
    if (!adminMode()) query = query.in("status", ["published","sold"]);
    const {data,error} = await query;
    STATE.loading = false;
    if (error) {
      STATE.listings = [];
      render();
      status("تعذر تحميل العروض: " + error.message);
      return;
    }
    STATE.listings = data || [];
    STATE.filterResults = null;
    updateFilters();
    render();
    status(adminMode() ? "متصل بقاعدة الملهلب. يمكنك مراجعة المسودات وإدارة النشر." : "متصل بقاعدة الملهلب. العروض المنشورة ظاهرة للجميع.");
    updateAuthUi();
  }

  async function applySession(session) {
    STATE.currentUser = session && session.user ? session.user : null;
    await loadProfile();
    updateAuthUi();
    await refreshListings();
  }

  function showAuth() {
    $("authDialog").showModal();
  }

  function updateAuthMode() {
    $("authTitle").textContent = "دخول الإدارة";
    $("authSubmit").textContent = "دخول";

    $("authHint").textContent = "الدخول مخصص لمدير الملهلب عبر هذا المسار فقط.";
  }

  function showListingDialog(item) {
    if (!adminMode()) {
      toast("إضافة وإدارة العروض متاحة لمدير الملهلب فقط.");
      return;
    }
    STATE.editing = item || null;
    const form = $("listingForm");
    form.reset();
    $("listingId").value = item ? item.id : "";
    $("listingFormTitle").textContent = item ? "تعديل العرض " + item.listing_number : "إضافة عرض جديد";
    $("imagePreview").innerHTML = "";
    if (item) {
      const fields = ["category","vehicle_type","brand","model","year","city","state","condition","description","color","transmission","fuel","document_type","license_state","video_url"];
      fields.forEach(name => { if (form.elements[name]) form.elements[name].value = item[name] == null ? "" : item[name]; });
      const imgs = Array.isArray(item.image_urls) ? item.image_urls : [];
      $("imagePreview").innerHTML = imgs.map(url => '<img src="' + escapeHtml(safeUrl(url)) + '" alt="صورة حالية">').join("");
      db.from("listing_contacts").select("owner_phone,additional_phones,internal_notes").eq("listing_id",item.id).maybeSingle()
        .then(({data,error}) => {
          if (!error && data && STATE.editing && STATE.editing.id === item.id) {
            form.elements.owner_phone.value = data.owner_phone || "";
            form.elements.additional_phones.value = Array.isArray(data.additional_phones) ? data.additional_phones.join(", ") : "";
            form.elements.internal_notes.value = data.internal_notes || "";
          }
        });
    }
    $("listingDialog").showModal();
  }

  async function uploadImages(files, listingNumber) {
    const urls = [];
    for (const file of files) {
      if (!file.type || !["image/jpeg","image/png","image/webp","image/avif"].includes(file.type)) {
        throw new Error("صيغة الصورة غير مدعومة.");
      }
      if (file.size > 8 * 1024 * 1024) throw new Error("حجم الصورة أكبر من 8 ميغابايت.");
      const safeName = String(file.name || "photo").replace(/[^a-zA-Z0-9._-]/g,"-").slice(-70);
      const path = STATE.currentUser.id + "/" + listingNumber + "/" + Date.now() + "-" + safeName;
      const {error} = await db.storage.from("listing-images").upload(path,file,{cacheControl:"3600",contentType:file.type,upsert:false});
      if (error) throw error;
      const {data} = db.storage.from("listing-images").getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    return urls;
  }

  async function saveListing(event) {
    event.preventDefault();
    if (!adminMode() || !db || !STATE.currentUser) return toast("يلزم تسجيل الدخول بحساب المدير.");
    const form = $("listingForm");
    const data = new FormData(form);
    const values = Object.fromEntries(data.entries());
    if (!values.category || !values.description || !values.owner_phone) return toast("أكمل نوع العرض والوصف ورقم المالك.");
    const existing = STATE.editing;
    const listingNumber = existing ? existing.listing_number : "MLH-" + Date.now().toString().slice(-9);
    const oldImages = existing && Array.isArray(existing.image_urls) ? existing.image_urls : [];
    const files = Array.from($("imageFiles").files || []);
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const uploaded = await uploadImages(files,listingNumber);
      const record = {
        listing_number:listingNumber,
        category:values.category,
        vehicle_type:values.vehicle_type || null,
        brand:values.brand || null,
        model:values.model || null,
        year:values.year ? Number(values.year) : null,
        city:values.city || null,
        state:values.state || null,
        condition:values.condition || null,
        description:values.description.trim(),
        color:values.color || null,
        transmission:values.transmission || null,
        fuel:values.fuel || null,
        document_type:values.document_type || null,
        license_state:values.license_state || null,
        image_urls:oldImages.concat(uploaded),
        video_url:safeUrl(values.video_url) || null,
        attributes:{},
        status:"draft",
        created_by:STATE.currentUser.id,
        published_at:null,
        updated_at:new Date().toISOString()
      };
      let result;
      if (existing) result = await db.from("listings").update(record).eq("id",existing.id).select("id").single();
      else result = await db.from("listings").insert(record).select("id").single();
      if (result.error) throw result.error;
      const contact = await db.from("listing_contacts").upsert({
        listing_id:result.data.id,
        owner_phone:String(values.owner_phone).trim(),
        additional_phones:String(values.additional_phones || "").split(",").map(value => value.trim()).filter(Boolean).slice(0,5),
        internal_notes:values.internal_notes || null,
        updated_at:new Date().toISOString()
      },{onConflict:"listing_id"});
      if (contact.error) throw contact.error;
      $("listingDialog").close();
      await refreshListings();
      toast("تم حفظ العرض كمسودة. راجعه ثم اضغط نشر.");
    } catch (error) {
      console.error("Save listing failed:",error);
      toast("تعذر حفظ العرض: " + (error.message || "خطأ غير معروف"));
    } finally {
      submit.disabled = false;
    }
  }

  async function setListingStatus(item,statusValue) {
    if (!adminMode() || !item) return;
    const update = {status:statusValue,updated_at:new Date().toISOString()};
    if (statusValue === "published") update.published_at = new Date().toISOString();
    const {error} = await db.from("listings").update(update).eq("id",item.id);
    if (error) return toast("تعذر تغيير حالة العرض: " + error.message);
    await refreshListings();
    toast("تم تحديث حالة العرض إلى: " + statusLabel(statusValue));
  }

  async function deleteListing(item) {
    if (!adminMode() || !item) return;
    if (!confirm("متأكد من حذف العرض " + item.listing_number + "؟")) return;
    const {error} = await db.from("listings").delete().eq("id",item.id);
    if (error) return toast("تعذر حذف العرض: " + error.message);
    await refreshListings();
    toast("تم حذف العرض.");
  }

  function getContactDialog() {
    let dialog = $("contactDialog");
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.id = "contactDialog";
    dialog.className = "dialog glass";
    dialog.innerHTML = '<div class="dialog-top"><div><span class="section-kicker">التواصل مع المالك</span><h2>بيانات التواصل</h2></div><button class="close-btn" type="button" aria-label="إغلاق">×</button></div><div id="contactLinks" class="contact-links"></div>';
    dialog.querySelector(".close-btn").addEventListener("click",() => dialog.close());
    document.body.appendChild(dialog);
    return dialog;
  }

  async function showContact(item) {
    if (!adminMode()) { toast("بيانات المالك متاحة لإدارة الملهلب فقط."); return; }
    const dialog = getContactDialog();
    const links = $("contactLinks");
    links.textContent = "جاري جلب بيانات التواصل...";
    dialog.showModal();
    const {data,error} = await db.rpc("get_listing_contact",{p_listing_id:item.id});
    if (error) {
      links.textContent = "تعذر جلب رقم المالك حالياً. حاول مرة أخرى.";
      return;
    }
    const row = Array.isArray(data) ? data[0] : data;
    const phones = [row && row.owner_phone].concat(row && Array.isArray(row.additional_phones) ? row.additional_phones : [])
      .map(normalizePhone).filter(Boolean);
    if (!phones.length) {
      links.textContent = "لا توجد بيانات تواصل لهذا العرض.";
      return;
    }
    const title = [item.brand,item.model,item.year].filter(Boolean).join(" ") || categoryName(item.category);
    const message = "السلام عليكم، استفسار عن عرض " + title + " رقم " + item.listing_number + " من الملهلب.";
    links.innerHTML = phones.map((phone,index) =>
      '<div class="contact-number"><strong>' + (index === 0 ? "رقم المالك" : "رقم إضافي " + index) + '</strong>' +
      '<a class="primary contact-link" href="https://wa.me/' + escapeHtml(phone) + '?text=' + encodeURIComponent(message) + '" target="_blank" rel="noopener">واتساب</a>' +
      '<a class="quiet-btn contact-link" href="tel:+' + escapeHtml(phone) + '">اتصال</a></div>'
    ).join("");
  }

  async function smartSearch() {
    const query = $("smartQuery").value.trim();
    if (!query) return toast("اكتب وصف الحاجة البتفتش عنها.");
    const button = $("smartSearchBtn");
    const note = $("smartSearchNote");
    button.disabled = true;
    button.textContent = "جاري البحث...";
    note.textContent = "جاري فهم وصفك ومطابقته مع العروض المنشورة...";
    try {
      const candidates = publicListings().slice(0,80).map(item => ({
        id:item.id, listing_number:item.listing_number, category:item.category,
        vehicle_type:item.vehicle_type, brand:item.brand, model:item.model, year:item.year,
        city:item.city, state:item.state, condition:item.condition, description:item.description,
        color:item.color, transmission:item.transmission, fuel:item.fuel, license_state:item.license_state
      }));
      const response = await fetch("/api/smart-search",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({query,candidates})
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر تشغيل البحث الذكي.");
      const ids = Array.isArray(result.ids) ? result.ids : [];
      const byId = new Map(candidates.map(item => [item.id,item]));
      const ordered = ids.map(id => byId.get(id)).filter(Boolean);
      STATE.filterResults = ordered.length ? ordered.map(item => STATE.listings.find(row => row.id === item.id)).filter(Boolean) : [];
      render();
      note.textContent = result.message || ("وجدنا " + ordered.length + " عرض مطابق لوصفك.");
      $("listings").scrollIntoView({behavior:"smooth",block:"start"});
    } catch (error) {
      STATE.filterResults = null;
      render();
      note.textContent = error.message.includes("GEMINI_API_KEY")
        ? "البحث العادي شغال. باقي إضافة مفتاح Gemini في إعدادات Vercel لتفعيل المطابقة الذكية."
        : error.message;
      toast("البحث الذكي غير متاح حالياً. تقدر تستخدم البحث والفلاتر العادية.");
    } finally {
      button.disabled = false;
      button.textContent = "بحث ذكي ✦";
    }
  }

  function setMenuOpen(open) {
    const isOpen = Boolean(open);
    document.body.classList.toggle("menu-open", isOpen);
    const panel = $("sidePanel");
    if (panel) {
      // Keep the drawer position in sync even if another stylesheet or stale
      // mobile layout rule overrides the body class selector.
      panel.style.transform = isOpen ? "translateX(0)" : "translateX(110%)";
      panel.setAttribute("aria-hidden", isOpen ? "false" : "true");
    }
    const backdrop = $("menuBackdrop");
    if (backdrop) backdrop.setAttribute("aria-hidden", isOpen ? "false" : "true");
    const toggle = $("menuToggle");
    if (toggle) {
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      toggle.setAttribute("aria-label", isOpen ? "إغلاق القائمة" : "فتح القائمة");
    }
  }

  // Close on the initial touch/pointer event in capture phase. This avoids
  // losing the close action to mobile click delays or nested event handlers.
  document.addEventListener("pointerdown", event => {
    const target = event.target;
    if (target && target.closest && (target.closest("#closeMenu") || target.closest("#menuBackdrop"))) {
      setMenuOpen(false);
    }
  }, true);

  // Delegate drawer controls so they keep working after page/UI updates.
  document.addEventListener("click", event => {
    if (event.target.closest("#menuToggle")) {
      setMenuOpen(!document.body.classList.contains("menu-open"));
      return;
    }
    if (event.target.closest("#closeMenu") || event.target.closest("#menuBackdrop")) {
      setMenuOpen(false);
      return;
    }
    const panelButton = event.target.closest("#sidePanel button");
    if (panelButton && panelButton.id !== "closeMenu") setMenuOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setMenuOpen(false);
  });

  // Give the vehicle-search drawer close control its own direct handler.
  const closeMenuButton = $("closeMenu");
  if (closeMenuButton) {
    closeMenuButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      setMenuOpen(false);
    });
  }

  $("search").addEventListener("input",() => { STATE.filterResults = null; render(); });
  $("filters").addEventListener("submit",event => { event.preventDefault(); STATE.filterResults = null; render(); });
  $("filters").addEventListener("reset",() => { STATE.filterResults = null; setTimeout(render,0); });
  $("smartSearchBtn").addEventListener("click",smartSearch);
  $("smartQuery").addEventListener("keydown",event => { if (event.key === "Enter") { event.preventDefault(); smartSearch(); } });
  $("newListingBtn").addEventListener("click",() => showListingDialog(null));
  $("listingForm").addEventListener("submit",saveListing);
  $("closeListingDialog").addEventListener("click",() => $("listingDialog").close());
  $("cancelListing").addEventListener("click",() => $("listingDialog").close());
  $("closeAuthDialog").addEventListener("click",() => $("authDialog").close());
  $("authForm").addEventListener("submit",async event => {
    event.preventDefault();
    if (!db) return toast("إعداد Supabase غير مكتمل.");
    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;
    $("authSubmit").disabled = true;
    try {
      const result = await db.auth.signInWithPassword({email,password});
      if (result.error) throw result.error;
      $("authDialog").close();
      await applySession(result.data.session);
      if (ADMIN_ROUTE && !STATE.isAdmin) {
        toast("الحساب ده ما عنده صلاحية إدارة الملهلب.");
        $("authDialog").showModal();
      } else {
        toast(adminMode() ? "مرحباً بك في إدارة الملهلب." : "تم تسجيل الدخول.");
      }
    } catch (error) {
      toast("تعذر تسجيل الدخول: " + error.message);
    } finally {
      $("authSubmit").disabled = false;
    }
  });

  $("imageFiles").addEventListener("change",() => {
    const files = Array.from($("imageFiles").files || []);
    const existing = $("imagePreview").innerHTML;
    const previews = files.map(file => '<span>' + escapeHtml(file.name) + '</span>').join("");
    $("imagePreview").innerHTML = existing + previews;
  });

  document.addEventListener("click",async event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const item = STATE.listings.find(row => row.id === button.dataset.id);
    if (!item) return;
    switch (button.dataset.action) {
      case "edit": showListingDialog(item); break;
      case "publish": await setListingStatus(item,"published"); break;
      case "hide": await setListingStatus(item,"hidden"); break;
      case "sold": await setListingStatus(item,"sold"); break;
      case "delete": await deleteListing(item); break;
      case "contact": if (adminMode()) await showContact(item); else toast("بيانات المالك متاحة لإدارة الملهلب فقط."); break;
      case "choose":
      case "buy": {
        const title = [item.brand,item.model,item.year].filter(Boolean).join(" ") || categoryName(item.category);
        const details = [item.vehicle_type,item.city,item.state,item.condition].filter(Boolean).join("، ");
        const message = "السلام عليكم، داير أستفسر عن العرض: " + title + (details ? "، " + details : "") + "، رقم العرض " + item.listing_number + ".";
        window.open("https://wa.me/249964499266?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
        break;
      }
      case "share": {
        const title = [item.brand,item.model,item.year].filter(Boolean).join(" ") || categoryName(item.category);
        const text = "الملهلب — " + title + "\nرقم العرض: " + item.listing_number + "\n" + location.href;
        try {
          if (navigator.share) await navigator.share({title:"عرض من الملهلب",text});
          else { await navigator.clipboard.writeText(text); toast("تم نسخ تفاصيل العرض."); }
        } catch (err) { if (err.name !== "AbortError") toast("تعذرت المشاركة."); }
        break;
      }
    }
  });

  $("themeBtn").addEventListener("click",() => {
    const current = document.documentElement.dataset.theme;
    const next = current === "dark" ? "" : "dark";
    if (next) document.documentElement.dataset.theme = next;
    else delete document.documentElement.dataset.theme;
    try { localStorage.setItem("almalhalab-theme",next); } catch (_) {}
  });
  try {
    if (localStorage.getItem("almalhalab-theme") === "dark") document.documentElement.dataset.theme = "dark";
  } catch (_) {}

  $("yearNow").textContent = new Date().getFullYear();
  if (!db) {
    status("تعذر تهيئة Supabase. راجع إعداد الاتصال.");
    render();
  } else {
    db.auth.onAuthStateChange((_event,session) => setTimeout(() => { void applySession(session); },0));
    db.auth.getSession().then(({data,error}) => {
      if (error) status("تعذر قراءة جلسة الدخول: " + error.message);
      else {
        void applySession(data.session).then(() => {
          if (ADMIN_ROUTE && !STATE.isAdmin) {
            $("authForm").dataset.mode = "signin";
            updateAuthMode();
            showAuth();
          }
        });
      }
    }).catch(error => status("تعذر الاتصال: " + error.message));
  }
})();
