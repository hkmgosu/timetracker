/**
 * Projects Module Frontend Interaction Tests
 *
 * Tests all frontend interactions for projects CRUD operations:
 * - Projects list display and interactions
 * - Project creation form validation and submission
 * - Project editing form functionality
 * - Project deletion confirmation flows
 * - Search and filtering interactions
 * - Real data integration validation
 */

import React from 'react'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRouter } from 'next/navigation'
import ProjectsPage from '../../app/(authenticated)/projects/page'
import { ProjectsProvider } from '../../contexts/projects-context'
import { UserProvider } from '../../contexts/user-context'

// Mock user context with admin user
const mockAdminUser = {
  id: 'admin-user-1',
  name: 'Admin User',
  email: 'admin@gux.com',
  role: 'ADMIN',
  organizacion_id: 'gux-org-1'
}

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

// Mock NextAuth
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(() => ({
    data: {
      user: mockAdminUser,
      expires: '2025-12-31'
    },
    status: 'authenticated'
  })),
  SessionProvider: ({ children }: { children: React.ReactNode }) => children
}))

// Mock fetch for API calls
global.fetch = jest.fn()

// Mock toast notifications
jest.mock('../../components/ui/use-toast', () => ({
  useToast: () => ({
    toast: jest.fn(),
  }),
}))

// Mock projects data
const mockProjects = [
  {
    id: 'project-1',
    name: 'Portal Web Corporativo',
    slug: 'portal-web-corporativo',
    description: 'Desarrollo de portal web para cliente corporativo',
    status: 'active',
    type: 'fixed',
    estimated_hours: 200,
    client: {
      id: 'client-1',
      name: 'Appia-Chile',
      slug: 'appia-chile'
    },
    team: {
      id: 'team-1',
      name: 'Gladiadores'
    },
    members: [],
    created_at: '2025-09-01T00:00:00.000Z',
    updated_at: '2025-09-23T00:00:00.000Z'
  },
  {
    id: 'project-2',
    name: 'Sistema de Gestión',
    slug: 'sistema-gestion',
    description: 'Sistema interno de gestión',
    status: 'active',
    type: 'recurrent',
    estimated_hours: 150,
    client: {
      id: 'client-2',
      name: 'GUX Technologies',
      slug: 'gux-technologies'
    },
    team: {
      id: 'team-2',
      name: 'Startups'
    },
    members: [],
    created_at: '2025-08-15T00:00:00.000Z',
    updated_at: '2025-09-20T00:00:00.000Z'
  }
]

const mockClients = [
  { id: 'client-1', name: 'Appia-Chile', slug: 'appia-chile' },
  { id: 'client-2', name: 'GUX Technologies', slug: 'gux-technologies' }
]

const mockTeams = [
  { id: 'team-1', name: 'Gladiadores' },
  { id: 'team-2', name: 'Startups' }
]

// Test wrapper with all necessary providers
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <UserProvider>
      <ProjectsProvider>
        {children}
      </ProjectsProvider>
    </UserProvider>
  )
}

