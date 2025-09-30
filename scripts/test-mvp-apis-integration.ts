#!/usr/bin/env npx tsx

/**
 * MVP Core APIs Integration Test
 * Tests all MVP APIs with ADMIN user authentication
 * Simulates the complete workflow: Clients → Projects → Teams → Tasks → Time Entries
 */

import fetch from 'node-fetch';

interface APITestResult {
  endpoint: string;
  method: string;
  success: boolean;
  status: number;
  message: string;
  data?: any;
  error?: string;
}

class MVPAPITester {
  private baseURL = 'http://localhost:3000';
  private authCookie = '';
  private testData: any = {};

  async runFullTest() {
    console.log('🚀 Starting MVP Core APIs Integration Test...\n');

    try {
      // 1. Authenticate as ADMIN
      console.log('1️⃣ Authenticating as ADMIN user...');
      await this.authenticate();
      console.log('✅ Authentication successful\n');

      // 2. Test Clients APIs (prerequisite for projects)
      console.log('2️⃣ Testing Client APIs...');
      await this.testClientAPIs();

      // 3. Test Projects APIs
      console.log('3️⃣ Testing Projects APIs...');
      await this.testProjectAPIs();

      // 4. Test Teams APIs  
      console.log('4️⃣ Testing Teams APIs...');
      await this.testTeamAPIs();

      // 5. Test Tasks APIs
      console.log('5️⃣ Testing Tasks APIs...');
      await this.testTaskAPIs();

      // 6. Test Time Entries APIs
      console.log('6️⃣ Testing Time Entries APIs...');
      await this.testTimeEntryAPIs();

      console.log('\n🎉 MVP Core APIs Integration Test Complete!');
      
    } catch (error) {
      console.error('❌ Test failed:', error);
    }
  }

