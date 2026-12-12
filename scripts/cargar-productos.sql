-- Carga de productos para la Cafetería Escolar.
-- Ejecutar en SSMS sobre la base CafeteriaEscolarDb, DESPUÉS de aplicar la migración "AgregarCuentasYCategorias".
-- Es seguro ejecutarlo más de una vez: no repite productos que ya existen.

USE CafeteriaEscolarDb;
GO

-- Categorías de los productos que ya estaban
UPDATE Productos SET Categoria = N'Comidas' WHERE Nombre = N'Sándwich de jamón';
UPDATE Productos SET Categoria = N'Bebidas' WHERE Nombre = N'Jugo de naranja';
GO

DECLARE @Nuevos TABLE (Nombre NVARCHAR(100), Categoria NVARCHAR(40), Precio DECIMAL(18,2), Stock INT);

INSERT INTO @Nuevos (Nombre, Categoria, Precio, Stock) VALUES
    (N'Sándwich de pollo', N'Comidas', 60.00, 27),
    (N'Hamburguesa', N'Comidas', 90.00, 34),
    (N'Hot dog', N'Comidas', 60.00, 41),
    (N'Pizza (porción)', N'Comidas', 50.00, 48),
    (N'Pica pollo', N'Comidas', 75.00, 55),
    (N'Empanada de carne', N'Comidas', 35.00, 21),
    (N'Pastelito de queso', N'Comidas', 25.00, 28),
    (N'Quipe', N'Comidas', 30.00, 35),
    (N'Tostones con queso', N'Comidas', 55.00, 42),
    (N'Burrito de pollo', N'Comidas', 80.00, 49),
    (N'Nuggets de pollo', N'Comidas', 70.00, 56),
    (N'Papas fritas', N'Comidas', 45.00, 22),
    (N'Wrap de pollo', N'Comidas', 85.00, 29),
    (N'Quesadilla', N'Comidas', 65.00, 36),
    (N'Doritos', N'Snacks', 35.00, 43),
    (N'Cheetos', N'Snacks', 30.00, 50),
    (N'Pringles', N'Snacks', 90.00, 57),
    (N'Takis', N'Snacks', 40.00, 23),
    (N'Palomitas de maíz', N'Snacks', 30.00, 30),
    (N'Galletas Oreo', N'Snacks', 25.00, 37),
    (N'Galletas de chocolate', N'Snacks', 20.00, 44),
    (N'Maní salado', N'Snacks', 20.00, 51),
    (N'Chicharrones', N'Snacks', 25.00, 58),
    (N'Pretzels', N'Snacks', 30.00, 24),
    (N'Chocolate Snickers', N'Dulces', 45.00, 31),
    (N'KitKat', N'Dulces', 40.00, 38),
    (N'Gomitas de frutas', N'Dulces', 25.00, 45),
    (N'Paleta de caramelo', N'Dulces', 15.00, 52),
    (N'Chicle', N'Dulces', 10.00, 59),
    (N'M&M''s', N'Dulces', 45.00, 25),
    (N'Skittles', N'Dulces', 35.00, 32),
    (N'Chupetín', N'Dulces', 12.00, 39),
    (N'Mentas', N'Dulces', 10.00, 46),
    (N'Chocolatina', N'Dulces', 30.00, 53),
    (N'Jugo de manzana', N'Bebidas', 30.00, 60),
    (N'Coca-Cola', N'Bebidas', 40.00, 26),
    (N'Sprite', N'Bebidas', 40.00, 33),
    (N'Agua', N'Bebidas', 20.00, 40),
    (N'Jugo de uva', N'Bebidas', 30.00, 47),
    (N'Té helado', N'Bebidas', 35.00, 54),
    (N'Leche chocolatada', N'Bebidas', 40.00, 20),
    (N'Gatorade', N'Bebidas', 55.00, 27),
    (N'Batido de fresa', N'Bebidas', 70.00, 34),
    (N'Malta', N'Bebidas', 40.00, 41),
    (N'Limonada', N'Bebidas', 30.00, 48),
    (N'Fanta', N'Bebidas', 40.00, 55),
    (N'Manzana', N'Frutas', 25.00, 21),
    (N'Banano', N'Frutas', 15.00, 28),
    (N'Uvas', N'Frutas', 35.00, 35),
    (N'Fresas con crema', N'Frutas', 60.00, 42),
    (N'Ensalada de frutas', N'Frutas', 55.00, 49),
    (N'Piña picada', N'Frutas', 35.00, 56),
    (N'Helado de vainilla', N'Postres', 40.00, 22),
    (N'Brownie', N'Postres', 45.00, 29),
    (N'Cupcake', N'Postres', 40.00, 36),
    (N'Donut', N'Postres', 35.00, 43),
    (N'Flan', N'Postres', 45.00, 50),
    (N'Gelatina', N'Postres', 25.00, 57),
    (N'Churros', N'Postres', 40.00, 23),
    (N'Pan con mantequilla', N'Desayunos', 25.00, 30),
    (N'Avena', N'Desayunos', 35.00, 37),
    (N'Yogurt', N'Desayunos', 40.00, 44),
    (N'Cereal con leche', N'Desayunos', 45.00, 51),
    (N'Pancakes', N'Desayunos', 60.00, 58),
    (N'Tostada con huevo', N'Desayunos', 50.00, 24);

INSERT INTO Productos (Nombre, Categoria, Precio, Stock)
SELECT n.Nombre, n.Categoria, n.Precio, n.Stock
FROM @Nuevos n
WHERE NOT EXISTS (SELECT 1 FROM Productos p WHERE p.Nombre = n.Nombre);

-- Estudiantes de ejemplo para probar fiado y fondos
DECLARE @Estudiantes TABLE (Nombre NVARCHAR(100), Matricula NVARCHAR(20), Grado NVARCHAR(30));
INSERT INTO @Estudiantes (Nombre, Matricula, Grado) VALUES
    (N'María Fernández', N'EST-003', N'4to A'),
    (N'Carlos Méndez', N'EST-004', N'4to B'),
    (N'Sofía Ramírez', N'EST-005', N'5to B'),
    (N'Diego Santana', N'EST-006', N'6to A'),
    (N'Valentina Cruz', N'EST-007', N'3ro A'),
    (N'Mateo Peña', N'EST-008', N'3ro B'),
    (N'Isabella Díaz', N'EST-009', N'2do A'),
    (N'Gabriel Núñez', N'EST-010', N'6to B');

INSERT INTO Estudiantes (Nombre, Matricula, Grado)
SELECT e.Nombre, e.Matricula, e.Grado
FROM @Estudiantes e
WHERE NOT EXISTS (SELECT 1 FROM Estudiantes x WHERE x.Matricula = e.Matricula);

SELECT Categoria, COUNT(*) AS Cantidad FROM Productos GROUP BY Categoria ORDER BY Categoria;
GO
