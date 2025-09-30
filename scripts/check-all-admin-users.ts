import dotenv from 'dotenv';
import { prisma } from '../lib/prisma';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function checkAllAdminUsers() {
  try {
    console.log('🔍 Checking ALL admin users organizations...\n');
    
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
      },
      orderBy: {
        email: 'asc'
      }
    });

    console.log(`📊 Found ${adminUsers.length} admin users:\n`);

    const organizationGroups = new Map<string, typeof adminUsers>();
    
    adminUsers.forEach(user => {
      console.log(`📧 ${user.email}`);
      console.log(`   Nombre: ${user.nombre} ${user.apellido}`);
      console.log(`   Rol: ${user.rol}`);
      console.log(`   Organización ID: ${user.organizacion_id}`);
      console.log(`   Organización: ${user.organizacion?.nombre || 'No encontrada'}`);
      console.log('');

      // Group by organization
      const orgId = user.organizacion_id;
      if (!organizationGroups.has(orgId)) {
        organizationGroups.set(orgId, []);
      }
      organizationGroups.get(orgId)!.push(user);
    });

    // Show organization distribution
    console.log('📊 Admin users distribution by organization:');
    for (const [orgId, users] of organizationGroups) {
      const orgName = users[0]?.organizacion?.nombre || 'Unknown';
      console.log(`   ${orgName} (${orgId}): ${users.length} admin users`);
    }

    // Check if all admins are in the same organization
    if (organizationGroups.size === 1) {
      console.log('\n✅ All admin users are in the same organization!');
    } else {
      console.log('\n⚠️ Admin users are spread across multiple organizations');
      console.log('   This may cause data access inconsistencies');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAllAdminUsers();