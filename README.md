# 🧠 PlanFlow: Context-Aware Operational Intelligence & Management

**PlanFlow**, operasyonel süreçleri yönetmek için statik takvim yöntemlerini geride bırakan, **Yapay Zeka (AI)** ve **Gerçek Zamanlı Çevresel Verileri (Weather API)** tek bir potada eriten bir yönetim motorudur. 

Bu sistem; bir işletmenin sadece "ne zaman ne yapacağını" değil, "o anki dış etkenlere ve finansal hedeflere göre en verimli akışın ne olması gerektiğini" analiz eder.

---

## 🚀 Projenin Mantığı ve Verimliliği (The Core Logic)

PlanFlow'u sıradan ajanda uygulamalarından ayıran 3 temel veri sütunu vardır:

1.  **Dinamik Takvim Verisi:** Supabase (PostgreSQL) üzerinde tutulan operasyonel kayıtlar.
2.  **Çevresel Farkındalık (Environmental Intelligence):** Open-Meteo üzerinden çekilen Antakya/Hatay lokasyonlu meteorolojik veriler. (Dış mekan operasyonları için karar destek sağlar).
3.  **Kullanıcı Bağlamı (User Context):** Kullanıcının o günkü sosyal planları ve anlık notları.

**Yapay Zeka Katmanı (Gemini 3 Flash Preview)**, bu üç farklı veri kaynağını asenkron olarak toplar ve kullanıcıya **"Optimal Günlük Plan"** çıktısı verir. Bu plan, tek tıkla veritabanına kalıcı görevler (Checklist) olarak kaydedilebilir.

---

## 🛠️ Teknik Yetkinlikler & Uygulanan Mühendislik Prensipleri

Bu projeyi geliştirirken bir Bilişim Sistemleri öğrencisi olarak uyguladığım kritik teknik yaklaşımlar:

* **Asenkron Veri Eşleştirme:** API'den gelen 7 günlük hava durumu serisini, takvimdeki spesifik tarih objeleriyle (`ISO 8601`) eşleştirerek her güne özel "meteorolojik durum kartı" oluşturdum.
* **Prompt Engineering & Data Structuring:** Gemini AI'ın serbest metin yerine, uygulama tarafından parçalanıp veritabanına toplu yazılabilecek (`Bulk Insert`) formatta (SS:DD - Görev) yanıt vermesini sağlayan sistem talimatlarını optimize ettim.
* **Finansal Analitik Katmanı:** Operasyon başına maliyet/kazanç takibi yaparak, işletmenin anlık ciro durumunu `reduce` algoritmalarıyla hesaplayıp sidebar üzerinde görselleştirdim.
* **Server-Side Security:** Hassas API anahtarlarını ve veritabanı bağlantılarını Next.js "Server-Side" rotalarında (`route.ts`) tutarak istemci tarafına sızmasını engelledim.

---

## 🏗️ Teknoloji Yığını (Tech Stack)

* **Frontend & Logic:** Next.js 14 (App Router)
* **Intelligence Engine:** Google Gemini 3 Flash Preview SDK
* **Real-time Database & Auth:** Supabase (PostgreSQL)
* **Environmental API:** Open-Meteo (No-Key Open Data)
* **UI Architecture:** Tailwind CSS (Modern Glassmorphism UI)

---

## 📈 Neden Bu Proje? (Verimlilik Notu)

Bu yazılım, ölçeklenebilir yapısı sayesinde randevu veya saha operasyonu odaklı tüm işletmelere (organizasyon firmaları, danışmanlıklar, teknik servisler vb.) saniyeler içinde adapte edilebilir. Manuel planlama hatalarını minimize ederken, yapay zekayı bir "sekreter" değil bir **"Stratejik Danışman"** konumuna getirir.