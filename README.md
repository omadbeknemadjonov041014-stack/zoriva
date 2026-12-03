# ZORIVA

Instagram'ga o'xshash platforma: relslar, postlar, hikoyalar (24 soat), layk, izoh, kuzatish, chat va videoni do'stga yuborish.
Kirish: **Google, Facebook, Apple/iCloud va telefon raqam**. Sayt GitHub Pages'da, server qismi Supabase'da.

## Fayllar
| Fayl | Vazifasi |
|---|---|
| `index.html`, `style.css`, `app.js` | Ilovaning o'zi (interfeys) |
| `backend.js` | Supabase bilan aloqa va kirish oynasi |
| `config.js` | Supabase manzili va kaliti (siz to'ldirasiz) |
| `schema.sql` | Ma'lumotlar bazasi, xavfsizlik qoidalari, video ombori |

## 1-qadam. Supabase loyihasi
1. https://supabase.com da akkaunt oching, **New project** yarating.
2. **SQL Editor** ga `schema.sql` ichidagi hamma narsani joylab **Run** bosing.
3. **Project Settings > API** dan `Project URL` va `anon public` kalitni oling, `config.js` ga yozing.

## 2-qadam. Kirish usullari (Authentication > Providers)
- **Google:** Google Cloud Console > OAuth client (Web) yarating. Supabase ko'rsatgan *Callback URL* ni "Authorized redirect URIs" ga qo'shing, Client ID va Secret ni Supabase'ga kiriting.
- **Facebook:** developers.facebook.com da ilova yarating, Facebook Login yoqing, App ID va Secret ni Supabase'ga kiriting, Callback URL ni qo'shing.
- **Apple / iCloud:** pullik Apple Developer akkaunti (yiliga 99 USD) kerak. Services ID yarating va Supabase ko'rsatmasi bo'yicha kalitni kiriting.
- **Telefon raqam:** Phone provider ni yoqing va SMS xizmatini (Twilio, MessageBird va h.k.) ulang. SMS pullik, O'zbekiston raqamlariga yuborish imkoniyatini xizmatingizdan tekshiring.

Ishlatmaydigan usulingizni o'chirib qo'ysangiz bo'ladi: `backend.js` ichidagi tegishli `<button data-p="...">` qatorini olib tashlang.

## 3-qadam. Manzillar (Authentication > URL Configuration)
- **Site URL:** `https://SIZNING-NOMINGIZ.github.io/REPO-NOMI/`
- **Redirect URLs** ga ham shu manzilni qo'shing.

## 4-qadam. GitHub Pages
1. GitHub'da yangi repository oching (masalan `zoriva`).
2. Shu 7 ta faylni (`index.html`, `style.css`, `app.js`, `backend.js`, `config.js`, `schema.sql`, `README.md`) repository ildiziga yuklang.
3. **Settings > Pages > Source: Deploy from a branch > main / (root)** > Save.
4. 1-2 daqiqadan keyin sayt `https://SIZNING-NOMINGIZ.github.io/REPO-NOMI/` da ochiladi.

## Bilish kerak
- Bepul Supabase: 1 GB video ombori, 50 MB gacha fayl. Bir hafta faolsiz qolsa loyiha to'xtatiladi (Dashboard'dan qayta yoqiladi).
- Interfeysda fayl hajmi 20 MB bilan cheklangan; oshirish uchun `app.js` da `20*1024*1024` ni qidirib o'zgartiring.
- Suhbatlar faqat ikki ishtirokchiga ko'rinadi, lekin shifrlanmagan (server egasi ko'ra oladi).
- Ilova hozir yuklanishida eng ko'pi bilan 1000 ta yozuvni oladi. Foydalanuvchilar ko'payganda bazani sahifalash (pagination) kerak bo'ladi.
- Postni yoki akkauntni o'chirish, bildirishnoma va shikoyat tizimi hali yo'q.
