import { prisma } from '../lib/prisma'

async function findBadProjectNames() {
  try {
    console.log('🔍 Searching for projects with bad names...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Search for projects with potentially bad names
    const badProjects = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        OR: [
          { nombre: { contains: 'Project ' } },
          { nombre: { contains: 'project' } },
          { nombre: { contains: 'proyect' } },
          { nombre: { contains: '244323' } },
          { nombre: { contains: '65edd' } }, // MongoDB ObjectId patterns
          { nombre: { contains: '65e1f' } },
          { nombre: { contains: '66d86' } }
        ]
      },
      include: {
        cliente: { select: { nombre: true } }
      },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📊 Found ${badProjects.length} projects with potentially bad names:`)
    
    if (badProjects.length === 0) {
      console.log('✅ No projects found with bad naming patterns!')
      return
    }
    
    console.log('\nProjects needing name fixes:')
    badProjects.forEach((project, index) => {
      console.log(`${index + 1}. "${project.nombre}"`)
      console.log(`   Client: ${project.cliente?.nombre || 'No client'}`)
      console.log(`   ID: ${project.id}`)
      console.log()
    })
    
    // Show sample of good project names for comparison
    const goodProjects = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        AND: [
          { nombre: { not: { contains: 'Project ' } } },
          { nombre: { not: { contains: 'project' } } },
          { nombre: { not: { contains: 'proyect' } } },
          { nombre: { not: { contains: '244323' } } },
          { nombre: { not: { contains: '65edd' } } }
        ]
      },
      include: {
        cliente: { select: { nombre: true } }
      },
      take: 10,
      orderBy: { nombre: 'asc' }
    })
    
    console.log('📋 Sample of good project names:')
    goodProjects.slice(0, 5).forEach((project, index) => {
      console.log(`${index + 1}. "${project.nombre}"`)
      console.log(`   Client: ${project.cliente?.nombre || 'No client'}`)
    })
    
  } catch (error) {
    console.error('❌ Error finding bad project names:', error)
  } finally {
    await prisma.$disconnect()
  }
}

findBadProjectNames()