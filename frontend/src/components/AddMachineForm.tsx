import React, { useState } from 'react';
import { api } from '../api/middleware';
import type { CreateMachineRequest } from '../types';

interface AddMachineFormProps {
  onMachineAdded: () => void;
}

export const AddMachineForm: React.FC<AddMachineFormProps> = ({ onMachineAdded }) => {
  const [serverName, setServerName] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [region, setRegion] = useState('');
  const [applicationName, setApplicationName] = useState('');

  const [error, setError] = useState<string | null>(null);

  const validateForm = () => {
    if (!serverName.trim()) {
      setError('Server name is required');
      return false;
    }
    if (!ipAddress.trim()) {
      setError('IP address is required');
      return false;
    }
    if (!region.trim()) {
      setError('Region is required');
      return false;
    }
    if (!applicationName.trim()) {
      setError('Application name is required');
      return false;
    }
    // IP address validation for both IPv4 and IPv6
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
    const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
    
    if (!ipv4Regex.test(ipAddress) && !ipv6Regex.test(ipAddress)) {
      setError('Invalid IP address format');
      return false;
    }
    
    // Additional validation for IPv4 octets
    if (ipv4Regex.test(ipAddress)) {
      const octets = ipAddress.split('.');
      if (!octets.every(octet => {
        const num = parseInt(octet, 10);
        return num >= 0 && num <= 255;
      })) {
        setError('IPv4 octets must be between 0 and 255');
        return false;
      }
    }
    
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    try {
      const machineData: CreateMachineRequest = {
        server_name: serverName,
        ip_address: ipAddress,
        region: region,
        application_name: applicationName,
      };
      
      await api.machines.create(machineData);

      // Clear form and notify parent
      setServerName('');
      setIpAddress('');
      setRegion('');
      setApplicationName('');
      setError(null);
      onMachineAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  return (
    <div>
      <div className="space-y-4">
        {error && (
          <div className="text-red-600 dark:text-red-400 text-sm">{error}</div>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Region
          </label>
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            placeholder="Enter region (e.g., Production, Development, UAT)"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Application Name
          </label>
          <input
            type="text"
            value={applicationName}
            onChange={(e) => setApplicationName(e.target.value)}
            className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            placeholder="Enter application name"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Server Name
          </label>
          <input
            type="text"
            value={serverName}
            onChange={(e) => setServerName(e.target.value)}
            className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            placeholder="Enter server name"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            IP Address
          </label>
          <input
            type="text"
            value={ipAddress}
            onChange={(e) => setIpAddress(e.target.value)}
            className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            placeholder="Enter IP address (IPv4 or IPv6)"
          />
        </div>
        <button
          onClick={handleSubmit}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
        >
          Add Machine
        </button>
      </div>
    </div>
  );
};
