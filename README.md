# Sistema de Gestión de Cafetería Escolar

Sistema para registrar productos, estudiantes y ventas diarias de una cafetería escolar. Una API REST en .NET guarda los datos de inventario, precios y consumo en SQL Server mediante Entity Framework Core, y una aplicación web en React permite administrarlos desde el navegador.

## Tecnologías
- .NET 10 (ASP.NET Core Web API con Controllers)
- Entity Framework Core 10 (Code First) con SQL Server
- Swagger / OpenAPI para probar los endpoints
- React + TypeScript + Vite + React Router para la interfaz web (carpeta `frontend`)

## Arquitectura en capas
La solución está dividida en cuatro proyectos:

```
GestionCafeteriaEscolar/
├── GestionCafeteriaEscolar.API              # Controllers, Program.cs
├── GestionCafeteriaEscolar.Application      # Core (ServiceResult), Dtos y Services
├── GestionCafeteriaEscolar.Domain           # Core (BaseEntity) y Entities
└── GestionCafeteriaEscolar.Infrastructure   # Context, Migrations, Core (GenericRepository) y Repositories
```

- **Domain**: contiene `Core/BaseEntity.cs` y las entidades (`Producto`, `Estudiante`, `Venta`, `DetalleVenta`, `Movimiento`). No depende de Entity Framework ni de ASP.NET.
- **Infrastructure**: contiene el `ApplicationDbContext`, las migraciones, el `GenericRepository<T>` y los repositorios propios `EstudianteRepository` y `DetalleVentaRepository`.
- **Application**: contiene los DTOs (organizados por recurso), `ServiceResult<T>` (resultado genérico de los servicios) y los servicios de negocio `ProductoService`, `EstudianteService`, `VentaService` y `DetalleVentaService`, con sus validaciones.
- **API**: contiene los controladores, que solo reciben la petición, llaman al servicio y devuelven el código HTTP correspondiente.

Flujo de una petición: Controller → Service → Repository → DbContext → SQL Server.

Referencias entre proyectos: la API referencia a Application; Application referencia a Domain e Infrastructure; Infrastructure referencia a Domain.

## Arquitectura distribuida
El sistema está formado por tres partes que se ejecutan por separado y se comunican por red:

```mermaid
flowchart LR
    A["Navegador<br/>React + TypeScript<br/>localhost:5173"] -- "HTTP / JSON" --> B["API REST .NET 10<br/>localhost:5039"]
    B -- "Entity Framework Core" --> C[("SQL Server LocalDB<br/>CafeteriaEscolarDb")]
```

- **Frontend (`frontend/`)**: aplicación React independiente. No conoce la base de datos; solo consume la API con `fetch`.
- **Backend (`GestionCafeteriaEscolar/`)**: API en cuatro capas (API, Application, Domain, Infrastructure).
- **Base de datos**: SQL Server LocalDB, a la que solo accede la capa Infrastructure.
- La API habilita **CORS** para el origen del frontend (`http://localhost:5173`) en `Program.cs`.

## Entidades
- **Producto**: Id, Nombre, Categoria, Precio, Stock
- **Estudiante**: Id, Nombre, Matrícula, Grado
- **Venta**: Id, EstudianteId, Fecha, Total
- **DetalleVenta**: Id, VentaId, ProductoId, Cantidad, PrecioUnitario, Subtotal
- **Movimiento**: Id, EstudianteId, Tipo (Fiado, Abono, Deposito, Consumo), Monto, Fecha, VentaId (opcional), Nota

Todas heredan de `BaseEntity` (propiedad `Id`).

Relaciones: un Estudiante tiene muchas Ventas, una Venta tiene muchos DetalleVenta y un Producto aparece en muchos DetalleVenta y un Estudiante tiene muchos Movimientos (su cuenta de fiado y fondos).

