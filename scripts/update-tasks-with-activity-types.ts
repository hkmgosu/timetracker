#!/usr/bin/env ts-node

/**
 * Script to update existing tasks with appropriate activity types
 * Based on the timetracker-v0 mockup business logic for activity categorization
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Activity type mapping based on task names and keywords
const ACTIVITY_MAPPINGS = {
  'desarrollo': [
    'api', 'development', 'dev', 'codigo', 'code', 'programming', 'frontend', 'backend',
    'implementacion', 'refactoring', 'fix', 'bug', 'feature', 'funcionalidad',
    'integration', 'desarrollo', 'app', 'system', 'sistema'
  ],
  'diseño': [
    'design', 'diseño', 'mockup', 'wireframe', 'ui', 'ux', 'interface', 'visual',
    'layout', 'prototipo', 'branding', 'logo', 'imagen', 'grafico'
  ],
  'testing': [
    'test', 'testing', 'qa', 'quality', 'prueba', 'validacion', 'validation',
    'bug', 'error', 'issue', 'revision'
  ],
  'documentacion': [
    'doc', 'documentacion', 'documentation', 'manual', 'guide', 'specs',
    'specification', 'readme', 'wiki', 'tutorial'
  ],
  'gestion': [
    'management', 'gestion', 'planning', 'plan', 'coordination', 'coordinacion',
    'admin', 'administration', 'organization', 'setup', 'config'
  ],
  'investigacion': [
    'research', 'investigacion', 'analysis', 'analisis', 'study', 'estudio',
    'exploration', 'exploracion', 'poc', 'proof'
  ],
  'reunion': [
    'meeting', 'reunion', 'call', 'conference', 'sync', 'standup', 'review',
    'presentation', 'demo', 'workshop'
  ],
  'resolucion_incidentes': [
    'incident', 'incidente', 'emergency', 'urgente', 'critical', 'hotfix',
    'patch', 'repair', 'troubleshoot', 'support'
  ],
  'garantia': [
    'warranty', 'garantia', 'maintenance', 'mantenimiento', 'support',
    'post-delivery', 'post-entrega', 'follow-up'
  ]
}

/**
 * Categorize a task based on its name and description
 */
function categorizeTask(name: string, description?: string): string {
  const text = `${name} ${description || ''}`.toLowerCase()
  
  // Check each activity type for keyword matches
  for (const [activityType, keywords] of Object.entries(ACTIVITY_MAPPINGS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        return activityType
      }
    }
  }
  
  // Default to 'desarrollo' if no specific match found
  return 'desarrollo'
}

async function updateTasksWithActivityTypes() {
  try {
    console.log('🔄 Loading all tasks from database...')
    
    // Get all tasks that don't have activity types yet
    const tasks = await prisma.tarea.findMany({
      where: {
        actividad_tipo: null,
        eliminado: false
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true
      }
    })
    
    console.log(`📊 Found ${tasks.length} tasks to categorize`)
    
    if (tasks.length === 0) {
      console.log('✅ No tasks need activity type updates')
      return
    }
    
    const updates = []
    const activityCounts: Record<string, number> = {}
    
    // Categorize each task
    for (const task of tasks) {
      const activityType = categorizeTask(task.nombre, task.descripcion)
      
      updates.push({
        id: task.id,
        activityType,
        name: task.nombre
      })
      
      // Count activities for summary
      activityCounts[activityType] = (activityCounts[activityType] || 0) + 1
    }
    
    console.log('\n📈 Activity Type Distribution:')
    Object.entries(activityCounts).forEach(([type, count]) => {
      console.log(`  - ${type}: ${count} tasks`)
    })
    
    // Show some examples
    console.log('\n💡 Categorization Examples:')
    updates.slice(0, 10).forEach((update) => {
      console.log(`  - "${update.name}" → ${update.activityType}`)
    })
    
    // Confirm before proceeding
    console.log(`\n⚠️  About to update ${updates.length} tasks. Continue? (This will modify the database)`)
    
    // Apply updates in batches for better performance
    const batchSize = 50
    let updateCount = 0
    
    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize)
      
      // Use transaction for batch updates
      await prisma.$transaction(
        batch.map((update) =>
          prisma.tarea.update({
            where: { id: update.id },
            data: { actividad_tipo: update.activityType }
          })
        )
      )
      
      updateCount += batch.length
      console.log(`✅ Updated ${updateCount}/${updates.length} tasks`)
    }
    
    console.log('\n🎉 Successfully updated all tasks with activity types!')
    
    // Verify the update
    const verifyCount = await prisma.tarea.count({
      where: {
        actividad_tipo: { not: null },
        eliminado: false
      }
    })
    
    console.log(`✅ Verification: ${verifyCount} tasks now have activity types`)
    
  } catch (error) {
    console.error('❌ Error updating tasks:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
if (require.main === module) {
  updateTasksWithActivityTypes()
    .then(() => {
      console.log('✅ Script completed successfully')
      process.exit(0)
    })
    .catch((error) => {
      console.error('❌ Script failed:', error)
      process.exit(1)
    })
}

export { updateTasksWithActivityTypes, categorizeTask, ACTIVITY_MAPPINGS }