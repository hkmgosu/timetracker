import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasourceUrl: 'postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa?sslmode=require'
});

async function verifyWilmerRole() {
  try {
    console.log('🔍 Verificando usuarios con "wilmer" en la base de datos QA...\n');
    
    // Buscar todos los usuarios que contengan "wilmer" en email, nombre o username
    const wilmerUsers = await prisma.usuario.findMany({
      where: {
        OR: [
          { email: { contains: 'wilmer', mode: 'insensitive' } },
          { nombre: { contains: 'wilmer', mode: 'insensitive' } },
          { username: { contains: 'wilmer', mode: 'insensitive' } }
        ]
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        username: true,
        rol: true,
        posicion: true,
        equipo_id: true,
        activo: true
      }
    });

    if (wilmerUsers.length === 0) {
      console.log('❌ No se encontraron usuarios con "wilmer"');
      return;
    }

    console.log(`📋 Encontrados ${wilmerUsers.length} usuario(s) con "wilmer":\n`);
    console.log('═'.repeat(80));
    
    wilmerUsers.forEach((user, index) => {
      console.log(`Usuario #${index + 1}:`);
      console.log(`  📧 Email: ${user.email}`);
      console.log(`  👤 Nombre: ${user.nombre} ${user.apellido}`);
      console.log(`  🔤 Username: ${user.username}`);
      console.log(`  🎭 Rol: ${user.rol} ${user.rol === 'LEADER' ? '✅' : '❌ (No es LEADER)'}`);
      console.log(`  💼 Posición: ${user.posicion || 'No especificada'}`);
      console.log(`  🏢 Equipo ID: ${user.equipo_id || 'Sin equipo'}`);
      console.log(`  ✔️  Activo: ${user.activo ? 'Sí' : 'No'}`);
      console.log('─'.repeat(80));
    });

    // Resumen
    const leadersCount = wilmerUsers.filter(u => u.rol === 'LEADER').length;
    const nonLeadersCount = wilmerUsers.filter(u => u.rol !== 'LEADER').length;

    console.log('\n📊 RESUMEN:');
    console.log('═'.repeat(80));
    console.log(`✅ Usuarios con rol LEADER: ${leadersCount}`);
    console.log(`❌ Usuarios sin rol LEADER: ${nonLeadersCount}`);
    
    if (nonLeadersCount > 0) {
      console.log('\n⚠️  ATENCIÓN: Hay usuarios con "wilmer" que NO tienen rol LEADER');
      console.log('Usuarios que necesitan actualización:');
      wilmerUsers
        .filter(u => u.rol !== 'LEADER')
        .forEach(u => {
          console.log(`  - ${u.email} (Rol actual: ${u.rol})`);
        });
    } else {
      console.log('\n✅ TODOS los usuarios con "wilmer" tienen rol LEADER correctamente');
    }

  } catch (error) {
    console.error('❌ Error al verificar:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyWilmerRole();