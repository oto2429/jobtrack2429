using System.Net;

namespace JobTrack.Helper;

public static class EmailTemplates
{
    public static (string Html, string Text) VerificationCode(string firstName, string code, int minutes)
    {
        var name = WebUtility.HtmlEncode(firstName);
        var year = DateTime.UtcNow.Year;

        var html = $"""
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>JobTrack verification code</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f4f8;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f3f4f8;">Your JobTrack verification code is {code}. It is valid for {minutes} minutes.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f3f4f8;padding:32px 12px;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;overflow:hidden;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
        <tr>
          <td align="center" style="background-color:#4f46e5;padding:28px 24px;">
            <span style="font-size:26px;font-weight:700;color:#ffffff;letter-spacing:0.5px;">Job<span style="color:#c7d2fe;">Track</span></span>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 32px 12px 32px;color:#1f2937;">
            <p style="margin:0 0 8px 0;font-size:20px;font-weight:600;">Hi {name},</p>
            <p style="margin:0;font-size:15px;line-height:24px;color:#4b5563;">Welcome to JobTrack! Use the code below to confirm your email address and finish creating your account.</p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px 32px;">
            <div style="display:inline-block;background-color:#eef2ff;border:2px solid #c7d2fe;border-radius:12px;padding:16px 20px 16px 30px;font-family:Consolas,Menlo,monospace;font-size:36px;font-weight:700;letter-spacing:10px;color:#3730a3;">{code}</div>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:0 32px 28px 32px;font-size:14px;line-height:22px;color:#6b7280;">
            This code is valid for <strong>{minutes} minutes</strong>.<br>Never share it with anyone.
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px 32px;background-color:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;line-height:20px;color:#9ca3af;">
            If you did not create a JobTrack account, you can safely ignore this email.<br>&copy; {year} JobTrack
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
""";

        var text =
            $"Hi {firstName},\n\n" +
            $"Your JobTrack verification code is: {code}\n\n" +
            $"The code is valid for {minutes} minutes. Never share it with anyone.\n\n" +
            "If you did not create a JobTrack account, you can ignore this email.";

        return (html, text);
    }
}