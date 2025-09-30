import type { Meta, StoryObj } from '@storybook/react'
import { WeeklyHoursChart } from '@/components/reports/weekly-hours-chart'
import { useUser } from '@/contexts/user-context'

const meta: Meta<typeof WeeklyHoursChart> = {
  title: 'Reports/WeeklyHoursChart',
  component: WeeklyHoursChart,
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#0F172A' }
      ]
    }
  },
  decorators: [
    (Story) => (
      <div className="p-6 bg-slate-900 min-h-screen">
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof WeeklyHoursChart>

// Mock data for stories
const mockUsers = [
  { id: 'user-1', nombre: 'Admin', apellido: 'User', email: 'admin@gux.tech', rol: 'ADMIN' },
  { id: 'user-2', nombre: 'John', apellido: 'Doe', email: 'john@gux.tech', rol: 'MEMBER' },
  { id: 'user-3', nombre: 'Jane', apellido: 'Smith', email: 'jane@gux.tech', rol: 'LEADER' }
]

// Mock fetch globally for stories
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve(mockUsers)
  })
) as jest.Mock

export const AdminView: Story = {
  parameters: {
    mockData: [
      {
        url: '/api/users',
        method: 'GET',
        status: 200,
        response: mockUsers
      }
    ]
  },
  decorators: [
    (Story) => {
      // Mock admin user context
      jest.mock('@/contexts/user-context', () => ({
        useUser: () => ({
          role: 'ADMIN',
          user: {
            id: 'admin-1',
            nombre: 'Admin',
            apellido: 'User',
            email: 'admin@gux.tech'
          }
        })
      }))
      return <Story />
    }
  ]
}

export const MemberView: Story = {
  decorators: [
    (Story) => {
      // Mock member user context
      jest.mock('@/contexts/user-context', () => ({
        useUser: () => ({
          role: 'MEMBER',
          user: {
            id: 'member-1',
            nombre: 'Member',
            apellido: 'User',
            email: 'member@gux.tech'
          }
        })
      }))
      return <Story />
    }
  ]
}

export const LoadingState: Story = {
  decorators: [
    (Story) => {
      // Mock loading state
      global.fetch = jest.fn(() => 
        new Promise(resolve => setTimeout(resolve, 5000))
      ) as jest.Mock
      
      jest.mock('@/contexts/user-context', () => ({
        useUser: () => ({
          role: 'ADMIN',
          user: {
            id: 'admin-1',
            nombre: 'Admin',
            apellido: 'User'
          }
        })
      }))
      return <Story />
    }
  ]
}

export const ErrorState: Story = {
  parameters: {
    mockData: [
      {
        url: '/api/users',
        method: 'GET',
        status: 403,
        response: { error: 'Sin permisos para ver todos los usuarios' }
      }
    ]
  },
  decorators: [
    (Story) => {
      // Mock error state
      global.fetch = jest.fn(() =>
        Promise.resolve({
          ok: false,
          status: 403,
          json: () => Promise.resolve({ error: 'Sin permisos para ver todos los usuarios' })
        })
      ) as jest.Mock
      
      jest.mock('@/contexts/user-context', () => ({
        useUser: () => ({
          role: 'MEMBER',
          user: {
            id: 'member-1',
            nombre: 'Member',
            apellido: 'User'
          }
        })
      }))
      return <Story />
    }
  ]
}