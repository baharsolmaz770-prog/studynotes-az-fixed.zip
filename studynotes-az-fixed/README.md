# studynotes.az

Next.js 15 (App Router) + TypeScript + Tailwind + Supabase (Postgres, Auth, Storage) + Recharts.
Birdəfəlik ödənişli onlayn sınaq platforması.

> **Vəziyyət:** Kod yazılıb, bütün fayllar sintaksis baxımından yoxlanılıb və SQL sxemi real Postgres-də xətasız qurulub
> (ödəniş/imtahan məhdudiyyətləri sınaqdan keçirilib). **Lakin `npm install` / `next build` bu mühitdə işlədilə bilmədi**
> (şəbəkə bağlı idi), yəni layihə hələ sizin maşında ilk dəfə build olunmayıb. İlk `npm run build`/`npm run typecheck`
> zamanı kiçik tip xətaları çıxa bilər — düzəltmək adətən bir neçə dəqiqəlik işdir.
> **Real ödəniş provayderi qoşulmayıb** — aşağıya bax.

## Sizdən lazım olanlar

1. **Supabase layihəsi**: URL, `anon` açarı, `service_role` açarı.
2. **Ödəniş provayderi** (Epoint, Kapital Bank, PayRiff və s.): API məlumatları + rəsmi sənədləşmə.
3. **Domen/hosting** (məs. Vercel) və `NEXT_PUBLIC_SITE_URL`.

## Quraşdırma

```bash
cp .env.example .env.local        # dəyərləri doldur
npm install
```

1. Supabase Dashboard → **SQL Editor** → `supabase/migrations/001_schema.sql` faylını bütöv işlət
   (cədvəllər, RLS, storage bucket-ları, fənn/mövzu başlanğıc datası).
2. Dashboard → Authentication → Users → **Add user** (admin e-mail + şifrə, *Auto confirm*), sonra SQL Editor-da:
   ```sql
   insert into public.profiles (id, role, student_code, first_name, last_name, email)
   select id, 'admin', 'ADMIN-001', 'Admin', 'Admin', email from auth.users where email = 'SENIN@EMAILIN.az';
   ```
3. `npm run dev` → `/daxil-ol` ilə admin kimi daxil ol.
4. `/admin/odenisler` → **giriş qiymətini** təyin et (0 olduqda ödəniş başlamır).
5. `/admin/sinaqlar` → sınaq yarat, sual əlavə et, **Yayımla**.

## Ödəniş axını (necə işləyir)

1. `/odenis` → "Kartla ödə" → `POST /api/payment/checkout`: bazada `pending` ödəniş + təsadüfi qeydiyyat tokeni yaradılır
   (bazada yalnız SHA-256 hash-i; token httpOnly cookie-dədir) → provayderin səhifəsinə yönləndirilir.
2. Provayder `POST /api/payment/webhook` çağırır → **imza yoxlanır**, məbləğ bazadakı ilə müqayisə olunur,
   `status='paid'` yalnız `pending` olduqda yazılır (təkrar webhook heç nə dəyişmir).
3. `/odenis/qayit` yalnız bazadakı statusu göstərir (URL parametri ilə ödəniş təsdiqlənmir). Varsa `fetchStatus` ilə provayderdən ikinci yoxlama edir.
4. `paid` olduqda → `/qeydiyyat`. Səhifə bağlansa belə cookie qalır, yenidən ödəniş tələb olunmur
   (səhifədə həm də şəxsi bərpa linki göstərilir).
5. `POST /api/register`: token → təsdiqlənmiş, hələ bağlanmamış ödəniş tapılır → auth istifadəçisi + profil (unikal `SN-XXXXXXXX` kodu) →
   ödəniş **atomik** `UPDATE … WHERE profile_id IS NULL` ilə hesaba bağlanır. Baza səviyyəsində: `payments.profile_id UNIQUE` +
   bağlandıqdan sonra dəyişdirməyi qadağan edən trigger → eyni ödəniş iki hesaba keçə bilməz.
6. Giriş hüququ = `payments.status='paid'` olan bağlı ödəniş. Müddət, abunəlik, təkrar ödəniş yoxdur.

### Ödəniş provayderinin qoşulması

Saxta ödəniş **yoxdur**. Provayder seçilməyibsə ödəniş düyməsi "Ödəniş sistemi hələ qoşulmayıb" xətası verir.

1. `src/lib/payments/providers/template.ts` faylını kopyala (məs. `epoint.ts`) və provayderin rəsmi sənədinə görə
   `createCheckout`, `parseWebhook` (**imza yoxlaması məcburidir**) və tövsiyə olunan `fetchStatus` funksiyalarını yaz.
2. `src/lib/payments/index.ts`-də `REGISTRY`-yə əlavə et, `.env`-də `PAYMENT_PROVIDER=epoint` və açarları yaz.
3. Provayder kabinetində webhook URL: `https://<domen>/api/payment/webhook`.
4. Provayderin test rejimində real axını yoxla (ödəniş → webhook → qeydiyyat → giriş).

## İmtahan və qiymətləndirmə

- Suallar yalnız server API-si ilə, **`is_correct` olmadan** verilir (`questions`/`answer_options` üçün şagird RLS siyasəti yoxdur).
- Cavab hər kliklə `/api/attempts/:id/answer` ilə yazılır; offline olduqda `localStorage`-da saxlanır və bağlantı qayıdanda göndərilir.
  Səhifə yenilənəndə cavablar serverdən + yerli növbədən bərpa olunur.
- Taymer: `deadline_at` serverdə təyin olunur; vaxt bitəndə avtomatik təhvil; +60 san güzəşt, ondan sonrakı cavablar qəbul olunmur.
- Bal serverdə (`src/lib/grading.ts`) hesablanır, `exam_results`-a yazılır (fənn və mövzu bölgüsü ilə). Yanlış cavab bal çıxmır.
- Hər fənnin maksimum balı = həmin fənnin suallarının bal cəmi. Admin sınaq səhifəsində hər fənn üçün "X / 100" yoxlaması göstərilir
  (buraxılış: 3×100=300).
- Cəhd limiti sınaq üzrə `max_attempts` (boş = limitsiz). Nəticələri olan sınaq/sual silinə bilməz (gizlətmək olar) — nəticələr heç vaxt silinmir.

## Bilinən məhdudiyyətlər / növbəti addımlar

- Giriş cəhdlərinə əlavə rate-limit yoxdur (yalnız Supabase Auth-un özünün limitləri). Production üçün Vercel/Cloudflare WAF və ya Upstash rate-limit tövsiyə olunur.
- Şifrə sıfırlama ("şifrəni unutdum") hələ yoxdur — Supabase Auth-un `resetPasswordForEmail`-i ilə əlavə olunmalıdır (SMTP lazımdır).
- E-mail/telefon dəyişmə şagird tərəfindən mümkün deyil (yalnız şifrə dəyişmə).
- Sual redaktoru sadə mətn + şəkil dəstəkləyir (riyazi düstur renderi yoxdur).
- PDF yükləmə qiymətləndirməyə təsir etmir; suallar ayrıca daxil edilməlidir (tələbə uyğun).
- Avtomatlaşdırılmış testlər yoxdur; yayımdan əvvəl ssenariləri əl ilə keç: ödəniş→qeydiyyat→imtahan→nəticə, təkrar webhook, yarımçıq qeydiyyat, offline cavab.
- CSV `;` ayırıcı və UTF-8 BOM ilə ixrac olunur (Azərbaycan lokalında Excel düzgün açır).
