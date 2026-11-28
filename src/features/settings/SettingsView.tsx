import React, { useState, useEffect } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  Settings,
  Building,
  Calendar,
  Save,
  CheckCircle2,
  Server,
  ShieldCheck,
} from "lucide-react";

export const SettingsView: React.FC = () => {
  const { institution, updateInstitution, academicPeriods } = useSchoolDatabase();
  const { canManageAcademics } = useAuth();
  const { showToast } = useToast();

  const [schoolForm, setSchoolForm] = useState({
    name: institution.name || "",
    modularCode: institution.modularCode || "",
    ugel: institution.ugel || "",
    address: institution.address || "",
    phone: institution.phone || "",
    email: institution.email || "",
    principalName: institution.principalName || "",
  });

  const [isSaving, setIsSaving] = useState(false);

  // Synchronize form when institution data updates
  useEffect(() => {
    setSchoolForm({
      name: institution.name || "",
      modularCode: institution.modularCode || "",
      ugel: institution.ugel || "",
      address: institution.address || "",
      phone: institution.phone || "",
      email: institution.email || "",
      principalName: institution.principalName || "",
    });
  }, [institution]);

  const handleSaveInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateInstitution(schoolForm);
      showToast("success", "Datos Institucionales Guardados", `Se guardaron los cambios para ${schoolForm.name || "la institución"}.`);
    } catch (err: any) {
      showToast("error", "Error al guardar", err.message || "No se pudo actualizar la institución.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="settings-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#1890ff]" /> Configuración Institucional del Sistema
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Parámetros de la institución educativa, directores y periodos académicos activos.
        </p>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Año Lectivo</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">2026</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Bimestre Activo</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">I Bimestre</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Estado del Sistema</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">Operativo</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Base de Datos</p>
            <p className="text-2xl font-bold text-slate-700 mt-1">v2.4 Pro</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
            <Server className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Institution Info Form */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Building className="w-4 h-4 text-[#1890ff]" /> Datos de la Institución Educativa
            </h3>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Membrete Oficial</span>
          </div>

          <form onSubmit={handleSaveInstitution} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nombre Institucional *
                </label>
                <input
                  type="text"
                  value={schoolForm.name}
                  onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Director(a) General *
                </label>
                <input
                  type="text"
                  value={schoolForm.principalName}
                  onChange={(e) => setSchoolForm({ ...schoolForm, principalName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Código Modular</label>
                <input
                  type="text"
                  value={schoolForm.modularCode}
                  onChange={(e) => setSchoolForm({ ...schoolForm, modularCode: e.target.value })}
                  placeholder="Ej: 0345214"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">UGEL / DRE</label>
                <input
                  type="text"
                  value={schoolForm.ugel}
                  onChange={(e) => setSchoolForm({ ...schoolForm, ugel: e.target.value })}
                  placeholder="Ej: UGEL 03 - Lima"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Dirección Institucional
                </label>
                <input
                  type="text"
                  value={schoolForm.address}
                  onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Teléfono Central</label>
                <input
                  type="text"
                  value={schoolForm.phone}
                  onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Correo Electrónico Institucional
              </label>
              <input
                type="email"
                value={schoolForm.email}
                onChange={(e) => setSchoolForm({ ...schoolForm, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>

            {canManageAcademics && (
              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Guardar Información
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Side Panel: Periods */}
        <div className="space-y-4">
          {/* Academic Period status */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#1890ff]" /> Periodos Académicos
            </h3>
            <div className="space-y-2 text-xs">
              {academicPeriods.map((p) => (
                <div
                  key={p.id}
                  className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">{p.name}</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-slate-500 text-[11px]">
                    {p.startDate} al {p.endDate}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
