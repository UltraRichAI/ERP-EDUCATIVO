import React, { useState, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useErp } from "../../context/ErpContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { AssetInventoryItem, LibraryBook, LibraryLoan, SchoolSupplyItem } from "../../types";
import {
  Boxes,
  BookOpen,
  Package,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Layers,
  ArrowRight,
  TrendingDown,
  Sparkles,
} from "lucide-react";

export const LogisticsView: React.FC = () => {
  const { students, teachers } = useSchoolDatabase();
  const {
    assetItems,
    libraryBooks,
    libraryLoans,
    supplyItems,
    addAssetItem,
    deleteAssetItem,
    addLibraryBook,
    deleteLibraryBook,
    borrowBook,
    returnBook,
    addSupplyItem,
    updateSupplyStock,
    deleteSupplyItem,
  } = useErp();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeSubTab, setActiveSubTab] = useState<"activos" | "biblioteca" | "almacen">("activos");

  // Asset creation modal
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [assetName, setAssetName] = useState("");
  const [assetCat, setAssetCat] = useState<AssetInventoryItem["category"]>("Mobiliario Escolar");
  const [assetLoc, setAssetLoc] = useState("Aula 101");
  const [assetQty, setAssetQty] = useState(1);
  const [assetVal, setAssetVal] = useState(100);
  const [assetCond, setAssetCond] = useState<AssetInventoryItem["condition"]>("Excelente");

  // Book creation modal
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState("");
  const [bookSubject, setBookSubject] = useState("Literatura");
  const [bookCopies, setBookCopies] = useState(5);
  const [bookShelf, setBookShelf] = useState("Estante A-1");

  // Loan creation modal
  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
  const [loanBookId, setLoanBookId] = useState(libraryBooks[0]?.id || "");
  const [loanBorrowerId, setLoanBorrowerId] = useState(students[0]?.id || "");
  const [loanDueDate, setLoanDueDate] = useState("2026-04-15");

  // Supply creation modal
  const [isSupplyModalOpen, setIsSupplyModalOpen] = useState(false);
  const [supName, setSupName] = useState("");
  const [supCat, setSupCat] = useState<SchoolSupplyItem["category"]>("Uniformes");
  const [supStock, setSupStock] = useState(20);
  const [supMin, setSupMin] = useState(5);
  const [supPrice, setSupPrice] = useState(35);
  const [supLoc, setSupLoc] = useState("Almacén Central");

  // Handle create asset
  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName) {
      showToast("warning", "Campo obligatorio", "Ingresa el nombre del activo.");
      return;
    }
    try {
      const codeSeq = String(assetItems.length + 1).padStart(3, "0");
      await addAssetItem({
        code: `ACT-${codeSeq}`,
        name: assetName,
        category: assetCat,
        location: assetLoc,
        quantity: Number(assetQty),
        condition: assetCond,
        purchaseDate: new Date().toISOString().split("T")[0],
        purchaseValue: Number(assetVal),
        responsiblePerson: currentUser?.name || "Administrador",
      });
      showToast("success", "Activo registrado", "Activo institucional registrado correctamente.");
      setIsAssetModalOpen(false);
      setAssetName("");
    } catch {
      showToast("error", "Error", "No se pudo registrar el activo.");
    }
  };

  // Handle create book
  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle || !bookAuthor) {
      showToast("warning", "Campos obligatorios", "Ingresa título y autor del libro.");
      return;
    }
    try {
      const codeSeq = String(libraryBooks.length + 1).padStart(3, "0");
      await addLibraryBook({
        code: `LIB-${codeSeq}`,
        title: bookTitle,
        author: bookAuthor,
        subjectCategory: bookSubject,
        totalCopies: Number(bookCopies),
        availableCopies: Number(bookCopies),
        shelfLocation: bookShelf,
      });
      showToast("success", "Libro agregado", "Libro agregado al catálogo de la biblioteca.");
      setIsBookModalOpen(false);
      setBookTitle("");
      setBookAuthor("");
    } catch {
      showToast("error", "Error", "No se pudo registrar el libro.");
    }
  };

  // Handle loan book
  const handleSaveLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBook = libraryBooks.find((b) => b.id === loanBookId);
    const targetStudent = students.find((s) => s.id === loanBorrowerId);

    if (!targetBook || targetBook.availableCopies <= 0) {
      showToast("warning", "Sin stock disponible", "No hay copias disponibles para préstamo.");
      return;
    }

    try {
      await borrowBook({
        bookId: loanBookId,
        borrowerType: "student",
        borrowerId: loanBorrowerId,
        borrowerName: targetStudent ? `${targetStudent.lastName}, ${targetStudent.firstName}` : "Estudiante",
        dueDate: loanDueDate,
      });
      showToast("success", "Préstamo registrado", "Préstamo de libro registrado con éxito.");
      setIsLoanModalOpen(false);
    } catch {
      showToast("error", "Error", "No se pudo registrar el préstamo.");
    }
  };

  // Handle create supply
  const handleSaveSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName) {
      showToast("warning", "Campo obligatorio", "Ingresa el nombre del artículo.");
      return;
    }
    try {
      const codeSeq = String(supplyItems.length + 1).padStart(3, "0");
      await addSupplyItem({
        code: `SUM-${codeSeq}`,
        name: supName,
        category: supCat,
        unit: "Unidad",
        stock: Number(supStock),
        minStock: Number(supMin),
        unitPrice: Number(supPrice),
        location: supLoc,
      });
      showToast("success", "Artículo registrado", "Artículo registrado en almacén.");
      setIsSupplyModalOpen(false);
      setSupName("");
    } catch {
      showToast("error", "Error", "No se pudo registrar el artículo.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold ring-1 ring-amber-500/20">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Logística, Activos & Biblioteca</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                  ERP LOGÍSTICA
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Inventario de activos fijos, catálogo y préstamo de biblioteca y control de existencias en almacén.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeSubTab === "activos" && (
            <button
              type="button"
              onClick={() => setIsAssetModalOpen(true)}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" /> Nuevo Activo Fijo
            </button>
          )}

          {activeSubTab === "biblioteca" && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsLoanModalOpen(true)}
                className="px-3.5 py-2 bg-blue-50 text-[#1890ff] hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <BookOpen className="w-4 h-4" /> Prestar Libro
              </button>
              <button
                type="button"
                onClick={() => setIsBookModalOpen(true)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" /> Nuevo Libro
              </button>
            </div>
          )}

          {activeSubTab === "almacen" && (
            <button
              type="button"
              onClick={() => setIsSupplyModalOpen(true)}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" /> Nuevo Artículo
            </button>
          )}
        </div>
      </div>

      {/* Subtabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("activos")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "activos"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <Boxes className="w-3.5 h-3.5" />
          <span>Activos Fijos & Mobiliario ({assetItems.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("biblioteca")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "biblioteca"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Biblioteca & Préstamos ({libraryBooks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("almacen")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "almacen"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Almacén & Suministros ({supplyItems.length})</span>
        </button>
      </div>

      {/* SUBTAB 1: ACTIVOS FIJOS */}
      {activeSubTab === "activos" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Código & Activo</th>
                  <th className="px-4 py-3.5">Categoría</th>
                  <th className="px-4 py-3.5">Ubicación</th>
                  <th className="px-4 py-3.5 text-center">Cantidad</th>
                  <th className="px-4 py-3.5 text-center">Estado</th>
                  <th className="px-4 py-3.5 text-right">Valor Estimado</th>
                  <th className="px-4 py-3.5 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {assetItems.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3">
                      <span className="font-mono font-bold text-amber-700 text-[10px] block">{asset.code}</span>
                      <p className="font-bold text-slate-900">{asset.name}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{asset.category}</td>
                    <td className="px-4 py-3 text-slate-600">{asset.location}</td>
                    <td className="px-4 py-3 text-center font-bold font-mono">{asset.quantity} u</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          asset.condition === "Excelente"
                            ? "bg-emerald-100 text-emerald-800"
                            : asset.condition === "Bueno"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {asset.condition}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-black text-slate-900">
                      S/ {asset.purchaseValue.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => deleteAssetItem(asset.id)}
                        className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: BIBLIOTECA */}
      {activeSubTab === "biblioteca" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {libraryBooks.map((book) => (
              <div key={book.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-[10px] font-bold">
                      {book.code}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm mt-1">{book.title}</h4>
                    <p className="text-xs text-slate-500">Autor: {book.author}</p>
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-100">
                  <span className="text-slate-500">Ubicación: {book.shelfLocation}</span>
                  <span className="font-bold font-mono text-emerald-600">
                    {book.availableCopies} / {book.totalCopies} disponibles
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Active Loans Table */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <h4 className="font-bold text-sm text-slate-800">Préstamos en Curso</h4>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3">Libro</th>
                  <th className="px-4 py-3">Lector / Alumno</th>
                  <th className="px-4 py-3">Fecha Préstamo</th>
                  <th className="px-4 py-3">Fecha Devolución</th>
                  <th className="px-4 py-3 text-center">Estado</th>
                  <th className="px-4 py-3 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {libraryLoans.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-400 text-xs">
                      No hay préstamos de libros activos.
                    </td>
                  </tr>
                ) : (
                  libraryLoans.map((loan) => {
                    const book = libraryBooks.find((b) => b.id === loan.bookId);
                    return (
                      <tr key={loan.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3 font-bold text-slate-900">{book?.title || "Libro"}</td>
                        <td className="px-4 py-3 text-slate-800">{loan.borrowerName}</td>
                        <td className="px-4 py-3 font-mono text-slate-500">{loan.loanDate}</td>
                        <td className="px-4 py-3 font-mono font-bold text-amber-700">{loan.dueDate}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              loan.status === "Devuelto" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {loan.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {loan.status === "Activo" && (
                            <button
                              type="button"
                              onClick={() => {
                                returnBook(loan.id);
                                showToast("success", "Devolución registrada", "Libro recibido y devuelto al catálogo.");
                              }}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer"
                            >
                              Recibir Devolución
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 3: ALMACÉN & SUMINISTROS */}
      {activeSubTab === "almacen" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Código & Artículo</th>
                <th className="px-4 py-3.5">Categoría</th>
                <th className="px-4 py-3.5">Ubicación</th>
                <th className="px-4 py-3.5 text-right">Precio Unitario</th>
                <th className="px-4 py-3.5 text-center">Stock Actual</th>
                <th className="px-4 py-3.5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {supplyItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3 font-bold text-slate-900">
                    <span className="font-mono text-[10px] text-slate-400 block">{item.code}</span>
                    {item.name}
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-semibold">{item.category}</td>
                  <td className="px-4 py-3 text-slate-500">{item.location}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                    S/ {item.unitPrice.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                        item.stock <= item.minStock
                          ? "bg-rose-100 text-rose-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {item.stock} {item.unit}s
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => deleteSupplyItem(item.id)}
                      className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: CREATE ASSET */}
      {isAssetModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveAsset} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Registrar Activo Fijo</h3>
              <button type="button" onClick={() => setIsAssetModalOpen(false)} className="text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre del Activo:</label>
                <input
                  type="text"
                  required
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="Ej. Proyector Epson 4K"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Categoría:</label>
                  <select
                    value={assetCat}
                    onChange={(e) => setAssetCat(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="Mobiliario Escolar">Mobiliario</option>
                    <option value="Cómputo & TI">Cómputo & TI</option>
                    <option value="Laboratorio de Ciencias">Laboratorio</option>
                    <option value="Multimedia">Multimedia</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Ubicación:</label>
                  <input
                    type="text"
                    value={assetLoc}
                    onChange={(e) => setAssetLoc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setIsAssetModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer">
                Guardar Activo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CREATE BOOK */}
      {isBookModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveBook} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Nuevo Libro para Biblioteca</h3>
              <button type="button" onClick={() => setIsBookModalOpen(false)} className="text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Título:</label>
                <input
                  type="text"
                  required
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Autor:</label>
                  <input
                    type="text"
                    required
                    value={bookAuthor}
                    onChange={(e) => setBookAuthor(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Copias:</label>
                  <input
                    type="number"
                    min="1"
                    value={bookCopies}
                    onChange={(e) => setBookCopies(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setIsBookModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer">
                Agregar Libro
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: BORROW BOOK */}
      {isLoanModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveLoan} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Registrar Préstamo de Libro</h3>
              <button type="button" onClick={() => setIsLoanModalOpen(false)} className="text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Libro a Prestar:</label>
                <select
                  value={loanBookId}
                  onChange={(e) => setLoanBookId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  {libraryBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.availableCopies} disp.)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Estudiante Lector:</label>
                <select
                  value={loanBorrowerId}
                  onChange={(e) => setLoanBorrowerId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.lastName}, {s.firstName} ({s.dni})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fecha Límite de Devolución:</label>
                <input
                  type="date"
                  required
                  value={loanDueDate}
                  onChange={(e) => setLoanDueDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setIsLoanModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer">
                Confirmar Préstamo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
