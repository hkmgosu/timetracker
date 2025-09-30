# TimeTracker - Sistema de Gestión de Tiempo

Sistema integral de gestión de tiempo y proyectos para equipos de desarrollo, construido con Next.js 15 y PostgreSQL.

## 🚀 Características Principales

- **Gestión Multi-tenant**: Soporte para múltiples organizaciones con aislamiento de datos
- **Control de Acceso por Roles**: Sistema RBAC con roles Admin, Leader y Member
- **Seguimiento de Tiempo**: Registro detallado de horas trabajadas por proyecto y tarea
- **Gestión de Proyectos**: Administración completa de proyectos, tareas y equipos
- **Reportes y Analytics**: Dashboards con métricas y visualizaciones en tiempo real
- **Recuperación de Contraseña**: Sistema seguro de recuperación vía email con Brevo
- **Autenticación Segura**: NextAuth.js con encriptación bcrypt

## 🛠️ Stack Tecnológico

- **Framework**: Next.js 15 con App Router
- **Base de Datos**: PostgreSQL + Prisma ORM
- **Autenticación**: NextAuth.js v4
- **UI/UX**: Radix UI + shadcn/ui + Tailwind CSS
- **Validación**: Zod + React Hook Form
- **Email**: Brevo (SendinBlue) para transaccionales
- **Gráficos**: Recharts para visualizaciones

## 📋 Requisitos Previos

- Node.js 18+ 
- Docker y Docker Compose
- Cuenta de Brevo (para emails)

## 🔧 Instalación y Configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/guxtech/timetracker.git
cd timetracker
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crear archivo `.env.local` con:

```env
# Database
DATABASE_URL="postgresql://admin:example@localhost:5432/timetracker?schema=public"
POSTGRES_USER=admin
POSTGRES_PASSWORD=example
POSTGRES_DB=timetracker
POSTGRES_HOST=localhost
POSTGRES_PORT=5432

# Authentication
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here-replace-with-secure-key

# Email (Brevo)
BREVO_API_KEY=your-brevo-api-key-here
FROM_EMAIL=your-verified-email@domain.com
FROM_NAME=TimeTracker
```

### 4. Iniciar base de datos

```bash
# Levantar PostgreSQL con Docker
docker-compose -f docker-postgres.yml up -d

# Inicializar base de datos con extensión UUID
npx tsx scripts/init-db.ts

# Aplicar esquema de Prisma
npx prisma db push

# Generar cliente de Prisma
npx prisma generate
```

### 5. Crear usuarios de prueba

```bash
npx tsx scripts/seed-users.ts
```

Esto creará los siguientes usuarios:
- **Admin**: admin@gux.tech / Test123!
- **Leader**: leader@gux.tech / Test123!
- **Member**: member@gux.tech / Test123!

### 6. Iniciar servidor de desarrollo

```bash
npm run dev
```

La aplicación estará disponible en http://localhost:3000

## 📂 Estructura del Proyecto

```
timetracker/
├── app/                      # App Router de Next.js
│   ├── (authenticated)/      # Rutas protegidas
│   ├── api/                  # API endpoints
│   ├── login/                # Página de login
│   ├── forgot-password/      # Recuperación de contraseña
│   └── reset-password/       # Resetear contraseña
├── components/               # Componentes React
│   ├── ui/                   # Componentes shadcn/ui
│   ├── dashboard/            # Componentes del dashboard
│   └── forms/                # Formularios
├── lib/                      # Utilidades y configuración
│   ├── auth/                 # Configuración NextAuth
│   ├── prisma.ts             # Cliente Prisma
│   └── email.ts              # Servicio de email
├── prisma/                   # Esquema y migraciones
├── scripts/                  # Scripts de utilidad
└── docker-postgres.yml       # Configuración Docker
```

## 🔑 Funcionalidades por Rol

### Admin
- Gestión completa de usuarios y equipos
- Acceso a todos los proyectos y reportes
- Configuración de la organización
- Vista de métricas globales

### Leader
- Gestión de su equipo
- Creación y asignación de tareas
- Reportes de su equipo
- Aprobación de horas

### Member
- Registro de horas trabajadas
- Vista de tareas asignadas
- Reportes personales
- Actualización de estado de tareas

## 🐳 Docker

### PostgreSQL con PgAdmin

```bash
# Iniciar servicios
docker-compose -f docker-postgres.yml up -d

# Detener servicios
docker-compose -f docker-postgres.yml down

# Ver logs
docker-compose -f docker-postgres.yml logs -f
```

PgAdmin disponible en: http://localhost:8080
- Email: admin@admin.com
- Password: example

## 🧪 Comandos Útiles

```bash
# Desarrollo
npm run dev                     # Iniciar servidor de desarrollo
npm run build                   # Compilar para producción
npm run start                   # Iniciar servidor de producción
npm run lint                    # Ejecutar linter

# Base de datos
npx prisma studio               # GUI para explorar datos
npx prisma db push              # Sincronizar esquema sin migraciones
npx prisma migrate dev          # Crear nueva migración
npx prisma generate             # Regenerar cliente Prisma

# Scripts personalizados
npx tsx scripts/seed-users.ts   # Crear usuarios de prueba
npx tsx scripts/init-db.ts      # Inicializar base de datos
```

## 📧 Configuración de Email (Brevo)

1. Crear cuenta en [Brevo](https://www.brevo.com)
2. Obtener API key desde Settings → SMTP & API
3. Verificar dominio o email remitente
4. Configurar variables de entorno

## 🚀 Despliegue

### Producción con Vercel

1. Conectar repositorio en Vercel
2. Configurar variables de entorno
3. Configurar base de datos PostgreSQL (ej: Supabase, Neon)
4. Deploy automático con cada push a main

### Producción con Docker

```bash
# Construir imagen
docker build -t timetracker .

# Ejecutar contenedor
docker run -p 3000:3000 --env-file .env.production timetracker
```

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es privado y propiedad de GUX Technologies.

## 📞 Soporte

Para soporte y consultas: soporte@gux.tech

---

Desarrollado con ❤️ por [GUX Technologies](https://gux.tech)