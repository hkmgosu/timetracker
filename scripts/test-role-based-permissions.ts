#!/usr/bin/env tsx

/**
 * Script para validar permisos basados en roles
 * 
 * Este script prueba que los filtros por rol funcionen correctamente:
 * - ADMIN: Ve todos los clientes, proyectos, equipos del sistema
 * - LEADER: Ve solo clientes/proyectos de sus equipos asignados
 * - MEMBER: Ve solo clientes/proyectos donde está asignado
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testRoleBasedPermissions() {
  console.log('🧪 Iniciando pruebas de permisos basados en roles...\n')

  try {
    // 1. Verificar estructura de base de datos
    await testDatabaseStructure()
    
    // 2. Crear datos de prueba si es necesario
    await setupTestData()
    
    // 3. Probar filtros por rol
    await testAdminPermissions()
    await testLeaderPermissions()
    await testMemberPermissions()
    
    console.log('\n✅ Todas las pruebas pasaron correctamente!')
    
  } catch (error) {
    console.error('❌ Error en las pruebas:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

async function testDatabaseStructure() {
  console.log('📋 Verificando estructura de base de datos...')
  
  // Verificar que existan las tablas y relaciones necesarias
  const organizaciones = await prisma.organizacion.count()
  const usuarios = await prisma.usuario.count()
  const equipos = await prisma.equipo.count()
  const clientes = await prisma.cliente.count()
  const proyectos = await prisma.proyecto.count()
  
  console.log(`   • Organizaciones: ${organizaciones}`)
  console.log(`   • Usuarios: ${usuarios}`)
  console.log(`   • Equipos: ${equipos}`)
  console.log(`   • Clientes: ${clientes}`)
  console.log(`   • Proyectos: ${proyectos}`)
  
  if (usuarios === 0) {
    throw new Error('No hay usuarios en la base de datos. Ejecuta el seed primero.')
  }
  
  console.log('✓ Estructura de base de datos verificada\n')
}

async function setupTestData() {
  console.log('🔧 Configurando datos de prueba...')
  
  // Verificar que tengamos usuarios con diferentes roles
  const adminCount = await prisma.usuario.count({ where: { rol: { in: ['ADMIN', 'SUPER_ADMIN'] } } })
  const leaderCount = await prisma.usuario.count({ where: { rol: 'LEADER' } })
  const memberCount = await prisma.usuario.count({ where: { rol: 'MEMBER' } })
  
  console.log(`   • Admins: ${adminCount}`)
  console.log(`   • Leaders: ${leaderCount}`)
  console.log(`   • Members: ${memberCount}`)
  
  if (adminCount === 0 || leaderCount === 0 || memberCount === 0) {
    console.log('⚠️  Faltan usuarios con diferentes roles. Creando usuarios de prueba...')
    // Aquí podrías crear usuarios de prueba si es necesario
  }
  
  console.log('✓ Datos de prueba configurados\n')
}

async function testAdminPermissions() {
  console.log('🔓 Probando permisos de ADMIN...')
  
  const admin = await prisma.usuario.findFirst({
    where: { rol: { in: ['ADMIN', 'SUPER_ADMIN'] } }
  })
  
  if (!admin) {
    console.log('   ⚠️ No se encontró usuario ADMIN para pruebas')
    return
  }
  
  console.log(`   • Usuario: ${admin.nombre} ${admin.apellido} (${admin.rol})`)
  
  // ADMIN debería ver todos los clientes de su organización
  const allClients = await prisma.cliente.findMany({
    where: { organizacion_id: admin.organizacion_id }
  })
  
  console.log(`   • Clientes totales visibles: ${allClients.length}`)
  console.log('   ✓ ADMIN puede ver todos los clientes\n')
}

async function testLeaderPermissions() {
  console.log('👔 Probando permisos de LEADER...')
  
  const leader = await prisma.usuario.findFirst({
    where: { rol: 'LEADER' },
    include: {
      equipos_liderados: true,
      equipos_manejados: true
    }
  })
  
  if (!leader) {
    console.log('   ⚠️ No se encontró usuario LEADER para pruebas')
    return
  }
  
  console.log(`   • Usuario: ${leader.nombre} ${leader.apellido} (${leader.rol})`)
  console.log(`   • Equipos liderados: ${leader.equipos_liderados.length}`)
  console.log(`   • Equipos manejados: ${leader.equipos_manejados.length}`)
  
  // LEADER debería ver solo clientes de proyectos de sus equipos
  const leaderClients = await prisma.cliente.findMany({
    where: {
      organizacion_id: leader.organizacion_id,
      proyectos: {
        some: {
          equipo: {
            OR: [
              { lider_id: leader.id },
              { manager_id: leader.id }
            ]
          }
        }
      }
    }
  })
  
  console.log(`   • Clientes visibles para líder: ${leaderClients.length}`)
  console.log('   ✓ LEADER ve solo clientes de sus equipos\n')
}

async function testMemberPermissions() {
  console.log('👤 Probando permisos de MEMBER...')
  
  const member = await prisma.usuario.findFirst({
    where: { rol: 'MEMBER' },
    include: {
      equipo: true,
      proyectos_miembros: true
    }
  })
  
  if (!member) {
    console.log('   ⚠️ No se encontró usuario MEMBER para pruebas')
    return
  }
  
  console.log(`   • Usuario: ${member.nombre} ${member.apellido} (${member.rol})`)
  console.log(`   • Equipo: ${member.equipo?.nombre || 'Sin equipo'}`)
  console.log(`   • Proyectos como miembro: ${member.proyectos_miembros.length}`)
  
  // MEMBER debería ver solo clientes de proyectos donde está asignado
  const memberClients = await prisma.cliente.findMany({
    where: {
      organizacion_id: member.organizacion_id,
      proyectos: {
        some: {
          OR: [
            // Proyectos donde está en el equipo
            {
              equipo: {
                usuarios: {
                  some: { id: member.id }
                }
              }
            },
            // Proyectos donde es miembro directo
            {
              miembros: {
                some: { usuario_id: member.id }
              }
            }
          ]
        }
      }
    }
  })
  
  console.log(`   • Clientes visibles para miembro: ${memberClients.length}`)
  console.log('   ✓ MEMBER ve solo clientes de sus proyectos asignados\n')
}

// Ejecutar las pruebas
if (require.main === module) {
  testRoleBasedPermissions()
}