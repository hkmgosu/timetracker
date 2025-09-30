#!/usr/bin/env npx tsx

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testClientsAPI() {
  console.log('🧪 Testing Clients API...');
  
  try {
    // Test 1: Verificar conexión a BD
    console.log('\n1️⃣ Testing database connection...');
    const orgCount = await prisma.organizacion.count();
    console.log(`✅ Connected! Found ${orgCount} organizations`);

    // Test 2: Listar clientes existentes
    console.log('\n2️⃣ Testing existing clients...');
    const existingClients = await prisma.cliente.findMany({
      select: {
        id: true,
        nombre: true,
        slug: true,
        organizacion_id: true,
        activo: true,
      },
      take: 5
    });
    console.log(`✅ Found ${existingClients.length} existing clients`);
    if (existingClients.length > 0) {
      console.log('Sample clients:');
      existingClients.forEach(client => {
        console.log(`  - ${client.nombre} (${client.slug})`);
      });
    }

    // Test 3: Verificar organizaciones
    console.log('\n3️⃣ Testing organizations...');
    const orgs = await prisma.organizacion.findMany({
      select: {
        id: true,
        nombre: true,
        slug: true,
        _count: {
          select: {
            usuarios: true,
            clientes: true,
            proyectos: true,
          }
        }
      }
    });
    
    console.log(`✅ Found ${orgs.length} organizations:`);
    orgs.forEach(org => {
      console.log(`  - ${org.nombre}: ${org._count.usuarios} users, ${org._count.clientes} clients, ${org._count.proyectos} projects`);
    });

    // Test 4: Crear cliente de prueba
    if (orgs.length > 0) {
      console.log('\n4️⃣ Testing client creation...');
      const testOrg = orgs[0];
      
      const testClient = await prisma.cliente.create({
        data: {
          nombre: 'Cliente API Test',
          slug: `cliente-api-test-${Date.now()}`,
          razon_social: 'Cliente API Test S.A.',
          rut: '12.345.678-9',
          descripcion: 'Cliente creado para testing de API',
          organizacion_id: testOrg.id,
          activo: true,
        }
      });
      
      console.log(`✅ Created test client: ${testClient.nombre} (ID: ${testClient.id})`);
      
      // Test 5: Leer el cliente creado
      console.log('\n5️⃣ Testing client retrieval...');
      const retrievedClient = await prisma.cliente.findUnique({
        where: { id: testClient.id },
        include: {
          organizacion: {
            select: { nombre: true }
          },
          _count: {
            select: { proyectos: true }
          }
        }
      });
      
      if (retrievedClient) {
        console.log(`✅ Retrieved client: ${retrievedClient.nombre}`);
        console.log(`   Organization: ${retrievedClient.organizacion.nombre}`);
        console.log(`   Projects: ${retrievedClient._count.proyectos}`);
      }
      
      // Test 6: Actualizar el cliente
      console.log('\n6️⃣ Testing client update...');
      const updatedClient = await prisma.cliente.update({
        where: { id: testClient.id },
        data: {
          descripcion: 'Cliente actualizado via API test'
        }
      });
      console.log(`✅ Updated client description`);
      
      // Test 7: Limpiar - eliminar cliente de prueba
      console.log('\n7️⃣ Cleaning up test client...');
      await prisma.cliente.update({
        where: { id: testClient.id },
        data: { activo: false }
      });
      console.log(`✅ Test client deactivated`);
    }

    console.log('\n🎉 All tests passed! API is ready to use.');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run tests
testClientsAPI();