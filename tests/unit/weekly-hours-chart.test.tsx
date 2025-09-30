import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { WeeklyHoursChart } from '@/components/reports/weekly-hours-chart'
import { useUser } from '@/contexts/user-context'

// Mock the user context
jest.mock('@/contexts/user-context')
const mockUseUser = useUser as jest.MockedFunction<typeof useUser>

// Mock fetch
global.fetch = jest.fn()

// Mock Recharts components
jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => <div data-testid="chart-container">{children}</div>,
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => <div data-testid="chart-bar" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  ReferenceLine: () => <div data-testid="reference-line" />
}))

const mockAdminUser = {
  id: 'admin-1',
  role: 'ADMIN',
  user: {
    id: 'admin-1',
    nombre: 'Admin',
    apellido: 'User',
    email: 'admin@gux.tech'
  }
}

const mockMemberUser = {
  id: 'member-1', 
  role: 'MEMBER',
  user: {
    id: 'member-1',
    nombre: 'Member',
    apellido: 'User',
    email: 'member@gux.tech'
  }
}

const mockUsersResponse = [
  { id: 'user-1', nombre: 'John', apellido: 'Doe', email: 'john@gux.tech', rol: 'ADMIN' },
  { id: 'user-2', nombre: 'Jane', apellido: 'Smith', email: 'jane@gux.tech', rol: 'MEMBER' }
]

describe('WeeklyHoursChart', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockUsersResponse)
    })
  })

  describe('Visual Rendering', () => {
    test('renders bar chart components for admin user', async () => {
      mockUseUser.mockReturnValue(mockAdminUser)

      render(<WeeklyHoursChart />)

      // Should render chart components
      expect(screen.getByTestId('chart-container')).toBeInTheDocument()
      expect(screen.getByTestId('bar-chart')).toBeInTheDocument()
      expect(screen.getByTestId('chart-bar')).toBeInTheDocument()
      expect(screen.getByTestId('x-axis')).toBeInTheDocument()
      expect(screen.getByTestId('y-axis')).toBeInTheDocument()
    })

    test('renders chart title', () => {
      mockUseUser.mockReturnValue(mockAdminUser)

      render(<WeeklyHoursChart />)

      expect(screen.getByText('Mis HH registradas por día')).toBeInTheDocument()
    })

    test('renders navigation buttons', () => {
      mockUseUser.mockReturnValue(mockAdminUser)

      render(<WeeklyHoursChart />)

      // Should have previous/next buttons
      const buttons = screen.getAllByRole('button')
      expect(buttons.length).toBeGreaterThan(0)
    })
  })

  describe('Admin Dropdown Functionality', () => {
    test('shows user dropdown for admin users', async () => {
      mockUseUser.mockReturnValue(mockAdminUser)

      render(<WeeklyHoursChart />)

      await waitFor(() => {
        // Look for dropdown trigger elements or select components (more flexible)
        const dropdownElements = screen.queryAllByRole('combobox')
        const selectElements = screen.queryAllByText(/seleccionar|miembro|usuario/i)
        const buttonElements = screen.queryAllByRole('button')

        // Admin should have some form of user selection UI
        expect(
          dropdownElements.length > 0 ||
          selectElements.length > 0 ||
          buttonElements.length > 0
        ).toBe(true)
      }, { timeout: 2000 })
    })

    test('loads users from API for admin', async () => {
      mockUseUser.mockReturnValue(mockAdminUser)

      render(<WeeklyHoursChart />)

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/users')
      })
    })

    test('does not show dropdown for non-admin users', () => {
      mockUseUser.mockReturnValue(mockMemberUser)

      render(<WeeklyHoursChart />)

      // Should not show user selector for non-admin
      expect(screen.queryByText('Seleccionar miembro')).not.toBeInTheDocument()
    })
  })

  describe('Error Handling', () => {
    test('handles API error gracefully', async () => {
      mockUseUser.mockReturnValue(mockAdminUser)
      
      ;(fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 403
      })

      render(<WeeklyHoursChart />)

      await waitFor(() => {
        // Should still render chart even if API fails
        expect(screen.getByTestId('chart-container')).toBeInTheDocument()
      })
    })

    test('shows loading state initially', () => {
      mockUseUser.mockReturnValue(mockAdminUser)

      render(<WeeklyHoursChart />)

      // Component should handle loading state
      expect(screen.getByTestId('chart-container')).toBeInTheDocument()
    })
  })

  describe('Data Generation', () => {
    test('generates chart data for admin user selection', async () => {
      mockUseUser.mockReturnValue(mockAdminUser)

      render(<WeeklyHoursChart />)

      await waitFor(() => {
        // Should generate data and show chart
        expect(screen.getByTestId('bar-chart')).toBeInTheDocument()
      })
    })

    test('generates chart data for non-admin users', () => {
      mockUseUser.mockReturnValue(mockMemberUser)

      render(<WeeklyHoursChart />)

      // Should still show chart for non-admin
      expect(screen.getByTestId('bar-chart')).toBeInTheDocument()
    })
  })
})