# Bellis Güvenli Dosya Yönetimi

Bellis Deluxe Hotel için geliştirilmiş kurumsal güvenli dosya yönetim sistemi.

## Teknoloji Yığını

- **Framework**: Next.js 14 (App Router)
- **Veritabanı**: PostgreSQL + Prisma ORM
- **Kimlik Doğrulama**: iron-session + argon2
- **UI**: TypeScript + Tailwind CSS
- **Depolama**: Yerel dosya sistemi (MinIO/S3'e geçiş yapılabilir)
- **Zamanlayıcı**: node-cron (23:59 otomatik yedek)

## Kurulum

### 1. Bağımlılıkları Yükle

```bash
npm install
```

### 2. Ortam Değişkenleri

```bash
cp .env.example .env
# .env dosyasını düzenle
```

### 3. Veritabanı Kur

```bash
npx prisma db push
npx prisma db seed
```

### 4. Geliştirme Sunucusu

```bash
npm run dev
```

### Docker ile Çalıştırma

```bash
docker-compose up -d
```

İlk çalıştırmada:
```bash
docker-compose exec app npx prisma db push
docker-compose exec app npx prisma db seed
```

## Varsayılan Superadmin

- **Kullanıcı**: `berkay.ocal`
- **Şifre**: `Bellis2024!Superadmin`

> Güvenlik için ilk girişte şifreyi değiştirin!

## Roller

| Rol | Yetki |
|-----|-------|
| SUPERADMIN | Tam yetki + Yedek yönetimi |
| ADMIN | Kullanıcı/departman/kategori yönetimi, log izleme |
| USER | Yalnızca atanan kategorilere erişim |

## Güvenlik Özellikleri

- Argon2 ile şifre hashleme
- iron-session ile HTTP-only cookie
- CSRF origin kontrolü
- Rate limiting (login: 5 deneme/dakika)
- MIME type ve dosya boyutu kontrolü
- UUID tabanlı dosya ismi (path traversal koruması)
- XSS koruma başlıkları (CSP, X-Frame-Options, vb.)

---

*Berkay Mustafa Öcal tarafından tasarlanmıştır*
