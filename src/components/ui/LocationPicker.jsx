import React, { useState } from 'react';
import { MapPin, Building2, Layers, DoorOpen } from 'lucide-react';
import { Select, Input } from './Input';

const ISTAD_BUILDINGS = [
  {
    name: 'Building A (Main Academic)',
    floors: ['Floor 1 (Lobby)', 'Floor 2 (Computer Labs 201-205)', 'Floor 3 (Auditorium)', 'Floor 4 (Faculty Office)']
  },
  {
    name: 'Building B (Innovation Center)',
    floors: ['Floor 1 (Co-working Space)', 'Floor 2 (Robotics & AI Lab)', 'Floor 3 (Conference Room)']
  },
  {
    name: 'Cafeteria & Student Lounge',
    floors: ['Ground Floor (Main Dining)', 'Mezzanine Lounge Area']
  },
  {
    name: 'Sports Complex & Parking',
    floors: ['Basketball Court', 'Motorcycle Parking Zone 1', 'Car Parking Zone 2']
  }
];

export const LocationPicker = ({ scope, value = {}, onChange }) => {
  const [selectedBuilding, setSelectedBuilding] = useState(value.building || ISTAD_BUILDINGS[0].name);
  const [selectedFloor, setSelectedFloor] = useState(value.floor || ISTAD_BUILDINGS[0].floors[0]);
  const [room, setRoom] = useState(value.room || '');
  const [publicAddress, setPublicAddress] = useState(value.address || '');
  const [coords, setCoords] = useState({ lat: value.lat || 11.5685, lng: value.lng || 104.8922 });

  const currentBuildingObj = ISTAD_BUILDINGS.find(b => b.name === selectedBuilding) || ISTAD_BUILDINGS[0];

  const handleBuildingChange = (bName) => {
    setSelectedBuilding(bName);
    const bObj = ISTAD_BUILDINGS.find(b => b.name === bName);
    const firstFloor = bObj ? bObj.floors[0] : '';
    setSelectedFloor(firstFloor);
    onChange({
      building: bName,
      floor: firstFloor,
      room
    });
  };

  const handleFloorChange = (fl) => {
    setSelectedFloor(fl);
    onChange({
      building: selectedBuilding,
      floor: fl,
      room
    });
  };

  const handleRoomChange = (r) => {
    setRoom(r);
    onChange({
      building: selectedBuilding,
      floor: selectedFloor,
      room: r
    });
  };

  const handlePublicAddressChange = (addr) => {
    setPublicAddress(addr);
    onChange({
      address: addr,
      lat: coords.lat,
      lng: coords.lng
    });
  };

  if (scope === 'ISTAD') {
    return (
      <div className="space-y-4 p-5 bg-slate-50 border border-slate-200 rounded-2xl">
        <div className="flex items-center gap-2 text-teal-700 font-semibold text-sm">
          <Building2 className="w-4 h-4" />
          <span>ISTAD Campus Cascading Location</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="1. Select Institute Building"
            value={selectedBuilding}
            onChange={(e) => handleBuildingChange(e.target.value)}
            options={ISTAD_BUILDINGS.map(b => ({ label: b.name, value: b.name }))}
          />
          <Select
            label="2. Select Floor / Zone"
            value={selectedFloor}
            onChange={(e) => handleFloorChange(e.target.value)}
            options={currentBuildingObj.floors.map(f => ({ label: f, value: f }))}
          />
        </div>

        <Input
          label="3. Room / Table / Specific Spot (Optional)"
          placeholder="e.g. Lab 204, Table #12 near window, Water dispenser"
          value={room}
          onChange={(e) => handleRoomChange(e.target.value)}
          icon={DoorOpen}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-5 bg-slate-50 border border-slate-200 rounded-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm">
          <MapPin className="w-4 h-4 text-amber-600" />
          <span>Public Scope Location Pin</span>
        </div>
      </div>

      <Input
        label="Street Address / Public Landmark Description"
        placeholder="e.g. Russian Blvd outside ISTAD Gate 1, Phnom Penh"
        value={publicAddress}
        onChange={(e) => handlePublicAddressChange(e.target.value)}
        icon={MapPin}
      />

      <div className="relative w-full h-52 rounded-xl overflow-hidden border border-slate-300 shadow-inner bg-slate-200 flex flex-col items-center justify-center p-4 text-center">
        <MapPin className="w-10 h-10 text-teal-600 animate-bounce mb-2" />
        <p className="text-sm font-semibold text-slate-800">Map Location Pin Set</p>
        <p className="text-xs text-slate-500">Latitude: {coords.lat.toFixed(4)}, Longitude: {coords.lng.toFixed(4)}</p>
        <span className="mt-2 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
          OpenStreetMap Pin Active
        </span>
      </div>
    </div>
  );
};
