import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import {
  Shield,
  Search,
  Activity,
  PlusCircle,
  Edit3,
  Trash2,
} from "lucide-react";

export const AuditView: React.FC = () => {
  const { auditLogs } = useSchoolDatabase();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedModule, setSelectedModule] = useState("");
  const [selectedAction, setSelectedAction] = useState("");

  const totalLogs = auditLogs.length;
  const createsCount = auditLogs.filter((l) => l.action === "CREAR" || l.action === "MATRÍCULA").length;
  const updatesCount = auditLogs.filter(
    (l) => l.action === "EDITAR" || l.action === "ASISTENCIA" || l.action === "CALIFICACIÓN"
  ).length;
  const deletesCount = auditLogs.filter((l) => l.action === "ELIMINAR").length;

  const filteredLogs = auditLogs.filter((log) => {
    const q = searchTerm.toLowerCase();
    const matchQ =
      !q ||
      log.description.toLowerCase().includes(q) ||
      log.userName.toLowerCase().includes(q) ||
      log.module.toLowerCase().includes(q);

    const matchMod = !selectedModule || log.module === selectedModule;
    const matchAct = !selectedAction || log.action === selectedAction;

    return matchQ && matchMod && matchAct;
  });

  return (
    <div id="audit-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#1890ff]" /> Registro de Auditoría y Trazabilidad
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitoreo en tiempo real de operaciones, modificaciones y eventos de seguridad en la base de datos.
          </p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Eventos</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{totalLogs}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Creaciones / Matrículas</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{createsCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <PlusCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Modificaciones / Registros</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{updatesCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Edit3 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Eliminaciones</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">{deletesCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <Trash2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por usuario o detalle..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          />
        </div>

        <div>
          <select
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todos los Módulos</option>
            <option value="Alumnos">Alumnos</option>
            <option value="Docentes">Docentes</option>
            <option value="Padres">Padres</option>
            <option value="Matrícula">Matrícula</option>
            <option value="Asistencia">Asistencia</option>
            <option value="Calificaciones">Calificaciones</option>
            <option value="Justificaciones">Justificaciones</option>
            <option value="Horarios">Horarios</option>
            <option value="Institución">Institución</option>
            <option value="Tesorería">Tesorería</option>
            <option value="Admisiones">Admisiones</option>
            <option value="RRHH">RRHH</option>
            <option value="Logística">Logística</option>
            <option value="Bienestar">Bienestar</option>
            <option value="SIAGIE">SIAGIE</option>
          </select>
        </div>

        <div>
          <select
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todas las Acciones</option>
            <option value="CREAR">CREAR (Creación)</option>
            <option value="EDITAR">EDITAR (Actualización)</option>
            <option value="ELIMINAR">ELIMINAR (Eliminación)</option>
            <option value="MATRÍCULA">MATRÍCULA</option>
            <option value="ASISTENCIA">ASISTENCIA</option>
            <option value="CALIFICACIÓN">CALIFICACIÓN</option>
            <option value="ACCESO">ACCESO</option>
            <option value="EXPORTAR">EXPORTAR</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Fecha y Hora</th>
                <th className="px-4 py-3.5">Usuario Responsable</th>
                <th className="px-4 py-3.5">Módulo</th>
                <th className="px-4 py-3.5">Acción</th>
                <th className="px-5 py-3.5">Descripción de la Operación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400 text-xs">
                    No se encontraron registros de auditoría con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3 font-mono text-[11px] text-slate-500">{log.timestamp}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{log.userName}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold text-[10px]">
                        {log.module}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                          log.action === "CREAR" || log.action === "MATRÍCULA"
                            ? "bg-emerald-100 text-emerald-800"
                            : log.action === "EDITAR" || log.action === "ASISTENCIA" || log.action === "CALIFICACIÓN"
                            ? "bg-blue-100 text-blue-800"
                            : log.action === "ELIMINAR"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600 font-medium">{log.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
