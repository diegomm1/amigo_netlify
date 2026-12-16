# Amigo invisible

Aplicación Next.js en español para organizar un sorteo privado. Cada anfitrión genera una clave privada y crea un único sorteo. El anfitrión entrega a cada participante el código del sorteo y su propia contraseña individual. Las contraseñas y la clave del anfitrión solo se muestran una vez: guárdalas en un lugar seguro. Si se pierden las contraseñas personales no se pueden recuperar y se debe crear otro sorteo con un nuevo anfitrión.

## Configuración

Se necesita un Redis compartido compatible con la API REST de Upstash. Configura estas variables en el proveedor de despliegue (y en `.env.local` para desarrollo):

```
KV_REST_API_URL=https://tu-instancia.upstash.io
KV_REST_API_TOKEN=tu-token-rest
```

La aplicación necesita las operaciones GET, SET y EVAL, y acceso a los comandos INCR, EXPIRE y DEL desde Lua. Mantén el token fuera del repositorio. Usa HTTPS en producción. Ejecuta `npm install`, `npm run dev` o `npm run build && npm start`.

La clave del anfitrión y las contraseñas se generan con 192 bits de aleatoriedad y en el servidor solo se guardan sus resúmenes SHA-256. Los sorteos se almacenan de forma persistente y no se recalculan. El servidor limita los intentos de cada participante de manera compartida durante 15 minutos. La sesión del anfitrión usa una cookie HttpOnly de ocho horas; la clave permite volver a iniciar sesión. Protege las copias de seguridad y el acceso administrativo a Redis, pues contienen los nombres y asignaciones.

## Migración desde la versión anterior

La versión anterior utilizaba una lista fija, contraseñas de entorno y una semilla de solo 32 bits. Se ha desactivado su API por seguridad: los sorteos antiguos no se migran automáticamente y el anfitrión debe crear un sorteo nuevo y repartir sus nuevas claves. No actives la nueva versión durante un sorteo en curso sin acordar antes este cambio con sus participantes. Las variables antiguas `CONTRASENAS` y `SORTEO_SECRET` ya no se usan.

## Despliegue en Netlify

1. Conecta este repositorio a un nuevo sitio de Netlify y selecciona la rama que quieres desplegar. Netlify detecta Next.js y configura su adaptador para las páginas y rutas de API.
2. En **Site configuration → Environment variables**, crea `KV_REST_API_URL` y `KV_REST_API_TOKEN` con los datos REST de tu base de datos Upstash Redis. Si se permite seleccionar ámbitos, incluye **Functions** (y **Builds** para disponibilidad en ambos). No uses el prefijo `NEXT_PUBLIC_` ni subas el token a GitHub.
3. Despliega de nuevo tras añadir o modificar las variables. El comando de compilación y la versión de Node están en `netlify.toml`.
4. Comprueba en el dominio publicado la generación de la clave del anfitrión, el acceso, la creación de participantes y la consulta de cada contraseña. Sin Redis configurado, la web se muestra pero las operaciones del servidor no funcionan.

La aplicación usa almacenamiento externo compartido: el sistema de archivos de las funciones de Netlify no conserva los sorteos. Las claves individuales solo se muestran al crear el sorteo y no se pueden recuperar.
