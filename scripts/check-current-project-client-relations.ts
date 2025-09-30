import { prisma } from '../lib/prisma'

async function checkCurrentProjectClientRelations() {
  try {
    console.log('🔍 Checking current project-client relationships...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get projects with their current client relationships
    const projects = await prisma.proyecto.findMany({
      where: { organizacion_id: organizationId },
      include: {
        cliente: { select: { nombre: true, razon_social: true } }
      },
      orderBy: { nombre: 'asc' },
      take: 20
    })
    
    console.log(`📊 Total projects: ${projects.length}`)
    console.log('\n📋 Sample of current project-client relationships:')
    
    projects.forEach((project, index) => {
      console.log(`${index + 1}. "${project.nombre}"`)
      console.log(`   Client: ${project.cliente?.nombre || 'No client'}`)
      if (project.cliente?.razon_social) {
        console.log(`   Company: ${project.cliente.razon_social}`)
      }
      console.log()
    })
    
    // Get client distribution stats
    console.log('📊 Projects per client (top 10):')
    const clientStats = await prisma.cliente.findMany({
      where: {
        organizacion_id: organizationId,
        proyectos: {
          some: {} // Has at least one project
        }
      },
      include: {
        _count: {
          select: { proyectos: true }
        }
      },
      orderBy: {
        proyectos: {
          _count: 'desc'
        }
      },
      take: 10
    })
    
    clientStats.forEach((client, index) => {
      console.log(`${index + 1}. ${client.nombre}: ${client._count.proyectos} projects`)
    })
    
    // Check if we have diverse client relationships
    console.log(`\n📊 Total clients with projects: ${clientStats.length}`)
    
    // Sample projects from different clients
    console.log('\n🌍 Projects from different clients:')
    const diverseProjects = await prisma.proyecto.findMany({
      where: { organizacion_id: organizationId },
      include: {
        cliente: { select: { nombre: true } }
      },
      orderBy: { cliente_id: 'asc' },
      take: 15
    })
    
    const clientProjectMap = new Map()
    diverseProjects.forEach(project => {
      const clientName = project.cliente?.nombre || 'No client'
      if (!clientProjectMap.has(clientName)) {
        clientProjectMap.set(clientName, [])
      }
      clientProjectMap.get(clientName).push(project.nombre)
    })
    
    clientProjectMap.forEach((projects, clientName) => {
      console.log(`\n${clientName}:`)
      projects.slice(0, 3).forEach(projectName => {
        console.log(`  - ${projectName}`)
      })
      if (projects.length > 3) {
        console.log(`  ... and ${projects.length - 3} more`)
      }
    })
    
    console.log('\n✅ Project-client relationship analysis complete!')
    
  } catch (error) {
    console.error('❌ Error checking project-client relations:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkCurrentProjectClientRelations()