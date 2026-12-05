namespace JobTrack.DependencyInjection.SMTP;

public interface IEmailService
{
    Task SendAsync(string toEmail, string toName, string subject, string htmlBody, string? textBody = null);
}