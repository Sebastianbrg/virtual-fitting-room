import React, { useState, useEffect } from 'react';
import { BabylonViewer } from './BabylonViewer';
import { MeasurementControls } from './MeasurementControls';
import { useAvatarStore } from '../stores/avatarStore';
import { ClothingItem, FittingResult } from '../types/index';

interface FittingRoomProps {
  clothingItems?: ClothingItem[];
  onFittingComplete?: (result: FittingResult) => void;
}

export const FittingRoom: React.FC<FittingRoomProps> = ({
  clothingItems = [],
  onFittingComplete
}) => {
  const [selectedClothing, setSelectedClothing] = useState<ClothingItem | undefined>();
  const [fittingResult, setFittingResult] = useState<FittingResult | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const { 
    currentAvatar, 
    measurements, 
    viewerSettings, 
    updateViewerSettings,
    generateAvatarFromMeasurements 
  } = useAvatarStore();

  useEffect(() => {
    if (!currentAvatar && measurements) {
      generateAvatarFromMeasurements(measurements);
    }
  }, [measurements, currentAvatar, generateAvatarFromMeasurements]);

  const handleClothingSelect = (clothing: ClothingItem) => {
    setSelectedClothing(clothing);
    setFittingResult(null);
  };

  const handleFittingComplete = (result: FittingResult) => {
    setFittingResult(result);
    onFittingComplete?.(result);
  };

  const handleMeasurementChange = (measurement: string, value: number) => {
    if (currentAvatar) {
      const updatedMeasurements = {
        ...currentAvatar.measurements,
        [measurement]: value
      };
      generateAvatarFromMeasurements(updatedMeasurements);
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
    if (!isFullscreen) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  if (!measurements) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
        <div className="text-center">
          <div className="text-6xl text-gray-400 mb-4">👤</div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No Avatar Available</h3>
          <p className="text-gray-500 mb-4">
            Please scan your body measurements or manually input them to create your avatar.
          </p>
          <button
            onClick={() => {
              const defaultMeasurements = {
                height: 170,
                chest: 90,
                waist: 80,
                hips: 95,
                shoulderWidth: 45,
                armLength: 60,
                legLength: 85,
                timestamp: new Date().toISOString(),
                scanId: crypto.randomUUID()
              };
              generateAvatarFromMeasurements(defaultMeasurements);
            }}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Create Default Avatar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={isFullscreen ? 'fixed inset-0 z-50 bg-black' : ''}>
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white py-8 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Virtual Fitting Room
              </h1>
              <p className="text-slate-300 text-lg mt-2">Experience the future of fashion with AI-powered fitting</p>
            </div>
            <div className="flex space-x-4">
              <div className="px-4 py-2 bg-blue-600 rounded-full text-sm font-medium">
                🎯 95% Accuracy
              </div>
              <div className="px-4 py-2 bg-green-600 rounded-full text-sm font-medium">
                📱 LiDAR Powered
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 3D Viewer - Premium Design */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-white font-semibold text-lg">3D Avatar Viewer</h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setShowControls(!showControls)}
                      className="p-2 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors"
                      title="Toggle Controls"
                    >
                      ⚙️
                    </button>
                    <button
                      onClick={toggleFullscreen}
                      className="p-2 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors"
                      title="Toggle Fullscreen"
                    >
                      {isFullscreen ? '🗗' : '🗖'}
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="relative h-[600px] bg-gradient-to-br from-gray-100 to-gray-200">
                <BabylonViewer
                  clothingItem={selectedClothing}
                  onFittingComplete={handleFittingComplete}
                  className="w-full h-full"
                />
              </div>
            </div>
          </div>

          {/* Right Sidebar - Controls & Clothing */}
          <div className="space-y-6">
            {/* Clothing Selection - Premium Cards */}
            {clothingItems.length > 0 && (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
                <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-4">
                  <h3 className="text-white font-semibold text-lg">Premium Collection</h3>
                  <p className="text-purple-100 text-sm">Choose from our curated selection</p>
                </div>
                
                <div className="p-6">
                  <div className="grid grid-cols-1 gap-4">
                    <button
                      onClick={() => setSelectedClothing(undefined)}
                      className={`group p-4 rounded-xl border-2 transition-all hover:shadow-lg ${
                        !selectedClothing 
                          ? 'border-blue-500 bg-blue-50 shadow-md' 
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl flex items-center justify-center text-2xl">
                          👤
                        </div>
                        <div className="text-left">
                          <p className="font-medium text-gray-800">No Clothing</p>
                          <p className="text-sm text-gray-500">View basic avatar</p>
                        </div>
                      </div>
                    </button>
                    
                    {clothingItems.map(item => (
                      <button
                        key={item.id}
                        onClick={() => handleClothingSelect(item)}
                        className={`group p-4 rounded-xl border-2 transition-all hover:shadow-lg ${
                          selectedClothing?.id === item.id 
                            ? 'border-blue-500 bg-blue-50 shadow-md' 
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center space-x-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl overflow-hidden">
                            {item.textureUrl ? (
                              <img 
                                src={item.textureUrl} 
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-2xl">
                                👕
                              </div>
                            )}
                          </div>
                          <div className="text-left flex-1">
                            <p className="font-medium text-gray-800">{item.name}</p>
                            <p className="text-sm text-gray-500">{item.brand}</p>
                            <p className="text-lg font-bold text-blue-600">${item.price}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* AI Fit Analysis */}
            {fittingResult && (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
                <div className={`px-6 py-4 bg-gradient-to-r ${
                  fittingResult.fitQuality === 'excellent' ? 'from-green-500 to-emerald-500' :
                  fittingResult.fitQuality === 'good' ? 'from-blue-500 to-indigo-500' :
                  fittingResult.fitQuality === 'fair' ? 'from-yellow-500 to-orange-500' : 'from-red-500 to-pink-500'
                }`}>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                      🎯
                    </div>
                    <div>
                      <h3 className="text-white font-semibold text-lg">
                        AI Fit Analysis - {fittingResult.fitQuality.charAt(0).toUpperCase() + fittingResult.fitQuality.slice(1)}
                      </h3>
                      <p className="text-white/80 text-sm">Powered by advanced AI algorithms</p>
                    </div>
                  </div>
                </div>
                
                <div className="p-6">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center p-4 bg-gray-50 rounded-xl">
                      <p className="text-2xl font-bold text-blue-600">{fittingResult.recommendedSize}</p>
                      <p className="text-sm text-gray-500">Recommended Size</p>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-xl">
                      <p className="text-2xl font-bold text-green-600">{(fittingResult.confidence * 100).toFixed(0)}%</p>
                      <p className="text-sm text-gray-500">Confidence</p>
                    </div>
                  </div>
                  
                  {fittingResult.issues.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-medium text-gray-800">Fitting Notes:</h4>
                      <div className="space-y-2">
                        {fittingResult.issues.map((issue, index) => (
                          <div key={index} className={`p-3 rounded-lg border-l-4 ${
                            issue.severity === 'major' ? 'bg-red-50 border-red-400' :
                            issue.severity === 'moderate' ? 'bg-orange-50 border-orange-400' : 'bg-yellow-50 border-yellow-400'
                          }`}>
                            <p className="text-sm font-medium text-gray-800">{issue.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Body Measurements Panel */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
                <h3 className="text-white font-semibold text-lg">Body Measurements</h3>
                <p className="text-indigo-100 text-sm">Adjust your avatar measurements</p>
              </div>
              
              <div className="p-6">
                <MeasurementControls 
                  className="space-y-4"
                  onMeasurementChange={handleMeasurementChange}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};