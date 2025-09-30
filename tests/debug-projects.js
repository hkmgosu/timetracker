// Simple script to debug project data structure
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function debugProjects() {
    try {
        console.log('🔍 Checking projects in database...')

        // Get first 5 projects to see their structure
        const projects = await prisma.proyecto.findMany({
            take: 5,
            select: {
                id: true,
                nombre: true,
                estado: true,
                cliente: {
                    select: {
                        id: true,
                        nombre: true,
                        razon_social: true
                    }
                }
            }
        })

        console.log('\n📊 Project IDs and names:')
        projects.forEach((project, index) => {
            console.log(`${index + 1}. ID: ${project.id} | Name: ${project.nombre} | Client: ${project.cliente?.razon_social || project.cliente?.nombre}`)
            console.log(`   ID Type: ${typeof project.id} | Is UUID: ${/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(project.id)}`)
        })

        // Check if there are any projects with weird names that could be confused with IDs
        const suspiciousProjects = await prisma.proyecto.findMany({
            where: {
                OR: [
                    { nombre: { contains: 'project-' } },
                    { nombre: { contains: 'asdasd' } },
                    { nombre: { contains: 'asadsa' } }
                ]
            },
            select: {
                id: true,
                nombre: true
            }
        })

        if (suspiciousProjects.length > 0) {
            console.log('\n🚨 Found potentially problematic project names:')
            suspiciousProjects.forEach((project) => {
                console.log(`ID: ${project.id} | Name: ${project.nombre}`)
            })
        } else {
            console.log('\n✅ No projects with suspicious names found')
        }

    } catch (error) {
        console.error('❌ Error:', error)
    } finally {
        await prisma.$disconnect()
    }
}

debugProjects()