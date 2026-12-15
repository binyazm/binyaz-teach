# BINYAZ TEACH — Firebase Edition

نسخه شروع وب‌اپ آموزشی آنلاین BINYAZ TEACH با GitHub Pages و Firebase.

## 1) ساخت پروژه Firebase
- در https://console.firebase.google.com یک پروژه بساز.
- در Project settings > General > Your apps، یک Web App اضافه کن و Firebase config را در `firebase-config.js` وارد کن.
- از Authentication > Sign-in method، گزینه Anonymous را برای زبان‌آموزان فعال کن و Email/Password را برای مدیر فعال کن.
- از Firestore Database یک دیتابیس بساز.
- از Firestore Rules، محتوای `firebase/firestore.rules` را منتشر کن.
- در Storage می‌توانی بعداً فایل `firebase/storage.rules` را منتشر کنی. برای نسخه فعلی لینک رسانه در درس ذخیره می‌شود.

## 2) ساخت حساب مدیر امن
- در Authentication > Users یک کاربر مدیر با ایمیل و رمز عبور قوی بساز.
- برای مدیر باید Custom Claim با مقدار `admin: true` از محیط امن Admin SDK تنظیم شود. این کار با کلید خصوصی service account فقط در محیط امن/سرور انجام می‌شود؛ هرگز کلید خصوصی را در GitHub یا مرورگر قرار نده.
- بعد از تنظیم claim، مدیر با همان ایمیل و رمز وارد پنل می‌شود. نام نمایشی مدیریتی پروژه: `amirbinyaz`.
- در این نسخه فرم مدیر با ایمیل و رمز وارد می‌شود؛ برای الزام نام کاربری `amirbinyaz` در ورود، مرحله بعد باید صفحه ورود اختصاصی را با نگاشت امن username به حساب مدیر اضافه کنیم.

## 3) انتشار در GitHub Pages
- همه فایل‌ها و پوشه‌ها را در ریشه repository جایگزین کن.
- Settings > Pages > Deploy from a branch > main > /(root) > Save.
- پس از انتشار، آدرس GitHub Pages را باز کن.

## 4) حساب یک گوشی
در این نسخه شناسه تصادفی در localStorage ذخیره می‌شود و در پروفایل ثبت می‌شود، اما قوانین فعلی Firestore به تنهایی جلوی ساخت حساب با پاک‌کردن داده‌ها یا مرورگر دیگر را به شکل قطعی نمی‌گیرند. برای enforce واقعی باید ثبت‌نام از طریق Cloud Functions/سرویس سمت سرور و App Check یا روش تأیید قوی‌تر انجام شود. وب‌اپ به شناسه سخت‌افزاری تغییرناپذیر گوشی دسترسی قابل اتکا ندارد.

## 5) ساختار داده‌ها
- `profiles`: حساب زبان‌آموزان
- `levels`: سطوح زبان
- `classes`: کلاس‌های هر سطح
- `lessons`: درس‌های هر کلاس
- `notices`: اطلاعیه‌ها

## امنیت مهم
هیچ‌وقت Firebase Admin SDK service account private key یا رمز مدیر را در فایل‌های فرانت‌اند یا GitHub قرار نده. مقادیر Firebase Web config برای برنامه وب طراحی شده‌اند؛ امنیت داده‌ها باید با Firestore Security Rules و Custom Claims اعمال شود.
