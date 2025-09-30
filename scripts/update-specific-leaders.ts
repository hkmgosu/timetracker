import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasourceUrl: 'postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa?sslmode=require'
});

async function updateSpecificLeaders() {
  try {
    console.log('Conectando a la base de datos QA...\n');
    
    // Lista de usuarios que sabemos que son líderes basándonos en MongoDB
    // y que deberían tener rol LEADER en lugar de ADMIN
    const leaderEmails = [
      'wilmer@gux.tech',        // Líder de Startups
      'etobar@gux.tech',        // Scrum Master
      'rtorres@gux.tech',       // Líder de Célula
      'constanza@gux.tech',     // Diseñadora UX/UI (líder)
      'despinoza@gux.tech'      // Líder de célula
    ];

    console.log('Usuarios a actualizar de ADMIN a LEADER:');
    leaderEmails.forEach(email => console.log(`- ${email}`));

    // Verificar cuáles de estos usuarios existen y tienen rol ADMIN
    const usersToUpdate = await prisma.usuario.findMany({
      where: {
        email: {
          in: leaderEmails
        },
        rol: 'ADMIN'
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        rol: true
      }
    });

    console.log(`\nUsuarios encontrados con rol ADMIN que serán actualizados:`);
    usersToUpdate.forEach(user => {
      console.log(`- ${user.email} | ${user.nombre} ${user.apellido}`);
    });

    if (usersToUpdate.length === 0) {
      console.log('No se encontraron usuarios para actualizar.');
      return;
    }

    // Actualizar rol de ADMIN a LEADER
    console.log(`\nActualizando ${usersToUpdate.length} usuarios...`);
    
    const updateResult = await prisma.usuario.updateMany({
      where: {
        email: {
          in: leaderEmails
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
        email: {
          in: leaderEmails
        }
      },
      select: {
        email: true,
        nombre: true,
        apellido: true,
        rol: true
      }
    });

    console.log('\n📋 Verificación de cambios:');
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

updateSpecificLeaders();