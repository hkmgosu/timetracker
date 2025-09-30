import { PrismaClient } from '@prisma/client';

// Usar la URL de producción/QA
const prisma = new PrismaClient({
  datasourceUrl: 'postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa?sslmode=require'
});

async function updateLeadersRole() {
  try {
    console.log('Conectando a la base de datos QA...');
    
    // Primero, buscar todos los usuarios que son líderes de equipo
    const teamsWithLeaders = await prisma.equipo.findMany({
      where: {
        lider_id: {
          not: null
        }
      },
      select: {
        lider_id: true,
        nombre: true
      }
    });

    console.log(`\nEncontrados ${teamsWithLeaders.length} equipos con líderes`);

    // Obtener IDs únicos de líderes
    const leaderIds = [...new Set(teamsWithLeaders.map(t => t.lider_id).filter(id => id !== null))];
    
    // Buscar usuarios ADMIN que son líderes
    const adminLeaders = await prisma.usuario.findMany({
      where: {
        id: {
          in: leaderIds as string[]
        },
        rol: 'ADMIN'
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        rol: true
      }
    });

    console.log(`\nUsuarios con rol ADMIN que son líderes de equipo:`);
    adminLeaders.forEach(user => {
      console.log(`- ${user.email} (${user.nombre || 'Sin nombre'})`);
    });

    if (adminLeaders.length === 0) {
      console.log('No se encontraron usuarios ADMIN que sean líderes de equipo.');
      return;
    }

    // Actualizar rol de ADMIN a LEADER
    console.log(`\nActualizando ${adminLeaders.length} usuarios de ADMIN a LEADER...`);
    
    const updateResult = await prisma.usuario.updateMany({
      where: {
        id: {
          in: adminLeaders.map(u => u.id)
        },
        rol: 'ADMIN'
      },
      data: {
        rol: 'LEADER'
      }
    });

    console.log(`✅ ${updateResult.count} usuarios actualizados exitosamente`);

    // Verificar los cambios
    const updatedUsers = await prisma.usuario.findMany({
      where: {
        id: {
          in: adminLeaders.map(u => u.id)
        }
      },
      select: {
        email: true,
        nombre: true,
        rol: true
      }
    });

    console.log('\nVerificación de cambios:');
    updatedUsers.forEach(user => {
      console.log(`- ${user.email}: rol = ${user.rol}`);
    });

    // Mostrar estadísticas finales
    const adminCount = await prisma.usuario.count({ where: { rol: 'ADMIN' } });
    const leaderCount = await prisma.usuario.count({ where: { rol: 'LEADER' } });
    
    console.log('\n📊 Estadísticas finales:');
    console.log(`- Usuarios con rol ADMIN: ${adminCount}`);
    console.log(`- Usuarios con rol LEADER: ${leaderCount}`);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateLeadersRole();