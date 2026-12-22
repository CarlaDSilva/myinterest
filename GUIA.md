# MyInterest 1.4 · Helado de frutos rojos — Guía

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
| `GUIA.md` | Esta guía. No hace falta subirla. |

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
3. Mantén pulsada una foto medio segundo: la foto da un pequeño salto y se abre el menú con 4 opciones como máximo (Hecho, Guardar, Sacar de la carpeta, Borrar). **No** debe salir el menú de iOS (Copiar, Compartir…).
4. Guardar (chincheta) → escribe "Prueba" en el buscador → *Crear «Prueba»*. El contador baja a 19. Toca el botón de deshacer (flecha curva): vuelve a 20.
5. Mueve una foto a "Prueba", marca otra como *Hecho* y borra otra. Contador: 17.
6. Filtros → *Seleccionar todo*: la foto de "Prueba" aparece con borde de su color. *Deseleccionar todo* → el feed se vacía. Toca *Solo* en "Por decidir" para volver.
7. Crea 3 carpetas más y ponlas en *Activa*: en la cuarta, la app te obliga a pasar otra a *Algún día* (el máximo, 3 por defecto, se cambia en Ajustes).
8. Abre una carpeta, escribe una nota y "Lo próximo". Sal de la app, ciérrala del todo y vuelve: debe seguir escrito.
9. Pestaña Hechos: aparece la foto con su fecha.
10. Toca una foto: se abre grande. Abajo tienes nota (lápiz), guardar en carpeta (chincheta) y guardar en el iPhone (compartir). Pellizca para hacer zoom, toca dos veces para ampliar, desliza a los lados para pasar y hacia abajo para cerrar.
11. Ajustes → *Exportar* → *Guardar en Archivos*.
12. Activa el modo avión y abre la app: debe funcionar igual.
13. Prueba de restauración (opcional): borra la app de la pantalla de inicio, vuelve a instalarla, toca **primero** *Importar copia* y **después** importa las 20 fotos. Cada foto debe volver a su carpeta, y la borrada no debe entrar.

Si todo eso funciona, importa las 4.000 **por tandas de 300–500**, con el iPhone enchufado y la app abierta. Al terminar, exporta la copia.
