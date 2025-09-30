#!/usr/bin/env ts-node

/**
 * Script to re-categorize existing tasks with more specific and diverse activity types
 * Based on detailed task analysis to achieve better activity distribution
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Specific task name mappings for better categorization
const SPECIFIC_TASK_MAPPINGS: Record<string, string> = {
  // Diseño - UI/UX related tasks
  'maquetación y funcionalidad': 'diseño',
  'maquetacion y funcionalidad': 'diseño',
  'maquetación': 'diseño',
  'maquetacion': 'diseño',
  'funcionalidad': 'diseño',
  
  // Testing - Validation and QA tasks  
  'validacion': 'testing',
  'validación': 'testing',
  'testing': 'testing',
  'prueba': 'testing',
  'test': 'testing',
  
  // Resolución de incidentes - Support and incident resolution
  'soporte': 'resolucion_incidentes',
  'incidencias': 'resolucion_incidentes',
  'incidentes': 'resolucion_incidentes',
  'solucion': 'resolucion_incidentes',
  'solución': 'resolucion_incidentes',
  'ajuste': 'resolucion_incidentes',
  
  // Gestión - Management and planning
  'reunión': 'reunion',
  'reunion': 'reunion',
  'planificación': 'gestion',
  'planificacion': 'gestion',
  'planning': 'gestion',
  'gestión': 'gestion',
  'gestion': 'gestion',
  
  // Investigación - Research and analysis
  'procesamiento': 'investigacion',
  'webpay': 'investigacion',
  'transbank': 'investigacion',
  'pago': 'investigacion',
  'payment': 'investigacion',
  
  // Documentación - Documentation tasks
  'documentación': 'documentacion',
  'documentacion': 'documentacion',
  'docs': 'documentacion',
  'manual': 'documentacion',
  
  // Desarrollo - Development tasks (default for code-related)
  'desarrollo': 'desarrollo',
  'api': 'desarrollo',
  'code': 'desarrollo',
  'frontend': 'desarrollo',
  'backend': 'desarrollo',
  'app': 'desarrollo',
  'sistema': 'desarrollo',
  'system': 'desarrollo'
}

/**
 * Enhanced categorization based on specific task content
 */
function categorizeTaskEnhanced(name: string, description?: string): string {
  const text = `${name} ${description || ''}`.toLowerCase()
  
  // Check specific mappings first (more precise)
  for (const [keyword, activityType] of Object.entries(SPECIFIC_TASK_MAPPINGS)) {
    if (text.includes(keyword.toLowerCase())) {
      return activityType
    }
  }
  
  // Enhanced keyword patterns for better distribution
  if (text.includes('destacados') && text.includes('validacion')) {
    return 'testing'
  }
  
  if (text.includes('maquetación') || text.includes('funcionalidad')) {
    return 'diseño'
  }
  
  if (text.includes('reunión') || text.includes('reunion')) {
    return 'reunion'
  }
  
  if (text.includes('soporte') || text.includes('incidencias') || text.includes('ajuste')) {
    return 'resolucion_incidentes'
  }
  
  if (text.includes('procesamiento') || text.includes('pago') || text.includes('webpay') || text.includes('transbank')) {
    return 'investigacion'
  }
  
  if (text.includes('producción') || text.includes('produccion')) {
    return 'desarrollo'
  }
  
  // Default to desarrollo
  return 'desarrollo'
}

async function recategorizeTasks() {
  try {
    console.log('🔄 Re-categorizando tareas con algoritmo mejorado...')
    
    // Get all tasks
    const tasks = await prisma.tarea.findMany({
      where: { eliminado: false },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        actividad_tipo: true
      }
    })
    
    console.log(`📊 Encontradas ${tasks.length} tareas para re-categorizar`)
    
    const updates = []
    const activityCounts: Record<string, number> = {}
    
    // Re-categorize each task
    for (const task of tasks) {
      const newActivityType = categorizeTaskEnhanced(task.nombre, task.descripcion)
      
      // Only update if different
      if (task.actividad_tipo !== newActivityType) {
        updates.push({
          id: task.id,
          oldType: task.actividad_tipo,
          newType: newActivityType,
          name: task.nombre
        })
      }
      
      // Count for summary
      activityCounts[newActivityType] = (activityCounts[newActivityType] || 0) + 1
    }
    
    console.log('\n📈 Nueva distribución esperada:')
    Object.entries(activityCounts).forEach(([type, count]) => {
      console.log(`  - ${type}: ${count} tareas`)
    })
    
    console.log('\n💡 Cambios específicos:')
    updates.forEach((update) => {
      console.log(`  - "${update.name}": ${update.oldType} → ${update.newType}`)
    })
    
    if (updates.length === 0) {
      console.log('✅ No hay cambios necesarios')
      return
    }
    
    console.log(`\n⚠️  Aplicando ${updates.length} cambios...`)
    
    // Apply updates
    for (const update of updates) {
      await prisma.tarea.update({
        where: { id: update.id },
        data: { actividad_tipo: update.newType }
      })
    }
    
    console.log('🎉 Re-categorización completada!')
    
    // Verify results
    const verifyCount = await prisma.tarea.groupBy({
      by: ['actividad_tipo'],
      where: { eliminado: false },
      _count: { id: true }
    })
    
    console.log('\n✅ Verificación - distribución final:')
    verifyCount.forEach((act) => {
      console.log(`  - ${act.actividad_tipo}: ${act._count.id} tareas`)
    })
    
  } catch (error) {
    console.error('❌ Error re-categorizando tareas:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
if (require.main === module) {
  recategorizeTasks()
    .then(() => {
      console.log('✅ Script completado exitosamente')
      process.exit(0)
    })
    .catch((error) => {
      console.error('❌ Script falló:', error)
      process.exit(1)
    })
}

export { recategorizeTasks, categorizeTaskEnhanced }