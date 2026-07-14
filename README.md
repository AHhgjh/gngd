# 7mille Site

موقع ثابت (HTML/CSS/JS).

## التشغيل محلياً
```
npx serve .
```
أو افتح `store.html` مباشرة.

## النشر على Netlify
1. ارفع المجلد إلى GitHub.
2. من Netlify: New site from Git → اختر الريبو.
3. Publish directory: `.` (بدون build command).
الصفحة الرئيسية `/` تحوّل إلى `store.html` تلقائياً.

## النشر على GitHub Pages
- ادفع الملفات إلى فرع `main`.
- Settings → Pages → Source: `main` / root.
- الرابط: `https://<user>.github.io/<repo>/store.html`
