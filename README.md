# Webapp de puntajes por estaciones

## Incluye
- `index.html`, `styles.css`, `app.js`: interfaz web para GitHub Pages.
- `Code.gs`: backend Google Apps Script vinculado a la planilla.
- La aplicación crea automáticamente los equipos EQ01 a EQ12 si no existen.

## 1. Preparar Google Sheets
1. Abre tu hoja de cálculo.
2. Verifica que la primera pestaña sea la que quieres usar.
3. La fila 1 debe contener exactamente estos encabezados, en este orden:
   `ID_EQ | NOM_EQ | ST1 | ST2 | ST3 | ST4 | ST5 | ST6`
4. Si la hoja está vacía, el script crea los encabezados y los 12 equipos. Si ya tienes los encabezados y datos, los conserva.

## 2. Crear el Apps Script
1. En la planilla, entra a **Extensiones > Apps Script**.
2. Borra el contenido de `Código.gs` y pega el contenido de `Code.gs` de este paquete.
3. Guarda el proyecto.
4. Selecciona **Implementar > Nueva implementación**.
5. Tipo: **Aplicación web**.
6. Ejecutar como: **Yo**.
7. Quién tiene acceso: **Cualquier persona**.
8. Pulsa Implementar, autoriza los permisos y copia la URL que termina en `/exec`.

> La URL `/exec` permite que la webapp pública consulte y actualice la planilla. Comparte la URL de GitHub Pages solo con las personas que deban usar el sistema. Para mayor seguridad, se puede agregar una clave de acceso y una pantalla de autenticación.

## 3. Conectar el frontend
La URL de tu implementación de Apps Script ya está configurada en `app.js`. Si vuelves a implementar Apps Script y cambia la URL `/exec`, actualiza la constante `API_URL` en ese archivo.

## 4. Publicar en GitHub Pages
1. Crea un repositorio en GitHub.
2. Sube `index.html`, `styles.css` y `app.js` a la raíz del repositorio.
3. En **Settings > Pages**, selecciona publicar desde la rama principal (`main`) y carpeta `/root`.
4. Guarda y espera la URL pública del sitio.

## 5. Probar
- Abre la webapp y revisa que aparezcan los 12 equipos.
- Ingresa un puntaje en una estación y comprueba que se actualice en Sheets.
- Cambia el nombre de un equipo y revisa el Leaderboard.
- Abre la webapp en otro dispositivo y pulsa Actualizar.

## Consideraciones
- La primera pestaña de la planilla es la que utiliza el script.
- Los identificadores iniciales son `EQ01` a `EQ12`; puedes cambiar los nombres ficticios desde la pestaña **Nombres**.
- Los puntajes vacíos se muestran como cero.
- La webapp consulta la planilla al cargar y cada 60 segundos. También permite actualizar manualmente.
- Esta versión usa JSONP para evitar los problemas habituales de CORS al consumir Apps Script desde GitHub Pages. Las acciones de escritura se envían como solicitudes GET; por eso no conviene publicar la URL del Apps Script en lugares donde no deban poder modificar los puntajes.
- Si tu planilla ya contiene equipos con códigos distintos, conserva esos códigos: la aplicación mostrará los equipos que encuentre y el script no crea duplicados con los códigos `EQ01`–`EQ12` que ya existan.
