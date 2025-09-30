#!/usr/bin/env npx tsx

/**
 * Quick MVP Test - Use existing data to test MVP core APIs
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function quickMVPTest() {
  console.log('🚀 Quick MVP Core APIs Test...\n');

  try {
    // 1. Find ADMIN user and existing data
    const adminUser = await prisma.usuario.findFirst({
      where: { email: 'admin@gux.tech', rol: 'ADMIN' }
    });

    if (!adminUser) {
      throw new Error('ADMIN user not found');
    }

    console.log(`✅ ADMIN user: ${adminUser.email}`);

    // 2. Check existing clients
    const existingClient = await prisma.cliente.findFirst({
      where: { organizacion_id: adminUser.organizacion_id, activo: true }
    });

    console.log(`✅ Using existing client: ${existingClient?.nombre || 'None found'}`);

    // 3. Create/find team
    let testTeam = await prisma.equipo.findFirst({
      where: { 
        organizacion_id: adminUser.organizacion_id,
        nombre: 'MVP Test Team'
      }
    });

    if (!testTeam) {
      testTeam = await prisma.equipo.create({
        data: {
          nombre: 'MVP Test Team',
          descripcion: 'Team for MVP testing',
          lider_id: adminUser.id,
          organizacion_id: adminUser.organizacion_id,
          activo: true
        }
      });
    }
    console.log(`✅ Team ready: ${testTeam.nombre} (${testTeam.id})`);

    // 4. Create project if we have a client
    if (existingClient) {
      let testProject = await prisma.proyecto.findFirst({
        where: {
          nombre: 'MVP API Test Project',
          organizacion_id: adminUser.organizacion_id
        }
      });

      if (!testProject) {
        testProject = await prisma.proyecto.create({
          data: {
            nombre: 'MVP API Test Project',
            slug: 'mvp-api-test-project',
            descripcion: 'Testing MVP core APIs',
            estado: 'active',
            tipo: 'fixed',
            costo: 10000,
            valor_proyecto: 20000,
            moneda: 'CLP',
            horas_estimadas: 40,
            cliente_id: existingClient.id,
            equipo_id: testTeam.id,
            organizacion_id: adminUser.organizacion_id
          }
        });
      }
      console.log(`✅ Project ready: ${testProject.nombre} (${testProject.id})`);

      // 5. Add project member
      const existingMember = await prisma.proyectoMiembro.findFirst({
        where: {
          proyecto_id: testProject.id,
          usuario_id: adminUser.id
        }
      });

      if (!existingMember) {
        await prisma.proyectoMiembro.create({
          data: {
            proyecto_id: testProject.id,
            usuario_id: adminUser.id,
            rol_proyecto: 'PM',
            organizacion_id: adminUser.organizacion_id
          }
        });
      }
      console.log(`✅ Project member assigned`);

      // 6. Create task
      let testTask = await prisma.tarea.findFirst({
        where: {
          nombre: 'MVP Testing Task',
          proyecto_id: testProject.id
        }
      });

      if (!testTask) {
        testTask = await prisma.tarea.create({
          data: {
            nombre: 'MVP Testing Task',
            descripcion: 'Testing MVP functionality',
            estado: 'active',
            prioridad: 3,
            horas_estimadas: 8,
            facturable: true,
            propietario_id: adminUser.id,
            proyecto_id: testProject.id,
            equipo_id: testTeam.id,
            organizacion_id: adminUser.organizacion_id
          }
        });
      }
      console.log(`✅ Task ready: ${testTask.nombre} (${testTask.id})`);

      // 7. Create time entry
      const today = new Date().toISOString().split('T')[0];
      const existingTimeEntry = await prisma.registroHora.findFirst({
        where: {
          tarea_id: testTask.id,
          usuario_id: adminUser.id,
          fecha: new Date(today)
        }
      });

      if (!existingTimeEntry) {
        const testTimeEntry = await prisma.registroHora.create({
          data: {
            duracion: 3600, // 1 hour
            fecha: new Date(today),
            descripcion: 'MVP testing session',
            usuario_id: adminUser.id,
            tarea_id: testTask.id,
            proyecto_id: testProject.id,
            organizacion_id: adminUser.organizacion_id
          }
        });
        console.log(`✅ Time entry created: ${testTimeEntry.id} (1 hour)`);
      } else {
        console.log(`✅ Time entry exists: ${existingTimeEntry.id}`);
      }
    }

    // 8. Summary of test data
    console.log('\n📊 MVP Test Data Summary:');
    
    const projects = await prisma.proyecto.count({
      where: { organizacion_id: adminUser.organizacion_id }
    });
    
    const teams = await prisma.equipo.count({
      where: { organizacion_id: adminUser.organizacion_id, activo: true }
    });
    
    const tasks = await prisma.tarea.count({
      where: { organizacion_id: adminUser.organizacion_id, eliminado: false }
    });
    
    const timeEntries = await prisma.registroHora.count({
      where: { organizacion_id: adminUser.organizacion_id, eliminado: false }
    });

    console.log(`   📁 Projects: ${projects}`);
    console.log(`   👥 Teams: ${teams}`);
    console.log(`   📋 Tasks: ${tasks}`);
    console.log(`   ⏱️ Time Entries: ${timeEntries}`);

    console.log('\n🎯 Ready for MVP API testing!');
    console.log('   🌐 Server: http://localhost:3000');
    console.log('   👤 Login: admin@gux.tech');
    console.log('   🔧 Test MVP APIs via frontend or API calls');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

quickMVPTest().catch(console.error);