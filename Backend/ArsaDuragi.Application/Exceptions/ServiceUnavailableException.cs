namespace ArsaDuragi.Application.Exceptions;

/// <summary>Maps to HTTP 503: a service the request depends on (e.g. the mail server) is not available.</summary>
public class ServiceUnavailableException : Exception
{
    public ServiceUnavailableException(string message) : base(message) { }
}
