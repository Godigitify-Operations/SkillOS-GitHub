FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY SkillOS.JudgeBox/SkillOS.JudgeBox.csproj SkillOS.JudgeBox/
RUN dotnet restore SkillOS.JudgeBox/SkillOS.JudgeBox.csproj

COPY SkillOS.JudgeBox/ SkillOS.JudgeBox/
WORKDIR /src/SkillOS.JudgeBox
RUN dotnet publish SkillOS.JudgeBox.csproj -c Release -o /app/publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

USER $APP_UID
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "SkillOS.JudgeBox.dll"]
