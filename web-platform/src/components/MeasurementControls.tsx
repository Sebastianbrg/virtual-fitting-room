import React from 'react';
import { useAvatarStore } from '../stores/avatarStore';
import { MeasurementSlider } from '../types/index';

interface MeasurementControlsProps {
  className?: string;
  onMeasurementChange?: (measurement: string, value: number) => void;
}

export const MeasurementControls: React.FC<MeasurementControlsProps> = ({
  className = '',
  onMeasurementChange
}) => {
  const { measurements, updateMeasurements } = useAvatarStore();

  if (!measurements) {
    return (
      <div className={`p-4 bg-gray-100 rounded-lg ${className}`}>
        <p className="text-gray-600 text-center">No measurements available</p>
      </div>
    );
  }

  const sliders: MeasurementSlider[] = [
    {
      id: 'height',
      label: 'Height',
      value: measurements.height,
      min: 140,
      max: 220,
      step: 0.5,
      unit: 'cm',
      category: 'body'
    },
    {
      id: 'chest',
      label: 'Chest',
      value: measurements.chest,
      min: 70,
      max: 140,
      step: 0.5,
      unit: 'cm',
      category: 'body'
    },
    {
      id: 'waist',
      label: 'Waist',
      value: measurements.waist,
      min: 60,
      max: 120,
      step: 0.5,
      unit: 'cm',
      category: 'body'
    },
    {
      id: 'hips',
      label: 'Hips',
      value: measurements.hips,
      min: 70,
      max: 140,
      step: 0.5,
      unit: 'cm',
      category: 'body'
    },
    {
      id: 'shoulderWidth',
      label: 'Shoulder Width',
      value: measurements.shoulderWidth,
      min: 30,
      max: 60,
      step: 0.5,
      unit: 'cm',
      category: 'body'
    },
    {
      id: 'armLength',
      label: 'Arm Length',
      value: measurements.armLength,
      min: 50,
      max: 90,
      step: 0.5,
      unit: 'cm',
      category: 'body'
    },
    {
      id: 'legLength',
      label: 'Leg Length',
      value: measurements.legLength,
      min: 70,
      max: 120,
      step: 0.5,
      unit: 'cm',
      category: 'body'
    }
  ];

  const handleSliderChange = (sliderId: string, value: number) => {
    const newMeasurements = { [sliderId]: value };
    updateMeasurements(newMeasurements);
    onMeasurementChange?.(sliderId, value);
  };

  const resetToDefaults = () => {
    const defaultMeasurements = {
      height: 170,
      chest: 90,
      waist: 80,
      hips: 95,
      shoulderWidth: 45,
      armLength: 60,
      legLength: 85
    };
    
    updateMeasurements(defaultMeasurements);
  };

  return (
    <div className={`bg-white rounded-lg shadow-lg p-6 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-gray-800">Body Measurements</h3>
        <button
          onClick={resetToDefaults}
          className="px-4 py-2 text-sm bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
        >
          Reset to Defaults
        </button>
      </div>

      <div className="space-y-6">
        {sliders.map(slider => (
          <MeasurementSliderComponent
            key={slider.id}
            slider={slider}
            onChange={(value) => handleSliderChange(slider.id, value)}
          />
        ))}
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="text-sm font-medium text-blue-800 mb-2">Measurement Tips</h4>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>• Measurements should be taken wearing fitted clothing</li>
          <li>• Chest: Measure around the fullest part of your chest</li>
          <li>• Waist: Measure around your natural waistline</li>
          <li>• Hips: Measure around the fullest part of your hips</li>
        </ul>
      </div>
    </div>
  );
};

interface MeasurementSliderComponentProps {
  slider: MeasurementSlider;
  onChange: (value: number) => void;
}

const MeasurementSliderComponent: React.FC<MeasurementSliderComponentProps> = ({
  slider,
  onChange
}) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(event.target.value);
    onChange(value);
  };

  const percentage = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">
          {slider.label}
        </label>
        <div className="flex items-center space-x-2">
          <input
            type="number"
            value={slider.value.toFixed(1)}
            onChange={(e) => onChange(parseFloat(e.target.value) || slider.min)}
            className="w-16 px-2 py-1 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            min={slider.min}
            max={slider.max}
            step={slider.step}
          />
          <span className="text-sm text-gray-500 w-8">{slider.unit}</span>
        </div>
      </div>
      
      <div className="relative">
        <input
          type="range"
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={slider.value}
          onChange={handleChange}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
          style={{
            background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${percentage}%, #E5E7EB ${percentage}%, #E5E7EB 100%)`
          }}
        />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>{slider.min}</span>
          <span>{slider.max}</span>
        </div>
      </div>
    </div>
  );
};