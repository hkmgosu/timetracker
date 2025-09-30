// Simulate the mapping logic from company edit page

type Currency = "UF" | "CLP" | "USD"

interface CompanyFormData {
  name: string
  industry: string
  email: string
  phone: string
  website: string
  address: string
  description: string
  status: "Activo" | "Inactivo"
  clientType: string
  contactPeopleIds: string[]
  assignedTeamIds: number[]
  rut?: string
  clientCommitment?: string
  currency?: Currency
  hourlyRate?: number
  isIndefiniteContract?: boolean
  contractEndDate?: string
}

// Simulate API response (based on debug output)
const mockApiResponse = {
  id: "6524519f-d531-4f21-96c8-b6cc57e2e05e",
  name: "Terrenito",
  legalName: "Terrenito",
  rut: "775983019",
  description: "Terrenito es una empresa del sector inmobiliaria y cliente recurrente de GUX. Ha trabajado en proyectos como Diseño y desarrollo de marketplace.",
  status: "Activo",
  email: null,
  phone: null,
  website: null,
  address: null,
  industry: "Inmobiliaria",
  currency: "CLP",
  hourlyRate: 0,
  contractType: null,
  contractEndDate: "",
  isIndefiniteContract: false,
  clientCommitment: null,
  clientType: "Recurrente",
  logoUrl: "https://sicruxstartups.blob.core.windows.net/sicrux-team-web/1725888430664-logo.svg.png",
  contacts: [],
  contactCount: 0,
  assignedTeams: undefined, // This field might not exist in API response
}

console.log('🔍 Testing company form mapping...')
console.log('📥 Mock API response:', mockApiResponse)

// Apply the same mapping logic as in the edit page
const mappedData = {
  name: mockApiResponse.name ?? "",
  industry: mockApiResponse.industry ?? "",
  rut: mockApiResponse.rut ?? "",
  email: mockApiResponse.email ?? "",
  phone: mockApiResponse.phone ?? "",
  website: mockApiResponse.website ?? "",
  address: mockApiResponse.address ?? "",
  description: mockApiResponse.description ?? "",
  status: mockApiResponse.status ?? "Activo",
  clientType: mockApiResponse.clientType ?? "Recurrente",
  contactPeopleIds: (mockApiResponse.contacts ?? []).map((contact: any) => contact.id) ?? [],
  assignedTeamIds: (mockApiResponse.assignedTeams ?? []).map((team: any) => team.id) ?? [],
  // Usar datos reales de la base de datos
  clientCommitment: mockApiResponse.clientCommitment ?? "",
  currency: (mockApiResponse.currency as Currency) ?? "CLP",
  hourlyRate: mockApiResponse.hourlyRate ?? 0,
  isIndefiniteContract: mockApiResponse.isIndefiniteContract ?? (mockApiResponse.contractType === 'Indefinido'),
  contractEndDate: mockApiResponse.contractEndDate ?? "",
} as CompanyFormData

console.log('📤 Mapped form data:', mappedData)
console.log('✅ All required fields present:')

const requiredFields = ['name', 'industry', 'email', 'phone', 'website', 'address', 'description', 'status', 'clientType', 'contactPeopleIds', 'assignedTeamIds']
requiredFields.forEach(field => {
  const value = (mappedData as any)[field]
  const hasValue = value !== undefined && value !== null
  const isEmpty = Array.isArray(value) ? value.length === 0 : value === ""
  console.log(`  ${field}: ${hasValue ? '✅' : '❌'} (${typeof value} = ${JSON.stringify(value)}) ${isEmpty && hasValue ? '[EMPTY]' : ''}`)
})

console.log('\n📊 Summary:')
console.log(`- Total fields: ${Object.keys(mappedData).length}`)
console.log(`- Non-empty fields: ${Object.entries(mappedData).filter(([k, v]) => {
  if (Array.isArray(v)) return v.length > 0
  if (typeof v === 'string') return v !== ""
  return v !== null && v !== undefined
}).length}`)