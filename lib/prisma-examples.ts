// Este es un archivo de ejemplo para probar las consultas con Prisma
// Puedes ejecutar estas consultas en tu aplicación

import { prisma } from './prisma';

// Ejemplo: Obtener todos los usuarios
async function getUsers() {
  const users = await prisma.usuario.findMany({
    include: {
      organizacion: true,
      equipo: true
    }
  });
  return users;
}

// Ejemplo: Obtener proyectos con relaciones
async function getProjects() {
  const projects = await prisma.proyecto.findMany({
    include: {
      cliente: true,
      equipo: true,
      organizacion: true,
      miembros: {
        include: {
          usuario: true
        }
      }
    }
  });
  return projects;
}

// Ejemplo: Crear un nuevo registro de horas
async function createTimeEntry(data: {
  duracion: number;
  fecha: Date;
  descripcion?: string;
  usuario_id: string;
  tarea_id: string;
  proyecto_id: string;
  organizacion_id: string;
}) {
  const timeEntry = await prisma.registroHora.create({
    data,
    include: {
      usuario: true,
      tarea: true,
      proyecto: true
    }
  });
  return timeEntry;
}

// Ejemplo: Obtener horas trabajadas por usuario en un rango de fechas
async function getTimeEntriesByUser(
  userId: string, 
  startDate: Date, 
  endDate: Date
) {
  const timeEntries = await prisma.registroHora.findMany({
    where: {
      usuario_id: userId,
      fecha: {
        gte: startDate,
        lte: endDate
      },
      eliminado: false
    },
    include: {
      tarea: true,
      proyecto: {
        include: {
          cliente: true
        }
      }
    },
    orderBy: {
      fecha: 'desc'
    }
  });
  return timeEntries;
}

// Ejemplo: Obtener estadísticas de un proyecto
async function getProjectStats(projectId: string) {
  const stats = await prisma.registroHora.aggregate({
    where: {
      proyecto_id: projectId,
      eliminado: false
    },
    _sum: {
      duracion: true
    },
    _count: {
      id: true
    }
  });
  
  const totalHours = stats._sum.duracion ? stats._sum.duracion / 3600 : 0; // convertir segundos a horas
  const totalEntries = stats._count.id;
  
  return {
    totalHours,
    totalEntries
  };
}

export {
  getUsers,
  getProjects,
  createTimeEntry,
  getTimeEntriesByUser,
  getProjectStats
};
