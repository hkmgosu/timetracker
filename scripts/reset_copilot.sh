#!/bin/bash
set -e

echo "🚀 Limpiando credenciales de GitHub y Copilot en Linux..."

# 1. Cerrar sesión en GitHub CLI
if command -v gh >/dev/null 2>&1; then
  echo "👉 Cerrando sesión de GitHub CLI..."
  gh auth logout --hostname github.com || true
else
  echo "⚠️ GitHub CLI (gh) no está instalado, se salta este paso."
fi

# 2. Revisar credenciales en GNOME Keyring (libsecret)
if command -v secret-tool >/dev/null 2>&1; then
  echo "🔎 Buscando credenciales en GNOME Keyring..."
  CREDS=$(secret-tool search service github.com || true)

  if [ -n "$CREDS" ]; then
    echo "⚠️ Se encontraron credenciales asociadas a github.com en tu keyring:"
    echo "$CREDS"
    read -p "¿Quieres borrarlas? (s/n): " CONFIRM
    if [[ "$CONFIRM" =~ ^[sS]$ ]]; then
      echo "👉 Borrando credenciales..."
      # Nota: secret-tool clear necesita los atributos exactos.
      # Si no se conocen, lo más seguro es eliminar todas las entradas de github.com
      for account in $(echo "$CREDS" | grep "account" | awk '{print $2}'); do
        secret-tool clear service github.com account "$account" || true
      done
      echo "✅ Credenciales borradas."
    else
      echo "ℹ️ Credenciales en keyring conservadas."
    fi
  else
    echo "ℹ️ No se encontraron credenciales en GNOME Keyring."
  fi
else
  echo "⚠️ secret-tool no está instalado (paquete libsecret-tools)."
fi

# 3. Borrar cache de Copilot en VS Code
COPILOT_CACHE="$HOME/.config/Code/User/globalStorage/github.copilot*"
if ls $COPILOT_CACHE >/dev/null 2>&1; then
  echo "👉 Eliminando cache de Copilot en VS Code..."
  rm -rf $COPILOT_CACHE
else
  echo "ℹ️ No se encontró cache de Copilot en VS Code."
fi

# 4. (Opcional) reiniciar VS Code si está abierto
if pgrep -x "code" >/dev/null; then
  echo "👉 Cerrando VS Code..."
  pkill -x code
  echo "✅ VS Code reiniciado. Vuelve a abrirlo manualmente."
fi

# 5. Mensaje final
echo ""
echo "✅ Limpieza completada. Ahora abre VS Code y vuelve a iniciar sesión:"
echo "   1. Paleta de comandos (Ctrl+Shift+P)"
echo "   2. Ejecuta: GitHub: Sign in"
echo "   3. Ingresa con tu cuenta hkmgosu"
