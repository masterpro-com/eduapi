# eduapi.uzarticle.online — Cloudflare Worker + D1 Backend

Cloudflare brauzer editoriga qoʻl tegizmasdan, **Termux** orqali bir marta deploy qilish uchun tayyor paket.

## 1. Paketni ochish va Cloudflarega kirish
```bash
pkg install -y nodejs-lts unzip
npm install -g wrangler
mkdir -p ~/eduapi && unzip -o /sdcard/Download/eduapi-uzarticle-d1.zip -d ~/eduapi
cd ~/eduapi
npx wrangler login
```

## 2. D1 baza ochish va ID ni `wrangler.toml` ga yozish
```bash
npx wrangler d1 create eduapi_db
```
Chiqgan `database_id = "..."` qiymatini `wrangler.toml` dagi `REPLACE_WITH_YOUR_D1_DATABASE_ID` oʻrniga qoʻying:
```bash
nano wrangler.toml
```

## 3. Jadvallarni yaratish (`schema.sql`)
```bash
npx wrangler d1 execute eduapi_db --remote --file=./schema.sql
```

## 4. `SYNC_SECRET` oʻrnatish va Worker deploy qilish
```bash
npx wrangler secret put SYNC_SECRET
npx wrangler deploy
```

## 5. Tekshirish
```bash
curl https://eduapi.uzarticle.online/v1/health
```
`{"ok":true,"service":"eduapi.uzarticle.online","version":"1.0.0-d1",...}` chiqsa, hammasi tayyor.
