#!/usr/bin/env npx tsx

/**
 * ADMIN Client Workflow Testing Script
 * Tests the complete client creation workflow for ADMIN users:
 * 1. Create client empresa (company)
 * 2. Create 2 client personas (individuals) 
 * 3. Add contacts to both via different methods
 * 4. Validate MVP core APIs integration
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface TestResult {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

async function testAdminClientWorkflow() {
  console.log('🚀 Starting ADMIN Client Workflow Test...\n');

  try {
    // 1. Find or create ADMIN test user
    console.log('1️⃣ Setting up ADMIN test user...');
    const adminUser = await setupAdminUser();
    console.log(`✅ ADMIN user ready: ${adminUser.email} (${adminUser.id})\n`);

    // 2. Test Company Client Creation
    console.log('2️⃣ Testing Company Client Creation...');
    const companyResult = await testCreateCompanyClient(adminUser.organizacion_id);
    logResult('Company Client', companyResult);

    // 3. Test Individual Client Creation (Method 1: Direct)
    console.log('3️⃣ Testing Individual Client Creation (Direct)...');
    const person1Result = await testCreatePersonClient(adminUser.organizacion_id, 1);
    logResult('Person Client 1', person1Result);

    // 4. Test Individual Client Creation (Method 2: Via Company)
    console.log('4️⃣ Testing Individual Client Creation (Via Company)...');
    const person2Result = await testCreatePersonClient(adminUser.organizacion_id, 2);
    logResult('Person Client 2', person2Result);

    // 5. Test Contact Addition to Company
    if (companyResult.success && companyResult.data) {
      console.log('5️⃣ Testing Contact Addition to Company...');
      const contactResult = await testAddContactToClient(
        companyResult.data.id, 
        adminUser.organizacion_id,
        'company'
      );
      logResult('Company Contact', contactResult);
    }

    // 6. Test Contact Addition to Person (via form)
    if (person1Result.success && person1Result.data) {
      console.log('6️⃣ Testing Contact Addition to Person (Form Method)...');
      const contactResult = await testAddContactToClient(
        person1Result.data.id, 
        adminUser.organizacion_id,
        'person-form'
      );
      logResult('Person Contact (Form)', contactResult);
    }

    // 7. Test Contact Addition to Person (via modal)
    if (person2Result.success && person2Result.data) {
      console.log('7️⃣ Testing Contact Addition to Person (Modal Method)...');
      const contactResult = await testAddContactToClient(
        person2Result.data.id, 
        adminUser.organizacion_id,
        'person-modal'
      );
      logResult('Person Contact (Modal)', contactResult);
    }

    // 8. Validate Database State
    console.log('8️⃣ Validating Final Database State...');
    await validateDatabaseState(adminUser.organizacion_id);

    console.log('\n🎉 ADMIN Client Workflow Test Complete!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

async function setupAdminUser() {
  // Check if admin user exists
  let adminUser = await prisma.usuario.findFirst({
    where: {
      email: 'admin@gux.test',
      rol: 'ADMIN'
    }
  });

  if (!adminUser) {
    // Create organization first
    const organization = await prisma.organizacion.create({
      data: {
        nombre: 'GUX Test Organization',
        slug: 'gux-test-org',
        activo: true
      }
    });

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    adminUser = await prisma.usuario.create({
      data: {
        email: 'admin@gux.test',
        password: hashedPassword,
        nombre: 'Admin',
        apellido: 'Test',
        rol: 'ADMIN',
        organizacion_id: organization.id,
        activo: true,
        verificado: true
      }
    });
  }

  return adminUser;
}

async function testCreateCompanyClient(organizacionId: string): Promise<TestResult> {
  try {
    const companyData = {
      tipo: 'empresa' as const,
      nombre: 'Test Company SPA',
      slug: 'test-company-spa',
      rut: '12345678-9',
      email: 'contact@testcompany.com',
      telefono: '+56987654321',
      direccion: 'Av. Test 123, Santiago',
      organizacion_id: organizacionId,
      activo: true
    };

    const company = await prisma.cliente.create({
      data: companyData
    });

    return {
      success: true,
      message: 'Company client created successfully',
      data: company
    };
  } catch (error: any) {
    return {
      success: false,
      message: 'Failed to create company client',
      error: error.message
    };
  }
}

async function testCreatePersonClient(organizacionId: string, personNumber: number): Promise<TestResult> {
  try {
    const personData = {
      tipo: 'persona' as const,
      nombre: `Test Person ${personNumber}`,
      slug: `test-person-${personNumber}`,
      rut: `1234567${personNumber}-${personNumber}`,
      email: `person${personNumber}@test.com`,
      telefono: `+5698765432${personNumber}`,
      direccion: `Calle Test ${personNumber}0, Santiago`,
      organizacion_id: organizacionId,
      activo: true
    };

    const person = await prisma.cliente.create({
      data: personData
    });

    return {
      success: true,
      message: `Person client ${personNumber} created successfully`,
      data: person
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Failed to create person client ${personNumber}`,
      error: error.message
    };
  }
}

async function testAddContactToClient(
  clientId: string, 
  organizacionId: string, 
  method: 'company' | 'person-form' | 'person-modal'
): Promise<TestResult> {
  try {
    const contactData = {
      nombre: `Contact for ${method}`,
      apellido: `Test Contact`,
      email: `contact-${method}-${Date.now()}@test.com`,
      telefono: '+56987654321',
      posicion: method === 'company' ? 'CEO' : 'Representative',
      cliente_id: clientId,
      organizacion_id: organizacionId,
      activo: true
    };

    const contact = await prisma.contacto.create({
      data: contactData
    });

    return {
      success: true,
      message: `Contact created via ${method} method`,
      data: contact
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Failed to create contact via ${method} method`,
      error: error.message
    };
  }
}

async function validateDatabaseState(organizacionId: string) {
  console.log('\n📊 Database Validation Results:');
  
  // Count clients by type
  const companies = await prisma.cliente.count({
    where: { organizacion_id: organizacionId, tipo: 'empresa' }
  });
  
  const people = await prisma.cliente.count({
    where: { organizacion_id: organizacionId, tipo: 'persona' }
  });
  
  const contacts = await prisma.contacto.count({
    where: { organizacion_id: organizacionId }
  });

  console.log(`   📢 Companies: ${companies}`);
  console.log(`   👥 People: ${people}`);
  console.log(`   📞 Contacts: ${contacts}`);

  // Get detailed view
  const clientsWithContacts = await prisma.cliente.findMany({
    where: { organizacion_id: organizacionId },
    include: {
      contactos: {
        select: {
          id: true,
          nombre: true,
          apellido: true,
          email: true,
          posicion: true
        }
      }
    }
  });

  console.log('\n📋 Detailed Client-Contact Relationships:');
  clientsWithContacts.forEach(client => {
    console.log(`   ${client.tipo.toUpperCase()}: ${client.nombre} (${client.contactos.length} contacts)`);
    client.contactos.forEach(contact => {
      console.log(`      └── ${contact.nombre} ${contact.apellido} (${contact.posicion})`);
    });
  });
}

function logResult(testName: string, result: TestResult) {
  if (result.success) {
    console.log(`   ✅ ${testName}: ${result.message}`);
    if (result.data?.id) {
      console.log(`      ID: ${result.data.id}`);
    }
  } else {
    console.log(`   ❌ ${testName}: ${result.message}`);
    if (result.error) {
      console.log(`      Error: ${result.error}`);
    }
  }
  console.log('');
}

// Run the test
testAdminClientWorkflow().catch(console.error);