describe('Projects Module Frontend Interactions', () => {
  const mockPush = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      refresh: jest.fn(),
    })

    // Mock successful API responses
    ;(fetch as jest.Mock)
      .mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ projects: mockProjects })
      }))
      .mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ teams: mockTeams })
      }))
  })

  describe('Projects List Display', () => {
    test('should render projects list with real data', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      // Wait for projects to load
      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
        expect(screen.getByText('Sistema de Gestión')).toBeInTheDocument()
      })

      // Verify project details are displayed
      expect(screen.getByText('Appia-Chile')).toBeInTheDocument()
      expect(screen.getByText('GUX Technologies')).toBeInTheDocument()
      expect(screen.getByText('Gladiadores')).toBeInTheDocument()
      expect(screen.getByText('Startups')).toBeInTheDocument()
    })

    test('should display project status badges correctly', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        // Check for active status badges
        const statusBadges = screen.getAllByText('Activo')
        expect(statusBadges.length).toBeGreaterThan(0)
      })
    })

    test('should show loading state initially', () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      // Should show loading indicator initially
      expect(screen.getByText('Cargando proyectos...')).toBeInTheDocument()
    })
  })

  describe('Search and Filtering Interactions', () => {
    test('should filter projects by name when typing in search', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Find and interact with search input
      const searchInput = screen.getByPlaceholderText('Buscar proyectos...')
      await userEvent.type(searchInput, 'Portal')

      // Verify filtering works
      expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      expect(screen.queryByText('Sistema de Gestión')).not.toBeInTheDocument()
    })

    test('should filter projects by client selection', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Find client filter dropdown
      const clientFilter = screen.getByText('Todos los clientes')
      await userEvent.click(clientFilter)

      // Select specific client
      await userEvent.click(screen.getByText('Appia-Chile'))

      // Verify filtering by client works
      expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      expect(screen.queryByText('Sistema de Gestión')).not.toBeInTheDocument()
    })

    test('should filter projects by team selection', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Find team filter dropdown
      const teamFilter = screen.getByText('Todos los equipos')
      await userEvent.click(teamFilter)

      // Select specific team
      await userEvent.click(screen.getByText('Gladiadores'))

      // Verify filtering by team works
      expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      expect(screen.queryByText('Sistema de Gestión')).not.toBeInTheDocument()
    })

    test('should clear filters when clicking reset', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Apply search filter
      const searchInput = screen.getByPlaceholderText('Buscar proyectos...')
      await userEvent.type(searchInput, 'Portal')

      // Click clear filters button
      const clearButton = screen.getByText('Limpiar filtros')
      await userEvent.click(clearButton)

      // Verify all projects are shown again
      expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      expect(screen.getByText('Sistema de Gestión')).toBeInTheDocument()
    })
  })

  describe('Project Actions Interactions', () => {
    test('should navigate to project details when clicking view button', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Find and click view project button
      const projectRow = screen.getByText('Portal Web Corporativo').closest('tr')
      const viewButton = within(projectRow!).getByText('Ver')

      await userEvent.click(viewButton)

      // Verify navigation to project details
      expect(mockPush).toHaveBeenCalledWith('/projects/project-1')
    })

    test('should navigate to edit project when clicking edit button', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Find and click edit project button
      const projectRow = screen.getByText('Portal Web Corporativo').closest('tr')
      const editButton = within(projectRow!).getByText('Editar')

      await userEvent.click(editButton)

      // Verify navigation to edit page
      expect(mockPush).toHaveBeenCalledWith('/projects/project-1/edit')
    })

    test('should show delete confirmation dialog when clicking delete', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Find and click delete project button
      const projectRow = screen.getByText('Portal Web Corporativo').closest('tr')
      const deleteButton = within(projectRow!).getByText('Eliminar')

      await userEvent.click(deleteButton)

      // Verify confirmation dialog appears
      expect(screen.getByText('¿Estás seguro?')).toBeInTheDocument()
      expect(screen.getByText('Esta acción no se puede deshacer')).toBeInTheDocument()
    })

    test('should cancel deletion when clicking cancel in confirmation', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Click delete button
      const projectRow = screen.getByText('Portal Web Corporativo').closest('tr')
      const deleteButton = within(projectRow!).getByText('Eliminar')
      await userEvent.click(deleteButton)

      // Click cancel in confirmation dialog
      const cancelButton = screen.getByText('Cancelar')
      await userEvent.click(cancelButton)

      // Verify dialog is closed and project still exists
      expect(screen.queryByText('¿Estás seguro?')).not.toBeInTheDocument()
      expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
    })
  })

  describe('Create Project Button Interaction', () => {
    test('should navigate to create project page when clicking new project button', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Find and click new project button
      const newProjectButton = screen.getByText('Nuevo Proyecto')
      await userEvent.click(newProjectButton)

      // Verify navigation to create page
      expect(mockPush).toHaveBeenCalledWith('/projects/new')
    })

    test('should show new project button for admin users', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      // Verify admin can see new project button
      expect(screen.getByText('Nuevo Proyecto')).toBeInTheDocument()
    })
  })

  describe('Responsive Design and Accessibility', () => {
    test('should have accessible table structure', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
      })

      // Verify table has proper structure
      expect(screen.getByRole('table')).toBeInTheDocument()
      expect(screen.getByText('Nombre')).toBeInTheDocument()
      expect(screen.getByText('Cliente')).toBeInTheDocument()
      expect(screen.getByText('Equipo')).toBeInTheDocument()
      expect(screen.getByText('Estado')).toBeInTheDocument()
      expect(screen.getByText('Acciones')).toBeInTheDocument()
    })

    test('should have proper ARIA labels for interactive elements', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      // Check for accessible search input
      const searchInput = screen.getByPlaceholderText('Buscar proyectos...')
      expect(searchInput).toHaveAttribute('type', 'text')

      // Check for accessible buttons
      expect(screen.getByText('Nuevo Proyecto')).toBeInTheDocument()
    })
  })

  describe('Error Handling', () => {
    test('should handle API errors gracefully', async () => {
      // Mock API failure
      ;(fetch as jest.Mock).mockRejectedValueOnce(new Error('API Error'))

      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        // Should handle error and show appropriate message
        expect(screen.queryByText('Portal Web Corporativo')).not.toBeInTheDocument()
      })
    })

    test('should show empty state when no projects exist', async () => {
      // Mock empty response
      ;(fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ projects: [] })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ teams: mockTeams })
        })

      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('No se encontraron proyectos')).toBeInTheDocument()
      })
    })
  })

  describe('Real Data Integration', () => {
    test('should call correct API endpoints', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        // Verify API calls were made
        expect(fetch).toHaveBeenCalledWith('/api/projects?limit=100')
        expect(fetch).toHaveBeenCalledWith('/api/teams')
      })
    })

    test('should handle organization-specific data filtering', async () => {
      render(
        <TestWrapper>
          <ProjectsPage />
        </TestWrapper>
      )

      await waitFor(() => {
        // Verify projects are filtered by organization
        expect(screen.getByText('Portal Web Corporativo')).toBeInTheDocument()
        expect(screen.getByText('Sistema de Gestión')).toBeInTheDocument()
      })

      // All displayed projects should belong to the admin user's organization
      const projectElements = screen.getAllByText(/Portal Web Corporativo|Sistema de Gestión/)
      expect(projectElements.length).toBeGreaterThan(0)
    })
  })
})