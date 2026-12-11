# الملهلب — سوق العروض السوداني

موقع عربي RTL مناسب للهاتف لعرض السيارات والمواتر والركشات والهواتف والعروض الأخرى.

## البنية الحالية

- الواجهة: HTML / CSS / JavaScript ثابتة.
- الاستضافة: Vercel، مرتبطة بمستودع `jwan-delivery/Auto-market-web`.
- قاعدة البيانات والمصادقة: Supabase project `abzimlfpjypnwtodeigc`.
- الجداول: `profiles`, `listings`, `listing_contacts`, `saved_searches`.
- الصور: Supabase Storage bucket `listing-images`، حتى 8MB للصورة.
- البحث الذكي: Vercel Function في `api/smart-search.js`، يتطلب متغيراً سرياً باسم `GEMINI_API_KEY`.

## طريقة عمل الإعلانات

1. الإعلانات الجديدة تُحفظ بحالة `draft`.
2. مدير الملهلب يراجع البيانات والصور من لوحة الإدارة.
3. النشر يتم يدوياً بالضغط على «نشر».
4. يمكن إخفاء الإعلان أو تحديده كمباع أو حذفه.
5. أرقام الملاك والملاحظات الداخلية تحفظ في `listing_contacts` ولا تظهر ضمن بيانات الإعلان العامة.
6. زر التواصل يستدعي الدالة المحدودة `get_listing_contact` ولا يقرأ جدول أرقام الملاك مباشرة.

## إعدادات لازمة قبل الإطلاق

### حساب المدير

1. افتح الموقع وأنشئ حساباً بالبريد وكلمة المرور.
2. أكّد البريد إذا طلب Supabase ذلك.
3. من Supabase SQL Editor شغّل الأمر التالي بعد استبدال البريد ببريد الحساب الذي أنشأته:

```sql
insert into public.profiles (id, display_name, role)
select id, 'الملهلب', 'admin'
from auth.users
where email = 'YOUR_EMAIL@example.com'
on conflict (id) do update set role = 'admin';
```

4. سجّل الخروج ثم الدخول من جديد لتظهر لوحة الإدارة.

### البحث الذكي Gemini

أضف متغيراً مشفراً في Vercel Project Settings → Environment Variables:

- Name: `GEMINI_API_KEY`
- Value: مفتاح Google AI Studio الخاص بالمشروع
- Targets: Preview وProduction

لا تضع المفتاح في ملفات الواجهة أو GitHub، ولا تستخدم مفتاح Supabase service role في المتصفح.

### تسجيل الدخول عبر Google

تسجيل الدخول بالبريد وكلمة المرور متاح في الواجهة. لتفعيل Google OAuth يجب إضافة بيانات Google OAuth في Supabase Authentication → Providers → Google وضبط Redirect URLs قبل إظهار زر Google للمستخدمين.

## ملاحظة عن ملف قاعدة البيانات القديم

ملف `supabase-schema.sql` كان خاصاً بإصدار قديم للسيارات فقط ويشير إلى مشروع Supabase سابق. لا تشغّله على المشروع الجديد. المخطط الحالي موجود بالفعل في مشروع Supabase أعلاه.

## النشر

كل push إلى `main` ينشر نسخة Production تلقائياً. التعديلات الجديدة تُراجع أولاً على فرع `feat/almalhalab-listings-v2` ونسخة Preview قبل دمجها إلى `main`.

الموقع العام: https://almalhalab.vercel.app
