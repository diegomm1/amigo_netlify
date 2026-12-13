# Amigo Invisible

Web estática (HTML, CSS y JavaScript) con Netlify Functions y Netlify Blobs.

## Puesta en marcha
1. `npm install && npm test`
2. En Netlify define `DRAW_ADMIN_SECRET` (mínimo 16 caracteres, márcala como secreta). Opcional: `MAX_PARTICIPANTS` (100 por defecto).
3. Local: `npm run dev`. Producción: cada `push` a `main` con el repositorio conectado.

## Uso
El organizador añade nombres, escribe su clave y reparte las contraseñas. Cada participante entra en `/#ver`.
Solo hay un sorteo activo: confirmar de nuevo invalida el anterior.

## Notas de seguridad
El sorteo se hace en el servidor; las contraseñas se guardan con scrypt y sal.
Las asignaciones se guardan en Blobs sin cifrado propio: quien administre el proyecto de Netlify podría leerlas.
