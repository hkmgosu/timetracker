import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasourceUrl: 'postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa?sslmode=require'
});

async function checkQAData() {
  try {
    console.log('Conectando a la base de datos QA...\n');
    
    // Verificar usuarios con email wilmer
    const wilmerUsers = await prisma.usuario.findMany({
      where: {
        OR: [
          { email: { contains: 'wilmer', mode: 'insensitive' } },
          { nombre: { contains: 'wilmer', mode: 'insensitive' } }
        ]
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        rol: true,
        equipo_id: true
      }
    });

    console.log('Usuarios con "wilmer":');
    wilmerUsers.forEach(user => {
      console.log(`- ${user.email} | ${user.nombre} ${user.apellido} | Rol: ${user.rol} | Equipo ID: ${user.equipo_id || 'Sin equipo'}`);
    });

    // Verificar todos los usuarios ADMIN
    const adminUsers = await prisma.usuario.findMany({
      where: { rol: 'ADMIN' },
      select: {
        email: true,
        nombre: true,
        apellido: true,
        rol: true
      }
    });

    console.log(`\nTotal usuarios con rol ADMIN: ${adminUsers.length}`);
    adminUsers.forEach(user => {
      console.log(`- ${user.email} | ${user.nombre} ${user.apellido}`);
    });

    // Verificar equipos
    const teams = await prisma.equipo.findMany({
      select: {
        id: true,
        nombre: true,
        lider_id: true,
        manager_id: true
      }
    });

    console.log(`\nTotal equipos: ${teams.length}`);
    teams.forEach(team => {
      console.log(`- ${team.nombre} | Líder ID: ${team.lider_id || 'Sin líder'} | Manager ID: ${team.manager_id || 'Sin manager'}`);
    });

    // Si Wilmer tiene equipo, verificar si es líder
    for (const user of wilmerUsers) {
      if (user.equipo_id) {
        const team = await prisma.equipo.findFirst({
          where: { id: user.equipo_id },
          select: {
            nombre: true,
            lider_id: true
          }
        });
        
        if (team && team.lider_id === user.id) {
          console.log(`\n⚠️ ${user.email} es líder del equipo "${team.nombre}" pero tiene rol ${user.rol}`);
        }
      }
    }

    // Verificar si necesitamos actualizar basándonos en lógica de negocio
    // Si no hay líderes asignados formalmente, pero hay usuarios ADMIN que deberían ser LEADER
    console.log('\n🔍 Análisis de roles sugerido:');
    console.log('Si los usuarios ADMIN listados arriba deberían tener rol LEADER en lugar de ADMIN,');
    console.log('necesitamos actualizar manualmente basándonos en la lógica de negocio.');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkQAData();