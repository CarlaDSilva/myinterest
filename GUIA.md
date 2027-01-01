# MyInterest 4.2 · Helado de frutos rojos — Guía

## 1. Los archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La estructura de la app: pantallas, botones, menús. Es lo que abre Safari. |
| `styles.css` | El aspecto: colores (paleta Helado de frutos rojos), tamaños, columnas, modo oscuro siempre, zonas seguras del iPhone. |
| `app.js` | Todo lo que hace la app: importar, miniaturas, feed, pulsación larga, carpetas, filtros, Hechos, copia de seguridad, visor con zoom, tutorial. |
| `sw.js` | El *service worker* (*trabajador de servicio*): un script que guarda los archivos de la app en el iPhone para que abra sin conexión y se actualice sola cuando subes una versión nueva. |
| `manifest.webmanifest` | El *manifest* (*manifiesto*): nombre, icono y colores que usa iOS al instalarla en la pantalla de inicio. |
| `icon-180.png` | Icono de la pantalla de inicio del iPhone/iPad (*apple-touch-icon*). |
| `icon-192.png`, `icon-512.png` | Iconos para el *manifest*. |
| `worker/worker.js` | El Worker de Cloudflare: recibe los cambios de cada dispositivo, los une y guarda fotos y datos en R2. Se niega a pasar de 9 GB. |
| `worker/wrangler.toml` | Configuración del Worker: nombre `myinterest`, bucket R2 `myinterest`, `keep_vars = true`. |
| `.github/workflows/deploy-worker.yml` | GitHub Actions: despliega el Worker solo cada vez que cambia algo en `worker/`. |
| `GUIA.md` | Esta guía. |

Todos los archivos van en la raíz, sin carpetas: así se suben de golpe desde el iPad.

### Cómo funciona por dentro
- *PWA* (*Progressive Web App*, *aplicación web progresiva*): una web que se instala desde Safari y se abre a pantalla completa como una app.
- Base de datos: *IndexedDB* (*base de datos indexada*), que va dentro del navegador. Es local: vive solo en el iPhone donde la instales. No hay servidor ni cuenta.
- Hay 5 "almacenes" dentro: `photos` (datos de cada foto: nombre, tamaño, carpeta, fecha de Hecho), `thumbs` (miniatura de 420 px de ancho), `originals` (la imagen original, tal cual), `folders` (carpetas) y `meta` (ajustes, filtros, fecha de la última copia).
- Arquitectura: solo cliente. GitHub Pages solo entrega los archivos de la app; tus fotos nunca salen del iPhone.
- Copia: botón Exportar → archivo `.json` (texto) con carpetas, notas, colores, estados, qué foto va en cada carpeta (por nombre y tamaño), fechas de Hecho y lista de borradas. **No incluye las fotos.**

## 2. Publicarla gratis en GitHub Pages (desde el iPad)

1. **Descomprime el ZIP.** En la app Archivos, toca el ZIP: se crea una carpeta `myinterest` con los archivos.
2. **Entra en github.com** con tu cuenta, desde Safari.
3. **Crea el repositorio.** Botón `+` (arriba a la derecha) → *New repository*.
   - *Repository name*: `myinterest`
   - Marca *Public*. GitHub Pages gratis necesita que el repositorio sea público. Lo público es el código de la app, no tus fotos.
   - Toca *Create repository*.
4. **Sube los archivos.** En la página del repositorio, toca *uploading an existing file*. Elige *Seleccionar archivos*, ve a la carpeta `myinterest` y selecciona los 8 archivos (sin `GUIA.md` si quieres). Abajo, toca *Commit changes*.
5. **Activa Pages.** *Settings* (*Ajustes*) → *Pages* (menú lateral). En *Source* elige *Deploy from a branch*; en *Branch* elige `main` y la carpeta `/ (root)` → *Save*.
6. **Espera 1–2 minutos** y recarga esa página. Aparecerá tu dirección: `https://TU-USUARIO.github.io/myinterest/`

Alternativa si GitHub da guerra: Cloudflare Pages permite subir el ZIP tal cual (*Workers & Pages* → *Create* → *Pages* → *Upload assets*).

## 3. Instalarla en el iPhone

1. Abre `https://TU-USUARIO.github.io/myinterest/` **en Safari** (no en Chrome).
2. Botón Compartir (cuadrado con flecha) → *Añadir a pantalla de inicio*.
3. Si aparece la opción *Abrir como app web*, déjala activada.
4. Toca *Añadir*. Ábrela siempre desde ese icono: los datos de la app instalada son distintos de los de la pestaña de Safari.

### Actualizar en el futuro
Sube los archivos nuevos al mismo repositorio (sustituyen a los viejos). Al abrir la app, detecta la versión nueva, borra la caché antigua y se recarga sola. Tus fotos y carpetas no se tocan.

## 4. Preparar las fotos (en Bruce)

