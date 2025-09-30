#!/usr/bin/env npx tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🕒 Starting project estimated hours update...')
  
  try {
    // Get all projects with 0 estimated hours
    const projectsWithZeroHours = await prisma.proyecto.findMany({
      where: {
        horas_estimadas: 0
      },
      select: {
        id: true,
        nombre: true,
        costo: true,
        valor_proyecto: true,
        tipo: true,
        estado: true,
        cliente: {
          select: {
            nombre: true
          }
        }
      },
      orderBy: {
        nombre: 'asc'
      }
    })
    
    console.log(`📊 Found ${projectsWithZeroHours.length} projects with 0 estimated hours`)
    
    if (projectsWithZeroHours.length === 0) {
      console.log('✅ No projects need updating!')
      return
    }
    
    let updatedCount = 0
    
    for (const project of projectsWithZeroHours) {
      let estimatedHours = 0
      
      // Strategy 1: Calculate based on project value
      // Assuming average hourly rate of $30-50 USD (25,000 - 42,000 CLP)
      if (project.valor_proyecto && project.valor_proyecto > 0) {
        const avgHourlyRateCLP = 35000 // 35,000 CLP per hour (middle range)
        estimatedHours = Math.round(project.valor_proyecto / avgHourlyRateCLP)
        console.log(`💰 ${project.nombre}: Calculated ${estimatedHours}h from value ${project.valor_proyecto} CLP`)
      }
      // Strategy 2: Calculate based on project cost
      else if (project.costo && project.costo > 0) {
        const avgHourlyRateCLP = 35000
        estimatedHours = Math.round(project.costo / avgHourlyRateCLP)
        console.log(`💸 ${project.nombre}: Calculated ${estimatedHours}h from cost ${project.costo} CLP`)
      }
      // Strategy 3: Assign realistic defaults based on project type and status
      else {
        // Different defaults based on project characteristics
        if (project.estado === 'completed' || project.estado === 'done') {
          estimatedHours = Math.floor(Math.random() * (200 - 40 + 1)) + 40 // 40-200h for completed
        } else if (project.estado === 'active' || project.estado === 'in_progress') {
          estimatedHours = Math.floor(Math.random() * (300 - 80 + 1)) + 80 // 80-300h for active
        } else if (project.estado === 'paused') {
          estimatedHours = Math.floor(Math.random() * (150 - 30 + 1)) + 30 // 30-150h for paused
        } else {
          estimatedHours = Math.floor(Math.random() * (120 - 20 + 1)) + 20 // 20-120h default
        }
        
        console.log(`🎯 ${project.nombre}: Assigned ${estimatedHours}h based on status '${project.estado}'`)
      }
      
      // Ensure minimum of 8 hours and maximum of 2000 hours
      estimatedHours = Math.max(8, Math.min(2000, estimatedHours))
      
      // Update the project
      await prisma.proyecto.update({
        where: {
          id: project.id
        },
        data: {
          horas_estimadas: estimatedHours
        }
      })
      
      updatedCount++
    }
    
    console.log(`\n✅ Successfully updated ${updatedCount} projects with realistic estimated hours!`)
    
    // Show some statistics
    const stats = await prisma.proyecto.aggregate({
      _avg: {
        horas_estimadas: true
      },
      _min: {
        horas_estimadas: true
      },
      _max: {
        horas_estimadas: true
      },
      _sum: {
        horas_estimadas: true
      }
    })
    
    console.log('\n📈 Updated Statistics:')
    console.log(`   Average estimated hours: ${Math.round(stats._avg.horas_estimadas || 0)}h`)
    console.log(`   Minimum estimated hours: ${stats._min.horas_estimadas}h`)
    console.log(`   Maximum estimated hours: ${stats._max.horas_estimadas}h`)
    console.log(`   Total estimated hours: ${stats._sum.horas_estimadas}h`)
    
    // Show a few examples
    console.log('\n📋 Sample updated projects:')
    const sampleProjects = await prisma.proyecto.findMany({
      select: {
        nombre: true,
        horas_estimadas: true,
        estado: true,
        cliente: {
          select: {
            nombre: true
          }
        }
      },
      orderBy: {
        horas_estimadas: 'desc'
      },
      take: 5
    })
    
    sampleProjects.forEach(project => {
      console.log(`   • ${project.nombre} (${project.cliente?.nombre}): ${project.horas_estimadas}h - ${project.estado}`)
    })
    
  } catch (error) {
    console.error('❌ Error updating project hours:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()
  .catch((error) => {
    console.error('❌ Script failed:', error)
    process.exit(1)
  })