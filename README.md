# Joakina Sushi

Sitio de Joakina Sushi Art. React + Vite, con Supabase como base de datos (carta, pedidos,
reservas, promociones, banners, horarios y configuración) y panel de administración en `/admin`.

```bash
npm install
npm run dev        # desarrollo
npm run build      # producción, en dist/
npm run seed:sql   # regenera supabase/sql/05_seed.sql y supabase/joakina_completo.sql
```

- `src/data/catalog.js`: **carta oficial** (86 productos en 9 secciones, 95 opciones de venta). Fuente única del SQL de carga y del modo local.
- `src/data/siteData.js`: datos del local, imágenes y configuración por defecto.
- `src/lib/supabase.js` · `src/lib/db.js`: cliente y capa de datos de Supabase.
- `src/lib/pricing.js`: reglas de precio (variante, precio promocional, adicionales). El servidor aplica las mismas.
- `src/context/`: datos del sitio y carrito.
- `public/img/`: fotos en dos tamaños (`nombre.webp` y `nombre-480.webp`); créditos en `creditos.txt`.

## Supabase

**Variables de entorno** (`.env`, ver `.env.example`): `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`
(la clave *publicable*). Son públicas por diseño: RLS protege los datos. Nunca uses la `service_role`
ni la contraseña de la base en el frontend. Sin estas variables la web funciona en **modo local** (demo
en el navegador, como antes).

**SQL** (`supabase/`): ejecutar en el SQL Editor, en orden, o todo junto con `joakina_completo.sql`.
Son seguros de re-ejecutar: no duplican ni borran datos, y la carga inicial no pisa lo editado en el panel.

| Archivo | Contenido |
|---|---|
| `01_schema.sql` | Tablas, relaciones, índices, restricciones y `updated_at` automático |
| `02_functions.sql` | `create_order`, `create_reservation`, `cancel_reservation`, `reservation_busy`, trigger anti-superposición |
| `03_security.sql` | RLS, permisos y realtime |
| `04_storage.sql` | Bucket público `media` (5 MB, sólo imágenes); escribir exige ser admin |
| `05_seed.sql` | Carta completa, variantes, adicionales, mesas, horarios y datos del local |
| `06_admin.sql` | Dar permiso de administrador a un usuario (se ejecuta a mano) |

**Administradores**: crear el usuario en Authentication → Users → *Add user* (con *Auto Confirm*) y
ejecutar `06_admin.sql` con su email. Sólo las cuentas en `admin_users` pueden escribir.
Para que funcione «Olvidé mi contraseña», configurar en Authentication → URL Configuration el
*Site URL* (`https://joakina.vercel.app`) y agregar `https://joakina.vercel.app/admin` a *Redirect URLs*.

**Cómo se protege**
- El público sólo lee la carta activa, promos y banners vigentes y los datos del local.
- Pedidos y reservas no se pueden leer ni escribir desde el navegador: entran sólo por funciones del
  servidor que validan todo, **recalculan los precios desde la base** (variante, promo y adicionales
  permitidos), aplican el envío y el pedido mínimo, y frenan envíos repetidos.
- Cada pedido guarda copia de nombre, precio y opciones: el historial no cambia si cambia la carta.
- Las reservas no pueden superponerse (misma mesa o mesas unidas, a menos de 2 horas) ni duplicarse
  con el mismo teléfono; un trigger lo controla también para las cargadas desde el panel.

Pedidos: después de guardarse en Supabase se abren en WhatsApp con el resumen del servidor.

## Panel: imágenes, portada y club

**Gestor de imágenes** (`src/pages/AdminImages.jsx`): carga masiva con arrastrar y soltar. Cada foto se asocia
al producto por el nombre del archivo (`src/lib/imageMatch.js`): exacta o aproximada; si hay varios productos
posibles o la confianza es baja, queda pendiente para elegir a mano. Se sube a Storage (`media/productos`),
se guarda en `products.image_url` y queda historial en `product_images`. Pide confirmación antes de reemplazar,
y un error en un archivo no afecta a los ya guardados.
Nombres recomendados: `kantsu.jpg`, `combinado-especial-20.jpg`, `roll-ebi-furai.jpg`, `entrada-ebi-furai.jpg`.

Las fotos de la carta se guardan en dos tamaños (`…-1200.webp` y `…-480.webp`). El gestor también entiende
los nombres de las carpetas del local (`62_Joakina_SushiClasico_NEWYORK.jpg`).

**Platos sin precio** (precio 0): se muestran con «Consultar precio» y un botón de WhatsApp; no se pueden
pedir online (el servidor lo rechaza) hasta cargarles el precio en el panel → Carta.

**Banners y portada**: banners con vista previa, orden, activar/desactivar y fechas; imagen principal (hero)
e imágenes de cada sección.

**Joakina Club**: oculto por defecto (`restaurant_settings.club_visible = false`); la web muestra
«Próximamente». Se publica desde el panel → Joakina Club → *Visibilidad en la web*. No se borra ningún dato.

## Digital Card (NFC / QR) — `/joaquina`

Página propia (`joaquina.html` + `src/card/`), independiente de la web: no carga el resto del sitio ni el
cliente de Supabase. También responde en `/joakina`. No figura en el menú y lleva `noindex`.
- Se administra en el panel → **Digital Card / NFC** (textos, foto, logo, botones, orden, íconos, Wi-Fi,
  vista previa en vivo, enlaces y QR para imprimir, estadísticas).
- Config pública en `restaurant_settings.digital_card` (en caché 10 min en el teléfono). La contraseña del
  Wi-Fi está en `digital_card_wifi` (sólo admin) y se entrega con `digital_card_wifi()` al abrir el Wi-Fi.
- Analíticas: contadores diarios (`digital_card_stats`) enviados en un solo lote por visita con
  `track_digital_card()`. `?src=nfc` / `?src=qr` indican el origen. Sin datos personales.
- SQL: `supabase/sql/07_digital_card.sql`.

## Joakina Club (fidelización)

Sistema de puntos, niveles, recompensas, desafíos y canjes, integrado con los pedidos.

- **Rutas públicas:** `/club`, `/club/registro`, `/club/login`, `/club/mi-cuenta`, `/club/recompensas`, `/club/misiones`.
  `/club?suc=principal&mesa=5` sirve para el NFC: sólo muestra el contexto, **nunca suma puntos**.
- **Panel:** `/admin` → *Joakina Club* (socios, puntos, recompensas, desafíos, canjes, configuración).
- **Código:** `src/club/engine.js` (reglas puras), `src/club/store.js` (servicio con transacciones,
  idempotencia y auditoría), `src/club/seed.js` (datos demo), pantallas en `src/club/` y `src/pages/AdminClub.jsx`.
- **Puntos de pedidos:** se acreditan sólo cuando el pedido pasa a *Entregado* y tiene un socio asociado;
  si deja de estar entregado se revierten. Los pedidos sin socio no generan puntos.
- **Datos demo:** socios marcados DEMO (contraseña `demo1234`); se pueden ocultar o borrar desde *Configuración*.

> **Demo:** el club todavía guarda socios y puntos en `localStorage` (una base por navegador); la carta, los pedidos y las reservas ya están en Supabase. Los puntos de un pedido se acreditan en el navegador donde se marca Entregado.
> Para producción hay que reemplazar `loadDb`/`writeDb` de `store.js` por una base de datos real y proteger
> las funciones de administración. La lógica y las pantallas se mantienen.
