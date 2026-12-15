# 🎄 Canasta Navideña 2027 — INEGO INDUSTRIAS

Plataforma web completa para la venta, suscripción y gestión de **Canastas Navideñas 2027** bajo plan de ahorro programado de **11 mensualidades (Enero a Noviembre)**, con Portal de Clientes, Panel de Administración, Contrato Digital + Recibos en PDF, notificaciones automáticas vía SMTP y Cron Job de control de atrasos.

---

## 🚀 Stack Tecnológico

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Estilos & Animaciones:** Tailwind CSS v4 + Framer Motion + Lucide Icons
- **Base de Datos:** MySQL + Prisma ORM v6
- **Autenticación:** JWT firmado (`jose`) con cookies `HttpOnly` seguras + `bcryptjs` (roles `CLIENTE` y `ADMIN`)
- **PDFs Oficiales:** `pdf-lib` (Contrato Digital completo con 8 cláusulas + Recibos de Pago mensuales)
- **Correos:** Nodemailer vía SMTP (plantillas HTML navideñas + adjuntos PDF)
- **Automatización:** Endpoint `/api/cron/check-overdue` protegido por `CRON_SECRET` + worker `node-cron` para VPS/local

---

## 🛠️ Instalación y Puesta en Marcha Local

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
Copia `.env.example` a `.env` y completa tus credenciales:

```env
DATABASE_URL="mysql://USUARIO:CONTRASENA@localhost:3306/canasta_navidena_2027"
JWT_SECRET="genera-una-clave-segura-de-al-menos-32-caracteres"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

ADMIN_EMAIL="inegoindustrias91@gmail.com"
ADMIN_PASSWORD="AdminInego2027!"

SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="inegoindustrias91@gmail.com"
SMTP_PASS="tu-contrasena-de-aplicacion-gmail"
SMTP_FROM="INEGO INDUSTRIAS - Canasta Navideña 2027 <inegoindustrias91@gmail.com>"

CRON_SECRET="token-secreto-para-el-cron-job"
GEMINI_API_KEY="tu-api-key-de-google-ai-studio"
```

> **Nota para Gmail SMTP:** Activa la Verificación en 2 Pasos en tu cuenta de Google y genera una **Contraseña de Aplicación** en *Cuenta de Google → Seguridad → Contraseñas de aplicaciones*. Coloca esa clave de 16 caracteres en `SMTP_PASS`. Si `SMTP_PASS` está vacío en desarrollo, la plataforma registra el correo en consola sin interrumpir el flujo.

### 3. Crear tablas en MySQL y cargar el Catálogo 2027 (Seed)
```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

El seed carga automáticamente:
- **5 Combos de Canastas Completas:** `#1A Pavo ($10.50)`, `#1B Brazo de Chancho ($10.50)`, `#2 Familiar Doble Proteína ($20.50 - Más Popular)`, `#3 Gran Cena ($24.50)` y `#4 Premium Imperial ($27.50)`.
- **5 Opciones de Combo #5 (Solo Carnes):** Pierna Chancho 14-16 kl. (`$12.50`), Brazo Chancho 7-8 kl. (`$6.50`), Pavo 7-8 kl. (`$6.50`), Pavo 9-10 kl. (`$7.50`) y Pavo 13-16 kl. (`$11.50`).
- **Configuración del sistema:** Día límite mensual = `10`, Campaña = `2027`.
- **Usuario Administrador por defecto:** `inegoindustrias91@gmail.com` / `AdminInego2027!` (cámbialo en `.env` antes de producción).

### 4. Iniciar servidor de desarrollo
```bash
npm run dev
```
Abre [http://localhost:3000](http://localhost:3000).

---

## ⏰ Automatización (Cuotas Atrasadas y Recetas con Gemini IA)

El proyecto incluye dos endpoints protegidos por `CRON_SECRET` (`Authorization: Bearer TU_CRON_SECRET`):
1. **`/api/cron/check-overdue`** *(diario a las 08:00 AM)*: marca cuotas vencidas como **`ATRASADO`** y envía alertas por SMTP.
2. **`/api/cron/monthly-recipe`** *(día 15 de cada mes a las 09:00 AM)*: genera una receta navideña ecuatoriana única con **Gemini 2.5 Flash** (con respaldo de 12 recetas precargadas en MySQL si la API falla) y la envía por SMTP a todos los clientes con suscripción `ACTIVA`.

### Opción A: Entorno Local o VPS (con `node-cron` + PM2)
Ejecuta el worker incluido (corre ambos cron jobs en horario de Ecuador `America/Guayaquil`):
```bash
npm run cron:worker
```
En producción en VPS con PM2:
```bash
pm2 start "npm run start" --name canasta-web
pm2 start "npm run cron:worker" --name canasta-cron
```

### Opción B: Cron externo / cPanel / Vercel Cron
Configura llamadas `GET` o `POST` con cabecera `Authorization: Bearer TU_CRON_SECRET` a:
- `https://TU-DOMINIO.com/api/cron/check-overdue` (diario)
- `https://TU-DOMINIO.com/api/cron/monthly-recipe` (día 15 de cada mes)

También puedes probar o disparar ambos manualmente desde **`/admin`** (*Recetas y Difusión* y *Configuración*).

---

## 📂 Rutas Principales

| Ruta | Descripción |
| :--- | :--- |
| `/` | Landing Page navideña 2027 (Hero, Combos #1A–#4, Combo #5 Solo Carnes, Corporativo +10, Cuentas Bancarias) |
| `/register` | Registro de cliente + selección de combo + `ContractModal` obligatorio |
| `/login` | Inicio de sesión (redirige automáticamente a `/dashboard` o `/admin`) |
| `/dashboard` | Portal del Cliente: múltiples canastas, 11 cuadritos interactivos, descarga de Contrato PDF y Recibos PDF |
| `/admin` | Panel Admin: KPIs, buscador de clientes, registro de pagos, cotizaciones corporativas, recetas y día límite |

---

## 📞 Datos Oficiales de Campaña

- **Empresa:** INEGO INDUSTRIAS
- **Responsable:** Inez Espin Ayala
- **Teléfono / WhatsApp:** `0997829472`
- **Correo:** `inegoindustrias91@gmail.com`
- **Cuentas de Ahorros:** Banco Bolivariano `#1831022299` · Banco Pichincha `#5563449000` · Banco Guayaquil `#3670843`
