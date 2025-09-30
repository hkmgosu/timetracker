import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Activity type mapping based on task names and descriptions
const activityMapping: { [key: string]: string } = {
  // Development keywords
  'api': 'desarrollo',
  'frontend': 'desarrollo',
  'backend': 'desarrollo',
  'desarrollo': 'desarrollo',
  'code': 'desarrollo',
  'implementa': 'desarrollo',
  'programa': 'desarrollo',
  'script': 'desarrollo',
  'migra': 'desarrollo',
  'integra': 'desarrollo',

  // Design keywords
  'diseño': 'diseño',
  'design': 'diseño',
  'mockup': 'diseño',
  'ui': 'diseño',
  'ux': 'diseño',
  'maqueta': 'diseño',
  'prototipo': 'diseño',
  'wireframe': 'diseño',

  // Testing keywords
  'test': 'testing',
  'prueba': 'testing',
  'qa': 'testing',
  'quality': 'testing',
  'bug': 'testing',
  'error': 'testing',
  'validación': 'testing',

  // Documentation keywords
  'document': 'documentacion',
  'doc': 'documentacion',
  'manual': 'documentacion',
  'guía': 'documentacion',
  'readme': 'documentacion',
  'especifica': 'documentacion',

  // Management keywords
  'gestión': 'gestion',
  'management': 'gestion',
  'planifica': 'gestion',
  'coordina': 'gestion',
  'administra': 'gestion',
  'proyecto': 'gestion',

  // Research keywords
  'investiga': 'investigacion',
  'research': 'investigacion',
  'análisis': 'investigacion',
  'estudio': 'investigacion',
  'explora': 'investigacion',

  // Meeting keywords
  'reunión': 'reunion',
  'meeting': 'reunion',
  'call': 'reunion',
  'sesión': 'reunion',
  'conferencia': 'reunion',
  'presentación': 'reunion',

  // Incident resolution keywords
  'incidente': 'resolucion_incidentes',
  'fix': 'resolucion_incidentes',
  'resolución': 'resolucion_incidentes',
  'problema': 'resolucion_incidentes',
  'soporte': 'resolucion_incidentes',
  'ticket': 'resolucion_incidentes',

  // Warranty/guarantee keywords
  'garantía': 'garantia',
  'warranty': 'garantia',
  'mantenimiento': 'garantia',
  'maintenance': 'garantia',
  'post': 'garantia',
  'seguimiento': 'garantia',
};

function determineActivityType(taskName: string, taskDescription: string | null): string {
  const searchText = `${taskName} ${taskDescription || ''}`.toLowerCase();

  // Check each keyword
  for (const [keyword, activityType] of Object.entries(activityMapping)) {
    if (searchText.includes(keyword.toLowerCase())) {
      return activityType;
    }
  }

  // Default to desarrollo if no match
  return 'desarrollo';
}

async function populateActivityTypes() {
  console.log('🔄 Starting to populate activity types for tasks...\n');

  try {
    // First, check current state
    const tasksWithoutType = await prisma.tarea.findMany({
      where: {
        OR: [
          { actividad_tipo: null },
          { actividad_tipo: '' }
        ],
        eliminado: false
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        actividad_tipo: true
      }
    });

    const tasksWithType = await prisma.tarea.count({
      where: {
        actividad_tipo: {
          not: null,
          not: ''
        },
        eliminado: false
      }
    });

    console.log(`📊 Current Status:`);
    console.log(`   - Tasks with activity type: ${tasksWithType}`);
    console.log(`   - Tasks without activity type: ${tasksWithoutType.length}\n`);

    if (tasksWithoutType.length === 0) {
      console.log('✅ All tasks already have activity types assigned!');
      return;
    }

    // Update tasks without activity type
    console.log('🔧 Updating tasks without activity types...\n');

    const updatePromises = tasksWithoutType.map(async (task) => {
      const activityType = determineActivityType(task.nombre, task.descripcion);

      await prisma.tarea.update({
        where: { id: task.id },
        data: { actividad_tipo: activityType }
      });

      console.log(`   ✓ Task: "${task.nombre.substring(0, 50)}..." → ${activityType}`);

      return { taskId: task.id, activityType };
    });

    const results = await Promise.all(updatePromises);

    // Summary statistics
    console.log('\n📈 Summary of Activity Type Assignments:');
    const typeCounts = results.reduce((acc, { activityType }) => {
      acc[activityType] = (acc[activityType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    Object.entries(typeCounts)
      .sort(([, a], [, b]) => b - a)
      .forEach(([type, count]) => {
        console.log(`   - ${type}: ${count} tasks`);
      });

    console.log(`\n✅ Successfully updated ${results.length} tasks with activity types!`);

    // Verify final state
    const finalCount = await prisma.tarea.count({
      where: {
        actividad_tipo: {
          not: null,
          not: ''
        },
        eliminado: false
      }
    });

    console.log(`\n📊 Final Status: ${finalCount} tasks have activity types assigned`);

  } catch (error) {
    console.error('❌ Error populating activity types:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
populateActivityTypes()
  .then(() => {
    console.log('\n🎉 Activity type population completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script failed:', error);
    process.exit(1);
  });