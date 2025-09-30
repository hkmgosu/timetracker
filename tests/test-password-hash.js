const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function testPassword() {
  try {
    console.log('Testing password validation for admin@gux.tech...');

    const user = await prisma.usuario.findFirst({
      where: { email: 'admin@gux.tech' },
      select: {
        email: true,
        password_hash: true,
        nombre: true,
        apellido: true,
        rol: true,
        activo: true
      }
    });

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log('✅ User found:', user.email);
    console.log('Role:', user.rol);
    console.log('Active:', user.activo);

    if (!user.password_hash) {
      console.log('❌ No password hash found');
      return;
    }

    // Test the expected password
    const testPassword = 'Test123!';
    console.log(`\nTesting password: "${testPassword}"`);

    const passwordMatch = await bcrypt.compare(testPassword, user.password_hash);
    console.log('Password matches:', passwordMatch ? '✅ YES' : '❌ NO');

    if (!passwordMatch) {
      // Test other common passwords
      console.log('\nTesting other common passwords...');
      const commonPasswords = [
        'test123', 'admin123', 'password123', 'Test123',
        '123456', 'admin', 'password', 'test123!',
        'Admin123', 'Admin123!', 'gux123', 'GUX123'
      ];

      for (const pwd of commonPasswords) {
        const match = await bcrypt.compare(pwd, user.password_hash);
        if (match) {
          console.log(`✅ CORRECT PASSWORD FOUND: "${pwd}"`);
          break;
        }
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testPassword();