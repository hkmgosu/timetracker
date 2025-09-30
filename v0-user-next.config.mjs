/** @type {import('next').NextConfig} */
const userConfig = {
  // Configuración para Amplify
  output: 'standalone',
  // Desactivar telemetría
  env: {
    NEXT_TELEMETRY_DISABLED: '1',
  },
  // Evitar problemas con páginas de error
  generateBuildId: async () => {
    return 'qa-' + Date.now()
  },
}

export default userConfig