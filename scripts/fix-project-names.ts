import { prisma } from '../lib/prisma'

async function fixProjectNames() {
  try {
    console.log('🔧 Fixing project names to proper display values...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get projects with bad names (starting with "Project ")
    const projects = await prisma.proyecto.findMany({
      where: { 
        organizacion_id: organizationId,
        nombre: { startsWith: 'Project ' }
      },
      include: {
        cliente: { select: { nombre: true } }
      },
      take: 50 // Fix first 50 projects
    })
    
    console.log(`📋 Found ${projects.length} projects to fix\n`)
    
    // List of realistic project names
    const projectNames = [
      'Portal Web Corporativo',
      'Sistema de Gestión de Inventario',
      'App Mobile E-commerce',
      'Plataforma de Cursos Online',
      'Dashboard Analytics',
      'API Gateway Microservicios',
      'Modernización Sistema Legacy',
      'Integración CRM Salesforce',
      'Portal de Pagos Online',
      'Sistema de Facturación Electrónica',
      'App de Delivery',
      'Plataforma IoT Industrial',
      'Sistema de Recursos Humanos',
      'Portal de Autoservicio',
      'Migración a Cloud AWS',
      'Sistema de Tickets de Soporte',
      'App de Telemedicina',
      'Portal de Proveedores',
      'Sistema de Control de Acceso',
      'Plataforma de Marketing Digital',
      'App de Fitness y Salud',
      'Sistema de Gestión Documental',
      'Portal de Transparencia',
      'App de Banca Móvil',
      'Sistema de Reservas Online',
      'Plataforma de Streaming',
      'Portal de Noticias',
      'Sistema de Logística',
      'App de Educación Virtual',
      'Plataforma de Análisis de Datos',
      'Sistema POS Retail',
      'Portal de Empleados',
      'App de Transporte Público',
      'Sistema de Gestión de Proyectos',
      'Plataforma de Comercio B2B',
      'Portal de Atención al Cliente',
      'Sistema de Monitoreo IoT',
      'App de Gestión de Flotas',
      'Plataforma de Videoconferencias',
      'Sistema de Control de Calidad',
      'Portal de Inversiones',
      'App de Turismo Local',
      'Sistema de Gestión Hospitalaria',
      'Plataforma de E-learning',
      'Portal de Servicios Públicos',
      'App de Seguridad Ciudadana',
      'Sistema de Gestión Ambiental',
      'Plataforma de Crowdfunding',
      'Portal de Gestión Inmobiliaria',
      'Sistema de Automatización Industrial'
    ]
    
    // Update each project with a better name
    for (let i = 0; i < projects.length; i++) {
      const project = projects[i]
      const newName = projectNames[i % projectNames.length]
      
      // Add client name suffix if possible
      const finalName = project.cliente 
        ? `${newName} - ${project.cliente.nombre}`
        : newName
      
      const updated = await prisma.proyecto.update({
        where: { id: project.id },
        data: { 
          nombre: finalName,
          descripcion: `Proyecto de desarrollo para ${project.cliente?.nombre || 'cliente'}`
        }
      })
      
      console.log(`✅ Updated: "${project.nombre.substring(0, 30)}..." → "${finalName}"`)
    }
    
    // Show sample of updated projects
    console.log('\n📊 Sample of updated projects:')
    const sampleProjects = await prisma.proyecto.findMany({
      where: { organizacion_id: organizationId },
      include: {
        cliente: { select: { nombre: true } },
        equipo: { select: { nombre: true } }
      },
      take: 10,
      orderBy: { updated_at: 'desc' }
    })
    
    sampleProjects.forEach((project, index) => {
      console.log(`${index + 1}. ${project.nombre}`)
      console.log(`   Client: ${project.cliente?.nombre || 'No client'}`)
      console.log(`   Team: ${project.equipo?.nombre || 'No team'}`)
    })
    
  } catch (error) {
    console.error('❌ Error fixing project names:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixProjectNames()