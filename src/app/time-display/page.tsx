"use client";

import React, { useState, useEffect } from "react";

interface TimeDisplayType {
  id: string;
  name: string;
  timezone: string;
  format: string;
  status: string;
  display_seconds: boolean;
  created_at: string;
}

export default function TimeDisplayPage() {
  const [data, setData] = useState<TimeDisplayType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<TimeDisplayType | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());

  // Form state
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("America/New_York");
  const [format, setFormat] = useState("12-hour");
  const [status, setStatus] = useState("active");
  const [displaySeconds, setDisplaySeconds] = useState(true);

  // Error and loading states
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const res = await fetch("/api/time-display");
      if (!res.ok) throw new Error("Failed to fetch data");
      const result = await res.json();
      setData(result);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function formatTime(timezone: string, format: string, showSeconds: boolean) {
    try {
      const options: Intl.DateTimeFormatOptions = {
        timeZone: timezone,
        hour12: format === "12-hour",
        hour: "2-digit",
        minute: "2-digit"
      };
      if (showSeconds) {
        options.second = "2-digit";
      }
      return currentTime.toLocaleTimeString("en-US", options);
    } catch {
      return "Invalid timezone";
    }
  }

  function resetForm() {
    setName("");
    setTimezone("America/New_York");
    setFormat("12-hour");
    setStatus("active");
    setDisplaySeconds(true);
    setEditingItem(null);
    setShowForm(false);
    setError("");
    setFieldErrors({});
    setSuccess("");
  }

  function openEditForm(item: TimeDisplayType) {
    setEditingItem(item);
    setName(item.name);
    setTimezone(item.timezone);
    setFormat(item.format);
    setStatus(item.status);
    setDisplaySeconds(item.display_seconds);
    setShowForm(true);
    setError("");
    setFieldErrors({});
    setSuccess("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    
    // Validate required fields
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = "Name is required";
    if (!timezone.trim()) errors.timezone = "Timezone is required";
    if (!format.trim()) errors.format = "Format is required";
    if (!status.trim()) errors.status = "Status is required";
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    
    try {
      setSaving(true);
      const payload = {
        name,
        timezone,
        format,
        status,
        display_seconds: displaySeconds
      };
      
      const url = "/api/time-display";
      const method = editingItem ? "PUT" : "POST";
      if (editingItem) {
        (payload as any).id = editingItem.id;
      }
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Save failed");
      }
      
      setSuccess(editingItem ? "Updated successfully!" : "Created successfully!");
      setTimeout(() => setSuccess(""), 3000);
      await fetchData();
      resetForm();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this time display?")) return;
    
    try {
      setSaving(true);
      const res = await fetch("/api/time-display", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      
      if (!res.ok) throw new Error("Delete failed");
      
      setSuccess("Deleted successfully!");
      setTimeout(() => setSuccess(""), 3000);
      await fetchData();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  const filteredData = data.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.timezone.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeCount = data.filter(item => item.status === "active").length;
  const inactiveCount = data.filter(item => item.status === "inactive").length;
  const format12Count = data.filter(item => item.format === "12-hour").length;
  const format24Count = data.filter(item => item.format === "24-hour").length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              {[1,2,3,4].map(i => (
                <div key={i} className="bg-white p-6 rounded-xl shadow-lg">
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">⏰ Time Display Manager</h1>
            <p className="text-gray-600 mt-2">Manage visual clock interfaces and time zones</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            disabled={saving}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            ➕ Add New Clock
          </button>
        </div>

        {/* Current Time Display */}
        <div className="bg-white p-8 rounded-xl shadow-lg mb-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">🕐 Live Clock</h2>
          <div className="text-4xl font-mono text-blue-600">
            {currentTime.toLocaleTimeString()}
          </div>
          <div className="text-gray-500 mt-2">
            {currentTime.toLocaleDateString("en-US", { 
              weekday: "long", 
              year: "numeric", 
              month: "long", 
              day: "numeric" 
            })}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Clocks</p>
                <p className="text-2xl font-bold text-gray-900">{data.length}</p>
              </div>
              <div className="text-3xl">⏰</div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Active</p>
                <p className="text-2xl font-bold text-green-600">{activeCount}</p>
              </div>
              <div className="text-3xl">✅</div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">12-Hour Format</p>
                <p className="text-2xl font-bold text-blue-600">{format12Count}</p>
              </div>
              <div className="text-3xl">🕐</div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">24-Hour Format</p>
                <p className="text-2xl font-bold text-purple-600">{format24Count}</p>
              </div>
              <div className="text-3xl">🕑</div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white p-6 rounded-xl shadow-lg mb-6">
          <input
            type="text"
            placeholder="Search clocks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Success/Error Messages */}
        {success && <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">{success}</div>}
        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">{error}</div>}

        {/* Data Table */}
        {data.length === 0 && !loading ? (
          <div className="bg-white p-12 rounded-xl shadow-lg text-center">
            <div className="text-6xl mb-4">⏰</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No clocks yet</h3>
            <p className="text-gray-600 mb-6">Create your first time display to get started</p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              ➕ Add Your First Clock
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timezone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Format</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredData.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{item.name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-mono text-blue-600">
                          {formatTime(item.timezone, item.format, item.display_seconds)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{item.timezone}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                          {item.format}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          item.status === 'active' ? 'bg-green-100 text-green-800' :
                          item.status === 'inactive' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => openEditForm(item)}
                          disabled={saving}
                          className="text-blue-600 hover:text-blue-900 mr-4 disabled:opacity-50"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          disabled={saving}
                          className="text-red-600 hover:text-red-900 disabled:opacity-50"
                        >
                          {saving ? "🔄 Deleting..." : "🗑️ Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h2 className="text-xl font-semibold mb-4">
                {editingItem ? "✏️ Edit Clock" : "➕ Add New Clock"}
              </h2>
              
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter clock name"
                  />
                  {fieldErrors.name && <p className="text-red-500 text-xs mt-1">{fieldErrors.name}</p>}
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Timezone <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="America/New_York">Eastern (EST/EDT)</option>
                    <option value="America/Chicago">Central (CST/CDT)</option>
                    <option value="America/Denver">Mountain (MST/MDT)</option>
                    <option value="America/Los_Angeles">Pacific (PST/PDT)</option>
                    <option value="America/Anchorage">Alaska (AKST/AKDT)</option>
                    <option value="Pacific/Honolulu">Hawaii (HST)</option>
                  </select>
                  {fieldErrors.timezone && <p className="text-red-500 text-xs mt-1">{fieldErrors.timezone}</p>}
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Format <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="12-hour">12-Hour (AM/PM)</option>
                    <option value="24-hour">24-Hour (Military)</option>
                  </select>
                  {fieldErrors.format && <p className="text-red-500 text-xs mt-1">{fieldErrors.format}</p>}
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                  {fieldErrors.status && <p className="text-red-500 text-xs mt-1">{fieldErrors.status}</p>}
                </div>

                <div className="mb-6">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={displaySeconds}
                      onChange={(e) => setDisplaySeconds(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Display seconds</span>
                  </label>
                </div>

                <p className="text-xs text-gray-400 mb-4">
                  <span className="text-red-500">*</span> Required fields
                </p>

                <div className="flex space-x-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {saving ? "💾 Saving..." : (editingItem ? "💾 Update Clock" : "💾 Create Clock")}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={saving}
                    className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors disabled:opacity-50"
                  >
                    ❌ Cancel
                  </button>
                </div>

                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                {success && <p className="text-green-600 text-sm mt-2">{success}</p>}
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}