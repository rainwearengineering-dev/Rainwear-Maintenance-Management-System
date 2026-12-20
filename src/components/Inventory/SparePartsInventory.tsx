import React, { useState } from 'react';
import { 
  Boxes, 
  Search, 
  AlertTriangle, 
  Plus, 
  DollarSign, 
  PackageCheck, 
  Layers, 
  RefreshCw,
  X,
  Building,
  Coins
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { SparePart } from '../../types';

export const SparePartsInventory: React.FC = () => {
  const { spareParts, addSparePart, restockPart, equipment, currency, setCurrency, formatCurrency } = useMaintenance();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [restockingPart, setRestockingPart] = useState<SparePart | null>(null);
  const [restockQty, setRestockQty] = useState(10);

  // New Part state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Mechanical');
  const [quantity, setQuantity] = useState(10);
  const [minQuantity, setMinQuantity] = useState(5);
  const [unitCost, setUnitCost] = useState(25);
  const [unitOfMeasure, setUnitOfMeasure] = useState('pcs');
  const [locationBin, setLocationBin] = useState('Rack A-01, Bin 01');
  const [supplier, setSupplier] = useState('Grainger Industrial Supply');

  const categories = Array.from(new Set(spareParts.map(p => p.category)));

  const filteredParts = spareParts.filter(part => {
    if (categoryFilter !== 'all' && part.category !== categoryFilter) return false;
    if (showLowStockOnly && part.quantity > part.minQuantity) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        part.name.toLowerCase().includes(q) ||
        part.sku.toLowerCase().includes(q) ||
        part.locationBin.toLowerCase().includes(q) ||
        part.supplier.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const lowStockCount = spareParts.filter(p => p.quantity <= p.minQuantity).length;
  const totalValuation = spareParts.reduce((sum, p) => sum + (p.quantity * p.unitCost), 0);

  const handleCreatePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) return;

    addSparePart({
      sku: sku.trim(),
      name: name.trim(),
      category,
      quantity: Number(quantity) || 0,
      minQuantity: Number(minQuantity) || 5,
      unitCost: Number(unitCost) || 10,
      unitOfMeasure,
      locationBin,
      supplier,
      compatibleEquipmentNames: equipment[0] ? [equipment[0].name] : ['Plant Machinery']
    });

    setShowAddModal(false);
    setSku('');
    setName('');
  };

  const handleConfirmRestock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockingPart || restockQty <= 0) return;
    restockPart(restockingPart.id, Number(restockQty));
    setRestockingPart(null);
    setRestockQty(10);
  };

  const handleOpenAddModal = () => {
    setSku('');
    setName('');
    setCategory('Bearings & Bushings');
    setQuantity(10);
    setMinQuantity(5);
    setUnitCost(25);
    setUnitOfMeasure('pcs');
    setLocationBin('Rack A-01, Bin 01');
    setSupplier('Grainger Industrial Supply');
    setShowAddModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Boxes className="w-6 h-6 text-emerald-600" />
            Spare Parts & Inventory Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time stock levels, automated reorder thresholds, location bins, and work order consumption tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Currency Switcher */}
          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 shadow-2xs text-xs">
            <Coins className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-slate-500 font-semibold">Currency:</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="bg-transparent font-bold text-slate-800 cursor-pointer focus:outline-none"
              title="Change active currency for inventory valuation and materials costing"
            >
              <option value="LKR">LKR (Sri Lankan Rupee - Rs.)</option>
              <option value="USD">USD (US Dollar - $)</option>
              <option value="EUR">EUR (Euro - €)</option>
              <option value="GBP">GBP (British Pound - £)</option>
              <option value="INR">INR (Indian Rupee - ₹)</option>
              <option value="AED">AED (UAE Dirham)</option>
            </select>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Spare Part SKU
          </button>
        </div>
      </div>

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total SKUs in Warehouse</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{spareParts.length}</p>
          </div>
          <div className="w-9 h-9 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Low Stock Reorder Alerts</p>
            <p className={`text-2xl font-bold mt-0.5 ${lowStockCount > 0 ? 'text-amber-600 font-bold' : 'text-slate-900'}`}>
              {lowStockCount} Items
            </p>
          </div>
          <div className="w-9 h-9 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Inventory Valuation</p>
            <p className="text-2xl font-bold text-emerald-700 mt-0.5">
              {formatCurrency(totalValuation)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Coins className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search parts by name, SKU, location bin, supplier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-1.5 px-2.5 border border-slate-300 rounded-md bg-white text-slate-800"
          >
            <option value="all">All Part Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <button
            onClick={() => setShowLowStockOnly(!showLowStockOnly)}
            className={`px-3 py-1.5 rounded-md font-semibold border transition-colors flex items-center gap-1 ${
              showLowStockOnly
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Low Stock Only ({lowStockCount})</span>
          </button>
        </div>

        <span className="text-slate-500">
          Showing {filteredParts.length} of {spareParts.length} SKUs
        </span>
      </div>

      {/* Parts Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3.5">SKU / Item Name</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5 text-center">Stock Level</th>
                <th className="p-3.5">Location Bin</th>
                <th className="p-3.5 text-right">Unit Price ({currency})</th>
                <th className="p-3.5 text-right">Total Value ({currency})</th>
                <th className="p-3.5">Supplier</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredParts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-500">
                    <Boxes className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-sm text-slate-800">No Spare Parts in Inventory</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      {spareParts.length === 0 
                        ? 'Start managing stock levels by registering your first spare parts, consumables, and replacement components.' 
                        : 'No spare parts match your current search and filter criteria.'}
                    </p>
                    {spareParts.length === 0 && (
                      <button
                        onClick={() => setShowAddModal(true)}
                        className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add First Spare Part</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredParts.map((part) => {
                const isLowStock = part.quantity <= part.minQuantity;

                return (
                  <tr key={part.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5">
                      <div className="font-mono text-xs font-bold text-slate-700">
                        {part.sku}
                      </div>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {part.name}
                      </div>
                    </td>

                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {part.category}
                      </span>
                    </td>

                    <td className="p-3.5 text-center">
                      <div className="inline-flex flex-col items-center">
                        <span className={`text-base font-bold ${isLowStock ? 'text-rose-600' : 'text-slate-900'}`}>
                          {part.quantity} {part.unitOfMeasure}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Min Reorder: {part.minQuantity}
                        </span>
                        {isLowStock && (
                          <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded-full mt-1">
                            LOW STOCK
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="p-3.5 text-slate-700 font-medium">
                      {part.locationBin}
                    </td>

                    <td className="p-3.5 text-right text-slate-800 font-semibold">
                      {formatCurrency(part.unitCost)}
                    </td>

                    <td className="p-3.5 text-right text-emerald-700 font-bold">
                      {formatCurrency(part.quantity * part.unitCost)}
                    </td>

                    <td className="p-3.5 text-slate-600 text-[11px]">
                      {part.supplier}
                    </td>

                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => {
                          setRestockingPart(part);
                          setRestockQty(10);
                        }}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded border border-emerald-300 font-semibold text-xs flex items-center gap-1 ml-auto"
                      >
                        <RefreshCw className="w-3 h-3" /> Restock
                      </button>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restock Dialog */}
      {restockingPart && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-sm text-slate-900">Restock Spare Part Inventory</h3>
              <button onClick={() => setRestockingPart(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded border border-slate-200">
              <p className="font-bold text-slate-900">{restockingPart.name}</p>
              <p className="text-[11px] text-slate-500">SKU: {restockingPart.sku} • Current Stock: {restockingPart.quantity} {restockingPart.unitOfMeasure}</p>
            </div>

            <form onSubmit={handleConfirmRestock} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quantity Received to Add</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(parseInt(e.target.value) || 1)}
                  className="w-full p-2 border border-slate-300 rounded-md text-center text-sm font-bold text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRestockingPart(null)}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold"
                >
                  Confirm Restock (+{restockQty})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Part SKU Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
              <h2 className="font-bold text-base">Add New Spare Part to Warehouse</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePart} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Part SKU / Code</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. BLT-GAT-C90"
                    className="w-full p-2 border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                  >
                    <option value="Bearings & Bushings">Bearings & Bushings</option>
                    <option value="Belts & Pulleys">Belts & Pulleys</option>
                    <option value="Lubricants & Fluids">Lubricants & Fluids</option>
                    <option value="Filters">Filters</option>
                    <option value="Pneumatics">Pneumatics</option>
                    <option value="Electrical Components">Electrical Components</option>
                    <option value="Mechanical Hardware">Mechanical Hardware</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Part Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. SKF Spherical Roller Bearing 22218 EK"
                  className="w-full p-2 border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Initial Quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                    className="w-full p-2 border border-slate-300 rounded-md text-center"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Min Reorder Level</label>
                  <input
                    type="number"
                    min={1}
                    value={minQuantity}
                    onChange={(e) => setMinQuantity(parseInt(e.target.value) || 5)}
                    className="w-full p-2 border border-slate-300 rounded-md text-center"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit Price ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={unitCost}
                    onChange={(e) => setUnitCost(parseFloat(e.target.value) || 10)}
                    className="w-full p-2 border border-slate-300 rounded-md text-center"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Location Bin / Shelf</label>
                  <input
                    type="text"
                    value={locationBin}
                    onChange={(e) => setLocationBin(e.target.value)}
                    placeholder="e.g. Rack C-04, Bin 12"
                    className="w-full p-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Supplier</label>
                  <input
                    type="text"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    placeholder="e.g. Motion Industries"
                    className="w-full p-2 border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-md font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold shadow-xs"
                >
                  Save Part SKU
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
