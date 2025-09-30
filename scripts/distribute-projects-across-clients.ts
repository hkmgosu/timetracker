import { prisma } from '../lib/prisma'

async function distributeProjectsAcrossClients() {
  try {
    console.log('🔄 Distributing projects across different clients...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get all available clients (empresas)
    const allClients = await prisma.cliente.findMany({
      where: {
        organizacion_id: organizationId,
        razon_social: { not: null }, // Only companies, not people
        activo: true
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📊 Available clients (companies): ${allClients.length}`)
    
    // Get projects currently assigned to Appia-Chile
    const appiaClient = allClients.find(c => c.nombre === 'Appia-Chile')
    if (!appiaClient) {
      console.log('❌ Appia-Chile client not found')
      return
    }
    
    const appiaProjects = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        cliente_id: appiaClient.id
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📊 Projects currently assigned to Appia-Chile: ${appiaProjects.length}`)
    
    // Select diverse clients for redistribution
    const targetClients = allClients.filter(c => c.id !== appiaClient.id).slice(0, 20)
    console.log(`📊 Target clients for redistribution: ${targetClients.length}`)
    
    console.log('\n🏢 Target clients:')
    targetClients.forEach((client, index) => {
      console.log(`${index + 1}. ${client.nombre}`)
    })
    
    // Calculate projects per client (distribute roughly evenly)
    const projectsPerClient = Math.floor(appiaProjects.length / (targetClients.length + 1)) // +1 to keep some with Appia
    console.log(`\n📊 Projects per client: ~${projectsPerClient}`)
    
    let updatedCount = 0
    
    // Redistribute projects across clients
    for (let i = 0; i < targetClients.length && updatedCount < appiaProjects.length * 0.8; i++) {
      const client = targetClients[i]
      const startIndex = i * projectsPerClient
      const endIndex = Math.min(startIndex + projectsPerClient, appiaProjects.length)
      const projectsToAssign = appiaProjects.slice(startIndex, endIndex)
      
      console.log(`\n🔄 Assigning ${projectsToAssign.length} projects to ${client.nombre}:`)
      
      for (const project of projectsToAssign) {
        try {
          // Update project name to include new client
          const newName = project.nombre.replace(' - Appia-Chile', ` - ${client.nombre}`)
          
          await prisma.proyecto.update({
            where: { id: project.id },
            data: {
              cliente_id: client.id,
              nombre: newName
            }
          })
          
          console.log(`  ✅ "${project.nombre.substring(0, 40)}..." → ${client.nombre}`)
          updatedCount++
          
        } catch (error) {
          console.error(`  ❌ Error updating project ${project.id}:`, error)
        }
      }
    }
    
    // Show final distribution
    console.log(`\n📊 Distribution Summary:`)
    console.log(`- Total projects redistributed: ${updatedCount}`)
    console.log(`- Projects remaining with Appia-Chile: ${appiaProjects.length - updatedCount}`)
    
    // Show sample of new distribution
    console.log('\n📋 Sample of new project-client distribution:')
    const sampleProjects = await prisma.proyecto.findMany({
      where: { organizacion_id: organizationId },
      include: {
        cliente: { select: { nombre: true } }
      },
      take: 15,
      orderBy: { updated_at: 'desc' }
    })
    
    sampleProjects.forEach((project, index) => {
      console.log(`${index + 1}. "${project.nombre}"`)
      console.log(`   Client: ${project.cliente?.nombre || 'No client'}`)
    })
    
    // Show client distribution stats
    console.log('\n📊 Projects per client after redistribution:')
    const clientStats = await prisma.cliente.findMany({
      where: {
        organizacion_id: organizationId,
        razon_social: { not: null }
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
      if (client._count.proyectos > 0) {
        console.log(`${index + 1}. ${client.nombre}: ${client._count.proyectos} projects`)
      }
    })
    
    console.log('\n✅ Project redistribution complete!')
    
  } catch (error) {
    console.error('❌ Error distributing projects:', error)
  } finally {
    await prisma.$disconnect()
  }
}

distributeProjectsAcrossClients()