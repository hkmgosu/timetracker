import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkClientes() {
  const incorrectCompanies = await prisma.cliente.findMany({
    where: {
      OR: [
        { razon_social: { not: null } },
        { rut: { not: null } },
        { descripcion: { contains: 'empresa', mode: 'insensitive' } },
        { descripcion: { contains: 'corporacion', mode: 'insensitive' } },
        { descripcion: { contains: 's.a.', mode: 'insensitive' } },
        { descripcion: { contains: 'ltda', mode: 'insensitive' } },
      ]
    },
    select: {
      id: true,
      nombre: true,
      razon_social: true,
      rut: true,
      descripcion: true
    }
  });
  
  console.log('Clientes que aparecen como empresas:');
  incorrectCompanies.forEach(c => {
    console.log(`- ${c.nombre} | Razón: ${c.razon_social || 'null'} | RUT: ${c.rut || 'null'} | Desc: ${c.descripcion || 'null'}`);
  });
  
  // Ver cuáles parecen ser personas mal clasificadas
  const suspectPersons = incorrectCompanies.filter(c => {
    const name = c.nombre.toLowerCase();
    // Si el nombre parece ser de persona (tiene espacio y no contiene palabras de empresa)
    const hasSpace = name.includes(' ');
    const noCompanyWords = !name.includes('ltda') && 
           !name.includes('s.a') && 
           !name.includes('spa') &&
           !name.includes('corp') &&
           !name.includes('inc');
    const noCompanyData = !c.razon_social && !c.rut;
    
    return hasSpace && noCompanyWords && noCompanyData;
  });
  
  console.log('\nPosibles personas mal clasificadas como empresas:');
  suspectPersons.forEach(p => console.log(`- ${p.nombre} (ID: ${p.id})`));
  
  // Verificar cuántas personas reales hay
  const realPeople = await prisma.cliente.findMany({
    where: {
      razon_social: null,
      AND: [
        {
          OR: [
            { rut: null },
            {
              AND: [
                { NOT: { rut: { startsWith: '76' } } },
                { NOT: { rut: { startsWith: '77' } } },
                { NOT: { rut: { startsWith: '96' } } }
              ]
            }
          ]
        }
      ]
    },
    select: {
      id: true,
      nombre: true,
      descripcion: true
    }
  });
  
  console.log(`\nTotal de clientes tipo persona: ${realPeople.length}`);
  console.log('Primeras 5 personas:');
  realPeople.slice(0, 5).forEach(p => {
    console.log(`- ${p.nombre}`);
  });
}

checkClientes()
  .catch(console.error)
  .finally(() => prisma.$disconnect());