# Firebase Kurulum & Güncel Güvenlik Kuralları (v3)

Ortak araçların (`vehicles`), 3 kişilik yolcu sisteminin (`players`) ve kalıcı 3B yapıların (`builds`) tüm oyuncularda sorunsuz çalışması için **Firebase Console → Realtime Database → Rules** sekmesine aşağıdaki kuralları yapıştırıp **Publish** edin:

```json
{
  "rules": {
    "rooms": {
      "$roomId": {
        "$planet": {
          "players": {
            ".read": true,
            "$uid": {
              ".write": true,
              ".validate": "newData.hasChildren(['name','x','y','z','ts'])"
            }
          },
          "chat": {
            ".read": true,
            "$msgId": {
              ".write": true,
              ".validate": "newData.hasChildren(['name','text','ts']) && newData.child('text').isString() && newData.child('text').val().length <= 100"
            }
          },
          "vehicles": {
            ".read": true,
            "$vid": {
              ".write": true
            }
          },
          "builds": {
            ".read": true,
            "$bid": {
              ".write": true
            }
          }
        }
      }
    }
  }
}
```

## Yeni Kontroller Özeti
- **C / V (veya sağ alt düğme):** 1. Şahıs Kask Görünümü ↔ Gelişmiş 3. Şahıs Kamera (ses profili de dinamik olarak değişir).
- **E:** Yakındaki tarihi aracı incele (`ℹ️ Bilgi`) · Yakıt Üssü'nden yakıt bidonu al · Açık uzay aracı bagajına bidon koy / al.
- **T:** Uzay aracının arka bagajını animasyonla aç / kapat.
- **F:** Eldeki yakıt bidonuyla uzay aracının deposunu doldur.
- **H:** Park halindeki ortak Rover veya Kâşif-1 uzay aracına bin.
- **G:** Bir arkadaşının sürdüğü Rover veya Kâşif-1'e yolcu olarak bin / in (3 kişilik).
- **B:** 3B Üs İnşa Modu (`R`: Döndür, `X`: Silme modu, `Tıkla/Enter`: Yerleştir, `PageUp/PageDown` veya `Kat+/Kat-`: Kat yüksekliği). Yapılar Firebase'de kalıcı olarak saklanır.