### Diagrama de clases
```mermaid
classDiagram
    class BaseEntity {
        <<abstract>>
        +int Id
    }
    class Producto {
        +string Nombre
        +string Categoria
        +decimal Precio
        +int Stock
    }
    class Estudiante {
        +string Nombre
        +string Matricula
        +string Grado
    }
    class Venta {
        +int EstudianteId
        +DateTime Fecha
        +decimal Total
    }
    class DetalleVenta {
        +int VentaId
        +int ProductoId
        +int Cantidad
        +decimal PrecioUnitario
        +decimal Subtotal
    }
    class Movimiento {
        +int EstudianteId
        +string Tipo
        +decimal Monto
        +DateTime Fecha
        +int? VentaId
        +string Nota
    }
    BaseEntity <|-- Movimiento
    Estudiante "1" --> "0..*" Movimiento : tiene cuenta
    BaseEntity <|-- Producto
    BaseEntity <|-- Estudiante
    BaseEntity <|-- Venta
    BaseEntity <|-- DetalleVenta
    Estudiante "1" --> "0..*" Venta : realiza
    Venta "1" --> "0..*" DetalleVenta : contiene
    Producto "1" --> "0..*" DetalleVenta : aparece en
```

### Conceptos de programación orientada a objetos aplicados
- **Clase abstracta y herencia**: `BaseEntity` es abstracta y las cuatro entidades heredan de ella.
- **Clases normales**: `Producto`, `Estudiante`, `Venta` y `DetalleVenta` representan los datos de la cafetería.
- **Constructores**: `GenericRepository<T>` recibe el `ApplicationDbContext` en su constructor y los repositorios propios lo reenvían con `base(context)`. Los servicios y controllers reciben sus dependencias por constructor (inyección de dependencias).
- **Genéricos**: `GenericRepository<T>` y `ServiceResult<T>` funcionan para cualquier tipo.
- **Herencia y reutilización**: `EstudianteRepository` y `DetalleVentaRepository` extienden `GenericRepository<T>` con consultas propias.
- **Sobrescritura**: `ApplicationDbContext` sobrescribe `OnModelCreating` para configurar las tablas.
- **Encapsulación**: `ServiceResult<T>` expone sus propiedades con `private set` y se crea solo con métodos estáticos (`Ok`, `Created`, `NoContent`, `Invalid`, `NotFound`).

## Endpoints
Cada recurso tiene los mismos cinco endpoints:

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | /api/{recurso} | Lista todos los registros |
| GET | /api/{recurso}/{id} | Obtiene un registro por Id |
| POST | /api/{recurso} | Crea un registro |
| PUT | /api/{recurso}/{id} | Actualiza un registro |
| DELETE | /api/{recurso}/{id} | Elimina un registro |

Recursos: `Productos`, `Estudiantes`, `Ventas`, `DetallesVenta` y `Movimientos` (este último sin PUT: un movimiento no se edita, se registra o se elimina).

## Reglas de negocio
- La matrícula del estudiante debe ser única.
- Una venta solo se crea si el estudiante existe.
- Un detalle solo se crea si la venta y el producto existen.
- El precio unitario se toma del producto y el subtotal es precio por cantidad.
- El total de la venta se recalcula al crear, actualizar o eliminar sus detalles.
- Al eliminar una venta se eliminan sus detalles.
- No se puede eliminar un producto o un estudiante que ya tiene ventas.
- **Fiado y fondos**: la deuda de un estudiante es la suma de sus fiados menos sus abonos; sus fondos son los depósitos menos los consumos. Un abono no puede superar la deuda, un consumo no puede superar los fondos, y no se puede eliminar un movimiento si dejaría la cuenta en negativo.
- Una venta se puede fiar (se suma a la deuda) o pagar con fondos guardados desde la pantalla Ventas.
- No se puede eliminar un estudiante que tiene movimientos de fiado o fondos.
- Los datos de entrada se reciben con DTOs, que se validan con Data Annotations y de nuevo en los servicios. Respuestas: 200, 201, 204, 400 y 404.

