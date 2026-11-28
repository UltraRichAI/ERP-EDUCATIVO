import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { Guardian, Student } from "../../types";
import { Modal } from "../../components/common/Modal";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { Badge } from "../../components/common/Badge";
import { useToast } from "../../context/ToastContext";
import {
  UserCheck,
  Search,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Users,
  Briefcase,
  Link as LinkIcon,
} from "lucide-react";

export const GuardiansView: React.FC = () => {
  const { guardians, students, studentGuardians, addGuardian, updateGuardian, linkStudentGuardian } = useSchoolDatabase();
  const { canManageUsers } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRelationship, setSelectedRelationship] = useState("");

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [guardianToEdit, setGuardianToEdit] = useState<Guardian | null>(null);

  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [selectedGuardianForLink, setSelectedGuardianForLink] = useState<Guardian | null>(null);
  const [studentIdToLink, setStudentIdToLink] = useState("");

  const [formData, setFormData] = useState({
    dni: "",
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    address: "",
    relationship: "Madre" as Guardian["relationship"],
    occupation: "",
    status: "Activo" as Guardian["status"],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredGuardians = guardians.filter((g) => {
    const q = searchTerm.toLowerCase();
    const matchQ =
      !q ||
      g.firstName.toLowerCase().includes(q) ||
      g.lastName.toLowerCase().includes(q) ||
      g.dni.includes(q) ||
      g.phone.includes(q);

    const matchRel = !selectedRelationship || g.relationship === selectedRelationship;
    return matchQ && matchRel;
  });

  const handleOpenCreate = () => {
    setGuardianToEdit(null);
    setFormData({
      dni: "",
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      address: "",
      relationship: "Madre",
      occupation: "",
      status: "Activo",
    });
    setErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (g: Guardian) => {
    setGuardianToEdit(g);
    setFormData({
      dni: g.dni,
      firstName: g.firstName,
      lastName: g.lastName,
      phone: g.phone,
      email: g.email,
      address: g.address,
      relationship: g.relationship,
      occupation: g.occupation || "",
      status: g.status,
    });
    setErrors({});
    setIsFormModalOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!formData.dni || formData.dni.length < 8) newErrors.dni = "DNI de 8 dígitos requerido.";
    if (!formData.firstName.trim()) newErrors.firstName = "Nombres requeridos.";
    if (!formData.lastName.trim()) newErrors.lastName = "Apellidos requeridos.";
    if (!formData.phone.trim()) newErrors.phone = "Teléfono de contacto requerido.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      if (guardianToEdit) {
        await updateGuardian(guardianToEdit.id, formData);
        showToast("success", "Tutor actualizado", "Los datos fueron guardados exitosamente.");
      } else {
        await addGuardian(formData);
        showToast("success", "Tutor registrado", "El apoderado fue registrado en la base de datos.");
      }
      setIsFormModalOpen(false);
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo procesar la solicitud.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLinkStudent = async () => {
    if (!selectedGuardianForLink || !studentIdToLink) return;
    try {
      await linkStudentGuardian(studentIdToLink, selectedGuardianForLink.id, true);
      showToast("success", "Estudiante vinculado", "Se ha establecido el vínculo familiar con éxito.");
      setIsLinkModalOpen(false);
      setStudentIdToLink("");
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo vincular.");
    }
  };

  return (
    <div id="guardians-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#1890ff]" />
            Padres, Madres y Tutores Legales
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Directorio de apoderados institucionales y vinculación con los alumnos.
          </p>
        </div>

        {canManageUsers && (
          <button
            id="btn-add-guardian"
            onClick={handleOpenCreate}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo Padre / Tutor
          </button>
        )}
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Total Apoderados</span>
            <UserCheck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{guardians.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Registrados en el sistema
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Madres / Padres</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {guardians.filter((g) => g.relationship === "Madre").length} / {guardians.filter((g) => g.relationship === "Padre").length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Parentesco principal
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Tutores Legales / Otros</span>
            <Briefcase className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {guardians.filter((g) => g.relationship === "Tutor Legal" || g.relationship === "Apoderado").length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Representantes legales
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Vínculos Establecidos</span>
            <LinkIcon className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{studentGuardians.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Alumnos con apoderado
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id="search-guardians-input"
            type="text"
            placeholder="Buscar por nombre, DNI o teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          />
        </div>

        <div className="w-full sm:w-60">
          <select
            id="filter-guardian-rel"
            value={selectedRelationship}
            onChange={(e) => setSelectedRelationship(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todos los Parentescos</option>
            <option value="Madre">Madre</option>
            <option value="Padre">Padre</option>
            <option value="Tutor Legal">Tutor Legal</option>
            <option value="Apoderado">Apoderado</option>
          </select>
        </div>
      </div>

      {/* Guardians Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredGuardians.length === 0 ? (
          <div className="col-span-full py-16 px-6 text-center flex flex-col items-center justify-center space-y-3 bg-white rounded-xl border border-slate-200/80">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[#1890ff]">
              <UserCheck className="w-6 h-6" />
            </div>
            <div className="max-w-md space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                No hay padres o apoderados registrados
              </h3>
              <p className="text-xs text-slate-500">
                {guardians.length === 0
                  ? "El directorio familiar está vacío. Registre a los padres o tutores legales para vincularlos con los estudiantes."
                  : "No se encontraron apoderados con los filtros seleccionados."}
              </p>
            </div>
            {canManageUsers && guardians.length === 0 && (
              <button
                onClick={handleOpenCreate}
                className="mt-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Registrar Primer Apoderado
              </button>
            )}
          </div>
        ) : (
          filteredGuardians.map((guardian) => {
            const linkedRels = studentGuardians.filter((sg) => sg.guardianId === guardian.id);
            const linkedStudents = linkedRels
              .map((r) => students.find((s) => s.id === r.studentId))
              .filter((s): s is Student => s !== undefined);

            return (
              <div
                key={guardian.id}
                className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">
                        {guardian.firstName} {guardian.lastName}
                      </h3>
                      <p className="text-[11px] text-slate-400">DNI: {guardian.dni}</p>
                    </div>
                    <Badge variant="purple" size="sm">
                      {guardian.relationship}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> {guardian.phone}
                    </p>
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" /> {guardian.email || "Sin correo"}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />{" "}
                      <span className="truncate max-w-[220px]">{guardian.address}</span>
                    </p>
                    {guardian.occupation && (
                      <p className="flex items-center gap-2 text-slate-500 text-[11px]">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" /> {guardian.occupation}
                      </p>
                    )}
                  </div>

                  {/* Linked Children */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-2">
                      <Users className="w-3 h-3 text-[#1890ff]" /> Hijos / Estudiantes Vinculados ({linkedStudents.length})
                    </span>

                    {linkedStudents.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">Sin alumnos asignados.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {linkedStudents.map((child) => (
                          <div
                            key={child.id}
                            className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                          >
                            <span className="font-semibold text-slate-800 truncate max-w-[150px]">
                              {child.firstName} {child.lastName}
                            </span>
                            <span className="text-[10px] font-mono text-[#1890ff]">{child.studentCode}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  {canManageUsers && (
                    <>
                      <button
                        id={`link-child-${guardian.id}`}
                        onClick={() => {
                          setSelectedGuardianForLink(guardian);
                          setIsLinkModalOpen(true);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <LinkIcon className="w-3.5 h-3.5" /> Vincular hijo
                      </button>
                      <button
                        id={`edit-guardian-${guardian.id}`}
                        onClick={() => handleOpenEdit(guardian)}
                        className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                        title="Editar apoderado"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Form Modal */}
      <Modal
        id="guardian-form-modal"
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={guardianToEdit ? "Editar Apoderado" : "Registrar Nuevo Padre / Tutor"}
        size="md"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">DNI *</label>
              <input
                type="text"
                maxLength={8}
                value={formData.dni}
                onChange={(e) => setFormData({ ...formData, dni: e.target.value.replace(/\D/g, "") })}
                placeholder="DNI 8 dígitos"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
              {errors.dni && <p className="text-rose-500 text-[10px] mt-0.5">{errors.dni}</p>}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Parentesco *</label>
              <select
                value={formData.relationship}
                onChange={(e) => setFormData({ ...formData, relationship: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="Madre">Madre</option>
                <option value="Padre">Padre</option>
                <option value="Tutor Legal">Tutor Legal</option>
                <option value="Apoderado">Apoderado</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nombres *</label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Nombres"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Apellidos *</label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Apellidos"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Teléfono Móvil *</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Ej: 987-654-321"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Correo Electrónico</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="correo@ejemplo.com"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Dirección de Domicilio</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Dirección completa"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ocupación / Profesión</label>
            <input
              type="text"
              value={formData.occupation}
              onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
              placeholder="Ej: Ingeniero, Docente, Administrador..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer"
            >
              {isSubmitting ? "Guardando..." : guardianToEdit ? "Actualizar" : "Guardar Tutor"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Link child Modal */}
      <Modal
        id="link-child-modal"
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        title="Vincular Alumno con Apoderado"
        subtitle={`Apoderado: ${selectedGuardianForLink?.firstName} ${selectedGuardianForLink?.lastName}`}
        size="sm"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Seleccione al estudiante
            </label>
            <select
              value={studentIdToLink}
              onChange={(e) => setStudentIdToLink(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Seleccionar alumno --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} (DNI: {s.dni} - Cód: {s.studentCode})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsLinkModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleLinkStudent}
              disabled={!studentIdToLink}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            >
              Confirmar Vinculación
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
