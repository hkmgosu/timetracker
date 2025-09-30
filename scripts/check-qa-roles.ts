import { PrismaClient } from '@prisma/client'

const prismaQA = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL_QA || 'postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa'
    }
  }
})

async function checkQARoles() {
  try {
    console.log('Connecting to PostgreSQL QA database...')
    
    const usuarios = await prismaQA.usuario.findMany({
      where: { activo: true },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        rol: true,
        organizacion_id: true
      },
      orderBy: { email: 'asc' }
    })

    console.log('\n=== CURRENT USERS AND ROLES IN QA DATABASE ===')
    usuarios.forEach(user => {
      console.log(`Email: ${user.email} | Name: ${user.nombre} ${user.apellido} | Role: ${user.rol} | OrgId: ${user.organizacion_id}`)
    })

    console.log(`\nTotal users: ${usuarios.length}`)
    
  } catch (error) {
    console.error('Error connecting to QA database:', error)
  } finally {
    await prismaQA.$disconnect()
  }
}

checkQARoles()