- Las fotos están en `C:\Users\Carlita\gallery-dl\pinterest\carlasgz\`, en subcarpetas por tablero.
- Mira cuánto ocupan: clic derecho en la carpeta `carlasgz` → *Propiedades* → *Tamaño*.
- Cópialas a una sola carpeta de iCloud Drive (por ejemplo `iCloud Drive/MyInterest`). iCloud gratis tiene 5 GB: si ocupan más, hazlo por tandas (sube 1.000, impórtalas en la app, bórralas de iCloud y sube las siguientes). La app guarda su propia copia, así que borrar de iCloud no afecta.

## 5. Probar con 20 fotos antes de las 4.000

Marca cada punto:

1. Importa 20 fotos desde *Elegir archivos*. Debe decir "Importadas: 20" y el contador "Quedan 20 por decidir".
2. Importa otra vez 5 de esas 20. Debe decir "Repetidas ignoradas: 5".
3. Mantén pulsada una foto medio segundo (en el feed o vista en grande): se oscurece la pantalla y salen bolitas alrededor del dedo (Hecho, Guardar, Este mes, Archivo, Sacar de la carpeta, Borrar). Sin levantar el dedo, desliza hasta una bolita (se agranda y dice su nombre) y suelta. Si sueltas sin elegir, el menú queda abierto para tocar una bolita; tocando fuera se cierra. **No** debe salir el menú de iOS (Copiar, Compartir…).
4. Guardar (chincheta) → escribe "Prueba" en el buscador → *Crear «Prueba»*. El contador baja a 19. Toca el botón de deshacer (flecha curva): vuelve a 20.
5. Mueve una foto a "Prueba", marca otra como *Hecho* y borra otra. Contador: 17.
6. Filtros → *Seleccionar todo*: la foto de "Prueba" aparece con borde de su color. *Deseleccionar todo* → el feed se vacía. Toca *Solo* en "Por decidir" para volver.
7. Crea 3 carpetas más y ponlas en *Activa*: en la cuarta, la app te obliga a pasar otra a *Algún día* (el máximo, 3 por defecto, se cambia en Ajustes).
8. Abre una carpeta, escribe una nota y "Lo próximo". Sal de la app, ciérrala del todo y vuelve: debe seguir escrito.
8b. Subtableros: dentro de "Prueba", toca *+ Subtablero* y crea "Dulce"; dentro de "Dulce" crea "Fácil". Arriba salen las migas (Prueba › Dulce) y no se puede crear un cuarto nivel. Al guardar solo salen las carpetas principales: mantén pulsada "Prueba" para ver sus subtableros. Arriba salen 3 carpetas *Sugeridas*: donde guardaste antes fotos del mismo tablero de Bruce (pesan más las recientes). Al escribir un nombre nuevo, *Crear «…» como subtablero de…* lo crea dentro de la carpeta que elijas. Guarda una foto en "Fácil": se ve en Fácil, en Dulce y en Prueba. Para salir de una carpeta, desliza hacia la derecha (o la flecha). En un subtablero, *Solo verla aquí dentro* hace que sus fotos no salgan en ningún otro sitio. Con *Mover* puedes llevar un subtablero a otra carpeta o sacarlo a principal. Solo las carpetas principales cuentan para el máximo de activas.
9. Pestaña Hechos: aparece la foto con su fecha. Pestaña de la estrella (Este mes): fotos que salen del inicio durante un mes y luego vuelven solas a Por decidir.
10. Toca una foto: se abre grande. Abajo tienes nota (lápiz), guardar en carpeta (chincheta) y guardar en el iPhone (compartir). Pellizca para hacer zoom, toca dos veces para ampliar, desliza a los lados para pasar y hacia abajo para cerrar.
11. Ajustes → *Exportar* → *Guardar en Archivos*.
12. Activa el modo avión y abre la app: debe funcionar igual.
13. Prueba de restauración (opcional): borra la app de la pantalla de inicio, vuelve a instalarla, toca **primero** *Importar copia* y **después** importa las 20 fotos. Cada foto debe volver a su carpeta, y la borrada no debe entrar.

Si todo eso funciona, importa las 4.000 **por tandas de 300–500**, con el iPhone enchufado y la app abierta. Al terminar, exporta la copia.

## 6. Nube (Cloudflare R2) — puesta en marcha

Qué hace: cada cambio (carpeta, nota, Hecho, borrado) se apunta con su hora y se envía al Worker. El Worker lo une con lo de los otros dispositivos: si dos cambian lo mismo, gana el más reciente. Las fotos y vídeos se suben de uno en uno mientras la app está abierta. Los demás dispositivos descargan las miniaturas al verlas y los originales al abrirlos.

Tope de gasto: Cloudflare no permite poner un límite de gasto a R2, así que lo pone el Worker. Se niega a guardar más de 9 GB (el plan gratis incluye 10 GB) y más de 900.000 escrituras al mes (el plan gratis incluye 1.000.000).

Pasos (una sola vez):
1. Cloudflare → **R2** → activar → **Create bucket** → nombre `myinterest`.
2. Cloudflare → **My Profile → API Tokens → Create Token** → plantilla **Edit Cloudflare Workers** + permiso **Account · Workers R2 Storage · Edit** → crear y copiar el token.
3. GitHub → repositorio `myinterest` → **Settings → Secrets and variables → Actions → New repository secret**:
   - `CLOUDFLARE_API_TOKEN` = el token del paso 2
   - `SYNC_KEY` = una contraseña que inventes (larga, por ejemplo tres palabras y un número)
   - `CLOUDFLARE_ACCOUNT_ID` (solo si el despliegue falla pidiendo la cuenta) = el *Account ID* que aparece en la portada de Cloudflare
4. GitHub → **Actions** → **Desplegar Worker** → **Run workflow**. Cuando salga en verde, el Worker está en `https://myinterest.carlita.workers.dev`.
5. Cloudflare → **Manage Account → Billing → Billable Usage → Create budget alert** → 0,01 $. Es solo un aviso por correo, por si acaso.
6. En la app: **Ajustes → Nube** → escribe la misma contraseña de `SYNC_KEY` → **Conectar**. Repite en cada dispositivo.

Importante: la subida solo avanza con la app abierta (iOS para las apps web en segundo plano). Debajo del contador verás "subiendo N" mientras quedan fotos por subir.
