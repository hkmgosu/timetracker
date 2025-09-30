import dotenv from 'dotenv';
import { prisma } from '../lib/prisma';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function verifyAdminData() {
  try {
    console.log('🔍 Verifying admin users data access...\n');
    
    // Check admin users and their organizations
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

    console.log('📊 Current admin users:');
    adminUsers.forEach(user => {
      console.log(`   📧 ${user.email}`);
      console.log(`      Org ID: ${user.organizacion_id}`);
      console.log(`      Org Name: ${user.organizacion?.nombre || 'No org'}`);
      console.log('');
    });

    // Check clients data for each organization
    for (const user of adminUsers) {
      if (user.organizacion_id) {
        const clientCount = await prisma.cliente.count({
          where: {
            organizacion_id: user.organizacion_id
          }
        });
        
        console.log(`📈 ${user.email} should see ${clientCount} clients (org: ${user.organizacion?.nombre})`);
      }
    }

    // Check if there are clients in different organizations
    console.log('\n🔍 Client distribution across organizations:');
    const clientsByOrg = await prisma.cliente.groupBy({
      by: ['organizacion_id'],
      _count: {
        id: true
      }
    });

    for (const group of clientsByOrg) {
      const org = await prisma.organizacion.findUnique({
        where: { id: group.organizacion_id },
        select: { nombre: true }
      });
      console.log(`   ${org?.nombre || 'Unknown'} (${group.organizacion_id}): ${group._count.id} clients`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyAdminData();