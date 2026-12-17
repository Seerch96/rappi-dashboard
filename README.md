# Monitoreo de tiendas visibles

Tablero web para analizar la serie temporal `synthetic_monitoring_visible_stores`
(tabla `availability(ts timestamptz pk, value bigint)` en Supabase), con
autenticación email/password, gráficos, comparador de días y un asistente
conversacional con Gemini Flash.

## Stack

- Next.js 16 (App Router, TypeScript, Cache Components)
- Tailwind CSS v4 + shadcn/ui (estilo `base-nova`) + lucide-react
- Recharts
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- Google Gen AI SDK (`@google/genai`)

## Requisitos

- Node.js 22 o superior (recomendado por `@supabase/supabase-js` y `@google/genai`; con Node 20 funciona pero muestra avisos)
- Un proyecto de Supabase con la tabla `availability` y las funciones RPC:
  - `availability_series(p_from, p_to, p_minutes)`
  - `availability_hourly(p_from, p_to)`
  - `availability_drops(p_from, p_to, p_limit)`
  - `availability_stats(p_from, p_to)` (función SQL de KPIs; ver más abajo)
- Una API key de Google AI Studio para Gemini

## Configuración

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Copia `.env.example` a `.env.local` y completa los valores:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Uso |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase (cliente y servidor) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave anónima para auth y sesión |
   | `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor: ejecuta las RPC de datos y herramientas del chat |
   | `GEMINI_API_KEY` | Solo servidor: API key de Gemini |
   | `GEMINI_MODEL` | Opcional: modelo de Gemini (por defecto `gemini-3.5-flash-lite`) |

   Al iniciar el servidor (`next dev` / `next start`), `lib/env.ts` valida que
   las cuatro variables obligatorias existan y lanza un error indicando solo el
   nombre de las que faltan (nunca sus valores). Los errores de autenticación de
   Supabase se registran en el servidor sin incluir claves ni el correo completo.

3. Ejecuta en el SQL Editor de Supabase la función de agregación para KPIs
   (calcula sobre todo el rango sin descargar filas):

   ```sql
   create or replace function public.availability_stats(
     p_from timestamptz,
     p_to timestamptz
   )
   returns table (
     max_value bigint,
     avg_value numeric,
     min_positive bigint,
     positive_samples bigint,
     total_samples bigint,
     peak_ts timestamptz
   )
   language sql
   stable
   security definer
   set search_path = public
   as $$
     with filtered as (
       select ts, value
       from public.availability
       where ts >= p_from
         and ts <= p_to
     ),
     positive as (
       select ts, value
       from filtered
       where value > 0
     ),
     peak as (
       select ts
       from positive
       order by value desc, ts asc
       limit 1
     )
     select
       (select max(value)::bigint from positive) as max_value,
       (select avg(value)::numeric from positive) as avg_value,
       (select min(value)::bigint from positive) as min_positive,
       (select count(*)::bigint from positive) as positive_samples,
       (select count(*)::bigint from filtered) as total_samples,
       (select ts from peak) as peak_ts;
   $$;

   revoke all on function public.availability_stats(timestamptz, timestamptz) from public;
   grant execute on function public.availability_stats(timestamptz, timestamptz) to service_role;
   notify pgrst, 'reload schema';
   ```

4. En Supabase, habilita el proveedor de autenticación **Email** y configura la
   URL de redirección `http://localhost:3000/auth/callback` (y la de producción).
   El registro usa confirmación por correo si está activada en el proyecto.

## Ejecución

```bash
npm run dev       # desarrollo en http://localhost:3000
npm run lint      # ESLint
npm run build     # build de producción
npm run start     # servidor de producción
```

Rutas principales:

- `/login` y `/register`: autenticación email/password.
- `/dashboard`: tablero protegido (redirige a `/login` sin sesión).
- `/auth/callback`: intercambio del código de confirmación de correo.
- `/api/chat`: route handler del asistente (requiere sesión).

## Decisiones técnicas

### Autenticación y protección de rutas

- Se usa `@supabase/ssr` con clientes separados: navegador (`lib/supabase/client.ts`),
  servidor con cookies (`lib/supabase/server.ts`) y service role solo servidor
  (`lib/supabase/admin.ts`, con `server-only`).
- En Next.js 16 `middleware.ts` pasó a llamarse `proxy.ts`. `proxy.ts` refresca
  la sesión con Supabase y protege `/dashboard/:path*`, además de redirigir a
  `/dashboard` a usuarios autenticados que visitan `/login` o `/register`.
- La protección no depende solo del proxy: el dashboard, las Server Actions y
  `/api/chat` vuelven a validar el usuario con `supabase.auth.getUser()`.

### Acceso a datos

- Todas las consultas usan exclusivamente las RPC
  (`availability_series`, `availability_hourly`, `availability_drops` y
  `availability_stats`) mediante la service role key en el servidor. Nunca se
  trae la tabla completa ni se inventan columnas. Los KPIs (máx., promedio,
  mín. > 0, muestras y pico) se agregan en SQL con `availability_stats` sobre
  todo el rango, sin depender de filas descargadas.
- Las respuestas de las RPC se normalizan de forma defensiva (aceptando alias
  habituales como `ts`/`bucket` o `value`/`avg_value`) para no acoplar la UI a
  nombres de columnas de salida no documentados.
- Límites de rango (máximo 62 días) y validación de fechas se hacen en el
  servidor antes de llamar a Supabase.
- Fechas y horas se manejan siempre en `America/Bogota` (UTC-5): los filtros
  `YYYY-MM-DD` se convierten a bordes `-05:00` y la UI formatea con `Intl` en esa
  zona horaria.

### Interpretación de la serie

- La serie tiene datos cada 10 s entre el 2026-02-01 y el 2026-02-11 (el día
  11 solo llega hasta ~15:00 hora Colombia), con ventanas diarias aproximadas
  de 06:11 a 00:06. La madrugada son **huecos de ausencia de datos**, no caídas.
- En el gráfico de línea los huecos se insertan como valores nulos y la línea se
  corta (`connectNulls={false}`), evitando dibujar caídas ficticias durante la
  noche.
- Los KPIs (`máx.`, `promedio`, `mín. > 0`) se calculan en SQL sobre todo el
  rango con `availability_stats`, descartando valores `<= 0` (bordes de la
  ventana diaria). El "pico del día" corresponde al último día del rango.
- La variación compara el promedio del rango seleccionado contra el periodo
  inmediatamente anterior de igual duración; cuando el rango es de un solo día
  se etiqueta "vs día anterior".
- El gráfico de línea ofrece rango (último día, 3, 7 días o todo) y agregación
  de 5/15/60 min. El patrón horario usa `availability_hourly` y oculta con
  `null` las horas sin datos (madrugada). Las caídas vienen de
  `availability_drops`.
- El comparador superpone dos días calendario alineados por minuto del día en
  hora Colombia y solo muestra los minutos presentes en ambos días
  (intersección).

### Chatbot con function calling

- `POST /api/chat` recibe el historial de mensajes, exige sesión Supabase y usa
  `@google/genai` con `gemini-3.5-flash-lite` por defecto (configurable con
  `GEMINI_MODEL`). Los errores del modelo se registran en consola con status y
  mensaje (sin claves) y se devuelve un error claro al widget.
- El bucle de function calling ejecuta en servidor las herramientas
  `getSummary(from,to)`, `getHourlyPattern(from,to)`, `getBiggestDrops(from,to,limit)`
  y `compareDays(dayA,dayB)` con la service role key, y devuelve los resultados
  al modelo como `functionResponse`. Se limita a 6 rondas de herramientas.
- El prompt de sistema instruye responder en español y breve, usar solo datos
  devueltos por las herramientas, indicar fecha y hora (America/Bogota) por
  cifra, aclarar que los huecos nocturnos son ausencia de datos y señalar que
  el día 11 de febrero solo llega hasta ~15:00 (fuera de rango se indica).
- El widget flotante del dashboard mantiene el historial en cliente y muestra
  sugerencias iniciales; la API key de Gemini nunca llega al navegador.

### UI

- Tema oscuro por defecto con toggle claro/oscuro persistido en `localStorage` y
  script inline para evitar parpadeo.
- Acento naranja `#FF441F` como `--primary` y `--ring`, gráficos y estados
  activos; diseño responsive con tarjetas, skeletons y estados vacíos/error.
- El dashboard usa Cache Components: el contenido que lee la sesión se renderiza
  dentro de `<Suspense>`, manteniendo un shell estático.

## Decisiones de diseño

- **Identidad y paleta**: naranja primario `#FF441F` (hover más oscuro y versión
  suave al 10% en chips/estados activos) sobre neutros cálidos: fondo `#FFF8F5`,
  tarjetas blancas, texto `#2B2B2B` y bordes `#F0E4DF`.
- **Tema**: claro por defecto y modo oscuro opcional con botón en el header
  (fondo casi negro manteniendo el naranja). La preferencia se guarda en
  `localStorage` y un script inline evita el parpadeo inicial.
- **Tipografía y formas**: pila de fuentes del sistema (sin descargas externas),
  títulos en peso 600–700, KPIs grandes en negrita, tarjetas `rounded-2xl`,
  botones/chips `rounded-full` y sombras suaves.
- **Wordmark**: texto "rappi · availability" con punto naranja, sin logos ni
  imágenes de marca.
- **Dashboard**: controles de rango y agregación como segmented controls en el
  header; gráfico de área naranja con degradado y huecos nocturnos en corte;
  barras horarias con la hora pico resaltada; tabla con hover y porcentaje en
  chip rojo; skeletons y estados vacíos amables.
- **Chat**: botón flotante circular naranja y panel tipo ventana con burbujas
  (usuario naranja, asistente gris claro), indicador "escribiendo...",
  sugerencias clicables, scroll automático y vista casi a pantalla completa en
  móvil.
- **Responsive**: tarjetas en una columna en celular, filtros y controles
  adaptables, tablas con scroll horizontal y header con controles desplazables.

## Estructura

```text
app/
  actions/            Server Actions (auth y consultas del dashboard)
  api/chat/route.ts   Endpoint del asistente con function calling
  auth/callback/      Callback de confirmación de Supabase
  dashboard/          Página protegida del tablero
  login/ register/    Autenticación
components/
  auth/               Formularios de acceso
  chat/               Widget flotante
  dashboard/          KPIs, gráficos, tabla y comparador
  ui/                 Componentes shadcn/ui
lib/
  availability.ts     Capa de datos con RPC y cálculo de métricas
  chat/tools.ts       Declaración y ejecución de herramientas de Gemini
  supabase/           Clientes browser/server/admin y refresco de sesión
  time.ts             Utilidades de fecha y zona horaria America/Bogota
proxy.ts              Protección de rutas y refresco de sesión (ex-middleware)
```
