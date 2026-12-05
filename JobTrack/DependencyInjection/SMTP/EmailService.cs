using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace JobTrack.DependencyInjection.SMTP;

public class EmailService : IEmailService
{
    private readonly SmtpSettings _settings;
    private readonly IHostEnvironment _env;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IOptions<SmtpSettings> options, IHostEnvironment env, ILogger<EmailService> logger)
    {
        _settings = options.Value;
        _env = env;
        _logger = logger;
    }

    public async Task SendAsync(string toEmail, string toName, string subject, string htmlBody, string? textBody = null)
    {
        if (string.IsNullOrWhiteSpace(_settings.Password))
        {
            if (_env.IsDevelopment())
            {
                _logger.LogInformation(
                    "EMAIL NOT SENT (SMTP password is not configured)\nTo: {To}\nSubject: {Subject}\n{Body}",
                    toEmail, subject, textBody ?? htmlBody);
                return;
            }

            throw new InvalidOperationException("SMTP is not configured.");
        }

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(_settings.FromName, _settings.FromEmail));
        message.To.Add(new MailboxAddress(toName, toEmail));
        message.Subject = subject;
        message.Body = new BodyBuilder { HtmlBody = htmlBody, TextBody = textBody }.ToMessageBody();

        using var client = new SmtpClient();
        await client.ConnectAsync(_settings.Host, _settings.Port, SecureSocketOptions.StartTls);
        await client.AuthenticateAsync(_settings.Username, _settings.Password);
        await client.SendAsync(message);
        await client.DisconnectAsync(true);
    }
}