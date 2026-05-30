using AppRecovery.Clients.Implementations;
using AppRecovery.Clients.Proxies;
using AppRecovery.Repositories.Implementations;
using AppRecovery.Repositories.Interfaces;
using AppRecovery.Services.Implementations;
using AppRecovery.Services.Interfaces;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);

// --- CONFIGURACIÓN DE SERVICIOS ---

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// --- VINCULACIÓN DE CONFIGURACIÓN (appsettings.json) ---
builder.Services.Configure<AppRecovery.Services.Models.OAuthSettings>(builder.Configuration.GetSection("OAuthSettings"));
builder.Services.Configure<AppRecovery.Services.Models.DocumentTypeSettings>(builder.Configuration.GetSection("DocumentTypeSettings"));
builder.Services.Configure<AppRecovery.Services.Models.InstitutionSettings>(builder.Configuration.GetSection("InstitutionSettings"));
builder.Services.Configure<AppRecovery.Services.Models.GoogleReCaptcha>(builder.Configuration.GetSection("GoogleReCaptcha"));

builder.Services.AddHttpContextAccessor();

// Clientes HTTP
builder.Services.AddHttpClient<IApisAccountClient, ApisAccountClient>();
builder.Services.AddHttpClient<IActiveDirectoryClient, ActiveDirectoryClient>();
builder.Services.AddHttpClient<IExternalApiService, ExternalApiService>();

// Servicios de Negocio
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IRecoveryService, RecoveryService>();
builder.Services.AddScoped<IRecoveryRepository, RecoveryRepository>();

// CENTRALIZACIÓN DE LLAVES (SQL SERVER)
builder.Services.AddDataProtection()
    .SetApplicationName("AppRecovery")
    .AddKeyManagementOptions(options =>
    {
        var connString = builder.Configuration.GetConnectionString("conexionRecovery");
        if (!string.IsNullOrEmpty(connString))
        {
            if (!connString.Contains("Connect Timeout"))
            {
                connString += ";Connect Timeout=15;";
            }
            options.XmlRepository = new AppRecovery.Utils.SqlXmlRepository(connString, "AppRecovery");
        }
    });

// CACHÉ EN MEMORIA (Requerida para la Sesión)
builder.Services.AddDistributedMemoryCache();

// CONFIGURACIÓN DE SESIÓN (Para Cooldown de OTP)
builder.Services.AddSession(options =>
{
    options.IdleTimeout = TimeSpan.FromMinutes(20);
    options.Cookie.HttpOnly = true;
    options.Cookie.IsEssential = true;
    options.Cookie.Name = "AppRecoverySession";
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.Lax;
});

// CONFIGURACIÓN DE CORS (Para React)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp",
        policy =>
        {
            policy.AllowAnyOrigin() // En producción, especificar el dominio
                  .AllowAnyHeader()
                  .AllowAnyMethod();
        });
});

// CONFIGURACIÓN DE CABECERAS DE PROXY
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost;
    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

// --- PIPELINE DE LA APLICACIÓN ---

app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseStaticFiles(); // Para servir plantillas si es necesario
app.UseRouting();

app.UseCors("AllowReactApp");

app.UseSession();
app.UseAuthorization();

app.MapControllers();

// Health Check rápido
app.MapGet("/health", () => Results.Ok(new { status = "Healthy", timestamp = DateTime.UtcNow }));

app.Run();
