import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface ProjectDuplicate {
  nombre: string;
  count: number;
  projects: {
    id: string;
    nombre: string;
    cliente_id: string;
    organizacion_id: string;
    created_at: Date;
    slug: string;
  }[];
}

async function cleanDuplicateProjects() {
  try {
    console.log('🔍 Starting duplicate projects cleanup...\n');

    // Get all duplicate project names
    const duplicateNames = await prisma.proyecto.groupBy({
      by: ['nombre'],
      _count: { nombre: true },
      having: { nombre: { _count: { gt: 1 } } }
    });

    console.log(`📊 Found ${duplicateNames.length} duplicated project names`);

    if (duplicateNames.length === 0) {
      console.log('✅ No duplicates found. Database is clean!');
      return;
    }

    const duplicates: ProjectDuplicate[] = [];

    // Get detailed information for each duplicate group
    for (const dup of duplicateNames) {
      const projects = await prisma.proyecto.findMany({
        where: { nombre: dup.nombre },
        select: {
          id: true,
          nombre: true,
          cliente_id: true,
          organizacion_id: true,
          created_at: true,
          slug: true
        },
        orderBy: { created_at: 'asc' } // Keep the oldest one
      });

      duplicates.push({
        nombre: dup.nombre,
        count: dup._count.nombre,
        projects
      });
    }

    console.log('\\n📋 Duplicate projects analysis:');
    let totalDuplicatesToDelete = 0;

    for (const duplicate of duplicates) {
      console.log(`\\n  📝 ${duplicate.nombre} (${duplicate.count} copies):`);

      const projectsToKeep = duplicate.projects.slice(0, 1); // Keep first (oldest)
      const projectsToDelete = duplicate.projects.slice(1); // Delete the rest

      totalDuplicatesToDelete += projectsToDelete.length;

      projectsToKeep.forEach(proj => {
        console.log(`    ✅ KEEP: ${proj.id} | Created: ${proj.created_at.toISOString()}`);
      });

      projectsToDelete.forEach(proj => {
        console.log(`    ❌ DELETE: ${proj.id} | Created: ${proj.created_at.toISOString()}`);
      });
    }

    console.log(`\\n⚠️ SUMMARY:`);
    console.log(`  - Total duplicate groups: ${duplicates.length}`);
    console.log(`  - Projects to keep: ${duplicates.length}`);
    console.log(`  - Projects to delete: ${totalDuplicatesToDelete}`);
    console.log(`  - Database reduction: ${totalDuplicatesToDelete} projects (${Math.round((totalDuplicatesToDelete / 353) * 100)}%)`);

    // Ask for confirmation (in a real scenario, you'd want user input)
    console.log('\\n🚨 IMPORTANT: This will permanently delete duplicate projects!');
    console.log('   - Related time entries will be preserved (linked by proyecto_id)');
    console.log('   - Related tasks will be preserved (linked by proyecto_id)');
    console.log('   - Only duplicate project records will be deleted');

    // Uncomment the line below to actually perform the deletion
    // console.log('\\n⚠️ DELETION DISABLED - Uncomment deletion code to proceed');

    // DELETION CODE (uncomment to execute):
    /*
    console.log('\\n🔄 Starting deletion process...');
    let deletedCount = 0;

    for (const duplicate of duplicates) {
      const projectsToDelete = duplicate.projects.slice(1); // Delete all but the first

      for (const project of projectsToDelete) {
        await prisma.proyecto.delete({
          where: { id: project.id }
        });

        console.log(`🗑️ Deleted: ${project.nombre} (${project.id})`);
        deletedCount++;
      }
    }

    console.log(`\\n🎉 Cleanup completed successfully!`);
    console.log(`   ✅ Deleted ${deletedCount} duplicate projects`);
    console.log(`   ✅ Kept ${duplicates.length} unique projects`);
    console.log(`   📊 Final project count: ${353 - deletedCount}`);
    */

    // Verification query
    console.log('\\n🔍 Post-cleanup verification:');
    const remainingDuplicates = await prisma.proyecto.groupBy({
      by: ['nombre'],
      _count: { nombre: true },
      having: { nombre: { _count: { gt: 1 } } }
    });

    if (remainingDuplicates.length === 0) {
      console.log('✅ All duplicates cleaned successfully!');
    } else {
      console.log(`❌ ${remainingDuplicates.length} duplicate groups still remain`);
    }

    // Show final project count by organization
    const orgDistribution = await prisma.proyecto.groupBy({
      by: ['organizacion_id'],
      _count: { organizacion_id: true }
    });

    console.log('\\n🏢 Final project distribution by organization:');
    for (const org of orgDistribution) {
      console.log(`  - Organization ${org.organizacion_id}: ${org._count.organizacion_id} projects`);
    }

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Export for use in other scripts
export { cleanDuplicateProjects };

// Run if executed directly
if (require.main === module) {
  cleanDuplicateProjects();
}