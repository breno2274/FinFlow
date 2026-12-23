# Imagem da API. A de execucao nao tem shell nem gerenciador de pacotes e roda sem root.
FROM mcr.microsoft.com/dotnet/sdk:10.0-noble AS build
WORKDIR /server
COPY . .
RUN dotnet restore src/Finflow.Api/Finflow.Api.csproj --locked-mode
RUN dotnet publish src/Finflow.Api/Finflow.Api.csproj --configuration Release --runtime linux-x64 --no-self-contained --no-restore --output /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble-chiseled
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_HTTP_PORTS=10000 \
    DOTNET_EnableDiagnostics=0
EXPOSE 10000
USER $APP_UID
ENTRYPOINT ["dotnet", "Finflow.Api.dll"]