## Base de datos
- `ApplicationDbContext` está en `GestionCafeteriaEscolar.Infrastructure/Context`.
- La cadena de conexión `DefaultConnection` está en `appsettings.json` de la API y usa SQL Server LocalDB con autenticación de Windows (no incluye contraseñas).
- Las migraciones están en `GestionCafeteriaEscolar.Infrastructure/Migrations`.
- Se incluyen datos iniciales de ejemplo (2 productos y 2 estudiantes).
- El script `scripts/cargar-productos.sql` agrega un catálogo de 65 productos en 7 categorías (comidas, snacks, dulces, bebidas, frutas, postres y desayunos) y estudiantes de ejemplo. Se ejecuta en SSMS y se puede repetir sin duplicar datos.

## Cómo ejecutarlo
Requisitos: .NET 10 SDK, SQL Server LocalDB y Node.js.

### 1. Base de datos y API
1. Instalar la herramienta de EF Core si no la tienes: `dotnet tool install --global dotnet-ef`
2. Desde la carpeta `GestionCafeteriaEscolar` (la que contiene el `.slnx`), crear la base de datos:
   `dotnet ef database update --project GestionCafeteriaEscolar.Infrastructure --startup-project GestionCafeteriaEscolar.API`
3. Encender la API: `dotnet run --project GestionCafeteriaEscolar.API`
4. La API queda en `http://localhost:5039` y Swagger en `http://localhost:5039/swagger`.

Si usas otra instancia de SQL Server, cambia el valor de `DefaultConnection` en `appsettings.json`.

### 2. Frontend
1. Abrir otra terminal en la carpeta `frontend`.
2. `npm install`
3. `npm run dev`
4. Abrir `http://localhost:5173`.

La dirección de la API se configura en `frontend/.env` con la variable `VITE_API_URL` (por defecto `http://localhost:5039`). Para generar la versión de producción: `npm run build`.

## Frontend
Aplicación React + TypeScript con cinco pantallas, en tonos lila:

| Pantalla | Qué permite |
|----------|-------------|
| Panel | Ventas y total vendido de hoy, gráfica de los últimos 7 días, productos más vendidos, últimas ventas y productos con stock bajo, deudas pendientes, fondos guardados y ventas por categoría |
| Productos | Catálogo con emojis y tabla, filtro por categoría (comidas, snacks, dulces, bebidas, frutas, postres, desayunos), búsqueda, filtro por stock, crear, editar y eliminar |
| Estudiantes | Listar, buscar, filtrar por grado, crear, editar y eliminar |
| Ventas | Crear una venta para un estudiante, ver su detalle, agregar, editar o quitar productos (el total se recalcula), eliminarla y fiarla o pagarla con los fondos del estudiante |
| Detalles | Ver y administrar todas las líneas de venta, filtradas por venta o por producto |
| Fiado y fondos | Cuenta de cada estudiante: deuda por fiado, abonos, fondos guardados para consumir e historial de movimientos |

Todas las pantallas consumen la API real, muestran estados de carga, error y lista vacía, validan los formularios, avisan el resultado de cada operación y piden confirmación antes de eliminar. Estructura de `frontend/src`:

```
src/
├── components/   # Modal, Confirmar, Paginacion, Estado, Toast, Icon y formularios compartidos
├── hooks/        # useLista y usePaginacion
├── pages/        # Panel, Productos, Estudiantes, Ventas y Detalles
├── services/     # Cliente HTTP (api.ts) y un servicio tipado por recurso
├── types.ts      # Tipos TypeScript que reflejan los DTOs de la API
└── utils.ts      # Formato de moneda y fechas
```

## Capturas
![Swagger](docs/swagger.png)
![Base de datos en SQL Server](docs/sqlserver.png)
![Panel](docs/panel.png)
![Productos](docs/productos.png)
![Estudiantes](docs/estudiantes.png)
![Ventas](docs/ventas.png)
![Detalles de venta](docs/detalles.png)

![Fiado y fondos](docs/cuentas.png)

## Flujo de trabajo con Git
- Cada tarea parte de un issue.
- Se trabaja en una rama `feature/N-nombre` creada desde la rama de la tarea (`tarea-5` para el frontend).
- Se abre un Pull Request hacia la rama de la tarea.
- Cada tarea se entrega en su propia rama: `tarea-3`, `tarea-4` y `tarea-5` (esta última incluye el frontend).