module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "GEMINI_API_KEY is not configured" });
  }

  const body = req.body || {};
  const query = String(body.query || "").trim().slice(0, 700);
  const candidates = Array.isArray(body.candidates) ? body.candidates.slice(0, 80) : [];
  if (!query || !candidates.length) {
    return res.status(400).json({ error: "اكتب وصف البحث وتأكد من وجود عروض منشورة." });
  }

  const safeCandidates = candidates.map((item) => ({
    id: String(item.id || ""),
    listing_number: String(item.listing_number || ""),
    category: String(item.category || ""),
    vehicle_type: String(item.vehicle_type || ""),
    brand: String(item.brand || ""),
    model: String(item.model || ""),
    year: item.year || null,
    city: String(item.city || ""),
    state: String(item.state || ""),
    condition: String(item.condition || ""),
    description: String(item.description || "").slice(0, 450),
    color: String(item.color || ""),
    transmission: String(item.transmission || ""),
    fuel: String(item.fuel || ""),
    license_state: String(item.license_state || "")
  })).filter((item) => item.id);

  const allowed = new Set(safeCandidates.map((item) => item.id));
  const prompt = [
    "أنت مساعد بحث لسوق الملهلب السوداني.",
    "افهم طلب المستخدم باللهجة السودانية أو العربية، وطابقه مع العروض الموجودة فقط.",
    "راعي المرادفات والأخطاء الإملائية والمعنى، ولا تخترع مواصفات غير موجودة.",
    "رتب النتائج من الأقرب إلى الأبعد. أرجع فقط معرفات العروض الموجودة في القائمة.",
    "أعد JSON صالحاً فقط بالشكل: {\"ids\":[\"id\"],\"message\":\"جملة عربية قصيرة\"}.",
    "لا تذكر أسعاراً ولا تكشف أرقام تواصل.",
    "طلب المستخدم: " + query,
    "العروض المتاحة: " + JSON.stringify(safeCandidates)
  ].join("\n");

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1, maxOutputTokens: 1800 }
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Gemini API returned", response.status, errorBody.slice(0, 500));
      return res.status(502).json({ error: "تعذر على المساعد الذكي إكمال البحث حالياً." });
    }

    const payload = await response.json();
    const text = payload && payload.candidates && payload.candidates[0] &&
      payload.candidates[0].content && payload.candidates[0].content.parts
      ? payload.candidates[0].content.parts.map((part) => part.text || "").join("")
      : "";

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (_) {
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("Invalid model response");
      parsed = JSON.parse(match[0]);
    }

    const ids = Array.isArray(parsed.ids)
      ? [...new Set(parsed.ids.map(String).filter((id) => allowed.has(id)))].slice(0, 40)
      : [];

    return res.status(200).json({
      ids,
      message: String(parsed.message || (ids.length ? "دي أقرب العروض لوصفك." : "ما لقينا عرض مطابق حالياً.")).slice(0, 180)
    });
  } catch (error) {
    console.error("Smart search failed:", error && error.message ? error.message : error);
    return res.status(500).json({ error: "حصل خطأ أثناء البحث الذكي. حاول مرة أخرى." });
  }
}
