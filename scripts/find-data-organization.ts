import { prisma } from '../lib/prisma'

async function findDataOrganization() {
  try {
    console.log('🔍 Finding which organization has the data...')
    
    // Find organizations with teams
    const orgsWithTeams = await prisma.$queryRaw`
      SELECT o.id, o.nombre, COUNT(e.id) as team_count
      FROM organizaciones o 
      LEFT JOIN equipos e ON o.id = e.organizacion_id AND e.activo = true
      GROUP BY o.id, o.nombre
      ORDER BY team_count DESC
    `
    
    console.log('📊 Organizations with teams:')
    console.log(orgsWithTeams)
    
    // Find organizations with clients
    const orgsWithClients = await prisma.$queryRaw`
      SELECT o.id, o.nombre, COUNT(c.id) as client_count
      FROM organizaciones o 
      LEFT JOIN clientes c ON o.id = c.organizacion_id AND c.activo = true
      GROUP BY o.id, o.nombre
      ORDER BY client_count DESC
    `
    
    console.log('📊 Organizations with clients:')
    console.log(orgsWithClients)
    
    // Find organizations with projects
    const orgsWithProjects = await prisma.$queryRaw`
      SELECT o.id, o.nombre, COUNT(p.id) as project_count
      FROM organizaciones o 
      LEFT JOIN proyectos p ON o.id = p.organizacion_id
      GROUP BY o.id, o.nombre
      ORDER BY project_count DESC
    `
    
    console.log('📊 Organizations with projects:')
    console.log(orgsWithProjects)
    
  } catch (error) {
    console.error('❌ Error finding data organization:', error)
  } finally {
    await prisma.$disconnect()
  }
}

findDataOrganization()