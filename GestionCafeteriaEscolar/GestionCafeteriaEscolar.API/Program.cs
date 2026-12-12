using GestionCafeteriaEscolar.Infrastructure.Context;
using Microsoft.EntityFrameworkCore;
using GestionCafeteriaEscolar.Domain.Entities;
using GestionCafeteriaEscolar.Infrastructure.Core;
using GestionCafeteriaEscolar.Infrastructure.Repositories;
using GestionCafeteriaEscolar.Application.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddScoped<GenericRepository<Producto>>();
builder.Services.AddScoped<GenericRepository<Venta>>();
builder.Services.AddScoped<EstudianteRepository>();
builder.Services.AddScoped<DetalleVentaRepository>();
builder.Services.AddScoped<MovimientoRepository>();
builder.Services.AddScoped<ProductoService>();
builder.Services.AddScoped<EstudianteService>();
builder.Services.AddScoped<VentaService>();
builder.Services.AddScoped<DetalleVentaService>();
builder.Services.AddScoped<MovimientoService>();
builder.Services.AddControllers();

// CORS: permite que el frontend (React con Vite, puerto 5173) llame a esta API desde el navegador.
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod());
});

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "GestionCafeteriaEscolar API v1");
    });
}

// En desarrollo el frontend usa http://localhost:5039, por eso solo se redirige a HTTPS fuera de desarrollo.
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseCors("Frontend");

app.UseAuthorization();

app.MapControllers();

app.Run();
