#!/bin/bash

# 🔐 Google OAuth Setup Script for TimeTracker
# Cuenta: teamguxia@gmail.com
# Branch: feature/google-oauth-login

set -e

echo "🔐 Configurando Google OAuth para TimeTracker..."

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuración
PROJECT_ID="timetracker-gux-$(date +%s)"
OAUTH_CLIENT_NAME="TimeTracker OAuth Client"
AUTHORIZED_ORIGINS="http://localhost:3000,https://qa.dr8045d5qt8ur.amplifyapp.com"
AUTHORIZED_REDIRECTS="http://localhost:3000/api/auth/callback/google,https://qa.dr8045d5qt8ur.amplifyapp.com/api/auth/callback/google"

echo -e "${BLUE}📋 Configuración:${NC}"
echo "  Project ID: $PROJECT_ID"
echo "  Client Name: $OAUTH_CLIENT_NAME"
echo "  Account: teamguxia@gmail.com"

# Función para verificar si gcloud está instalado
check_gcloud() {
    if ! command -v gcloud &> /dev/null; then
        echo -e "${RED}❌ Google Cloud CLI no está instalado${NC}"
        echo -e "${YELLOW}Instalar con:${NC}"
        echo "  curl https://sdk.cloud.google.com | bash"
        echo "  exec -l \$SHELL"
        echo "  gcloud init"
        exit 1
    fi
    echo -e "${GREEN}✅ Google Cloud CLI encontrado${NC}"
}

# Función para verificar autenticación
check_auth() {
    echo -e "${BLUE}🔍 Verificando autenticación...${NC}"
    if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q "teamguxia@gmail.com"; then
        echo -e "${YELLOW}⚠️  Necesitas autenticarte con teamguxia@gmail.com${NC}"
        echo "Ejecuta: gcloud auth login teamguxia@gmail.com"
        echo "Luego ejecuta este script nuevamente"
        exit 1
    fi
    echo -e "${GREEN}✅ Autenticado como teamguxia@gmail.com${NC}"
}

# Función para crear proyecto
create_project() {
    echo -e "${BLUE}🏗️  Creando proyecto Google Cloud...${NC}"
    
    if gcloud projects describe $PROJECT_ID &>/dev/null; then
        echo -e "${YELLOW}⚠️  Proyecto $PROJECT_ID ya existe${NC}"
    else
        gcloud projects create $PROJECT_ID --name="TimeTracker GUX"
        echo -e "${GREEN}✅ Proyecto $PROJECT_ID creado${NC}"
    fi
    
    # Configurar proyecto actual
    gcloud config set project $PROJECT_ID
    echo -e "${GREEN}✅ Proyecto configurado como actual${NC}"
}

# Función para habilitar APIs necesarias
enable_apis() {
    echo -e "${BLUE}🔌 Habilitando APIs necesarias...${NC}"
    
    gcloud services enable iamcredentials.googleapis.com
    gcloud services enable cloudresourcemanager.googleapis.com
    
    echo -e "${GREEN}✅ APIs habilitadas${NC}"
}

# Función para configurar OAuth consent screen
setup_consent_screen() {
    echo -e "${BLUE}📝 Configurando OAuth consent screen...${NC}"
    
    # Crear archivo temporal para consent screen
    cat > /tmp/oauth-consent.json << EOF
{
  "applicationTitle": "TimeTracker GUX",
  "supportEmail": "teamguxia@gmail.com",
  "developerContactInfo": {
    "email": "teamguxia@gmail.com"
  },
  "authorizedDomains": [
    "localhost",
    "dr8045d5qt8ur.amplifyapp.com",
    "gux.tech"
  ],
  "scopes": [
    "openid",
    "email",
    "profile"
  ]
}
EOF

    # Nota: La configuración del consent screen requiere interfaz web
    echo -e "${YELLOW}⚠️  OAuth Consent Screen debe configurarse manualmente:${NC}"
    echo "  1. Ir a: https://console.cloud.google.com/apis/credentials/consent"
    echo "  2. Seleccionar proyecto: $PROJECT_ID"
    echo "  3. Configurar como 'Internal' o 'External'"
    echo "  4. App name: TimeTracker GUX"
    echo "  5. User support email: teamguxia@gmail.com"
    echo "  6. Developer contact: teamguxia@gmail.com"
    echo ""
    echo -e "${BLUE}Presiona Enter cuando hayas configurado el consent screen...${NC}"
    read -r
}

# Función para crear OAuth client
create_oauth_client() {
    echo -e "${BLUE}🔑 Creando OAuth 2.0 Client...${NC}"
    
    # Crear OAuth client
    OAUTH_OUTPUT=$(gcloud alpha iap oauth-clients create \
        --display_name="$OAUTH_CLIENT_NAME" \
        --format="value(name,secret)" 2>/dev/null || echo "fallback")
    
    if [ "$OAUTH_OUTPUT" = "fallback" ]; then
        echo -e "${YELLOW}⚠️  Creando OAuth client con método alternativo...${NC}"
        
        # Método alternativo: usar gcloud compute
        echo -e "${BLUE}📋 Configuración manual requerida:${NC}"
        echo "  1. Ir a: https://console.cloud.google.com/apis/credentials"
        echo "  2. Click 'Create Credentials' → 'OAuth 2.0 Client IDs'"
        echo "  3. Application type: 'Web application'"
        echo "  4. Name: $OAUTH_CLIENT_NAME"
        echo "  5. Authorized JavaScript origins:"
        echo "     - http://localhost:3000"
        echo "     - https://qa.dr8045d5qt8ur.amplifyapp.com"
        echo "  6. Authorized redirect URIs:"
        echo "     - http://localhost:3000/api/auth/callback/google"
        echo "     - https://qa.dr8045d5qt8ur.amplifyapp.com/api/auth/callback/google"
        echo ""
        echo -e "${BLUE}Cuando tengas el Client ID y Secret, presiona Enter...${NC}"
        read -r
        
        echo "Ingresa el Client ID:"
        read -r CLIENT_ID
        echo "Ingresa el Client Secret:"
        read -r CLIENT_SECRET
    else
        # Parsear output si el comando funcionó
        CLIENT_ID=$(echo "$OAUTH_OUTPUT" | cut -d' ' -f1)
        CLIENT_SECRET=$(echo "$OAUTH_OUTPUT" | cut -d' ' -f2)
    fi
    
    echo -e "${GREEN}✅ OAuth client configurado${NC}"
    echo "  Client ID: $CLIENT_ID"
    echo "  Client Secret: [HIDDEN]"
}

