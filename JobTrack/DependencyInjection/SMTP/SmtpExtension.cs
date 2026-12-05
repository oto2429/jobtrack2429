namespace JobTrack.DependencyInjection.SMTP;

public static class SmtpExtension
{
    public static IServiceCollection AddSmtp(this IServiceCollection services, IConfiguration config)
    {
        services.Configure<SmtpSettings>(config.GetSection("Smtp"));
        services.AddScoped<IEmailService, EmailService>();
        return services;
    }
}