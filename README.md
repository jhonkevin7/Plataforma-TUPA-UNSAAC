# PLADDES · Trámites TUPA de la UNSAAC

Proyecto académico de Desarrollo de Software I de la Universidad Nacional de San Antonio Abad del Cusco. Permite consultar procedimientos administrativos, presentar solicitudes con documentos adjuntos y seguir la atención de cada expediente.

**[Abrir la demostración en Railway](https://plataforma-tupa-unsaac-production.up.railway.app/)** · [Consultar el catálogo en JSON](https://plataforma-tupa-unsaac-production.up.railway.app/api/procedimientos)

Usa únicamente datos ficticios. La disponibilidad de la demostración depende del servicio de alojamiento.

## Qué se puede hacer

- Consultar costos, plazos y requisitos de 20 procedimientos para estudiantes, docentes y público general.
- Registrar una solicitud en cuatro pasos y consultar su historial con un código de seguimiento.
- Gestionar expedientes por dependencia y exportar reportes en PDF y Excel.
- Administrar usuarios, dependencias, procedimientos y requisitos con el perfil de superadministrador.

## Arquitectura

| Componente | Tecnologías | Responsabilidad |
| --- | --- | --- |
| `frontend/` | React, Vite, Tailwind CSS y Axios | Interfaz y comunicación con la API |
| `backend/` | Node.js, Express, Sequelize y Multer | Autenticación, reglas de negocio y adjuntos |
| Base de datos | MySQL 8 | Usuarios, catálogo, expedientes e historial |
| `Dockerfile` | Docker | Compila React y sirve la web y la API desde Express |

## Ejecutar la versión publicada en Windows

Se recomienda Node.js 24 con npm 11, MySQL 8 y PowerShell. El frontend necesita la API y MySQL para funcionar. Descarga y extrae el ZIP de GitHub o clona el repositorio.

```powershell
git clone https://github.com/jhonkevin7/Plataforma-TUPA-UNSAAC.git
cd Plataforma-TUPA-UNSAAC
```

### 1. Crear una base de datos vacía

En MySQL Workbench o en el cliente de MySQL, ejecuta lo siguiente con un usuario que tenga permisos para crear tablas. Si ya existe una base con ese nombre, elige otro y actualiza DB_NAME.

```sql
CREATE DATABASE pladdes_revision CHARACTER SET utf8mb4;
```

### 2. Compilar la web e instalar la API

Desde la raíz del proyecto, ejecuta en PowerShell

```powershell
cd frontend
npm.cmd ci
npm.cmd run build
cd ../backend
npm.cmd ci
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Guarda el valor aleatorio del último comando para JWT_SECRET.

### 3. Configurar el primer inicio

Crea el archivo local `backend/.env` y sustituye los valores entre signos de menor y mayor por tus propios datos. Mantén el archivo fuera de Git.

```dotenv
NODE_ENV=production
PORT=4000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=pladdes_revision
DB_USER=<usuario_local>
DB_PASSWORD=<clave_de_mysql>
JWT_SECRET=<valor_aleatorio_generado>
INITIAL_ADMIN_EMAIL=<nombre>@unsaac.edu.pe
INITIAL_ADMIN_PASSWORD=<clave_privada_de_al_menos_12_caracteres>
```

El modo de producción permite que Express sirva el frontend compilado y ejecute la inicialización de la base vacía. Desde la carpeta `backend`, ejecuta

```powershell
npm.cmd start
```

Abre [la aplicación local](http://localhost:4000) y comprueba [el estado de la API](http://localhost:4000/api/health). Entra por **Admin** con la cuenta inicial. El primer inicio carga el catálogo, 71 requisitos, 5 dependencias y un superadministrador. Crea las cuentas adicionales en **Panel Admin → Usuarios**.

Después de comprobar el acceso, retira las dos variables `INITIAL_ADMIN_*` de tu archivo local y reinicia el servidor. Conserva JWT_SECRET. Para volver a ejecutar la aplicación basta con mantener MySQL activo y ejecutar `npm.cmd start` en `backend`.

## Prueba del flujo

1. Crea un estudiante y un administrador de Secretaría General desde la cuenta de superadministrador.
2. Como estudiante, busca **Constancia de Matrícula** y completa el formulario con archivos ficticios. La referencia de pago es de demostración.
3. Guarda el código generado. Como administrador, abre **Expedientes** y actualiza el estado.
4. Consulta el código en **Seguimiento** y verifica el cambio en el historial.

## Alcance de la entrega

Los adjuntos se almacenan en `backend/uploads`. En la nube necesitan almacenamiento persistente para sobrevivir a un redespliegue. El envío de correos requiere configuración SMTP. El sistema registra referencias de pago sin realizar transacciones bancarias.
