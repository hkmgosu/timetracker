import dotenv from 'dotenv';
import { prisma } from '../lib/prisma';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function moveClientsToAdminOrg() {
  try {
    console.log('🔄 Moving all clients to admin organization...\n');
    
    // Get the admin organization (GUX Technologies)
    const adminOrg = await prisma.organizacion.findFirst({
      where: {
        nombre: 'GUX Technologies'
      }
    });

    if (!adminOrg) {
      console.error('❌ Could not find GUX Technologies organization');
      return;
    }

    console.log(`🎯 Target organization: ${adminOrg.nombre} (${adminOrg.id})`);

    // Check current client distribution
    const clientsByOrg = await prisma.cliente.groupBy({
      by: ['organizacion_id'],
      _count: {
        id: true
      }
    });

    console.log('\n📊 Current client distribution:');
    for (const group of clientsByOrg) {
      const org = await prisma.organizacion.findUnique({
        where: { id: group.organizacion_id },
        select: { nombre: true }
      });
      console.log(`   ${org?.nombre || 'Unknown'} (${group.organizacion_id}): ${group._count.id} clients`);
    }

    // Move all clients to admin organization
    const updateResult = await prisma.cliente.updateMany({
      data: {
        organizacion_id: adminOrg.id
      }
    });

    console.log(`\n✅ Updated ${updateResult.count} clients to GUX Technologies organization`);

    // Verify the update
    const finalCount = await prisma.cliente.count({
      where: {
        organizacion_id: adminOrg.id
      }
    });

    console.log(`\n📈 Final result: ${finalCount} clients in GUX Technologies organization`);
    console.log('🎯 All admin users will now see the same complete client dataset');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

moveClientsToAdminOrg();