# ArsaDuragi API. Build from the Backend folder:  docker build -t arsaduragi-api ./Backend
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet restore ArsaDuragi.API/ArsaDuragi.API.csproj \
 && dotnet publish ArsaDuragi.API/ArsaDuragi.API.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
# Uploaded listing photos live here: mount a volume so they survive container updates.
RUN mkdir -p /app/wwwroot/uploads/properties && chown -R app:app /app/wwwroot
USER app
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "ArsaDuragi.API.dll"]
