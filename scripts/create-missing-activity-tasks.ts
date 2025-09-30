#!/usr/bin/env ts-node

/**
 * Script to create additional tasks for missing activity types
 * Ensures all 9 mockup activities have real data
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function createMissingActivityTasks() {
  try {
    console.log('🔄 Creando tareas para actividades faltantes...')
    
    // Get existing project and user data
    const project = await prisma.proyecto.findFirst({
      where: { estado: { not: 'cancelled' } },
      select: { id: true, nombre: true, organizacion_id: true }
    })
    
    const user = await prisma.usuario.findFirst({
      where: { activo: true, rol: 'ADMIN' },
      select: { id: true, nombre: true, organizacion_id: true, equipo_id: true }
    })
    
    if (!project || !user) {
      throw new Error('No se encontraron proyectos o usuarios válidos')
    }
    
    console.log(`📊 Usando proyecto: ${project.nombre}`)
    console.log(`👤 Usando usuario: ${user.nombre}`)
    
    // Missing activities to create
    const missingActivities = [
      {
        actividad_tipo: 'documentacion',
        nombre: 'Documentación técnica del proyecto',
        descripcion: 'Crear documentación completa de la arquitectura y APIs del sistema'
      },
      {
        actividad_tipo: 'gestion', 
        nombre: 'Gestión de proyecto y coordinación',
        descripcion: 'Coordinación con stakeholders y gestión de recursos del proyecto'
      },
      {
        actividad_tipo: 'garantia',
        nombre: 'Garantía post-entrega y mantenimiento',
        descripcion: 'Soporte post-entrega y mantenimiento correctivo del sistema'
      }
    ]
    
    const createdTasks = []
    
    for (const activity of missingActivities) {
      const task = await prisma.tarea.create({
        data: {
          nombre: activity.nombre,
          descripcion: activity.descripcion,
          actividad_tipo: activity.actividad_tipo,
          estado: 'active',
          prioridad: 2,
          horas_estimadas: 20,
          facturable: true,
          proyecto_id: project.id,
          propietario_id: user.id,
          equipo_id: user.equipo_id,
          organizacion_id: project.organizacion_id
        }
      })
      
      console.log(`✅ Creada tarea: ${task.nombre} [${activity.actividad_tipo}]`)
      createdTasks.push(task)
    }
    
    // Create some sample time entries for these tasks to show in reports
    console.log('\n🕒 Creando registros de horas de ejemplo...')
    
    for (const task of createdTasks) {
      // Create 2-3 time entries per task with realistic hours
      const timeEntries = [
        { duracion: 4 * 3600, descripcion: `Trabajo en ${task.nombre} - Sesión 1` },
        { duracion: 6 * 3600, descripcion: `Trabajo en ${task.nombre} - Sesión 2` },
        { duracion: 3 * 3600, descripcion: `Trabajo en ${task.nombre} - Finalización` }
      ]
      
      for (let i = 0; i < timeEntries.length; i++) {
        const entry = timeEntries[i]
        const fecha = new Date()
        fecha.setDate(fecha.getDate() - (i + 1)) // Different days
        
        await prisma.registroHora.create({
          data: {
            duracion: entry.duracion,
            fecha: fecha,
            descripcion: entry.descripcion,
            usuario_id: user.id,
            tarea_id: task.id,
            proyecto_id: project.id,
            organizacion_id: project.organizacion_id
          }
        })
      }
      
      const totalHours = timeEntries.reduce((sum, entry) => sum + entry.duracion, 0) / 3600
      console.log(`  ⏰ ${task.nombre}: ${totalHours}h registradas`)
    }
    
    console.log('\n🎉 Tareas y registros de horas creados exitosamente!')
    
    // Verify final distribution
    const finalDistribution = await prisma.tarea.groupBy({
      by: ['actividad_tipo'],
      where: { eliminado: false },
      _count: { id: true }
    })
    
    console.log('\n✅ Distribución final de actividades:')
    finalDistribution.forEach((act) => {
      console.log(`  - ${act.actividad_tipo}: ${act._count.id} tareas`)
    })
    
    const totalActivities = finalDistribution.length
    console.log(`\n🎯 Total de actividades: ${totalActivities}/9`)
    
    if (totalActivities >= 6) {
      console.log('✅ Distribución exitosa - los reportes ahora mostrarán más diversidad!')
    }
    
  } catch (error) {
    console.error('❌ Error creando tareas:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
if (require.main === module) {
  createMissingActivityTasks()
    .then(() => {
      console.log('✅ Script completado exitosamente')
      process.exit(0)
    })
    .catch((error) => {
      console.error('❌ Script falló:', error)
      process.exit(1)
    })
}

export { createMissingActivityTasks }