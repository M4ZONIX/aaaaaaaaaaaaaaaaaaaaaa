# همیار AI — نسخه‌ی پایه‌ی حرفه‌ای

یک وب‌اپ گفت‌وگوی فارسی با React و Vite، API سمت سرور و اتصال امن به DreamPrompting. این پروژه برای استقرار در Vercel آماده شده است.

## امکانات نسخه‌ی فعلی

- رابط کاربری فارسی، راست‌چین، واکنش‌گرا و تیره
- گفت‌وگوی متنی با مدل پیش‌فرض `auto`
- دریافت فهرست مدل‌ها از API سرویس (در صورت در دسترس بودن)
- نمایش Markdown، جدول و بلوک کد در پاسخ‌ها
- ذخیره‌ی محلی تاریخچه در مرورگر همان دستگاه
- مدیریت گفت‌وگوها، جست‌وجو، کپی پاسخ و شروع گفت‌وگوی تازه
- API سمت سرور برای مخفی ماندن کلید DreamPrompting
- اعتبارسنجی ورودی، سقف اندازه‌ی پیام، محدودیت پایه‌ی درخواست و timeout
- تست‌های پایه‌ی API و GitHub Actions برای کنترل تست و build در push و pull request
- هدرهای امنیتی و فایل پیکربندی Vercel

> این نسخه یک MVP قابل استقرار است؛ هنوز سامانه‌ی حساب کاربری، پایگاه‌داده‌ی ابری، اشتراک/پرداخت، فایل و تصویر، پنل مدیریت و محدودیت مصرف توزیع‌شده ندارد. تاریخچه‌ی فعلی فقط در مرورگر کاربر ذخیره می‌شود. برای عرضه‌ی عمومی و چندکاربره باید این بخش‌ها به‌صورت جداگانه اضافه شوند.

## ساختار پروژه

```text
hamyar-ai/
├── api/
│   ├── chat.js             # endpoint گفت‌وگوی امن
│   ├── health.js           # بررسی پیکربندی
│   └── models.js           # دریافت مدل‌های در دسترس
├── server/
│   ├── dream-prompting.js  # ارتباط سرور با سرویس مدل
│   └── http.js             # ابزارهای HTTP و محدودیت پایه
├── src/
│   ├── lib/
│   │   └── storage.js      # ذخیره‌ی محلی گفت‌وگوها
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
└── .env.example
```

## راه‌اندازی سریع در GitHub و Vercel

1. در GitHub یک مخزن تازه با نام `hamyar-ai` بساز.
2. فایل ZIP پروژه را روی رایانه استخراج کن.
3. **محتویات داخل پوشه‌ی `hamyar-ai-premium`** را بارگذاری کن؛ خود پوشه‌ی مادر یا فایل ZIP را داخل مخزن نگذار.
4. مطمئن شو `package.json`، `index.html`، `vercel.json` و پوشه‌های `src`، `api` و `server` در ریشه‌ی مخزن باشند.
5. در Vercel گزینه‌ی **Add New → Project** را انتخاب و مخزن GitHub را Import کن.
6. تنظیمات را بررسی کن:
   - Framework Preset: `Vite`
   - Root Directory: `./`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
7. هنوز می‌توانی Deploy کنی؛ رابط سایت منتشر می‌شود، اما تا تنظیم API Key امکان دریافت پاسخ واقعی وجود ندارد.

## اتصال DreamPrompting

1. وارد حساب DreamPrompting شو و از بخش حساب کاربری یک API Key بساز.
2. در Vercel به مسیر **Project → Settings → Environment Variables** برو.
3. متغیر زیر را بساز:

   - Name: `DREAM_PROMPTING_API_KEY`
   - Value: کلید API خودت
   - Environments: Production, Preview, Development (در صورت نیاز)

4. متغیرهای اختیاری:

   - `DREAM_PROMPTING_BASE_URL` = `https://dreamprompting.com/api/v1`
   - `DREAM_PROMPTING_DEFAULT_MODEL` = `auto`

5. ذخیره کن و از تب Deployments یک **Redeploy** انجام بده تا متغیر در Function جدید اعمال شود.

**مهم:** کلید را در GitHub، کد فرانت‌اند یا متغیر `VITE_*` قرار نده. فقط در تنظیمات Environment Variables سمت Vercel ذخیره کن. `.env.example` صرفاً نمونه است و کلید واقعی ندارد.

## اجرای محلی

برای دیدن رابط کاربری:

```bash
npm install
npm run dev
```

برای اجرای محلی APIهای Vercel نیز Vercel CLI را نصب و از ریشه‌ی پروژه اجرا کن:

```bash
npm install -g vercel
vercel dev
```

در حالت محلی، متغیرهای واقعی را در فایل `.env.local` قرار بده؛ این فایل در `.gitignore` قرار دارد و نباید commit شود. سپس `npm test` را برای تست API و `npm run build` را برای ساخت نسخه‌ی انتشار اجرا کن.

## بررسی قبل از انتشار عمومی

- در Vercel بخش Functions بررسی کن `/api/health` مقدار `configured: true` بدهد.
- از صفحه‌ی سایت یک پیام آزمایشی بفرست.
- در مرورگر، DevTools → Network را بررسی کن؛ کلید API نباید در درخواست‌های مرورگر یا فایل‌های JS ظاهر شود.
- به یاد داشته باش محدودیت درخواست فعلی در حافظه‌ی هر نمونه‌ی Function است؛ برای کنترل دقیق سوءاستفاده در مقیاس عمومی باید Redis/Upstash یا سرویس مشابه و احراز هویت اضافه شود.
- برای ذخیره‌ی ابری تاریخچه، حساب کاربری و مدیریت کاربران به پایگاه‌داده و سامانه‌ی احراز هویت نیاز است.

## معماری و ملاحظات امنیتی

مرورگر فقط با `/api/chat` و `/api/models` همین دامنه ارتباط می‌گیرد. Function سمت سرور، کلید را از Environment Variables می‌خواند و به آدرس DreamPrompting درخواست می‌فرستد. کلید هرگز به bundle فرانت‌اند ارسال نمی‌شود. ورودی‌ها در سرور اعتبارسنجی می‌شوند و برای درخواست بالادستی timeout تعریف شده است.

این طراحی برای شروع و MVP مناسب است؛ هیچ محدودیت درون‌حافظه‌ای جای rate limit توزیع‌شده، احراز هویت، سهمیه‌بندی کاربر و مانیتورینگ را برای محصول عمومی نمی‌گیرد.
