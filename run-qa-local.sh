#!/bin/bash
# Script para ejecutar ambiente QA localmente

echo "🚀 Iniciando ambiente QA local..."

# Cargar variables de .env.qa
export $(cat .env.qa | grep -v '^#' | xargs)

# Sobrescribir NEXTAUTH_URL para local
export NEXTAUTH_URL=http://localhost:3000

echo "📦 Instalando dependencias..."
npm install

echo "🔧 Generando Prisma Client..."
npx prisma generate

echo "✅ Iniciando servidor QA en http://localhost:3000"
npm run dev