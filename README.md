# Manapoliya

O'zbekiston shaharlari bilan savdo o'yini. Telegram Mini App, hammasi Telegram Serverless ichida ishlaydi.

## Telegramga yuklash

1. @BotFather: yangi bot oching, **Serverless**ni yoqing, **CLI Access** ichidan Access token oling.
2. Shu repo: **Settings > Secrets and variables > Actions > New repository secret**. Nomi `TGCLOUD_TOKEN`, qiymati token.
3. **Actions > Telegramga yuklash > Run workflow**.

Keyin `main` ga tushgan har bir o'zgarish o'zi yuklanadi.

## Papkalar

| Joy | Nima |
|---|---|
| `tgcloud/lib/engine.js` | O'yin qoidalari. Server ham, telefon ham shuni ishlatadi |
| `tgcloud/lib/rooms.js` | Onlayn xonalar, vaqt, reyting |
| `tgcloud/lib/maps.js` | 7 ta xarita: shahar nomlari, belgilar, ranglar, voqealar |
| `tgcloud/lib/meta.js`, `people.js` | Kunlik sovg'a, vazifalar, daraja, do'kon, haftalik liga |
| `tgcloud/endpoints`, `handlers`, `tasks` | Mini App so'rovlari, bot xabarlari, tungi tozalash |
| `web/` | Ekran: sahifa, uslub, rasmlar, kod |
| `test/` | `npm test` qoidalar va serverni sinaydi, `npm run dev` kompyuterda ochadi |

## Belgilangan vaqtli o'yin

Xona `due` vaqtini saqlaydi, yozilganlar `plans` jadvalida. `tasks/soon.js` har daqiqada ishlaydi: 2 daqiqa qolganda eslatadi, vaqti kelganda o'yinni boshlaydi. Havola (`?startapp=KOD`) odamni qo'shmaydi, faqat o'yinni ko'rsatadi. `web/img/inv_*.jpg` guruhga ulashiladigan rasmlar.

## Rasm va ovozlar

- `web/img`: rasmlar Figma AI (gpt-image-2.5-flare), xarita manzaralari FLUX.2 klein 4B (Apache 2.0) bilan yasalgan.
- `web/img/e`: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) 3D, Microsoft, litsenziya MIT.
- `web/snd/v`: diktor ovozi. Gapiring by Gapi (https://gapi.uz), an adaptation of Kyutai Pocket TTS, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Ovoz sun'iy; mp3 ga siqilgan, balandligi tekislangan. Fayl nomi matn xeshi: voqea matni o'zgarsa, ovozini qayta yasash kerak.
- `web/snd/sounds.mp3`: [Kenney](https://kenney.nl) to'plamlaridan (Casino, RPG, Impact, Music Jingles, litsenziya CC0) aralashtirilgan. `map.json` har bir ovozning joyini ko'rsatadi.
