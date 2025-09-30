import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';

// GET /api/reports - Get aggregated report data for admin
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    // Only admins can access reports
    if (!['ADMIN', 'SUPER_ADMIN', 'LEADER'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para acceder a reportes' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const fecha_inicio = searchParams.get('fecha_inicio');
    const fecha_fin = searchParams.get('fecha_fin');
    const tipo_reporte = searchParams.get('tipo') || 'activity';
    const cliente_id = searchParams.get('cliente_id');
    const proyecto_id = searchParams.get('proyecto_id');
    const equipo_id = searchParams.get('equipo_id');

    // Base filters
    const baseWhere: any = {
      organizacion_id: user.organizacion_id,
      eliminado: false,
    };

    // Date filters
    if (fecha_inicio) {
      baseWhere.fecha = { ...baseWhere.fecha, gte: new Date(fecha_inicio) };
    }
    if (fecha_fin) {
      baseWhere.fecha = { ...baseWhere.fecha, lte: new Date(fecha_fin) };
    }

    if (cliente_id && cliente_id !== 'all') {
      baseWhere.proyecto = {
        cliente_id: cliente_id
      };
    }

    if (proyecto_id && proyecto_id !== 'all') {
      baseWhere.proyecto_id = proyecto_id;
    }

    if (equipo_id && equipo_id !== 'all') {
      baseWhere.usuario = {
        equipo_id: equipo_id
      };
    }

    // Leader restrictions
    if (user.role === 'LEADER') {
      baseWhere.usuario = {
        equipo: {
          OR: [
            { lider_id: user.id },
            { manager_id: user.id }
          ]
        }
      };
    }

    let reportData: any = {};

    switch (tipo_reporte) {
      case 'activity':
        // Get hours by activity type from tasks
        const activityDataRaw = await prisma.registroHora.findMany({
          where: baseWhere,
          select: {
            duracion: true,
            tarea: {
              select: {
                actividad_tipo: true
              }
            }
          }
        });

        // Aggregate by activity type
        const activityMap = new Map<string, number>();
        const activityColors = {
          'desarrollo': '#4A9BFF',
          'diseño': '#00E5C9', 
          'testing': '#9E77ED',
          'documentacion': '#F59E0B',
          'gestion': '#EC4899',
          'investigacion': '#10B981',
          'reunion': '#6366F1',
          'resolucion_incidentes': '#F97316',
          'garantia': '#8B5CF6'
        };

        const activityNames = {
          'desarrollo': 'Desarrollo',
          'diseño': 'Diseño',
          'testing': 'Testing', 
          'documentacion': 'Documentación',
          'gestion': 'Gestión',
          'investigacion': 'Investigación',
          'reunion': 'Reunión',
          'resolucion_incidentes': 'Resolución de incidentes',
          'garantia': 'Garantía'
        };

        activityDataRaw.forEach(entry => {
          const activityType = entry.tarea?.actividad_tipo || 'desarrollo'; // Default to desarrollo
          activityMap.set(activityType, (activityMap.get(activityType) || 0) + entry.duracion);
        });

        reportData.activityDistribution = Array.from(activityMap.entries())
          .map(([activityType, totalSeconds]) => ({
            name: activityNames[activityType as keyof typeof activityNames] || activityType,
            hours: Math.round(totalSeconds / 3600 * 100) / 100,
            color: activityColors[activityType as keyof typeof activityColors] || '#6B7280'
          }))
          .filter(item => item.hours > 0)
          .sort((a, b) => b.hours - a.hours);

        // Get weekly hours for the period
        const timeEntries = await prisma.registroHora.findMany({
          where: baseWhere,
          select: {
            fecha: true,
            duracion: true
          },
          orderBy: { fecha: 'asc' }
        });

        // Group by week
        const weeklyData = new Map<string, number>();
        timeEntries.forEach(entry => {
          const weekStart = getWeekStart(entry.fecha);
          const weekKey = weekStart.toISOString().split('T')[0];
          weeklyData.set(weekKey, (weeklyData.get(weekKey) || 0) + entry.duracion);
        });

        reportData.weeklyHours = Array.from(weeklyData.entries())
          .map(([week, seconds]) => ({
            week,
            hours: Math.round(seconds / 3600 * 100) / 100
          }))
          .sort((a, b) => a.week.localeCompare(b.week));

        break;

      case 'client':
        // Get hours by client and project
        const clientData = await prisma.registroHora.findMany({
          where: baseWhere,
          select: {
            duracion: true,
            proyecto: {
              select: {
                id: true,
                nombre: true,
                cliente: {
                  select: {
                    id: true,
                    nombre: true,
                    razon_social: true
                  }
                }
              }
            }
          }
        });

        // Aggregate by client and project
        const clientProjectMap = new Map<string, Map<string, number>>();
        
        clientData.forEach(entry => {
          if (entry.proyecto?.cliente) {
            const clientName = entry.proyecto.cliente.razon_social || entry.proyecto.cliente.nombre;
            const projectName = entry.proyecto.nombre;
            
            if (!clientProjectMap.has(clientName)) {
              clientProjectMap.set(clientName, new Map());
            }
            
            const projectMap = clientProjectMap.get(clientName)!;
            projectMap.set(
              projectName, 
              (projectMap.get(projectName) || 0) + entry.duracion
            );
          }
        });

        reportData.clientProjects = Array.from(clientProjectMap.entries()).map(([client, projects]) => ({
          client,
          projects: Array.from(projects.entries()).map(([project, seconds]) => ({
            project,
            hours: Math.round(seconds / 3600 * 100) / 100
          })).sort((a, b) => b.hours - a.hours),
          totalHours: Math.round(
            Array.from(projects.values()).reduce((sum, s) => sum + s, 0) / 3600 * 100
          ) / 100
        })).sort((a, b) => b.totalHours - a.totalHours);

        break;

      case 'team':
        // Get hours by team member
        const teamData = await prisma.registroHora.groupBy({
          by: ['usuario_id'],
          where: baseWhere,
          _sum: {
            duracion: true
          },
          _count: {
            id: true
          }
        });

        // Get user details
        const userIds = teamData.map(item => item.usuario_id);
        const users = await prisma.usuario.findMany({
          where: { id: { in: userIds } },
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
            equipo: {
              select: {
                nombre: true
              }
            }
          }
        });

        const userMap = new Map(users.map(u => [u.id, u]));

        reportData.teamMembers = teamData.map(item => {
          const user = userMap.get(item.usuario_id);
          return {
            id: item.usuario_id,
            name: user ? `${user.nombre} ${user.apellido}` : 'Usuario desconocido',
            email: user?.email || '',
            role: user?.rol || '',
            team: user?.equipo?.nombre || 'Sin equipo',
            totalHours: Math.round((item._sum.duracion || 0) / 3600 * 100) / 100,
            entries: item._count.id
          };
        }).sort((a, b) => b.totalHours - a.totalHours);

        break;

      case 'performance':
        // Get project performance data
        const projectPerformance = await prisma.proyecto.findMany({
          where: {
            organizacion_id: user.organizacion_id,
            eliminado: false,
            ...(cliente_id && cliente_id !== 'all' ? { cliente_id } : {}),
            ...(proyecto_id && proyecto_id !== 'all' ? { id: proyecto_id } : {})
          },
          select: {
            id: true,
            nombre: true,
            estado: true,
            fecha_inicio: true,
            fecha_fin: true,
            presupuesto: true,
            cliente: {
              select: {
                nombre: true,
                razon_social: true
              }
            },
            registrosHora: {
              where: baseWhere,
              select: {
                duracion: true,
                usuario: {
                  select: {
                    valor_hora: true
                  }
                }
              }
            },
            tareas: {
              where: { eliminado: false },
              select: {
                horas_estimadas: true
              }
            }
          }
        });

        reportData.projects = projectPerformance.map(project => {
          const totalSeconds = project.registrosHora.reduce((sum, r) => sum + r.duracion, 0);
          const totalHours = totalSeconds / 3600;
          const estimatedHours = project.tareas.reduce((sum, t) => sum + (t.horas_estimadas || 0), 0);
          
          // Calculate cost based on hourly rates
          const totalCost = project.registrosHora.reduce((sum, r) => {
            const hours = r.duracion / 3600;
            const rate = r.usuario?.valor_hora ? Number(r.usuario.valor_hora) : 0;
            return sum + (hours * rate);
          }, 0);

          return {
            id: project.id,
            name: project.nombre,
            client: project.cliente?.razon_social || project.cliente?.nombre || 'Sin cliente',
            status: project.estado,
            startDate: project.fecha_inicio,
            endDate: project.fecha_fin,
            budget: project.presupuesto ? Number(project.presupuesto) : 0,
            actualHours: Math.round(totalHours * 100) / 100,
            estimatedHours: Math.round(estimatedHours * 100) / 100,
            actualCost: Math.round(totalCost * 100) / 100,
            efficiency: estimatedHours > 0 ? Math.round((totalHours / estimatedHours) * 100) : null,
            entries: project.registrosHora.length
          };
        }).filter(p => p.actualHours > 0) // Only show projects with logged hours
          .sort((a, b) => b.actualHours - a.actualHours);

        break;

      default:
        return NextResponse.json(
          { error: 'Tipo de reporte inválido' },
          { status: 400 }
        );
    }

    // Add summary statistics
    const summary = await prisma.registroHora.aggregate({
      where: baseWhere,
      _sum: {
        duracion: true
      },
      _count: {
        id: true
      }
    });

    reportData.summary = {
      totalHours: Math.round((summary._sum.duracion || 0) / 3600 * 100) / 100,
      totalEntries: summary._count.id,
      reportType: tipo_reporte,
      filters: {
        fecha_inicio,
        fecha_fin,
        cliente_id,
        proyecto_id,
        equipo_id
      }
    };

    return NextResponse.json(reportData);

  } catch (error) {
    console.error('Error generating report:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// Helper function to get the start of the week (Monday)
function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}