  async authenticate() {
    // First, get the login page to see if we need CSRF token
    const loginPageResponse = await fetch(`${this.baseURL}/login`);
    
    // Try to authenticate using the credentials that should exist from our setup script
    const loginResponse = await fetch(`${this.baseURL}/api/auth/callback/credentials`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@gux.test',
        password: 'admin123',
        redirect: false
      })
    });

    if (loginResponse.ok) {
      // Extract auth cookie from response
      const cookies = loginResponse.headers.get('set-cookie');
      if (cookies) {
        this.authCookie = cookies;
      }
    } else {
      throw new Error(`Authentication failed: ${loginResponse.status}`);
    }
  }

  async makeAuthenticatedRequest(
    endpoint: string, 
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET', 
    body?: any
  ): Promise<APITestResult> {
    try {
      const url = `${this.baseURL}${endpoint}`;
      const options: any = {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Cookie': this.authCookie
        }
      };

      if (body && method !== 'GET') {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(url, options);
      const responseData = await response.json().catch(() => null);

      return {
        endpoint,
        method,
        success: response.ok,
        status: response.status,
        message: response.ok ? 'Success' : `HTTP ${response.status}`,
        data: responseData
      };

    } catch (error: any) {
      return {
        endpoint,
        method,
        success: false,
        status: 0,
        message: 'Request failed',
        error: error.message
      };
    }
  }

  async testClientAPIs() {
    // Test GET /api/clients/companies
    const getCompanies = await this.makeAuthenticatedRequest('/api/clients/companies');
    this.logResult('Get Companies', getCompanies);

    // Test POST /api/clients/companies (create test company for projects)
    const createCompany = await this.makeAuthenticatedRequest('/api/clients/companies', 'POST', {
      nombre: 'Test Company for MVP',
      rut: '12345678-0',
      email: 'mvp@testcompany.com',
      telefono: '+56987654321'
    });
    this.logResult('Create Company', createCompany);
    
    if (createCompany.success) {
      this.testData.companyId = createCompany.data?.client?.id;
    }

    // Test GET /api/clients/people
    const getPeople = await this.makeAuthenticatedRequest('/api/clients/people');
    this.logResult('Get People', getPeople);

    console.log('');
  }

  async testProjectAPIs() {
    // Test GET /api/projects
    const getProjects = await this.makeAuthenticatedRequest('/api/projects');
    this.logResult('Get Projects', getProjects);

    // Test POST /api/projects (need a client for this)
    if (this.testData.companyId) {
      const createProject = await this.makeAuthenticatedRequest('/api/projects', 'POST', {
        nombre: 'MVP Test Project',
        descripcion: 'Testing MVP project creation',
        estado: 'active',
        tipo: 'fixed',
        cliente_id: this.testData.companyId,
        horas_estimadas: 100
      });
      this.logResult('Create Project', createProject);
      
      if (createProject.success) {
        this.testData.projectId = createProject.data?.project?.id;
        
        // Test GET /api/projects/[id]
        const getProject = await this.makeAuthenticatedRequest(`/api/projects/${this.testData.projectId}`);
        this.logResult('Get Project Details', getProject);
      }
    }

    console.log('');
  }

  async testTeamAPIs() {
    // Test GET /api/teams
    const getTeams = await this.makeAuthenticatedRequest('/api/teams');
    this.logResult('Get Teams', getTeams);

    // Test POST /api/teams
    const createTeam = await this.makeAuthenticatedRequest('/api/teams', 'POST', {
      nombre: 'MVP Test Team',
      descripcion: 'Testing MVP team creation'
    });
    this.logResult('Create Team', createTeam);
    
    if (createTeam.success) {
      this.testData.teamId = createTeam.data?.team?.id;
      
      // Test GET /api/teams/[id]
      const getTeam = await this.makeAuthenticatedRequest(`/api/teams/${this.testData.teamId}`);
      this.logResult('Get Team Details', getTeam);
      
      // Test GET /api/teams/[id]/members
      const getTeamMembers = await this.makeAuthenticatedRequest(`/api/teams/${this.testData.teamId}/members`);
      this.logResult('Get Team Members', getTeamMembers);
    }

    console.log('');
  }

  async testTaskAPIs() {
    // Test GET /api/tasks
    const getTasks = await this.makeAuthenticatedRequest('/api/tasks');
    this.logResult('Get Tasks', getTasks);

    // Test POST /api/tasks (need a project for this)
    if (this.testData.projectId) {
      const createTask = await this.makeAuthenticatedRequest('/api/tasks', 'POST', {
        nombre: 'MVP Test Task',
        descripcion: 'Testing MVP task creation',
        estado: 'active',
        prioridad: 3,
        horas_estimadas: 8,
        facturable: true,
        proyecto_id: this.testData.projectId
      });
      this.logResult('Create Task', createTask);
      
      if (createTask.success) {
        this.testData.taskId = createTask.data?.task?.id;
        
        // Test GET /api/tasks/[id]
        const getTask = await this.makeAuthenticatedRequest(`/api/tasks/${this.testData.taskId}`);
        this.logResult('Get Task Details', getTask);
      }
    }

    console.log('');
  }

  async testTimeEntryAPIs() {
    // Test GET /api/time-entries
    const getTimeEntries = await this.makeAuthenticatedRequest('/api/time-entries');
    this.logResult('Get Time Entries', getTimeEntries);

    // Test POST /api/time-entries (need task and project)
    if (this.testData.taskId && this.testData.projectId) {
      const createTimeEntry = await this.makeAuthenticatedRequest('/api/time-entries', 'POST', {
        duracion: 3600, // 1 hour in seconds
        fecha: new Date().toISOString().split('T')[0], // Today's date
        descripcion: 'MVP testing time entry',
        tarea_id: this.testData.taskId,
        proyecto_id: this.testData.projectId
      });
      this.logResult('Create Time Entry', createTimeEntry);
      
      if (createTimeEntry.success) {
        this.testData.timeEntryId = createTimeEntry.data?.time_entry?.id;
        
        // Test GET /api/time-entries/[id]
        const getTimeEntry = await this.makeAuthenticatedRequest(`/api/time-entries/${this.testData.timeEntryId}`);
        this.logResult('Get Time Entry Details', getTimeEntry);
      }
    }

    console.log('');
  }

  logResult(testName: string, result: APITestResult) {
    const icon = result.success ? '✅' : '❌';
    console.log(`   ${icon} ${testName}: ${result.message} (${result.status})`);
    
    if (!result.success && result.error) {
      console.log(`      Error: ${result.error}`);
    }
    
    if (result.success && result.data) {
      const keys = Object.keys(result.data);
      console.log(`      Response keys: [${keys.join(', ')}]`);
    }
  }
}

// Run the test
const tester = new MVPAPITester();
tester.runFullTest().catch(console.error);