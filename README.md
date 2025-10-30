#  ALTAY Log Analyzer




## Özellikler

- ✅ **Modern GUI**: Drag & Drop destekli kullanıcı dostu arayüz
- ✅ **14+ Güvenlik Kuralı**: Brute Force, Malware, Web Attacks
- ✅ **Gerçek Zamanlı Analiz**: Live log monitoring
- ✅ **Profesyonel Raporlar**: HTML, JSON, TXT formatları
- ✅ **Çoklu Log Desteği**: Auth, Nginx, Syslog, Wazuh
- ✅ **Windows Uyumlu**: Native uygulama deneyimi

---

## 🚀 Hızlı Başlangıç

### 1️⃣ En Kolay Yöntem (Konsol Olmadan)

```
📁 ALTAY Log Analyzer.vbs
   ↓
   Çift Tıkla → GUI Açılır!
```

**Önerilen:** Desktop'a kısayol oluşturun!

### 2️⃣ CLI Kullanımı

```
### CLI Komutları

```bash
# Analiz
node src/cli.js analyze logfile.log

# HTML rapor
node src/cli.js analyze logfile.log --format html

# JSON rapor
node src/cli.js analyze logfile.log --format json --output report.json

# Canlı izleme
node src/cli.js watch logfile.log
```

### 3️⃣ Canlı İzleme

```
Log dosyasını → ALTAY-Watch.bat üzerine sürükle → Real-time monitoring!
```

---

## 📦 Kurulum

### Gereksinimler
- Node.js v18+
- npm

### Adımlar
```bash
# 1. Dependencies
npm install

# 2. Kullanıma Hazır!
ALTAY Log Analyzer.vbs çift tıkla
```

---

## 🎨 Ekran Görüntüleri

### GUI Arayüzü
- **Drop Zone**: Log dosyalarını sürükleyip bırak
- **Alerts Tab**: Güvenlik uyarılarını görüntüle
- **Details Tab**: Log seviyelerini ve kaynaklarını analiz et
- **Charts Tab**: Görsel grafikler ve timeline

---

## 🔍 Tespit Edilen Tehditler

### 🔐 Brute Force Saldırıları
- SSH brute force attempts
- Multiple failed login attempts
- Invalid user login attempts

### 🦠 Malware & Şüpheli Aktiviteler
- Suspicious binary execution
- Hidden directory activity
- Core dump detection
- Outbound suspicious connections

### 🌐 Web Saldırıları
- SQL Injection
- Cross-Site Scripting (XSS)
- Directory traversal
- Path traversal attacks

### 🛡️ Ağ Güvenliği
- Port scanning detection
- Firewall block events
- Wazuh security alerts
- Rate limiting violations

---

## 📋 Desteklenen Log Türleri

| Log Türü | Format | Örnek |
|----------|--------|-------|
| **Auth Logs** | Syslog | `/var/log/auth.log` |
| **Nginx** | Access/Error | `/var/log/nginx/access.log` |
| **Syslog** | Generic | `/var/log/syslog` |
| **Wazuh** | JSON/Text | Wazuh alerts |
| **Custom** | Text | Herhangi bir text log |



### Özel Kurallar Ekleme

```yaml
# config/default-rules.yaml
- name: Custom Rule
  enabled: true
  condition:
    pattern: "error pattern"
    source: auth
  threshold: 5
  timeWindow: 300
  severity: critical
```


---

## 📊 Rapor Formatları

### HTML Raporu
- 🎨 Görsel ve interaktif
- 📊 Grafikler ve tablolar
- 🔍 Detaylı alert bilgileri
- 📱 Responsive tasarım

### JSON Raporu
- 🔌 API entegrasyonu
- 🤖 Otomatik işleme
- 📈 Veri analizi

### TXT Raporu
- 📝 Basit ve hızlı
- 💻 Terminal uyumlu
- 📧 Email paylaşımı

---

## 🗂️ Proje Yapısı

```
ALTAY Log Analyzer/
├── 📱 GUI Başlatıcılar
│   ├── ALTAY Log Analyzer.vbs    ← Konsol olmadan
│   ├── ALTAY-GUI.bat              ← Konsol ile
│   ├── ALTAY-CLI.bat              ← Hızlı analiz
│   └── ALTAY-Watch.bat            ← Canlı izleme
│
├── 🔧 Geliştirme
│   ├── src/                       ← Kaynak kodlar
│   │   ├── parsers/              ← Log parsers
│   │   ├── alerts/               ← Rule engine
│   │   └── reports/              ← Report generator
│   │
│   ├── ui/                        ← Electron GUI
│   │   ├── index.html
│   │   ├── renderer.js
│   │   ├── styles.css
│   │   └── assets/logo.svg
│   │
│   └── config/                    ← Kurallar
│       └── default-rules.yaml
│
├── 📚 Dokümantasyon
│   ├── README.md                  ← Bu dosya
│   ├── NASIL-KULLANILIR.md       ← Kullanım kılavuzu
│   └── KURULUM-VE-DERLEME.md     ← Build rehberi
│
└── 📦 Build
    ├── BUILD-INSTALLER.bat        ← Windows installer
    └── package.json               ← Konfigürasyon
```

---

## 🎓 Kullanım Senaryoları

### Sistem Yöneticisi
```
1. ALTAY Log Analyzer.vbs → Başlat
2. /var/log/auth.log → Sürükle
3. SSH brute force tespiti → Gör
4. Rapor → Kaydet/Paylaş
```

### Güvenlik Analisti
```
1. Multiple log files → Batch analiz
2. Custom rules → Ekle
3. Real-time monitoring → Başlat
4. Alerts → İncele ve raporla
```

### DevOps
```
1. CI/CD pipeline → CLI entegre et
2. JSON output → Automated alerts
3. Threshold monitoring → Real-time
```

---

## 🔐 Güvenlik

- ✅ Local analysis (internet gerekmiyor)
- ✅ Log dosyaları asla upload edilmez
- ✅ Privacy-first design
- ✅ No data collection

</div>