# Función para generar archivos de configuración
generate_config_files() {
    echo -e "${BLUE}📄 Generando archivos de configuración...${NC}"
    
    # Generar .env.google-oauth
    cat > .env.google-oauth << EOF
# Google OAuth Configuration
# Generated on $(date)
# Account: teamguxia@gmail.com
# Project: $PROJECT_ID

GOOGLE_CLIENT_ID=$CLIENT_ID
GOOGLE_CLIENT_SECRET=$CLIENT_SECRET
EOF

    # Actualizar .env.local si existe
    if [ -f .env.local ]; then
        echo "" >> .env.local
        echo "# Google OAuth" >> .env.local
        echo "GOOGLE_CLIENT_ID=$CLIENT_ID" >> .env.local
        echo "GOOGLE_CLIENT_SECRET=$CLIENT_SECRET" >> .env.local
        echo -e "${GREEN}✅ Variables agregadas a .env.local${NC}"
    fi
    
    # Crear archivo de información del proyecto
    cat > google-oauth-info.txt << EOF
Google OAuth Setup Complete
===========================

Project ID: $PROJECT_ID
Account: teamguxia@gmail.com
Client Name: $OAUTH_CLIENT_NAME

Client ID: $CLIENT_ID
Client Secret: $CLIENT_SECRET

Configuration Files Created:
- .env.google-oauth
- google-oauth-info.txt

Next Steps:
1. Add variables to Amplify QA environment
2. Update auth-simple.ts to include Google provider
3. Create Google sign-in button component
4. Test OAuth flow

Console URLs:
- Project: https://console.cloud.google.com/home/dashboard?project=$PROJECT_ID
- Credentials: https://console.cloud.google.com/apis/credentials?project=$PROJECT_ID
- OAuth Consent: https://console.cloud.google.com/apis/credentials/consent?project=$PROJECT_ID
EOF

    echo -e "${GREEN}✅ Archivos de configuración creados:${NC}"
    echo "  - .env.google-oauth"
    echo "  - google-oauth-info.txt"
}

# Función para mostrar siguiente pasos
show_next_steps() {
    echo -e "${GREEN}🎉 ¡Google OAuth configurado exitosamente!${NC}"
    echo ""
    echo -e "${BLUE}📋 Próximos pasos:${NC}"
    echo "  1. Agregar variables a Amplify QA:"
    echo "     GOOGLE_CLIENT_ID=$CLIENT_ID"
    echo "     GOOGLE_CLIENT_SECRET=[secret]"
    echo ""
    echo "  2. Actualizar código NextAuth:"
    echo "     - Agregar GoogleProvider a auth-simple.ts"
    echo "     - Crear componente GoogleSignInButton"
    echo "     - Actualizar página de login"
    echo ""
    echo "  3. Testing:"
    echo "     - npm run dev"
    echo "     - Probar login con Google"
    echo ""
    echo -e "${YELLOW}📁 Archivos generados:${NC}"
    echo "  - .env.google-oauth"
    echo "  - google-oauth-info.txt"
}

# Función principal
main() {
    echo -e "${GREEN}🚀 Iniciando configuración de Google OAuth...${NC}"
    
    check_gcloud
    check_auth
    create_project
    enable_apis
    setup_consent_screen
    create_oauth_client
    generate_config_files
    show_next_steps
    
    echo -e "${GREEN}✅ ¡Configuración completada!${NC}"
}

# Función de ayuda
show_help() {
    echo "Google OAuth Setup Script para TimeTracker"
    echo ""
    echo "Uso: $0 [opciones]"
    echo ""
    echo "Opciones:"
    echo "  -h, --help     Mostrar esta ayuda"
    echo "  --check-deps   Solo verificar dependencias"
    echo ""
    echo "Prerequisitos:"
    echo "  - Google Cloud CLI instalado"
    echo "  - Autenticado con teamguxia@gmail.com"
    echo ""
    echo "El script creará:"
    echo "  - Proyecto en Google Cloud"
    echo "  - OAuth 2.0 Client"
    echo "  - Archivos de configuración"
}

# Manejo de argumentos
case "${1:-}" in
    -h|--help)
        show_help
        exit 0
        ;;
    --check-deps)
        check_gcloud
        check_auth
        echo -e "${GREEN}✅ Todas las dependencias están listas${NC}"
        exit 0
        ;;
    "")
        main
        ;;
    *)
        echo -e "${RED}❌ Opción desconocida: $1${NC}"
        show_help
        exit 1
        ;;
esac