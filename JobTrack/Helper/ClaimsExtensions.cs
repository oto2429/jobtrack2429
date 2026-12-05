using System.Security.Claims;
using JobTrack.Exceptions;

namespace JobTrack.Helper;

public static class ClaimsExtensions
{
    public static int GetUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirst("sub")?.Value;
        if (!int.TryParse(value, out var id))
            throw new UnauthorizedException("INVALID_TOKEN", "Invalid access token.");
        return id;
    }

    // For endpoints that work for both anonymous and logged-in users
    public static int? TryGetUserId(this ClaimsPrincipal principal)
    {
        return int.TryParse(principal.FindFirst("sub")?.Value, out var id) ? id : null;
    }
}