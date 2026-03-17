"use client";

import React, { useState, useEffect } from "react";

interface TimezoneType {
  id: string;
  name: string;
  timezone_code: string;
  offset_hours: number;
  region: string;
  status: string;
  is_active: boolean;
  created_at: string;
}

export default function TimezonesPage() {
  const [timezones, setTimezones] = useState<TimezoneType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTimezone, setEditingTimezone] = useState<TimezoneType | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentTimes, setCurrentTimes] = useState<Record<string, string>>({});
  
  // Form state
  const [name, setName] = useState("");
  const [timezoneCode, setTimezoneCode] = useState("");
  const [offsetHours, setOffsetHours] = useState(0);
  const [region, setRegion] = useState("");
  const [status, setStatus] = useState("active");
  const [isActive, setIsActive] = useState(true);
  
  // Error and loading states
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  const fetchData = async () => {
    try {
      const response = await fetch("/api/timezones");
      if (!response.ok) throw new Error("Failed to fetch timezones");
      const data = await response.json();
      setTimezones(data);
      updateCurrentTimes(data);
    } catch (err: any) {
      setError(err.message || "Failed to load timezones");
    } finally {
      setLoading(false);
    }
  };

  const updateCurrentTimes = (timezonesData: TimezoneType[]) => {
    const times: Record<string, string> = {};
    timezonesData.forEach(tz => {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const timezoneTime = new Date(utcTime + (tz.offset_hours * 3600000));
      times[tz.id] = timezoneTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
    });
    setCurrentTimes(times);
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      if (timezones.length > 0) {
        updateCurrentTimes(timezones);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [timezones.length]);

  const resetForm = () => {
    setName("");
    setTimezoneCode("");
    setOffsetHours(0);
    setRegion("");
    setStatus("active");
    setIsActive(true);
    setEditingTimezone(null);
    setShowForm(false);
    setError("");
    setFieldErrors({});
    setSuccess("");
  };

  const openEditForm = (timezone: TimezoneType) => {
    setName(timezone.name);
    setTimezoneCode(timezone.timezone_code);
    setOffsetHours(timezone.offset_hours);
    setRegion(timezone.region);
    setStatus(timezone.status);
    setIsActive(timezone.is_active);
    setEditingTimezone(timezone);
    setShowForm(true);
    setError("");
    setFieldErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    
    // Validate required fields
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = "Name is required";
    if (!timezoneCode.trim()) errors.timezoneCode = "Timezone code is required";
    if (!region.trim()) errors.region = "Region is required";
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    
    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        timezone_code: timezoneCode.trim(),
        offset_hours: offsetHours,
        region: region.trim(),
        status,
        is_active: isActive
      };
      
      const url = "/api/timezones";
      const method = editingTimezone ? "PUT" : "POST";
      const body = editingTimezone 
        ? JSON.stringify({ ...payload, id: editingTimezone.id })
        : JSON.stringify(payload);
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body
      });
      
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Save failed");
      }
      
      setSuccess(editingTimezone ? "Timezone updated successfully!" : "Timezone created successfully!");
      setTimeout(() => setSuccess(""), 3000);
      await fetchData();
      resetForm();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this timezone?")) return;
    
    try {
      setSaving(true);
      const res = await fetch("/api/timezones", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      
      if (!res.ok) throw new Error("Delete failed");
      
      setSuccess("Timezone deleted successfully!");
      setTimeout(() => setSuccess(""), 3000);
      await fetchData();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const filteredTimezones = timezones.filter(tz => 
    tz.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tz.timezone_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tz.region.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeCount = timezones.filter(tz => tz.status === "active").length;
  const inactiveCount = timezones.filter(tz => tz.status === "inactive").length;
  const usaCount = timezones.filter(tz => tz.region.toLowerCase().includes("usa")).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading timezones...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">🌍 Time Zone Management</h1>
          <p className="text-gray-600">Manage USA time zones and display current times</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                🌐
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Timezones</p>
                <p className="text-2xl font-bold text-gray-900">{timezones.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                ✅
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active</p>
                <p className="text-2xl font-bold text-gray-900">{activeCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                ❌
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Inactive</p>
                <p className="text-2xl font-bold text-gray-900">{inactiveCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                🇺🇸
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">USA Zones</p>
                <p className="text-2xl font-bold text-gray-900">{usaCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search timezones..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              ➕ Add New Timezone
            </button>
          </div>
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h3 className="text-lg font-semibold mb-4">
              {editingTimezone ? "Edit Timezone" : "Add New Timezone"}
            </h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g. Eastern Standard Time"
                />
                {fieldErrors.name && <p className="text-red-500 text-xs mt-1">{fieldErrors.name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Timezone Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={timezoneCode}
                  onChange={(e) => setTimezoneCode(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g. EST, PST, MST, CST"
                />
                {fieldErrors.timezoneCode && <p className="text-red-500 text-xs mt-1">{fieldErrors.timezoneCode}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Offset Hours
                </label>
                <input
                  type="number"
                  value={offsetHours}
                  onChange={(e) => setOffsetHours(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g. -5, -8, -7, -6"
                  min="-12"
                  max="12"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Region <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g. USA East Coast, USA West Coast"
                />
                {fieldErrors.region && <p className="text-red-500 text-xs mt-1">{fieldErrors.region}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex items-center">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">Is Active</span>
                </label>
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors mr-4"
                >
                  {saving ? "Saving..." : editingTimezone ? "Update Timezone" : "Create Timezone"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                {success && <p className="text-green-600 text-sm mt-2">{success}</p>}
                <p className="text-xs text-gray-400 mt-2"><span className="text-red-500">*</span> Required fields</p>
              </div>
            </form>
          </div>
        )}

        {/* Timezones Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {timezones.length === 0 && !loading ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🌍</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No timezones yet</h3>
              <p className="text-gray-600 mb-4">Create your first timezone to get started</p>
              <button
                onClick={() => setShowForm(true)}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add First Timezone
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Region</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Offset</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredTimezones.map((timezone) => (
                    <tr key={timezone.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{timezone.name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {timezone.timezone_code}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{timezone.region}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {timezone.offset_hours > 0 ? "+" : ""}{timezone.offset_hours}h
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                        {currentTimes[timezone.id] || "--:--:--"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          timezone.status === "active" 
                            ? "bg-green-100 text-green-800" 
                            : "bg-red-100 text-red-800"
                        }`}>
                          {timezone.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => openEditForm(timezone)}
                          disabled={saving}
                          className="text-blue-600 hover:text-blue-900 mr-4 disabled:opacity-50"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDelete(timezone.id)}
                          disabled={saving}
                          className="text-red-600 hover:text-red-900 disabled:opacity-50"
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}