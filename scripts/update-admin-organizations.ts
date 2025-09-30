import dotenv from 'dotenv';
import { prisma } from '../lib/prisma';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function updateAdminOrganizations() {
  try {
    console.log('🔄 Updating admin users to standardize organization access...\n');
    
    // First, check current admin users and their organizations
    const adminUsers = await prisma.usuario.findMany({
      where: {
        rol: {
          in: ['ADMIN', 'SUPER_ADMIN']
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
      console.log(`   ${user.email} - ${user.organizacion?.nombre || 'No org'} (${user.organizacion_id})`);
    });

    // Find the GUX organization (assuming it's the main one)
    const guxOrg = await prisma.organizacion.findFirst({
      where: {
        OR: [
          { nombre: { contains: 'GUX', mode: 'insensitive' } },
          { slug: { contains: 'gux', mode: 'insensitive' } }
        ]
      }
    });

    if (!guxOrg) {
      console.error('❌ Could not find GUX organization');
      return;
    }

    console.log(`\n🎯 Target organization: ${guxOrg.nombre} (${guxOrg.id})`);

    // Update all admin users to use the GUX organization
    const updateResult = await prisma.usuario.updateMany({
      where: {
        rol: {
          in: ['ADMIN', 'SUPER_ADMIN']
        }
      },
      data: {
        organizacion_id: guxOrg.id
      }
    });

    console.log(`\n✅ Updated ${updateResult.count} admin users to GUX organization`);

    // Verify the update
    console.log('\n📋 Updated admin users:');
    const updatedUsers = await prisma.usuario.findMany({
      where: {
        rol: {
          in: ['ADMIN', 'SUPER_ADMIN']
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

    updatedUsers.forEach(user => {
      console.log(`   ✅ ${user.email} - ${user.organizacion?.nombre} (${user.organizacion_id})`);
    });

    // Check client counts for the organization
    console.log('\n📊 Client data for GUX organization:');
    const clientCounts = await prisma.cliente.groupBy({
      by: ['organizacion_id'],
      where: {
        organizacion_id: guxOrg.id
      },
      _count: {
        id: true
      }
    });

    if (clientCounts.length > 0) {
      console.log(`   GUX organization has ${clientCounts[0]._count.id} clients`);
    } else {
      console.log('   No clients found for GUX organization');
    }

  } catch (error) {
    console.error('❌ Error updating admin organizations:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateAdminOrganizations();