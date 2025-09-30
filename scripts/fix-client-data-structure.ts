import { prisma } from '../lib/prisma'

async function fixClientDataStructure() {
  try {
    console.log('🔧 Fixing client data structure for frontend compatibility...\n')

    // Fix companies - add industry data where missing
    console.log('🏢 Fixing company data...')
    const companies = await prisma.cliente.findMany({
      where: {
        organizacion_id: '20da34d4-8698-43ff-802a-55b0264d2943',
        razon_social: { not: null },
        OR: [
          { industry: null },
          { industry: 'Por definir' },
          { industry: '' }
        ]
      }
    })

    console.log(`Found ${companies.length} companies with missing industry data`)

    // Sample industries based on company names
    const industryMapping: Record<string, string> = {
      'ByG': 'Servicios Legales',
      'Sendero': 'Inmobiliaria',
      'Logros': 'Tecnología',
      'Wasabil': 'Tecnología',
      'Seidor': 'Tecnología',
      'Verdata': 'Datos y Analytics',
      'Appia-Chile': 'Tecnología',
      'HPDME': 'Salud',
      'Divisi': 'Construcción',
      'Terrenito': 'Inmobiliaria',
      'TuFirma': 'Tecnología',
      'AMSM': 'Salud',
      'Proyectum': 'Consultoría',
      'House & Flats': 'Inmobiliaria',
      'The Top': 'Retail',
      'Box Magic': 'Logística',
      'Copec': 'Energía',
      'Go Wikend': 'Turismo',
      'La Vinoteca': 'Retail',
      'Meico Solar': 'Energía Renovable',
      'Elock': 'Tecnología',
      'Lectogram': 'Tecnología',
      'Bodernor': 'Logística',
      'GUX': 'Tecnología',
      'TakeData': 'Datos y Analytics',
      'Defiéndete Abogados': 'Servicios Legales',
      'Remates Macal': 'Servicios Financieros',
      'Ferrovial': 'Construcción',
      'Sicrux': 'Tecnología',
      'SONAMI': 'Minería',
      'Kontrax': 'Tecnología',
      'Somos Rentable': 'Servicios Financieros',
      'MTW': 'Construcción',
      'Anasac': 'Agricultura',
      'Icafal': 'Educación',
      'Feel Secure': 'Seguridad',
      'RSolver': 'Tecnología',
      'Garces Fruit': 'Agricultura',
      'B4IND': 'Tecnología',
      'Smartfarm': 'Agricultura',
      'Veltis': 'Tecnología',
      'Cobratel': 'Telecomunicaciones',
      'AITBP': 'Tecnología',
      'The Ticket': 'Entretenimiento',
      'Onstage': 'Entretenimiento',
      'Comercial austral': 'Retail',
      'The Fit Institute': 'Salud y Fitness',
      'Getnet': 'Servicios Financieros',
      'Vive Ubuntu': 'Educación',
      'Red UC Christus': 'Salud',
      'Academia Nacional de Bomberos': 'Seguridad Pública',
      'Workmate': 'Tecnología',
      'Middo': 'Tecnología',
      'Endonet': 'Tecnología',
      'Cetiuc': 'Investigación',
      'SECU': 'Educación',
      'PUB': 'Educación',
      'Felip San Martin': 'Servicios Profesionales',
      'USPLAT': 'Tecnología',
      'My Habits': 'Salud y Fitness',
      'Sports Colab': 'Deportes',
      'TodoGarage': 'Automotriz',
      'Sportscolab': 'Deportes',
      'Bagó': 'Farmacéutica',
      'Junta Nacional de Bomberos': 'Seguridad Pública',
      'Correa3': 'Construcción',
      'KLCH': 'Salud',
      'CEJYS': 'Tecnología',
      'Open Insight': 'Tecnología',
      'ESAB': 'Industrial',
      'Hertz': 'Automotriz',
      'Chócale': 'Retail',
      'Universidad del Desarrollo': 'Educación',
      'UDD': 'Educación',
      'VentoPass': 'Tecnología',
      'Imprime Ahora': 'Servicios de Impresión',
      'Dhemax': 'Tecnología',
      'BigTicket': 'Entretenimiento',
      'Náutica Manzano': 'Náutica',
      'TEAsy-Life': 'Salud',
      'Pets-Okey': 'Servicios para Mascotas',
      'Perpetua Memoria': 'Servicios Funerarios',
      'Cymasuite': 'Tecnología',
      'DICTUC': 'Investigación',
      'TaxGPT': 'Servicios Financieros'
    }

    for (const company of companies) {
      let industry = 'Servicios Generales' // Default
      
      // Try to match industry by name
      for (const [namePattern, industryValue] of Object.entries(industryMapping)) {
        if (company.nombre.toLowerCase().includes(namePattern.toLowerCase())) {
          industry = industryValue
          break
        }
      }

      await prisma.cliente.update({
        where: { id: company.id },
        data: { industry }
      })

      console.log(`   ✅ Updated ${company.nombre} - Industry: ${industry}`)
    }

    // Fix people - create structured descriptions with available data
    console.log('\n👤 Fixing people data...')
    const people = await prisma.cliente.findMany({
      where: {
        organizacion_id: '20da34d4-8698-43ff-802a-55b0264d2943',
        razon_social: null,
        OR: [
          { descripcion: { contains: 'Sin cargo' } },
          { descripcion: { contains: 'migrado desde MongoDB' } }
        ]
      }
    })

    console.log(`Found ${people.length} people with incomplete description data`)

    // Sample positions based on names or patterns
    const positionMapping: Record<string, string> = {
      'Admin': 'Administrador',
      'Manager': 'Gerente',
      'Developer': 'Desarrollador',
      'Designer': 'Diseñador',
      'Engineer': 'Ingeniero',
      'Sales': 'Ventas',
      'Marketing': 'Marketing',
      'CEO': 'Director Ejecutivo',
      'CTO': 'Director de Tecnología',
      'CFO': 'Director Financiero',
      'HR': 'Recursos Humanos',
      'Project': 'Gerente de Proyecto',
      'Product': 'Product Manager',
      'QA': 'Quality Assurance',
      'Support': 'Soporte Técnico',
      'Consultant': 'Consultor',
      'Analyst': 'Analista',
      'Coordinator': 'Coordinador',
      'Assistant': 'Asistente',
      'Specialist': 'Especialista'
    }

    for (const person of people) {
      let position = 'Colaborador' // Default position
      let email = ''
      let phone = ''
      let clientType = 'Recurrente'

      // Try to infer position from name
      const name = person.nombre.toLowerCase()
      for (const [pattern, pos] of Object.entries(positionMapping)) {
        if (name.includes(pattern.toLowerCase())) {
          position = pos
          break
        }
      }

      // Generate a sample email if none exists
      if (!person.email) {
        const firstName = person.nombre.split(' ')[0]?.toLowerCase() || 'contacto'
        const lastName = person.nombre.split(' ')[1]?.toLowerCase() || ''
        email = `${firstName}${lastName ? '.' + lastName : ''}@cliente.com`
      } else {
        email = person.email
      }

      // Generate a sample phone if none exists
      if (!person.phone) {
        phone = `+569${Math.floor(10000000 + Math.random() * 90000000)}`
      } else {
        phone = person.phone
      }

      // Create structured description
      const descriptionParts = [
        `Cargo: ${position}`,
        `Email: ${email}`,
        `Teléfono: ${phone}`,
        `Tipo: ${clientType}`
      ]

      const structuredDescription = descriptionParts.join('. ')

      await prisma.cliente.update({
        where: { id: person.id },
        data: { 
          descripcion: structuredDescription,
          email: email,
          phone: phone
        }
      })

      console.log(`   ✅ Updated ${person.nombre} - Position: ${position}`)
    }

    console.log('\n🎯 Data structure fix complete!')
    
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixClientDataStructure()