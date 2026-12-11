/* Almalhalab multi-category marketplace */
(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const icon = name => '<svg class="ui-icon" aria-hidden="true"><use href="#i-' + name + '" /></svg>';
  const cfg = window.SUPABASE_CONFIG || {};
  const ready = Boolean(cfg.url && cfg.anonKey && window.supabase);
  const ADMIN_ROUTE = /^\/admin\/?$/.test(window.location.pathname);
  const adminMode = () => ADMIN_ROUTE && STATE.isAdmin;
  const db = ready ? window.supabase.createClient(cfg.url, cfg.anonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  }) : null;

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
    loading: false,
    deepLinkOpened: false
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

  function currentFilters() { return {}; }

  function publicListings() {
    return STATE.listings.filter(item => item.status === "published" || item.status === "sold");
  }

  function filteredListings() {
    const f = currentFilters();
    const source = STATE.filterResults || (adminMode() ? STATE.listings : publicListings());
    return source.filter(item => {
      return (!f.category || item.category === f.category) &&
        (!f.state || String(item.state || item.city || "") === f.state);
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

  function updateFilters() { }

  function statusLabel(value) {
    return ({draft:"مسودة",published:"منشور",hidden:"مخفي",sold:"تم البيع"})[value] || value;
  }

  function render() {
    const list = filteredListings();
    $("count").textContent = list.length + " عرض";
    $("empty").hidden = list.length !== 0;
    $("listings").innerHTML = list.map(item => {
      const images = Array.isArray(item.image_urls) ? item.image_urls.map(safeUrl).filter(Boolean) : [];
      const gallery = images.length
        ? '<div class="listing-gallery">' + images.map((url,i) => '<img src="' + escapeHtml(url) + '" loading="lazy" alt="صورة العرض ' + (i+1) + '">').join("") + '</div>'
        : "";
      const displayText = String(item.description || "").trim() || [item.model,item.year].filter(Boolean).join(" ");
      const adminActions = adminMode()
        ? '<div class="listing-admin-actions"><span class="listing-status status-' + escapeHtml(item.status) + '">' + escapeHtml(statusLabel(item.status)) + '</span>' +
          '<button type="button" data-action="edit" data-id="' + escapeHtml(item.id) + '">' + icon("edit") + 'تعديل</button>' +
          '<button type="button" data-action="contact" data-id="' + escapeHtml(item.id) + '">' + icon("user") + 'بيانات المالك</button>' +
          (item.status === "published" ? '<button type="button" data-action="hide" data-id="' + escapeHtml(item.id) + '">' + icon("eye-off") + 'إخفاء</button><button type="button" data-action="sold" data-id="' + escapeHtml(item.id) + '">' + icon("check") + 'تم البيع</button>' :
          item.status === "draft" || item.status === "hidden" ? '<button type="button" data-action="publish" data-id="' + escapeHtml(item.id) + '">' + icon("send") + 'نشر</button>' :
          '<button type="button" data-action="hide" data-id="' + escapeHtml(item.id) + '">' + icon("eye-off") + 'إخفاء</button>') +
          '<button type="button" data-action="delete" data-id="' + escapeHtml(item.id) + '">' + icon("trash") + 'حذف</button></div>' : "";
      return '<article class="listing-card" id="listing-' + escapeHtml(item.id) + '">' + gallery +
        '<div class="listing-card-body"><div class="listing-description">' + escapeHtml(displayText) + '</div>' +
        adminActions + '</div></article>';
    }).join("");
  }

  async function runSmartSearch() {
    const input = $("smartSearchInput"), button = $("smartSearchButton"), note = $("smartSearchMessage");
    const query = String(input.value || "").trim();
    if (!query) return toast("اكتب وصف الحاجة الداير تلقاها.");
    const candidates = publicListings().map(item => ({
      id:item.id,
      text:[item.description,item.model,item.year,item.vehicle_type,item.condition,item.color,item.transmission,item.fuel].filter(Boolean).join(" ")
    })).filter(item => item.text.trim()).slice(0,100);
    if (!candidates.length) { note.textContent="ما في عروض منشورة للبحث فيها حالياً."; STATE.filterResults=[]; render(); return; }
    button.disabled=true; note.textContent="جيميني بيفهم وصفك وبدور في العروض...";
    try {
      const response=await fetch("/api/smart-search",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,candidates})});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error || "تعذر البحث حالياً.");
      const ids=new Set(Array.isArray(result.ids)?result.ids.map(String):[]);
      STATE.filterResults=publicListings().filter(item=>ids.has(String(item.id)));
      note.textContent=result.message || (STATE.filterResults.length?"دي العروض الأقرب لوصفك.":"ما لقينا عرض مطابق حالياً.");
      render();
    } catch(error) { note.textContent=error.message || "حصل خطأ أثناء البحث."; STATE.filterResults=null; render(); }
    finally { button.disabled=false; }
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
    openRequestedAdminListing();
  }

  function showAuth() {
    $("authDialog").showModal();
  }

  function updateAuthMode() {
    $("authTitle").textContent = "دخول الإدارة";
    $("authSubmit").textContent = "دخول";

    $("authHint").textContent = "الدخول مخصص لمدير الملهلب عبر هذا المسار فقط.";
  }

  function updateOwnerNetPreview() {
    const form = $("listingForm");
    const output = $("ownerNetPreview");
    if (!form || !output) return;
    const finalRaw = String(form.elements.final_price.value || "").trim();
    const commissionRaw = String(form.elements.commission.value || "").trim();
    if (!finalRaw) {
      output.textContent = "لم يُحدد السعر النهائي بعد";
      return;
    }
    const finalPrice = Number(finalRaw);
    const commission = commissionRaw ? Number(commissionRaw) : 0;
    if (!Number.isFinite(finalPrice) || finalPrice < 0 || !Number.isFinite(commission) || commission < 0) {
      output.textContent = "راجع المبالغ المدخلة";
      return;
    }
    if (commission > finalPrice) {
      output.textContent = "العمولة أكبر من السعر النهائي";
      return;
    }
    output.textContent = (finalPrice - commission).toLocaleString("ar-SD") + " جنيه";
  }

  function openRequestedAdminListing() {
    if (!adminMode() || STATE.deepLinkOpened) return;
    const listingId = new URLSearchParams(window.location.search).get("listing");
    if (!listingId) return;
    const item = STATE.listings.find(row => String(row.id) === String(listingId));
    STATE.deepLinkOpened = true;
    if (item) showListingDialog(item);
    else toast("ما لقينا العرض المطلوب في لوحة الإدارة.");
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
      const fields = ["description","video_url"];
      fields.forEach(name => { if (form.elements[name]) form.elements[name].value = item[name] == null ? "" : item[name]; });
      const imgs = Array.isArray(item.image_urls) ? item.image_urls : [];
      $("imagePreview").innerHTML = imgs.map(url => '<img src="' + escapeHtml(safeUrl(url)) + '" alt="صورة حالية">').join("");
      db.from("listing_contacts").select("owner_phone,additional_phones,internal_notes,final_price,commission").eq("listing_id",item.id).maybeSingle()
        .then(({data,error}) => {
          if (!error && data && STATE.editing && STATE.editing.id === item.id) {
            form.elements.owner_phone.value = data.owner_phone || "";
            form.elements.additional_phones.value = Array.isArray(data.additional_phones) ? data.additional_phones.join(", ") : "";
            form.elements.internal_notes.value = data.internal_notes || "";
            form.elements.final_price.value = data.final_price == null ? "" : data.final_price;
            form.elements.commission.value = data.commission == null ? "" : data.commission;
            updateOwnerNetPreview();
          }
        });
    }
    updateOwnerNetPreview();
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
    if (!values.description || !values.owner_phone) return toast("أدخل نص العرض ورقم المالك.");
    const finalPrice = String(values.final_price || "").trim() === "" ? null : Number(values.final_price);
    const commission = String(values.commission || "").trim() === "" ? null : Number(values.commission);
    if (finalPrice !== null && (!Number.isFinite(finalPrice) || finalPrice < 0)) return toast("أدخل السعر النهائي بصورة صحيحة.");
    if (commission !== null && (!Number.isFinite(commission) || commission < 0)) return toast("أدخل العمولة بصورة صحيحة.");
    if (commission !== null && (finalPrice === null || commission > finalPrice)) return toast("العمولة لازم تكون أقل من أو تساوي السعر النهائي.");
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
        category:"other",
        vehicle_type:null,
        model:null,
        year:null,
        city:null,
        state:null,
        condition:null,
        description:values.description.trim(),
        color:null,
        transmission:null,
        fuel:null,
        document_type:null,
        license_state:null,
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
        final_price:finalPrice,
        commission:commission,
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
    dialog.innerHTML = '<div class="dialog-top"><div><span class="section-kicker">التواصل مع المالك</span><h2>بيانات التواصل</h2></div><button class="close-btn" type="button" aria-label="إغلاق">' + icon("close") + '</button></div><div id="contactLinks" class="contact-links"></div>';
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
    const title = String(item.description || "العرض").slice(0,100);
    const message = "السلام عليكم، استفسار عن عرض " + title + " رقم " + item.listing_number + " من الملهلب.";
    links.innerHTML = phones.map((phone,index) =>
      '<div class="contact-number"><strong>' + (index === 0 ? "رقم المالك" : "رقم إضافي " + index) + '</strong>' +
      '<a class="primary contact-link" href="https://wa.me/' + escapeHtml(phone) + '?text=' + encodeURIComponent(message) + '" target="_blank" rel="noopener">' + icon("whatsapp") + 'واتساب</a>' +
      '<a class="quiet-btn contact-link" href="tel:+' + escapeHtml(phone) + '">' + icon("phone") + 'اتصال</a></div>'
    ).join("");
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
    const menuPage = event.target.closest("[data-menu-page]");
    if (menuPage) {
      const page = menuPage.dataset.menuPage;
      setMenuOpen(false);
      if (page === "offers") window.AlmalhalabNavigation?.openMarket();
      else window.AlmalhalabNavigation?.openService(page);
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

  $("smartSearchForm").addEventListener("submit",event=>{event.preventDefault();void runSmartSearch();});
  $("smartSearchReset").addEventListener("click",()=>{$("smartSearchInput").value="";$("smartSearchMessage").textContent="";STATE.filterResults=null;render();});
    $("newListingBtn").addEventListener("click",() => showListingDialog(null));
  $("listingForm").addEventListener("submit",saveListing);
  $("listingForm").elements.final_price.addEventListener("input",updateOwnerNetPreview);
  $("listingForm").elements.commission.addEventListener("input",updateOwnerNetPreview);
  $("adminLogoutBtn").addEventListener("click",async () => {
    if (!db) return;
    const {error} = await db.auth.signOut();
    if (error) return toast("تعذر تسجيل الخروج: " + error.message);
    STATE.deepLinkOpened = false;
    toast("تم تسجيل الخروج من إدارة الملهلب.");
    showAuth();
  });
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
        const title = String(item.description || ([item.model,item.year].filter(Boolean).join(" ") || categoryName(item.category))).trim().slice(0,90);
        const adminUrl = new URL("/admin", window.location.origin);
        adminUrl.searchParams.set("listing", item.id);
        const message = "السلام عليكم، داير أستفسر عن العرض: " + title +
          "، رقم العرض " + item.listing_number + ".\nرابط مراجعة العرض في لوحة إدارة الملهلب: " + adminUrl.href;
        window.open("https://wa.me/249964499266?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
        break;
      }
      case "share": {
        const title = [item.model,item.year].filter(Boolean).join(" ") || categoryName(item.category);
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
    $("themeBtn").innerHTML = icon(next ? "sun" : "moon");
    try { localStorage.setItem("almalhalab-theme",next); } catch (_) {}
  });
  try {
    if (localStorage.getItem("almalhalab-theme") === "dark") { document.documentElement.dataset.theme = "dark"; $("themeBtn").innerHTML = icon("sun"); }
  } catch (_) {}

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
