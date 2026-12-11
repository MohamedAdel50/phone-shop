# محل الموبايلات - مخزون وبيع

تطبيق ويب بسيط لمحل موبايلات: تسجّل اللي عندك، تدخّل توريد، تبيع، وتعرف مخزونك ومبيعاتك في أي وقت.
شغال من المتصفح على الموبايل أو اللاب، وبيتثبّت على الشاشة الرئيسية زي أي تطبيق.

**التطبيق الشغال:** https://mohamedadel50.github.io/phone-shop/

---

## بالعربي

### بيعمل إيه

- **الأصناف:** اسم، نوع (موبايلات / قطع غيار / إكسسوارات / أخرى)، موديل، كود أو IMEI، سعر شراء، سعر بيع، كمية، وحد تنبيه.
- **توريد:** تزود الكمية مع ملاحظة (رقم فاتورة أو اسم المورد) والتاريخ بيتسجل لوحده.
- **بيع:** تختار الصنف، تحدد الكمية والسعر، والمخزون بيقل. مش هينفع تبيع أكتر من المتاح.
- **الحركة:** كل توريد وبيع وجرد وإضافة صنف بتتسجل في سجل واحد بالتاريخ والوقت.
- **الرئيسية:** مبيعات النهاردة (عدد وعمليات وإجمالي)، مكسب النهاردة، قيمة المخزون بسعر الشراء وبسعر البيع، وقائمة الأصناف اللي محتاجة توريد.
- **بحث وفلترة وترتيب** في تاب الأصناف.
- **نسخة احتياطية** بملف JSON بضغطة واحدة، واسترجاع من الملف، وتصدير الأصناف CSV لفتحه في إكسل.

### التثبيت على الموبايل

1. افتح اللينك في كروم (أو سفاري على الآيفون).
2. من قائمة المتصفح اختار **إضافة إلى الشاشة الرئيسية**.
3. التطبيق هيشتغل بعد كده من الأيقونة زي أي تطبيق تاني، ويشتغل كمان من غير نت بعد أول فتحة.

### النسخ الاحتياطي (مهم)

البيانات متخزنة **على الجهاز اللي بتستخدمه بس** (IndexedDB في المتصفح). يعني:

- لو مسحت بيانات المتصفح أو مسحت التطبيق من الشاشة الرئيسية، البيانات تروح.
- لو غيّرت الموبايل، البيانات مش هتنتقل لوحدها.
- الحل: من **الإعدادات ← تنزيل نسخة احتياطية** كل فترة، واحفظ الملف على جوجل درايف أو ابعته لنفسك على واتساب. ولما تحتاج ترجعها، **استرجاع من نسخة**.

### حدود لازم تعرفها

- جهاز واحد: التطبيق مش متزامن بين موبايلين، ومفيش حساب ولا سيرفر.
- البيانات في المتصفح، مش في قاعدة بيانات على النت.
- مفيش باركود سكانر بالكاميرا، الكود/IMEI بيتكتب بإيدك (أو تنسخه).
- مفيش فواتير ضريبية ولا تقارير شهرية متقدمة. ده تطبيق مخزون وبيع بسيط.
- الأسعار محسوبة بالقرش (أعداد صحيحة) عشان الجمع ما يبوظش، فالسعر بيظهر دايمًا بخانتين عشريتين.

### التشغيل عندك

مفيش أي بناء ولا أدوات. افتح `index.html` من أي سيرفر ستاتيك، أو:

```bash
python3 -m http.server 8080
# افتح http://localhost:8080
```

اختبارات المنطق (فلوس ومخزون ونسخ احتياطي):

```bash
npm test
```

الاختبارات شغالة على GitHub Actions مع كل push.

### شكل المشروع

```
index.html            الهيكل والتبويبات
assets/styles.css     التصميم (موبايل أولًا، RTL، ووضع ليلي)
assets/money.js       حساب الفلوس بالقرش وتنسيقها
assets/model.js       منطق الأصناف والتوريد والبيع والجرد والنسخ الاحتياطي
assets/db.js          التخزين (IndexedDB + مرآة في localStorage)
assets/app.js         الواجهة والأحداث
sw.js                 العمل أوفلاين
tests/                اختبارات Node للمنطق
```

---

## English

A small inventory and sales app for a mobile phone shop. Add what you stock, record deliveries, sell, and see your stock and today's numbers at a glance. It runs in the browser on a phone or a laptop and installs to the home screen.

**Live app:** https://mohamedadel50.github.io/phone-shop/

### What it does

- **Products:** name, category (phones, spare parts, accessories, other), model, code or IMEI, cost price, sale price, quantity, low-stock alert level.
- **Stock in:** add quantity with a note (invoice number, supplier) and a timestamp.
- **Sell:** pick a product, set quantity and price, stock goes down. Selling more than you have is blocked.
- **Ledger:** every delivery, sale, stock count and new product, with date and time.
- **Dashboard:** today's sales count and total, today's profit, stock value at cost and at sale price, and the low-stock list.
- **Search, category filter and sorting** on the products tab.
- **Backup** to a JSON file in one tap, restore from that file, and CSV export of the product list.

### Install on a phone

1. Open the link in Chrome (or Safari on iPhone).
2. Browser menu, then **Add to Home screen**.
3. It opens like an app and keeps working offline after the first load.

### Backup, and why it matters

Data is stored **on the device you use it on** (IndexedDB in the browser). Clearing site data, uninstalling the home-screen app, or switching phones without a backup loses it. From **Settings, Download a backup** now and then and keep the file in Drive or send it to yourself. **Restore from a backup** puts it back.

### Honest limits

- One device. No sync between phones, no accounts, no server.
- Data lives in that browser, not in a hosted database.
- No camera barcode scanning; the code or IMEI is typed or pasted.
- No tax invoices or advanced monthly reporting. It is a simple stock and sales app.
- Money is integer piastres under the hood, so totals never drift; prices always show two decimals.

### Run it locally

No build step, no dependencies for the app itself.

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

Logic tests (money, stock, backup round-trip):

```bash
npm test
```

CI runs the same tests on every push.

Designed by Eng. Mohamed Adel.
