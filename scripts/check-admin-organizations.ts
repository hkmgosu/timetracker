import dotenv from 'dotenv';
import { prisma } from '../lib/prisma';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function checkAdminOrganizations() {
  try {
    console.log('🔍 Checking admin users organizations...\n');
    
    const adminUsers = await prisma.usuario.findMany({
      where: {
        email: {
          in: ['admin@gux.tech', 'equiroz@gux.tech']
        }
      },
      select: {
        email: true,
        nombre: true,
        apellido: true,
        rol: true,
        organizacion_id: true,
        organizacion: {
          select: {
            nombre: true,
            slug: true
          }
        }
      }
    });

    adminUsers.forEach(user => {
      console.log(`📧 ${user.email}`);
      console.log(`   Nombre: ${user.nombre} ${user.apellido}`);
      console.log(`   Rol: ${user.rol}`);
      console.log(`   Organización ID: ${user.organizacion_id}`);
      console.log(`   Organización: ${user.organizacion?.nombre || 'No encontrada'}`);
      console.log('');
    });

    // Check client counts per organization
    console.log('\n📊 Client counts per organization:');
    const clientCounts = await prisma.cliente.groupBy({
      by: ['organizacion_id'],
      _count: {
        id: true
      }
    });

    for (const count of clientCounts) {
      const org = await prisma.organizacion.findUnique({
        where: { id: count.organizacion_id },
        select: { nombre: true }
      });
      console.log(`   ${org?.nombre || 'Unknown'}: ${count._count.id} clients`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAdminOrganizations();