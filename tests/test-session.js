// Test script para verificar que getServerSession funciona
console.log('🧪 Testing session detection...');
console.log('');
console.log('1. Ve a http://localhost:3000/login');
console.log('2. Inicia sesión con admin@gux.tech / Test123!');
console.log('3. Ve a http://localhost:3000/clients');
console.log('4. Verifica que aparezcan los datos reales (no mock)');
console.log('5. Revisa los logs para confirmar que NO hay 401 errors');
console.log('');
console.log('✅ Si ves empresas reales de la BD QA (no "4 empresas + 6 personas"), el fix funcionó');
console.log('❌ Si sigues viendo mock data, el problema de sesión persiste');